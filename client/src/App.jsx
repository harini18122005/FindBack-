import { Route, Routes } from 'react-router-dom';
import Footer from './components/Footer.jsx';
import Navbar from './components/Navbar.jsx';
import HomePage from './pages/HomePage.jsx';
import PlaceholderPage from './pages/PlaceholderPage.jsx';

export default function App() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Navbar />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route
            path="/browse"
            element={
              <PlaceholderPage
                title="Browse Campus Listings"
                description="Item search, category/location filters, and MongoDB-backed listings will be added in the next milestone."
              />
            }
          />
          <Route
            path="/report-lost"
            element={
              <PlaceholderPage
                title="Report a Lost Item"
                description="The lost item reporting form and private verification fields will be implemented in the next milestone."
              />
            }
          />
          <Route
            path="/report-found"
            element={
              <PlaceholderPage
                title="Report a Found Item"
                description="The found item reporting form will be implemented in the next milestone."
              />
            }
          />
        </Routes>
      </main>
      <Footer />
    </div>
  );
}
