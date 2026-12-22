import React, { useState } from 'react'
import { Link } from 'react-router-dom'

import { Alert } from '@/components/feedback/Alert'
import { PagePanel } from '@/components/layout/PagePanel'
import { Button } from '@/components/ui'
import { Pill } from '@/components/ui/Pill'
import { getErrorMessage } from '@/utils/getErrorMessage'
import { notify } from '@/utils/toastNotifications'

import { peoplePaths } from '../../paths'
import {
  createDirectoryToken,
  removeDirectoryToken,
} from '../../services/ssoService'
import { SsoView } from '../../ssoTypes'
import { formatDateTime } from '../../utils/formatDate'
import styles from './Sso.module.scss'

interface Props {
  organizationId: string
  view: SsoView
  onChange: () => void
}

const lastSyncText = (directory: SsoView['directory']) => {
  if (!directory.lastSyncedAt) return 'Not synced yet'
  const changes = directory.lastSummary
    ? directory.lastSummary.added +
      directory.lastSummary.archived +
      directory.lastSummary.differences
    : 0
  return `${formatDateTime(directory.lastSyncedAt)}, ${changes} ${
    changes === 1 ? 'change' : 'changes'
  }`
}

export const DirectoryPanel: React.FC<Props> = ({
  organizationId,
  view,
  onChange,
}) => {
  const { directory } = view
  const [token, setToken] = useState<string | null>(null)
  const [isBusy, setIsBusy] = useState(false)

  const create = async () => {
    setIsBusy(true)
    try {
      const created = await createDirectoryToken(organizationId)
      setToken(created.token)
      onChange()
    } catch (error) {
      notify('error', getErrorMessage(error, 'Could not create the token.'))
    } finally {
      setIsBusy(false)
    }
  }

  const remove = async () => {
    setIsBusy(true)
    try {
      await removeDirectoryToken(organizationId)
      setToken(null)
      notify('success', 'Directory token removed. Syncing has stopped.')
      onChange()
    } catch (error) {
      notify('error', getErrorMessage(error, 'Could not remove the token.'))
    } finally {
      setIsBusy(false)
    }
  }

  const skipped = directory.lastSummary?.skipped ?? []

  return (
    <PagePanel
      title="Directory sync"
      hint="Your directory sends people, titles, departments and reporting lines. AuxHR reads what it sent every six hours.">
      <div className={styles.stack}>
        <dl className={styles.facts}>
          <div>
            <dt>Status</dt>
            <dd>
              <Pill
                tone={directory.connected ? 'success' : 'neutral'}
                size="sm">
                {directory.connected ? 'Connected' : 'Not connected'}
              </Pill>
            </dd>
          </div>
          <div>
            <dt>Last sync</dt>
            <dd>{lastSyncText(directory)}</dd>
          </div>
          <div>
            <dt>Reads the directory</dt>
            <dd>Every 6 hours</dd>
          </div>
          <div>
            <dt>People added or removed</dt>
            <dd>
              Automatic: joiners are added and leavers archived.{' '}
              {directory.people} in the directory, {directory.waiting} waiting
              for the next read.
            </dd>
          </div>
          <div>
            <dt>Reporting line differences</dt>
            <dd className={styles.row}>
              {directory.differences === 0
                ? 'None to review'
                : `${directory.differences} ${
                    directory.differences === 1 ? 'difference' : 'differences'
                  } to review`}
              {directory.differences > 0 && (
                <Link to={peoplePaths.hrSystem}>Review</Link>
              )}
            </dd>
          </div>
        </dl>
        {skipped.length > 0 && (
          <Alert variant="warning" title="The last sync skipped some people">
            {skipped.map((row) => `${row.person}: ${row.problem}`).join(' ')}
          </Alert>
        )}
        {directory.baseUrl && (
          <div className={styles.field}>
            <span className={styles.label}>SCIM address</span>
            <code className={styles.code}>{directory.baseUrl}</code>
            <span className={styles.muted}>
              Groups are not synced. Send each person’s department in the
              enterprise user attribute.
            </span>
          </div>
        )}
        {token && (
          <Alert variant="info" title="Copy this token now">
            It is shown once and cannot be read again.
            <code className={styles.code}>{token}</code>
          </Alert>
        )}
        <div className={styles.actions}>
          <Button
            variant="outline"
            loading={isBusy}
            onClick={() => void create()}>
            {directory.connected
              ? 'Replace directory token'
              : 'Create directory token'}
          </Button>
          {directory.connected && (
            <Button
              variant="ghost"
              disabled={isBusy}
              onClick={() => void remove()}>
              Remove token
            </Button>
          )}
        </div>
      </div>
    </PagePanel>
  )
}
