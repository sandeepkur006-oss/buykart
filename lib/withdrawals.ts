import type { WithdrawalMethod, WithdrawalRecord, WithdrawalStatus } from './types'

export const UPI_PATTERN = /^[\w.-]{2,}@[a-zA-Z]{2,}$/
export const PHONE_PATTERN = /^[6-9]\d{9}$/
export const IFSC_PATTERN = /^[A-Z]{4}0[A-Z0-9]{6}$/
export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export const WITHDRAWAL_METHOD_LABELS: Record<WithdrawalMethod, string> = {
  gpay_upi: 'Google Pay / UPI',
  bank_transfer: 'Bank Transfer (IMPS/NEFT)',
  phonepe_paytm: 'PhonePe / Paytm UPI',
  gift_voucher: 'Amazon Pay / Flipkart Voucher',
}

export const WITHDRAWAL_STATUS_META: Record<WithdrawalStatus, { label: string; tone: 'amber' | 'brand' | 'rose' }> = {
  processing: { label: 'Processing', tone: 'amber' },
  approved: { label: 'Approved', tone: 'brand' },
  completed: { label: 'Paid', tone: 'brand' },
  rejected: { label: 'Rejected', tone: 'rose' },
}

/** Maps any Admin-set status text (Processing, Approved, Paid, Rejected, ...) onto the app's status keys. */
export function toWithdrawalStatus(value: unknown): WithdrawalStatus {
  const text = typeof value === 'string' ? value.trim().toLowerCase() : ''
  if (text === 'approved') return 'approved'
  if (text === 'paid' || text === 'completed' || text === 'complete') return 'completed'
  if (text === 'rejected' || text === 'declined' || text === 'failed') return 'rejected'
  return 'processing'
}

export function isWithdrawalMethod(value: unknown): value is WithdrawalMethod {
  return value === 'gpay_upi' || value === 'phonepe_paytm' || value === 'bank_transfer' || value === 'gift_voucher'
}

export function isWithdrawalStatus(value: unknown): value is WithdrawalStatus {
  return value === 'processing' || value === 'approved' || value === 'completed' || value === 'rejected'
}

/** Short, masked destination summary safe to show in withdrawal history. */
export function describeWithdrawalPayout(record: Pick<WithdrawalRecord, 'method' | 'payoutDetails'>) {
  const details = record.payoutDetails ?? {}
  switch (record.method) {
    case 'gpay_upi':
      return details.upi_id ? details.upi_id : details.gpay_number ? `${details.gpay_number} (Google Pay)` : 'UPI'
    case 'phonepe_paytm':
      return details.upi_id || 'UPI ID'
    case 'bank_transfer': {
      const last4 = (details.account_number ?? '').slice(-4)
      return last4 ? `Bank ••••${last4} · ${details.ifsc_code ?? ''}`.trim() : 'Bank account'
    }
    case 'gift_voucher':
      return [details.voucher_brand, details.email].filter(Boolean).join(' · ') || 'E-gift voucher'
    default:
      return 'Payout'
  }
}

/** Converts a Supabase `withdrawals` row into the app's WithdrawalRecord shape. */
export function normalizeWithdrawalRow(row: Record<string, unknown>): WithdrawalRecord | null {
  if (!row || typeof row.id !== 'string') return null
  const amount = Number(row.amount)
  if (!Number.isFinite(amount) || amount <= 0) return null
  const method = row.method
  if (!isWithdrawalMethod(method)) return null
  const status = toWithdrawalStatus(row.status)
  const rawDetails = row.payout_details
  const payoutDetails: Record<string, string> = {}
  if (rawDetails && typeof rawDetails === 'object' && !Array.isArray(rawDetails)) {
    for (const [key, value] of Object.entries(rawDetails as Record<string, unknown>)) {
      if (typeof value === 'string') payoutDetails[key] = value
    }
  }
  return {
    id: row.id,
    amount,
    method,
    payoutDetails,
    status,
    createdAt: typeof row.created_at === 'string' ? row.created_at : new Date().toISOString(),
  }
}

/** Always shows an exact rupee figure, including ₹0, for wallet balances. */
export function formatWalletAmount(value: number) {
  const safe = Number.isFinite(value) && value > 0 ? value : 0
  return `₹${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 }).format(safe)}`
}
