import React from 'react'
import { HiOutlineBanknotes } from 'react-icons/hi2'
import useSWR from 'swr'

import { PageHeaderTitle } from '@/components/layout/PageHeaderTitle'
import { PagePanel } from '@/components/layout/PagePanel'
import { PageShell } from '@/components/layout/PageShell'
import { EmptyState } from '@/components/ui'
import { ColumnDef, DataTable } from '@/components/ui/DataTable'
import { usePermissions } from '@/features/organizations/hooks/usePermissions'
import {
  CompanyPayRow,
  fetchPayList,
  payListKey,
} from '@/features/people/services/peopleService'
import { formatDateOnly } from '@/features/people/utils/formatDate'
import { formatMoney } from '@/features/people/utils/formatMoney'

const COLUMNS: ColumnDef<CompanyPayRow>[] = [
  {
    key: 'person',
    header: 'Person',
    render: (row) => row.fullName,
    sortAccessor: (row) => row.fullName,
  },
  { key: 'jobTitle', header: 'Job title', render: (row) => row.jobTitle },
  {
    key: 'department',
    header: 'Department',
    render: (row) => row.department ?? 'No department',
  },
  {
    key: 'pay',
    header: 'Current pay',
    render: (row) =>
      row.currency && row.baseSalary !== null
        ? `${formatMoney(row.currency, row.baseSalary)} ${
            row.period === 'monthly' ? 'a month' : 'a year'
          }`
        : 'No package yet',
  },
  {
    key: 'startsOn',
    header: 'Since',
    render: (row) => formatDateOnly(row.startsOn),
  },
]

export const PayList = () => {
  const { organizationId } = usePermissions()
  const { data, isLoading, error } = useSWR(
    organizationId ? payListKey(organizationId) : null,
    () => fetchPayList(organizationId!),
  )

  return (
    <PageShell wide>
      <PageHeaderTitle
        title="Pay"
        description="Each person's current package, read only. Every visit is written to the access log."
      />
      {error ? (
        <EmptyState
          icon={<HiOutlineBanknotes />}
          title="Couldn't load pay"
          description="Refresh the page to try again."
        />
      ) : (
        <PagePanel flush>
          <DataTable
            columns={COLUMNS}
            data={data ?? []}
            isLoading={isLoading}
            getRowKey={(row) => row.staffId}
            ariaLabel="Pay"
            emptyState={
              <EmptyState
                icon={<HiOutlineBanknotes />}
                title="No current staff yet"
                description="People appear here once HR adds them."
              />
            }
          />
        </PagePanel>
      )}
    </PageShell>
  )
}
