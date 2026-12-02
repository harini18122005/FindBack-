import { useState } from 'react';
import { Link } from 'react-router-dom';
import ItemStatusBadge from './ItemStatusBadge.jsx';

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
  const hasPhoto = Boolean(item.imageUrl && !imgError);

  return (
    <article className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-[#E5E1D5] bg-white shadow-[0_6px_22px_-8px_rgba(23,43,58,0.10)] transition-all duration-200 hover:-translate-y-1 hover:border-[#CBD5E1] hover:shadow-[0_14px_30px_-10px_rgba(23,43,58,0.16)]">
      <div>
        <Link to={`/items/${item._id}`} className="relative block overflow-hidden">
          {hasPhoto ? (
            <img
              src={item.imageUrl}
              alt={item.itemName}
              className="h-44 w-full border-b border-[#EFECE3] object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              onError={() => setImgError(true)}
            />
          ) : (
            <div
              className={`flex h-36 w-full flex-col items-center justify-center border-b border-[#EFECE3] px-4 ${
                isLost
                  ? 'bg-gradient-to-br from-[#FDF1EE] via-[#F8F7F2] to-[#FCE3DD]'
                  : 'bg-gradient-to-br from-[#EAF7F5] via-[#F8F7F2] to-[#DCEFEB]'
              }`}
            >
              <div
                className={`flex h-12 w-12 items-center justify-center rounded-2xl shadow-xs ${
                  isLost ? 'bg-white text-[#C24D3A]' : 'bg-white text-[#159B8A]'
                }`}
              >
                <svg
                  className="h-6 w-6"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={1.8}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"
                  />
                </svg>
              </div>
              <span className="mt-2 text-[11px] font-semibold uppercase tracking-wider text-[#627482]">
                {item.category}
              </span>
            </div>
          )}

          <div className="absolute top-3 left-3 flex items-center gap-1.5">
            <span
              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider shadow-xs ${
                isLost
                  ? 'bg-[#FDF0ED] text-[#B94B37] ring-1 ring-[#F28B76]/50'
                  : 'bg-[#E8F7F5] text-[#0F766E] ring-1 ring-[#159B8A]/40'
              }`}
            >
              {isLost ? 'Lost' : 'Found'}
            </span>
          </div>
          <div className="absolute top-3 right-3">
            <ItemStatusBadge status={item.status} />
          </div>
        </Link>

        <div className="p-5">
          <h3 className="text-base font-bold text-[#172B3A] transition-colors group-hover:text-[#159B8A]">
            <Link to={`/items/${item._id}`} className="focus:outline-none">
              {item.itemName}
            </Link>
          </h3>

          <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-[#4E606E]">
            {item.description}
          </p>
        </div>
      </div>

      <div className="border-t border-[#EFECE3] bg-[#F8F7F2]/80 px-5 py-3.5 text-xs text-[#4E606E]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 font-medium text-[#172B3A]">
            <svg
              className="h-3.5 w-3.5 shrink-0 text-[#159B8A]"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
              />
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
              />
            </svg>
            <span className="max-w-[160px] truncate">{item.location}</span>
          </span>
          <span className="font-medium text-[#627482]">{formatDate(item.date)}</span>
        </div>

        <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-[#E8E4D9] pt-2.5">
          <span className="text-[11px] font-medium text-[#627482]">
            {item.hasPrivateDetails ? 'Protected proof on file' : 'Manual verification'}
          </span>
          <Link
            to={`/items/${item._id}`}
            className="inline-flex items-center gap-1 font-bold text-[#159B8A] transition-colors hover:text-[#118072]"
          >
            Inspect &amp; Claim &rarr;
          </Link>
        </div>
      </div>
    </article>
  );
}
