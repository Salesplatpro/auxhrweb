import type { StepDef } from '@/components/ui/Stepper/Stepper'
import { MAX_BATCH_SIZE } from '@/features/scout/types'

export type ScoutStepId = 'campaign' | 'upload' | 'results'

export const SCOUT_STEPS: StepDef<ScoutStepId>[] = [
  { id: 'campaign', title: 'Campaign', description: 'Describe the role' },
  {
    id: 'upload',
    title: 'Upload CVs',
    description: `Add up to ${MAX_BATCH_SIZE}`,
  },
  { id: 'results', title: 'Results', description: 'Review the shortlist' },
]
