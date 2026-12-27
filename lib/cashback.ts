import { STORES } from './stores'
import { formatINR } from './format'
import type { Clickout, ClickoutStatus } from './types'

/** Plain-language rule shown wherever the cashback split is explained. */
export function cashbackRuleText(percentage: number, minOrder: number) {
  return `Earn ${percentage}% of Buykart's affiliate commission as real cashback on eligible orders of ${formatINR(minOrder)}+.`
}

/** Worked example: ₹5,000 order → Buykart earns ₹250 commission → user gets their percentage share. */
export function cashbackExampleText(percentage: number) {
  const commission = 250
  const share = Math.round((commission * percentage) / 100)
  return `Example: On a ₹5,000 order where Buykart earns ₹250 store commission, you get ${percentage}% (${formatINR(share)}) real cashback in your wallet.`
}

/** Days after tapping Buy Now before tracked cashback becomes withdrawable. */
export const CASHBACK_CONFIRM_DAYS = 10
const DAY_MS = 24 * 60 * 60 * 1000

export function roundMoney(value: number) {
  return Math.round(value * 100) / 100
}

export function makeOrderRef(date = new Date()) {
  const y = String(date.getFullYear()).slice(-2)
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  const suffix = Math.random().toString(36).slice(2, 6).toUpperCase().padEnd(4, 'X')
  return `BK-${y}${m}${d}-${suffix}`
}

export function confirmAtMs(clickout: Pick<Clickout, 'at'>) {
  const created = new Date(clickout.at).getTime()
  return Number.isFinite(created) ? created + CASHBACK_CONFIRM_DAYS * DAY_MS : Number.POSITIVE_INFINITY
}

/** Normalizes a stored clickout; legacy rows without a status start as pending. */
export function normalizeClickout(raw: Partial<Clickout>): Clickout | null {
  if (!raw || typeof raw.productId !== 'string' || typeof raw.cashback !== 'number' || typeof raw.at !== 'string') {
    return null
  }
  if (!raw.store || !(raw.store in STORES) || typeof raw.price !== 'number' || !Number.isFinite(raw.cashback)) {
    return null
  }
  const at = Number.isFinite(new Date(raw.at).getTime()) ? raw.at : new Date().toISOString()
  const status: ClickoutStatus = raw.status === 'confirmed' ? 'confirmed' : 'pending'
  return {
    id: typeof raw.id === 'string' && raw.id ? raw.id : `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    orderRef: typeof raw.orderRef === 'string' && raw.orderRef ? raw.orderRef : makeOrderRef(new Date(at)),
    productId: raw.productId,
    store: raw.store,
    price: raw.price,
    cashback: Math.max(0, roundMoney(raw.cashback)),
    at,
    status,
    ...(status === 'confirmed' && typeof raw.confirmedAt === 'string' ? { confirmedAt: raw.confirmedAt } : {}),
  }
}

/**
 * Moves matured clickouts from pending to confirmed and returns the credited total.
 * Returns the same array reference when nothing changed so callers can skip writes.
 */
export function confirmEligibleClickouts(clickouts: Clickout[], now = Date.now()) {
  let credited = 0
  let changed = false
  const next = clickouts.map((clickout) => {
    if (clickout.status === 'confirmed') return clickout
    const unlocksAt = confirmAtMs(clickout)
    if (unlocksAt > now) return clickout
    changed = true
    credited = roundMoney(credited + clickout.cashback)
    return { ...clickout, status: 'confirmed' as const, confirmedAt: new Date(unlocksAt).toISOString() }
  })
  return { clickouts: changed ? next : clickouts, credited, changed }
}

export function daysUntilConfirm(clickout: Clickout, now = Date.now()) {
  const remaining = confirmAtMs(clickout) - now
  if (!Number.isFinite(remaining) || remaining <= 0) return 0
  return Math.ceil(remaining / DAY_MS)
}
