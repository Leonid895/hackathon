import { Link } from 'react-router-dom';
import { ArrowUpRight, Mail, Phone } from 'lucide-react';
import { contacts, socialLinks } from '../data/siteContent.js';

export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div className="footer-about">
          <div className="footer-brand">
            <span className="brand-mark">ВСК</span>
            <span>АКТИВ МОЛОДЁЖИ</span>
          </div>
          <p>
            Возможности для студентов, выпускников и молодых специалистов,
            которые хотят развиваться в строительной отрасли.
          </p>
        </div>

        <div className="footer-column">
          <h3>Разделы</h3>
          <Link to="/">Главная</Link>
          <Link to="/history">История движения</Link>
          <Link to="/internship">Стажировки и практика</Link>
          <Link to="/?section=events">Мероприятия</Link>
        </div>

        <div className="footer-column footer-contacts">
          <h3>Контакты</h3>
          <a href={'mailto:' + contacts.email}>
            <Mail size={16} /> {contacts.email}
          </a>
          <a href={'tel:' + contacts.phone.replace(/[^+\d]/g, '')}>
            <Phone size={16} /> {contacts.phone}
          </a>
          <div className="footer-socials">
            <h4>Мы в соцсетях</h4>
            {socialLinks.map((social) => (
              <a href={social.href} target="_blank" rel="noreferrer" key={social.label}>
                {social.label} <ArrowUpRight size={15} />
              </a>
            ))}
          </div>
          <a href={contacts.companySite} target="_blank" rel="noreferrer">
            Официальный сайт ППК «ВСК» <ArrowUpRight size={15} />
          </a>
        </div>
      </div>

      <div className="footer-bottom">
        <span>© ППК «ВСК». Актив молодёжи.</span>
        <span>Сайт-визитка для молодых специалистов</span>
      </div>
    </footer>
  );
}
