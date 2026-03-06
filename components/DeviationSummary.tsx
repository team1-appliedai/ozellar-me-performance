import { MePerformanceDoc } from '@/lib/types'
import { deviationColorStr, fmt, formatMonth } from '@/lib/utils'

interface Props {
  doc: MePerformanceDoc
}

function DevCard({ label, value }: { label: string; value: number | string | null | undefined }) {
  return (
    <div className="glass-card-recessed p-3">
      <div className="label-xs mb-1">{label}</div>
      <div className={`text-base font-medium mt-1 ${deviationColorStr(value)}`}>
        {value !== null && value !== undefined ? fmt(value, 2) : '—'}
      </div>
    </div>
  )
}

function InfoCard({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <div className="glass-card-recessed p-3">
      <div className="label-xs mb-1">{label}</div>
      <div className="text-sm text-slate-700 mt-1">{value ?? '—'}</div>
    </div>
  )
}

export default function DeviationSummary({ doc }: Props) {
  return (
    <section className="glass-card p-5">
      <h2 className="panel-title">CE Deviation Summary &amp; Form Audit</h2>

      {/* CE Deviations */}
      <p className="text-xs text-slate-500 mb-2 font-medium uppercase tracking-wide">Deviations</p>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-4">
        <DevCard label="Max Pmax Deviation" value={doc.maxPmaxDeviation} />
        <DevCard label="Max Pcomp Deviation" value={doc.maxPcomDeviation} />
        <DevCard label="Max MIP Deviation" value={doc.maxIndicatedPrDeviation} />
        <DevCard label="Max Mean Eff Pr Dev" value={doc.maxMeanEffectivePrDeviation} />
        <DevCard label="Unit Exh Temp Dev" value={doc.unitExhTempDeviation} />
        <DevCard label="VIT Index Deviation" value={doc.vitIndexDeviation} />
        <DevCard label="Fuel Pump Mark Dev" value={doc.fuelPumpMarkDeviation} />
        <DevCard label="Min JCW Inlet" value={doc.minJcwTempInlet} />
      </div>

      {/* Form audit info */}
      <p className="text-xs text-slate-500 mb-2 font-medium uppercase tracking-wide">Form Metadata</p>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-3">
        <InfoCard label="Measured By" value={doc.measuredBy} />
        <InfoCard label="Chief Engineer" value={doc['chiefEngineerName/Sign']} />
        <InfoCard label="Tech Form No" value={doc.techFormNo} />
        <InfoCard label="Form Date" value={formatMonth(doc.reportDate)} />
        <InfoCard label="Form Name" value={doc.formName} />
        <InfoCard label="Engine Type" value={doc.engineType} />
        <InfoCard label="Propeller Pitch" value={doc.propellerPitch !== null ? String(doc.propellerPitch) : null} />
        <InfoCard label="SFOC (Gm/kWh)" value={doc['sfoc(Gm/Kwh)'] !== null ? String(doc['sfoc(Gm/Kwh)']) : null} />
      </div>

      {/* Remarks */}
      {doc.remarks && (
        <div className="glass-card-recessed p-3 text-xs mb-3">
          <div className="text-slate-500 mb-1">Remarks</div>
          <div className="text-slate-700">{doc.remarks}</div>
        </div>
      )}

      {/* Form insight */}
      <div className="flex items-center gap-3 text-xs">
        <span className="text-slate-500">Form Insight:</span>
        <span
          className={`font-semibold ${
            doc.formInsight?.internalRemarks === 'File Processed'
              ? 'text-emerald-600'
              : 'text-red-500'
          }`}
        >
          {doc.formInsight?.internalRemarks ?? '—'}
        </span>
      </div>
    </section>
  )
}
