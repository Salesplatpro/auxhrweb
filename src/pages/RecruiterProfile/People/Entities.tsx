import React, { useState } from 'react'
import useSWR from 'swr'

import { ConfirmDialog } from '@/components/feedback/ConfirmDialog'
import { Select } from '@/components/forms/Select'
import { TextInput } from '@/components/forms/TextInput'
import { PageHero } from '@/components/layout/PageHero'
import { PagePanel } from '@/components/layout/PagePanel'
import { PageShell } from '@/components/layout/PageShell'
import { Button, EmptyState } from '@/components/ui'
import { Breadcrumb } from '@/components/ui/Breadcrumb'
import { ColumnDef, DataTable } from '@/components/ui/DataTable'
import { Spinner } from '@/components/ui/Spinner'
import { useMyOrganizations } from '@/features/organizations/hooks/useMyOrganizations'
import { EntitiesTable } from '@/features/people/components/EntitiesTable'
import { EntitiesView, NewCompany } from '@/features/people/entityTypes'
import { usePeopleAccess } from '@/features/people/hooks/usePeopleAccess'
import { peoplePaths } from '@/features/people/paths'
import {
  addGroupHr,
  addNewEntity,
  entitiesKey,
  fetchEntities,
  linkEntity,
  removeGroupHr,
} from '@/features/people/services/entityService'
import { getErrorMessage } from '@/utils/getErrorMessage'
import { notify } from '@/utils/toastNotifications'

import styles from './Entities.module.scss'

type Mode = 'new' | 'link'

const EMPTY_COMPANY: NewCompany = {
  name: '',
  email: '',
  address: '',
  industry: '',
  linkedin: '',
}

const AddEntityDialog: React.FC<{
  organizationId: string
  inGroupIds: string[]
  onDone: () => void
  onCancel: () => void
}> = ({ organizationId, inGroupIds, onDone, onCancel }) => {
  const { organizations } = useMyOrganizations()
  const linkable = organizations.filter(
    (org) => !inGroupIds.includes(org.id) && org.id !== organizationId,
  )
  const [mode, setMode] = useState<Mode>('new')
  const [company, setCompany] = useState(EMPTY_COMPANY)
  const [linkId, setLinkId] = useState('')
  const [country, setCountry] = useState('')
  const [region, setRegion] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const setField = (key: keyof NewCompany) => (value: string) =>
    setCompany((current) => ({ ...current, [key]: value }))
  const place = { country: country.trim(), region: region.trim() || null }
  const ready =
    !!place.country &&
    (mode === 'link'
      ? !!linkId
      : Object.values(company).every((value) => value.trim() !== ''))

  const save = async () => {
    setIsSaving(true)
    try {
      await (mode === 'link'
        ? linkEntity(organizationId, linkId, place)
        : addNewEntity(organizationId, company, place))
      notify('success', 'Entity added.')
      onDone()
    } catch (error) {
      notify('error', getErrorMessage(error, 'Could not add this entity.'))
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <ConfirmDialog
      open
      title="Add an entity"
      description="Each entity keeps its own people, goals and rules. Nothing is shared between them except what is shown here."
      confirmLabel="Add entity"
      confirmDisabled={!ready}
      isConfirming={isSaving}
      onConfirm={() => void save()}
      onCancel={onCancel}>
      <div className={styles.stack}>
        <div className={styles.actions}>
          <Button
            size="sm"
            variant={mode === 'new' ? 'primary' : 'outline'}
            onClick={() => setMode('new')}>
            Create a company
          </Button>
          <Button
            size="sm"
            variant={mode === 'link' ? 'primary' : 'outline'}
            onClick={() => setMode('link')}>
            Use a company I own
          </Button>
        </div>
        {mode === 'link' ? (
          <Select
            label="Company"
            name="linkCompany"
            placeholder={
              linkable.length === 0
                ? 'You own no other company'
                : 'Choose a company'
            }
            value={linkId || null}
            options={linkable.map((org) => ({
              value: org.id,
              label: org.name,
            }))}
            onChange={setLinkId}
          />
        ) : (
          <div className={styles.fields}>
            {(
              [
                ['name', 'Company name'],
                ['email', 'Company email'],
                ['address', 'Address'],
                ['industry', 'Industry'],
                ['linkedin', 'LinkedIn page'],
              ] as const
            ).map(([key, label]) => (
              <TextInput
                key={key}
                title={label}
                name={`entity-${key}`}
                label={label}
                value={company[key]}
                onChange={(event) => setField(key)(event.target.value)}
              />
            ))}
          </div>
        )}
        <div className={styles.fields}>
          <TextInput
            title="Country"
            name="entityCountry"
            label="Country"
            value={country}
            onChange={(event) => setCountry(event.target.value)}
          />
          <TextInput
            title="Region"
            name="entityRegion"
            label="Region (optional)"
            value={region}
            onChange={(event) => setRegion(event.target.value)}
          />
        </div>
      </div>
    </ConfirmDialog>
  )
}

const AddGroupHrDialog: React.FC<{
  organizationId: string
  candidates: Array<{ value: string; label: string }>
  onDone: () => void
  onCancel: () => void
}> = ({ organizationId, candidates, onDone, onCancel }) => {
  const [userId, setUserId] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  const save = async () => {
    setIsSaving(true)
    try {
      await addGroupHr(organizationId, userId)
      notify('success', 'Group HR added. They have been told.')
      onDone()
    } catch (error) {
      notify('error', getErrorMessage(error, 'Could not add group HR.'))
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <ConfirmDialog
      open
      title="Add group HR"
      description="They can work as HR in every entity of this group, including pay. Choose someone who is already an HR admin of this company."
      confirmLabel="Add group HR"
      confirmDisabled={!userId}
      isConfirming={isSaving}
      onConfirm={() => void save()}
      onCancel={onCancel}>
      <Select
        label="HR admin"
        name="groupHrUser"
        placeholder="Choose an HR admin"
        value={userId || null}
        options={candidates}
        onChange={setUserId}
      />
    </ConfirmDialog>
  )
}

const executivesLine = (executives: EntitiesView['executives']) => {
  if (executives.total === 0) return 'No executives yet'
  const others = executives.total - executives.names.length
  const names = executives.names.join(', ')
  return others > 0 ? `${names} and ${others} others` : names
}

/** PMS-63: the companies of one group, who works across them, and their totals. */
export const Entities = () => {
  const { organizationId } = usePeopleAccess()
  const { data, isLoading, error, mutate } = useSWR(
    organizationId ? entitiesKey(organizationId) : null,
    fetchEntities,
  )
  const [adding, setAdding] = useState(false)
  const [addingHr, setAddingHr] = useState(false)
  const isOwner = data?.role === 'owner'

  const removeHr = async (userId: string) => {
    if (!organizationId) return
    try {
      await removeGroupHr(organizationId, userId)
      notify('success', 'Group HR removed.')
      await mutate()
    } catch (err) {
      notify('error', getErrorMessage(err, 'Could not remove group HR.'))
    }
  }

  const hrColumns: ColumnDef<EntitiesView['groupHr'][number]>[] = [
    { key: 'name', header: 'Group HR', render: (row) => row.name },
    { key: 'scope', header: 'Works in', render: () => 'All entities' },
    ...(isOwner
      ? [
          {
            key: 'remove',
            header: '',
            render: (row: EntitiesView['groupHr'][number]) => (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => void removeHr(row.userId)}>
                Remove
              </Button>
            ),
          },
        ]
      : []),
  ]

  return (
    <PageShell wide>
      <Breadcrumb
        items={[
          { label: 'People', to: peoplePaths.employees },
          { label: 'Entities and regions' },
        ]}
      />
      <PageHero
        compact
        kicker="People"
        title="Entities and regions"
        lead="Each legal entity has its own people, goals and rules. Switch between them from the company switcher."
        actions={
          isOwner ? (
            <Button onClick={() => setAdding(true)}>Add an entity</Button>
          ) : undefined
        }
      />
      {isLoading ? (
        <Spinner />
      ) : error || !data || !organizationId ? (
        <EmptyState
          title="Couldn't load entities"
          description="Only the owner, group HR and executives can see this page."
        />
      ) : (
        <>
          <PagePanel title="Entities">
            <EntitiesTable
              rows={data.entities}
              showAdmins={data.role !== 'executive'}
            />
          </PagePanel>
          <PagePanel
            title="Group view"
            hint="Executives and group HR can see totals across every entity. Totals are counts and averages only.">
            <div className={styles.stack}>
              <p className={styles.muted}>
                Executives: {executivesLine(data.executives)}. Counts and
                averages only.
              </p>
              {data.role !== 'executive' && (
                <>
                  {data.groupHr.length > 0 && (
                    <DataTable
                      columns={hrColumns}
                      data={data.groupHr}
                      getRowKey={(row) => row.userId}
                      ariaLabel="Group HR"
                      showRowNumber={false}
                      variant="plain"
                      stackOnMobile
                    />
                  )}
                  {isOwner && data.group && (
                    <div className={styles.actions}>
                      <Button
                        variant="outline"
                        onClick={() => setAddingHr(true)}>
                        Add group HR
                      </Button>
                    </div>
                  )}
                </>
              )}
            </div>
          </PagePanel>
          {adding && (
            <AddEntityDialog
              organizationId={organizationId}
              inGroupIds={data.entities.map((entity) => entity.id)}
              onCancel={() => setAdding(false)}
              onDone={() => {
                setAdding(false)
                void mutate()
              }}
            />
          )}
          {addingHr && (
            <AddGroupHrDialog
              organizationId={organizationId}
              candidates={
                data.entities
                  .find((entity) => entity.id === organizationId)
                  ?.hrAdmins.map((admin) => ({
                    value: admin.userId,
                    label: admin.name,
                  })) ?? []
              }
              onCancel={() => setAddingHr(false)}
              onDone={() => {
                setAddingHr(false)
                void mutate()
              }}
            />
          )}
        </>
      )}
    </PageShell>
  )
}
