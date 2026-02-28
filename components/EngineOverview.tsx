import { MePerformanceDoc } from '@/lib/types'
import { fmt, toNum, getGeneral, getFuel } from '@/lib/utils'

interface Props {
  doc: MePerformanceDoc
}

function KpiCard({
  label,
  value,
  unit,
  accent = false,
}: {
  label: string
  value: string
  unit?: string
  accent?: boolean
}) {
  return (
    <div className="glass-card-recessed p-4 flex flex-col gap-1">
      <span className="label-xs">{label}</span>
      <div className="flex items-baseline gap-1.5">
        <span className={`text-2xl font-light ${accent ? 'text-blue-600' : 'text-slate-800'}`}>
          {value}
        </span>
        {unit && <span className="text-xs text-slate-400">{unit}</span>}
      </div>
    </div>
  )
}

export default function EngineOverview({ doc }: Props) {
  const g = getGeneral(doc)
  const fo = getFuel(doc)

  const indicatedPower = toNum(g?.['engineIndicatedPower(kW)'])
  const effectivePower = toNum(g?.['effectivePower(kW)'])
  const mechEff =
    indicatedPower && effectivePower && indicatedPower > 0
      ? ((effectivePower / indicatedPower) * 100).toFixed(1)
      : '—'

  return (
    <section className="glass-card p-5">
      <h2 className="panel-title">Engine Overview</h2>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3">
        <KpiCard
          label="Engine RPM"
          value={fmt(g?.engineRpm, 0)}
          unit={`${fmt(g?.engineRpmInPercentage, 0)}%`}
        />
        <KpiCard label="Load" value={fmt(g?.load, 1)} unit="%" accent />
        <KpiCard
          label="Indicated Power"
          value={fmt(g?.['engineIndicatedPower(kW)'], 0)}
          unit="kW"
        />
        <KpiCard
          label="Effective Power"
          value={fmt(g?.['effectivePower(kW)'], 0)}
          unit="kW"
        />
        <KpiCard label="Mech. Efficiency" value={mechEff === '—' ? '—' : mechEff} unit="%" />
        <KpiCard
          label="SFOC"
          value={fmt(fo?.['sfoc(g/kWH)'], 1)}
          unit="g/kWh"
          accent
        />
        <KpiCard
          label="Running Hours"
          value={fmt(g?.mainEngineRunningHrs, 0)}
          unit="hrs"
        />
      </div>
    </section>
  )
}
