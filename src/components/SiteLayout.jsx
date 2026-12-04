import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import SiteHeader from './SiteHeader.jsx';
import SiteFooter from './SiteFooter.jsx';
import ContactModal from './ContactModal.jsx';
import './SiteLayout.css';

export default function SiteLayout() {
  const location = useLocation();
  const [contactOpen, setContactOpen] = useState(false);
  const openContact = () => setContactOpen(true);

  useEffect(() => {
    // When a section is requested, the page itself will scroll to it.
    if (location.search) return;
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [location.pathname, location.search]);

  return (
    <div className="site-shell">
      <SiteHeader onContactClick={openContact} />
      <main>
        <Outlet context={{ openContact }} />
      </main>
      <SiteFooter />
      {contactOpen && <ContactModal onClose={() => setContactOpen(false)} />}
    </div>
  );
}
