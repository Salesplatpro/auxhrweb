import React from 'react'

import { GiveFeedback } from './GiveFeedback'
import { My360 } from './My360'

export const Feedback360Tab: React.FC<{ staffId: string }> = ({ staffId }) => (
  <>
    <GiveFeedback staffId={staffId} />
    <My360 staffId={staffId} />
  </>
)
