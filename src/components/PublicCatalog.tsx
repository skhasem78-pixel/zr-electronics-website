import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import type { BusinessSection, CatalogProduct } from '../types/catalog';

interface PublicCatalogProps {
  sections: BusinessSection[];
  products: CatalogProduct[];
  onSelectForInquiry: (sectionId: string, productName?: string) => void;
}

export function PublicCatalog({
  sections,
  products,
  onSelectForInquiry,
}: PublicCatalogProps) {
  const [selectedCategories, setSelectedCategories] = useState<Record<string, string>>({});

  if (sections.length === 0) {
    return null;
  }

  return (
    <section aria-label="Business Divisions and Catalog" className="space-y-8">
      {sections.map((section) => {
        const sectionProducts = products.filter((p) => p.sectionId === section.id);
        const activeCategory = selectedCategories[section.id] || 'All';

        // Collect all published categories from section config + products
        const allCategories = Array.from(
          new Set([
            ...section.categories,
            ...sectionProducts.map((p) => p.category).filter(Boolean),
          ])
        );

        const visibleProducts =
          activeCategory === 'All'
            ? sectionProducts
            : sectionProducts.filter((p) => p.category === activeCategory);

        return (
          <div
            key={section.id}
            className="p-6 sm:p-8 rounded-xl border border-slate-200 bg-white space-y-6"
          >
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-slate-200">
              <div className="max-w-2xl">
                <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900">
                  {section.name}
                </h2>
                {section.description && (
                  <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                    {section.description}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => onSelectForInquiry(section.id)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-blue-800 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors whitespace-nowrap shrink-0 self-start cursor-pointer"
              >
                <span>Send Requirement</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>

            {/* Published Categories Filter Tabs */}
            {allCategories.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setSelectedCategories((prev) => ({ ...prev, [section.id]: 'All' }))
                  }
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeCategory === 'All'
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  All Categories
                </button>
                {allCategories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() =>
                      setSelectedCategories((prev) => ({ ...prev, [section.id]: cat }))
                    }
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      activeCategory === cat
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            )}

            {/* Published Products Grid (Only real uploaded photos; zero placeholder images) */}
            {visibleProducts.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {visibleProducts.map((product) => (
                  <article
                    key={product.id}
                    className="rounded-lg border border-slate-200 bg-slate-50/60 overflow-hidden flex flex-col justify-between"
                  >
                    <div>
                      {product.photoDataUrl && (
                        <div className="w-full h-48 bg-slate-100 border-b border-slate-200 overflow-hidden">
                          <img
                            src={product.photoDataUrl}
                            alt={product.name}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      )}

                      <div className="p-4 space-y-2">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="text-xs text-slate-500">{product.category}</p>
                            <h3 className="font-display text-sm sm:text-base font-semibold text-slate-900 mt-0.5">
                              {product.name}
                            </h3>
                          </div>
                          {product.price && (
                            <span className="font-mono tabular-nums text-sm font-semibold text-blue-800 whitespace-nowrap shrink-0">
                              {product.price}
                            </span>
                          )}
                        </div>

                        {product.details && (
                          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                            {product.details}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="px-4 pb-4 pt-2">
                      <button
                        type="button"
                        onClick={() => onSelectForInquiry(section.id, product.name)}
                        className="text-xs font-semibold text-blue-800 hover:text-blue-900 hover:underline cursor-pointer"
                      >
                        Inquire about {product.name}
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <p className="text-xs sm:text-sm text-slate-500">
                {activeCategory === 'All'
                  ? 'Select a category above or submit your requirement below for pricing and availability.'
                  : `No items listed under "${activeCategory}" yet. Submit your requirement below for custom pricing and availability.`}
              </p>
            )}
          </div>
        );
      })}
    </section>
  );
}
