import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useEffect, useState, type FormEvent, type ReactElement } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  listingCategories,
  listingCategoryLabels,
  listingSortLabels,
  listingSortOptions,
  yangonTownships,
  type ListingCategory,
  type ListingSearchResult,
  type ListingSort,
} from '@swapcircle/shared';
import { useAuth } from '../auth/AuthContext';
import { apiRequest } from '../services/api';

const categorySymbols: Record<ListingCategory, string> = {
  ELECTRONICS: '◉',
  TOOLS: '⌁',
  HOME: '⌂',
  OUTDOOR: '✳',
  SPORTS: '◎',
  EVENTS: '✦',
  OTHER: '＋',
};

function getCategory(value: string | null): ListingCategory | undefined {
  return listingCategories.find((category) => category === value);
}

function getSort(value: string | null): ListingSort {
  return listingSortOptions.find((sort) => sort === value) ?? 'newest';
}

function formatPrice(price: number): string {
  return `MMK ${new Intl.NumberFormat('en-US').format(price)}`;
}

export default function DiscoveryPage(): ReactElement {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const query = searchParams.get('q')?.trim() ?? '';
  const category = getCategory(searchParams.get('category'));
  const township = searchParams.get('township') ?? '';
  const sort = getSort(searchParams.get('sort'));
  const requestedPage = Number(searchParams.get('page'));
  const page =
    Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const [searchText, setSearchText] = useState(query);

  useEffect(() => {
    setSearchText(query);
  }, [query]);

  const listingsQuery = useQuery({
    queryKey: ['listings', query, category ?? '', township, sort, page],
    queryFn: () => {
      const params = new URLSearchParams();
      if (query) params.set('query', query);
      if (category) params.set('category', category);
      if (township) params.set('township', township);
      params.set('sort', sort);
      params.set('page', String(page));
      params.set('pageSize', '12');
      return apiRequest<ListingSearchResult>(`listings?${params.toString()}`);
    },
    placeholderData: keepPreviousData,
  });

  const setFilter = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value) {
      next.set(key, value);
    } else {
      next.delete(key);
    }
    if (key !== 'page') {
      next.delete('page');
    }
    setSearchParams(next);
  };

  const submitSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFilter('q', searchText.trim());
  };

  const clearFilters = () => {
    setSearchText('');
    setSearchParams(new URLSearchParams());
  };

  const result = listingsQuery.data;
  const totalPages = result ? Math.max(1, Math.ceil(result.total / result.pageSize)) : 1;
  const hasFilters = Boolean(query || category || township);

  return (
    <main className="discovery-page page-width">
      <section className="discovery-heading" aria-labelledby="discovery-title">
        <p className="eyebrow">
          <span className="eyebrow-dot" />
          Find something useful
        </p>
        <h1 id="discovery-title">Good things are <em>closer.</em></h1>
        <p>
          Search items shared by people nearby. Listings will appear here as our
          community starts sharing.
        </p>

        <form className="discovery-search" onSubmit={submitSearch} role="search">
          <label className="visually-hidden" htmlFor="listing-search">
            Search items
          </label>
          <span className="search-icon" aria-hidden="true">⌕</span>
          <input
            id="listing-search"
            type="search"
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
            placeholder="Try “camera”, “drill” or “camping tent”"
            maxLength={100}
          />
          <button className="button button-primary" type="submit">
            Search
          </button>
        </form>
      </section>

      <section className="discovery-results" aria-labelledby="category-title">
        <div className="discovery-toolbar">
          <div className="category-filter">
            <h2 id="category-title">Browse categories</h2>
            <div className="category-chips" aria-label="Filter by category">
              <button
                type="button"
                className={`category-chip${!category ? ' category-chip-active' : ''}`}
                aria-pressed={!category}
                onClick={() => setFilter('category', '')}
              >
                All items
              </button>
              {listingCategories.map((itemCategory) => (
                <button
                  type="button"
                  className={`category-chip${category === itemCategory ? ' category-chip-active' : ''}`}
                  aria-pressed={category === itemCategory}
                  key={itemCategory}
                  onClick={() =>
                    setFilter('category', category === itemCategory ? '' : itemCategory)
                  }
                >
                  {listingCategoryLabels[itemCategory]}
                </button>
              ))}
            </div>
          </div>

          <div className="discovery-filters">
            <label>
              <span>Township</span>
              <select
                value={township}
                onChange={(event) => setFilter('township', event.target.value)}
              >
                <option value="">All townships</option>
                {yangonTownships.map((itemTownship) => (
                  <option value={itemTownship} key={itemTownship}>
                    {itemTownship}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span>Sort by</span>
              <select
                value={sort}
                onChange={(event) => setFilter('sort', event.target.value)}
              >
                {listingSortOptions.map((sortOption) => (
                  <option value={sortOption} key={sortOption}>
                    {listingSortLabels[sortOption]}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        <div className="results-heading">
          <h2>Items to borrow</h2>
          {result && (
            <p aria-live="polite">
              {result.total} {result.total === 1 ? 'item' : 'items'}
            </p>
          )}
        </div>

        {listingsQuery.isPending ? (
          <div className="listing-state" role="status">
            <span className="loading-dot" />
            Finding items near you…
          </div>
        ) : listingsQuery.isError ? (
          <div className="listing-state listing-state-error" role="alert">
            <h3>We couldn’t load the listings.</h3>
            <p>{listingsQuery.error.message}</p>
            <button
              className="text-button"
              type="button"
              onClick={() => void listingsQuery.refetch()}
            >
              Try again
            </button>
          </div>
        ) : result?.items.length ? (
          <>
            <div className="listing-grid">
              {result.items.map((listing) => (
                <article className="listing-card" key={listing.id}>
                  <div className={`listing-art listing-art-${listing.category.toLowerCase()}`}>
                    <span aria-hidden="true">{categorySymbols[listing.category]}</span>
                    <span className="listing-art-label">
                      {listingCategoryLabels[listing.category]}
                    </span>
                  </div>
                  <div className="listing-card-body">
                    <p className="listing-location">{listing.township} · Yangon</p>
                    <h3>{listing.title}</h3>
                    <p className="listing-description">{listing.description}</p>
                    <div className="listing-card-bottom">
                      <p className="listing-price">
                        <strong>{formatPrice(listing.pricePerDay)}</strong>
                        <span>/ day</span>
                      </p>
                      <span className="listing-owner">
                        {listing.ownerDisplayName || 'SwapCircle member'}
                      </span>
                    </div>
                    <Link
                      className="button button-secondary listing-contact-button"
                      to={`/messages?listingId=${encodeURIComponent(listing.id)}&listingTitle=${encodeURIComponent(listing.title)}`}
                    >
                      Message owner
                    </Link>
                  </div>
                </article>
              ))}
            </div>
            {totalPages > 1 && (
              <nav className="listing-pagination" aria-label="Listing pages">
                <button
                  className="button button-secondary"
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setFilter('page', String(page - 1))}
                >
                  Previous
                </button>
                <span>Page {page} of {totalPages}</span>
                <button
                  className="button button-secondary"
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setFilter('page', String(page + 1))}
                >
                  Next
                </button>
              </nav>
            )}
          </>
        ) : (
          <div className="listing-empty">
            <span className="empty-circle" aria-hidden="true">✳</span>
            <h3>{hasFilters ? 'No items match those filters yet.' : 'The circle is just getting started.'}</h3>
            <p>
              {hasFilters
                ? 'Try another search or clear a filter. New listings will show up here.'
                : 'There are no active listings yet. Share an item to help start the neighborhood circle.'}
            </p>
            {hasFilters && (
              <button className="text-button" type="button" onClick={clearFilters}>
                Clear search and filters
              </button>
            )}
            <Link className="button button-primary empty-listing-cta" to={user ? '/listings/new' : '/signup'}>
              Share the first item <span aria-hidden="true">→</span>
            </Link>
          </div>
        )}
      </section>
    </main>
  );
}
