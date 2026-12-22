import React from 'react'
import {
  HiOutlineBanknotes,
  HiOutlineChartBar,
  HiOutlineCheckCircle,
  HiOutlineDocumentCheck,
  HiOutlineDocumentText,
  HiOutlineEnvelope,
  HiOutlineEnvelopeOpen,
  HiOutlineExclamationTriangle,
  HiOutlinePencilSquare,
  HiOutlinePlus,
  HiOutlineXCircle,
} from 'react-icons/hi2'

import { PagePanel } from '@/components/layout/PagePanel'
import { Spinner } from '@/components/ui/Spinner'
import { Timeline, TimelineItem } from '@/components/ui/Timeline'
import { useStaffActivity } from '@/features/people/hooks/useStaffData'
import { StaffActivity } from '@/features/people/types'
import {
  formatDateOnly,
  formatDateTime,
} from '@/features/people/utils/formatDate'

import type { EmployeeTabProps } from './employeeTabs'

const FIELD_LABELS: Record<string, string> = {
  fullName: 'Name',
  email: 'Work email',
  phone: 'Phone',
  homeAddress: 'Home address',
  jobTitle: 'Job title',
  department: 'Department',
  manager: 'Manager',
  startDate: 'Start date',
  isExecutive: 'Executive',
}

const formatValue = (field: string, value: unknown): string => {
  if (value === null || value === undefined || value === '') return 'none'
  if (typeof value === 'boolean') return value ? 'yes' : 'no'
  if (field === 'startDate') return formatDateOnly(String(value))
  return String(value)
}

const changesDetail = (activity: StaffActivity) => {
  const changes = Object.entries(activity.meta?.changes ?? {})
  if (changes.length === 0) return undefined
  return (
    <ul>
      {changes.map(([field, [from, to]]) => (
        <li key={field}>
          {FIELD_LABELS[field] ?? field}: {formatValue(field, from)} →{' '}
          {formatValue(field, to)}
        </li>
      ))}
    </ul>
  )
}

const leavePeriod = (meta: StaffActivity['meta']) =>
  meta?.startsOn && meta.endsOn
    ? `${formatDateOnly(meta.startsOn)} to ${formatDateOnly(meta.endsOn)}`
    : undefined

const toItem = (
  activity: StaffActivity,
  employeeEmail: string,
): TimelineItem => {
  const base = {
    id: activity.id,
    time: formatDateTime(activity.createdAt),
  }
  const who = activity.actorName

  switch (activity.type) {
    case 'created':
      return {
        ...base,
        title: `Added by ${who}`,
        icon: <HiOutlinePlus />,
      }
    case 'invited':
      return {
        ...base,
        title: `Invited by ${who}`,
        detail: `Invite email sent to ${employeeEmail}`,
        icon: <HiOutlineEnvelope />,
      }
    case 'invite_resent':
      return {
        ...base,
        title: `Invite resent by ${who}`,
        detail: `A new link was emailed to ${employeeEmail}. The old link stopped working.`,
        icon: <HiOutlineEnvelope />,
      }
    case 'invite_failed':
      return {
        ...base,
        title: 'Invite email could not be sent',
        detail: 'Resend the invite from the banner at the top of this page.',
        tone: 'warning',
        icon: <HiOutlineExclamationTriangle />,
      }
    case 'invite_opened':
      return {
        ...base,
        title: 'Opened the invite link',
        icon: <HiOutlineEnvelopeOpen />,
      }
    case 'joined':
      return {
        ...base,
        title: 'Joined AuxHR',
        detail:
          'Created their account, completed their profile and was linked to this record.',
        tone: 'success',
        icon: <HiOutlineCheckCircle />,
      }
    case 'updated':
      return {
        ...base,
        title: `Details updated by ${who}`,
        detail: changesDetail(activity),
        icon: <HiOutlinePencilSquare />,
      }
    case 'ended':
      return {
        ...base,
        title: `Employment ended by ${who}`,
        detail: activity.meta?.endDate
          ? `Last day: ${formatDateOnly(activity.meta.endDate)}`
          : undefined,
        tone: 'danger',
        icon: <HiOutlineXCircle />,
      }
    case 'pay_set':
      return {
        ...base,
        title: `Pay saved by ${who}`,
        detail: activity.meta?.startsOn
          ? `Package starting ${formatDateOnly(activity.meta.startsOn)}`
          : undefined,
        icon: <HiOutlineBanknotes />,
      }
    case 'share_grant_added':
      return {
        ...base,
        title: `Share options granted by ${who}`,
        detail: activity.meta?.shares
          ? `${activity.meta.shares.toLocaleString('en-NG')} shares`
          : undefined,
        icon: <HiOutlineChartBar />,
      }
    case 'share_grant_removed':
      return {
        ...base,
        title: `Share grant removed by ${who}`,
        detail: activity.meta?.shares
          ? `${activity.meta.shares.toLocaleString('en-NG')} shares`
          : undefined,
        icon: <HiOutlineChartBar />,
      }
    case 'document_sent':
      return {
        ...base,
        title: `${activity.meta?.title ?? 'Document'} ${
          activity.meta?.resent ? 'sent again' : 'sent for signing'
        } by ${who}`,
        detail: `Signing link emailed to ${employeeEmail}`,
        icon: <HiOutlineDocumentText />,
      }
    case 'document_email_failed':
      return {
        ...base,
        title: `Signing email for ${
          activity.meta?.title ?? 'a document'
        } could not be sent`,
        detail: 'Use Send again on the Documents tab.',
        tone: 'warning',
        icon: <HiOutlineExclamationTriangle />,
      }
    case 'document_viewed':
      return {
        ...base,
        title: `Opened ${activity.meta?.title ?? 'a document'}`,
        icon: <HiOutlineEnvelopeOpen />,
      }
    case 'document_signed':
      return {
        ...base,
        title: `Signed ${activity.meta?.title ?? 'a document'}`,
        detail: `Signed as ${who}`,
        tone: 'success',
        icon: <HiOutlineDocumentCheck />,
      }
    case 'job_description_saved':
      return { ...base, title: `Job description saved by ${who}` }
    case 'goal_added':
      return {
        ...base,
        title: `Goal added by ${who}: ${activity.meta?.title ?? ''}`,
      }
    case 'goals_suggested':
      return { ...base, title: `AI goals suggested by ${who}` }
    case 'goal_changed':
      return {
        ...base,
        title: `Goal changed by ${who}: ${activity.meta?.title ?? ''}`,
      }
    case 'goal_approved':
      return {
        ...base,
        title: `Goal approved by ${who}: ${activity.meta?.title ?? ''}`,
        tone: 'success',
      }
    case 'goal_removed':
      return {
        ...base,
        title: `Goal removed by ${who}: ${activity.meta?.title ?? ''}`,
      }
    case 'goal_progress_updated':
      return {
        ...base,
        title: `${who} moved ${activity.meta?.title ?? 'a goal'} to ${
          activity.meta?.progress ?? 0
        }%`,
      }
    case 'goal_submitted':
      return {
        ...base,
        title: `Goal sent for approval by ${who}: ${
          activity.meta?.title ?? ''
        }`,
      }
    case 'goal_withdrawn':
      return {
        ...base,
        title: `Goal withdrawn by ${who}: ${activity.meta?.title ?? ''}`,
      }
    case 'goal_returned':
      return {
        ...base,
        title: `Changes asked for by ${who}: ${activity.meta?.title ?? ''}`,
        tone: 'warning',
      }
    case 'goal_change_requested':
      return {
        ...base,
        title: `${who} asked for a change to ${
          activity.meta?.title ?? 'a goal'
        }`,
      }
    case 'weekly_report_submitted':
      return { ...base, title: `Weekly report sent by ${who}` }
    case 'completion_requested':
      return {
        ...base,
        title: `${who} asked for ${
          activity.meta?.title ?? 'an item'
        } to be marked complete`,
      }
    case 'completion_approved':
      return {
        ...base,
        title: `${activity.meta?.title ?? 'An item'} marked complete by ${who}`,
        tone: 'success',
        icon: <HiOutlineCheckCircle />,
      }
    case 'completion_returned':
      return {
        ...base,
        title: `${activity.meta?.title ?? 'An item'} sent back by ${who}`,
      }
    case 'completion_reopened':
      return {
        ...base,
        title: `${activity.meta?.title ?? 'An item'} reopened by ${who}`,
      }
    case 'hr_assigned':
      return {
        ...base,
        title: `${
          activity.meta?.hrName ?? 'A teammate'
        } assigned as HR by ${who}`,
      }
    case 'hr_removed':
      return {
        ...base,
        title: `${
          activity.meta?.hrName ?? 'A teammate'
        } removed as HR by ${who}`,
      }
    case 'report_note_added':
      return { ...base, title: `Note added to a weekly report by ${who}` }
    case 'development_item_added':
      return { ...base, title: `Development item added by ${who}` }
    case 'development_item_removed':
      return { ...base, title: `Development item removed by ${who}` }
    case 'leave_added':
      return {
        ...base,
        title: `Leave added by ${who}`,
        detail: leavePeriod(activity.meta),
      }
    case 'leave_removed':
      return {
        ...base,
        title: `Leave removed by ${who}`,
        detail: leavePeriod(activity.meta),
      }
    case 'feedback_saved':
      return { ...base, title: `Monthly feedback saved by ${who}` }
    case 'document_copy_failed':
      return {
        ...base,
        title: `Signed copy of ${String(
          activity.meta?.title ?? 'a document',
        )} could not be finished`,
        icon: <HiOutlineExclamationTriangle />,
      }
    case 'document_notarized':
      return {
        ...base,
        title: `Notarized copy of ${
          activity.meta?.title ?? 'a document'
        } attached by ${who}`,
        tone: 'success',
        icon: <HiOutlineDocumentCheck />,
      }
    default:
      return { ...base, title: `Updated by ${who}` }
  }
}

export const ActivityTab: React.FC<EmployeeTabProps> = ({
  staff,
  organizationId,
}) => {
  const { activities, isLoading, hasError } = useStaffActivity(
    organizationId,
    staff.id,
  )

  return (
    <PagePanel
      title="Activity"
      hint="Everything that has happened to this person, newest first.">
      {isLoading ? (
        <Spinner />
      ) : hasError ? (
        <p>Couldn&apos;t load the activity. Refresh the page to try again.</p>
      ) : (
        <Timeline
          ariaLabel="Employee activity"
          items={activities.map((activity) => toItem(activity, staff.email))}
        />
      )}
    </PagePanel>
  )
}
