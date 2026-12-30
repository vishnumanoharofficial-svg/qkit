import type { Metadata } from 'next';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { MOCK_LISTINGS } from '@/lib/mock-data';
import PropertyCard from '@/components/property/PropertyCard';
import DemoListingsSection from '@/components/demo/DemoListingsSection';

export const metadata: Metadata = {
  title: 'Commercial Properties in India | qkit',
  description: 'Offices, shops, showrooms, warehouses and commercial plots for sale, rent and lease across India on qkit.',
};

export default function CommercialPage() {
  const listings = MOCK_LISTINGS.filter(l =>
    ['cat-commercial','cat-office-spaces','cat-shops','cat-warehouses'].includes(l.category_id) && l.status === 'published'
  );
  return (
    <>
      <Header />
      <main className="min-h-screen">
        <div className="bg-gradient-to-br from-slate-100 to-white border-b border-slate-100 py-10">
          <div className="container-qkit">
            <h1 className="font-heading text-3xl font-bold text-slate-900 mb-2">Commercial Properties</h1>
            <p className="text-slate-500">Offices, shops, warehouses and commercial spaces · {listings.length} listings</p>
          </div>
        </div>
        <div className="container-qkit py-10">
          {listings.length === 0 ? (
            <div className="text-center py-20 text-slate-400"><div className="text-5xl mb-4">🏪</div><p>No commercial listings yet.</p></div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {listings.map(l => <PropertyCard key={l.id} listing={l} />)}
            </div>
          )}
        </div>
        <DemoListingsSection
          title="Sold Out Commercial Showcase"
          subtitle="Sample closed offices, buildings, shops, warehouses & commercial plots"
          filterCategories={['commercial', 'office-spaces', 'shops', 'warehouses', 'commercial-plots']}
          initialCount={16}
          maxItems={100}
          bg="bg-slate-50"
        />
      </main>
      <Footer />
    </>
  );
}
