import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'
import { MePerformanceDoc } from '@/lib/types'
import { fmt, toNum, getLube, buildTrend } from '@/lib/utils'

interface Props {
  doc: MePerformanceDoc
  allDocs: MePerformanceDoc[]
}

function KpiRow({ label, value, unit }: { label: string; value: string; unit?: string }) {
  return (
    <div className="metric-row">
      <span className="metric-label">{label}</span>
      <span className="metric-value">
        {value}
        {unit && <span className="metric-unit">{unit}</span>}
      </span>
    </div>
  )
}

export default function LubeOil({ doc, allDocs }: Props) {
  const lo = getLube(doc)

  const scylocTrend = buildTrend(allDocs, (d) =>
    toNum(getLube(d)?.['scyloc(Actual)(G/Kwhr)'])
  )

  return (
    <section className="glass-card p-5">
      <h2 className="panel-title">Lube Oil System</h2>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {/* KPI table */}
        <div>
          <KpiRow label="Cyl Oil Consumption" value={fmt(lo?.['cylOilConsumption(Ltrs/Day)'])} unit="Ltrs/Day" />
          <KpiRow label="sCYLOC Actual" value={fmt(lo?.['scyloc(Actual)(G/Kwhr)'], 2)} unit="g/kWh" />
          <KpiRow label="Cyl Oil Feed Rate" value={lo?.['cylOilFeedRate(Setting)'] ?? '—'} />
          <KpiRow label="Acc Factor" value={fmt(lo?.accFactor, 2)} />
          <KpiRow label="LO Pressure (Eng)" value={fmt(lo?.['loPressureEng(Bar)'])} unit="Bar" />
          <KpiRow label="LO Temp Engine Inlet" value={fmt(lo?.['loTemperatureEngineInlet (°C)'])} unit="°C" />
          <KpiRow label="Thrust Bearing LO Temp" value={fmt(lo?.['thrustBearingLoTemp(°C)'])} unit="°C" />
          <KpiRow label="Cyl LO TBN" value={fmt(lo?.cylLoTbn)} />
          <KpiRow label="Cyl LO Density @ 15°C" value={fmt(lo?.['cylLoDensity@15°C(Kg/m3)'])} unit="kg/m³" />

          {/* Feed rate range */}
          <div className="mt-3 glass-card-recessed p-2 text-xs">
            <span className="text-slate-500">Feed Rate Range: </span>
            <span className="font-medium text-slate-700">
              {doc.minCylOilFeedRateSetting ?? '—'} – {doc.maxCylOilFeedRateSetting ?? '—'}
            </span>
          </div>
        </div>

        {/* sCYLOC trend */}
        <div>
          <p className="text-xs text-slate-500 mb-2">sCYLOC Trend (g/kWh)</p>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={scylocTrend} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="month" tick={{ fill: '#64748b', fontSize: 10 }} />
              <YAxis tick={{ fill: '#64748b', fontSize: 10 }} width={45} domain={['auto', 'auto']} />
              <Tooltip />
              <Line
                type="monotone"
                dataKey="value"
                name="sCYLOC"
                stroke="#10b981"
                strokeWidth={2}
                dot={{ fill: '#10b981', r: 3 }}
                connectNulls
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </section>
  )
}
