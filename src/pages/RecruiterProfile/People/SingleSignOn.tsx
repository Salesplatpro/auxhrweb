import React, { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import useSWR from 'swr'

import { Alert } from '@/components/feedback/Alert'
import { Select } from '@/components/forms/Select'
import { TextArea } from '@/components/forms/TextArea'
import { TextInput } from '@/components/forms/TextInput'
import { PageHero } from '@/components/layout/PageHero'
import { PagePanel } from '@/components/layout/PagePanel'
import { PageShell } from '@/components/layout/PageShell'
import { Button, EmptyState } from '@/components/ui'
import { Breadcrumb } from '@/components/ui/Breadcrumb'
import { Pill } from '@/components/ui/Pill'
import { Spinner } from '@/components/ui/Spinner'
import { DirectoryPanel } from '@/features/people/components/sso/DirectoryPanel'
import ssoStyles from '@/features/people/components/sso/Sso.module.scss'
import { usePeopleAccess } from '@/features/people/hooks/usePeopleAccess'
import { peoplePaths } from '@/features/people/paths'
import {
  addSsoDomain,
  fetchSso,
  removeSsoDomain,
  saveSso,
  ssoKey,
  startSsoTest,
  verifySsoDomain,
} from '@/features/people/services/ssoService'
import {
  SsoInput,
  SsoProtocol,
  SsoProvider,
  SsoView,
} from '@/features/people/ssoTypes'
import { getErrorMessage } from '@/utils/getErrorMessage'
import { notify } from '@/utils/toastNotifications'

const PROVIDERS: Array<{ value: SsoProvider; label: string }> = [
  { value: 'entra', label: 'Microsoft Entra ID' },
  { value: 'okta', label: 'Okta' },
  { value: 'google', label: 'Google Workspace' },
  { value: 'other', label: 'Another provider' },
]
const PROTOCOLS: Array<{ value: SsoProtocol; label: string }> = [
  { value: 'oidc', label: 'OpenID Connect' },
  { value: 'saml', label: 'SAML 2.0' },
]
const YES_NO = [
  { value: 'on', label: 'On' },
  { value: 'off', label: 'Off' },
]

interface Form {
  protocol: SsoProtocol
  provider: SsoProvider
  issuer: string
  clientId: string
  clientSecret: string
  entryPoint: string
  idpIssuer: string
  certificate: string
  enabled: boolean
  passwordSignIn: boolean
  blockOutsideDomain: boolean
  allowedOutside: string
}

const formOf = (view: SsoView): Form => ({
  protocol: view.protocol,
  provider: view.provider,
  issuer: view.oidc.issuer,
  clientId: view.oidc.clientId,
  clientSecret: '',
  entryPoint: view.saml.entryPoint,
  idpIssuer: view.saml.idpIssuer,
  certificate: '',
  enabled: view.enabled,
  passwordSignIn: view.passwordSignIn,
  blockOutsideDomain: view.blockOutsideDomain,
  allowedOutside: view.allowedOutside.join('\n'),
})

const inputOf = (form: Form): SsoInput => ({
  protocol: form.protocol,
  provider: form.provider,
  oidc: {
    issuer: form.issuer,
    clientId: form.clientId,
    ...(form.clientSecret ? { clientSecret: form.clientSecret } : {}),
  },
  saml: {
    entryPoint: form.entryPoint,
    idpIssuer: form.idpIssuer,
    certificate: form.certificate,
  },
  enabled: form.enabled,
  passwordSignIn: form.passwordSignIn,
  blockOutsideDomain: form.blockOutsideDomain,
  allowedOutside: form.allowedOutside
    .split(/[\s,;]+/)
    .map((email) => email.trim())
    .filter(Boolean),
})

const statusOf = (view: SsoView) => {
  if (view.enabled) return { tone: 'success' as const, label: 'Connected' }
  if (view.testedAt)
    return { tone: 'warning' as const, label: 'Tested, turned off' }
  return { tone: 'neutral' as const, label: 'Not connected' }
}

/** PMS-64: how people sign in to this company, and the directory that keeps its people in step. */
export const SingleSignOn = () => {
  const { organizationId } = usePeopleAccess()
  const { data, isLoading, error, mutate } = useSWR(
    organizationId ? ssoKey(organizationId) : null,
    fetchSso,
  )
  const [params, setParams] = useSearchParams()
  const [form, setForm] = useState<Form | null>(null)
  const [newDomain, setNewDomain] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [isBusy, setIsBusy] = useState(false)

  useEffect(() => {
    if (data) setForm(formOf(data))
  }, [data])

  useEffect(() => {
    if (params.get('tested') !== '1') return
    notify('success', 'Test sign-in passed.')
    params.delete('tested')
    setParams(params, { replace: true })
    void mutate()
  }, [params, setParams, mutate])

  const set = <K extends keyof Form>(key: K, value: Form[K]) =>
    setForm((current) => (current ? { ...current, [key]: value } : current))

  const isDirty =
    !!data && !!form && JSON.stringify(formOf(data)) !== JSON.stringify(form)

  const run = async (work: () => Promise<unknown>, failure: string) => {
    setIsBusy(true)
    try {
      await work()
      await mutate()
    } catch (err) {
      notify('error', getErrorMessage(err, failure))
    } finally {
      setIsBusy(false)
    }
  }

  const save = async () => {
    if (!organizationId || !form) return
    setIsSaving(true)
    try {
      await saveSso(organizationId, inputOf(form))
      notify('success', 'Single sign-on saved.')
      await mutate()
    } catch (err) {
      notify('error', getErrorMessage(err, 'Could not save single sign-on.'))
    } finally {
      setIsSaving(false)
    }
  }

  const test = async () => {
    if (!organizationId) return
    setIsBusy(true)
    try {
      const { redirectUrl } = await startSsoTest(organizationId)
      window.location.assign(redirectUrl)
    } catch (err) {
      notify('error', getErrorMessage(err, 'Could not start the test sign-in.'))
      setIsBusy(false)
    }
  }

  const status = data ? statusOf(data) : null

  return (
    <PageShell wide>
      <Breadcrumb
        items={[
          { label: 'People', to: peoplePaths.employees },
          { label: 'Org chart', to: peoplePaths.orgChart },
          { label: 'Single sign-on' },
        ]}
      />
      <PageHero
        compact
        kicker="People"
        title="Single sign-on and directory"
        lead="People sign in with your own identity provider, and your directory keeps their records in step."
        actions={
          <>
            <Button
              variant="outline"
              disabled={!data || isDirty || isBusy}
              onClick={() => void test()}>
              Test sign-in
            </Button>
            <Button
              disabled={!isDirty}
              loading={isSaving}
              onClick={() => void save()}>
              Save changes
            </Button>
          </>
        }
      />
      {isLoading ? (
        <Spinner />
      ) : error || !data || !form || !organizationId ? (
        <EmptyState
          title="Couldn't load single sign-on"
          description="Only the company's creator can see this page."
        />
      ) : (
        <>
          <PagePanel
            title="Single sign-on"
            hint="Turn it on after a test sign-in passes and a company domain is verified.">
            <div className={ssoStyles.stack}>
              {status && (
                <div className={ssoStyles.row}>
                  <Pill tone={status.tone}>{status.label}</Pill>
                  {data.testedAt && (
                    <span className={ssoStyles.muted}>Test sign-in passed</span>
                  )}
                </div>
              )}
              <div className={ssoStyles.fields}>
                <Select
                  label="Identity provider"
                  name="ssoProvider"
                  value={form.provider}
                  options={PROVIDERS}
                  onChange={(value) => set('provider', value as SsoProvider)}
                />
                <Select
                  label="Protocol"
                  name="ssoProtocol"
                  value={form.protocol}
                  options={PROTOCOLS}
                  onChange={(value) => set('protocol', value as SsoProtocol)}
                />
              </div>
              {form.protocol === 'oidc' ? (
                <div className={ssoStyles.fields}>
                  <TextInput
                    title="Issuer address"
                    name="ssoIssuer"
                    label="Issuer address"
                    value={form.issuer}
                    placeholder="https://login.microsoftonline.com/<tenant id>/v2.0"
                    onChange={(event) => set('issuer', event.target.value)}
                  />
                  <TextInput
                    title="Client ID"
                    name="ssoClientId"
                    label="Client ID"
                    value={form.clientId}
                    onChange={(event) => set('clientId', event.target.value)}
                  />
                  <TextInput
                    title="Client secret"
                    name="ssoClientSecret"
                    label="Client secret"
                    type="password"
                    value={form.clientSecret}
                    placeholder={
                      data.oidc.hasSecret ? 'Saved. Leave blank to keep it' : ''
                    }
                    onChange={(event) =>
                      set('clientSecret', event.target.value)
                    }
                  />
                </div>
              ) : (
                <div className={ssoStyles.stack}>
                  <div className={ssoStyles.fields}>
                    <TextInput
                      title="Sign-in address"
                      name="ssoEntryPoint"
                      label="Sign-in address"
                      value={form.entryPoint}
                      onChange={(event) =>
                        set('entryPoint', event.target.value)
                      }
                    />
                    <TextInput
                      title="Identity provider issuer"
                      name="ssoIdpIssuer"
                      label="Identity provider issuer"
                      value={form.idpIssuer}
                      onChange={(event) => set('idpIssuer', event.target.value)}
                    />
                  </div>
                  <TextArea
                    title="Signing certificate"
                    name="ssoCertificate"
                    value={form.certificate}
                    rows={5}
                    placeholder={
                      data.saml.hasCertificate
                        ? 'Saved. Paste a new certificate to replace it'
                        : '-----BEGIN CERTIFICATE-----'
                    }
                    onChange={(event) => set('certificate', event.target.value)}
                  />
                </div>
              )}
              {data.serviceProvider && (
                <div className={ssoStyles.stack}>
                  <span className={ssoStyles.muted}>
                    Enter these in your identity provider.
                  </span>
                  {form.protocol === 'oidc' ? (
                    <div className={ssoStyles.field}>
                      <span className={ssoStyles.label}>Redirect address</span>
                      <code className={ssoStyles.code}>
                        {data.serviceProvider.redirectUri}
                      </code>
                    </div>
                  ) : (
                    <>
                      <div className={ssoStyles.field}>
                        <span className={ssoStyles.label}>Entity ID</span>
                        <code className={ssoStyles.code}>
                          {data.serviceProvider.entityId}
                        </code>
                      </div>
                      <div className={ssoStyles.field}>
                        <span className={ssoStyles.label}>
                          Reply address (ACS)
                        </span>
                        <code className={ssoStyles.code}>
                          {data.serviceProvider.acsUrl}
                        </code>
                      </div>
                    </>
                  )}
                </div>
              )}
              <div className={ssoStyles.fields}>
                <Select
                  label="Single sign-on"
                  name="ssoEnabled"
                  value={form.enabled ? 'on' : 'off'}
                  options={YES_NO}
                  onChange={(value) => set('enabled', value === 'on')}
                />
                <Select
                  label="Sign in with a password too"
                  name="ssoPassword"
                  value={form.passwordSignIn ? 'on' : 'off'}
                  options={YES_NO}
                  disabled={!form.enabled}
                  onChange={(value) => set('passwordSignIn', value === 'on')}
                />
                <Select
                  label="People outside the domain"
                  name="ssoOutside"
                  value={form.blockOutsideDomain ? 'on' : 'off'}
                  options={[
                    {
                      value: 'on',
                      label: 'Blocked unless the owner adds them',
                    },
                    { value: 'off', label: 'Allowed' },
                  ]}
                  onChange={(value) =>
                    set('blockOutsideDomain', value === 'on')
                  }
                />
              </div>
              <span className={ssoStyles.muted}>
                With the password off, everyone except you must use single
                sign-on. Sessions already open stay open until they expire.
              </span>
              {form.blockOutsideDomain && (
                <TextArea
                  title="Allowed addresses outside the domain"
                  name="ssoAllowedOutside"
                  value={form.allowedOutside}
                  rows={3}
                  placeholder="One email address per line"
                  onChange={(event) =>
                    set('allowedOutside', event.target.value)
                  }
                />
              )}
            </div>
          </PagePanel>
          <PagePanel
            title="Company domains"
            hint="Only a domain you prove you own can sign people in.">
            <div className={ssoStyles.stack}>
              {data.domains.map((domain) => (
                <div key={domain.id} className={ssoStyles.domain}>
                  <div className={ssoStyles.row}>
                    <strong>{domain.domain}</strong>
                    <Pill
                      tone={domain.verified ? 'success' : 'warning'}
                      size="sm">
                      {domain.verified ? 'Verified' : 'Waiting for DNS record'}
                    </Pill>
                    {!domain.verified && (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={isBusy}
                        onClick={() =>
                          void run(
                            () => verifySsoDomain(organizationId, domain.id),
                            'Could not check the domain.',
                          )
                        }>
                        Check now
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={isBusy}
                      onClick={() =>
                        void run(
                          () => removeSsoDomain(organizationId, domain.id),
                          'Could not remove the domain.',
                        )
                      }>
                      Remove
                    </Button>
                  </div>
                  {!domain.verified && (
                    <span className={ssoStyles.muted}>
                      Add a TXT record named <code>{domain.recordName}</code>{' '}
                      with the value <code>{domain.recordValue}</code>. DNS can
                      take a while to update.
                    </span>
                  )}
                </div>
              ))}
              <div className={ssoStyles.row}>
                <TextInput
                  title="Domain"
                  name="ssoNewDomain"
                  label="Domain"
                  value={newDomain}
                  placeholder="acme.com"
                  onChange={(event) => setNewDomain(event.target.value)}
                />
                <Button
                  variant="outline"
                  disabled={!newDomain.trim() || isBusy}
                  onClick={() =>
                    void run(async () => {
                      await addSsoDomain(organizationId, newDomain)
                      setNewDomain('')
                    }, 'Could not add the domain.')
                  }>
                  Add domain
                </Button>
              </div>
            </div>
          </PagePanel>
          {isDirty && (
            <Alert variant="info">
              Save your changes before testing the sign-in. Changing the
              provider turns single sign-on off and brings passwords back until
              you test again.
            </Alert>
          )}
          <DirectoryPanel
            organizationId={organizationId}
            view={data}
            onChange={() => void mutate()}
          />
        </>
      )}
    </PageShell>
  )
}
