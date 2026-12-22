import React from 'react'
import useSWR from 'swr'

import { PagePanel } from '@/components/layout/PagePanel'
import { EntitiesTable } from '@/features/people/components/EntitiesTable'
import {
  fetchEntities,
  groupTotalsKey,
} from '@/features/people/services/entityService'

const LOGGED = {
  revalidateOnFocus: false,
  revalidateOnReconnect: false,
  shouldRetryOnError: false,
} as const

/** Executives see each entity's people and totals. Counts and averages only, never a name. */
export const GroupTotals: React.FC<{ staffId: string }> = ({ staffId }) => {
  const { data } = useSWR(groupTotalsKey(staffId), fetchEntities, LOGGED)
  if (!data?.group) return null
  return (
    <PagePanel
      title={data.group.name}
      hint="Counts and averages across every entity in the group.">
      <EntitiesTable rows={data.entities} showAdmins={false} />
    </PagePanel>
  )
}
