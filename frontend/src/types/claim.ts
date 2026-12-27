export type Lang = 'id' | 'en'

export type Category = 'matic' | 'bebek' | 'sport'

export type ComponentType = 'engine' | 'electrical' | 'frame' | 'battery'

export type ClaimStatus =
  | 'LIKELY_COVERED'
  | 'LIKELY_NOT_COVERED'
  | 'NEEDS_CHECK'

export type WarrantyState = 'ACTIVE' | 'EXPIRED' | 'UNKNOWN'

export type ServiceState = 'OK' | 'OVERDUE' | 'UNKNOWN'

export type SafetyWarningCode = 'BRAKE' | 'FUEL_LEAK' | 'ELECTRICAL_BURN'

export type CorrectionReason =
  | 'WARRANTY_EXPIRED'
  | 'SERVICE_OVERDUE'
  | 'INCOMPLETE_DATA'
  | 'MODIFICATION'
  | 'NO_BASIS'

export type ErrorCode =
  | 'INVALID_INPUT'
  | 'QUOTA_EXHAUSTED'
  | 'SERVICE_UNAVAILABLE'

export interface LastServiceInput {
  date: string
  km: number
}

export interface ClaimCheckRequest {
  lang: Lang
  category: Category
  purchase_date: string | null
  odometer_km: number
  last_service: LastServiceInput | null
  has_modification: boolean
  modification_note: string | null
  complaint: string
}

export interface ComponentWarranty {
  state: WarrantyState
  expires_on: string | null
  km_limit: number
}

export interface ClauseItem {
  code: string
  title: string
  text: string
}

export interface ClaimCheckData {
  status: ClaimStatus
  component: ComponentType | null
  explanation: string | null
  next_steps: string[]
  warranty: Record<ComponentType, ComponentWarranty>
  checked_on: string
  service_state: ServiceState
  safety_warnings: SafetyWarningCode[]
  clauses: ClauseItem[]
  corrected: boolean
  correction_reason: CorrectionReason | null
}

export interface ClaimErrorDetail {
  code: ErrorCode
  message: string
  safety_warnings?: SafetyWarningCode[]
}

export type ApiResponse<T> =
  | { data: T; error: null }
  | { data: null; error: ClaimErrorDetail }

export interface ClaimFormValues {
  category: Category
  purchaseDate: string
  odometerKm: string
  neverServiced: boolean
  lastServiceDate: string
  lastServiceKm: string
  hasModification: boolean
  modificationNote: string
  complaint: string
}

export type ClaimFormField =
  | 'category'
  | 'purchaseDate'
  | 'odometerKm'
  | 'lastServiceDate'
  | 'lastServiceKm'
  | 'modificationNote'
  | 'complaint'

export type ClaimFormErrors = Partial<Record<ClaimFormField, string>>

export type ClaimRequestState =
  | { status: 'idle' }
  | { status: 'loading' }
  | {
      status: 'success'
      data: ClaimCheckData
      submittedLang: Lang
      submittedComplaint: string
      submittedOdometerKm: number
      submittedPurchaseDate: string | null
      submittedHasLastService: boolean
    }
  | {
      status: 'error'
      error: ClaimErrorDetail
    }
