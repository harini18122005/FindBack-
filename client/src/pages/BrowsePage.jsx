import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import ItemCard from '../components/ItemCard.jsx';
import { CAMPUS_LOCATIONS, ITEM_CATEGORIES } from '../constants/itemOptions.js';
import { fetchItems } from '../services/api.js';

const typeOptions = [
  { key: '', label: 'All Items' },
  { key: 'lost', label: 'Lost' },
  { key: 'found', label: 'Found' },
];

const emptyFilters = {
  type: '',
  category: '',
  location: '',
  search: '',
};

export default function BrowsePage() {
  const [filters, setFilters] = useState(emptyFilters);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadItems = useCallback(async (activeFilters) => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchItems(activeFilters);
      setItems(data);
    } catch (err) {
      setError(err.message || 'Failed to load listings.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadItems(filters);
    }, 200);
    return () => clearTimeout(timer);
  }, [filters, loadItems]);

  const hasActiveFilters = Boolean(
    filters.type || filters.category || filters.location.trim() || filters.search.trim()
  );

  const handleClearFilters = () => {
    setFilters(emptyFilters);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-[#159B8A]">
            Campus Marketplace
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-[#172B3A] sm:text-3xl">
            Browse Lost &amp; Found Items
          </h1>
          <p className="mt-1 text-sm text-[#4E606E]">
            Search public campus listings. Private identifying details are never exposed here.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link
            to="/report-lost"
            className="rounded-xl border border-[#F28B76]/50 bg-[#FDF0ED] px-4 py-2 text-sm font-semibold text-[#B94B37] transition-colors hover:bg-[#FCE3DD]"
          >
            + Report Lost
          </Link>
          <Link
            to="/report-found"
            className="rounded-xl bg-[#159B8A] px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#118072]"
          >
            + Report Found
          </Link>
        </div>
      </div>

      <section className="mt-6 rounded-2xl border border-[#E5E1D5] bg-white p-5 shadow-[0_6px_22px_-8px_rgba(23,43,58,0.08)]">
        <div className="grid gap-3.5 md:grid-cols-12">
          <div className="md:col-span-5">
            <label htmlFor="search-input" className="block text-xs font-bold text-[#172B3A]">
              Search Keywords
            </label>
            <div className="relative mt-1.5">
              <svg
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#627482]"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M21 21l-4.35-4.35m1.85-5.15a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>
              <input
                id="search-input"
                type="search"
                value={filters.search}
                onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value }))}
                placeholder="Search item name or description..."
                className="w-full rounded-xl border border-[#D8D3C6] bg-[#F8F7F2]/60 py-2.5 pr-3.5 pl-10 text-sm text-[#172B3A] placeholder-[#8A96A3] focus:border-[#159B8A] focus:bg-white focus:ring-2 focus:ring-[#159B8A]/20 focus:outline-none"
              />
            </div>
          </div>

          <div className="md:col-span-3">
            <label htmlFor="category-filter" className="block text-xs font-bold text-[#172B3A]">
              Category
            </label>
            <select
              id="category-filter"
              value={filters.category}
              onChange={(e) => setFilters((prev) => ({ ...prev, category: e.target.value }))}
              className="mt-1.5 w-full rounded-xl border border-[#D8D3C6] bg-[#F8F7F2]/60 px-3.5 py-2.5 text-sm text-[#172B3A] focus:border-[#159B8A] focus:bg-white focus:ring-2 focus:ring-[#159B8A]/20 focus:outline-none"
            >
              <option value="">All Categories</option>
              {ITEM_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-4">
            <label htmlFor="location-filter" className="block text-xs font-bold text-[#172B3A]">
              Campus Location
            </label>
            <input
              id="location-filter"
              type="text"
              list="browse-location-options"
              value={filters.location}
              onChange={(e) => setFilters((prev) => ({ ...prev, location: e.target.value }))}
              placeholder="Filter by campus location..."
              className="mt-1.5 w-full rounded-xl border border-[#D8D3C6] bg-[#F8F7F2]/60 px-3.5 py-2.5 text-sm text-[#172B3A] placeholder-[#8A96A3] focus:border-[#159B8A] focus:bg-white focus:ring-2 focus:ring-[#159B8A]/20 focus:outline-none"
            />
            <datalist id="browse-location-options">
              {CAMPUS_LOCATIONS.map((loc) => (
                <option key={loc} value={loc} />
              ))}
            </datalist>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#EFECE3] pt-3.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {typeOptions.map((tab) => (
              <button
                key={tab.key || 'all'}
                type="button"
                onClick={() => setFilters((prev) => ({ ...prev, type: tab.key }))}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition-colors ${
                  filters.type === tab.key
                    ? 'bg-[#172B3A] text-white shadow-xs'
                    : 'bg-[#F8F7F2] text-[#4E606E] hover:bg-[#ECE9DF] hover:text-[#172B3A]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3">
            {!loading && !error ? (
              <span className="text-xs font-semibold text-[#627482]">
                {items.length} {items.length === 1 ? 'item' : 'items'} found
              </span>
            ) : null}
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={handleClearFilters}
                className="rounded-xl border border-[#D8D3C6] bg-white px-3.5 py-1.5 text-xs font-bold text-[#172B3A] transition-colors hover:bg-[#F8F7F2]"
              >
                Clear Filters
              </button>
            ) : null}
          </div>
        </div>
      </section>

      {loading ? (
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              className="h-72 animate-pulse rounded-2xl border border-[#E5E1D5] bg-white/70"
            />
          ))}
        </div>
      ) : error ? (
        <div
          role="alert"
          className="mt-8 rounded-2xl border border-[#F28B76]/50 bg-[#FDF0ED] p-6 text-center text-sm text-[#9F3A28]"
        >
          <p className="font-semibold">{error}</p>
          <button
            type="button"
            onClick={() => loadItems(filters)}
            className="mt-3 rounded-xl bg-[#172B3A] px-4 py-2 text-xs font-bold text-white hover:bg-[#223E53]"
          >
            Retry
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-[#D8D3C6] bg-white p-12 text-center">
          <p className="text-base font-bold text-[#172B3A]">
            {hasActiveFilters ? 'No matching items found' : 'No items reported yet'}
          </p>
          <p className="mt-1 text-sm text-[#4E606E]">
            {hasActiveFilters
              ? 'Try clearing your search or adjusting category and location filters.'
              : 'Be the first to report a lost or found item on campus.'}
          </p>
          {hasActiveFilters ? (
            <button
              type="button"
              onClick={handleClearFilters}
              className="mt-4 rounded-xl bg-[#172B3A] px-4 py-2 text-xs font-bold text-white hover:bg-[#223E53]"
            >
              Clear Filters
            </button>
          ) : null}
        </div>
      ) : (
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <ItemCard key={item._id} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}
