import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const workflowSteps = [
  {
    step: '01',
    title: 'Report Lost or Found',
    description: 'Submit category, campus location, date, and public description.',
  },
  {
    step: '02',
    title: 'Browse & Match',
    description: 'Filter campus listings and review suggested potential matches.',
  },
  {
    step: '03',
    title: 'Submit & Review Claim',
    description: 'Owners share private verification details only the finder reviews.',
  },
  {
    step: '04',
    title: 'Handover & Return',
    description: 'Confirm physical verification and mark the item as returned.',
  },
];

export default function HomePage() {
  const [apiStatus, setApiStatus] = useState({ state: 'checking', database: 'unknown' });

  useEffect(() => {
    let active = true;
    fetch(`${API_URL}/health`)
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('API error'))))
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
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-10">
        <div className="max-w-3xl">
          <span className="inline-flex items-center rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
            Centralized Campus Recovery
          </span>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl lg:text-5xl">
            Recover lost campus belongings without scattered group chats.
          </h1>
          <p className="mt-4 text-base leading-relaxed text-slate-600 sm:text-lg">
            FindBack connects students who lose items on campus with students and staff who find
            them—through structured listings, smart match suggestions, and privacy-first claim
            verification.
          </p>

          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Link
              to="/report-lost"
              className="inline-flex items-center justify-center rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700"
            >
              Report a Lost Item
            </Link>
            <Link
              to="/report-found"
              className="inline-flex items-center justify-center rounded-xl border border-indigo-200 bg-indigo-50 px-5 py-3 text-sm font-semibold text-indigo-700 transition-colors hover:bg-indigo-100"
            >
              Report a Found Item
            </Link>
            <Link
              to="/browse"
              className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
            >
              Browse Listings
            </Link>
          </div>
        </div>
      </section>

      <section className="mt-10 grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-2">
          <h2 className="text-lg font-semibold text-slate-900">How FindBack Works</h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {workflowSteps.map((item) => (
              <div key={item.step} className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                <span className="text-xs font-bold tracking-wider text-indigo-600">
                  STEP {item.step}
                </span>
                <h3 className="mt-1 text-sm font-semibold text-slate-900">{item.title}</h3>
                <p className="mt-1 text-sm text-slate-600">{item.description}</p>
              </div>
            ))}
          </div>
        </div>

        <aside className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Privacy &amp; Verification</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Private identifying details such as ID numbers, serial codes, or hidden marks are
              never shown on public listings.
            </p>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              Finders review supporting claim details manually, and physical verification remains
              possible even if a single detail does not match exactly.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-600">
            <div className="flex items-center justify-between">
              <span className="font-medium text-slate-700">API Status</span>
              <span
                className={`inline-flex items-center gap-1.5 font-semibold ${
                  apiStatus.state === 'online'
                    ? 'text-emerald-700'
                    : apiStatus.state === 'checking'
                      ? 'text-amber-700'
                      : 'text-slate-500'
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    apiStatus.state === 'online'
                      ? 'bg-emerald-500'
                      : apiStatus.state === 'checking'
                        ? 'bg-amber-500'
                        : 'bg-slate-400'
                  }`}
                />
                {apiStatus.state === 'online'
                  ? 'Connected'
                  : apiStatus.state === 'checking'
                    ? 'Checking...'
                    : 'Offline'}
              </span>
            </div>
            <p className="mt-1 text-slate-500">Database: {apiStatus.database}</p>
          </div>
        </aside>
      </section>
    </div>
  );
}
