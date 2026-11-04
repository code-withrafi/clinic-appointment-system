// Generates synthetic doctor seed data as SQL for the CarePoint demo.
// No dependencies — run with: node scripts/generate-doctor-seed.mjs [countPerSpecialty]
// Output: supabase/seed-doctors.generated.sql (paste into Supabase SQL Editor).

import { writeFileSync } from 'node:fs'

const countPerSpecialty = Number(process.argv[2]) || 6

const MALE_FIRST = [
  'Tanvir', 'Arif', 'Mahmudul', 'Fahim', 'Kamal', 'Shafiqul', 'Imran', 'Jahangir',
  'Samiul', 'Rakibul', 'Hasan', 'Rashed', 'Naim', 'Sabbir', 'Tariq', 'Zahid',
  'Mehedi', 'Sajid', 'Rafiq', 'Anwar', 'Shahriar', 'Mizanur', 'Faruk', 'Nazmul',
  'Shakib', 'Riyad', 'Alamgir', 'Monir', 'Belal', 'Sohel',
]

const FEMALE_FIRST = [
  'Nusrat', 'Sharmin', 'Farhana', 'Sadia', 'Taslima', 'Roksana', 'Moushumi',
  'Rubina', 'Nahid', 'Shahnaz', 'Farzana', 'Nasrin', 'Ayesha', 'Fatema',
  'Shabnam', 'Rumana', 'Tania', 'Mim', 'Priya', 'Sultana', 'Jannat', 'Laila',
  'Mahrufa', 'Shirin', 'Dilruba', 'Kohinoor', 'Selina', 'Rehana', 'Bithi', 'Sumaiya',
]

const LAST_NAMES = [
  'Ahmed', 'Jahan', 'Hasan', 'Akter', 'Chowdhury', 'Rahman', 'Islam', 'Karim',
  'Reza', 'Nasrin', 'Hossain', 'Parvin', 'Alam', 'Sultana', 'Begum', 'Kabir',
  'Hoque', 'Uddin', 'Miah', 'Sarkar', 'Bhuiyan', 'Das', 'Roy', 'Molla',
  'Sheikh', 'Talukder', 'Mondal', 'Ghosh', 'Barua', 'Datta',
]

// Bio templates per specialty. {exp} is replaced with a random experience length.
const SPECIALTIES = [
  {
    names: ['General Medicine', 'General Physician'],
    bios: [
      'MBBS with {exp} of experience in primary care, fever, and chronic disease management.',
      'General physician focused on preventive care, diabetes, and hypertension.',
      'Experienced in everyday illness, health checkups, and lifestyle-related conditions.',
      'Provides comprehensive primary care for adults and elderly patients.',
    ],
  },
  {
    names: ['Cardiology', 'Cardiologist'],
    bios: [
      'Cardiologist specializing in hypertension, chest pain evaluation, and heart disease prevention with {exp} of practice.',
      'Interests include ECG interpretation, cholesterol management, and cardiac rehabilitation.',
      'Experienced in heart rhythm problems, post-heart-attack care, and cardiac risk assessment.',
    ],
  },
  {
    names: ['Dermatology', 'Dermatologist'],
    bios: [
      'Treats acne, eczema, allergies, and other skin, hair, and nail conditions.',
      'Focuses on skin infections, rashes, and cosmetic dermatology consultations.',
      'Specialist in chronic skin conditions with {exp} of clinical experience.',
    ],
  },
  {
    names: ['Dentistry', 'Dentist', 'Dental Surgeon'],
    bios: [
      'Dental surgeon experienced in fillings, root canals, and gum disease treatment.',
      'Provides dental checkups, cleaning, and pediatric dental care.',
      'Experienced in tooth extraction, braces consultation, and oral hygiene guidance.',
    ],
  },
  {
    names: ['Ophthalmology', 'Ophthalmologist', 'Eye Specialist'],
    bios: [
      'Eye specialist for vision problems, eye infections, and routine eye exams.',
      'Specializes in refractive errors, dry eye, and diabetic eye screening.',
      'Experienced in cataract evaluation and pediatric eye care with {exp} of practice.',
    ],
  },
  {
    names: ['Orthopedics', 'Orthopedic Surgeon'],
    bios: [
      'Treats bone, joint, and back pain, fractures, and arthritis.',
      'Focuses on knee and shoulder problems, sports injuries, and post-fracture care.',
      'Specialist in spine problems and joint replacement consultation with {exp} of experience.',
    ],
  },
  {
    names: ['Pediatrics', 'Pediatrician', 'Child Specialist'],
    bios: [
      'Child specialist for fever, nutrition, vaccination, and growth monitoring.',
      'Cares for newborns and children with common infections and respiratory issues.',
      'Experienced in childhood asthma, allergies, and developmental checkups.',
    ],
  },
  {
    names: ['Gynecology', 'Gynecologist'],
    bios: [
      "Specialist in pregnancy care, menstrual problems, and women's health.",
      'Experienced in prenatal checkups, PCOS, and family planning consultations.',
      'Provides maternity care and gynecological screenings with {exp} of practice.',
    ],
  },
  {
    names: ['Neurology', 'Neurologist'],
    bios: [
      'Treats migraine, dizziness, seizures, and nerve-related conditions.',
      'Focuses on chronic headaches, numbness, and movement disorders.',
      'Experienced in stroke follow-up care and epilepsy management.',
    ],
  },
  {
    names: ['Psychiatry', 'Psychiatrist'],
    bios: [
      'Supports patients with anxiety, depression, sleep problems, and stress management.',
      'Provides counseling-based care for insomnia, panic attacks, and burnout.',
      'Experienced in adolescent mental health and workplace stress with {exp} of practice.',
    ],
  },
]

const EXPERIENCES = ['5 years', '8 years', '10 years', '12 years', '15 years', '18 years']

function pick(list) {
  return list[Math.floor(Math.random() * list.length)]
}

function escapeSql(value) {
  return value.replace(/'/g, "''")
}

const usedNames = new Set()
const rows = []

for (const specialty of SPECIALTIES) {
  for (let i = 0; i < countPerSpecialty; i++) {
    const isFemale = Math.random() < 0.5
    const first = pick(isFemale ? FEMALE_FIRST : MALE_FIRST)
    let fullName = `Dr. ${first} ${pick(LAST_NAMES)}`

    // Keep names unique so the NOT EXISTS guard stays reliable.
    let attempts = 0
    while (usedNames.has(fullName) && attempts < 10) {
      fullName = `Dr. ${first} ${pick(LAST_NAMES)}`
      attempts++
    }
    if (usedNames.has(fullName)) continue
    usedNames.add(fullName)

    const photoId = Math.floor(Math.random() * 100)
    const photoUrl = `https://randomuser.me/api/portraits/${isFemale ? 'women' : 'men'}/${photoId}.jpg`
    const bio = pick(specialty.bios).replace('{exp}', pick(EXPERIENCES))

    rows.push(
      `  ('${escapeSql(fullName)}', '${escapeSql(pick(specialty.names))}', '${escapeSql(bio)}', '${photoUrl}', true)`,
    )
  }
}

const sql = `-- Generated by scripts/generate-doctor-seed.mjs (${rows.length} doctors).
-- Run in Supabase Dashboard → SQL Editor. Safe to re-run:
-- doctors already present (same full_name + specialty) are skipped.

INSERT INTO doctors (full_name, specialty, bio, photo_url, is_active)
SELECT * FROM (VALUES
${rows.join(',\n')}
) AS seed(full_name, specialty, bio, photo_url, is_active)
WHERE NOT EXISTS (
  SELECT 1 FROM doctors d
  WHERE d.full_name = seed.full_name AND d.specialty = seed.specialty
);
`

writeFileSync('supabase/seed-doctors.generated.sql', sql)
console.log(`Generated ${rows.length} doctors → supabase/seed-doctors.generated.sql`)
