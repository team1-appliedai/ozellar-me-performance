export interface PolynomialFit {
  degree: number
  coefficients: number[]
  r_squared: number
  valid_range: { min: number; max: number; unit: string }
  output_unit: string
}

export interface VesselBaselineData {
  imo: number
  vessel_name: string
  engine_maker: string
  engine_model: string
  mcr_kw: number
  mcr_rpm: number
  source: {
    trial_type: string
    trial_date: string
    document_reference: string
  }
  shop_trial: {
    sfoc_vs_load?: PolynomialFit
    pmax_vs_load?: PolynomialFit
    pcomp_vs_load?: PolynomialFit
    tc_rpm_vs_load?: PolynomialFit
    engine_rpm_vs_load?: PolynomialFit
    fuel_index_vs_load?: PolynomialFit
    scavenge_pressure_vs_load?: PolynomialFit
    exhaust_before_tc_vs_load?: PolynomialFit
    exhaust_after_tc_vs_load?: PolynomialFit
    kw_vs_speed_ballast?: PolynomialFit
    kw_vs_speed_design?: PolynomialFit
    kw_vs_speed_scantling?: PolynomialFit
  }
}

export interface BaselineValues {
  sfoc: number | null
  pmax: number | null
  pcomp: number | null
  tcRpm: number | null
  engineRpm: number | null
  fuelIndex: number | null
  scavengePressure: number | null
  exhaustBeforeTC: number | null
  exhaustAfterTC: number | null
}
