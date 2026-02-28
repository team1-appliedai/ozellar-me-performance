import { MePerformanceDoc } from '@/lib/types'
import { fmt, getAirCooler, getGeneral } from '@/lib/utils'

interface Props {
  doc: MePerformanceDoc
}

function KpiCard({ label, value, unit }: { label: string; value: string; unit?: string }) {
  return (
    <div className="glass-card-recessed p-3">
      <div className="label-xs mb-1">{label}</div>
      <div className="text-base font-light text-slate-800 mt-1">
        {value}
        {unit && <span className="text-xs text-slate-400 ml-1">{unit}</span>}
      </div>
    </div>
  )
}

export default function AirCoolerScavenge({ doc }: Props) {
  const ac = getAirCooler(doc, 'ac1')
  const g = getGeneral(doc)

  return (
    <section className="glass-card p-5">
      <h2 className="panel-title">Air Cooler &amp; Scavenge</h2>

      <div className="space-y-4">
        {/* Air Cooler */}
        <div>
          <p className="text-xs text-slate-500 mb-2 font-medium uppercase tracking-wide">
            Air Cooler (AC1 — LT Side)
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            <KpiCard label="CW Inlet Temp" value={fmt(ac?.['cwTempAirCoolerInlet(°C)'])} unit="°C" />
            <KpiCard label="CW Outlet Temp" value={fmt(ac?.['cwTempAirCoolerOutlet(°C)'])} unit="°C" />
            <KpiCard label="Air Inlet Temp" value={fmt(ac?.['airTempAirCoolerInlet(°C)'])} unit="°C" />
            <KpiCard label="Air Outlet Temp" value={fmt(ac?.['airTempAirCoolerOutlet(°C)'])} unit="°C" />
            <KpiCard
              label="Pressure Drop"
              value={fmt(ac?.['pressureDropAcrossAirCooler(mmHշO)'], 0)}
              unit="mmH₂O"
            />
            {(() => {
              const airIn = parseFloat(ac?.['airTempAirCoolerInlet(°C)'] ?? '')
              const airOut = parseFloat(ac?.['airTempAirCoolerOutlet(°C)'] ?? '')
              const cwIn = parseFloat(ac?.['cwTempAirCoolerInlet(°C)'] ?? '')
              if (!isNaN(airIn) && !isNaN(airOut) && !isNaN(cwIn)) {
                const eff = ((airIn - airOut) / (airIn - cwIn)) * 100
                return (
                  <KpiCard label="Cooling Efficiency" value={`${eff.toFixed(0)}%`} />
                )
              }
              return null
            })()}
          </div>
        </div>

        {/* Scavenge */}
        <div>
          <p className="text-xs text-slate-500 mb-2 font-medium uppercase tracking-wide">
            Scavenge &amp; Combustion Air
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            <KpiCard label="Scavenge Pressure" value={fmt(g?.['scavengePressure(Bar)'])} unit="Bar" />
            <KpiCard label="Scavenge Temp" value={fmt(g?.['scavengeTemp(°C)'])} unit="°C" />
            <KpiCard label="EGB Pressure Drop" value={fmt(g?.['egbPressureDrop(mmH2O)'], 0)} unit="mmH₂O" />
          </div>
        </div>
      </div>
    </section>
  )
}
