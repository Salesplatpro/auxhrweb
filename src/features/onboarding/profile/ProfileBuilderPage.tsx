import { FormikProvider, getIn, useFormik } from 'formik'
import React, { useEffect, useRef, useState } from 'react'
import {
  LuArrowLeft,
  LuArrowRight,
  LuBuilding2,
  LuGlobe,
  LuRefreshCw,
  LuSparkle,
  LuSparkles,
  LuUser,
} from 'react-icons/lu'
import { useNavigate } from 'react-router-dom'

import { Alert } from '@/components/feedback'
import { TextArea, TextInput } from '@/components/forms'
import { LocationSelect } from '@/components/forms/LocationSelect'
import { RoleMultiSelect } from '@/components/forms/Roles/RoleMultiSelect'
import {
  COMPENSATION_PERIOD_OPTIONS,
  EXPERIENCE_LEVEL_OPTIONS,
  PROFILE_CURRENCY_OPTIONS,
  Select,
} from '@/components/forms/Select'
import { ValidationSchemaProvider } from '@/components/forms/ValidatedForm'
import { PageShell } from '@/components/layout/PageShell'
import { Button } from '@/components/ui/Button'
import { SegmentedControl } from '@/components/ui/SegmentedControl'
import { TipCard } from '@/components/ui/TipCard'
import ProfilePic from '@/features/profile/components/ProfilePic'
import { useProfile } from '@/features/profile/hooks/useProfile'
import { useUpdateProfile } from '@/features/profile/hooks/useUpdateProfile'
import { useUploadCv } from '@/features/profile/hooks/useUploadCv'
import { ProfileUser } from '@/features/profile/types'
import { useGetRoleQuery } from '@/redux/api/talent'
import { getIncompleteProfileFields } from '@/utils/calculateProgress'
import { focusFieldByName } from '@/utils/focusField'
import { getErrorMessage } from '@/utils/getErrorMessage'
import { openCv } from '@/utils/openCv'
import { notify } from '@/utils/toastNotifications'
import { Role } from '@/utils/types'

import { useDraftAutosave } from '../company/draftStorage'
import { OnboardingShell } from '../components/OnboardingShell'
import {
  WizardCard,
  WizardIntro,
  WizardLayout,
} from '../components/WizardLayout'
import { OnboardingDoneState } from '../done/OnboardingDoneState'
import { matchTeaserCount } from '../matchTeaser'
import { ONBOARDING_PATHS } from '../paths'
import { CvField } from './CvField'
import {
  BIO_MAX_LENGTH,
  buildBuilderBaseline,
  buildBuilderValues,
  buildProfilePatch,
  cvFileError,
  describeCvReading,
  formatFileSize,
  formatSalaryRange,
  levelForExperience,
  PROFILE_STEP_FIELDS,
  profileBuilderSchema,
  ProfileBuilderValues,
  ROLE_LIMIT,
  roleCapFor,
  rolesLocked,
  stepForCompletionField,
} from './profileBuilder'
import styles from './ProfileBuilderPage.module.scss'
import {
  isProfileDraftBlank,
  readProfileDraft,
  useProfileDraft,
} from './profileDraft'
import { TalentPreviewCard } from './TalentPreviewCard'

const TALENT_HOME = '/talentDashboard'
const CV_READ_POLL_MS = 3000
const CV_READ_POLL_LIMIT = 10

const STEPS = [
  {
    title: 'About you',
    description: 'Name, bio, roles and experience',
    cardTitle: 'About you',
    cardSubtitle: 'Tell recruiters who you are in a few lines.',
  },
  {
    title: 'Location, pay & CV',
    description: 'Where you work, what you earn, your CV',
    cardTitle: 'Location, pay & CV',
    cardSubtitle: 'Recruiters filter by these, so be accurate.',
  },
]

const TIP = {
  icon: <LuSparkle />,
  title: 'Tip',
  body: 'Profiles with a CV and salary range get matched more often. Only recruiters you apply to see your pay range.',
}

const WORK_TYPE_OPTIONS = [
  { value: 'remote', label: 'Remote', icon: <LuGlobe /> },
  { value: 'hybrid', label: 'Hybrid', icon: <LuRefreshCw /> },
  { value: 'onSite', label: 'On-site', icon: <LuBuilding2 /> },
]

const digitsOnly = (value: string) => value.replace(/\D/g, '')

const withCommas = (value: string) =>
  value ? Number(value).toLocaleString('en') : ''

const fieldAnchor = (field: string) =>
  field === 'location' ? 'location.country' : field

const useRoleNames = (ids: string[]) => {
  const { data } = useGetRoleQuery({})
  const roles: Role[] = Array.isArray(data?.data)
    ? data.data
    : Array.isArray(data?.data?.roles)
    ? data.data.roles
    : []
  return ids
    .map((id) => roles.find((role) => String(role.id) === id)?.name)
    .filter(Boolean) as string[]
}

/**
 * onboarding: the two-step wizard before the dashboard. apply: the same steps inside the apply
 * flow, handing back to it when done. edit: both sections on one page from the dashboard.
 */
export type ProfileBuilderMode = 'onboarding' | 'apply' | 'edit'

type ProfileBuilderProps = {
  profile: ProfileUser
  mode: ProfileBuilderMode
  onFinish?: () => Promise<void> | void
}

export const ProfileBuilder = ({
  profile,
  mode,
  onFinish,
}: ProfileBuilderProps) => {
  const navigate = useNavigate()
  const { mutate } = useProfile()
  const { saveProfile } = useUpdateProfile()
  const { uploadCv, isUploading, progress } = useUploadCv()
  const [step, setStep] = useState(0)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [missing, setMissing] = useState<string[]>([])
  const [cvName, setCvName] = useState<string | null>(
    profile.cvFileName ?? (profile.cvUploadedAt ? 'Your CV' : null),
  )
  const [cvSize, setCvSize] = useState<number | null>(null)
  const [cvError, setCvError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [cvPolls, setCvPolls] = useState(0)
  const saving = useRef(false)
  const baseline = useRef(buildBuilderBaseline(profile))
  const roleCap = useRef(roleCapFor(baseline.current.role.length)).current
  const locked = rolesLocked(profile)
  const draft = useProfileDraft(profile.id)

  const formik = useFormik<ProfileBuilderValues>({
    initialValues: {
      ...buildBuilderValues(profile),
      ...readProfileDraft(profile.id, profile.updatedAt),
    },
    validationSchema: profileBuilderSchema,
    onSubmit: () => undefined,
  })
  const { values } = formik
  const roleNames = useRoleNames(values.role)
  const draftSaved = useDraftAutosave(
    draft.key,
    { baseUpdatedAt: profile.updatedAt ?? null, values },
    draft.cleared,
    isProfileDraftBlank,
  )

  const cvReading = profile.cvParseStatus
  const pollingCv = cvReading === 'pending' && cvPolls < CV_READ_POLL_LIMIT
  useEffect(() => {
    if (!pollingCv) return
    const timer = window.setTimeout(() => {
      setCvPolls((count) => count + 1)
      void mutate()
    }, CV_READ_POLL_MS)
    return () => window.clearTimeout(timer)
  }, [pollingCv, cvPolls, mutate])

  const fieldError = (field: string) =>
    getIn(formik.touched, field) &&
    typeof getIn(formik.errors, field) === 'string'
      ? (getIn(formik.errors, field) as string)
      : undefined

  const validateStep = async (index: number) => {
    const errors = await formik.validateForm()
    const fields = PROFILE_STEP_FIELDS[index]
    await formik.setTouched(
      {
        ...formik.touched,
        ...Object.fromEntries(
          fields.map((field) => [
            field,
            field === 'location' ? { country: { name: true } } : true,
          ]),
        ),
      },
      false,
    )
    const failing = fields.find((field) => getIn(errors, field))
    if (failing) {
      focusFieldByName(fieldAnchor(failing))
      return false
    }
    return true
  }

  const save = async () => {
    const patch = buildProfilePatch(baseline.current, values)
    if (Object.keys(patch).length === 0) {
      const fresh = await mutate()
      return fresh?.data?.user
    }
    const user = await saveProfile(patch)
    baseline.current = { ...values }
    draft.clear()
    return user
  }

  const run = async (task: () => Promise<void>) => {
    if (saving.current) return
    saving.current = true
    setIsSaving(true)
    setSaveError(null)
    try {
      await task()
    } catch (err) {
      setSaveError(
        getErrorMessage(err, 'We could not save your profile. Try again.'),
      )
    } finally {
      saving.current = false
      setIsSaving(false)
    }
  }

  const continueStep = () =>
    run(async () => {
      if (!(await validateStep(0))) return
      await save()
      setMissing([])
      setStep(1)
    })

  const finish = () =>
    run(async () => {
      if (isUploading) return
      if (mode === 'edit' && !(await validateStep(0))) return
      if (!(await validateStep(1))) return
      if (!cvName) {
        setCvError('Upload your CV to finish.')
        focusFieldByName('cv')
        return
      }
      const user = await save()
      if (user?.profileCompletion?.isProfileComplete) {
        setMissing([])
        if (mode === 'edit') {
          notify('success', 'Your profile was saved')
          return
        }
        draft.cleared.current = true
        draft.clear()
        if (mode === 'apply') await onFinish?.()
        else navigate(ONBOARDING_PATHS.profileDone, { replace: true })
        return
      }
      const incomplete = getIncompleteProfileFields(values, !!cvName)
      if (incomplete.length > 0) {
        setMissing(incomplete.map((field) => field.message))
        setStep(stepForCompletionField(incomplete[0].name))
        return
      }
      setSaveError(
        "We saved your profile, but it isn't complete yet. Check each field and try again.",
      )
    })

  const handleCv = async (file: File) => {
    const problem = cvFileError(file)
    if (problem) {
      setCvError(problem)
      return
    }
    const previous = cvName
    const previousSize = cvSize
    setCvError(null)
    setCvName(file.name)
    setCvSize(file.size)
    try {
      await uploadCv(file)
      setCvPolls(0)
    } catch (err) {
      setCvName(previous)
      setCvSize(previousSize)
      setCvError(
        getErrorMessage(err, 'We could not upload your CV. Try again.'),
      )
    }
  }

  const location = [
    values.location.city.name,
    values.location.state.name,
    values.location.country.name,
  ]
    .filter(Boolean)
    .join(', ')
  const workTypes = WORK_TYPE_OPTIONS.filter((option) =>
    values.workType.includes(option.value as never),
  )
    .map((option) => option.label)
    .join(', ')
  const headline = [
    values.experience,
    workTypes,
    values.location.city.name || values.location.state.name,
  ]
    .filter(Boolean)
    .join(' · ')
  const percentage = profile.profileCompletion?.percentage ?? 0
  const period = values.compensationPeriod === 'monthly' ? 'month' : 'year'
  const busy = isSaving || isUploading
  const canLeave = !!profile.profileCompletion?.canProceedToPlatform
  const reading =
    cvReading === 'done'
      ? describeCvReading(profile.cvYearsExperience, profile.cvSkills)
      : null
  const cvDetail =
    [
      cvSize != null ? formatFileSize(cvSize) : null,
      pollingCv ? 'Reading your CV…' : reading,
    ]
      .filter(Boolean)
      .join(' · ') || null
  const skillCount = cvReading === 'done' ? profile.cvSkills?.length ?? 0 : 0

  const talentId = profile.id
  const openOwnCv =
    talentId && profile.cvUploadedAt
      ? () =>
          void openCv({ talentId, notFoundMessage: 'Could not open your CV' })
      : undefined

  const aboutFields = (
    <>
      <TextInput
        title="Full name"
        name="fullName"
        label="fullName"
        autoComplete="name"
        icon={<LuUser />}
        value={values.fullName}
        onChange={formik.handleChange}
        onBlur={formik.handleBlur}
        placeholder="Tunde Bakare"
      />
      <div data-tour="profile-bio">
        <TextArea
          title="Short bio"
          name="bio"
          value={values.bio}
          maxLength={BIO_MAX_LENGTH}
          onChange={formik.handleChange}
          onBlur={formik.handleBlur}
          placeholder="What you do and what you're great at."
        />
      </div>
      <div className={styles.roles} data-field="role" data-tour="profile-role">
        <div className={styles.rolesHead}>
          <span className={styles.label}>
            Roles you want
            <span className={styles.required} aria-hidden>
              *
            </span>
          </span>
          <span className={styles.counter}>
            {values.role.length} of {roleCap}
          </span>
        </div>
        <RoleMultiSelect
          name="role"
          value={values.role}
          creatable
          disabled={locked}
          onChange={(next) => {
            if (next.length > roleCap) return
            formik.setFieldValue('role', next)
          }}
          error={fieldError('role')}
        />
        <p className={styles.hint}>
          {locked
            ? "You've used all 3 role changes, so your roles are fixed."
            : `Pick up to ${ROLE_LIMIT} roles. We match you to jobs for these. Can't find your role? Type it and press Enter.`}
        </p>
      </div>
      <div className={styles.stack} data-tour="profile-fit">
        <div className={styles.pair}>
          <Select
            name="experience"
            label="Experience"
            options={EXPERIENCE_LEVEL_OPTIONS}
            value={values.experience}
            onChange={(value) => {
              formik.setFieldValue('experience', value)
              formik.setFieldTouched('experience', true, false)
            }}
            placeholder="Select your experience"
            error={fieldError('experience')}
          />
          <TextInput
            title="Level"
            name="level"
            label="level"
            value={levelForExperience(values.experience) || '—'}
            disabled
          />
        </div>
        <div className={styles.group} data-field="workType">
          <span className={styles.label}>
            Work type
            <span className={styles.required} aria-hidden>
              *
            </span>
          </span>
          <SegmentedControl
            multiple
            label="Work type"
            options={WORK_TYPE_OPTIONS}
            value={values.workType}
            onChange={(next) => {
              formik.setFieldValue('workType', next)
              formik.setFieldTouched('workType', true, false)
            }}
          />
          {fieldError('workType') && (
            <p className={styles.error} role="alert">
              {fieldError('workType')}
            </p>
          )}
        </div>
      </div>
    </>
  )

  const payFields = (
    <>
      <LocationSelect
        value={values.location}
        onChange={(next) => {
          formik.setFieldValue('location', next)
          formik.setFieldTouched(
            'location',
            { country: { name: true } } as never,
            false,
          )
        }}
        countryRequired
        errors={{ country: fieldError('location.country.name') }}
      />
      <div className={styles.stack} data-tour="profile-salary">
        <div className={styles.pay}>
          <Select
            name="currency"
            label="Currency"
            options={PROFILE_CURRENCY_OPTIONS}
            value={values.currency}
            onChange={(value) => formik.setFieldValue('currency', value)}
            error={fieldError('currency')}
          />
          <TextInput
            title={`Min salary / ${period}`}
            name="minSalary"
            label="minSalary"
            inputMode="numeric"
            value={withCommas(values.minSalary)}
            onChange={(event) =>
              formik.setFieldValue('minSalary', digitsOnly(event.target.value))
            }
            onBlur={formik.handleBlur}
            placeholder="6,000,000"
          />
          <TextInput
            title={`Max salary / ${period}`}
            name="maxSalary"
            label="maxSalary"
            inputMode="numeric"
            value={withCommas(values.maxSalary)}
            onChange={(event) =>
              formik.setFieldValue('maxSalary', digitsOnly(event.target.value))
            }
            onBlur={formik.handleBlur}
            placeholder="9,000,000"
          />
        </div>
        <div className={styles.pair}>
          <Select
            name="compensationPeriod"
            label="Pay period"
            options={COMPENSATION_PERIOD_OPTIONS}
            value={values.compensationPeriod}
            onChange={(value) =>
              formik.setFieldValue('compensationPeriod', value)
            }
            error={fieldError('compensationPeriod')}
          />
        </div>
      </div>
      <div data-tour="profile-cv">
        <CvField
          fileName={cvName}
          detail={cvDetail}
          progress={progress}
          isUploading={isUploading}
          error={cvError}
          onSelect={(file) => void handleCv(file)}
          onOpen={mode === 'edit' ? openOwnCv : undefined}
        />
      </div>
    </>
  )

  const alerts = (
    <>
      {saveError && <Alert variant="error">{saveError}</Alert>}
      {missing.length > 0 && (
        <Alert variant="warning" title="A few things are missing">
          <ul className={styles.missing}>
            {missing.map((message) => (
              <li key={message}>{message}</li>
            ))}
          </ul>
        </Alert>
      )}
    </>
  )

  const card =
    mode === 'edit' ? (
      <WizardCard
        title="Your profile"
        subtitle="Recruiters see this when you apply, so keep it current."
        draftSaved={draftSaved}
        footer={
          <Button
            type="submit"
            variant="ink"
            size="xl"
            pill
            loading={isSaving}
            disabled={isUploading}>
            Save profile
          </Button>
        }>
        {alerts}
        <h3 className={styles.section}>{STEPS[0].title}</h3>
        {aboutFields}
        <h3 className={styles.section}>{STEPS[1].title}</h3>
        {payFields}
      </WizardCard>
    ) : (
      <WizardCard
        step={step + 1}
        total={STEPS.length}
        title={STEPS[step].cardTitle}
        subtitle={STEPS[step].cardSubtitle}
        draftSaved={draftSaved}
        footer={
          step === 0 ? (
            <>
              {mode === 'onboarding' && canLeave && (
                <Button
                  type="button"
                  variant="outline"
                  size="xl"
                  pill
                  disabled={busy}
                  onClick={() => navigate(TALENT_HOME)}>
                  Finish later
                </Button>
              )}
              <Button
                type="submit"
                variant="ink"
                size="xl"
                pill
                loading={isSaving}
                iconEnd={<LuArrowRight />}>
                Continue
              </Button>
            </>
          ) : (
            <>
              <Button
                type="button"
                variant="outline"
                size="xl"
                pill
                icon={<LuArrowLeft />}
                disabled={busy}
                onClick={() => setStep(0)}>
                Back
              </Button>
              <Button
                type="submit"
                variant="ink"
                size="xl"
                pill
                loading={isSaving}
                disabled={isUploading}
                iconEnd={<LuArrowRight />}>
                Finish profile
              </Button>
            </>
          )
        }>
        {alerts}
        {step === 0 ? aboutFields : payFields}
      </WizardCard>
    )

  const intro =
    mode === 'edit' ? (
      <WizardIntro
        eyebrow="Your profile"
        title="Keep your profile current"
        lead="AuxHR uses it to match you to jobs and pre-fill every application."
        tip={TIP}
      />
    ) : (
      <WizardIntro
        eyebrow="Your profile"
        title="Let's build your profile"
        lead="Fill this once. AuxHR uses it to match you to jobs and pre-fill every application."
        steps={STEPS}
        current={step}
        tip={TIP}
      />
    )

  const content = (
    <FormikProvider value={formik}>
      <ValidationSchemaProvider schema={profileBuilderSchema}>
        <WizardLayout
          intro={intro}
          previewLabel="How recruiters see you"
          preview={
            <>
              {mode === 'edit' && <ProfilePic />}
              <TalentPreviewCard
                fullName={values.fullName}
                avatarUrl={profile.profileImageUrl}
                headline={headline}
                percentage={percentage}
                roles={roleNames}
                bio={values.bio}
                location={location}
                salary={formatSalaryRange(
                  values.currency,
                  values.minSalary,
                  values.maxSalary,
                  values.compensationPeriod,
                )}
                cvName={cvName}
                skillCount={skillCount}
              />
              {mode === 'onboarding' && step === 1 && (
                <TipCard variant="glass" icon={<LuSparkles />}>
                  {matchTeaserCount(profile.id)} open roles already match your
                  profile. You&apos;ll see them on your dashboard.
                </TipCard>
              )}
            </>
          }>
          <form
            noValidate
            data-tour="profile-form"
            onSubmit={(event) => {
              event.preventDefault()
              void (mode === 'edit' || step === 1 ? finish() : continueStep())
            }}>
            {card}
          </form>
        </WizardLayout>
      </ValidationSchemaProvider>
    </FormikProvider>
  )

  if (mode === 'edit') return <PageShell wide>{content}</PageShell>
  if (mode === 'apply') return content
  return (
    <OnboardingShell
      account={{
        firstName: profile.firstName,
        lastName: profile.lastName,
        avatarUrl: profile.profileImageUrl,
        subtitle: `Talent · Profile ${percentage}%`,
      }}>
      {content}
    </OnboardingShell>
  )
}

type ProfileBuilderPageProps = {
  mode?: ProfileBuilderMode
  onFinish?: () => Promise<void> | void
}

export const ProfileBuilderPage = ({
  mode = 'onboarding',
  onFinish,
}: ProfileBuilderPageProps) => {
  const { profile, isLoading, error, mutate } = useProfile()

  if (!profile) {
    return (
      <OnboardingDoneState
        isLoading={isLoading || !error}
        error={error}
        onRetry={() => void mutate()}
      />
    )
  }

  return <ProfileBuilder profile={profile} mode={mode} onFinish={onFinish} />
}

export default ProfileBuilderPage
