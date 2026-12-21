import { httpClient } from '@/features/auth/services/httpClient'
import { MY_WORK_KEY } from '@/features/people/services/peopleService'
import { Envelope } from '@/features/people/types'

export type NotificationTopic =
  | 'weekly_report_reminder'
  | 'goal_approval'
  | 'feedback_ready'
  | 'review_due'

export interface TopicChannels {
  email: boolean
  whatsapp: boolean
  inApp: boolean
}

export interface QuietHours {
  on: boolean
  start: string
  end: string
}

export interface NotificationSettings {
  topics: Array<{ topic: NotificationTopic; label: string } & TopicChannels>
  quiet: QuietHours
}

export interface NotificationSettingsInput {
  topics: Array<{ topic: NotificationTopic } & TopicChannels>
  quiet: QuietHours
}

export const NOTIFICATION_SETTINGS_KEY = `${MY_WORK_KEY}/notification-settings`

export const fetchNotificationSettings = () =>
  httpClient
    .get<Envelope<NotificationSettings>>(NOTIFICATION_SETTINGS_KEY)
    .then((response) => response.data.data)

export const saveNotificationSettings = (input: NotificationSettingsInput) =>
  httpClient
    .put<Envelope<NotificationSettings>>(NOTIFICATION_SETTINGS_KEY, input)
    .then((response) => response.data.data)
