import type {
  ClaimCheckRequest,
  ClaimFormErrors,
  ClaimFormValues,
  Lang,
} from '@/types/claim'

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/

export function getJakartaTodayIso(now: Date = new Date()): string {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
  return formatter.format(now)
}

export function isValidIsoDate(value: string): boolean {
  if (!ISO_DATE_RE.test(value)) {
    return false
  }
  const [y, m, d] = value.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d))
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  )
}

function parseNonNegativeInt(raw: string): number | null {
  const trimmed = raw.trim()
  if (trimmed === '' || !/^\d+$/.test(trimmed)) {
    return null
  }
  const num = Number.parseInt(trimmed, 10)
  return Number.isSafeInteger(num) ? num : null
}

export interface ValidationResult {
  errors: ClaimFormErrors
  payload: ClaimCheckRequest | null
}

export function validateClaimForm(
  values: ClaimFormValues,
  lang: Lang,
  todayIso: string = getJakartaTodayIso(),
): ValidationResult {
  const errors: ClaimFormErrors = {}

  const purchaseDate = values.purchaseDate.trim()
  if (purchaseDate !== '') {
    if (!isValidIsoDate(purchaseDate)) {
      errors.purchaseDate = 'validation.purchaseDateInvalid'
    } else if (purchaseDate > todayIso) {
      errors.purchaseDate = 'validation.purchaseDateFuture'
    }
  }

  const odometerKm = parseNonNegativeInt(values.odometerKm)
  if (values.odometerKm.trim() === '') {
    errors.odometerKm = 'validation.odometerRequired'
  } else if (odometerKm === null || odometerKm < 0 || odometerKm > 999999) {
    errors.odometerKm = 'validation.odometerRange'
  }

  let lastServiceDate = ''
  let lastServiceKm: number | null = null

  if (!values.neverServiced) {
    lastServiceDate = values.lastServiceDate.trim()
    if (lastServiceDate === '') {
      errors.lastServiceDate = 'validation.lastServiceDateRequired'
    } else if (!isValidIsoDate(lastServiceDate)) {
      errors.lastServiceDate = 'validation.lastServiceDateInvalid'
    } else if (lastServiceDate > todayIso) {
      errors.lastServiceDate = 'validation.lastServiceDateFuture'
    } else if (
      purchaseDate !== '' &&
      isValidIsoDate(purchaseDate) &&
      lastServiceDate < purchaseDate
    ) {
      errors.lastServiceDate = 'validation.lastServiceBeforePurchase'
    }

    lastServiceKm = parseNonNegativeInt(values.lastServiceKm)
    if (values.lastServiceKm.trim() === '') {
      errors.lastServiceKm = 'validation.lastServiceKmRequired'
    } else if (lastServiceKm === null || lastServiceKm < 0 || lastServiceKm > 999999) {
      errors.lastServiceKm = 'validation.lastServiceKmRange'
    } else if (odometerKm !== null && lastServiceKm > odometerKm) {
      errors.lastServiceKm = 'validation.lastServiceKmExceedsOdometer'
    }
  }

  const modificationNote = values.hasModification
    ? values.modificationNote.trim()
    : ''
  if (values.hasModification && modificationNote.length > 300) {
    errors.modificationNote = 'validation.modificationNoteMax'
  }

  const complaint = values.complaint.trim()
  if (complaint.length < 10) {
    errors.complaint = 'validation.complaintMin'
  } else if (complaint.length > 1000) {
    errors.complaint = 'validation.complaintMax'
  }

  if (Object.keys(errors).length > 0 || odometerKm === null) {
    return { errors, payload: null }
  }

  return {
    errors: {},
    payload: {
      lang,
      category: values.category,
      purchase_date: purchaseDate === '' ? null : purchaseDate,
      odometer_km: odometerKm,
      last_service: values.neverServiced
        ? null
        : {
            date: lastServiceDate,
            km: lastServiceKm ?? 0,
          },
      has_modification: values.hasModification,
      modification_note:
        values.hasModification && modificationNote !== ''
          ? modificationNote
          : null,
      complaint,
    },
  }
}
