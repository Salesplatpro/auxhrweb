import { httpClient } from '@/features/auth/services/httpClient'

import { CapacityForecast } from '../capacityTypes'
import { Envelope } from '../types'
import { staffBase } from './peopleService'

export const capacityForecastKey = (organizationId: string) =>
  `${staffBase(organizationId)}/capacity-forecast`

export const fetchCapacityForecast = (key: string) =>
  httpClient
    .get<Envelope<CapacityForecast>>(key)
    .then((response) => response.data.data)
