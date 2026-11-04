// Symptom keyword → specialty mapping for Health-Bot.
// Navigation aid only: it suggests which kind of doctor to see,
// it never diagnoses. Emergencies are handled separately before
// this runs, so emergency phrases must NOT be listed here.

const SYMPTOM_SPECIALTIES: Array<{
  specialty: string
  // Root terms that match common DB variants of the specialty name
  // (e.g. "ophthalmolog" matches both "Ophthalmology" and
  // "Ophthalmologist"; "eye" also catches "Eye Specialist").
  match: string[]
  keywords: string[]
}> = [
  {
    specialty: 'Cardiology',
    match: ['cardiolog', 'heart'],
    keywords: [
      'chest pain', 'heart', 'blood pressure', 'palpitation', 'bp problem',
      'হৃদয়', 'হার্ট', 'বুক ব্যথা', 'বুকে ব্যথা', 'বুক ধড়ফড়', 'প্রেসার',
    ],
  },
  {
    specialty: 'Dermatology',
    match: ['dermatolog', 'skin'],
    keywords: [
      'skin', 'rash', 'itching', 'itchy', 'acne', 'eczema', 'pimple',
      'চামড়া', 'ত্বক', 'চুলকানি', 'একজিমা', 'ব্রণ',
    ],
  },
  {
    specialty: 'Dentistry',
    match: ['dent', 'teeth'],
    keywords: [
      'tooth', 'teeth', 'dental', 'gum pain', 'cavity',
      'দাঁত', 'দাত', 'মাড়ি', 'মাড়িতে',
    ],
  },
  {
    specialty: 'Ophthalmology',
    match: ['ophthalmolog', 'eye'],
    keywords: [
      'eye pain', 'eye problem', 'vision', 'blurry', 'blurred',
      'চোখ', 'চোখে', 'দৃষ্টি', 'ঝাপসা',
    ],
  },
  {
    specialty: 'Orthopedics',
    match: ['orthop', 'bone'],
    keywords: [
      'bone', 'joint', 'fracture', 'back pain', 'knee', 'arthritis',
      'হাড়', 'হাড', 'জয়েন্ট', 'বাত', 'কোমর', 'হাটু', 'হাঁটু',
    ],
  },
  {
    specialty: 'Pediatrics',
    match: ['pediatr', 'paediatr', 'child'],
    keywords: [
      'child', 'baby', 'kid', 'infant', 'toddler', 'newborn',
      'বাচ্চা', 'শিশু', 'বেবি', 'নবজাতক',
    ],
  },
  {
    specialty: 'Gynecology',
    match: ['gynecolog', 'gynaecolog', 'women'],
    keywords: [
      'pregnancy', 'pregnant', 'menstrual', 'period problem', 'pcos',
      'গর্ভ', 'গর্ভবতী', 'মাসিক', 'প্রেগন্যান্ট', 'স্ত্রীরোগ',
    ],
  },
  {
    specialty: 'Neurology',
    match: ['neurolog', 'nerve'],
    keywords: [
      'migraine', 'seizure', 'numbness', 'dizziness', 'vertigo', 'fainting',
      'মাইগ্রেন', 'মাথা ঘোরা', 'মাথা ঘোরে', 'খিঁচুনি', 'অবশ',
    ],
  },
  {
    specialty: 'Psychiatry',
    match: ['psychiatr', 'mental'],
    keywords: [
      'depression', 'depressed', 'anxiety', 'panic', 'insomnia', "can't sleep", 'cannot sleep', 'mental',
      'ডিপ্রেশন', 'বিষণ্ন', 'দুশ্চিন্তা', 'ঘুম হয় না', 'ঘুম হচ্ছে না', 'মানসিক',
    ],
  },
  {
    specialty: 'General Medicine',
    match: ['general', 'medicine'],
    keywords: [
      'fever', 'cold', 'cough', 'flu', 'vomiting', 'diarrhea', 'stomach', 'headache', 'body ache', 'weakness',
      'জ্বর', 'সর্দি', 'কাশি', 'বমি', 'ডায়রিয়া', 'পেট ব্যথা', 'পেটে ব্যথা', 'মাথা ব্যথা', 'মাথাব্যথা', 'গা ব্যথা', 'দুর্বল',
    ],
  },
]

export function detectSpecialty(message: string): string | undefined {
  const normalized = ` ${message.trim().toLowerCase().replace(/\s+/g, ' ')} `
  if (!normalized.trim()) return undefined

  for (const { specialty, keywords } of SYMPTOM_SPECIALTIES) {
    if (keywords.some(keyword => normalized.includes(keyword.toLowerCase()))) {
      return specialty
    }
  }

  return undefined
}

// DB-safe search terms for a canonical specialty name, so queries
// match variants like "Ophthalmologist" or "Eye Specialist" too.
export function specialtyMatchTerms(specialty: string): string[] {
  const entry = SYMPTOM_SPECIALTIES.find(
    item => item.specialty.toLowerCase() === specialty.trim().toLowerCase(),
  )
  return entry ? entry.match : [specialty]
}
