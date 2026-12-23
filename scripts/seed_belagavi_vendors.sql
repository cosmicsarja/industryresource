-- =============================================================================
-- IndustryResource: Seed 29 Verified Belagavi Industrial Vendors
-- =============================================================================
-- Target project: cmrhvsiqlzntxwftfryj (run in Supabase SQL Editor)
--
-- SAFETY NOTES:
--   - Does NOT modify schema, RLS policies, auth, or existing vendors.
--   - Uses ONLY verified public details (no invented phone numbers, emails,
--     ratings, reviews, or stock photos).
--   - Sets is_verified = false, is_featured = false, subscription_plan = 'free',
--     rating_avg = 0, rating_count = 0.
--   - Matches the CURRENT live DB schema (no vendors.city column required;
--     uses belagavi_zone enum values; Honaga KIADB placed under 'Other' until
--     20260727120000_multicity_vendors.sql is applied).
--   - Idempotent: uses ON CONFLICT (slug) DO NOTHING.
--   - Excludes listings with missing phone numbers or IndiaMART 804x proxy lines
--     (listed as commented notes at the bottom for manual verification).
-- =============================================================================

DO $$
DECLARE
  v_owner_id UUID;
BEGIN
  -- Reuse the owner profile already linked to the seeded Belagavi vendors.
  -- Replace this query with a specific UUID if you prefer a dedicated admin owner.
  SELECT id INTO v_owner_id
  FROM public.profiles
  ORDER BY created_at ASC
  LIMIT 1;

  IF v_owner_id IS NULL THEN
    RAISE EXCEPTION 'No profile row found in public.profiles. Create an admin account first.';
  END IF;

  INSERT INTO public.vendors (
    user_id,
    business_name,
    slug,
    description,
    category_id,
    zone,
    full_address,
    phone,
    whatsapp,
    email,
    website,
    machine_list,
    subscription_plan,
    is_verified,
    is_featured,
    is_active,
    rating_avg,
    rating_count
  )
  SELECT
    v_owner_id,
    d.business_name,
    d.slug,
    d.description,
    c.id,
    d.zone::belagavi_zone,
    d.full_address,
    d.phone,
    d.whatsapp,
    d.email,
    d.website,
    d.machine_list::jsonb,
    'free'::subscription_plan_t,
    false,
    false,
    true,
    0,
    0
  FROM (VALUES
    -- ── UDYAMBAG (incl. Angol & BEMCIEL) ────────────────────────────────────
    (
      'Belgaum CNC Applications Pvt. Ltd.',
      'belgaum-cnc-applications-pvt-ltd',
      'Subcontract CNC, VMC, HMC machining and CNC turning job works for industrial components (pumps, valves, engines, earth-moving equipment).',
      'cnc-machining',
      'Udyambag',
      'R.S. No. 703/1/4, Udyambag, Belagavi, Karnataka 590008',
      '08312440402',
      NULL,
      'bcnca@bsnl.in',
      'https://belgaumcnc.com',
      '[{"name":"CNC Turning"},{"name":"VMC Machine"},{"name":"HMC Machine"}]'
    ),
    (
      'Prithvi Metals Private Limited',
      'prithvi-metals-private-limited',
      'Precision CNC machining, turning, milling, and surface treatment services.',
      'cnc-machining',
      'Udyambag',
      'Plot No. 685, Udyambag, Belagavi, Karnataka 590008',
      '08314210550',
      NULL,
      NULL,
      'https://prithvimetals.com',
      '[{"name":"CNC Machining"},{"name":"Turning"},{"name":"Milling"}]'
    ),
    (
      'Galaxy Machinery Pvt. Ltd.',
      'galaxy-machinery-pvt-ltd',
      'Heavy-duty CNC turning, turn-milling, and precision machining solutions.',
      'cnc-machining',
      'Udyambag',
      'Plot No. 29A, Survey No. 336/1, Udyambag, Belagavi, Karnataka 590008',
      '08312405771',
      NULL,
      NULL,
      'https://galaxymachinery.com',
      '[{"name":"CNC Turning"},{"name":"Turn-Milling"}]'
    ),
    (
      'PTP CNC Toolings Pvt. Ltd.',
      'ptp-cnc-toolings-pvt-ltd',
      'Manufacturer of CNC tool holders, pull studs, collet chucks, and precision tooling systems.',
      'tool-room',
      'Udyambag',
      'D-74 & 75, Dutch Industrial Estate, Udyambag, Belagavi, Karnataka 590008',
      '9538456478',
      '9538456478',
      'ptpcnc@gmail.com',
      'https://ptpcnctoolings.com',
      '[{"name":"CNC Tool Holders"},{"name":"Collet Chucks & Pull Studs"}]'
    ),
    (
      'Sangam Udyog',
      'sangam-udyog',
      'Custom sheet metal fabrication, laser cutting, plasma cutting, shear cutting, bending, and heavy engineering.',
      'sheet-metal',
      'Udyambag',
      'Plot No. 133/A, S.No. 345/1B, Udyambag, Belagavi, Karnataka 590008',
      '9448130763',
      '9448130763',
      'sangambelgaum@gmail.com',
      'https://sangamudyog.com',
      '[{"name":"Laser Cutting"},{"name":"Plasma Cutting"},{"name":"Shearing & Bending"}]'
    ),
    (
      'B.Y. Industries',
      'by-industries',
      'Heavy fabrication, CNC profile cutting jobs, and press tool components.',
      'welding-fabrication',
      'Udyambag',
      'M-14, Industrial Estate, Udyambag, Belagavi, Karnataka 590008',
      '9480529829',
      '9480529829',
      NULL,
      'https://byindustries.com',
      '[{"name":"CNC Profile Cutting"},{"name":"Heavy Fabrication"}]'
    ),
    (
      'Netalkar Engineers',
      'netalkar-engineers',
      'Heavy precision machining, CNC turning centres, CNC grinders, and crankshaft manufacturing.',
      'cnc-machining',
      'Udyambag',
      'B-22, Angol Industrial Estate, Udyambag, Belagavi, Karnataka 590008',
      '08312440493',
      NULL,
      'sanil@netalkar.in',
      'https://netalkar.in',
      '[{"name":"CNC Turning Centre"},{"name":"CNC Grinder"}]'
    ),
    (
      'Naik Engineering Works',
      'naik-engineering-works',
      'Engineering works, machining, and industrial components.',
      'lathe-works',
      'Udyambag',
      'C-26, Angol Industrial Estate, KSSIDC Industrial Area, Udyambag, Belagavi, Karnataka 590008',
      '9844030826',
      '9844030826',
      'naikengg59@rediffmail.com',
      'https://naikenggworks.in',
      '[]'
    ),
    (
      'Perfect Machine Fabric',
      'perfect-machine-fabric',
      'Manufacturers of industrial hydraulic machinery, power packs, cylinders, and machine fabrication components.',
      'hydraulic-repair',
      'Udyambag',
      'D-62, Angol Industrial Area, Udyambag, Belagavi, Karnataka 590008',
      '9845647436',
      '9845647436',
      NULL,
      'https://perfectmachinefabric.com',
      '[{"name":"Hydraulic Power Packs"},{"name":"Hydraulic Cylinders"}]'
    ),
    (
      'Laxmi Engineering Works',
      'laxmi-engineering-works',
      'Engineering and fabrication works in Udyambag industrial area.',
      'welding-fabrication',
      'Udyambag',
      'Sy. No. 685, Opp. Ashok Iron Work (Plant-I), Udyambag, Belagavi, Karnataka 590008',
      '9886028799',
      '9886028799',
      NULL,
      NULL,
      '[]'
    ),
    (
      'S.J. Engineering Works',
      'sj-engineering-works',
      'Engineering and lathe works near Khanapur Road, Udyambag.',
      'lathe-works',
      'Udyambag',
      'Plot No. 7/1A, Gajanan Nagar, Industrial Area, Udyambag, near Khanapur Road, Belagavi, Karnataka 590008',
      '8792928237',
      '8792928237',
      NULL,
      NULL,
      '[]'
    ),
    (
      'Vishwa Engineers',
      'vishwa-engineers',
      'Engineering workshop in Tiny Industrial Area, Udyambag.',
      'cnc-machining',
      'Udyambag',
      'Sy. No. 658, Plot No. 85, 1B/1B, Sant Rohidas Nagar, Tiny Industrial Area, Udyambag, Belagavi, Karnataka 590008',
      '7899743386',
      '7899743386',
      NULL,
      NULL,
      '[]'
    ),
    (
      'Hydro Dynamics',
      'hydro-dynamics',
      'Hydraulic component manufacturing, system maintenance, and cylinder, pump & jack repair services.',
      'hydraulic-repair',
      'Udyambag',
      '#63/A, Tiny Industrial Estate, Udyambag, Belagavi, Karnataka 590008',
      '9901518488',
      '9901518488',
      NULL,
      'https://hydraulicpresscylinder.co.in',
      '[{"name":"Hydraulic Cylinder Repair"},{"name":"Pump & Jack Repair"}]'
    ),
    (
      'Hydromaint',
      'hydromaint',
      'Industrial hydraulic cylinder reconditioning, tube re-honing, rod re-chroming, seal replacements, pressure testing, and breakdown maintenance.',
      'hydraulic-repair',
      'Udyambag',
      '765, Brahmanagar, Khanapur Road, Udyambag, Belagavi, Karnataka 590008',
      '9902686252',
      '9902686252',
      NULL,
      'https://hydromaint.com',
      '[{"name":"Tube Re-Honing"},{"name":"Rod Re-Chroming"},{"name":"Pressure Testing"}]'
    ),
    (
      'Bhavika Hydraulics',
      'bhavika-hydraulics',
      'Hydraulic equipment manufacturing, servicing, and repair works.',
      'hydraulic-repair',
      'Udyambag',
      'Sr. No. 330, Backside of Raghavendra Hotel, Rajaram Nagar, Udyambag, Belagavi, Karnataka 590008',
      '9008414120',
      '9008414120',
      NULL,
      'https://bhavikahydraulics.in',
      '[]'
    ),
    (
      'Vedantams Hydraulics',
      'vedantams-hydraulics',
      'Hydraulic systems, power packs, and hydraulic cylinder solutions.',
      'hydraulic-repair',
      'Udyambag',
      'L-3, 1st Floor, Industrial Estate, Udyambag, Belagavi, Karnataka 590008',
      '9341107673',
      '9341107673',
      NULL,
      'https://vedantams.com',
      '[]'
    ),
    (
      'Bemco Hydraulics Limited',
      'bemco-hydraulics-limited',
      'Manufacturer of hydraulic presses and industrial hydraulic systems.',
      'hydraulic-repair',
      'Udyambag',
      'Udyambag Industrial Estate, Belagavi, Karnataka 590008',
      '08312441980',
      NULL,
      'cs@bemcohydraulics.net',
      'https://www.bemcohydraulics.com',
      '[{"name":"Hydraulic Presses"}]'
    ),
    (
      'The Allied Founders Pvt. Ltd. (Unit 1)',
      'the-allied-founders-unit-1',
      'Grey and ductile iron industrial castings foundry.',
      'foundry-casting',
      'Udyambag',
      'N-3, Industrial Estate, Udyambag, Belagavi, Karnataka 590008',
      '08312441057',
      NULL,
      'enquiry@alliedfoundersindia.com',
      'https://alliedfoundersindia.com',
      '[]'
    ),
    (
      'Belgaum Ferrocast (India) Pvt. Ltd.',
      'belgaum-ferrocast-india-pvt-ltd',
      'Foundry castings and in-house machine shop.',
      'foundry-casting',
      'Udyambag',
      'Plot No. 7A & 8A, RS No. 680/2, BEMCIEL, Udyambag, Belagavi, Karnataka 590008',
      '08312440665',
      NULL,
      NULL,
      'https://bfplindia.com',
      '[]'
    ),
    (
      'Accurate Engineers',
      'accurate-engineers-udyambag',
      'Castings and foundry engineering works.',
      'foundry-casting',
      'Udyambag',
      'Industrial Estate, Udyambag, Belagavi, Karnataka 590008',
      '7760665990',
      '7760665990',
      NULL,
      'https://accurateengineersbgm.in',
      '[]'
    ),
    (
      'Government Tool Room & Training Centre (GTTC)',
      'gttc-belagavi',
      'Precision engineering, tool & die making, CNC machining, design, and technical training facility.',
      'tool-room',
      'Udyambag',
      'Industrial Estate, Khanapur Main Road, Udyambag, Belagavi, Karnataka 590008',
      '08312442407',
      NULL,
      'gttc.belgaum@karnataka.gov.in',
      NULL,
      '[{"name":"Tool & Die Making"},{"name":"CNC Machining"}]'
    ),
    (
      'Shri Sai Powder Coating',
      'shri-sai-powder-coating',
      'Industrial electrostatic powder coating services.',
      'powder-coating',
      'Udyambag',
      'Industrial Estate, N-5, Near Aditya Weight Bridge, Udyambag, Belagavi, Karnataka 590008',
      '9986646433',
      '9986646433',
      NULL,
      NULL,
      '[]'
    ),
    (
      'Innovative Powder Coating',
      'innovative-powder-coating',
      'Industrial powder coating services in Udyambag.',
      'powder-coating',
      'Udyambag',
      '7/2, Gajanan Maharaj Nagar, Udyambag Industrial Area, Belagavi, Karnataka 590006',
      '7411850767',
      '7411850767',
      NULL,
      NULL,
      '[]'
    ),

    -- ── MACHHE KIADB ────────────────────────────────────────────────────────
    (
      'AKP Ferrocast Pvt. Ltd.',
      'akp-ferrocast-pvt-ltd',
      'Heavy grey and ductile iron castings with dedicated in-house CNC/VMC precision machining.',
      'foundry-casting',
      'Machhe KIADB',
      '#663, Waghawade Road, Machhe Industrial Area, Belagavi, Karnataka 590014',
      '08312440164',
      NULL,
      'enquiries@akpferrocast.com',
      'https://akpferrocast.com',
      '[{"name":"CNC/VMC Machining"},{"name":"Heavy Iron Castings"}]'
    ),
    (
      'The Allied Founders Pvt. Ltd. (Unit 4)',
      'the-allied-founders-unit-4',
      'Precision machining division with CNC machine shops for grey and ductile iron industrial castings.',
      'cnc-machining',
      'Machhe KIADB',
      'Plot No. 90, 91, 63, R.S. No. 625 & 626, Machhe Industrial Estate (Behind Ashok Iron Plant 2), Belagavi, Karnataka 590014',
      '08312411056',
      NULL,
      'enquiry@alliedfoundersindia.com',
      'https://alliedfoundersindia.com',
      '[{"name":"CNC Machining"}]'
    ),
    (
      'Hyloc Hydrotechnic Pvt. Ltd.',
      'hyloc-hydrotechnic-pvt-ltd',
      'Hydraulic valves, fittings, and industrial hydraulic systems.',
      'hydraulic-repair',
      'Machhe KIADB',
      'Plot No. 88 & 89, Machhe Industrial Estate, Machhe, Belagavi, Karnataka 590014',
      '9686059806',
      '9686059806',
      'info@hyloc.co.in',
      'https://www.hyloc.co.in',
      '[]'
    ),
    (
      'Precision Engineers',
      'precision-engineers-machhe',
      'Heavy fabrication, machine shops, and custom special-purpose machinery and processing equipment.',
      'welding-fabrication',
      'Machhe KIADB',
      'Plot No. 14, BMCIEL Industrial Area, Machhe, Belagavi, Karnataka 590014',
      '8971729304',
      '8971729304',
      'precision.engineers391@gmail.com',
      'https://precisionengineersixg.com',
      '[{"name":"Heavy Fabrication"},{"name":"SPM Manufacturing"}]'
    ),

    -- ── AUTO NAGAR ──────────────────────────────────────────────────────────
    (
      'Belgaum Fabrication',
      'belgaum-fabrication',
      'Welding and metal fabrication workshop in Auto Nagar.',
      'welding-fabrication',
      'Auto Nagar',
      'Plot No. 441, Ramteerth Nagar, Lakshmipuri Layout, Auto Nagar, Belagavi, Karnataka 590015',
      '9535715717',
      '9535715717',
      NULL,
      NULL,
      '[]'
    ),

    -- ── HONAGA KIADB (placed in 'Other' until zone column migrates to TEXT) ──
    (
      'Big Castings Pvt. Ltd.',
      'big-castings-pvt-ltd',
      'Foundry and metal castings manufacturer located in KIADB Honaga Industrial Area.',
      'foundry-casting',
      'Other',
      'Plot No. 75, KIADB Honaga Industrial Area, Honaga, Belagavi, Karnataka 591113',
      '9972937800',
      '9972937800',
      NULL,
      'https://bigcastings.com',
      '[]'
    )
  ) AS d(
    business_name,
    slug,
    description,
    category_slug,
    zone,
    full_address,
    phone,
    whatsapp,
    email,
    website,
    machine_list
  )
  LEFT JOIN public.categories c ON c.slug = d.category_slug
  ON CONFLICT (slug) DO NOTHING;

  RAISE NOTICE 'Done seeding verified Belagavi vendors (duplicates skipped safely).';
END $$;

-- =============================================================================
-- NOT INSERTED (verify direct phone numbers on Google Maps first):
--   - Swanand Engineering Works (Udyambag) — no public phone returned
--   - Ashok Iron Works Pvt. Ltd. (Udyambag) — email only: corporate@ashokiron.com
--   - Kudale Iron Works (Udyambag) — no public phone returned
--   - Geartech Engineers (Udyambag) — +91-8048201759 (IndiaMART proxy)
--   - Panchratna Engineering Works (Udyambag) — no public phone returned
--   - Ramnath Powder Coating (Udyambag) — no public phone returned
--   - Bellad Electrical Engineering Works (Udyambag) — no public phone returned
--   - Suryavanshi-Bellad Electrical Engineering Works (Udyambag) — no public phone returned
--   - Jai Matoshree Electrical Works (Udyambag) — no public phone returned
--   - Onkar Bearing Pvt. Ltd. (Udyambag) — no public phone returned
--   - Bearing and Chain Centre (Udyambag) — no public phone returned
--   - Aaradhya Sales Corporation (Udyambag) — no public phone returned
--   - Polyhydron Pvt. Ltd. (Machhe) — email only: sales@polyhydron.com
--   - Shri Mahalakshmi Laser Tech (Machhe) — +91-8043889872 (IndiaMART proxy)
--   - Super Fabricators (Auto Nagar) — no public phone returned
--   - Sandeep S. Killekar Fabricators (Auto Nagar) — no public phone returned
--   - Siddeshwar Foundry (Auto Nagar) — no public phone returned
--   - Sound Cast Founders and Engineers (Honaga) — email only: soundcastfne@gmail.com
--   - The Styr Foundry & Manufacturing Co. (Honaga) — no public phone returned
--   - Aakash Metforms Pvt. Ltd. (Honaga) — no public phone returned
--   - Shri Renuka Power Tools (Shahapur) — no public phone returned
--   - Gajanan Enterprises (Shahapur) — no public phone returned
--   - Shree Enterprises (Shahapur) — no public phone returned
--   - B. K. Bearings (Fort Road) — no public phone returned
--   - Shree Ganesh Engineering Works (Belagavi) — +91-8047519293 (IndiaMART proxy)
--   - Shivlingeshwar Hydraulic Spares & Services (Khade Bazaar) — no public phone returned
-- =============================================================================

-- Quick verification query:
-- SELECT zone, COUNT(*) FROM public.vendors GROUP BY zone ORDER BY COUNT(*) DESC;
