import { supabase } from './supabase'

export type Doctor = {
  id: string
  full_name: string
  specialty: string
  bio: string | null
  photo_url: string | null
}

export async function searchDoctors(
  specialty?: string | string[],
): Promise<Doctor[]> {
  let query = supabase
    .from('doctors')
    .select('id, full_name, specialty, bio, photo_url')
    .eq('is_active', true)
    .order('full_name')
    .limit(10)

  const terms = (Array.isArray(specialty) ? specialty : [specialty])
    .map(term => term?.trim())
    .filter((term): term is string => Boolean(term))

  if (terms.length === 1) {
    query = query.ilike('specialty', `%${terms[0]}%`)
  } else if (terms.length > 1) {
    // Match any variant, e.g. "Ophthalmology" vs "Ophthalmologist".
    query = query.or(
      terms.map(term => `specialty.ilike.%${term}%`).join(','),
    )
  }

  const { data, error } = await query

  if (error) {
    console.error('Doctor search failed:', error.message)
    throw new Error('Unable to retrieve doctors right now.')
  }

  return (data ?? []) as Doctor[]
}
