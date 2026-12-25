/** Formats a rupee amount. Never renders "₹0" — zero/invalid values become an em dash. */
export function formatINR(value: number | null | undefined, options?: { compact?: boolean }) {
  if (value === null || value === undefined || !Number.isFinite(value) || value <= 0) return '—'
  const rounded = Math.round(value)
  if (options?.compact) {
    if (rounded >= 10000000) return `₹${trimZero(rounded / 10000000)} Cr`
    if (rounded >= 100000) return `₹${trimZero(rounded / 100000)} L`
    if (rounded >= 1000) return `₹${trimZero(rounded / 1000)}k`
  }
  return `₹${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(rounded)}`
}

function trimZero(n: number) {
  return n.toFixed(1).replace(/\.0$/, '')
}

export function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

export function formatCount(value: number) {
  if (!Number.isFinite(value) || value <= 0) return '—'
  if (value >= 10000000) return `${trimZero(value / 10000000)} Cr`
  if (value >= 100000) return `${trimZero(value / 100000)} L`
  if (value >= 1000) return `${trimZero(value / 1000)}k`
  return String(Math.round(value))
}

export function dealScoreLabel(score: number) {
  if (score >= 80) return 'Excellent Deal'
  if (score >= 65) return 'Great Deal'
  if (score >= 50) return 'Fair Deal'
  return 'Wait For A Drop'
}

export function formatDate(iso: string | undefined) {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}
