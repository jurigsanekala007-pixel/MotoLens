export type VisualMode = 'X_RAY' | 'CUTAWAY' | 'EXPLODED' | 'ISOLATION';

export type HealthStatus = 'CRITICAL' | 'WARNING' | 'HEALTHY' | 'NEUTRAL';

export type AppSection = 'home' | 'workspace' | 'knowledge' | 'mil' | 'compare';

export type VehicleFamilyId =
  | 'skutik_injeksi_110_125'
  | 'skutik_injeksi_150_160'
  | 'bebek_injeksi_115_125'
  | 'sport_injeksi_150_250'
  | 'karburator_100_150';

export type MotorBrand = 'universal' | 'honda' | 'yamaha' | 'suzuki' | 'kawasaki';

export type MotorCategory =
  | 'matic_injeksi'
  | 'bebek_injeksi'
  | 'sport_injeksi'
  | 'karburator';

export type AudienceMode = 'owner' | 'mechanic';

export type SafetyLevel = 'NORMAL' | 'CAUTION' | 'WARNING' | 'CRITICAL';

export type RideRecommendation =
  | 'safe_to_inspect'
  | 'inspect_before_extended_use'
  | 'stop_riding_inspect'
  | 'turn_off_call_professional';

export type LikelihoodTier = 'STRONG' | 'MEDIUM' | 'LOW' | 'UNDETERMINED';

export interface SafetyAssessment {
  level: SafetyLevel;
  ride_recommendation: RideRecommendation;
  headline: string;
  triggers: string[];
  escalation_required: boolean;
  safe_actions: string[];
}

export interface SymptomInterpretation {
  symptoms: string[];
  conditions: string[];
  duration: string;
  severity: string;
  vehicle_state: string;
}

export interface MechanicMeasurements {
  batteryRestV?: string;
  chargingV?: string;
  fuelPressurePsi?: string;
  compressionPsi?: string;
  coilPrimaryOhm?: string;
  coilSecondaryKohm?: string;
  dtcScanner?: string;
}

export type SystemModule =
  | 'bahan_bakar'
  | 'pengapian'
  | 'udara_mesin'
  | 'transmisi_cvt'
  | 'kelistrikan'
  | 'pendinginan';

export type SymptomCategory =
  | 'mesin_bbm'
  | 'cvt_transmisi'
  | 'kelistrikan'
  | 'pendingin_pelumas';

export type SensoryGroup = 'sound' | 'smoke' | 'spark_color';

export type FlowLayer = 'air' | 'fuel' | 'coolant' | 'electric' | 'exhaust';

export interface MotorProfile {
  id: MotorCategory;
  name: string;
  fuelSystem: 'Injeksi (EFI)' | 'Karburator';
  transmission: 'CVT Otomatis' | 'Manual Kopling / Semi-Otomatis';
  exampleModels: string;
}

export interface VehicleFamilySpecs {
  displacementCc: string;
  cylinders: string;
  fuelType: string;
  fuelDelivery: 'Injeksi (EFI)' | 'Karburator';
  coolingSystem: 'Pendingin Udara Paksa' | 'Pendingin Cairan (Radiator)' | 'Pendingin Udara Alami';
  ignitionSystem: string;
  transmission: string;
  frameType: string;
  brakeSystem: string;
  absCbsOption: string;
  engineCodePattern: string;
  yearRange: string;
  market: string;
}

export interface VehicleFamily {
  id: VehicleFamilyId;
  name: string;
  shortLabel: string;
  category: MotorCategory;
  summary: string;
  specs: VehicleFamilySpecs;
  compatibleComponents: string[];
  commonChecks: string[];
  sourceName: string;
  verificationStatus: 'general_reference' | 'verified';
}

export type SourceTier = 1 | 2 | 3 | 4 | 5 | 6;

export interface SourceProvenance {
  id: string;
  sourceName: string;
  url?: string;
  publishedAt?: string;
  retrievedAt: string;
  applicableModel: string;
  sourceTier: SourceTier;
  trustLevel: 'Tinggi' | 'Sedang' | 'Rendah';
  verificationStatus: 'verified' | 'general_reference' | 'candidate' | 'unconfirmed';
  licenseNote: string;
  reviewedAt?: string;
  reviewNote?: string;
  summary: string;
}

export interface KnowledgeDocument {
  id: string;
  title: string;
  system: SystemModule;
  docType: 'acuan_internal' | 'prosedur_cek' | 'batas_servis' | 'keselamatan';
  excerpt: string;
  applicableFamilies: VehicleFamilyId[];
  applicableCategories: MotorCategory[];
  componentIds: string[];
  symptomIds: string[];
  sourceName: string;
  sourceTier: SourceTier;
  verificationStatus: 'general_reference' | 'verified';
  updatedAt: string;
}

export interface VisualAssetResolution {
  src: string;
  tier: 'verified_technical' | 'internal_component' | 'family_schematic' | 'conceptual_ai';
  badgeLabel: string;
  matchLabel: string;
  sourceNote: string;
  licenseNote: string;
  isConceptual: boolean;
}

export type FeedbackRating = 'helpful' | 'partial' | 'wrong';

export interface DiagnosisRunRecord {
  id: string;
  sessionId: string;
  version: number;
  createdAt: string;
  motorFamilyId: VehicleFamilyId;
  motorName: string;
  safetyLevel: SafetyLevel;
  topComponent: string;
  summary: string;
  symptoms: string[];
  candidateSummary: string;
  sourcesCount: number;
}

export interface DiagnosisFeedbackRecord {
  id: string;
  sessionId: string;
  runId: string;
  rating: FeedbackRating;
  actualCause: string;
  note: string;
  createdAt: string;
}

export interface MotorcycleComponent {
  id: string;
  name: string;
  shortName: string;
  system: SystemModule;
  systemLabel: string;
  summary: string;
  functionText: string;
  symptoms: string[];
  quickCheck: string;
  serviceLimit: string;
  torqueSpec: string;
  tools: string[];
  estimatedCostIdr: string;
  safetyNote: string;
  hotspot: { x: number; y: number };
  camera: { x: number; y: number; zoom: number };
  explodedOffset: { dx: number; dy: number };
  disassemblyOrder: number;
  disassemblyStep: string;
  applicableTo: MotorCategory[];
  optionalOnModels?: boolean;
}

export interface MotorModelSpec {
  id: string;
  brand: MotorBrand;
  name: string;
  category: MotorCategory;
  familyId: VehicleFamilyId;
  yearRange: string;
  displacementCc: string;
  engineCode: string;
  valveClearance: string;
  oilCapacity: string;
  sparkPlugSpec: string;
  features: string[];
  modelComponents: string[];
  notes: string;
}

export interface SymptomOption {
  id: string;
  category: SymptomCategory;
  label: string;
  description: string;
  primaryComponents: string[];
  secondaryComponents: string[];
  defaultMilHint?: string;
}

export interface SensoryIndicator {
  id: string;
  group: SensoryGroup;
  label: string;
  status: 'NORMAL' | 'WARNING' | 'CRITICAL';
  analysis: string;
  repairAdvice: string;
  primaryComponents: string[];
  secondaryComponents: string[];
  linkedSymptoms?: string[];
}

export interface TroubleshootingStep {
  id: string;
  symptomIds: string[];
  question: string;
  detail: string;
  isDynamic?: boolean;
  targetComponentId?: string;
  yesEffect: {
    note: string;
    boostCritical?: string[];
    boostWarning?: string[];
    markHealthy?: string[];
  };
  noEffect: {
    note: string;
    boostCritical?: string[];
    boostWarning?: string[];
    markHealthy?: string[];
  };
}

export type AnswerValue = 'yes' | 'no' | 'unknown';

export interface DynamicFollowupQuestion {
  id: string;
  question: string;
  detail: string;
  purpose: string;
  targetComponentId?: string;
}

export interface VehicleMeta {
  year: string;
  variant: string;
  market: string;
  confirmed: boolean;
}

export interface ComplaintMedia {
  kind: 'image' | 'video';
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  previewUrl: string;
  base64?: string;
}

export interface MilCode {
  code: string;
  brand: MotorBrand;
  systemTag: string;
  blinkPattern?: { long: number; short: number };
  obd2?: string;
  title: string;
  componentId: string;
  severity: 'CRITICAL' | 'WARNING';
  cause: string;
  action: string;
  applicableSystem: 'injeksi' | 'semua';
}

export interface VisualAction {
  target_component: string;
  switch_mode?: VisualMode;
  camera_zoom?: number;
  highlight_color?: 'CRITICAL' | 'WARNING' | 'HEALTHY' | 'SELECTED';
  trigger_animation?: 'normal' | 'fault';
  focus_reason?: string;
}

export interface RepairGuide {
  tools: string[];
  service_limit: string;
  estimated_cost_idr: string;
  safety_warning: string;
  steps: string[];
  difficulty?: 'Pemula' | 'Menengah' | 'Profesional';
  verification_note?: string;
  escalation_required?: boolean;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  imageDataUrl?: string;
  contextComponentId?: string;
  visualAction?: VisualAction;
  repairGuide?: RepairGuide;
  safety?: SafetyAssessment;
  error?: boolean;
}

export interface DiagnosisCandidate {
  componentId: string;
  componentName?: string;
  status: HealthStatus;
  confidenceLabel: 'Tinggi' | 'Sedang' | 'Rendah';
  likelihood: LikelihoodTier;
  score: number;
  reason: string;
  evidenceFor: string[];
  evidenceAgainst: string[];
  checks: string[];
  sources?: SourceProvenance[];
  verificationStatus: 'general_reference' | 'unverified' | 'candidate' | 'verified';
}

export interface DiagnosisVehicleMatch {
  status: 'verified' | 'candidate' | 'unverified';
  familyId?: VehicleFamilyId;
  familyName?: string;
  motorModel: string;
  year?: string;
  variant?: string;
  note: string;
}

export interface DiagnosisContract {
  diagnosis_id: string;
  generated_at: string;
  vehicle_match: DiagnosisVehicleMatch;
  summary: string;
  urgency: 'Rendah' | 'Sedang' | 'Tinggi';
  safety: SafetyAssessment;
  symptom_interpretation: SymptomInterpretation;
  hypotheses: DiagnosisCandidate[];
  unresolved_questions: string[];
  first_check_tip: string;
  sources: SourceProvenance[];
  verification_note: string;
  // backward-compatible fields consumed by existing UI
  candidates: DiagnosisCandidate[];
  unresolvedQuestions: string[];
  firstCheckTip: string;
}

export interface SavedSession {
  id: string;
  date: string;
  motorName: string;
  brand?: MotorBrand;
  odometerKm?: number;
  symptoms: string[];
  milCode?: string;
  topComponent: string;
}

export interface MechanicContextPayload {
  event: 'HOTSPOT_SELECTED' | 'DIAGNOSIS_SYNC' | 'USER_CHAT';
  motor_model: string;
  motor_brand: MotorBrand;
  vehicle_family_id?: VehicleFamilyId;
  fuel_system: string;
  odometer_km: number;
  oil_age_km: number;
  component_id: string | null;
  component_name: string | null;
  diagnosis_status: HealthStatus;
  active_view_mode: VisualMode;
  simulation_fault: boolean;
  selected_symptoms: string[];
  sensory_findings?: string[];
  occurrence_conditions?: string[];
  mil_code: string | null;
  troubleshooting_notes: string[];
  knowledge_refs?: string[];
  audience_mode: AudienceMode;
  safety_level: SafetyLevel;
  mechanic_measurements?: MechanicMeasurements;
}
