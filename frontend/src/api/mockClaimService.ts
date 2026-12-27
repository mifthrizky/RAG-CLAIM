import { getJakartaTodayIso } from '@/lib/validation'
import type {
  ApiResponse,
  ClaimCheckData,
  ClaimCheckRequest,
  ClaimStatus,
  ClauseItem,
  ComponentType,
  ComponentWarranty,
  CorrectionReason,
  SafetyWarningCode,
  ServiceState,
} from '@/types/claim'

const WARRANTY_RULES: Record<ComponentType, { months: number; kmLimit: number }> = {
  engine: { months: 36, kmLimit: 36000 },
  electrical: { months: 24, kmLimit: 24000 },
  frame: { months: 12, kmLimit: 12000 },
  battery: { months: 6, kmLimit: 6000 },
}

const DUMMY_CLAUSES: Record<string, ClauseItem> = {
  'KG-1.1': {
    code: 'KG-1.1',
    title: 'Masa Berlaku Garansi Komponen',
    text: 'Garansi berlaku hingga batas waktu atau jarak tempuh tercapai lebih dulu: Mesin 36 bulan / 36.000 km, Kelistrikan 24 bulan / 24.000 km, Rangka 12 bulan / 12.000 km, dan Baterai (Aki) 6 bulan / 6.000 km. Klaim tepat pada hari atau kilometer batas masih dinyatakan berlaku.',
  },
  'KG-2.1': {
    code: 'KG-2.1',
    title: 'Kewajiban Servis Berkala',
    text: 'Pemilik kendaraan wajib melakukan servis berkala di bengkel resmi minimal setiap 4 bulan atau setiap 4.000 km, mana yang tercapai lebih dulu. Keterlambatan servis berkala hanya menggugurkan garansi komponen mesin dan tidak menggugurkan komponen lain yang masih aktif.',
  },
  'KG-3.2': {
    code: 'KG-3.2',
    title: 'Modifikasi dan Suku Cadang Non-Resmi',
    text: 'Perubahan spesifikasi teknis, pemasangan aksesori tambahan pada jalur kelistrikan/mesin, atau penggunaan suku cadang tidak resmi memerlukan pemeriksaan teknis menyeluruh untuk menentukan apakah keluhan berkaitan langsung dengan modifikasi tersebut.',
  },
  'KG-4.1': {
    code: 'KG-4.1',
    title: 'Cakupan Cacat Produksi Mesin',
    text: 'Cacat material atau kesalahan perakitan pabrik pada blok silinder, kepala silinder, transmisi, dan komponen internal mesin lainnya ditanggung selama masa garansi aktif serta riwayat servis berkala terpenuhi.',
  },
  'KG-4.2': {
    code: 'KG-4.2',
    title: 'Cakupan Komponen Kelistrikan & Pengapian',
    text: 'Kerusakan fungsi ECU, koil pengapian, kiprok, sakelar utama, dan rangkaian kabel standar akibat cacat pabrik masuk dalam lingkup peninjauan garansi kelistrikan selama tidak terdapat indikasi modifikasi jalur listrik atau korsleting akibat air.',
  },
  'KG-4.3': {
    code: 'KG-4.3',
    title: 'Cakupan Rangka & Struktur Utama',
    text: 'Keretakan las pabrik atau deformasi struktur rangka utama tanpa riwayat benturan, kecelakaan, maupun beban berlebih dapat diajukan untuk evaluasi garansi rangka.',
  },
  'KG-4.4': {
    code: 'KG-4.4',
    title: 'Ketentuan Garansi Baterai (Aki)',
    text: 'Penurunan daya baterai (aki) di bawah standar pabrikan akibat cacat sel internal ditanggung dalam batas 6 bulan atau 6.000 km. Pengosongan daya akibat lupa mematikan kontak atau tambahan beban listrik eksternal tidak termasuk cakupan.',
  },
  'FAQ-03': {
    code: 'FAQ-03',
    title: 'Komponen Habis Pakai & Perawatan Rutin',
    text: 'Komponen habis pakai seperti kampas rem, busi, oli mesin, filter udara, ban, bohlam, dan V-belt yang aus karena pemakaian normal tidak termasuk garansi kecuali terbukti rusak akibat cacat produksi komponen utama.',
  },
  'PP-02': {
    code: 'PP-02',
    title: 'Prosedur Pemeriksaan Bengkel Resmi',
    text: 'Setiap perkiraan awal wajib dilanjutkan dengan inspeksi fisik oleh teknisi bersertifikat beserta pengecekan buku servis dan nomor rangka/mesin sebelum penetapan klaim resmi.',
  },
}

function addMonthsClamped(isoDate: string, monthsToAdd: number): string {
  const [year, month, day] = isoDate.split('-').map(Number)
  const zeroBasedMonth = month - 1 + monthsToAdd
  const targetYear = year + Math.floor(zeroBasedMonth / 12)
  const targetMonthIndex = ((zeroBasedMonth % 12) + 12) % 12
  const lastDayOfTargetMonth = new Date(
    Date.UTC(targetYear, targetMonthIndex + 1, 0),
  ).getUTCDate()
  const clampedDay = Math.min(day, lastDayOfTargetMonth)

  const yyyy = String(targetYear).padStart(4, '0')
  const mm = String(targetMonthIndex + 1).padStart(2, '0')
  const dd = String(clampedDay).padStart(2, '0')
  return `${yyyy}-${mm}-${dd}`
}

function computeWarranty(
  purchaseDate: string | null,
  odometerKm: number,
  todayIso: string,
): Record<ComponentType, ComponentWarranty> {
  const result = {} as Record<ComponentType, ComponentWarranty>
  const components: ComponentType[] = ['engine', 'electrical', 'frame', 'battery']

  for (const comp of components) {
    const rule = WARRANTY_RULES[comp]
    if (purchaseDate === null) {
      result[comp] = {
        state: odometerKm > rule.kmLimit ? 'EXPIRED' : 'UNKNOWN',
        expires_on: null,
        km_limit: rule.kmLimit,
      }
      continue
    }

    const expiresOn = addMonthsClamped(purchaseDate, rule.months)
    const isExpired = todayIso > expiresOn || odometerKm > rule.kmLimit
    result[comp] = {
      state: isExpired ? 'EXPIRED' : 'ACTIVE',
      expires_on: expiresOn,
      km_limit: rule.kmLimit,
    }
  }

  return result
}

function computeServiceState(
  purchaseDate: string | null,
  odometerKm: number,
  lastService: { date: string; km: number } | null,
  todayIso: string,
): ServiceState {
  if (lastService !== null) {
    const dueDate = addMonthsClamped(lastService.date, 4)
    const kmGap = odometerKm - lastService.km
    return todayIso > dueDate || kmGap > 4000 ? 'OVERDUE' : 'OK'
  }

  if (purchaseDate === null) {
    return odometerKm > 4000 ? 'OVERDUE' : 'UNKNOWN'
  }

  const dueDate = addMonthsClamped(purchaseDate, 4)
  return todayIso > dueDate || odometerKm > 4000 ? 'OVERDUE' : 'OK'
}

function detectSafetyWarnings(complaint: string): SafetyWarningCode[] {
  const lower = complaint.toLowerCase()
  const warnings: SafetyWarningCode[] = []

  if (
    /\b(rem|brake|brakes)\b/.test(lower) &&
    /(blong|tidak pakem|loss|fail|not working|macet|los|gagal|ngempos)/.test(lower)
  ) {
    warnings.push('BRAKE')
  } else if (/(rem blong|brakes not working|brake failure)/.test(lower)) {
    warnings.push('BRAKE')
  }

  if (
    /(bensin bocor|bbm bocor|tangki bocor|selang bensin|fuel leak|gasoline leak|petrol leak|bau bensin menyengat)/.test(
      lower,
    )
  ) {
    warnings.push('FUEL_LEAK')
  }

  if (
    /(kabel terbakar|bau hangus|bau gosong|asap dari kabel|korslet|short circuit|electrical burn|wiring smoke|wire melting|burning smell)/.test(
      lower,
    )
  ) {
    warnings.push('ELECTRICAL_BURN')
  }

  return warnings
}

function inferComponent(complaint: string): ComponentType | null {
  const lower = complaint.toLowerCase()
  if (/(aki|accu|battery|drop tegangan|tekor)/.test(lower)) {
    return 'battery'
  }
  if (
    /(rangka|frame|sasis|chassis|karat rangka|retak rangka|las rangka)/.test(lower)
  ) {
    return 'frame'
  }
  if (
    /(listrik|kelistrikan|ecu|cdi|lampu|spidometer|speedometer|starter elektrik|kiprok|koil|kabel|electrical|wiring|ignition|sensor)/.test(
      lower,
    )
  ) {
    return 'electrical'
  }
  if (
    /(mesin|engine|oli|piston|silinder|klep|transmisi|cvt|kopling|ngebul|kasar|mogok|brebet|knalpot|gearbox|stalling|knocking)/.test(
      lower,
    )
  ) {
    return 'engine'
  }
  return null
}

function isWearAndTearComplaint(complaint: string): boolean {
  const lower = complaint.toLowerCase()
  return /(kampas rem|brake pad|ban gundul|worn tire|busi aus|oli habis|bohlam putus|v-belt aus)/.test(
    lower,
  )
}

function uniqueClauses(codes: string[]): ClauseItem[] {
  const seen = new Set<string>()
  const list: ClauseItem[] = []
  for (const code of codes) {
    if (!seen.has(code) && DUMMY_CLAUSES[code]) {
      seen.add(code)
      list.push(DUMMY_CLAUSES[code])
    }
  }
  return list
}

export async function mockCheckClaim(
  request: ClaimCheckRequest,
): Promise<ApiResponse<ClaimCheckData>> {
  // Simulate realistic backend round-trip latency so loading state is testable
  await new Promise((resolve) => {
    window.setTimeout(resolve, 650)
  })

  const safetyWarnings = detectSafetyWarnings(request.complaint)
  const lowerComplaint = request.complaint.toLowerCase()

  if (lowerComplaint.includes('simulate:quota')) {
    return {
      data: null,
      error: {
        code: 'QUOTA_EXHAUSTED',
        message: 'Daily LLM quota has been exhausted.',
        ...(safetyWarnings.length > 0 ? { safety_warnings: safetyWarnings } : {}),
      },
    }
  }

  if (lowerComplaint.includes('simulate:unavailable')) {
    return {
      data: null,
      error: {
        code: 'SERVICE_UNAVAILABLE',
        message: 'Upstream inference service is temporarily unavailable.',
        ...(safetyWarnings.length > 0 ? { safety_warnings: safetyWarnings } : {}),
      },
    }
  }

  if (lowerComplaint.includes('simulate:invalid')) {
    return {
      data: null,
      error: {
        code: 'INVALID_INPUT',
        message: 'Request payload failed server validation.',
        ...(safetyWarnings.length > 0 ? { safety_warnings: safetyWarnings } : {}),
      },
    }
  }

  const todayIso = getJakartaTodayIso()
  const warranty = computeWarranty(
    request.purchase_date,
    request.odometer_km,
    todayIso,
  )
  const serviceState = computeServiceState(
    request.purchase_date,
    request.odometer_km,
    request.last_service,
    todayIso,
  )
  const component = inferComponent(request.complaint)

  // Simulated LLM initial verdict before deterministic guardrails
  let status: ClaimStatus = 'LIKELY_COVERED'
  let clauseCodes: string[] = []
  let explanation: string | null = null
  let nextSteps: string[] = []

  if (isWearAndTearComplaint(request.complaint)) {
    status = 'LIKELY_NOT_COVERED'
    clauseCodes = ['FAQ-03', 'PP-02']
    explanation =
      request.lang === 'en'
        ? 'As a preliminary estimate, your reported issue points to a normal wear-and-tear consumable item, which is generally excluded from factory warranty coverage unless caused by a primary component defect.'
        : 'Sebagai perkiraan awal, keluhan yang Anda sampaikan mengarah pada komponen habis pakai akibat pemakaian normal, yang umumnya tidak termasuk cakupan garansi pabrik kecuali dipicu cacat komponen utama.'
    nextSteps =
      request.lang === 'en'
        ? [
            'Have a certified workshop technician inspect the affected part directly to confirm whether wear is normal or caused by another component.',
            'Inform the customer that final eligibility is determined only after physical inspection.',
          ]
        : [
            'Lakukan pemeriksaan fisik langsung oleh teknisi untuk memastikan apakah keausan bersifat normal atau dipicu kerusakan komponen lain.',
            'Sampaikan kepada pemilik motor bahwa kepastian cakupan tetap ditentukan setelah inspeksi teknisi.',
          ]
  } else if (component === 'engine') {
    clauseCodes = ['KG-4.1', 'KG-1.1', 'KG-2.1', 'PP-02']
    explanation =
      request.lang === 'en'
        ? 'As a preliminary estimate, your complaint involves an engine component within the active warranty period and regular service window, so it appears eligible for warranty evaluation.'
        : 'Sebagai perkiraan awal, keluhan yang Anda laporkan berkaitan dengan komponen mesin yang masih berada dalam masa garansi aktif dan jadwal servis berkala terpenuhi, sehingga berpeluang masuk cakupan garansi.'
    nextSteps =
      request.lang === 'en'
        ? [
            'Verify the service booklet stamps and match the frame/engine numbers against vehicle records.',
            'Schedule a certified technician diagnostic check to confirm whether the issue stems from a manufacturing defect.',
            'Document diagnostic readings before submitting any formal warranty assessment.',
          ]
        : [
            'Periksa buku servis berkala serta kesesuaian nomor rangka dan nomor mesin kendaraan.',
            'Lanjutkan pemeriksaan diagnostik oleh teknisi untuk memastikan apakah kerusakan berasal dari cacat produksi.',
            'Catat hasil pemeriksaan teknis sebagai dasar keputusan akhir bengkel.',
          ]
  } else if (component === 'electrical') {
    clauseCodes = ['KG-4.2', 'KG-1.1', 'PP-02']
    explanation =
      request.lang === 'en'
        ? 'As a preliminary estimate, your reported symptom points to a factory electrical component still within the 24-month / 24,000 km limit and appears eligible for warranty inspection.'
        : 'Sebagai perkiraan awal, keluhan yang Anda tulis mengarah pada komponen kelistrikan standar yang masih berada dalam batas 24 bulan / 24.000 km sehingga berpeluang masuk peninjauan garansi.'
    nextSteps =
      request.lang === 'en'
        ? [
            'Inspect the wiring harness and connectors for water ingress or external tapping.',
            'Run an electrical load and diagnostic scan with a workshop technician.',
          ]
        : [
            'Periksa soket dan jalur kabel standar untuk memastikan tidak ada indikasi kemasukan air atau sambungan eksternal.',
            'Lakukan pengecekan arus dan pemindaian diagnostik bersama teknisi bengkel.',
          ]
  } else if (component === 'frame') {
    clauseCodes = ['KG-4.3', 'KG-1.1', 'PP-02']
    explanation =
      request.lang === 'en'
        ? 'As a preliminary estimate, this frame issue falls within the active 12-month / 12,000 km window and appears eligible for technical warranty evaluation.'
        : 'Sebagai perkiraan awal, keluhan rangka yang Anda laporkan masih dalam batas 12 bulan / 12.000 km sehingga berpeluang masuk evaluasi garansi rangka.'
    nextSteps =
      request.lang === 'en'
        ? [
            'Inspect the frame welds visually for signs of collision, impact, or abnormal load.',
            'Record clear workshop inspection notes for final technician determination.',
          ]
        : [
            'Periksa area rangka secara visual untuk memastikan tidak ada bekas benturan, kecelakaan, atau beban berlebih.',
            'Catat hasil inspeksi fisik teknisi sebagai bahan penetapan akhir.',
          ]
  } else if (component === 'battery') {
    clauseCodes = ['KG-4.4', 'KG-1.1', 'PP-02']
    explanation =
      request.lang === 'en'
        ? 'As a preliminary estimate, the reported battery issue is within the 6-month / 6,000 km coverage window and appears eligible for battery load testing under warranty.'
        : 'Sebagai perkiraan awal, keluhan baterai (aki) yang Anda sampaikan masih dalam batas 6 bulan / 6.000 km sehingga berpeluang masuk peninjauan garansi setelah uji beban.'
    nextSteps =
      request.lang === 'en'
        ? [
            'Measure resting voltage and run a standard battery load test at the workshop.',
            'Check the charging system output to rule out deep discharge from external loads.',
          ]
        : [
            'Ukur tegangan diam dan lakukan uji beban baterai (aki) sesuai standar bengkel.',
            'Periksa sistem pengisian untuk memastikan pengosongan daya bukan disebabkan beban listrik tambahan.',
          ]
  }

  // Apply deterministic guardrails in priority order
  let corrected = false
  let correctionReason: CorrectionReason | null = null

  if (component === null) {
    status = 'NEEDS_CHECK'
    corrected = true
    correctionReason = 'NO_BASIS'
    clauseCodes = ['PP-02', 'KG-1.1']
  } else {
    const compWarranty = warranty[component]

    if (status === 'LIKELY_COVERED' && compWarranty.state === 'EXPIRED') {
      status = 'LIKELY_NOT_COVERED'
      corrected = true
      correctionReason = 'WARRANTY_EXPIRED'
      clauseCodes = ['KG-1.1', ...clauseCodes]
    } else if (
      status === 'LIKELY_COVERED' &&
      component === 'engine' &&
      serviceState === 'OVERDUE'
    ) {
      status = 'LIKELY_NOT_COVERED'
      corrected = true
      correctionReason = 'SERVICE_OVERDUE'
      clauseCodes = ['KG-2.1', ...clauseCodes]
    } else if (
      status === 'LIKELY_COVERED' &&
      (compWarranty.state === 'UNKNOWN' ||
        (component === 'engine' && serviceState === 'UNKNOWN'))
    ) {
      status = 'NEEDS_CHECK'
      corrected = true
      correctionReason = 'INCOMPLETE_DATA'
      clauseCodes = ['KG-1.1', 'KG-2.1', 'PP-02']
    } else if (status === 'LIKELY_COVERED' && request.has_modification) {
      status = 'NEEDS_CHECK'
      corrected = true
      correctionReason = 'MODIFICATION'
      clauseCodes = ['KG-3.2', ...clauseCodes]
    }
  }

  if (corrected) {
    explanation = null
    nextSteps = []
  }

  return {
    data: {
      status,
      component,
      explanation,
      next_steps: nextSteps,
      warranty,
      checked_on: todayIso,
      service_state: serviceState,
      safety_warnings: safetyWarnings,
      clauses: uniqueClauses(clauseCodes),
      corrected,
      correction_reason: correctionReason,
    },
    error: null,
  }
}
