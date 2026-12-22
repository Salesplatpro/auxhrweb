import React from 'react'
import { Link, useParams } from 'react-router-dom'

import { PageHero } from '@/components/layout/PageHero'
import { PagePanel } from '@/components/layout/PagePanel'
import { PageShell } from '@/components/layout/PageShell'
import { EmptyState } from '@/components/ui'
import { Spinner } from '@/components/ui/Spinner'
import {
  useCoachedPerson,
  useCoaching,
} from '@/features/people/hooks/useAdviceSettings'
import { usePeopleAccess } from '@/features/people/hooks/usePeopleAccess'
import { peoplePaths } from '@/features/people/paths'
import { formatDateOnly } from '@/features/people/utils/formatDate'

/** The executives the signed-in person coaches. Each person opened is written to the access log. */
export const CoachingList = () => {
  const { organizationId } = usePeopleAccess()
  const { people, isLoading, hasError } = useCoaching(organizationId)
  return (
    <PageShell>
      <PageHero
        compact
        kicker="Coaching"
        title="People you coach"
        lead="You can read what HR allowed, for the period they set. Every time you open a person it is written to the access log."
      />
      {isLoading ? (
        <Spinner />
      ) : hasError ? (
        <EmptyState
          title="Couldn't load your coaching"
          description="Something went wrong on our side. Refresh the page to try again."
        />
      ) : people.length === 0 ? (
        <EmptyState
          title="Nobody to coach right now"
          description="HR has not given you read access, or it has ended."
        />
      ) : (
        <PagePanel title="Your people">
          <ul>
            {people.map((person) => (
              <li key={person.staffId}>
                <Link to={peoplePaths.coaching(person.staffId)}>
                  {person.fullName}
                </Link>
                {person.until && `, until ${formatDateOnly(person.until)}`}
              </li>
            ))}
          </ul>
        </PagePanel>
      )}
    </PageShell>
  )
}

export const CoachedPersonPage = () => {
  const { staffId } = useParams<{ staffId: string }>()
  const { organizationId } = usePeopleAccess()
  const { read, isLoading, hasError } = useCoachedPerson(
    organizationId,
    staffId,
  )
  return (
    <PageShell>
      <PageHero
        compact
        kicker="Coaching"
        title={read?.fullName ?? 'Coaching'}
        lead="This read is written to the access log."
      />
      {isLoading ? (
        <Spinner />
      ) : hasError || !read ? (
        <EmptyState
          title="You can't read this person"
          description="Your access may have ended. Ask HR if you still need it."
        />
      ) : (
        <>
          <PagePanel title="Goals">
            {read.goals.length === 0 ? (
              <p>No approved goals yet.</p>
            ) : (
              <ul>
                {read.goals.map((goal) => (
                  <li key={goal.id}>
                    <strong>{goal.title}</strong>, {goal.progress}% done, due{' '}
                    {formatDateOnly(goal.dueOn)}
                  </li>
                ))}
              </ul>
            )}
          </PagePanel>
          {read.reports && (
            <PagePanel title="Weekly reports" hint="The last 12 weeks.">
              {read.reports.length === 0 ? (
                <p>No reports in this period.</p>
              ) : (
                <ul>
                  {read.reports.map((report) => (
                    <li key={report.id}>
                      <strong>
                        Week of {formatDateOnly(report.weekStart)}
                      </strong>
                      <p>Did: {report.did}</p>
                      {report.blocked && <p>Blocked: {report.blocked}</p>}
                      <p>Next: {report.nextWeek}</p>
                    </li>
                  ))}
                </ul>
              )}
            </PagePanel>
          )}
        </>
      )}
    </PageShell>
  )
}
