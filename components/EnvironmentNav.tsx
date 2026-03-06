import { MePerformanceDoc } from '@/lib/types'
import { fmt, getGeneral } from '@/lib/utils'

interface Props {
  doc: MePerformanceDoc
}

function Cell({ label, value, unit }: { label: string; value: string; unit?: string }) {
  return (
    <div className="glass-card-recessed p-3 flex flex-col justify-between h-[62px] overflow-hidden">
      <div className="label-xs truncate">{label}</div>
      <div className="text-sm font-medium text-slate-700 truncate">
        {value}
        {unit && <span className="text-xs text-slate-400 ml-1">{unit}</span>}
      </div>
    </div>
  )
}

export default function EnvironmentNav({ doc }: Props) {
  const g = getGeneral(doc)

  return (
    <section className="glass-card p-5">
      <h2 className="panel-title">Environmental &amp; Navigation</h2>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Environmental — 8 items, 4 cols × 2 rows */}
        <div>
          <p className="text-xs text-slate-500 mb-2 font-medium uppercase tracking-wide">Environmental</p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <Cell label="Barometric Pressure" value={fmt(g?.['barometricPressure(mmHշO)'], 0)} unit="mmH₂O" />
            <Cell label="Engine Room Temp"    value={fmt(g?.['engineRoomTemp(°C)'])} unit="°C" />
            <Cell label="Sea Water Temp"      value={fmt(g?.['seaWaterTemp(°C)'])} unit="°C" />
            <Cell label="Weather"             value={g?.weather ?? '—'} />
            <Cell label="Sea State"           value={g?.seaState ?? '—'} />
            <Cell label="Wind Force"          value={g?.windForce ?? '—'} unit="Bft" />
            <Cell label="Ship Condition"      value={g?.shipCondition ?? '—'} />
            <Cell label="Location"            value={g?.location ?? '—'} />
          </div>
        </div>

        {/* Navigation — 8 items, 4 cols × 2 rows */}
        <div>
          <p className="text-xs text-slate-500 mb-2 font-medium uppercase tracking-wide">Navigation &amp; Condition</p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <Cell label="GPS Speed"    value={fmt(g?.['speedGps(Kn)'])} unit="kn" />
            <Cell label="Log Speed"    value={fmt(g?.['speedLog(Kn)'])} unit="kn" />
            <Cell label="Pitch Speed"  value={fmt(g?.['speedByPitch(Kn)'])} unit="kn" />
            <Cell label="Slip %"       value={fmt(g?.['slip(%)'])} unit="%" />
            <Cell label="Draft F"      value={fmt(g?.['draft(F)'])} unit="m" />
            <Cell label="Draft A"      value={fmt(g?.['draft(A)'])} unit="m" />
            <Cell label="Trim"         value={fmt(g?.['trim(mtr)'])} unit="m" />
            <Cell label="Displacement" value={fmt(g?.['displacement(MT)'], 0)} unit="MT" />
          </div>
        </div>
      </div>
    </section>
  )
}
