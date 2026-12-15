import React, { useState } from 'react'
import { LuDatabase, LuFingerprint, LuShieldCheck } from 'react-icons/lu'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import useSWR from 'swr'

import { PageHeaderTitle } from '@/components/layout/PageHeaderTitle'
import { PagePanel } from '@/components/layout/PagePanel'
import { PageShell } from '@/components/layout/PageShell'
import { Button, EmptyState } from '@/components/ui'
import { StatusBadge } from '@/components/ui/Badge'
import { ChoiceCard } from '@/components/ui/ChoiceCard'
import { Spinner } from '@/components/ui/Spinner'
import { goToCheckout } from '@/features/billing/hooks/useCheckout'
import { getErrorMessage } from '@/utils/getErrorMessage'
import { notify } from '@/utils/toastNotifications'

import { BadgeTone, CHECK_ROWS, consentNote, TONE_COLOURS } from './checkRules'
import {
  fetchOrderOptions,
  orderOptionsKey,
  payAndOrderChecks,
} from './checksService'
import styles from './OrderChecksPage.module.scss'
import { checksPaths } from './paths'
import type { CheckType, IdentitySource, OrderOptions } from './types'

const SOURCE_ICON: Record<IdentitySource, React.ReactNode> = {
  auxhr: <LuFingerprint size={18} />,
  dojah: <LuShieldCheck size={18} />,
  identitypass: <LuDatabase size={18} />,
}

type CheckOption = OrderOptions['checks'][number]

const canPick = (check: CheckOption) => check.available && !check.ordered

const checkBadge = (
  check: CheckOption,
  selected: boolean,
): { label: string; tone: BadgeTone } | null => {
  if (check.ordered) return { label: 'Already ordered', tone: 'neutral' }
  if (!check.available) return { label: 'Not available', tone: 'neutral' }
  if (selected) return { label: 'Selected', tone: 'positive' }
  if (check.needsExtraConsent)
    return { label: 'Needs extra consent', tone: 'caution' }
  return null
}

const initialTypes = (options: OrderOptions, asked: string | null) => {
  const check = options.checks.find((item) => item.type === asked)
  return check && canPick(check) ? [check.type] : []
}

const OrderForm = ({ options }: { options: OrderOptions }) => {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [types, setTypes] = useState<CheckType[]>(() =>
    initialTypes(options, searchParams.get('type')),
  )
  const [source, setSource] = useState<IdentitySource>(options.selectedSource)
  const [paying, setPaying] = useState(false)

  const firstName = options.candidateName.split(' ')[0] ?? ''
  const chosenSource = options.sources.find((item) => item.key === source)
  const sourceBlocked =
    types.includes('identity') && chosenSource?.connected === false
  const declined = options.consent === 'declined'
  const consent = consentNote(options.consent, firstName)
  const labels = options.checks
    .filter((check) => types.includes(check.type))
    .map((check) => check.label)

  const toggle = (type: CheckType) =>
    setTypes((current) =>
      current.includes(type)
        ? current.filter((item) => item !== type)
        : [...current, type],
    )

  const pay = async () => {
    setPaying(true)
    try {
      const checkout = await payAndOrderChecks(
        options.applicationId,
        types,
        source,
      )
      goToCheckout(checkout.link)
    } catch (error) {
      notify(
        'error',
        getErrorMessage(error, 'Could not start checkout. Please try again.'),
      )
      setPaying(false)
    }
  }

  return (
    <PageShell wide>
      <PageHeaderTitle
        breadcrumbs={[
          { label: 'Candidates', to: checksPaths.candidates },
          {
            label: options.candidateName,
            to: checksPaths.summary(options.applicationId),
          },
          { label: 'Order checks' },
        ]}
        title="Order background checks"
        description={[options.candidateName, options.jobTitle]
          .filter(Boolean)
          .join(', ')}
        actions={
          <div className={styles.actions}>
            <Button
              variant="outline"
              onClick={() =>
                navigate(checksPaths.summary(options.applicationId))
              }>
              Cancel
            </Button>
            <Button
              loading={paying}
              disabled={!types.length || sourceBlocked || declined}
              onClick={() => void pay()}>
              Pay and order
            </Button>
          </div>
        }
      />
      <div className={styles.layout}>
        <div className={styles.main}>
          <PagePanel
            title="Choose the checks"
            hint="Pick what this role needs. Each check is priced at checkout.">
            <ul className={styles.checks}>
              {options.checks.map((check) => {
                const selected = types.includes(check.type)
                const badge = checkBadge(check, selected)
                const row = CHECK_ROWS.find((item) => item.type === check.type)
                return (
                  <li key={check.type}>
                    <label className={styles.check}>
                      <input
                        type="checkbox"
                        checked={selected}
                        disabled={!canPick(check)}
                        onChange={() => toggle(check.type)}
                      />
                      <span className={styles.checkBody}>
                        <span className={styles.checkTitle}>{check.label}</span>
                        <span className={styles.muted}>{row?.description}</span>
                      </span>
                      {badge && (
                        <StatusBadge
                          status={badge.label}
                          {...TONE_COLOURS[badge.tone]}
                        />
                      )}
                    </label>
                  </li>
                )
              })}
            </ul>
          </PagePanel>
          <PagePanel
            title="Where identity data comes from"
            hint="Choose the source once for your company. Identity checks use it.">
            <div className={styles.sources}>
              {options.sources.map((item) => (
                <ChoiceCard
                  key={item.key}
                  compact
                  name="source"
                  value={item.key}
                  checked={source === item.key}
                  onSelect={(value) => setSource(value as IdentitySource)}
                  icon={SOURCE_ICON[item.key]}
                  title={item.name}
                  description={item.description}
                  badge={
                    <StatusBadge
                      status={item.connected ? 'Connected' : 'Not connected'}
                      {...TONE_COLOURS[item.connected ? 'positive' : 'neutral']}
                    />
                  }
                />
              ))}
            </div>
            {sourceBlocked && (
              <p className={styles.error} role="alert">
                {chosenSource?.name} is not connected. Choose another source.
              </p>
            )}
          </PagePanel>
        </div>
        <PagePanel title="Before you pay">
          <dl className={styles.summary}>
            <div>
              <dt>Checks selected</dt>
              <dd>{labels.length ? labels.join(', ') : 'None yet'}</dd>
              <dd className={styles.count}>{labels.length}</dd>
            </div>
            <div>
              <dt>Price</dt>
              <dd>Shown in naira at checkout, before you confirm.</dd>
              <dd className={styles.count}>At checkout</dd>
            </div>
            <div>
              <dt>Candidate consent</dt>
              <dd>{consent.text}</dd>
              <dd>
                <StatusBadge
                  status={consent.label}
                  {...TONE_COLOURS[consent.tone]}
                />
              </dd>
            </div>
          </dl>
        </PagePanel>
      </div>
    </PageShell>
  )
}

export const OrderChecksPage = () => {
  const { applicationId = '' } = useParams<{ applicationId: string }>()
  const { data, error, isLoading, mutate } = useSWR(
    orderOptionsKey(applicationId),
    () => fetchOrderOptions(applicationId),
    { revalidateOnFocus: false },
  )

  if (isLoading) return <Spinner fullPage />
  if (error || !data) {
    return (
      <PageShell wide>
        <EmptyState
          title="We could not load the checks"
          description={getErrorMessage(
            error,
            'Check your connection and try again.',
          )}
          action={<Button onClick={() => void mutate()}>Try again</Button>}
        />
      </PageShell>
    )
  }
  return <OrderForm options={data} />
}
