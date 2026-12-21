import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import React from 'react'
import { SWRConfig } from 'swr'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { NotificationSettings } from './NotificationSettings'
import { NotificationSettings as Settings } from './notificationSettingsService'

const { fetchMock, saveMock, consentMock, saveConsentMock } = vi.hoisted(
  () => ({
    fetchMock: vi.fn(),
    saveMock: vi.fn(),
    consentMock: vi.fn(),
    saveConsentMock: vi.fn(),
  }),
)

vi.mock('./notificationSettingsService', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  fetchNotificationSettings: fetchMock,
  saveNotificationSettings: saveMock,
}))

vi.mock('@/features/people/hooks/useReports', () => ({
  useWhatsappConsent: consentMock,
}))

vi.mock('@/features/people/services/reportService', () => ({
  saveWhatsappConsent: saveConsentMock,
}))

vi.mock('@/utils/toastNotifications', () => ({ notify: vi.fn() }))

const SETTINGS: Settings = {
  topics: [
    {
      topic: 'weekly_report_reminder',
      label: 'Weekly report reminder',
      email: true,
      whatsapp: true,
      inApp: true,
    },
    {
      topic: 'goal_approval',
      label: 'A goal needs my approval',
      email: true,
      whatsapp: false,
      inApp: true,
    },
  ],
  quiet: { on: false, start: '21:00', end: '07:00' },
}

const renderPage = () =>
  render(
    <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>
      <NotificationSettings staffId="staff-1" />
    </SWRConfig>,
  )

beforeEach(() => {
  vi.clearAllMocks()
  fetchMock.mockResolvedValue(SETTINGS)
  saveMock.mockImplementation((input) =>
    Promise.resolve({ ...SETTINGS, ...input, topics: SETTINGS.topics }),
  )
  consentMock.mockReturnValue({
    consent: {
      answered: true,
      agreed: true,
      phone: '2348012345678',
      available: true,
    },
    mutate: vi.fn(),
  })
})

describe('NotificationSettings', () => {
  it('shows a switch for each message and channel and saves the changes', async () => {
    renderPage()
    const whatsapp = await screen.findByRole('switch', {
      name: 'A goal needs my approval, WhatsApp',
    })
    expect(whatsapp.getAttribute('aria-checked')).toBe('false')
    fireEvent.click(whatsapp)
    fireEvent.click(
      screen.getByRole('switch', { name: 'No messages at night' }),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))

    await waitFor(() => expect(saveMock).toHaveBeenCalled())
    const input = saveMock.mock.calls[0]![0]
    expect(input.topics[1]).toEqual({
      topic: 'goal_approval',
      email: true,
      whatsapp: true,
      inApp: true,
    })
    expect(input.topics[0]).not.toHaveProperty('label')
    expect(input.quiet).toEqual({ on: true, start: '21:00', end: '07:00' })
  })

  it('keeps the quiet-hour times locked while quiet hours are off', async () => {
    renderPage()
    expect(
      (await screen.findByLabelText<HTMLInputElement>('From')).disabled,
    ).toBe(true)
    fireEvent.click(
      screen.getByRole('switch', { name: 'No messages at night' }),
    )
    expect(screen.getByLabelText<HTMLInputElement>('From').disabled).toBe(false)
  })

  it('lets the person change their WhatsApp number', async () => {
    saveConsentMock.mockResolvedValue({
      answered: true,
      agreed: true,
      phone: '2348099999999',
      available: true,
    })
    renderPage()
    const phone = await screen.findByLabelText<HTMLInputElement>(
      'WhatsApp number',
    )
    expect(phone.value).toBe('+2348012345678')
    fireEvent.change(phone, { target: { value: '+234 809 999 9999' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save number' }))
    await waitFor(() =>
      expect(saveConsentMock).toHaveBeenCalledWith('staff-1', {
        agreed: true,
        phone: '+234 809 999 9999',
      }),
    )
  })

  it('says reminders come by email when the company has no WhatsApp', async () => {
    consentMock.mockReturnValue({
      consent: {
        answered: false,
        agreed: false,
        phone: null,
        available: false,
      },
      mutate: vi.fn(),
    })
    renderPage()
    expect(
      await screen.findByText(
        'Your company has not set up WhatsApp, so reminders come by email.',
      ),
    ).toBeTruthy()
    expect(screen.queryByLabelText('WhatsApp number')).toBeNull()
  })
})
