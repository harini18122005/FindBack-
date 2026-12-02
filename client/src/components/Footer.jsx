import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="border-t border-[#E5E1D5] bg-white/85">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-6 text-center text-xs text-[#627482] sm:flex-row sm:px-6 sm:text-left">
        <div>
          <p className="font-semibold text-[#172B3A]">
            FindBack – Smart Campus Lost &amp; Found Recovery Platform
          </p>
          <p className="mt-0.5">Privacy-first campus recovery · Manual ownership verification</p>
        </div>
        <div className="flex items-center gap-5 font-semibold text-[#445664]">
          <Link to="/browse" className="transition-colors hover:text-[#159B8A]">
            Browse Items
          </Link>
          <Link to="/report-lost" className="transition-colors hover:text-[#B94B37]">
            Report Lost
          </Link>
          <Link to="/report-found" className="transition-colors hover:text-[#159B8A]">
            Report Found
          </Link>
        </div>
      </div>
    </footer>
  );
}
