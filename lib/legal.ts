import { cashbackExampleText, cashbackRuleText } from './cashback'
import { formatINR } from './format'
import type { CashbackSettings } from './types'

export interface LegalSection {
  heading: string
  paragraphs: string[]
}

export interface LegalDocument {
  slug: string
  title: string
  updated: string
  intro: string
  sections: LegalSection[]
}

export const LEGAL_DOCUMENTS: Record<string, LegalDocument> = {
  privacy: {
    slug: 'privacy',
    title: 'Privacy Policy',
    updated: 'December 2026',
    intro:
      'Buykart respects your privacy. This policy explains what we collect when you compare prices and earn cashback, and how we keep it safe.',
    sections: [
      {
        heading: 'What we collect',
        paragraphs: [
          'Account details such as your email address, used only to sign you in and keep your wishlist, price alerts and cashback wallet in sync.',
          'Shopping activity on Buykart — the products you view, the alerts you set and the Buy Now clicks we track — so we can attribute your cashback correctly.',
        ],
      },
      {
        heading: 'How we use it',
        paragraphs: [
          'To show accurate prices, track cashback, and send the price-drop alerts you asked for. We do not sell your personal data to third parties.',
          'When you tap Buy Now, you leave Buykart for the store’s own website. Their privacy policy applies to everything you do there.',
        ],
      },
      {
        heading: 'Your choices',
        paragraphs: [
          'You can delete individual price alerts or clear your wishlist at any time from your profile. For account deletion requests, contact us through the Help & Feedback section in your profile.',
        ],
      },
    ],
  },
  terms: {
    slug: 'terms',
    title: 'Terms of Use',
    updated: 'December 2026',
    intro: 'By using Buykart you agree to these simple rules of the road.',
    sections: [
      {
        heading: 'Price information',
        paragraphs: [
          'Prices, discounts and cashback estimates shown on Buykart are indicative and may differ slightly from the store at checkout. Always confirm the final amount on the store’s page.',
        ],
      },
      {
        heading: 'Cashback',
        paragraphs: [
          "Earn 40% of Buykart's affiliate commission as real cashback on eligible orders of ₹1,000+. Example: On a ₹5,000 order where Buykart earns ₹250 store commission, you get 40% (₹100) real cashback in your wallet.",
          'Cashback is credited as real money after the store confirms a delivered, non-cancelled order. Returned, cancelled or exchanged orders do not earn cashback.',
          'Withdrawals are available once your confirmed cashback meets the minimum amount shown in your wallet.',
        ],
      },
      {
        heading: 'Fair use',
        paragraphs: [
          'Do not misuse the service, attempt to manipulate tracking, or scrape the app. We may suspend accounts that abuse the cashback programme.',
        ],
      },
    ],
  },
  affiliate: {
    slug: 'affiliate',
    title: 'Affiliate Disclosure',
    updated: 'December 2026',
    intro:
      'Buykart is free for you because we earn a commission from partner stores. Here is exactly how that works.',
    sections: [
      {
        heading: 'How we earn',
        paragraphs: [
          'When you tap Buy Now on Buykart and complete a purchase, the store may pay Buykart a commission for referring you. A share of that commission is returned to you as cashback.',
          "Earn 40% of Buykart's affiliate commission as real cashback on eligible orders of ₹1,000+. Example: On a ₹5,000 order where Buykart earns ₹250 store commission, you get 40% (₹100) real cashback in your wallet.",
          'This never changes the price you pay on the store — the commission comes out of the store’s own marketing budget.',
        ],
      },
      {
        heading: 'Brand names',
        paragraphs: [
          'Amazon, Flipkart, Myntra, Meesho, Ajio, Shopsy, Croma, Tata CLiQ, Nykaa, Mamaearth, Shyaway and boAt are trademarks of their respective owners. Buykart is not affiliated with, endorsed by or sponsored by them.',
        ],
      },
    ],
  },
}

export const LEGAL_SLUGS = Object.keys(LEGAL_DOCUMENTS)

const DEFAULT_CASHBACK_PARAGRAPH =
  "Earn 40% of Buykart's affiliate commission as real cashback on eligible orders of ₹1,000+. Example: On a ₹5,000 order where Buykart earns ₹250 store commission, you get 40% (₹100) real cashback in your wallet."
const DEFAULT_WITHDRAWAL_PARAGRAPH =
  'Withdrawals are available once your confirmed cashback meets the minimum amount shown in your wallet.'

/** Legal copy with the live `cashback_settings` amounts substituted in. */
export function resolveLegalDocument(slug: string, settings: CashbackSettings): LegalDocument | null {
  const doc = LEGAL_DOCUMENTS[slug]
  if (!doc) return null

  const cashbackCopy = `${cashbackRuleText(
    settings.userCashbackPercentage,
    settings.minOrderForCashback,
  )} ${cashbackExampleText(settings.userCashbackPercentage)}`
  const withdrawalCopy = `Withdrawals are available once your confirmed cashback reaches the minimum withdrawal amount of ${formatINR(
    settings.minWithdrawalAmount,
  )}.`

  return {
    ...doc,
    sections: doc.sections.map((section) => ({
      ...section,
      paragraphs: section.paragraphs.map((paragraph) => {
        if (paragraph.includes(DEFAULT_CASHBACK_PARAGRAPH)) return cashbackCopy
        if (paragraph === DEFAULT_WITHDRAWAL_PARAGRAPH) return withdrawalCopy
        return paragraph
      }),
    })),
  }
}
