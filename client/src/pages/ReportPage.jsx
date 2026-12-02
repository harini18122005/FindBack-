import ReportItemForm from '../components/ReportItemForm.jsx';

export default function ReportPage({ type }) {
  const isLost = type === 'lost';

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="mb-6 rounded-2xl border border-[#E5E1D5] bg-white p-6 shadow-[0_6px_22px_-8px_rgba(23,43,58,0.08)] sm:p-7">
        <span
          className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider ${
            isLost
              ? 'bg-[#FDF0ED] text-[#B94B37] ring-1 ring-[#F28B76]/45'
              : 'bg-[#E8F7F5] text-[#0F766E] ring-1 ring-[#159B8A]/35'
          }`}
        >
          {isLost ? 'Lost Item Report' : 'Found Item Report'}
        </span>
        <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-[#172B3A] sm:text-3xl">
          {isLost ? 'Report a Lost Item' : 'Report a Found Item'}
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-[#4E606E]">
          {isLost
            ? 'Share general appearance and campus location so finders can spot potential matches, while keeping private identifying details hidden.'
            : 'Log an item discovered on campus so the rightful owner can recognize it and submit a claim for manual verification.'}
        </p>
      </div>

      <ReportItemForm type={type} />
    </div>
  );
}
