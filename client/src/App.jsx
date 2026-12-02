import { Route, Routes } from 'react-router-dom';
import Footer from './components/Footer.jsx';
import Navbar from './components/Navbar.jsx';
import BrowsePage from './pages/BrowsePage.jsx';
import HomePage from './pages/HomePage.jsx';
import ItemDetailPage from './pages/ItemDetailPage.jsx';
import ReportPage from './pages/ReportPage.jsx';

export default function App() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Navbar />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/browse" element={<BrowsePage />} />
          <Route path="/items/:id" element={<ItemDetailPage />} />
          <Route path="/report-lost" element={<ReportPage type="lost" />} />
          <Route path="/report-found" element={<ReportPage type="found" />} />
        </Routes>
      </main>
      <Footer />
    </div>
  );
}
