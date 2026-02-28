'use client'

import { useState, useEffect, useRef } from 'react'
import type { VesselBaselineData } from '@/lib/baseline-types'

const cache = new Map<number, VesselBaselineData>()

export function useVesselBaseline(imo: number | null | undefined) {
  const [baseline, setBaseline] = useState<VesselBaselineData | null>(
    imo ? (cache.get(imo) ?? null) : null
  )
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const fetchedRef = useRef<number | null>(null)

  useEffect(() => {
    if (!imo || fetchedRef.current === imo) return
    if (cache.has(imo)) {
      setBaseline(cache.get(imo)!)
      return
    }

    fetchedRef.current = imo
    setIsLoading(true)
    setError(null)

    fetch(`/api/vessel-baseline?imo=${imo}`)
      .then((res) => {
        if (!res.ok) throw new Error(`Baseline not found for IMO ${imo}`)
        return res.json()
      })
      .then((data: VesselBaselineData) => {
        cache.set(imo, data)
        setBaseline(data)
      })
      .catch((err) => setError(err.message))
      .finally(() => setIsLoading(false))
  }, [imo])

  return { baseline, isLoading, error, hasBaseline: baseline !== null }
}
