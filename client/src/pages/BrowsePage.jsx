import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import ItemCard from '../components/ItemCard.jsx';
import { CAMPUS_LOCATIONS, ITEM_CATEGORIES } from '../constants/itemOptions.js';
import { fetchItems } from '../services/api.js';

const typeOptions = [
  { key: '', label: 'All' },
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
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Campus Lost &amp; Found Listings
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Search and filter public reports. Private identifying details are never exposed here.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            to="/report-lost"
            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            + Report Lost
          </Link>
          <Link
            to="/report-found"
            className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
          >
            + Report Found
          </Link>
        </div>
      </div>

      <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="md:col-span-5">
            <label htmlFor="search-input" className="block text-xs font-medium text-slate-600">
              Keyword Search
            </label>
            <input
              id="search-input"
              type="search"
              value={filters.search}
              onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value }))}
              placeholder="Search item name or description..."
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
            />
          </div>

          <div className="md:col-span-3">
            <label htmlFor="category-filter" className="block text-xs font-medium text-slate-600">
              Category
            </label>
            <select
              id="category-filter"
              value={filters.category}
              onChange={(e) => setFilters((prev) => ({ ...prev, category: e.target.value }))}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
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
            <label htmlFor="location-filter" className="block text-xs font-medium text-slate-600">
              Location
            </label>
            <input
              id="location-filter"
              type="text"
              list="browse-location-options"
              value={filters.location}
              onChange={(e) => setFilters((prev) => ({ ...prev, location: e.target.value }))}
              placeholder="Filter by campus location..."
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
            />
            <datalist id="browse-location-options">
              {CAMPUS_LOCATIONS.map((loc) => (
                <option key={loc} value={loc} />
              ))}
            </datalist>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
          <div className="flex flex-wrap items-center gap-2">
            {typeOptions.map((tab) => (
              <button
                key={tab.key || 'all'}
                type="button"
                onClick={() => setFilters((prev) => ({ ...prev, type: tab.key }))}
                className={`rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors ${
                  filters.type === tab.key
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3">
            {!loading && !error ? (
              <span className="text-xs text-slate-500">
                {items.length} {items.length === 1 ? 'listing' : 'listings'}
              </span>
            ) : null}
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={handleClearFilters}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Clear Filters
              </button>
            ) : null}
          </div>
        </div>
      </section>

      {loading ? (
        <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          Loading campus listings...
        </div>
      ) : error ? (
        <div
          role="alert"
          className="mt-8 rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center text-sm text-rose-800"
        >
          <p className="font-medium">{error}</p>
          <button
            type="button"
            onClick={() => loadItems(filters)}
            className="mt-3 rounded-lg bg-rose-700 px-4 py-1.5 text-xs font-semibold text-white hover:bg-rose-800"
          >
            Retry
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-base font-semibold text-slate-800">
            {hasActiveFilters ? 'No matching items found' : 'No items reported yet'}
          </p>
          <p className="mt-1 text-sm text-slate-500">
            {hasActiveFilters
              ? 'Try adjusting your keywords or clearing active filters.'
              : 'Be the first to report a lost or found item on campus.'}
          </p>
          {hasActiveFilters ? (
            <button
              type="button"
              onClick={handleClearFilters}
              className="mt-4 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              Clear Filters
            </button>
          ) : null}
        </div>
      ) : (
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <ItemCard key={item._id} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}
