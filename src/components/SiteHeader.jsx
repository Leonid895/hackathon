import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X, ArrowUpRight } from 'lucide-react';
import { contacts } from '../data/siteContent.js';

export default function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const section = new URLSearchParams(location.search).get('section');

  const goToSection = (id) => {
    setMenuOpen(false);
    navigate('/?section=' + id);
  };

  const onHome = location.pathname === '/' && !section;
  const onEvents = location.pathname === '/' && section === 'events';
  const writeLink = contacts.managerMax || contacts.maxChannel;

  return (
    <header className="site-header">
      <div className="header-inner">
        <Link className="brand" to="/" onClick={() => setMenuOpen(false)}>
          <span className="brand-mark">ВСК</span>
          <span className="brand-copy">
            <small>АКТИВ МОЛОДЁЖИ</small>
            <strong>ВОЕННО-СТРОИТЕЛЬНАЯ КОМПАНИЯ</strong>
          </span>
        </Link>

        <button
          className="mobile-menu-button"
          type="button"
          aria-label={menuOpen ? 'Закрыть меню' : 'Открыть меню'}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(!menuOpen)}
        >
          {menuOpen ? <X size={23} /> : <Menu size={23} />}
        </button>

        <nav className={menuOpen ? 'main-nav is-open' : 'main-nav'}>
          <Link className={onHome ? 'nav-link active' : 'nav-link'} to="/" onClick={() => setMenuOpen(false)}>
            Главная
          </Link>
          <Link
            className={location.pathname === '/history' ? 'nav-link active' : 'nav-link'}
            to="/history"
            onClick={() => setMenuOpen(false)}
          >
            История
          </Link>
          <button
            className={onEvents ? 'nav-link active' : 'nav-link'}
            type="button"
            onClick={() => goToSection('events')}
          >
            Мероприятия
          </button>
          <button
            className={section === 'contacts' ? 'nav-link active' : 'nav-link'}
            type="button"
            onClick={() => goToSection('contacts')}
          >
            Контакты
          </button>
        </nav>

        <a className="header-contact" href={writeLink} target="_blank" rel="noreferrer">
          Написать <ArrowUpRight size={16} />
        </a>
      </div>
    </header>
  );
}
