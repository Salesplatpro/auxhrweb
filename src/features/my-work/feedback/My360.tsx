import React, { useState } from 'react'
import useSWR, { useSWRConfig } from 'swr'

import { TextInput } from '@/components/forms/TextInput'
import { PagePanel } from '@/components/layout/PagePanel'
import { Button, EmptyState } from '@/components/ui'
import { ColumnDef, DataTable } from '@/components/ui/DataTable'
import { Pill } from '@/components/ui/Pill'
import { Spinner } from '@/components/ui/Spinner'
import {
  Candidate,
  GroupResult,
  My360Round,
} from '@/features/people/feedback360Types'
import {
  askFor360,
  choosePeers,
  fetchMy360,
  fetchResults,
  my360Key,
  resultsKey,
  searchCandidates,
  writeThemes,
} from '@/features/people/services/feedback360Service'
import { formatDateOnly } from '@/features/people/utils/formatDate'
import { useDebouncedValue } from '@/hooks'
import { getErrorMessage } from '@/utils/getErrorMessage'
import { notify } from '@/utils/toastNotifications'

import styles from './Feedback.module.scss'

const READ_ONCE = {
  revalidateOnFocus: false,
  revalidateOnReconnect: false,
  shouldRetryOnError: false,
} as const

const PeerChooser: React.FC<{
  staffId: string
  round: My360Round
  min: number
  max: number
  onDone: () => void
}> = ({ staffId, round, min, max, onDone }) => {
  const [searchText, setSearchText] = useState('')
  const search = useDebouncedValue(searchText.trim())
  const [chosen, setChosen] = useState<Candidate[]>([])
  const [isSaving, setSaving] = useState(false)
  const { data: found = [] } = useSWR(
    ['feedback-360-candidates', staffId, search],
    () => searchCandidates(staffId, search),
    READ_ONCE,
  )

  const toggle = (person: Candidate) =>
    setChosen((current) =>
      current.some((item) => item.staffId === person.staffId)
        ? current.filter((item) => item.staffId !== person.staffId)
        : current.length < max
        ? [...current, person]
        : current,
    )

  const save = async () => {
    setSaving(true)
    try {
      await choosePeers(
        staffId,
        round.cycleId,
        chosen.map((person) => person.staffId),
      )
      notify('success', 'Your peers were asked. They answer anonymously.')
      onDone()
    } catch (error) {
      notify('error', getErrorMessage(error, 'Could not ask your peers.'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className={styles.stack}>
      <p className={styles.muted}>
        Choose {min} to {max} colleagues. Your manager and your direct reports
        are asked separately. You can’t change this once you send it.
      </p>
      <TextInput
        title="Search colleagues"
        name="peerSearch"
        label="Search colleagues"
        value={searchText}
        onChange={(event) => setSearchText(event.target.value)}
      />
      <ul className={styles.candidates}>
        {found.map((person) => {
          const picked = chosen.some((item) => item.staffId === person.staffId)
          return (
            <li key={person.staffId}>
              <Button
                size="sm"
                variant={picked ? 'primary' : 'outline'}
                onClick={() => toggle(person)}>
                {picked ? 'Chosen: ' : ''}
                {person.fullName}
                {person.jobTitle ? `, ${person.jobTitle}` : ''}
              </Button>
            </li>
          )
        })}
      </ul>
      <p className={styles.muted}>
        {chosen.length} chosen
        {chosen.length > 0 && `: ${chosen.map((p) => p.fullName).join(', ')}`}
      </p>
      <div className={styles.actions}>
        <Button
          disabled={chosen.length < min || isSaving}
          onClick={() => void save()}>
          Ask these peers
        </Button>
      </div>
    </div>
  )
}

const GROUP_COLUMNS: ColumnDef<GroupResult>[] = [
  { key: 'group', header: 'From', render: (row) => row.label },
  {
    key: 'sent',
    header: 'Answered',
    render: (row) => `${row.sent} of ${row.asked}`,
  },
  {
    key: 'averages',
    header: 'Averages out of 5',
    render: (row) =>
      row.visible ? (
        <ul className={styles.list}>
          {row.averages.map((item) => (
            <li key={item.key}>
              {item.text}: {item.average ?? 'No answers'}
            </li>
          ))}
        </ul>
      ) : (
        <span className={styles.muted}>{row.reason}</span>
      ),
  },
]

const Results: React.FC<{ staffId: string; round: My360Round }> = ({
  staffId,
  round,
}) => {
  const key = resultsKey(staffId, round.cycleId)
  const { mutate } = useSWRConfig()
  const { data, error } = useSWR(key, fetchResults, READ_ONCE)
  const [isWriting, setWriting] = useState(false)

  if (error) {
    return (
      <EmptyState
        title="Couldn't load your results"
        description={getErrorMessage(error, 'Refresh the page to try again.')}
      />
    )
  }
  if (!data) return <Spinner />

  const write = async () => {
    setWriting(true)
    try {
      await writeThemes(staffId, round.cycleId)
      await mutate(key)
    } catch (err) {
      notify('error', getErrorMessage(err, 'Could not write the themes.'))
    } finally {
      setWriting(false)
    }
  }

  return (
    <div className={styles.stack}>
      <DataTable
        columns={GROUP_COLUMNS}
        data={data.groups}
        getRowKey={(row) => row.relation}
        ariaLabel="360 results"
        showRowNumber={false}
        variant="plain"
        stackOnMobile
      />
      <p className={styles.muted}>
        Peers and direct reports are anonymous, and a group shows only once{' '}
        {data.minGroup} of them have answered. Manager comments are not shown.
      </p>
      {data.themes && (
        <div className={styles.stack}>
          <Pill tone="neutral" size="sm">
            Written by AI from {data.themes.basedOn} people’s comments
          </Pill>
          <strong>Keep doing</strong>
          <ul className={styles.list}>
            {data.themes.keep.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <strong>Change</strong>
          <ul className={styles.list}>
            {data.themes.change.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      )}
      {data.themesState === 'too_few' ? (
        <p className={styles.muted}>
          Themes from comments need comments from at least {data.minGroup}{' '}
          people, so none can be picked out.
        </p>
      ) : data.themesState !== 'ready' ? (
        <div className={styles.actions}>
          <Button
            variant="outline"
            disabled={isWriting}
            onClick={() => void write()}>
            {data.themesState === 'stale'
              ? 'Update themes from comments'
              : 'Write themes from comments'}
          </Button>
        </div>
      ) : null}
    </div>
  )
}

const RoundCard: React.FC<{
  staffId: string
  round: My360Round
  min: number
  max: number
  onChanged: () => void
}> = ({ staffId, round, min, max, onChanged }) => {
  const [showResults, setShowResults] = useState(false)
  const [choosing, setChoosing] = useState(false)

  return (
    <PagePanel
      title={round.name}
      hint={`Answers due ${formatDateOnly(
        round.answersDueOn,
      )}. Results shared ${formatDateOnly(round.resultsOn)}.`}>
      <div className={styles.stack}>
        <p className={styles.muted}>
          {round.source === 'asked'
            ? 'You asked to be part of this round. '
            : ''}
          {round.selfSent
            ? 'You have sent your own answers.'
            : 'Your own answers are waiting in "Feedback I\'m asked to give".'}
        </p>
        {round.peers.length > 0 ? (
          <p className={styles.muted}>
            Peers asked: {round.peers.map((peer) => peer.fullName).join(', ')}
          </p>
        ) : round.canChoosePeers ? (
          choosing ? (
            <PeerChooser
              staffId={staffId}
              round={round}
              min={min}
              max={max}
              onDone={() => {
                setChoosing(false)
                onChanged()
              }}
            />
          ) : (
            <div className={styles.actions}>
              <Button variant="outline" onClick={() => setChoosing(true)}>
                Choose your peers
              </Button>
            </div>
          )
        ) : null}
        {round.resultsReady ? (
          showResults ? (
            <Results staffId={staffId} round={round} />
          ) : (
            <div className={styles.actions}>
              <Button onClick={() => setShowResults(true)}>View results</Button>
            </div>
          )
        ) : (
          <p className={styles.muted}>
            Your results are shared on {formatDateOnly(round.resultsOn)}.
          </p>
        )}
      </div>
    </PagePanel>
  )
}

/** PMS-57: the rounds this person is rated in, their peers, and the anonymised results. */
export const My360: React.FC<{ staffId: string }> = ({ staffId }) => {
  const key = my360Key(staffId)
  const { mutate } = useSWRConfig()
  const { data, isLoading } = useSWR(key, fetchMy360, READ_ONCE)
  const [asking, setAsking] = useState<string | null>(null)

  if (isLoading) return <Spinner />
  if (!data) return null

  const ask = async (cycleId: string) => {
    setAsking(cycleId)
    try {
      await askFor360(staffId, cycleId)
      notify('success', 'You are in this round. Your manager has been told.')
      await mutate(key)
    } catch (error) {
      notify('error', getErrorMessage(error, 'Could not ask for 360 feedback.'))
    } finally {
      setAsking(null)
    }
  }

  return (
    <>
      {data.rounds.map((round) => (
        <RoundCard
          key={round.cycleId}
          staffId={staffId}
          round={round}
          min={data.rules.peersMin}
          max={data.rules.peersMax}
          onChanged={() => void mutate(key)}
        />
      ))}
      {data.askable.length > 0 && (
        <PagePanel
          title="Ask for 360 feedback"
          hint="Your manager and your direct reports are asked, and your manager is told. HR doesn't need to approve it.">
          <div className={styles.actions}>
            {data.askable.map((round) => (
              <Button
                key={round.cycleId}
                variant="outline"
                disabled={asking === round.cycleId}
                onClick={() => void ask(round.cycleId)}>
                Join {round.name}
              </Button>
            ))}
          </div>
        </PagePanel>
      )}
    </>
  )
}
