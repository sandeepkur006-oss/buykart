'use client'

import { useMemo, useState } from 'react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { formatINR } from '@/lib/format'
import type { PriceHistory } from '@/lib/types'
import { cn } from '@/lib/utils'

type Range = '7D' | '3M' | 'MAX'
const RANGES: Range[] = ['7D', '3M', 'MAX']

function buildLabels(points: number, range: Range) {
  const now = new Date()
  const labels: string[] = []
  for (let offset = points - 1; offset >= 0; offset--) {
    if (range === '7D') {
      const date = new Date(now)
      date.setDate(now.getDate() - offset)
      labels.push(offset === 0 ? 'Today' : date.toLocaleDateString('en-IN', { weekday: 'short' }))
    } else if (range === '3M') {
      const date = new Date(now)
      date.setDate(now.getDate() - offset * 7)
      labels.push(offset === 0 ? 'Now' : date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }))
    } else {
      const date = new Date(now)
      date.setMonth(now.getMonth() - offset)
      labels.push(date.toLocaleDateString('en-IN', { month: 'short' }))
    }
  }
  return labels
}

export function PriceHistoryChart({ history }: { history: PriceHistory }) {
  const [range, setRange] = useState<Range>('3M')
  const series = range === '7D' ? history.d7 : range === '3M' ? history.m3 : history.max

  const data = useMemo(() => {
    const labels = buildLabels(series.length, range)
    return series.map((price, index) => ({ label: labels[index], price }))
  }, [series, range])

  const low = Math.min(...series)
  const high = Math.max(...series)
  const average = Math.round(series.reduce((sum, value) => sum + value, 0) / series.length)

  return (
    <section aria-labelledby="price-history-title" className="rounded-[1.75rem] border border-line/70 bg-card p-4 shadow-sm shadow-ink/5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 id="price-history-title" className="text-base font-extrabold tracking-tight text-foreground">
            Price History
          </h2>
          <p className="text-[11px] font-medium text-muted-foreground">Track how this price moved over time</p>
        </div>
        <div role="group" aria-label="Price history range" className="flex shrink-0 items-center gap-1 rounded-full bg-surface p-1">
          {RANGES.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setRange(item)}
              aria-pressed={range === item}
              className={cn(
                'h-7 rounded-full px-3 text-[11px] font-extrabold transition',
                range === item ? 'bg-ink text-background shadow-sm' : 'text-muted-foreground',
              )}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      <dl className="mt-3.5 grid grid-cols-3 gap-2">
        <div className="rounded-2xl bg-brand-soft px-2 py-2 text-center">
          <dt className="text-[10px] font-bold uppercase tracking-wider text-brand-deep">Lowest</dt>
          <dd className="mt-0.5 text-sm font-extrabold tracking-tight text-brand-deep">{formatINR(low)}</dd>
        </div>
        <div className="rounded-2xl bg-surface px-2 py-2 text-center">
          <dt className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Average</dt>
          <dd className="mt-0.5 text-sm font-extrabold tracking-tight text-foreground">{formatINR(average)}</dd>
        </div>
        <div className="rounded-2xl bg-amber-soft px-2 py-2 text-center">
          <dt className="text-[10px] font-bold uppercase tracking-wider text-amber">Highest</dt>
          <dd className="mt-0.5 text-sm font-extrabold tracking-tight text-amber">{formatINR(high)}</dd>
        </div>
      </dl>

      <div className="mt-3 h-[172px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 8, right: 4, left: 4, bottom: 0 }}>
            <defs>
              <linearGradient id="buykartPriceFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--brand)" stopOpacity={0.3} />
                <stop offset="100%" stopColor="var(--brand)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke="var(--line)" strokeDasharray="3 6" />
            <XAxis
              dataKey="label"
              tickLine={false}
              axisLine={false}
              interval="preserveStartEnd"
              minTickGap={22}
              tick={{ fontSize: 10, fill: 'var(--slate-soft)' }}
            />
            <YAxis
              hide
              domain={[
                (dataMin: number) => Math.max(0, Math.floor(dataMin * 0.97)),
                (dataMax: number) => Math.ceil(dataMax * 1.02),
              ]}
            />
            <Tooltip
              cursor={{ stroke: 'var(--brand)', strokeDasharray: '4 4' }}
              contentStyle={{
                borderRadius: 14,
                border: '1px solid var(--line)',
                boxShadow: '0 10px 30px -12px rgba(15, 23, 42, 0.25)',
                fontSize: 12,
                fontWeight: 600,
              }}
              labelStyle={{ color: 'var(--muted-foreground)', fontSize: 10, fontWeight: 700 }}
              formatter={(value) => [formatINR(Number(value)), 'Price']}
            />
            <Area
              type="monotone"
              dataKey="price"
              stroke="var(--brand)"
              strokeWidth={2.6}
              fill="url(#buykartPriceFill)"
              dot={false}
              activeDot={{ r: 5, fill: 'var(--brand)', stroke: 'var(--card)', strokeWidth: 2 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </section>
  )
}
