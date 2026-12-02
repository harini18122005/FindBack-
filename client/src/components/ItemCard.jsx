import { useState } from 'react';
import { Link } from 'react-router-dom';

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

export default function ItemCard({ item }) {
  const [imgError, setImgError] = useState(false);
  const isLost = item.type === 'lost';

  return (
    <article className="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition-shadow hover:shadow-sm">
      <div>
        {item.imageUrl && !imgError ? (
          <img
            src={item.imageUrl}
            alt={item.itemName}
            className="h-44 w-full border-b border-slate-100 object-cover"
            onError={() => setImgError(true)}
          />
        ) : null}

        <div className="p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide ${
                isLost ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-700'
              }`}
            >
              {isLost ? 'Lost' : 'Found'}
            </span>
            <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium capitalize text-slate-700">
              {item.status || 'open'}
            </span>
          </div>

          <h3 className="mt-3 text-base font-semibold text-slate-900">
            <Link to={`/items/${item._id}`} className="hover:text-indigo-600">
              {item.itemName}
            </Link>
          </h3>
          <p className="mt-1 line-clamp-3 text-sm leading-relaxed text-slate-600">
            {item.description}
          </p>
        </div>
      </div>

      <div className="border-t border-slate-100 bg-slate-50/70 px-5 py-3 text-xs text-slate-600">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-medium text-slate-700">{item.category}</span>
          <span>{formatDate(item.date)}</span>
        </div>
        <p className="mt-1 truncate text-slate-500">Location: {item.location}</p>
        <div className="mt-2.5 flex items-center justify-between gap-2">
          {item.hasPrivateDetails ? (
            <span className="text-[11px] font-medium text-indigo-700">
              Private proof on file
            </span>
          ) : (
            <span />
          )}
          <Link
            to={`/items/${item._id}`}
            className="font-semibold text-indigo-600 hover:text-indigo-700"
          >
            Details &amp; Matches &rarr;
          </Link>
        </div>
      </div>
    </article>
  );
}
