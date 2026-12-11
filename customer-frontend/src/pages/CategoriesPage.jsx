import { useQuery } from '@tanstack/react-query';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { fetchCategories } from '../services/catalogService';

export function CategoriesPage() {
  const { data: categories = [], isLoading, isError } = useQuery({
    queryKey: ['public-categories'],
    queryFn: fetchCategories,
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
      <div className="pb-8 border-b border-outline-variant mb-8">
        <p className="font-label text-label-md text-primary uppercase tracking-wider">
          Curated Spaces
        </p>
        <h1 className="font-headline text-headline-lg text-on-surface mt-1">
          Furniture Categories
        </h1>
        <p className="font-body text-body-md text-on-surface-variant mt-1">
          Explore handcrafted solid timber collections across every room.
        </p>
      </div>

      {isLoading ? (
        <p className="font-body text-body-md text-on-surface-variant">Loading categories...</p>
      ) : isError ? (
        <p className="font-body text-body-md text-error">Unable to load categories.</p>
      ) : categories.length === 0 ? (
        <p className="font-body text-body-md text-on-surface-variant">No categories available.</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              to={`/products?category=${cat.slug}`}
              className="group bg-surface-container-low border border-outline-variant rounded p-6 flex flex-col justify-between gap-4 hover:border-primary transition-colors"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-headline text-headline-sm text-on-surface group-hover:text-primary">
                    {cat.name}
                  </h2>
                  <ArrowRight className="w-4 h-4 text-on-surface-variant group-hover:text-primary" />
                </div>
                {cat.description && (
                  <p className="font-body text-body-sm text-on-surface-variant mt-2">
                    {cat.description}
                  </p>
                )}
              </div>
              <span className="font-mono text-mono-sm text-on-surface-variant">
                {cat.productCount} active piece(s)
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
