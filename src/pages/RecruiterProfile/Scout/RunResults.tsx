import React, { useEffect, useMemo, useState } from 'react'
import { HiOutlineArrowDownTray, HiOutlineInbox } from 'react-icons/hi2'
import { useNavigate, useParams } from 'react-router-dom'

import { Alert } from '@/components/feedback'
import { PageHero } from '@/components/layout/PageHero'
import { PagePanel, StatCard, StatGrid } from '@/components/layout/PagePanel'
import { PageShell } from '@/components/layout/PageShell'
import { Avatar, Button, EmptyState, Spinner, TextLink } from '@/components/ui'
import { StatusBadge } from '@/components/ui/Badge'
import {
  ColumnDef,
  DataTable,
  TableActions,
  TableToolbar,
} from '@/components/ui/DataTable'
import { MatchScoreRing } from '@/components/ui/MatchScoreRing'
import { Tabs } from '@/components/ui/Tabs'
import { scoutPaths } from '@/features/scout/paths'
import { downloadScoutReport } from '@/features/scout/services/scoutService'
import { useScoutStore } from '@/features/scout/store/useScoutStore'
import {
  type ScoutCv,
  type ScoutInviteResult,
  isRunFinished,
} from '@/features/scout/types'
import {
  useGetScoutRunQuery,
  useInviteScoutCandidatesMutation,
  useRetryScoutCvMutation,
} from '@/redux/api/recruiter'
import { exportRowsToCsv } from '@/utils/exportRowsToCsv'
import { getErrorMessage } from '@/utils/getErrorMessage'
import { notify } from '@/utils/toastNotifications'

import { CandidateDrawer } from './CandidateDrawer'
import styles from './RunResults.module.scss'

const POLL_MS = 2000

const inviteMessage = ({
  invited,
  alreadyInvited,
  noEmail,
}: ScoutInviteResult) =>
  [
    `Invited ${invited} ${invited === 1 ? 'person' : 'people'} to apply.`,
    alreadyInvited ? `${alreadyInvited} already had an invite.` : '',
    noEmail ? `${noEmail} had no email on their CV.` : '',
  ]
    .filter(Boolean)
    .join(' ')

const CSV_HEADERS = ['Rank', 'Candidate', 'Email', 'Phone', 'Match', 'Why']

const csvRow = (row: ScoutCv) => [
  String(row.rank ?? ''),
  row.candidateName ?? row.cvName ?? '',
  row.candidateEmail ?? '',
  row.candidatePhone ?? '',
  row.evaluationScore == null ? '' : String(row.evaluationScore),
  row.recommendation ?? '',
]

const readOn = (iso?: string | null) =>
  iso
    ? new Date(iso).toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : ''

const verdictFor = (score: number | null) => {
  if (score == null) return null
  if (score >= 75) return 'high' as const
  if (score >= 50) return 'medium' as const
  return 'low' as const
}

export const RunResults = () => {
  const navigate = useNavigate()
  const { campaignId, runId } = useParams<{
    campaignId: string
    runId: string
  }>()
  const {
    activeTab,
    setActiveTab,
    openCvId,
    openCvDetails,
    closeCvDetails,
    sortKey,
    sortDirection,
    setSort,
  } = useScoutStore()
  const [isDownloading, setIsDownloading] = useState(false)

  // Polling is driven by the run's own status: once it reaches a terminal state the
  // interval drops to 0 and RTK Query stops, so a finished run is never polled
  // forever in a background tab.
  const [pollingInterval, setPollingInterval] = useState(POLL_MS)
  const { data, isLoading, isError } = useGetScoutRunQuery(
    { runId: runId ?? '' },
    { skip: !runId, pollingInterval },
  )

  const run = data?.data?.run
  const progress = data?.data?.progress
  const counts = data?.data?.counts
  const invited = useMemo(
    () => new Set(data?.data?.invitedScoutIds ?? []),
    [data],
  )
  const cvs = data?.data?.cvs ?? []
  const finished = isRunFinished(run?.status)

  useEffect(() => {
    setPollingInterval(finished ? 0 : POLL_MS)
  }, [finished])

  const [retryCv, { isLoading: isRetrying }] = useRetryScoutCvMutation()
  const [inviteCandidates, { isLoading: isInviting }] =
    useInviteScoutCandidatesMutation()
  const [invitingId, setInvitingId] = useState<string | null>(null)

  const shortlisted = useMemo(
    () =>
      cvs
        .filter((cv) => cv.shortlisted)
        .sort((a, b) => (a.rank ?? 0) - (b.rank ?? 0)),
    [cvs],
  )
  const unreadable = useMemo(
    () => cvs.filter((cv) => cv.status === 'failed'),
    [cvs],
  )
  const scored = useMemo(
    () =>
      cvs
        .filter((cv) => cv.status === 'scored')
        .sort((a, b) => (a.rank ?? 0) - (b.rank ?? 0)),
    [cvs],
  )

  const openCv = useMemo(
    () => cvs.find((cv) => cv.id === openCvId) ?? null,
    [cvs, openCvId],
  )

  if (isLoading) return <Spinner fullPage />

  if (isError || !run || !runId || !campaignId) {
    return (
      <PageShell>
        <EmptyState
          title="Couldn't load this run"
          description="It may have been deleted along with its campaign."
          action={
            <Button variant="outline" onClick={() => navigate(scoutPaths.root)}>
              Back to campaigns
            </Button>
          }
        />
      </PageShell>
    )
  }

  const campaignName = run.scoutJob?.name ?? 'Scouting run'
  const roleName = run.scoutJob?.role?.name ?? campaignName
  const canInvite = !!run.scoutJob?.jobId
  const notInvited = shortlisted.filter((cv) => !invited.has(cv.id))

  const invite = async (scoutIds?: string[]) => {
    setInvitingId(scoutIds?.[0] ?? 'all')
    try {
      const result = await inviteCandidates({ runId, scoutIds }).unwrap()
      notify('success', inviteMessage(result.data))
    } catch (err) {
      notify('error', getErrorMessage(err, 'Could not send the invites'))
    } finally {
      setInvitingId(null)
    }
  }

  const download = async () => {
    setIsDownloading(true)
    try {
      await downloadScoutReport(runId, campaignName)
    } catch (err) {
      notify('error', getErrorMessage(err, 'Could not download the report'))
    } finally {
      setIsDownloading(false)
    }
  }

  const retry = async (cvId: string) => {
    try {
      await retryCv({ scoutId: cvId, runId }).unwrap()
      notify('success', 'Trying that CV again')
    } catch (err) {
      notify('error', getErrorMessage(err, 'Could not retry this CV'))
    }
  }

  const candidateColumns: ColumnDef<ScoutCv>[] = [
    {
      key: 'rank',
      header: 'Rank',
      align: 'center',
      // Read from the stored rank, never the row index — the previous table
      // numbered rows as rendered, so the ranking changed whenever you re-sorted.
      sortAccessor: (row) => row.rank ?? Number.MAX_SAFE_INTEGER,
      render: (row) => <span className={styles.rank}>{row.rank ?? '—'}</span>,
    },
    {
      key: 'candidate',
      header: 'Candidate',
      sortAccessor: (row) => row.candidateName ?? row.cvName ?? '',
      render: (row) => (
        <div className={styles.candidateCell}>
          <Avatar
            firstName={(row.candidateName ?? row.cvName ?? 'C').split(' ')[0]}
            lastName={(row.candidateName ?? '').split(' ')[1] ?? ''}
            size="sm"
          />
          <div className={styles.candidateMeta}>
            <span className={styles.candidateName}>
              {row.candidateName ?? row.cvName ?? 'Unnamed candidate'}
            </span>
            <span className={styles.candidateSub}>
              {row.candidate?.headline ?? row.cvName ?? ''}
            </span>
          </div>
        </div>
      ),
    },
    {
      key: 'score',
      header: 'Match',
      align: 'center',
      hideBelow: 640,
      sortAccessor: (row) => row.evaluationScore ?? -1,
      render: (row) => (
        <MatchScoreRing
          verdict={verdictFor(row.evaluationScore)}
          averageScore={row.evaluationScore ?? 0}
        />
      ),
    },
    {
      key: 'why',
      header: 'Why they are recommended',
      hideBelow: 900,
      render: (row) => (
        <p className={styles.reason}>
          {row.recommendation ?? 'No reason recorded'}
        </p>
      ),
    },
    ...(canInvite
      ? [
          {
            key: 'invite',
            header: 'Next step',
            render: (row: ScoutCv) =>
              invited.has(row.id) ? (
                <StatusBadge
                  status="Invited"
                  backgroundColor="var(--color-positive-tint)"
                  color="var(--color-positive)"
                />
              ) : !row.candidateEmail ? (
                <span className={styles.candidateSub}>No email on CV</span>
              ) : (
                <Button
                  size="sm"
                  variant="outline"
                  loading={isInviting && invitingId === row.id}
                  onClick={(event) => {
                    event.stopPropagation()
                    void invite([row.id])
                  }}>
                  Invite
                </Button>
              ),
          },
        ]
      : []),
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (row) => (
        <TableActions>
          <Button
            variant="outline"
            size="sm"
            onClick={() => openCvDetails(row.id)}>
            View details
          </Button>
        </TableActions>
      ),
    },
  ]

  const tabs = [
    { key: 'shortlist', label: 'Recommended', count: shortlisted.length },
    { key: 'all', label: 'All CVs', count: scored.length },
    { key: 'unreadable', label: "Couldn't read", count: unreadable.length },
  ]

  const rowsForTab = activeTab === 'shortlist' ? shortlisted : scored

  return (
    <PageShell wide>
      <PageHero
        compact
        kicker={campaignName}
        title={finished ? `Scout results, ${roleName}` : 'Reviewing your CVs'}
        lead={
          finished
            ? `${counts?.read ?? 0} CVs read on ${readOn(run.completedAt)}`
            : 'This runs on our servers, so you can close this tab and come back. Nothing will be lost.'
        }
        actions={
          finished && shortlisted.length > 0 ? (
            <div className={styles.heroActions}>
              <Button
                variant="outline"
                icon={<HiOutlineArrowDownTray aria-hidden />}
                onClick={() =>
                  exportRowsToCsv(
                    CSV_HEADERS,
                    rowsForTab.map(csvRow),
                    'scouting-list.csv',
                  )
                }>
                Download list
              </Button>
              <Button
                variant="outline"
                onClick={download}
                loading={isDownloading}>
                Download PDF
              </Button>
              {canInvite && (
                <Button
                  disabled={notInvited.length === 0}
                  loading={isInviting && invitingId === 'all'}
                  onClick={() => void invite()}>
                  Invite all to apply
                </Button>
              )}
            </div>
          ) : undefined
        }
      />

      {finished && counts && (
        <StatGrid columns={3}>
          <StatCard
            value={counts.read}
            label="CVs read"
            caption={`Of ${counts.uploads} uploaded`}
          />
          <StatCard
            value={counts.recommended}
            label="Recommended"
            caption="Top matches on CV content"
          />
          <StatCard
            value={counts.notAFit}
            label="Not a fit"
            caption="Missing a must-have or too few years"
          />
        </StatGrid>
      )}

      {!finished && progress && (
        <PagePanel
          title="Progress"
          hint="Updating automatically every couple of seconds.">
          <div className={styles.progressBar}>
            <div
              className={styles.progressFill}
              style={{
                width: `${Math.round(
                  ((progress.scored + progress.failed) /
                    Math.max(run.totalCvs, 1)) *
                    100,
                )}%`,
              }}
            />
          </div>
          <p className={styles.progressLabel}>
            {progress.scored + progress.failed} of {run.totalCvs} reviewed
          </p>
          <StatGrid columns={4}>
            <StatCard value={progress.queued} label="Waiting" />
            <StatCard value={progress.processing} label="Reviewing" />
            <StatCard value={progress.scored} label="Scored" />
            <StatCard value={progress.failed} label="Couldn't read" />
          </StatGrid>
        </PagePanel>
      )}

      {finished && (
        <>
          {run.shortlistSummary && (
            <p className={styles.summary}>{run.shortlistSummary}</p>
          )}
          {!canInvite && shortlisted.length > 0 && (
            <Alert variant="info">
              To invite people to apply from here, choose the job in the{' '}
              <TextLink to={scoutPaths.editCampaign(campaignId)}>
                campaign settings
              </TextLink>
              .
            </Alert>
          )}
          <Tabs
            tabs={tabs}
            activeKey={activeTab}
            onChange={(key) => setActiveTab(key as typeof activeTab)}
          />

          {activeTab === 'unreadable' ? (
            unreadable.length === 0 ? (
              <EmptyState
                icon={<HiOutlineInbox />}
                title="Every CV was readable"
                description="Nothing needs your attention here."
              />
            ) : (
              <ul className={styles.failureList}>
                {unreadable.map((cv) => (
                  <li key={cv.id} className={styles.failure}>
                    <div className={styles.failureMeta}>
                      <span className={styles.failureName}>{cv.cvName}</span>
                      <span className={styles.failureReason}>
                        {cv.lastError ?? 'We could not read this file.'}
                      </span>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      loading={isRetrying}
                      onClick={() => retry(cv.id)}>
                      Try again
                    </Button>
                  </li>
                ))}
              </ul>
            )
          ) : rowsForTab.length === 0 ? (
            <EmptyState
              icon={<HiOutlineInbox />}
              title="No candidates were scored"
              description="None of the uploaded files could be read. Check the “Couldn't read” tab and try those again."
            />
          ) : (
            <>
              <TableToolbar
                columns={candidateColumns}
                resultsCount={rowsForTab.length}
                visibleColumnKeys={candidateColumns.map((column) => column.key)}
                onToggleColumn={() => undefined}
                sortKey={sortKey}
                sortDirection={sortDirection}
                onSortChange={setSort}
              />
              <DataTable
                columns={candidateColumns}
                data={rowsForTab}
                pageSize={10}
                sortKey={sortKey}
                sortDirection={sortDirection}
                onSortChange={setSort}
                getRowKey={(row) => row.id}
                ariaLabel="Scouted candidates"
                showRowNumber={false}
                onRowClick={(row) => openCvDetails(row.id)}
              />
            </>
          )}
        </>
      )}

      {finished && shortlisted.length > 0 && (
        <Alert
          variant="warning"
          title="Human review: read this before you decide">
          A match score is a starting point, not a decision. Scout reads CV
          content only, so it cannot see how a person works with others or what
          they left off their CV. A person on your team makes the final call.
        </Alert>
      )}

      <div className={styles.pageActions}>
        <Button
          variant="outline"
          onClick={() => navigate(scoutPaths.campaign(campaignId))}>
          Back to campaign
        </Button>
        <Button
          variant="secondary"
          onClick={() => navigate(scoutPaths.upload(campaignId))}>
          Upload more CVs
        </Button>
      </div>

      <CandidateDrawer cv={openCv} onClose={closeCvDetails} />
    </PageShell>
  )
}
