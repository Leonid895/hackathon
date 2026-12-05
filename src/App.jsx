import { Navigate, Route, Routes } from 'react-router-dom';

import SiteLayout from './components/SiteLayout.jsx';
import AdminGuard from './components/admin/AdminGuard.jsx';

import HomePage from './pages/HomePage.jsx';
import HistoryPage from './pages/HistoryPage.jsx';
import InternshipPage from './pages/InternshipPage.jsx';
import EventsPage from './pages/EventsPage.jsx';

import AdminInvitePage from './pages/admin/AdminInvitePage.jsx';
import AdminStaffPage from './pages/admin/AdminStaffPage.jsx';
import AdminRequestDetailPage from './pages/admin/AdminRequestDetailPage.jsx';
import AdminLoginPage from './pages/admin/AdminLoginPage.jsx';
import AdminHomePage from './pages/admin/AdminHomePage.jsx';
import AdminRequestsPage from './pages/admin/AdminRequestsPage.jsx';
import AdminEventsPage from './pages/admin/AdminEventsPage.jsx';

export default function App() {
  return (
    <Routes>
      {/* Административная часть */}
      <Route path="/admin/login" element={<AdminLoginPage />} />

      <Route element={<AdminGuard />}>
        <Route path="/admin" element={<AdminHomePage />} />
        <Route path="/admin/events" element={<AdminEventsPage />} />
        <Route path="/admin/requests" element={<AdminRequestsPage />} />
        <Route
          path="/admin/requests/:id"
          element={<AdminRequestDetailPage />}
        />
        <Route path="/admin/staff" element={<AdminStaffPage />} />
        <Route path="/admin/invite" element={<AdminInvitePage />} />
      </Route>

      {/* Публичная часть сайта */}
      <Route element={<SiteLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/history" element={<HistoryPage />} />
        <Route path="/events" element={<EventsPage />} />
        <Route path="/internship" element={<InternshipPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}