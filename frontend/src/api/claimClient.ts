import { mockCheckClaim } from '@/api/mockClaimService'
import type {
  ApiResponse,
  ClaimCheckData,
  ClaimCheckRequest,
  ClaimErrorDetail,
  ErrorCode,
  SafetyWarningCode,
} from '@/types/claim'

const VALID_ERROR_CODES: ReadonlySet<string> = new Set<ErrorCode>([
  'INVALID_INPUT',
  'QUOTA_EXHAUSTED',
  'SERVICE_UNAVAILABLE',
])

const VALID_SAFETY_CODES: ReadonlySet<string> = new Set<SafetyWarningCode>([
  'BRAKE',
  'FUEL_LEAK',
  'ELECTRICAL_BURN',
])

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function parseErrorDetail(raw: unknown): ClaimErrorDetail {
  if (!isRecord(raw)) {
    return {
      code: 'SERVICE_UNAVAILABLE',
      message: 'Unexpected server error.',
    }
  }

  const codeStr = typeof raw.code === 'string' ? raw.code : ''
  const code: ErrorCode = VALID_ERROR_CODES.has(codeStr)
    ? (codeStr as ErrorCode)
    : 'SERVICE_UNAVAILABLE'
  const message =
    typeof raw.message === 'string' ? raw.message : 'Unexpected server error.'

  let safetyWarnings: SafetyWarningCode[] | undefined
  if (Array.isArray(raw.safety_warnings)) {
    const parsed = raw.safety_warnings.filter(
      (item): item is SafetyWarningCode =>
        typeof item === 'string' && VALID_SAFETY_CODES.has(item),
    )
    if (parsed.length > 0) {
      safetyWarnings = parsed
    }
  }

  return {
    code,
    message,
    ...(safetyWarnings ? { safety_warnings: safetyWarnings } : {}),
  }
}

export const IS_MOCK_API = import.meta.env.VITE_USE_MOCK_API === 'true'

export async function checkClaim(
  request: ClaimCheckRequest,
): Promise<ApiResponse<ClaimCheckData>> {
  if (IS_MOCK_API) {
    return mockCheckClaim(request)
  }

  try {
    const response = await fetch('/api/claims/check', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(request),
    })

    const json: unknown = await response.json().catch(() => null)

    if (isRecord(json) && json.error !== null && json.error !== undefined) {
      return {
        data: null,
        error: parseErrorDetail(json.error),
      }
    }

    if (response.ok && isRecord(json) && isRecord(json.data)) {
      return {
        data: json.data as unknown as ClaimCheckData,
        error: null,
      }
    }

    return {
      data: null,
      error: {
        code: response.status === 422 ? 'INVALID_INPUT' : 'SERVICE_UNAVAILABLE',
        message: `Request failed with status ${response.status}`,
      },
    }
  } catch {
    return {
      data: null,
      error: {
        code: 'SERVICE_UNAVAILABLE',
        message: 'Could not reach the claim assessment service.',
      },
    }
  }
}
