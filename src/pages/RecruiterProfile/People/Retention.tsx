import React, { useEffect, useState } from 'react'
import useSWR from 'swr'

import { CheckBox } from '@/components/forms/CheckBox'
import { Select } from '@/components/forms/Select'
import { TextInput } from '@/components/forms/TextInput'
import { PageHero } from '@/components/layout/PageHero'
import { PagePanel } from '@/components/layout/PagePanel'
import { PageShell } from '@/components/layout/PageShell'
import { Button, EmptyState } from '@/components/ui'
import { Breadcrumb } from '@/components/ui/Breadcrumb'
import { ColumnDef, DataTable } from '@/components/ui/DataTable'
import { Pill } from '@/components/ui/Pill'
import { Spinner } from '@/components/ui/Spinner'
import { usePeopleAccess } from '@/features/people/hooks/usePeopleAccess'
import { peoplePaths } from '@/features/people/paths'
import {
  PurgePreview,
  RetentionAction,
  RetentionRuleRow,
} from '@/features/people/retentionTypes'
import {
  fetchRetention,
  previewRetention,
  retentionKey,
  saveRetention,
  setLegalReview,
} from '@/features/people/services/retentionService'
import { formatDateOnly } from '@/features/people/utils/formatDate'
import { getErrorMessage } from '@/utils/getErrorMessage'
import { notify } from '@/utils/toastNotifications'

import styles from './Retention.module.scss'

const YEAR_CHOICES = [1, 2, 3, 5, 7, 10]
const ACTION_LABEL: Record<RetentionAction, string> = {
  delete: 'Deleted',
  archive_then_delete: 'Archived, then deleted',
  keep: 'Kept',
}

const yearsLabel = (years: number) =>
  `${years} ${years === 1 ? 'year' : 'years'}`

const REQUESTS = [
  {
    request: 'A person asks to see their data',
    handling: 'Shown in My data within 30 days.',
  },
  {
    request: 'A person asks for deletion',
    handling: 'HR decides, and the erasure is recorded.',
  },
]

type Draft = Record<string, RetentionRuleRow & { apply: boolean }>

const draftOf = (rules: RetentionRuleRow[]): Draft =>
  Object.fromEntries(
    rules.map((rule) => [rule.kind, { ...rule, apply: rule.saved }]),
  )

const previewLines = (preview: PurgePreview, rules: RetentionRuleRow[]) => [
  ...rules.map(
    (rule) => `${rule.label}: ${preview.records[rule.kind] ?? 0} to remove`,
  ),
  `Archived copies past their hold: ${preview.archiveExpired}`,
  `Finished webhook notices older than a month: ${preview.webhookDeliveries}`,
]

/** PMS-66: how long each kind of record is kept. The owner sets it and HR can read it. */
export const Retention = () => {
  const { organizationId } = usePeopleAccess()
  const { data, isLoading, error, mutate } = useSWR(
    organizationId ? retentionKey(organizationId) : null,
    fetchRetention,
  )
  const [draft, setDraft] = useState<Draft>({})
  const [preview, setPreview] = useState<PurgePreview | null>(null)
  const [isBusy, setIsBusy] = useState(false)

  useEffect(() => {
    if (data) setDraft(draftOf(data.rules))
  }, [data])

  const change = (kind: string, patch: Partial<Draft[string]>) =>
    setDraft((current) => ({
      ...current,
      [kind]: { ...current[kind], ...patch, apply: true },
    }))

  const run = async (work: () => Promise<void>, failure: string) => {
    setIsBusy(true)
    try {
      await work()
    } catch (err) {
      notify('error', getErrorMessage(err, failure))
    } finally {
      setIsBusy(false)
    }
  }

  const save = () =>
    run(async () => {
      if (!organizationId) return
      const rules = Object.values(draft)
        .filter((rule) => rule.apply)
        .map(({ kind, years, action, legalBasis }) => ({
          kind,
          years,
          action,
          legalBasis,
        }))
      await mutate(await saveRetention(organizationId, rules), {
        revalidate: false,
      })
      setPreview(null)
      notify('success', 'Retention rules saved.')
    }, 'Could not save the rules.')

  const review = (reviewed: boolean) =>
    run(async () => {
      if (!organizationId) return
      await mutate(await setLegalReview(organizationId, reviewed), {
        revalidate: false,
      })
    }, 'Could not save the legal review.')

  const check = () =>
    run(async () => {
      if (organizationId) setPreview(await previewRetention(organizationId))
    }, 'Could not check the rules.')

  const isOwner = Boolean(data?.isOwner)
  const columns: ColumnDef<RetentionRuleRow>[] = [
    { key: 'record', header: 'Record', render: (row) => row.label },
    {
      key: 'years',
      header: 'Kept for',
      render: (row) => {
        const current = draft[row.kind]
        if (!current) return null
        if (!isOwner) return yearsLabel(current.years)
        const choices = YEAR_CHOICES.includes(current.years)
          ? YEAR_CHOICES
          : [...YEAR_CHOICES, current.years].sort((a, b) => a - b)
        return (
          <div className={styles.field}>
            <Select
              label={`${row.label}, kept for`}
              name={`years-${row.kind}`}
              value={String(current.years)}
              options={choices.map((years) => ({
                value: String(years),
                label: yearsLabel(years),
              }))}
              onChange={(value) => change(row.kind, { years: Number(value) })}
            />
          </div>
        )
      },
    },
    {
      key: 'action',
      header: 'Then',
      render: (row) => {
        const current = draft[row.kind]
        if (!current) return null
        if (!isOwner) return ACTION_LABEL[current.action]
        return (
          <div className={styles.field}>
            <Select
              label={`${row.label}, then`}
              name={`action-${row.kind}`}
              value={current.action}
              options={row.actions.map((action) => ({
                value: action,
                label: ACTION_LABEL[action],
              }))}
              onChange={(value) =>
                change(row.kind, { action: value as RetentionAction })
              }
            />
          </div>
        )
      },
    },
    {
      key: 'basis',
      header: 'Legal basis',
      render: (row) => {
        const current = draft[row.kind]
        if (!current) return null
        if (!isOwner) return current.legalBasis
        return (
          <TextInput
            title={`${row.label}, legal basis`}
            name={`basis-${row.kind}`}
            label={`${row.label}, legal basis`}
            value={current.legalBasis}
            onChange={(event) =>
              change(row.kind, { legalBasis: event.target.value })
            }
          />
        )
      },
    },
    {
      key: 'state',
      header: 'Status',
      render: (row) =>
        row.saved ? (
          <Pill tone="success" size="sm">
            In force
          </Pill>
        ) : isOwner ? (
          <CheckBox
            name={`apply-${row.kind}`}
            label="Use this rule"
            checked={draft[row.kind]?.apply ?? false}
            onChange={(event) =>
              setDraft((current) => ({
                ...current,
                [row.kind]: {
                  ...current[row.kind],
                  apply: event.target.checked,
                },
              }))
            }
          />
        ) : (
          <Pill tone="warning" size="sm">
            Not set, nothing removed
          </Pill>
        ),
    },
  ]

  return (
    <PageShell wide>
      <Breadcrumb
        items={[
          { label: 'People', to: peoplePaths.employees },
          { label: 'Org chart', to: peoplePaths.orgChart },
          { label: 'Data retention' },
        ]}
      />
      <PageHero
        compact
        kicker="People"
        title="Data retention"
        lead="How long each kind of record is kept, and what happens when the time is up."
        actions={
          isOwner ? (
            <Button disabled={isBusy} onClick={() => void save()}>
              Save rules
            </Button>
          ) : undefined
        }
      />
      {isLoading ? (
        <Spinner />
      ) : error || !data || !organizationId ? (
        <EmptyState
          title="Couldn't load retention rules"
          description="Only the owner and HR admins can see this page."
        />
      ) : (
        <>
          <PagePanel
            title={`Retention rules, ${data.organization.name}`}
            hint={`Nothing is removed for a record until its rule is in force. Archived records leave every screen and are deleted ${yearsLabel(
              data.archiveHoldYears,
            )} later.`}>
            <DataTable
              columns={columns}
              data={data.rules}
              getRowKey={(row) => row.kind}
              ariaLabel="Retention rules"
              showRowNumber={false}
              variant="plain"
              stackOnMobile
            />
          </PagePanel>
          <PagePanel
            title="What the rules would remove"
            hint="Counts only. Nothing is removed by checking.">
            <div className={styles.stack}>
              <div>
                <Button
                  variant="outline"
                  disabled={isBusy}
                  onClick={() => void check()}>
                  Check what would be removed
                </Button>
              </div>
              {preview && (
                <ul aria-label="What would be removed">
                  {previewLines(preview, data.rules).map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              )}
            </div>
          </PagePanel>
          <PagePanel title="People who ask">
            <DataTable
              columns={[
                {
                  key: 'request',
                  header: 'Request',
                  render: (row) => row.request,
                },
                {
                  key: 'handling',
                  header: 'How it is handled',
                  render: (row) => row.handling,
                },
                {
                  key: 'state',
                  header: '',
                  render: () => (
                    <Pill tone="success" size="sm">
                      On
                    </Pill>
                  ),
                },
              ]}
              data={REQUESTS}
              getRowKey={(row) => row.request}
              ariaLabel="People who ask"
              showRowNumber={false}
              variant="plain"
              stackOnMobile
            />
          </PagePanel>
          <PagePanel
            title="Legal review"
            hint="Performance data is personal data. Under Nigeria’s data protection law, counsel should review these rules before you rely on them.">
            <div className={styles.row}>
              <Pill
                tone={data.legalReview.reviewed ? 'success' : 'warning'}
                size="sm">
                {data.legalReview.reviewed ? 'Reviewed' : 'Pending'}
              </Pill>
              {data.legalReview.reviewed && data.legalReview.at && (
                <span className={styles.muted}>
                  Marked done by {data.legalReview.by} on{' '}
                  {formatDateOnly(data.legalReview.at)}. AuxHR does not check
                  this.
                </span>
              )}
              {isOwner && (
                <Button
                  variant="outline"
                  disabled={isBusy}
                  onClick={() => void review(!data.legalReview.reviewed)}>
                  {data.legalReview.reviewed
                    ? 'Mark as pending'
                    : 'Mark review done'}
                </Button>
              )}
            </div>
          </PagePanel>
        </>
      )}
    </PageShell>
  )
}
