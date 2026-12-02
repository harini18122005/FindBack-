import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { fetchItemById } from '../services/api.js';

function formatDate(value) {
  if (!value) return 'Unknown date';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return 'Unknown date';
  return d.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export default function ItemDetailPage() {
  const { id } = useParams();
  const [item, setItem] = useState(null);
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDetail = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchItemById(id);
      setItem(data.item);
      setMatches(data.matches || []);
    } catch (err) {
      setError(err.message || 'Unable to load item details.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          Loading item details and potential matches...
        </div>
      </div>
    );
  }

  if (error || !item) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <div
          role="alert"
          className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center text-sm text-rose-800"
        >
          <p className="font-semibold">{error || 'Item not found.'}</p>
          <div className="mt-4 flex justify-center gap-3">
            <button
              type="button"
              onClick={loadDetail}
              className="rounded-lg bg-rose-700 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-800"
            >
              Retry
            </button>
            <Link
              to="/browse"
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Back to Listings
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const isLost = item.type === 'lost';
  const oppositeLabel = isLost ? 'Found' : 'Lost';

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <Link to="/browse" className="text-sm font-medium text-indigo-600 hover:text-indigo-700">
        &larr; Back to Listings
      </Link>

      <article className="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        {item.imageUrl ? (
          <img
            src={item.imageUrl}
            alt={item.itemName}
            className="max-h-80 w-full border-b border-slate-100 object-cover"
          />
        ) : null}

        <div className="p-6 sm:p-8">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wide ${
                isLost ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-700'
              }`}
            >
              {isLost ? 'Lost' : 'Found'}
            </span>
            <span className="inline-flex rounded-full bg-slate-100 px-3 py-1 text-xs font-medium capitalize text-slate-700">
              Status: {item.status || 'open'}
            </span>
            <span className="inline-flex rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700">
              {item.category}
            </span>
          </div>

          <h1 className="mt-4 text-2xl font-bold text-slate-900 sm:text-3xl">{item.itemName}</h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-700 sm:text-base">
            {item.description}
          </p>

          <dl className="mt-6 grid gap-4 rounded-xl border border-slate-100 bg-slate-50 p-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs font-medium text-slate-500">Campus Location</dt>
              <dd className="mt-0.5 font-medium text-slate-900">{item.location}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">
                Date {isLost ? 'Lost' : 'Found'}
              </dt>
              <dd className="mt-0.5 font-medium text-slate-900">{formatDate(item.date)}</dd>
            </div>
          </dl>

          <div className="mt-5 rounded-xl border border-indigo-100 bg-indigo-50/60 p-4 text-xs text-indigo-900">
            <span className="font-semibold">Privacy Protection:</span>{' '}
            {item.hasPrivateDetails
              ? 'Private identifying details are stored securely and hidden from public view. They are used only during claim review.'
              : 'No private identifying details were attached to this report. Manual verification remains available during handover.'}
          </div>
        </div>
      </article>

      <section className="mt-8">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Potential {oppositeLabel} Matches
            </h2>
            <p className="text-sm text-slate-600">
              Suggested {oppositeLabel.toLowerCase()} reports matched by category, keywords, and
              campus location.
            </p>
          </div>
        </div>

        {matches.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-600">
            No potential {oppositeLabel.toLowerCase()} matches found yet. Check back as new campus
            reports are submitted.
          </div>
        ) : (
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {matches.map(({ item: match, score, reasons }) => (
              <div
                key={match._id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase ${
                        match.type === 'lost'
                          ? 'bg-rose-50 text-rose-700'
                          : 'bg-emerald-50 text-emerald-700'
                      }`}
                    >
                      {match.type}
                    </span>
                    <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                      Match Score: {score}%
                    </span>
                  </div>

                  <h3 className="mt-3 text-base font-semibold text-slate-900">{match.itemName}</h3>
                  <p className="mt-1 line-clamp-2 text-sm text-slate-600">{match.description}</p>
                  <p className="mt-2 text-xs text-slate-500">
                    Location: {match.location} · {formatDate(match.date)}
                  </p>

                  <ul className="mt-3 flex flex-wrap gap-1.5">
                    {reasons.map((reason) => (
                      <li
                        key={reason}
                        className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                      >
                        {reason}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-4 border-t border-slate-100 pt-3">
                  <Link
                    to={`/items/${match._id}`}
                    className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                  >
                    Inspect {oppositeLabel} Item &rarr;
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
