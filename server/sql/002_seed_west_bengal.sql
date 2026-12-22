-- ============================================================================
-- All Bengal Municipal Workmens Federation (ABMWF)
-- Verified Seed Data: Districts, Municipalities & Municipal Corporations of West Bengal
-- File: 002_seed_west_bengal.sql
-- ============================================================================
-- Contains ONLY official administrative names (23 districts, 7 municipal
-- corporations, and municipalities). No committee contacts, financial values,
-- or ABMPS records are fabricated or included.
-- Safe to re-run (idempotent via ON CONFLICT DO NOTHING).
-- ============================================================================

-- 1. Seed all 23 Districts of West Bengal (alphabetical)
INSERT INTO public.districts (district_name) VALUES
  ('Alipurduar'),
  ('Bankura'),
  ('Birbhum'),
  ('Cooch Behar'),
  ('Dakshin Dinajpur'),
  ('Darjeeling'),
  ('Hooghly'),
  ('Howrah'),
  ('Jalpaiguri'),
  ('Jhargram'),
  ('Kalimpong'),
  ('Kolkata'),
  ('Malda'),
  ('Murshidabad'),
  ('Nadia'),
  ('North 24 Parganas'),
  ('Paschim Bardhaman'),
  ('Paschim Medinipur'),
  ('Purba Bardhaman'),
  ('Purba Medinipur'),
  ('Purulia'),
  ('South 24 Parganas'),
  ('Uttar Dinajpur')
ON CONFLICT (district_name) DO NOTHING;

-- 2. Seed Municipalities and Municipal Corporations by District
WITH seed_data(district_name, municipality_name, municipality_type) AS (
  VALUES
    -- Alipurduar
    ('Alipurduar', 'Alipurduar', 'Municipality'),
    ('Alipurduar', 'Falakata', 'Municipality'),

    -- Bankura
    ('Bankura', 'Bankura', 'Municipality'),
    ('Bankura', 'Bishnupur', 'Municipality'),
    ('Bankura', 'Sonamukhi', 'Municipality'),

    -- Birbhum
    ('Birbhum', 'Bolpur', 'Municipality'),
    ('Birbhum', 'Dubrajpur', 'Municipality'),
    ('Birbhum', 'Nalhati', 'Municipality'),
    ('Birbhum', 'Rampurhat', 'Municipality'),
    ('Birbhum', 'Sainthia', 'Municipality'),
    ('Birbhum', 'Suri', 'Municipality'),

    -- Cooch Behar
    ('Cooch Behar', 'Cooch Behar', 'Municipality'),
    ('Cooch Behar', 'Dinhata', 'Municipality'),
    ('Cooch Behar', 'Haldibari', 'Municipality'),
    ('Cooch Behar', 'Mathabhanga', 'Municipality'),
    ('Cooch Behar', 'Mekhliganj', 'Municipality'),
    ('Cooch Behar', 'Tufanganj', 'Municipality'),

    -- Dakshin Dinajpur
    ('Dakshin Dinajpur', 'Balurghat', 'Municipality'),
    ('Dakshin Dinajpur', 'Buniadpur', 'Municipality'),
    ('Dakshin Dinajpur', 'Gangarampur', 'Municipality'),

    -- Darjeeling
    ('Darjeeling', 'Darjeeling', 'Municipality'),
    ('Darjeeling', 'Kurseong', 'Municipality'),
    ('Darjeeling', 'Mirik', 'Municipality'),
    ('Darjeeling', 'Siliguri', 'Municipal Corporation'),

    -- Hooghly
    ('Hooghly', 'Arambagh', 'Municipality'),
    ('Hooghly', 'Baidyabati', 'Municipality'),
    ('Hooghly', 'Bansberia', 'Municipality'),
    ('Hooghly', 'Bhadreswar', 'Municipality'),
    ('Hooghly', 'Champdany', 'Municipality'),
    ('Hooghly', 'Chandernagore', 'Municipal Corporation'),
    ('Hooghly', 'Hooghly-Chinsurah', 'Municipality'),
    ('Hooghly', 'Konnagar', 'Municipality'),
    ('Hooghly', 'Rishra', 'Municipality'),
    ('Hooghly', 'Serampore', 'Municipality'),
    ('Hooghly', 'Tarakeswar', 'Municipality'),
    ('Hooghly', 'Uttarpara Kotrung', 'Municipality'),

    -- Howrah
    ('Howrah', 'Howrah', 'Municipal Corporation'),
    ('Howrah', 'Uluberia', 'Municipality'),

    -- Jalpaiguri
    ('Jalpaiguri', 'Dhupguri', 'Municipality'),
    ('Jalpaiguri', 'Jalpaiguri', 'Municipality'),
    ('Jalpaiguri', 'Mal', 'Municipality'),

    -- Jhargram
    ('Jhargram', 'Jhargram', 'Municipality'),

    -- Kalimpong
    ('Kalimpong', 'Kalimpong', 'Municipality'),

    -- Kolkata
    ('Kolkata', 'Kolkata', 'Municipal Corporation'),

    -- Malda
    ('Malda', 'English Bazar', 'Municipality'),
    ('Malda', 'Old Malda', 'Municipality'),

    -- Murshidabad
    ('Murshidabad', 'Beldanga', 'Municipality'),
    ('Murshidabad', 'Berhampore', 'Municipality'),
    ('Murshidabad', 'Dhulian', 'Municipality'),
    ('Murshidabad', 'Jangipur', 'Municipality'),
    ('Murshidabad', 'Jiaganj-Azimganj', 'Municipality'),
    ('Murshidabad', 'Kandi', 'Municipality'),
    ('Murshidabad', 'Murshidabad', 'Municipality'),

    -- Nadia
    ('Nadia', 'Birnagar', 'Municipality'),
    ('Nadia', 'Chakdaha', 'Municipality'),
    ('Nadia', 'Cooper''s Camp', 'Municipality'),
    ('Nadia', 'Gayespur', 'Municipality'),
    ('Nadia', 'Haringhata', 'Municipality'),
    ('Nadia', 'Kalyani', 'Municipality'),
    ('Nadia', 'Krishnanagar', 'Municipality'),
    ('Nadia', 'Nabadwip', 'Municipality'),
    ('Nadia', 'Ranaghat', 'Municipality'),
    ('Nadia', 'Santipur', 'Municipality'),
    ('Nadia', 'Taherpur', 'Municipality'),

    -- North 24 Parganas
    ('North 24 Parganas', 'Ashoknagar Kalyangarh', 'Municipality'),
    ('North 24 Parganas', 'Baduria', 'Municipality'),
    ('North 24 Parganas', 'Bangaon', 'Municipality'),
    ('North 24 Parganas', 'Baranagar', 'Municipality'),
    ('North 24 Parganas', 'Barasat', 'Municipality'),
    ('North 24 Parganas', 'Barrackpore', 'Municipality'),
    ('North 24 Parganas', 'Basirhat', 'Municipality'),
    ('North 24 Parganas', 'Bhatpara', 'Municipality'),
    ('North 24 Parganas', 'Bidhannagar', 'Municipal Corporation'),
    ('North 24 Parganas', 'Dum Dum', 'Municipality'),
    ('North 24 Parganas', 'Garulia', 'Municipality'),
    ('North 24 Parganas', 'Gobardanga', 'Municipality'),
    ('North 24 Parganas', 'Habra', 'Municipality'),
    ('North 24 Parganas', 'Halisahar', 'Municipality'),
    ('North 24 Parganas', 'Kamarhati', 'Municipality'),
    ('North 24 Parganas', 'Kanchrapara', 'Municipality'),
    ('North 24 Parganas', 'Khardah', 'Municipality'),
    ('North 24 Parganas', 'Madhyamgram', 'Municipality'),
    ('North 24 Parganas', 'Naihati', 'Municipality'),
    ('North 24 Parganas', 'New Barrackpore', 'Municipality'),
    ('North 24 Parganas', 'North Barrackpore', 'Municipality'),
    ('North 24 Parganas', 'North Dum Dum', 'Municipality'),
    ('North 24 Parganas', 'Panihati', 'Municipality'),
    ('North 24 Parganas', 'South Dum Dum', 'Municipality'),
    ('North 24 Parganas', 'Taki', 'Municipality'),
    ('North 24 Parganas', 'Titagarh', 'Municipality'),

    -- Paschim Bardhaman
    ('Paschim Bardhaman', 'Asansol', 'Municipal Corporation'),
    ('Paschim Bardhaman', 'Durgapur', 'Municipal Corporation'),

    -- Paschim Medinipur
    ('Paschim Medinipur', 'Chandrakona', 'Municipality'),
    ('Paschim Medinipur', 'Ghatal', 'Municipality'),
    ('Paschim Medinipur', 'Kharagpur', 'Municipality'),
    ('Paschim Medinipur', 'Kharar', 'Municipality'),
    ('Paschim Medinipur', 'Kshirpai', 'Municipality'),
    ('Paschim Medinipur', 'Midnapore', 'Municipality'),
    ('Paschim Medinipur', 'Ramjibanpur', 'Municipality'),

    -- Purba Bardhaman
    ('Purba Bardhaman', 'Bardhaman', 'Municipality'),
    ('Purba Bardhaman', 'Dainhat', 'Municipality'),
    ('Purba Bardhaman', 'Gushkara', 'Municipality'),
    ('Purba Bardhaman', 'Kalna', 'Municipality'),
    ('Purba Bardhaman', 'Katwa', 'Municipality'),
    ('Purba Bardhaman', 'Memari', 'Municipality'),

    -- Purba Medinipur
    ('Purba Medinipur', 'Contai', 'Municipality'),
    ('Purba Medinipur', 'Egra', 'Municipality'),
    ('Purba Medinipur', 'Haldia', 'Municipality'),
    ('Purba Medinipur', 'Panskura', 'Municipality'),
    ('Purba Medinipur', 'Tamralipta', 'Municipality'),

    -- Purulia
    ('Purulia', 'Jhalda', 'Municipality'),
    ('Purulia', 'Purulia', 'Municipality'),
    ('Purulia', 'Raghunathpur', 'Municipality'),

    -- South 24 Parganas
    ('South 24 Parganas', 'Baruipur', 'Municipality'),
    ('South 24 Parganas', 'Budge Budge', 'Municipality'),
    ('South 24 Parganas', 'Diamond Harbour', 'Municipality'),
    ('South 24 Parganas', 'Jaynagar Mazilpur', 'Municipality'),
    ('South 24 Parganas', 'Maheshtala', 'Municipality'),
    ('South 24 Parganas', 'Pujali', 'Municipality'),
    ('South 24 Parganas', 'Rajpur Sonarpur', 'Municipality'),

    -- Uttar Dinajpur
    ('Uttar Dinajpur', 'Dalkhola', 'Municipality'),
    ('Uttar Dinajpur', 'Islampur', 'Municipality'),
    ('Uttar Dinajpur', 'Kaliyaganj', 'Municipality'),
    ('Uttar Dinajpur', 'Raiganj', 'Municipality')
)
INSERT INTO public.municipalities (district_id, municipality_name, municipality_type)
SELECT d.id, s.municipality_name, s.municipality_type
FROM seed_data s
JOIN public.districts d ON d.district_name = s.district_name
ON CONFLICT DO NOTHING;
