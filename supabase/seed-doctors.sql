-- Synthetic doctor seed data for the CarePoint clinic demo.
-- Covers every specialty the Health-Bot can suggest.
-- Run in Supabase Dashboard → SQL Editor. Safe to re-run:
-- doctors already present (same full_name + specialty) are skipped.

INSERT INTO doctors (full_name, specialty, bio, photo_url, is_active)
SELECT * FROM (VALUES
  -- General Medicine
  ('Dr. Tanvir Ahmed', 'General Medicine', 'MBBS with 12 years of experience in primary care, fever, infections, and chronic disease management.', 'https://randomuser.me/api/portraits/men/32.jpg', true),
  ('Dr. Nusrat Jahan', 'General Medicine', 'General physician focused on preventive care, diabetes, and hypertension management.', 'https://randomuser.me/api/portraits/women/44.jpg', true),
  ('Dr. Mahmudul Hasan', 'General Medicine', 'Experienced in everyday illness, health checkups, and lifestyle-related conditions.', 'https://randomuser.me/api/portraits/men/54.jpg', true),
  ('Dr. Sharmin Akter', 'General Medicine', 'Provides comprehensive primary care for adults and elderly patients.', 'https://randomuser.me/api/portraits/women/65.jpg', true),

  -- Cardiology
  ('Dr. Arif Chowdhury', 'Cardiology', 'Cardiologist specializing in hypertension, chest pain evaluation, and heart disease prevention.', 'https://randomuser.me/api/portraits/men/22.jpg', true),
  ('Dr. Farhana Rahman', 'Cardiologist', 'Interests include ECG interpretation, cholesterol management, and cardiac rehabilitation.', 'https://randomuser.me/api/portraits/women/33.jpg', true),

  -- Dermatology
  ('Dr. Sadia Islam', 'Dermatology', 'Treats acne, eczema, allergies, and other skin, hair, and nail conditions.', 'https://randomuser.me/api/portraits/women/26.jpg', true),
  ('Dr. Rakibul Karim', 'Dermatologist', 'Focuses on skin infections, rashes, and cosmetic dermatology consultations.', 'https://randomuser.me/api/portraits/men/41.jpg', true),

  -- Dentistry
  ('Dr. Fahim Reza', 'Dentistry', 'Dental surgeon experienced in fillings, root canals, and gum disease treatment.', 'https://randomuser.me/api/portraits/men/61.jpg', true),
  ('Dr. Taslima Nasrin', 'Dentist', 'Provides dental checkups, cleaning, and pediatric dental care.', 'https://randomuser.me/api/portraits/women/52.jpg', true),

  -- Ophthalmology
  ('Dr. Kamal Hossain', 'Ophthalmology', 'Eye specialist for vision problems, eye infections, and routine eye exams.', 'https://randomuser.me/api/portraits/men/45.jpg', true),
  ('Dr. Roksana Parvin', 'Ophthalmologist', 'Specializes in refractive errors, dry eye, and diabetic eye screening.', 'https://randomuser.me/api/portraits/women/28.jpg', true),

  -- Orthopedics
  ('Dr. Shafiqul Alam', 'Orthopedics', 'Treats bone, joint, and back pain, fractures, and arthritis.', 'https://randomuser.me/api/portraits/men/71.jpg', true),
  ('Dr. Moushumi Sultana', 'Orthopedic Surgeon', 'Focuses on knee and shoulder problems, sports injuries, and post-fracture care.', 'https://randomuser.me/api/portraits/women/57.jpg', true),

  -- Pediatrics
  ('Dr. Rubina Chowdhury', 'Pediatrics', 'Child specialist for fever, nutrition, vaccination, and growth monitoring.', 'https://randomuser.me/api/portraits/women/17.jpg', true),
  ('Dr. Imran Hossain', 'Pediatrician', 'Cares for newborns and children with common infections and respiratory issues.', 'https://randomuser.me/api/portraits/men/36.jpg', true),

  -- Gynecology
  ('Dr. Nahid Sultana', 'Gynecology', 'Specialist in pregnancy care, menstrual problems, and women''s health.', 'https://randomuser.me/api/portraits/women/47.jpg', true),
  ('Dr. Shahnaz Begum', 'Gynecologist', 'Experienced in prenatal checkups, PCOS, and family planning consultations.', 'https://randomuser.me/api/portraits/women/63.jpg', true),

  -- Neurology
  ('Dr. Jahangir Kabir', 'Neurology', 'Treats migraine, dizziness, seizures, and nerve-related conditions.', 'https://randomuser.me/api/portraits/men/29.jpg', true),
  ('Dr. Farzana Hoque', 'Neurologist', 'Focuses on chronic headaches, numbness, and movement disorders.', 'https://randomuser.me/api/portraits/women/38.jpg', true),

  -- Psychiatry
  ('Dr. Samiul Islam', 'Psychiatry', 'Supports patients with anxiety, depression, sleep problems, and stress management.', 'https://randomuser.me/api/portraits/men/18.jpg', true),
  ('Dr. Nasrin Akhter', 'Psychiatrist', 'Provides counseling-based care for insomnia, panic attacks, and burnout.', 'https://randomuser.me/api/portraits/women/21.jpg', true)
) AS seed(full_name, specialty, bio, photo_url, is_active)
WHERE NOT EXISTS (
  SELECT 1 FROM doctors d
  WHERE d.full_name = seed.full_name AND d.specialty = seed.specialty
);
