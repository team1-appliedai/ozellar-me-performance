import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts'
import { MePerformanceDoc } from '@/lib/types'
import { fmt, toNum, getElectronic, getFuel, buildTrend, formatMonth } from '@/lib/utils'

interface Props {
  doc: MePerformanceDoc
  allDocs: MePerformanceDoc[]
}

export default function ElectronicParams({ doc, allDocs }: Props) {
  const ep = getElectronic(doc)

  const corrData = allDocs.map((d) => ({
    month: formatMonth(d.reportMonth),
    fqs: toNum(getElectronic(d)?.fqs),
    sfoc: toNum(getFuel(d)?.['sfoc(g/kWH)']),
  }))

  const autoTuning = ep?.autoTuning ?? '—'
  const fuelEcu = ep?.['fuelIndex(ECU)%'] ?? '—'
  const fqs = ep?.fqs ?? '—'

  return (
    <section className="glass-card p-5">
      <h2 className="panel-title">Electronic Engine Parameters</h2>

      {/* Status cards */}
      <div className="grid grid-cols-3 gap-3 mb-4">
        <div className="glass-card-recessed p-3 text-center">
          <div className="label-xs mb-1">Fuel Index (ECU) %</div>
          <div className="text-xl font-light text-blue-600">{fuelEcu}</div>
        </div>
        <div className="glass-card-recessed p-3 text-center">
          <div className="label-xs mb-1">Auto Tuning</div>
          <div className={`text-xl font-light ${autoTuning === 'On' || autoTuning === '1' ? 'text-emerald-600' : 'text-slate-400'}`}>
            {autoTuning}
          </div>
        </div>
        <div className="glass-card-recessed p-3 text-center">
          <div className="label-xs mb-1">FQS</div>
          <div className={`text-xl font-light ${toNum(fqs) && Math.abs(toNum(fqs)!) > 0 ? 'text-amber-600' : 'text-slate-700'}`}>
            {fqs}
          </div>
        </div>
      </div>

      {/* FQS vs SFOC correlation */}
      <p className="text-xs text-slate-500 mb-2">FQS vs SFOC Trend</p>
      <ResponsiveContainer width="100%" height={160}>
        <LineChart data={corrData} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis dataKey="month" tick={{ fill: '#64748b', fontSize: 10 }} />
          <YAxis yAxisId="left" tick={{ fill: '#64748b', fontSize: 10 }} width={45} domain={['auto', 'auto']} />
          <YAxis yAxisId="right" orientation="right" tick={{ fill: '#64748b', fontSize: 10 }} width={55} domain={['auto', 'auto']} />
          <Tooltip />
          <Legend wrapperStyle={{ fontSize: 10, color: '#64748b' }} />
          <Line
            yAxisId="left"
            type="monotone"
            dataKey="fqs"
            name="FQS"
            stroke="#f59e0b"
            strokeWidth={2}
            dot={{ fill: '#f59e0b', r: 3 }}
            connectNulls
          />
          <Line
            yAxisId="right"
            type="monotone"
            dataKey="sfoc"
            name="SFOC (g/kWh)"
            stroke="#3b82f6"
            strokeWidth={2}
            dot={{ fill: '#3b82f6', r: 3 }}
            connectNulls
          />
        </LineChart>
      </ResponsiveContainer>
    </section>
  )
}
