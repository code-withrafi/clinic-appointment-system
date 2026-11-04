// Symptom keyword → specialty mapping for Health-Bot.
// Navigation aid only: it suggests which kind of doctor to see,
// it never diagnoses. Emergencies are handled separately before
// this runs, so emergency phrases must NOT be listed here.

const SYMPTOM_SPECIALTIES: Array<{
  specialty: string
  keywords: string[]
}> = [
  {
    specialty: 'Cardiology',
    keywords: [
      'chest pain', 'heart', 'blood pressure', 'palpitation', 'bp problem',
      'হৃদয়', 'হার্ট', 'বুক ব্যথা', 'বুকে ব্যথা', 'বুক ধড়ফড়', 'প্রেসার',
    ],
  },
  {
    specialty: 'Dermatology',
    keywords: [
      'skin', 'rash', 'itching', 'itchy', 'acne', 'eczema', 'pimple',
      'চামড়া', 'ত্বক', 'চুলকানি', 'একজিমা', 'ব্রণ',
    ],
  },
  {
    specialty: 'Dentistry',
    keywords: [
      'tooth', 'teeth', 'dental', 'gum pain', 'cavity',
      'দাঁত', 'দাত', 'মাড়ি', 'মাড়িতে',
    ],
  },
  {
    specialty: 'Ophthalmology',
    keywords: [
      'eye pain', 'eye problem', 'vision', 'blurry', 'blurred',
      'চোখ', 'চোখে', 'দৃষ্টি', 'ঝাপসা',
    ],
  },
  {
    specialty: 'Orthopedics',
    keywords: [
      'bone', 'joint', 'fracture', 'back pain', 'knee', 'arthritis',
      'হাড়', 'হাড', 'জয়েন্ট', 'বাত', 'কোমর', 'হাটু', 'হাঁটু',
    ],
  },
  {
    specialty: 'Pediatrics',
    keywords: [
      'child', 'baby', 'kid', 'infant', 'toddler', 'newborn',
      'বাচ্চা', 'শিশু', 'বেবি', 'নবজাতক',
    ],
  },
  {
    specialty: 'Gynecology',
    keywords: [
      'pregnancy', 'pregnant', 'menstrual', 'period problem', 'pcos',
      'গর্ভ', 'গর্ভবতী', 'মাসিক', 'প্রেগন্যান্ট', 'স্ত্রীরোগ',
    ],
  },
  {
    specialty: 'Neurology',
    keywords: [
      'migraine', 'seizure', 'numbness', 'dizziness', 'vertigo', 'fainting',
      'মাইগ্রেন', 'মাথা ঘোরা', 'মাথা ঘোরে', 'খিঁচুনি', 'অবশ',
    ],
  },
  {
    specialty: 'Psychiatry',
    keywords: [
      'depression', 'depressed', 'anxiety', 'panic', 'insomnia', "can't sleep", 'cannot sleep', 'mental',
      'ডিপ্রেশন', 'বিষণ্ন', 'দুশ্চিন্তা', 'ঘুম হয় না', 'ঘুম হচ্ছে না', 'মানসিক',
    ],
  },
  {
    specialty: 'General Medicine',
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
