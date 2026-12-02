import ReportItemForm from '../components/ReportItemForm.jsx';

export default function ReportPage({ type }) {
  const isLost = type === 'lost';

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="mb-6">
        <span
          className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
            isLost ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-700'
          }`}
        >
          {isLost ? 'Lost Item Report' : 'Found Item Report'}
        </span>
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          {isLost ? 'Report a Lost Item' : 'Report a Found Item'}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          {isLost
            ? 'Share public details so finders can spot a match, while keeping private proof hidden.'
            : 'Log an item found on campus so its owner can recognize it and submit an ownership claim.'}
        </p>
      </div>

      <ReportItemForm type={type} />
    </div>
  );
}
