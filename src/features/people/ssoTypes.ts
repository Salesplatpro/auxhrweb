export type SsoProtocol = 'saml' | 'oidc'
export type SsoProvider = 'entra' | 'okta' | 'google' | 'other'

export interface SsoDomainRow {
  id: string
  domain: string
  verified: boolean
  recordName: string
  recordValue: string
}

export interface DirectorySyncSummary {
  added: number
  archived: number
  differences: number
  skipped: Array<{ person: string; problem: string }>
}

export interface SsoView {
  protocol: SsoProtocol
  provider: SsoProvider
  enabled: boolean
  passwordSignIn: boolean
  blockOutsideDomain: boolean
  allowedOutside: string[]
  testedAt: string | null
  oidc: { issuer: string; clientId: string; hasSecret: boolean }
  saml: { entryPoint: string; idpIssuer: string; hasCertificate: boolean }
  serviceProvider: {
    entityId: string
    acsUrl: string
    redirectUri: string
  } | null
  domains: SsoDomainRow[]
  directory: {
    connected: boolean
    tokenCreatedAt: string | null
    baseUrl: string | null
    people: number
    waiting: number
    lastSyncedAt: string | null
    lastSummary: DirectorySyncSummary | null
    differences: number
  }
}

export interface SsoInput {
  protocol: SsoProtocol
  provider: SsoProvider
  oidc: { issuer: string; clientId: string; clientSecret?: string }
  saml: { entryPoint: string; idpIssuer: string; certificate: string }
  enabled: boolean
  passwordSignIn: boolean
  blockOutsideDomain: boolean
  allowedOutside: string[]
}
