import React, { useState } from 'react'
import useSWR from 'swr'

import { ConfirmDialog } from '@/components/feedback/ConfirmDialog'
import { TextInput } from '@/components/forms/TextInput'
import { PageHero } from '@/components/layout/PageHero'
import { PagePanel } from '@/components/layout/PagePanel'
import { PageShell } from '@/components/layout/PageShell'
import { Button, EmptyState } from '@/components/ui'
import { Breadcrumb } from '@/components/ui/Breadcrumb'
import { ColumnDef, DataTable } from '@/components/ui/DataTable'
import { Pagination } from '@/components/ui/Pagination'
import { Pill } from '@/components/ui/Pill'
import { Spinner } from '@/components/ui/Spinner'
import {
  Cycle,
  CycleInput,
  Feedback360Setup,
  Phase,
  ProgressRow,
} from '@/features/people/feedback360Types'
import { usePeopleAccess } from '@/features/people/hooks/usePeopleAccess'
import { peoplePaths } from '@/features/people/paths'
import {
  createRound,
  fetchProgress,
  fetchSetup,
  progressKey,
  setupKey,
} from '@/features/people/services/feedback360Service'
import { formatDateOnly } from '@/features/people/utils/formatDate'
import { useDebouncedValue } from '@/hooks'
import { getErrorMessage } from '@/utils/getErrorMessage'
import { notify } from '@/utils/toastNotifications'

import styles from './Feedback360.module.scss'

const ROWS_PER_PAGE = 25

const PHASE_LABEL: Record<Phase, string> = {
  scheduled: 'Not open yet',
  open: 'Open',
  closed: 'Closed, results not shared',
  results: 'Results shared',
}

const EMPTY_ROUND: CycleInput = {
  name: '',
  opensOn: '',
  answersDueOn: '',
  resultsOn: '',
}

const StartRoundDialog: React.FC<{
  organizationId: string
  onDone: () => void
  onCancel: () => void
}> = ({ organizationId, onDone, onCancel }) => {
  const [round, setRound] = useState(EMPTY_ROUND)
  const [isSaving, setIsSaving] = useState(false)
  const set = (key: keyof CycleInput) => (value: string) =>
    setRound((current) => ({ ...current, [key]: value }))

  const save = async () => {
    setIsSaving(true)
    try {
      await createRound(organizationId, { ...round, name: round.name.trim() })
      notify('success', 'The round is set. Requests go out on the start date.')
      onDone()
    } catch (error) {
      notify('error', getErrorMessage(error, 'Could not start this round.'))
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <ConfirmDialog
      open
      title="Start a 360 round"
      description="Everyone who leads others is asked to rate themselves, and their manager and direct reports are asked too. Each person then chooses their peers."
      confirmLabel="Start round"
      confirmDisabled={
        !round.name.trim() ||
        !round.opensOn ||
        !round.answersDueOn ||
        !round.resultsOn
      }
      isConfirming={isSaving}
      onConfirm={() => void save()}
      onCancel={onCancel}>
      <div className={styles.stack}>
        <TextInput
          title="Round name"
          name="roundName"
          label="Round name"
          value={round.name}
          onChange={(event) => set('name')(event.target.value)}
        />
        <div className={styles.fields}>
          <TextInput
            title="Requests go out"
            name="opensOn"
            label="Requests go out"
            type="date"
            value={round.opensOn}
            onChange={(event) => set('opensOn')(event.target.value)}
          />
          <TextInput
            title="Answers due"
            name="answersDueOn"
            label="Answers due"
            type="date"
            value={round.answersDueOn}
            onChange={(event) => set('answersDueOn')(event.target.value)}
          />
          <TextInput
            title="Results shared"
            name="resultsOn"
            label="Results shared"
            type="date"
            value={round.resultsOn}
            onChange={(event) => set('resultsOn')(event.target.value)}
          />
        </div>
      </div>
    </ConfirmDialog>
  )
}

const PROGRESS_COLUMNS: ColumnDef<ProgressRow>[] = [
  { key: 'name', header: 'Person', render: (row) => row.fullName },
  {
    key: 'source',
    header: 'In the round',
    render: (row) => (row.source === 'asked' ? 'Asked to join' : 'Required'),
  },
  {
    key: 'self',
    header: 'Self',
    render: (row) => (
      <Pill tone={row.selfSent ? 'success' : 'neutral'} size="sm">
        {row.selfSent ? 'Sent' : 'Waiting'}
      </Pill>
    ),
  },
  {
    key: 'manager',
    header: 'Manager',
    render: (row) => (
      <Pill tone={row.managerSent ? 'success' : 'neutral'} size="sm">
        {row.managerSent ? 'Sent' : 'Waiting'}
      </Pill>
    ),
  },
  {
    key: 'peers',
    header: 'Peers',
    render: (row) =>
      row.peersChosen === 0
        ? 'Not chosen yet'
        : `${row.peersSent} of ${row.peersChosen} sent`,
  },
  {
    key: 'reports',
    header: 'Direct reports',
    render: (row) =>
      row.reportsAsked === 0
        ? 'None asked'
        : `${row.reportsSent} of ${row.reportsAsked} sent`,
  },
]

const ProgressPanel: React.FC<{
  organizationId: string
  cycle: Cycle
}> = ({ organizationId, cycle }) => {
  const [searchText, setSearchText] = useState('')
  const [page, setPage] = useState(1)
  const search = useDebouncedValue(searchText.trim())
  const { data, isLoading, error } = useSWR(
    progressKey(
      organizationId,
      cycle.id,
      search,
      (page - 1) * ROWS_PER_PAGE,
      ROWS_PER_PAGE,
    ),
    fetchProgress,
  )

  return (
    <PagePanel
      title={`Progress: ${cycle.name}`}
      hint="Counts only. Nobody here can read an answer or tell who wrote it.">
      <div className={styles.search}>
        <TextInput
          title="Search people"
          name="progressSearch"
          label="Search people"
          value={searchText}
          onChange={(event) => {
            setSearchText(event.target.value)
            setPage(1)
          }}
        />
      </div>
      {isLoading ? (
        <Spinner />
      ) : error || !data ? (
        <EmptyState
          title="Couldn't load progress"
          description="Refresh the page to try again."
        />
      ) : (
        <>
          <DataTable
            columns={PROGRESS_COLUMNS}
            data={data.rows}
            getRowKey={(row) => row.staffId}
            ariaLabel="360 progress"
            showRowNumber={false}
            variant="plain"
            stackOnMobile
            emptyState={
              <EmptyState
                title="No one matches that"
                description="Try a different name."
              />
            }
          />
          {data.total > ROWS_PER_PAGE && (
            <Pagination
              totalItems={data.total}
              itemsPerPage={ROWS_PER_PAGE}
              currentPage={page}
              onPageChange={setPage}
            />
          )}
        </>
      )}
    </PagePanel>
  )
}

const rulesOf = (rules: Feedback360Setup['rules']) => [
  `Peers and direct reports are anonymous. A group is shown only once ${rules.minGroup} of them have sent answers.`,
  `Each person chooses ${rules.peers.min} to ${rules.peers.max} peers. Up to ${rules.directReports.max} direct reports are asked automatically.`,
  `Answers are ${
    rules.questions.filter((q) => q.kind === 'rating').length
  } ratings and ${
    rules.questions.filter((q) => q.kind === 'comment').length
  } comments. Comments are never shown word for word.`,
]

/** PMS-55: HR starts a round and follows who has answered, without reading any answer. */
export const Feedback360 = () => {
  const { organizationId } = usePeopleAccess()
  const { data, isLoading, error, mutate } = useSWR(
    organizationId ? setupKey(organizationId) : null,
    fetchSetup,
  )
  const [starting, setStarting] = useState(false)
  const [chosen, setChosen] = useState<string | null>(null)
  const selected =
    data?.cycles.find((cycle) => cycle.id === chosen) ?? data?.cycles[0]

  const columns: ColumnDef<Cycle>[] = [
    { key: 'name', header: 'Round', render: (row) => row.name },
    {
      key: 'phase',
      header: 'State',
      render: (row) => (
        <Pill tone={row.phase === 'open' ? 'success' : 'neutral'} size="sm">
          {PHASE_LABEL[row.phase]}
        </Pill>
      ),
    },
    {
      key: 'dates',
      header: 'Dates',
      render: (row) =>
        `${formatDateOnly(row.opensOn)} to ${formatDateOnly(
          row.answersDueOn,
        )}, results ${formatDateOnly(row.resultsOn)}`,
    },
    { key: 'people', header: 'People', render: (row) => row.people },
    {
      key: 'sent',
      header: 'Answers sent',
      render: (row) => `${row.sent} of ${row.asked}`,
    },
  ]

  return (
    <PageShell wide>
      <Breadcrumb
        items={[
          { label: 'People', to: peoplePaths.employees },
          { label: '360 feedback' },
        ]}
      />
      <PageHero
        compact
        kicker="People"
        title="360 feedback"
        lead="Ask for feedback from the people around a leader. Raters stay anonymous to the person rated."
        actions={
          <Button onClick={() => setStarting(true)}>Start a round</Button>
        }
      />
      {isLoading ? (
        <Spinner />
      ) : error || !data || !organizationId ? (
        <EmptyState
          title="Couldn't load 360 feedback"
          description="Something went wrong on our side. Refresh the page to try again."
        />
      ) : (
        <>
          <PagePanel title="How it works">
            <ul className={styles.rules}>
              {rulesOf(data.rules).map((rule) => (
                <li key={rule}>{rule}</li>
              ))}
            </ul>
          </PagePanel>
          <PagePanel title="Rounds">
            {data.cycles.length === 0 ? (
              <EmptyState
                title="No rounds yet"
                description="Start a round to ask for feedback."
              />
            ) : (
              <DataTable
                columns={columns}
                data={data.cycles}
                getRowKey={(row) => row.id}
                ariaLabel="360 rounds"
                showRowNumber={false}
                variant="plain"
                stackOnMobile
                onRowClick={(row) => setChosen(row.id)}
              />
            )}
          </PagePanel>
          {selected && (
            <ProgressPanel
              key={selected.id}
              organizationId={organizationId}
              cycle={selected}
            />
          )}
          {starting && (
            <StartRoundDialog
              organizationId={organizationId}
              onCancel={() => setStarting(false)}
              onDone={() => {
                setStarting(false)
                void mutate()
              }}
            />
          )}
        </>
      )}
    </PageShell>
  )
}
