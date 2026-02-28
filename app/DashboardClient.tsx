'use client'

import { useState, useMemo } from 'react'
import { MePerformanceDoc } from '@/lib/types'
import Header from '@/components/Header'
import EngineOverview from '@/components/EngineOverview'
import CylinderBalance from '@/components/CylinderBalance'
import EcuOffsets from '@/components/EcuOffsets'
import SfocFuelOil from '@/components/SfocFuelOil'
import LubeOil from '@/components/LubeOil'
import Turbocharger from '@/components/Turbocharger'
import AirCoolerScavenge from '@/components/AirCoolerScavenge'
import CoolingWater from '@/components/CoolingWater'
import ElectronicParams from '@/components/ElectronicParams'
import EplPowerMgmt from '@/components/EplPowerMgmt'
import EnvironmentNav from '@/components/EnvironmentNav'
import DeviationSummary from '@/components/DeviationSummary'

interface Props {
  docs: MePerformanceDoc[]
}

export default function DashboardClient({ docs }: Props) {
  const [selectedMonth, setSelectedMonth] = useState<string>(
    docs[docs.length - 1]?.reportMonth ?? ''
  )

  const selectedDoc = useMemo(
    () => docs.find((d) => d.reportMonth === selectedMonth) ?? docs[docs.length - 1],
    [docs, selectedMonth]
  )

  if (!selectedDoc) return null

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <Header
        docs={docs}
        selectedDoc={selectedDoc}
        selectedMonth={selectedMonth}
        onMonthChange={setSelectedMonth}
      />
      <main className="max-w-[1600px] mx-auto px-4 pb-8 space-y-4">
        {/* Panel 1 */}
        <EngineOverview doc={selectedDoc} />

        {/* Panels 2 + 3 */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          <CylinderBalance doc={selectedDoc} />
          <EcuOffsets doc={selectedDoc} />
        </div>

        {/* Panel 4 */}
        <SfocFuelOil doc={selectedDoc} allDocs={docs} />

        {/* Panels 5 + 6 */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          <LubeOil doc={selectedDoc} allDocs={docs} />
          <Turbocharger doc={selectedDoc} allDocs={docs} />
        </div>

        {/* Panels 7 + 8 */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          <AirCoolerScavenge doc={selectedDoc} />
          <CoolingWater doc={selectedDoc} />
        </div>

        {/* Panels 9 + 10 */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          <ElectronicParams doc={selectedDoc} allDocs={docs} />
          <EplPowerMgmt doc={selectedDoc} allDocs={docs} />
        </div>

        {/* Panel 11 */}
        <EnvironmentNav doc={selectedDoc} />

        {/* Panel 12 */}
        <DeviationSummary doc={selectedDoc} />
      </main>
    </div>
  )
}
