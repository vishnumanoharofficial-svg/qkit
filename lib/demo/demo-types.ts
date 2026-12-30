import type { AreaUnit, PriceUnit } from '@/lib/types';

export type DemoTransactionType = 'sale' | 'rent' | 'lease';

export interface DemoListing {
  id: string;
  demo_id: string;
  is_demo: true;
  source: 'DEMO_DATA';
  is_verified: false;
  status: 'sold_out_demo';
  badge_label: 'SOLD OUT';
  title: string;
  description: string;
  category_slug: string;
  category_label: string;
  transaction_type: DemoTransactionType;
  price: number;
  price_unit: PriceUnit;
  area: number;
  area_unit: AreaUnit;
  town_panchayat: string;
  taluk: string;
  district: 'Kottayam';
  state: 'Kerala';
  address_line: string;
  image_url: string;
  attributes: {
    bedrooms?: number;
    bathrooms?: number;
    floor?: string;
    furnishing?: string;
    parking?: string;
    facing?: string;
    is_demo: true;
    data_label: 'DEMO';
  };
  created_at: string;
}

export const DEMO_SOLD_OUT_MESSAGE =
  'This is SOLD OUT. Explore other available properties on QKIT.';

export const DEMO_STORAGE_BUCKET = 'demo-data';
export const DEMO_STORAGE_PATH = 'qkit-demo-listings.json';
