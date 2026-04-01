import { createAuthenticatedApiClient } from './adminApi'
import type { DailyDose } from '../types/dailyDose'

const BASE = import.meta.env.VITE_API_BASE_URL ?? 'https://api.nursevarsity.com'

const client = createAuthenticatedApiClient(`${BASE}/dailyDose`)

function errMsg(e: unknown): string {
  const x = e as { response?: { data?: { error?: string; message?: string } }; message?: string }
  return x.response?.data?.error ?? x.response?.data?.message ?? x.message ?? 'Request failed'
}

/** `month` is 1–12 */
export async function fetchDailyDosesForMonth(year: number, month: number): Promise<DailyDose[]> {
  const { data } = await client.get<{ success: boolean; doses: DailyDose[] }>('/admin/month', {
    params: { year, month },
  })
  return data.doses ?? []
}

/** Single day by scheduled date (local calendar YYYY-MM-DD). 404 → null. */
export async function fetchDailyDoseByDate(scheduledDate: string): Promise<DailyDose | null> {
  try {
    const { data } = await client.get<{ success: boolean; dose: DailyDose }>(`/admin/day/${scheduledDate}`)
    return data.dose ?? null
  } catch (e) {
    const status = (e as { response?: { status?: number } }).response?.status
    if (status === 404) return null
    throw e
  }
}

export async function upsertDailyDose(
  scheduledDate: string,
  body: { title: string; description: string; imageUrl?: string },
): Promise<DailyDose> {
  const { data } = await client.put<{ success: boolean; dose: DailyDose }>(`/admin/day/${scheduledDate}`, {
    title: body.title,
    description: body.description,
    imageUrl: body.imageUrl,
  })
  return data.dose
}

export async function deleteDailyDose(
  scheduledDate: string,
  opts?: { keepS3Image?: boolean },
): Promise<void> {
  await client.delete(`/admin/day/${scheduledDate}`, {
    params: opts?.keepS3Image ? { keepS3Image: '1' } : undefined,
  })
}

/** Multipart field name must be `image`. Returns public S3 URL. */
export async function uploadDailyDoseImage(file: File): Promise<string> {
  const form = new FormData()
  form.append('image', file)
  const { data } = await client.post<{ success: boolean; imageUrl: string }>('/admin/image', form)
  return data.imageUrl
}

export { errMsg as dailyDoseErrorMessage }
