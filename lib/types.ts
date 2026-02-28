export interface UnitData {
  'pMax(Bar)': number | null
  'pComp(Bar)': number | null
  'exhaustTemp(°C)': number | null
  'indicatedPressure(Bar)': number | null
  'meanEffectivePresure(Bar)': number | null
  'indicatedPower(kW)': number | null
  'cylOilFeedRateSetting(gm/kW-hr)': number | null
  'jcwTempInlet(°C)': number | null
  'jcwTempOutlet(°C)': number | null
  'pcoTempOutlet(°C)': number | null
  'pumpMark/FuelIndex': number | null
  vitIndex: number | null
  fuelOffsetHighLoad: number | null
  fuelOffsetLowLoad: number | null
  pMaxOffset: number | null
  'pComp/PscavOffset': number | null
  'exhV/VOpenOffset': number | null
}

export interface PerformanceSection {
  [unit: string]: UnitData | undefined
}

export interface AverageSection {
  'averagePmax(Bar)': number | null
  'averagePcomp(Bar)': number | null
  'averageExhaustTemp(°C)': number | null
  'averageIndicatedPower(kW)': number | null
  'averageMeanEffectivePresure(Bar)': number | null
  'averageJcwTempInlet(°C)': number | null
  'averageJcwTempOutlet(°C)': number | null
  'averagePcoTempOutlet(°C)': number | null
  'averageCylOilFeedRateSetting(gm/kW-hr)': number | null
  'averagePumpMark/FuelIndex': number | null
}

export interface TurbochargerUnit {
  turnochargerRpm: string | null
  'exhaustGasTempT/CInlet(°C)': string | null
  'exhaustGasTempT/COutlet(°C)': string | null
  'turbochargerAirInletTemp(°C)': string | null
  variableTurbineAreaActualNozPos: string | null
  'pressureDropAcrossT/CFilter(mmHշO)': string | null
  'loPressT/CInlet(Bar)': string | null
  'loTempT/CInlet(°C)': string | null
  'loTempT/COutlet(°C)': string | null
  'exhaustBypassValue(%)': string | null
}

export interface TurbochargerSection {
  tc1?: TurbochargerUnit
  tc2?: TurbochargerUnit
  tc3?: TurbochargerUnit
}

export interface AirCoolerUnit {
  'cwTempAirCoolerInlet(°C)': string | null
  'airTempAirCoolerInlet(°C)': string | null
  'cwTempAirCoolerOutlet(°C)': string | null
  'airTempAirCoolerOutlet(°C)': string | null
  'pressureDropAcrossAirCooler(mmHշO)': string | null
}

export interface FuelOilSystem {
  foGrade: string | null
  'foDensity(at15(°C)Kg/M3)': string | null
  'foViscosity(at50°C)': string | null
  'foPressure(Bar)': string | null
  'foTempAtEngine(°C)': string | null
  'foCorrectedDensity(Kg/m3)': string | null
  'correctedLCV(MJ/kg)': string | null
  'foTempAtFlowmeter(°C)': string | null
  'foConsumption(MT/Hr)': string | null
  'sfoc(g/kWH)': string | null
  'foSulphur(%)': string | null
  'foLCV(MJ/Kg)': string | null
  'totalMassAsPerBND(MT)': string | null
  'netEnergyAsPerBND(MMBTU)': string | null
}

export interface LubOilSystem {
  'cylOilConsumption(Ltrs/Day)': string | null
  'scyloc(Actual)(G/Kwhr)': string | null
  accFactor: string | null
  'loPressureEng(Bar)': string | null
  'loTemperatureEngineInlet (°C)': string | null
  'thrustBearingLoTemp(°C)': string | null
  cylLoTbn: string | null
  'cylOilFeedRate(Setting)': string | null
  'cylLoDensity@15°C(Kg/m3)': string | null
}

export interface ElectronicEngineParams {
  'fuelIndex(ECU)%': string | null
  autoTuning: string | null
  fqs: string | null
}

export interface GeneralSection {
  mainEngineRunningHrs: string | null
  engineMaker: string | null
  model: string | null
  load: string | null
  eplImplemented: string | null
  shipCondition: string | null
  'displacement(MT)': string | null
  'maxPowerLimit(KW)afterEPL': string | null
  'draft(F)': string | null
  'draft(A)': string | null
  'trim(mtr)': string | null
  'egbPressureDrop(mmH2O)': string | null
  loadIndicator: string | null
  'engineIndicatedPower(kW)': string | null
  'effectivePower(kW)': string | null
  'shaftPower(kW)': string | null
  'scavengeTemp(°C)': string | null
  'scavengePressure(Bar)': string | null
  windForce: string | null
  'maxLoadLimit(%)AferEPL': string | null
  weather: string | null
  'barometricPressure(mmHշO)': string | null
  'seaWaterTemp(°C)': string | null
  'engineRoomTemp(°C)': string | null
  location: string | null
  engineRpm: string | null
  'speedGps(Kn)': string | null
  'speedLog(Kn)': string | null
  'speedByPitch(Kn)': string | null
  'slip(%)': string | null
  engineRpmInPercentage: string | null
  seaState: string | null
}

export interface FlowmeterSection {
  meFoFlowmeterStartTime: string | null
  meFoFlowmeterStopTime: string | null
  meFoFlowmeterStartCounter: string | null
  meFoFlowmeterStopCounter: string | null
}

export interface FormInsight {
  reportDate: string | null
  vesselName: string | null
  imo: number | null
  internalRemarks: string | null
}

export interface MePerformanceDoc {
  _id?: string
  vesselName: string
  imo: number
  reportMonth: string
  reportDate: string
  formName: string
  techFormNo: string
  path: string
  createdAt: string
  noOfUnits: string | number
  // Top-level CE deviations
  maxPmaxDeviation: string | null
  maxPcomDeviation: string | null
  maxMeanEffectivePrDeviation: string | null
  maxIndicatedPrDeviation: string | null
  unitExhTempDeviation: string | null
  vitIndexDeviation: string | null
  fuelPumpMarkDeviation: string | null
  minJcwTempInlet: string | null
  maxJcwTempOutlet: string | null
  minCylOilFeedRateSetting: string | null
  maxCylOilFeedRateSetting: string | null
  mainEngineMcr: string | null
  mainEngineRpm: string | null
  mainEngineMaker: string | null
  engineType: string | null
  propellerPitch: string | null
  measuredBy: string | null
  'chiefEngineerName/Sign': string | null
  remarks: string | null
  'sfoc(Gm/Kwh)': string | null
  // Nested sections
  performance: PerformanceSection[]
  average: AverageSection[]
  turbocharger: TurbochargerSection[]
  airCooler: Array<{ ac1?: AirCoolerUnit; ac2?: AirCoolerUnit; ac3?: AirCoolerUnit }>
  fuelOilSystem: FuelOilSystem[]
  lubOilSystem: LubOilSystem[]
  electronicEngineParameters: ElectronicEngineParams[]
  general: GeneralSection[]
  flowmeter: FlowmeterSection[]
  formInsight: FormInsight
}
