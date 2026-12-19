const keyFor = (jobId: string) => `apply-source:${jobId}`

/**
 * Where the talent came from (`?source=` on an apply link, such as a Scout invite). Kept in
 * localStorage because signup and email verification can move the talent to another tab.
 */
export const rememberApplySource = (jobId: string, source: string | null) => {
  if (source) localStorage.setItem(keyFor(jobId), source)
}

export const applySourceFor = (jobId: string): string | null =>
  localStorage.getItem(keyFor(jobId))

export const forgetApplySource = (jobId: string) =>
  localStorage.removeItem(keyFor(jobId))
