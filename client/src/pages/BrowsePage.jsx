import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import ItemCard from '../components/ItemCard.jsx';
import { fetchItems } from '../services/api.js';

const tabs = [
  { key: '', label: 'All Reports' },
  { key: 'lost', label: 'Lost Items' },
  { key: 'found', label: 'Found Items' },
];

export default function BrowsePage() {
  const [activeType, setActiveType] = useState('');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadItems = useCallback(async (typeFilter) => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchItems(typeFilter);
      setItems(data);
    } catch (err) {
      setError(err.message || 'Failed to load listings.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadItems(activeType);
  }, [activeType, loadItems]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Campus Lost &amp; Found Listings
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Public reports stored in FindBack. Private identifying details are never exposed here.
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

      <div className="mt-6 flex flex-wrap gap-2 border-b border-slate-200 pb-4">
        {tabs.map((tab) => (
          <button
            key={tab.key || 'all'}
            type="button"
            onClick={() => setActiveType(tab.key)}
            className={`rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
              activeType === tab.key
                ? 'bg-indigo-600 text-white'
                : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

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
            onClick={() => loadItems(activeType)}
            className="mt-3 rounded-lg bg-rose-700 px-4 py-1.5 text-xs font-semibold text-white hover:bg-rose-800"
          >
            Retry
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-base font-semibold text-slate-800">No items reported yet</p>
          <p className="mt-1 text-sm text-slate-500">
            Be the first to report a lost or found item on campus.
          </p>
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
