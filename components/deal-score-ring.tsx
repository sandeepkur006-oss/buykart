'use client'

import { motion } from 'framer-motion'
import { dealScoreLabel } from '@/lib/format'
import { cn } from '@/lib/utils'

export function DealScoreRing({
  score,
  size = 78,
  className,
}: {
  score: number
  size?: number
  className?: string
}) {
  const stroke = 8
  const radius = (size - stroke) / 2
  const circumference = 2 * Math.PI * radius
  const tone = score >= 78 ? 'text-brand' : score >= 60 ? 'text-amber' : 'text-rose'

  return (
    <div className={cn('flex flex-col items-center gap-1', className)}>
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="-rotate-90"
          role="img"
          aria-label={`Deal score ${score} out of 100 — ${dealScoreLabel(score)}`}
        >
          <circle cx={size / 2} cy={size / 2} r={radius} fill="none" strokeWidth={stroke} className="stroke-line" />
          <motion.circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={circumference}
            className={cn('stroke-current', tone)}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: circumference * (1 - score / 100) }}
            transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1], delay: 0.15 }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-[22px] font-extrabold leading-none tracking-tight text-foreground">{score}</span>
          <span className="mt-0.5 text-[9px] font-bold uppercase tracking-wider text-muted-foreground">/ 100</span>
        </div>
      </div>
      <span className={cn('text-[11px] font-bold', tone)}>{dealScoreLabel(score)}</span>
    </div>
  )
}
