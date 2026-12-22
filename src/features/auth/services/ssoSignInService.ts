import { AuthUser } from '../types'
import { httpClient } from './httpClient'

export const SSO_START = '/auth/sso/start'

export const startSsoSignIn = (email: string) =>
  httpClient
    .post<{ data: { redirectUrl: string } }>(SSO_START, { email })
    .then((response) => response.data.data.redirectUrl)

export const fetchSignedInUser = (token: string) =>
  httpClient
    .get<{ data: { user: AuthUser } }>('/user/me', {
      headers: { Authorization: `Bearer ${token}` },
    })
    .then((response) => response.data.data.user)
