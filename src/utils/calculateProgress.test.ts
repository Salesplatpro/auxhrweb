import { describe, expect, it } from 'vitest'

import { EMPTY_LOCATION } from '@/components/forms/LocationSelect'
import { ProfileFormValues } from '@/features/profile/types'

import { getIncompleteProfileFields } from './calculateProgress'

const emptyValues: ProfileFormValues = {
  bio: '',
  role: [],
  location: { ...EMPTY_LOCATION },
  experience: '',
  minSalary: '',
  maxSalary: '',
  currency: '',
  compensationPeriod: '',
  workType: [],
}

describe('profile completion helpers', () => {
  it('reports every required field when the profile is empty', () => {
    const incomplete = getIncompleteProfileFields(emptyValues, false)
    expect(incomplete.map((field) => field.name)).toEqual([
      'bio',
      'role',
      'experience',
      'workType',
      'location.country.name',
      'minSalary',
      'maxSalary',
      'cv',
    ])
  })

  it('treats a filled profile with a CV as complete', () => {
    const values: ProfileFormValues = {
      ...emptyValues,
      bio: 'I sell software.',
      role: ['1'],
      experience: 'mid',
      workType: ['remote'],
      location: {
        ...EMPTY_LOCATION,
        country: { name: 'Nigeria', isoCode: 'NG' },
      },
      minSalary: '100000',
      maxSalary: '200000',
    }

    expect(getIncompleteProfileFields(values, true)).toEqual([])
  })
})
