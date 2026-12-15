import { AxiosProgressEvent } from 'axios'

import { httpClient } from '@/features/auth/services/httpClient'

import {
  AccessCodeApiResponse,
  CreateOrganizationPayload,
  Department,
  InviteApiResponse,
  InvitePreviewApiResponse,
  InvitesApiResponse,
  JobFeedStatus,
  JoinOrganizationRequestPayload,
  JoinRequestsApiResponse,
  JoinWithAccessCodeApiResponse,
  MemberPermissions,
  MembersApiResponse,
  OrganizationApiResponse,
  OrganizationMember,
  OrganizationsApiResponse,
  OrganizationUsageApiResponse,
  OrgRolesResponse,
  OrgRoleView,
  RolePermissions,
  SendOrganizationInvitePayload,
  UpdateOrganizationPayload,
} from '../types'

export const MY_ORGANIZATIONS_ENDPOINT = '/organizations/me'

export const fetchMyOrganizations = () =>
  httpClient
    .get<OrganizationsApiResponse>(MY_ORGANIZATIONS_ENDPOINT)
    .then((response) => response.data)

export const createOrganization = (payload: CreateOrganizationPayload) =>
  httpClient
    .post<OrganizationApiResponse>('/organizations', payload)
    .then((response) => response.data)

export const switchOrganization = (organizationId: string) =>
  httpClient
    .patch<OrganizationApiResponse>(`/organizations/${organizationId}/switch`)
    .then((response) => response.data)

export const updateOrganization = (
  organizationId: string,
  payload: UpdateOrganizationPayload,
) =>
  httpClient
    .patch<OrganizationApiResponse>(`/organizations/${organizationId}`, payload)
    .then((response) => response.data)

export const deleteOrganization = (organizationId: string) =>
  httpClient
    .delete(`/organizations/${organizationId}`)
    .then((response) => response.data)

export const uploadLogo = (
  organizationId: string,
  file: File,
  onUploadProgress?: (progressEvent: AxiosProgressEvent) => void,
) => {
  const formData = new FormData()
  formData.append('logo', file)

  return httpClient
    .patch<OrganizationApiResponse>(
      `/organizations/${organizationId}/logo`,
      formData,
      { onUploadProgress },
    )
    .then((response) => response.data)
}

export const removeLogo = (organizationId: string) =>
  httpClient
    .delete<OrganizationApiResponse>(`/organizations/${organizationId}/logo`)
    .then((response) => response.data)

export const fetchVerifiedOrganizations = (search?: string) =>
  httpClient
    .get<OrganizationsApiResponse>('/organizations/verified', {
      params: search ? { search } : undefined,
    })
    .then((response) => response.data)

export const requestJoinOrganization = (
  organizationId: string,
  payload: JoinOrganizationRequestPayload,
) =>
  httpClient
    .post<{ status: boolean; message: string }>(
      `/organizations/${organizationId}/join-request`,
      payload,
    )
    .then((response) => response.data)

export const fetchOrganizationJoinRequests = (organizationId: string) =>
  httpClient
    .get<JoinRequestsApiResponse>(
      `/organizations/${organizationId}/join-requests`,
    )
    .then((response) => response.data)

export const approveJoinRequest = (requestId: string) =>
  httpClient
    .patch<OrganizationApiResponse>(
      `/organizations/join-requests/${requestId}/approve`,
    )
    .then((response) => response.data)

export const rejectJoinRequest = (requestId: string) =>
  httpClient
    .patch<{ status: boolean; message: string }>(
      `/organizations/join-requests/${requestId}/reject`,
    )
    .then((response) => response.data)

export const sendOrganizationInvite = (
  organizationId: string,
  payload: SendOrganizationInvitePayload,
) =>
  httpClient
    .post<InviteApiResponse>(
      `/organizations/${organizationId}/invites`,
      payload,
    )
    .then((response) => response.data)

export const fetchOrganizationMembers = (organizationId: string) =>
  httpClient
    .get<MembersApiResponse>(`/organizations/${organizationId}/members`)
    .then((response) => response.data)

export const updateMember = (
  organizationId: string,
  memberId: string,
  changes: { canManagePeople?: boolean; title?: string | null },
) =>
  httpClient
    .patch<{ data: { member: OrganizationMember } }>(
      `/organizations/${organizationId}/members/${memberId}`,
      changes,
    )
    .then((response) => response.data.data.member)

export const addDepartment = (organizationId: string, name: string) =>
  httpClient
    .post<{ data: { departments: string[] } }>(
      `/organizations/${organizationId}/departments`,
      { name },
    )
    .then((response) => response.data.data.departments)

export const departmentsKey = (organizationId: string) =>
  `/organizations/${organizationId}/departments`

export const fetchDepartments = (organizationId: string) =>
  httpClient
    .get<{ data: { departments: Department[] } }>(
      departmentsKey(organizationId),
    )
    .then((response) => response.data.data.departments)

export const setDepartmentHead = (
  organizationId: string,
  departmentId: string,
  staffId: string | null,
) =>
  httpClient.put(`${departmentsKey(organizationId)}/${departmentId}/head`, {
    staffId,
  })

export const removeDepartment = (organizationId: string, name: string) =>
  httpClient
    .delete<{ data: { departments: string[] } }>(
      `/organizations/${organizationId}/departments/${encodeURIComponent(
        name,
      )}`,
    )
    .then((response) => response.data.data.departments)

export const jobFeedKey = (organizationId: string) =>
  `/organizations/${organizationId}/feed`

export const fetchJobFeed = (organizationId: string) =>
  httpClient
    .get<{ data: { feed: JobFeedStatus } }>(jobFeedKey(organizationId))
    .then((response) => response.data.data.feed)

export const fetchOrganizationUsage = (organizationId: string) =>
  httpClient
    .get<OrganizationUsageApiResponse>(`/organizations/${organizationId}/usage`)
    .then((response) => response.data)

export const fetchOrganizationInvites = (organizationId: string) =>
  httpClient
    .get<InvitesApiResponse>(`/organizations/${organizationId}/invites`)
    .then((response) => response.data)

export const revokeOrganizationInvite = (
  organizationId: string,
  inviteId: string,
) =>
  httpClient
    .delete<{ status: boolean; message: string }>(
      `/organizations/${organizationId}/invites/${inviteId}`,
    )
    .then((response) => response.data)

export const fetchOrganizationInvitePreview = (token: string) =>
  httpClient
    .get<InvitePreviewApiResponse>(`/organizations/invites/${token}`)
    .then((response) => response.data)

export const acceptOrganizationInvite = (token: string) =>
  httpClient
    .post<OrganizationApiResponse>(`/organizations/invites/${token}/accept`)
    .then((response) => response.data)

export const accessCodeEndpoint = (organizationId: string) =>
  `/organizations/${organizationId}/access-code`

export const fetchOrganizationAccessCode = (organizationId: string) =>
  httpClient
    .get<AccessCodeApiResponse>(accessCodeEndpoint(organizationId))
    .then((response) => response.data)

export const rotateOrganizationAccessCode = (organizationId: string) =>
  httpClient
    .post<AccessCodeApiResponse>(accessCodeEndpoint(organizationId))
    .then((response) => response.data)

export const disableOrganizationAccessCode = (organizationId: string) =>
  httpClient
    .delete(accessCodeEndpoint(organizationId))
    .then((response) => response.data)

export const joinOrganizationWithAccessCode = (code: string) =>
  httpClient
    .post<JoinWithAccessCodeApiResponse>('/organizations/access-code/join', {
      code,
    })
    .then((response) => response.data)

export const rolesKey = (organizationId: string) =>
  `/organizations/${organizationId}/roles`

export const fetchRoles = (organizationId: string) =>
  httpClient
    .get<{ data: OrgRolesResponse }>(rolesKey(organizationId))
    .then((response) => response.data.data)

export const createRole = (
  organizationId: string,
  input: { name: string; permissions: RolePermissions },
) =>
  httpClient
    .post<{ data: { role: OrgRoleView } }>(rolesKey(organizationId), input)
    .then((response) => response.data.data.role)

export const updateRole = (
  organizationId: string,
  roleId: string,
  input: { name?: string; permissions?: RolePermissions },
) =>
  httpClient
    .patch<{ data: { role: OrgRoleView } }>(
      `${rolesKey(organizationId)}/${roleId}`,
      input,
    )
    .then((response) => response.data.data.role)

export const deleteRole = (organizationId: string, roleId: string) =>
  httpClient.delete(`${rolesKey(organizationId)}/${roleId}`)

export const setMemberRole = (
  organizationId: string,
  memberId: string,
  role: string,
) =>
  httpClient.patch(
    `/organizations/${organizationId}/members/${memberId}/role`,
    { role },
  )

export const permissionsKey = (organizationId: string) =>
  `/organizations/${organizationId}/permissions/me`

export const fetchMyPermissions = (organizationId: string) =>
  httpClient
    .get<{ data: { permissions: MemberPermissions } }>(
      permissionsKey(organizationId),
    )
    .then((response) => response.data.data.permissions)

export interface HiringManagerOption {
  userId: string
  name: string
  roleName: string
}

export const hiringManagersKey = (organizationId: string) =>
  `/organizations/${organizationId}/hiring-managers`

export const fetchHiringManagers = (organizationId: string) =>
  httpClient
    .get<{ data: { options: HiringManagerOption[] } }>(
      hiringManagersKey(organizationId),
    )
    .then((response) => response.data.data.options)
