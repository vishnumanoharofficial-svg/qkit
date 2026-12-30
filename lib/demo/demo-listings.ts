import type { DemoListing, DemoTransactionType } from './demo-types';

// All 15 required Kottayam locations mapped to their taluk
const DEMO_LOCATIONS: { town: string; taluk: string }[] = [
  { town: 'Cheruvandoor', taluk: 'Kottayam' },
  { town: 'Kottamuri',    taluk: 'Changanassery' },
  { town: 'Athirampuzha', taluk: 'Kottayam' },
  { town: 'Pattithanam',  taluk: 'Kottayam' },
  { town: 'Kanakkary',    taluk: 'Meenachil' },
  { town: 'Onamthuruth',  taluk: 'Kottayam' },
  { town: 'Kaipuzha',     taluk: 'Kottayam' },
  { town: 'Peroor',       taluk: 'Kottayam' },
  { town: 'Kothanalloor', taluk: 'Vaikom' },
  { town: 'Neendoor',     taluk: 'Kottayam' },
  { town: 'Manjoor',      taluk: 'Vaikom' },
  { town: 'Kidangoor',    taluk: 'Meenachil' },
  { town: 'Perumbaikad',  taluk: 'Kottayam' },
  { town: 'Ayarkunnam',   taluk: 'Kottayam' },
  { town: 'Aymanam',      taluk: 'Kottayam' },
];

// Verified HTTP-200 category photos
const PHOTOS = {
  plot: [
    'https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=800&q=75&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=800&q=75&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1501785888041-af3ef285b470?w=800&q=75&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?w=800&q=75&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=800&q=75&auto=format&fit=crop',
  ],
  house: [
    'https://images.unsplash.com/photo-1568605117036-5fe5e7bab0b7?w=800&q=75&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1570129477492-45c003edd2be?w=800&q=75&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?w=800&q=75&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=800&q=75&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=800&q=75&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1580587771525-78b9dba3b914?w=800&q=75&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=800&q=75&auto=format&fit=crop',
  ],
  apartment: [
    'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=800&q=75&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=800&q=75&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=800&q=75&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=800&q=75&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=800&q=75&auto=format&fit=crop',
  ],
  office: [
    'https://images.unsplash.com/photo-1497366216548-37526070297c?w=800&q=75&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1497366811353-6870744d04b2?w=800&q=75&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1524758631624-e2822e304c36?w=800&q=75&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1497215728101-856f4ea42174?w=800&q=75&auto=format&fit=crop',
  ],
  commercial: [
    'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=800&q=75&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1577495508048-b635879837f1?w=800&q=75&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=800&q=75&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1555636222-cae831e670b3?w=800&q=75&auto=format&fit=crop',
  ],
  warehouse: [
    'https://images.unsplash.com/photo-1553413077-190dd305871c?w=800&q=75&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?w=800&q=75&auto=format&fit=crop',
  ],
};

function pick<T>(arr: T[], idx: number): T {
  return arr[idx % arr.length];
}

function makeBase(
  n: number,
  locIdx: number,
  category_slug: string,
  category_label: string,
  transaction_type: DemoTransactionType,
  title: string,
  description: string,
  price: number,
  price_unit: DemoListing['price_unit'],
  area: number,
  area_unit: DemoListing['area_unit'],
  image_url: string,
  extraAttrs: Partial<DemoListing['attributes']> = {}
): DemoListing {
  const num = String(n).padStart(3, '0');
  const loc = pick(DEMO_LOCATIONS, locIdx);
  // Spread timestamps realistically across the past 60 days
  const daysAgo = (n * 17) % 60;
  const created = new Date(Date.UTC(2026, 11, 28 - daysAgo, 10, n % 60, 0)).toISOString();

  return {
    id: `demo-listing-${num}`,
    demo_id: `DEMO-${num}`,
    is_demo: true,
    source: 'DEMO_DATA',
    is_verified: false,
    status: 'sold_out_demo',
    badge_label: 'SOLD OUT',
    title,
    description,
    category_slug,
    category_label,
    transaction_type,
    price,
    price_unit,
    area,
    area_unit,
    town_panchayat: loc.town,
    taluk: loc.taluk,
    district: 'Kottayam',
    state: 'Kerala',
    address_line: `${loc.town}, ${loc.taluk}, Kottayam, Kerala`,
    image_url,
    attributes: {
      ...extraAttrs,
      is_demo: true,
      data_label: 'DEMO',
    },
    created_at: created,
  };
}

function buildDemoListings(): DemoListing[] {
  const items: DemoListing[] = [];
  let idx = 1;

  // ── 1. Residential Plots (30 total: 18 in 3–15 cents [60%], 12 in 25/30/42/45 cents [40%])
  const smallPlotCents = [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 5, 7.5, 8.5, 10, 12];
  const smallPlotDescriptors = [
    'Level Residential Plot with Road Frontage',
    'Corner Residential House Plot',
    'Gated Community Ready-to-Build Plot',
    'Square Plot Near Main Bus Route',
    'Calm Residential Land with Compound Wall',
    'Elevated House Plot Near Junction',
  ];
  smallPlotCents.forEach((cents, i) => {
    const loc = pick(DEMO_LOCATIONS, i);
    const ratePerCent = 260000 + (i % 7) * 45000;
    const price = Math.round(cents * ratePerCent);
    items.push(
      makeBase(
        idx++,
        i,
        'residential-plots',
        'Residential Plots',
        'sale',
        `${cents} Cent ${pick(smallPlotDescriptors, i)} in ${loc.town}`,
        `Demo showcase listing: ${cents} cents residential land located at ${loc.town}, ${loc.taluk} with tar road access, electricity, and water availability nearby.`,
        price,
        'total',
        cents,
        'cent',
        pick(PHOTOS.plot, i),
        { facing: pick(['East', 'North', 'West', 'North-East'], i) }
      )
    );
  });

  const largePlotCents = [25, 30, 42, 45, 25, 30, 42, 45, 25, 30, 42, 45];
  const largePlotDescriptors = [
    'Prime Development Plot',
    'Spacious Villa Plot with Wide Access',
    'Highway-Side Residential Land',
    'Scenic Estate Plot Ideal for Villa Project',
  ];
  largePlotCents.forEach((cents, i) => {
    const loc = pick(DEMO_LOCATIONS, i + 3);
    const ratePerCent = 240000 + (i % 5) * 40000;
    const price = Math.round(cents * ratePerCent);
    items.push(
      makeBase(
        idx++,
        i + 3,
        'residential-plots',
        'Residential Plots',
        'sale',
        `${cents} Cent ${pick(largePlotDescriptors, i)} in ${loc.town}`,
        `Demo showcase listing: Large ${cents} cent residential plot in ${loc.town}, ideal for a luxury home or subdivision project.`,
        price,
        'total',
        cents,
        'cent',
        pick(PHOTOS.plot, i + 2),
        { facing: pick(['East', 'South-East', 'North', 'West'], i) }
      )
    );
  });

  // ── 2. Residential Houses for Sale (20 listings)
  const houseSaleSpecs = [
    { bhk: 2, bath: 2, sqft: 1150, price: 3600000, style: 'Compact Independent House' },
    { bhk: 3, bath: 3, sqft: 1650, price: 5800000, style: 'Contemporary Two-Storey House' },
    { bhk: 4, bath: 4, sqft: 2350, price: 8900000, style: 'Luxury Modern Villa' },
    { bhk: 3, bath: 2, sqft: 1480, price: 4950000, style: 'Independent Family Home' },
    { bhk: 4, bath: 3, sqft: 2100, price: 7800000, style: 'Gated Villa with Car Porch' },
    { bhk: 5, bath: 5, sqft: 3100, price: 14500000, style: 'Premium Courtyard Villa' },
    { bhk: 2, bath: 2, sqft: 1220, price: 3900000, style: 'Single-Storey Concrete House' },
    { bhk: 3, bath: 3, sqft: 1800, price: 6400000, style: 'Newly Built Designer House' },
    { bhk: 4, bath: 4, sqft: 2550, price: 9600000, style: 'Spacious Independent Villa' },
    { bhk: 3, bath: 3, sqft: 1580, price: 5400000, style: 'Quiet Residential Home' },
    { bhk: 2, bath: 2, sqft: 1100, price: 3350000, style: 'Cozy Ready-to-Move House' },
    { bhk: 4, bath: 4, sqft: 2280, price: 8200000, style: 'Architect-Designed Villa' },
    { bhk: 3, bath: 2, sqft: 1520, price: 5150000, style: 'Corner Plot Family House' },
    { bhk: 3, bath: 3, sqft: 1740, price: 6200000, style: 'Two-Storey Residential House' },
    { bhk: 4, bath: 3, sqft: 2050, price: 7450000, style: 'Garden Villa Near Town' },
    { bhk: 5, bath: 4, sqft: 2950, price: 12800000, style: 'Executive Luxury Residence' },
    { bhk: 3, bath: 3, sqft: 1620, price: 5600000, style: 'East-Facing Modern House' },
    { bhk: 2, bath: 2, sqft: 1280, price: 4200000, style: 'Renovated Heritage House' },
    { bhk: 4, bath: 4, sqft: 2420, price: 9200000, style: 'Premium Gated Villa' },
    { bhk: 3, bath: 3, sqft: 1690, price: 5950000, style: 'Bright Family Home' },
  ];
  houseSaleSpecs.forEach((h, i) => {
    const loc = pick(DEMO_LOCATIONS, i + 1);
    items.push(
      makeBase(
        idx++,
        i + 1,
        'houses',
        'Houses & Villas',
        'sale',
        `${h.bhk} BHK ${h.style} for Sale in ${loc.town}`,
        `Demo showcase listing: ${h.bhk} BHK, ${h.bath} bathroom, ${h.sqft} sqft residence in ${loc.town}, ${loc.taluk} with covered parking and well water.`,
        h.price,
        'total',
        h.sqft,
        'sqft',
        pick(PHOTOS.house, i),
        {
          bedrooms: h.bhk,
          bathrooms: h.bath,
          furnishing: pick(['semi-furnished', 'unfurnished', 'fully-furnished'], i),
          parking: 'covered',
        }
      )
    );
  });

  // ── 3. Houses for Rent (14 listings)
  const houseRentSpecs = [
    { bhk: 2, bath: 2, sqft: 1050, price: 11000, style: 'Independent House' },
    { bhk: 3, bath: 3, sqft: 1600, price: 18500, style: 'Semi-Furnished Family House' },
    { bhk: 2, bath: 1, sqft: 900,  price: 8500,  style: 'Ground Floor House' },
    { bhk: 4, bath: 3, sqft: 2150, price: 26000, style: 'Spacious Executive Villa' },
    { bhk: 3, bath: 2, sqft: 1450, price: 16000, style: 'Two-Storey Home' },
    { bhk: 2, bath: 2, sqft: 1120, price: 12000, style: 'Quiet Family Residence' },
    { bhk: 3, bath: 3, sqft: 1700, price: 21000, style: 'Fully Furnished House' },
    { bhk: 3, bath: 2, sqft: 1380, price: 14500, style: 'Corner Independent House' },
    { bhk: 4, bath: 4, sqft: 2250, price: 28000, style: 'Modern Furnished Villa' },
    { bhk: 2, bath: 2, sqft: 1020, price: 10500, style: 'Independent Home with Yard' },
    { bhk: 3, bath: 3, sqft: 1550, price: 17500, style: 'Newly Painted House' },
    { bhk: 2, bath: 2, sqft: 980,  price: 9500,  style: 'Compact Rental House' },
    { bhk: 3, bath: 2, sqft: 1420, price: 15000, style: 'House Near Main Road' },
    { bhk: 4, bath: 3, sqft: 1980, price: 24000, style: 'Independent Villa' },
  ];
  houseRentSpecs.forEach((h, i) => {
    const loc = pick(DEMO_LOCATIONS, i + 4);
    items.push(
      makeBase(
        idx++,
        i + 4,
        'houses',
        'Houses & Villas',
        'rent',
        `${h.bhk} BHK ${h.style} for Rent in ${loc.town}`,
        `Demo showcase listing: Clean ${h.bhk} BHK rental house in ${loc.town}, ${loc.taluk} with car parking and easy access to schools and bus stops.`,
        h.price,
        'per_month',
        h.sqft,
        'sqft',
        pick(PHOTOS.house, i + 3),
        {
          bedrooms: h.bhk,
          bathrooms: h.bath,
          furnishing: pick(['semi-furnished', 'fully-furnished', 'unfurnished'], i),
          parking: pick(['covered', 'open'], i),
        }
      )
    );
  });

  // ── 4. Apartments & Flats (12 listings: 8 rent + 4 sale)
  const aptSpecs: { tx: DemoTransactionType; bhk: number; bath: number; sqft: number; price: number; label: string }[] = [
    { tx: 'rent', bhk: 1, bath: 1, sqft: 620,  price: 9000,    label: '1 BHK Studio Flat' },
    { tx: 'rent', bhk: 2, bath: 2, sqft: 1050, price: 14500,   label: '2 BHK Semi-Furnished Apartment' },
    { tx: 'rent', bhk: 3, bath: 3, sqft: 1480, price: 22000,   label: '3 BHK Balcony Flat' },
    { tx: 'rent', bhk: 2, bath: 2, sqft: 980,  price: 13000,   label: '2 BHK Gated Apartment' },
    { tx: 'rent', bhk: 3, bath: 2, sqft: 1360, price: 19500,   label: '3 BHK Corner Flat' },
    { tx: 'rent', bhk: 1, bath: 1, sqft: 580,  price: 8500,    label: '1 BHK Furnished Flat' },
    { tx: 'rent', bhk: 2, bath: 2, sqft: 1100, price: 16000,   label: '2 BHK Modern Apartment' },
    { tx: 'rent', bhk: 3, bath: 3, sqft: 1550, price: 24000,   label: '3 BHK Luxury Flat' },
    { tx: 'sale', bhk: 2, bath: 2, sqft: 1080, price: 3650000, label: '2 BHK Ready Apartment' },
    { tx: 'sale', bhk: 3, bath: 3, sqft: 1520, price: 5400000, label: '3 BHK Sky-View Flat' },
    { tx: 'sale', bhk: 2, bath: 2, sqft: 1150, price: 4100000, label: '2 BHK Luxury Apartment' },
    { tx: 'sale', bhk: 3, bath: 3, sqft: 1780, price: 7200000, label: '3 BHK Penthouse Apartment' },
  ];
  aptSpecs.forEach((a, i) => {
    const loc = pick(DEMO_LOCATIONS, i + 6);
    items.push(
      makeBase(
        idx++,
        i + 6,
        'apartments',
        'Apartments & Flats',
        a.tx,
        `${a.label} for ${a.tx === 'sale' ? 'Sale' : 'Rent'} in ${loc.town}`,
        `Demo showcase listing: ${a.sqft} sqft ${a.label.toLowerCase()} in ${loc.town}, ${loc.taluk} with lift, backup power, and dedicated parking.`,
        a.price,
        a.tx === 'sale' ? 'total' : 'per_month',
        a.sqft,
        'sqft',
        pick(PHOTOS.apartment, i),
        {
          bedrooms: a.bhk,
          bathrooms: a.bath,
          floor: `${(i % 6) + 1}`,
          furnishing: pick(['semi-furnished', 'fully-furnished', 'unfurnished'], i),
          parking: 'covered',
        }
      )
    );
  });

  // ── 5. Office Spaces for Rent (8 listings)
  const officeSpecs = [
    { sqft: 400,  price: 12000, label: 'Compact First-Floor Office Space' },
    { sqft: 850,  price: 22000, label: 'Furnished IT & Consultancy Office' },
    { sqft: 1200, price: 32000, label: 'Main Road Commercial Office Suite' },
    { sqft: 600,  price: 15000, label: 'Semi-Furnished Office Room' },
    { sqft: 1600, price: 42000, label: 'Open-Plan Corporate Office Floor' },
    { sqft: 350,  price: 10000, label: 'Private Cabin Office Space' },
    { sqft: 2400, price: 55000, label: 'Full-Floor Office Space with Lift' },
    { sqft: 950,  price: 26000, label: 'Modern Studio Office' },
  ];
  officeSpecs.forEach((o, i) => {
    const loc = pick(DEMO_LOCATIONS, i + 2);
    items.push(
      makeBase(
        idx++,
        i + 2,
        'office-spaces',
        'Office Spaces',
        'rent',
        `${o.label} in ${loc.town}`,
        `Demo showcase listing: ${o.sqft} sqft office space in ${loc.town}, ${loc.taluk} with glass frontage, washroom, and customer parking.`,
        o.price,
        'per_month',
        o.sqft,
        'sqft',
        pick(PHOTOS.office, i),
        {
          floor: `${(i % 3) + 1}`,
          furnishing: pick(['semi-furnished', 'fully-furnished', 'unfurnished'], i),
          parking: 'open',
        }
      )
    );
  });

  // ── 6. Commercial Buildings for Rent (6 listings)
  const commRentSpecs = [
    { sqft: 1800, price: 48000,  label: 'Two-Storey Commercial Building' },
    { sqft: 2800, price: 75000,  label: 'Corner Commercial Complex' },
    { sqft: 1200, price: 30000,  label: 'Ground Floor Commercial Hall' },
    { sqft: 4200, price: 110000, label: 'Highway-Facing Commercial Building' },
    { sqft: 5500, price: 140000, label: 'Three-Floor Commercial Building' },
    { sqft: 2200, price: 62000,  label: 'Main Junction Commercial Building' },
  ];
  commRentSpecs.forEach((c, i) => {
    const loc = pick(DEMO_LOCATIONS, i + 8);
    items.push(
      makeBase(
        idx++,
        i + 8,
        'commercial',
        'Commercial Spaces',
        'rent',
        `${c.label} for Rent in ${loc.town}`,
        `Demo showcase listing: ${c.sqft} sqft commercial building at ${loc.town}, ${loc.taluk}, ideal for clinics, banks, supermarkets, or offices.`,
        c.price,
        'per_month',
        c.sqft,
        'sqft',
        pick(PHOTOS.commercial, i),
        { parking: 'open' }
      )
    );
  });

  // ── 7. Commercial Properties for Lease (STRICTLY 3 listings — requirement: only 1–3)
  const leaseSpecs = [
    { sqft: 3200, price: 85000,  locIdx: 2,  label: 'Commercial Showroom Building for Lease' },
    { sqft: 4500, price: 120000, locIdx: 12, label: 'Multi-Floor Commercial Complex for Lease' },
    { sqft: 2600, price: 68000,  locIdx: 3,  label: 'Highway Commercial Space for Long-Term Lease' },
  ];
  leaseSpecs.forEach((l, i) => {
    const loc = pick(DEMO_LOCATIONS, l.locIdx);
    items.push(
      makeBase(
        idx++,
        l.locIdx,
        'commercial',
        'Commercial Spaces',
        'lease',
        `${l.label} in ${loc.town}`,
        `Demo showcase listing: Long-term lease opportunity (${l.sqft} sqft) in prime ${loc.town} junction area with wide parking.`,
        l.price,
        'per_month',
        l.sqft,
        'sqft',
        pick(PHOTOS.commercial, i + 1),
        { parking: 'covered' }
      )
    );
  });

  // ── 8. Other relevant residential & commercial categories (7 listings)
  items.push(
    makeBase(
      idx++,
      0,
      'shops',
      'Shops & Showrooms',
      'rent',
      'Main Road Retail Shop Room for Rent in Cheruvandoor',
      'Demo showcase listing: 450 sqft ground-floor retail shop room with rolling shutter and good footfall.',
      16000,
      'per_month',
      450,
      'sqft',
      PHOTOS.commercial[2],
      { floor: 'Ground', parking: 'open' }
    ),
    makeBase(
      idx++,
      5,
      'shops',
      'Shops & Showrooms',
      'rent',
      'Corner Bakery & Retail Showroom in Onamthuruth',
      'Demo showcase listing: 720 sqft corner glass showroom space suited for boutique, pharmacy, or café.',
      24000,
      'per_month',
      720,
      'sqft',
      PHOTOS.commercial[3],
      { floor: 'Ground', parking: 'open' }
    ),
    makeBase(
      idx++,
      10,
      'shops',
      'Shops & Showrooms',
      'sale',
      'Commercial Shop Space for Sale in Manjoor',
      'Demo showcase listing: 560 sqft freehold retail shop space in busy Manjoor market road.',
      2900000,
      'total',
      560,
      'sqft',
      PHOTOS.commercial[0],
      { floor: 'Ground', parking: 'open' }
    ),
    makeBase(
      idx++,
      7,
      'commercial-plots',
      'Commercial Plots',
      'sale',
      '18 Cent Main Road Commercial Plot in Peroor',
      'Demo showcase listing: Prime road-front commercial plot suitable for showroom, clinic, or mini complex.',
      9500000,
      'total',
      18,
      'cent',
      PHOTOS.plot[1],
      { facing: 'East' }
    ),
    makeBase(
      idx++,
      13,
      'commercial-plots',
      'Commercial Plots',
      'sale',
      '22 Cent Highway Commercial Land in Ayarkunnam',
      'Demo showcase listing: Wide frontage commercial plot in Ayarkunnam junction area.',
      11800000,
      'total',
      22,
      'cent',
      PHOTOS.plot[3],
      { facing: 'North' }
    ),
    makeBase(
      idx++,
      9,
      'warehouses',
      'Warehouses',
      'rent',
      '3,800 Sq.Ft. Logistics Warehouse / Godown in Neendoor',
      'Demo showcase listing: High-ceiling metal-roof warehouse with truck turning space and 3-phase power.',
      52000,
      'per_month',
      3800,
      'sqft',
      PHOTOS.warehouse[0],
      { parking: 'open' }
    ),
    makeBase(
      idx++,
      14,
      'agricultural',
      'Agricultural Land',
      'sale',
      '1.25 Acre Plantation & Agricultural Land in Aymanam',
      'Demo showcase listing: Fertile green land with coconut, rubber, and natural stream border in Aymanam.',
      8500000,
      'total',
      1.25,
      'acre',
      PHOTOS.plot[4],
      { facing: 'East' }
    )
  );

  return items;
}

export const DEMO_LISTINGS: DemoListing[] = buildDemoListings();
