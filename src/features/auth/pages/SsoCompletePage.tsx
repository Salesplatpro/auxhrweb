import React, { useEffect, useRef, useState } from 'react'
import { LuCircleAlert, LuShieldCheck } from 'react-icons/lu'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'

import { Alert } from '@/components/feedback'
import { Button } from '@/components/ui/Button'
import { Pill } from '@/components/ui/Pill'
import { Spinner } from '@/components/ui/Spinner'
import { paths } from '@/paths'
import { getErrorMessage } from '@/utils/getErrorMessage'

import { AuthScreen } from '../components/AuthScreen'
import { AuthShell } from '../components/AuthShell'
import { fetchSignedInUser } from '../services/ssoSignInService'
import { useAuthStore } from '../store/useAuthStore'
import { destinationAfterAuth } from '../utils/dashboardPath'

const INVALID_LINK =
  'This sign-in link is not valid. Start again from the login page.'

/** Where the identity provider sends people back to. The session arrives in the address fragment. */
export const SsoCompletePage = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const setSession = useAuthStore((state) => state.setSession)
  const started = useRef(false)
  const [problem, setProblem] = useState<string | null>(
    searchParams.get('error'),
  )

  useEffect(() => {
    if (started.current || problem) return
    started.current = true
    const token = new URLSearchParams(location.hash.slice(1)).get('token')
    window.history.replaceState(null, '', window.location.pathname)
    if (!token) {
      setProblem(INVALID_LINK)
      return
    }
    fetchSignedInUser(token)
      .then((user) => {
        setSession({ user, token }, { persist: true })
        navigate(destinationAfterAuth(user, null), { replace: true })
      })
      .catch((error) =>
        setProblem(getErrorMessage(error, 'Could not finish signing you in.')),
      )
  }, [location.hash, navigate, problem, setSession])

  return (
    <AuthShell>
      <AuthScreen
        eyebrow={<Pill icon={<LuShieldCheck />}>Single sign-on</Pill>}
        title={problem ? 'We could not sign you in' : 'Signing you in'}
        subtitle={
          problem
            ? 'Your company sign-in did not finish.'
            : 'One moment while we finish signing you in.'
        }>
        {problem ? (
          <>
            <Alert variant="error" icon={<LuCircleAlert />}>
              {problem}
            </Alert>
            <Button
              variant="ink"
              size="xl"
              pill
              stretch
              onClick={() => navigate(`/${paths.login}`)}>
              Back to log in
            </Button>
          </>
        ) : (
          <Spinner />
        )}
      </AuthScreen>
    </AuthShell>
  )
}
