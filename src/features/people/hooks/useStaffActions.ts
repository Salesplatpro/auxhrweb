import { useState } from 'react'
import { useSWRConfig } from 'swr'

import { downloadBlobResponse } from '@/utils/downloadBlob'
import { exportRowsToCsv } from '@/utils/exportRowsToCsv'
import { getErrorMessage } from '@/utils/getErrorMessage'
import { notify } from '@/utils/toastNotifications'

import {
  addChecklistTask,
  addShareGrant,
  checkStaffImport,
  createBenefit,
  createCommissionPlan,
  createStaff,
  deleteBenefit,
  deleteChecklistTask,
  deleteCommissionPlan,
  deleteShareGrant,
  deleteStaffDocumentDraft,
  downloadNotarizedScan,
  downloadStaffDocument,
  EndRecord,
  endStaff,
  eraseStaffRecords,
  fetchAccessLogRows,
  fetchStaffExport,
  fillCompanyProfileFromFile,
  inviteStaff,
  requestPeopleAccess,
  resendStaffDocument,
  retryDocumentCopy,
  saveCompanyProfile,
  savePay,
  saveStaffDocumentDraft,
  sendStaffDocumentDraft,
  setDocumentNotarization,
  staffBase,
  startStaffImport,
  updateBenefit,
  updateCommissionPlan,
  updateStaff,
  uploadNotarizedScan,
} from '../services/peopleService'
import {
  AccessLogQuery,
  Benefit,
  BenefitPayload,
  ChecklistTask,
  CommissionPlan,
  CommissionPlanPayload,
  CompanyProfile,
  CreateStaffPayload,
  DocumentFields,
  DocumentTemplate,
  EndReason,
  ImportStaffRow,
  PayData,
  PayPackagePayload,
  SendDocumentResult,
  ShareGrantPayload,
  StaffDocument,
  StaffMember,
  TaskOwner,
  UpdateStaffPayload,
} from '../types'
import { accessRoleLabel, accessWhat, accessWhose } from '../utils/accessLog'
import { formatDateOnly, todayDateOnly } from '../utils/formatDate'
import {
  benefitsKey,
  checklistKey,
  commissionPlansKey,
  companyProfileKey,
  peopleAccessKey,
  staffActivityKey,
  staffDocumentKey,
  staffDocumentsKey,
  staffMemberKey,
  staffOptionsKeyPrefix,
  staffPayKey,
} from './useStaffData'

const EMAIL_NOT_SENT =
  "Saved, but the invite email didn't go out. Open their page to resend it."

export const useStaffActions = (organizationId: string | null) => {
  const { mutate } = useSWRConfig()
  const [isSaving, setIsSaving] = useState(false)

  const isListKey = (orgId: string, key: unknown) =>
    typeof key === 'string' &&
    (key.startsWith(`${staffBase(orgId)}?`) ||
      key.startsWith(staffOptionsKeyPrefix(orgId)))

  /** Returns null after telling the user why, so callers only handle the happy path. */
  const run = async <T>(
    action: (orgId: string) => Promise<T>,
    failure: string,
  ): Promise<T | null> => {
    if (!organizationId) return null
    setIsSaving(true)
    try {
      return await action(organizationId)
    } catch (error) {
      notify('error', getErrorMessage(error, failure))
      return null
    } finally {
      setIsSaving(false)
    }
  }

  const refreshLists = (orgId: string) => mutate((key) => isListKey(orgId, key))

  /** The response already is the new record, so it is cached instead of re-fetched: a re-fetch would count as another view in the access log. */
  const cacheChange = async (orgId: string, staff: StaffMember) => {
    await mutate(staffMemberKey(orgId, staff.id), staff, { revalidate: false })
    await mutate(staffActivityKey(orgId, staff.id))
    await refreshLists(orgId)
  }

  const addStaff = async (payload: CreateStaffPayload) => {
    const result = await run(async (orgId) => {
      const created = await createStaff(orgId, payload)
      await refreshLists(orgId)
      return created
    }, 'Could not add this person')
    if (!result) return null

    if (result.inviteEmailSent === false) {
      notify('warning', EMAIL_NOT_SENT, { autoClose: 6000 })
    } else {
      notify('success', `${result.staff.fullName} was added`, {
        description: result.inviteEmailSent
          ? 'We sent them an invite email.'
          : undefined,
      })
    }
    return result
  }

  const saveStaff = async (
    staffId: string,
    payload: UpdateStaffPayload,
    description?: string,
  ) => {
    const staff = await run(async (orgId) => {
      const updated = await updateStaff(orgId, staffId, payload)
      await cacheChange(orgId, updated)
      return updated
    }, 'Could not save these changes')
    if (staff) notify('success', 'Changes saved', { description })
    return staff
  }

  const endEmployment = async (
    staffId: string,
    endDate: string,
    reason: EndReason | null,
    record?: EndRecord,
  ) => {
    const staff = await run(async (orgId) => {
      const ended = await (record
        ? endStaff(orgId, staffId, endDate, reason, record)
        : endStaff(orgId, staffId, endDate, reason))
      await cacheChange(orgId, ended)
      return ended
    }, 'Could not end employment')
    if (staff) {
      const day = formatDateOnly(endDate)
      notify('success', `${staff.fullName}'s employment ends on ${day}`, {
        description: staff.endingOn
          ? `Status changes to Ended on ${day}.`
          : 'Status changed to Ended.',
      })
    }
    return staff
  }

  const eraseRecords = async (staff: StaffMember) => {
    const result = await run(async (orgId) => {
      const erased = await eraseStaffRecords(orgId, staff.id, false)
      await cacheChange(orgId, { ...staff, erasedAt: erased.erasedAt })
      return erased
    }, 'Could not erase these records')
    if (result) notify('success', `${staff.fullName}'s records were erased`)
    return result
  }

  const sendInvite = async (staffId: string) => {
    const result = await run(async (orgId) => {
      const sent = await inviteStaff(orgId, staffId)
      await cacheChange(orgId, sent.staff)
      return sent
    }, 'Could not send the invite')
    if (!result) return null

    if (result.inviteEmailSent) {
      notify('success', `Invite sent to ${result.staff.email}`)
    } else {
      notify('warning', EMAIL_NOT_SENT, { autoClose: 6000 })
    }
    return result
  }

  const updatePayCache = (
    orgId: string,
    staffId: string,
    change: (pay: PayData) => PayData,
  ) =>
    mutate<PayData>(
      staffPayKey(orgId, staffId),
      (pay) => (pay ? change(pay) : pay),
      { revalidate: false },
    )

  const savePayPackage = async (
    staffId: string,
    payload: PayPackagePayload,
    firstName: string,
  ) => {
    const pay = await run(async (orgId) => {
      const saved = await savePay(orgId, staffId, payload)
      await mutate(staffPayKey(orgId, staffId), saved, { revalidate: false })
      await mutate(staffActivityKey(orgId, staffId))
      return saved
    }, 'Could not save pay')
    if (pay) {
      notify('success', 'Pay saved', {
        description: `${firstName} can see it read-only in My work.`,
      })
    }
    return pay
  }

  const addGrant = async (
    staffId: string,
    payload: ShareGrantPayload,
    firstName: string,
  ) => {
    const grant = await run(async (orgId) => {
      const created = await addShareGrant(orgId, staffId, payload)
      await updatePayCache(orgId, staffId, (pay) => ({
        ...pay,
        grants: [created, ...pay.grants],
      }))
      await mutate(staffActivityKey(orgId, staffId))
      return created
    }, 'Could not add this grant')
    if (grant) {
      notify('success', 'Grant added', {
        description: `${firstName} can see it read-only in My work.`,
      })
    }
    return grant
  }

  const removeGrant = async (staffId: string, grantId: string) => {
    const removed = await run(async (orgId) => {
      await deleteShareGrant(orgId, staffId, grantId)
      await updatePayCache(orgId, staffId, (pay) => ({
        ...pay,
        grants: pay.grants.filter((grant) => grant.id !== grantId),
      }))
      await mutate(staffActivityKey(orgId, staffId))
      return true
    }, 'Could not remove this grant')
    if (removed) notify('success', 'Share grant removed')
    return removed
  }

  const requestAccess = async (ownerFirstName: string | null) => {
    const sent = await run(async (orgId) => {
      await requestPeopleAccess(orgId)
      await mutate(peopleAccessKey(orgId))
      return true
    }, 'Could not send your request')
    if (sent) {
      notify('success', 'Request sent', {
        description: `${
          ownerFirstName ?? 'The owner'
        } will see it in notifications.`,
      })
    }
    return sent
  }

  const saveBenefit = async (payload: BenefitPayload, benefitId?: string) => {
    const benefit = await run(async (orgId) => {
      const saved = benefitId
        ? await updateBenefit(orgId, benefitId, payload)
        : await createBenefit(orgId, payload)
      await mutate<Benefit[]>(
        benefitsKey(orgId),
        (benefits = []) => {
          const givenTo =
            benefits.find((item) => item.id === saved.id)?.givenTo ?? 0
          return [
            ...benefits.filter((item) => item.id !== saved.id),
            { ...saved, givenTo },
          ].sort((a, b) => a.name.localeCompare(b.name))
        },
        { revalidate: false },
      )
      return saved
    }, 'Could not save this benefit')
    if (benefit) {
      notify('success', `${benefit.name} ${benefitId ? 'saved' : 'added'}`, {
        description: "Tick it on anyone's Pay tab.",
      })
    }
    return benefit
  }

  const removeBenefit = async (benefit: Benefit) => {
    const removed = await run(async (orgId) => {
      await deleteBenefit(orgId, benefit.id)
      await mutate<Benefit[]>(
        benefitsKey(orgId),
        (benefits = []) => benefits.filter((item) => item.id !== benefit.id),
        { revalidate: false },
      )
      return true
    }, 'Could not delete this benefit')
    if (removed) notify('success', `${benefit.name} deleted`)
    return removed
  }

  const saveCommissionPlan = async (
    payload: CommissionPlanPayload,
    planId?: string,
  ) => {
    const plan = await run(async (orgId) => {
      const saved = planId
        ? await updateCommissionPlan(orgId, planId, payload)
        : await createCommissionPlan(orgId, payload)
      await mutate<CommissionPlan[]>(
        commissionPlansKey(orgId),
        (plans = []) => {
          const known = plans.find((item) => item.id === saved.id)
          return [
            ...plans.filter((item) => item.id !== saved.id),
            {
              ...saved,
              needsBands: false,
              peopleCount: known?.peopleCount,
              people: known?.people,
            },
          ].sort((a, b) => a.name.localeCompare(b.name))
        },
        { revalidate: false },
      )
      return saved
    }, 'Could not save this plan')
    if (plan) {
      notify('success', `${plan.name} saved`, {
        description: "Pick it on anyone's Pay tab.",
      })
    }
    return plan
  }

  const removeCommissionPlan = async (plan: CommissionPlan) => {
    const removed = await run(async (orgId) => {
      await deleteCommissionPlan(orgId, plan.id)
      await mutate<CommissionPlan[]>(
        commissionPlansKey(orgId),
        (plans = []) => plans.filter((item) => item.id !== plan.id),
        { revalidate: false },
      )
      return true
    }, 'Could not delete this plan')
    if (removed) notify('success', `${plan.name} deleted`)
    return removed
  }

  const cacheDocument = async (
    orgId: string,
    staffId: string,
    document: StaffDocument,
  ) => {
    await mutate<StaffDocument[]>(
      staffDocumentsKey(orgId, staffId),
      (documents = []) => [
        document,
        ...documents.filter((item) => item.id !== document.id),
      ],
      { revalidate: false },
    )
    await mutate(staffActivityKey(orgId, staffId))
  }

  const notifySent = (result: SendDocumentResult | null, email: string) => {
    if (!result) return
    if (result.emailSent) {
      notify('success', `Sent to ${email} for signing`)
    } else {
      notify(
        'warning',
        "Saved, but the email didn't go out. Use Send again to retry.",
        { autoClose: 6000 },
      )
    }
  }

  const saveDraft = (
    staff: StaffMember,
    template: DocumentTemplate,
    fields: DocumentFields,
  ) =>
    run(async (orgId) => {
      const saved = await saveStaffDocumentDraft(
        orgId,
        staff.id,
        template,
        fields,
      )
      await cacheDocument(orgId, staff.id, saved.document)
      await mutate(
        staffDocumentKey(orgId, staff.id, saved.document.id),
        saved,
        { revalidate: false },
      )
      return saved
    }, 'Could not save this document')

  const sendDraft = async (staff: StaffMember, documentId: string) => {
    const result = await run(async (orgId) => {
      const sent = await sendStaffDocumentDraft(orgId, staff.id, documentId)
      await cacheDocument(orgId, staff.id, sent.document)
      return sent
    }, 'Could not send this document')
    notifySent(result, staff.email)
    return result
  }

  const deleteDraft = (staffId: string, documentId: string) =>
    run(async (orgId) => {
      await deleteStaffDocumentDraft(orgId, staffId, documentId)
      await mutate<StaffDocument[]>(
        staffDocumentsKey(orgId, staffId),
        (documents = []) => documents.filter((item) => item.id !== documentId),
        { revalidate: false },
      )
      return true
    }, 'Could not delete this draft')

  const resendDocument = async (staff: StaffMember, documentId: string) => {
    const result = await run(async (orgId) => {
      const sent = await resendStaffDocument(orgId, staff.id, documentId)
      await cacheDocument(orgId, staff.id, sent.document)
      return sent
    }, 'Could not send this document again')
    notifySent(result, staff.email)
    return result
  }

  const downloadDocument = (staffId: string, document: StaffDocument) =>
    run(async (orgId) => {
      const response = await downloadStaffDocument(orgId, staffId, document.id)
      downloadBlobResponse(
        response.data,
        response.headers['content-disposition'],
        `${document.title}.pdf`,
      )
      return true
    }, 'Could not download this document')

  const retryCopy = async (staffId: string, documentId: string) => {
    const document = await run(async (orgId) => {
      const updated = await retryDocumentCopy(orgId, staffId, documentId)
      await cacheDocument(orgId, staffId, updated)
      return updated
    }, 'Could not finish this signed copy')
    if (document?.copyStatus === 'done') {
      notify('success', 'The signed copy is ready and emailed')
    } else if (document) {
      notify('warning', 'The signed copy still could not be finished')
    }
    return document
  }

  const addTask = async (
    staffId: string,
    task: {
      title: string
      dueOn: string | null
      description?: string | null
      owner?: TaskOwner | null
    },
  ) => {
    const created = await run(async (orgId) => {
      const saved = await addChecklistTask(orgId, staffId, task)
      await mutate<ChecklistTask[]>(checklistKey(orgId, staffId))
      return saved
    }, 'Could not add this task')
    if (created) notify('success', 'Task added')
    return created
  }

  const removeTask = (staffId: string, taskId: string) =>
    run(async (orgId) => {
      await deleteChecklistTask(orgId, staffId, taskId)
      await mutate<ChecklistTask[]>(
        checklistKey(orgId, staffId),
        (tasks = []) => tasks.filter((task) => task.id !== taskId),
        { revalidate: false },
      )
      return true
    }, 'Could not remove this task')

  const setNotarization = (
    staffId: string,
    documentId: string,
    needsNotarization: boolean,
  ) =>
    run(async (orgId) => {
      const document = await setDocumentNotarization(
        orgId,
        staffId,
        documentId,
        needsNotarization,
      )
      await cacheDocument(orgId, staffId, document)
      return document
    }, 'Could not update this document')

  const attachNotarizedScan = async (
    staffId: string,
    documentId: string,
    file: File,
  ) => {
    const document = await run(async (orgId) => {
      const updated = await uploadNotarizedScan(
        orgId,
        staffId,
        documentId,
        file,
      )
      await cacheDocument(orgId, staffId, updated)
      return updated
    }, 'Could not upload the notarized copy')
    if (document) notify('success', 'Notarized copy attached')
    return document
  }

  const downloadScan = (staffId: string, document: StaffDocument) =>
    run(async (orgId) => {
      const response = await downloadNotarizedScan(orgId, staffId, document.id)
      downloadBlobResponse(
        response.data,
        response.headers['content-disposition'],
        `${document.title} notarized`,
      )
      return true
    }, 'Could not download the notarized copy')

  const checkImport = (rows: ImportStaffRow[]) =>
    run((orgId) => checkStaffImport(orgId, rows), 'Could not check this file')

  const importStaff = (rows: ImportStaffRow[]) =>
    run((orgId) => startStaffImport(orgId, rows), 'Could not start the import')

  const refreshAfterImport = () =>
    organizationId ? refreshLists(organizationId) : undefined

  const exportAccessLog = (query: Omit<AccessLogQuery, 'limit' | 'offset'>) =>
    run(async (orgId) => {
      const rows = await fetchAccessLogRows(orgId, query)
      exportRowsToCsv(
        [
          'When',
          'Who opened it',
          'Role',
          'Whose data',
          'What was opened',
          'From',
          'IP address',
        ],
        rows.map((entry) => [
          entry.createdAt,
          entry.actorName,
          accessRoleLabel(entry.actorRole) ?? '',
          accessWhose(entry),
          accessWhat(entry),
          entry.source ?? '',
          entry.ip ?? '',
        ]),
        `access-log-${todayDateOnly()}.csv`,
      )
      return true
    }, 'Could not export the access log')

  const exportStaffCsv = () =>
    run(async (orgId) => {
      const staff = await fetchStaffExport(orgId)
      exportRowsToCsv(
        [
          'Email',
          'Full name',
          'Job title',
          'Department',
          'Manager email',
          'Start date',
          'Status',
          'Hired through',
        ],
        staff.map((person) => [
          person.email,
          person.fullName,
          person.jobTitle,
          person.department ?? '',
          person.managerEmail ?? '',
          person.startDate,
          person.status,
          person.hiredThroughAuxhr ? 'AuxHR' : 'Outside',
        ]),
        'staff.csv',
      )
      return true
    }, 'Could not export your staff')

  const saveProfile = async (profile: CompanyProfile) => {
    const saved = await run(async (orgId) => {
      const result = await saveCompanyProfile(orgId, profile)
      await mutate(companyProfileKey(orgId), result, { revalidate: false })
      return result
    }, 'Could not save the company profile')
    if (saved) notify('success', 'Company profile saved')
    return saved
  }

  const fillProfileFromFile = (file: File) =>
    run(
      (orgId) => fillCompanyProfileFromFile(orgId, file),
      'Could not read this document',
    )

  return {
    addStaff,
    saveStaff,
    endEmployment,
    eraseRecords,
    sendInvite,
    savePayPackage,
    addGrant,
    removeGrant,
    requestAccess,
    saveBenefit,
    removeBenefit,
    saveCommissionPlan,
    removeCommissionPlan,
    saveDraft,
    sendDraft,
    deleteDraft,
    resendDocument,
    retryCopy,
    downloadDocument,
    addTask,
    removeTask,
    setNotarization,
    attachNotarizedScan,
    downloadScan,
    checkImport,
    importStaff,
    refreshAfterImport,
    exportAccessLog,
    exportStaffCsv,
    saveProfile,
    fillProfileFromFile,
    isSaving,
  }
}
