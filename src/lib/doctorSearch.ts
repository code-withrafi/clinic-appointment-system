import { supabase } from './supabase'

export type Doctor = {
  id: string
  full_name: string
  specialty: string
  bio: string | null
  photo_url: string | null
}

export async function searchDoctors(
  specialty?: string,
): Promise<Doctor[]> {
  let query = supabase
    .from('doctors')
    .select('id, full_name, specialty, bio, photo_url')
    .eq('is_active', true)
    .order('full_name')
    .limit(10)

  if (specialty?.trim()) {
    query = query.ilike(
      'specialty',
      `%${specialty.trim()}%`,
    )
  }

  const { data, error } = await query

  if (error) {
    console.error('Doctor search failed:', error.message)
    throw new Error('Unable to retrieve doctors right now.')
  }

  return (data ?? []) as Doctor[]
}
