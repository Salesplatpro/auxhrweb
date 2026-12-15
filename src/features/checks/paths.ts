import type { CheckType } from './types'

export const checksPaths = {
  candidates: '/recruiterDashboard/dashboard/allapplications',
  summary: (applicationId: string) =>
    `/recruiterDashboard/checks/${applicationId}`,
  order: (applicationId: string, type?: CheckType) =>
    `/recruiterDashboard/checks/${applicationId}/order${
      type ? `?type=${type}` : ''
    }`,
}
