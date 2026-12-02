import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import ItemCard from '../components/ItemCard.jsx';
import { fetchHealth, fetchItems } from '../services/api.js';

const workflowSteps = [
  {
    step: '01',
    title: 'Report Lost or Found',
    description: 'Post item details, campus location, and optional private proof.',
  },
  {
    step: '02',
    title: 'Browse & Match',
    description: 'Search listings by keyword, category, and location to spot matches.',
  },
  {
    step: '03',
    title: 'Submit & Review Claim',
    description: 'Owners explain ownership; finders review privately without auto-rejection.',
  },
  {
    step: '04',
    title: 'Handover & Return',
    description: 'Confirm physical handover and receipt to mark the item Returned.',
  },
];

export default function HomePage() {
  const [apiStatus, setApiStatus] = useState({ state: 'checking', database: 'unknown' });
  const [recentItems, setRecentItems] = useState([]);
  const [itemsLoading, setItemsLoading] = useState(true);
  const [itemsError, setItemsError] = useState('');

  useEffect(() => {
    let active = true;

    fetchHealth()
      .then((data) => {
        if (active) {
          setApiStatus({ state: 'online', database: data.database || 'unknown' });
        }
      })
      .catch(() => {
        if (active) {
          setApiStatus({ state: 'offline', database: 'unavailable' });
        }
      });

    fetchItems()
      .then((items) => {
        if (active) {
          setRecentItems(items.slice(0, 6));
        }
      })
      .catch((err) => {
        if (active) {
          setItemsError(err.message || 'Unable to load recent listings.');
        }
      })
      .finally(() => {
        if (active) {
          setItemsLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
      <section className="overflow-hidden rounded-3xl border border-[#E5E1D5] bg-white shadow-[0_12px_36px_-14px_rgba(23,43,58,0.14)]">
        <div className="grid lg:grid-cols-12">
          <div className="p-7 sm:p-10 lg:col-span-8">
            <span className="inline-flex items-center gap-2 rounded-full bg-[#E8F7F5] px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#0F766E]">
              <span className="h-2 w-2 rounded-full bg-[#159B8A]" />
              Campus Lost &amp; Found Marketplace
            </span>

            <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-[#172B3A] sm:text-4xl lg:text-5xl">
              Find what you lost. Return what you found.
            </h1>

            <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#4E606E] sm:text-lg">
              FindBack replaces scattered campus messages with structured listings, smart potential
              matching, and privacy-first manual claim verification.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <Link
                to="/report-lost"
                className="inline-flex items-center justify-center rounded-xl bg-[#F28B76] px-5 py-3 text-sm font-bold text-[#172B3A] shadow-xs transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#EB7B64] hover:shadow-sm"
              >
                Report Lost Item
              </Link>
              <Link
                to="/report-found"
                className="inline-flex items-center justify-center rounded-xl bg-[#159B8A] px-5 py-3 text-sm font-bold text-white shadow-xs transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#118072] hover:shadow-sm"
              >
                Report Found Item
              </Link>
              <Link
                to="/browse"
                className="inline-flex items-center justify-center rounded-xl border border-[#172B3A]/20 bg-[#F8F7F2] px-5 py-3 text-sm font-bold text-[#172B3A] transition-colors hover:bg-[#ECE9DF]"
              >
                Browse Items
              </Link>
            </div>
          </div>

          <div className="flex flex-col justify-between bg-gradient-to-br from-[#172B3A] via-[#1C384B] to-[#135D5B] p-7 text-white sm:p-9 lg:col-span-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-[#8CE0D3]">
                Privacy Promise
              </p>
              <h2 className="mt-2 text-xl font-bold leading-snug">
                Safe verification before handover
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-200/90">
                Sensitive identifying details and claimant contacts never appear in public
                listings. Finders review claims manually and confirm physical handover.
              </p>
            </div>

            <div className="mt-6 rounded-2xl border border-white/15 bg-white/10 p-4 text-xs backdrop-blur-xs">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-200">Platform Status</span>
                <span className="inline-flex items-center gap-1.5 font-bold text-white">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      apiStatus.state === 'online'
                        ? 'bg-[#34D399]'
                        : apiStatus.state === 'checking'
                          ? 'bg-amber-300'
                          : 'bg-[#F28B76]'
                    }`}
                  />
                  {apiStatus.state === 'online'
                    ? 'Online'
                    : apiStatus.state === 'checking'
                      ? 'Checking...'
                      : 'Offline'}
                </span>
              </div>
              <p className="mt-1 text-slate-300">Database: {apiStatus.database}</p>
            </div>
          </div>
        </div>
      </section>

      <section className="mt-12">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight text-[#172B3A]">
              Recent Campus Listings
            </h2>
            <p className="mt-1 text-sm text-[#4E606E]">
              Latest lost and found reports across campus locations.
            </p>
          </div>
          <Link
            to="/browse"
            className="rounded-xl border border-[#E5E1D5] bg-white px-4 py-2 text-sm font-bold text-[#159B8A] shadow-xs transition-colors hover:border-[#159B8A]/40 hover:bg-[#E8F7F5]"
          >
            Explore All Items &rarr;
          </Link>
        </div>

        {itemsLoading ? (
          <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-72 animate-pulse rounded-2xl border border-[#E5E1D5] bg-white/70"
              />
            ))}
          </div>
        ) : itemsError ? (
          <div className="mt-5 rounded-2xl border border-[#F28B76]/50 bg-[#FDF0ED] p-6 text-sm font-medium text-[#9F3A28]">
            {itemsError}
          </div>
        ) : recentItems.length === 0 ? (
          <div className="mt-5 rounded-2xl border border-dashed border-[#D8D3C6] bg-white p-10 text-center">
            <p className="text-base font-bold text-[#172B3A]">No campus reports yet</p>
            <p className="mt-1 text-sm text-[#4E606E]">
              Report a lost or found item to start helping people across campus.
            </p>
          </div>
        ) : (
          <div className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {recentItems.map((item) => (
              <ItemCard key={item._id} item={item} />
            ))}
          </div>
        )}
      </section>

      <section className="mt-14 rounded-3xl border border-[#E5E1D5] bg-white p-6 shadow-[0_6px_24px_-10px_rgba(23,43,58,0.08)] sm:p-8">
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-widest text-[#159B8A]">
            Structured Recovery Flow
          </p>
          <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-[#172B3A]">
            How FindBack Works
          </h2>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {workflowSteps.map((item) => (
            <div
              key={item.step}
              className="rounded-2xl border border-[#EFECE3] bg-[#F8F7F2] p-5 transition-colors hover:border-[#159B8A]/35"
            >
              <span className="inline-flex rounded-lg bg-[#172B3A] px-2.5 py-1 text-xs font-bold text-white">
                STEP {item.step}
              </span>
              <h3 className="mt-3 text-sm font-bold text-[#172B3A]">{item.title}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#4E606E]">{item.description}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
