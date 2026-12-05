import { useEffect, useMemo, useState } from 'react';
import { supabase } from '../lib/supabase.js';
import { ArrowDownRight, ArrowUpRight, CalendarDays, MapPin, Users } from 'lucide-react';
import './EventsPage.css';

const fallbackEvents = [
  {
    id: 'moscow-2024',
    year: '2024',
    date: '13–14 марта 2024',
    city: 'Москва',
    venue: 'Москва',
    title: 'Молодой специалист — строитель будущего',
    description: 'Главный молодёжный строительный форум объединил студентов, школьников, преподавателей и представителей отрасли. В программе — встречи с экспертами, круглые столы, кинолектории, экскурсии на стройплощадки и ярмарка вакансий.',
    highlight: 'Профильные вузы и колледжи',
    detail: 'Деловая программа и встречи с экспертами',
    source: 'https://forum-ms.ru/moscow',
    sourceLabel: 'Страница форума',
    theme: 'moscow',
    number: '01',
  },
  {
    id: 'sakhalin-2024',
    year: '2024',
    date: '10–11 сентября 2024',
    city: 'Южно-Сахалинск',
    venue: 'Южно-Сахалинск',
    title: 'Молодой специалист — строитель будущего',
    description: 'Региональная площадка для знакомства студентов с профессиями строительной отрасли. Участники общались с работодателями, обсуждали карьерные траектории и посещали строительные объекты.',
    highlight: 'Профориентационные встречи',
    detail: 'Знакомство с профессиями отрасли',
    source: 'https://forum-ms.ru/',
    sourceLabel: 'Сайт форума',
    theme: 'sakhalin',
    number: '02',
  },
  {
    id: 'kamchatka-2024',
    year: '2024',
    date: '15–16 октября 2024',
    city: 'Петропавловск-Камчатский',
    venue: 'Дворец молодёжи и Камчатский дворец детского творчества',
    title: 'XX форум «Молодой специалист — строитель будущего»',
    description: 'Юбилейный форум прошёл на двух городских площадках. В программе — мастер-классы, командные задания и встречи с представителями строительной отрасли.',
    highlight: 'Юбилейный форум',
    detail: 'Мастер-классы и командные задания',
    source: 'https://forum-ms.ru/',
    sourceLabel: 'Материалы форума',
    theme: 'kamchatka',
    number: '03',
  },
  {
    id: 'kazan-2023',
    year: '2023',
    date: '23–24 ноября 2023',
    city: 'Казань',
    venue: 'Казань',
    title: 'X форум «Молодой специалист — строитель будущего»',
    description: 'На площадке встретились студенты профильных вузов и колледжей, преподаватели, эксперты и работодатели. Участники обсуждали развитие отрасли и знакомились с возможностями практики.',
    highlight: 'Студенты профильных учебных заведений',
    detail: 'Деловая программа и мастер-классы',
    source: 'https://forum-ms.ru/kazan',
    sourceLabel: 'Материалы форума',
    theme: 'kazan',
    number: '04',
  },
];



export default function EventsPage() {
  const [activeYear, setActiveYear] = useState('Все');
  const [events, setEvents] = useState(fallbackEvents);

  useEffect(() => {
    let active = true;
    async function loadEvents() {
      const { data, error } = await supabase.from('events').select('*').order('event_date', { ascending: false });
      if (!error && active && data) {
        setEvents(data.map((event) => ({
          ...event,
          year: String(event.event_date).slice(0, 4),
          date: event.end_date ? `${event.event_date} — ${event.end_date}` : event.event_date,
          venue: event.venue || event.city,
          source: event.source_url,
          sourceLabel: event.source_label,
        })));
      }
    }
    void loadEvents();
    return () => { active = false; };
  }, []);

  const filters = useMemo(() => ['Все', ...Array.from(new Set(events.map((event) => event.year))).sort((a, b) => Number(b) - Number(a))], [events]);
  const visibleEvents = useMemo(
    () => activeYear === 'Все' ? events : events.filter((event) => event.year === activeYear),
    [activeYear, events],
  );

  return (
    <>
      <section className="events-hero">
        <div className="events-hero-inner">
          <div className="events-hero-copy" data-reveal>
            <span className="eyebrow">АКТИВ МОЛОДЁЖИ / СОБЫТИЯ</span>
            <h1>Архив<br /><span>мероприятий</span></h1>
            <p>
              Форумы, встречи и профессиональные события, которые помогают
              молодым специалистам знакомиться со строительной отраслью,
              находить единомышленников и открывать новые возможности.
            </p>
            <a className="events-hero-link" href="#events-archive">
              Смотреть архив <ArrowDownRight size={18} />
            </a>
          </div>
          <div className="events-hero-art" data-reveal aria-label="Архив мероприятий Актива молодёжи">
            <div className="events-art-orbit events-art-orbit-one" />
            <div className="events-art-orbit events-art-orbit-two" />
            <div className="events-art-center">
              <span>ВСК</span>
              <strong>ЛЮДИ.<br />ИДЕИ.<br />БУДУЩЕЕ.</strong>
            </div>
            <span className="events-art-caption">МОЛОДЁЖНЫЕ ФОРУМЫ</span>
            <span className="events-art-year">2023 — 2024</span>
          </div>
        </div>
        <div className="events-hero-bottom">
          <span>ППК «ВСК»</span>
          <span>АРХИВ СОБЫТИЙ</span>
          <span>ПРОФЕССИОНАЛЬНОЕ РАЗВИТИЕ</span>
        </div>
      </section>

      <section className="events-archive section" id="events-archive">
        <div className="events-archive-heading" data-reveal>
          <div>
            <span className="eyebrow">01 / ХРОНИКА</span>
            <h2>Как это было</h2>
            <p>Вспоминаем события, на которых встречаются будущие и действующие специалисты отрасли.</p>
          </div>
          <div className="events-filter" aria-label="Фильтр по году">
            {filters.map((year) => (
              <button
                className={activeYear === year ? 'events-filter-button active' : 'events-filter-button'}
                type="button"
                key={year}
                onClick={() => setActiveYear(year)}
                aria-pressed={activeYear === year}
              >
                {year === 'Все' ? 'Все годы' : year}
              </button>
            ))}
          </div>
        </div>

        <div className="events-archive-grid">
          {visibleEvents.map((event) => (
            <article className="archive-event-card" data-reveal key={event.id}>
              <div className={`archive-event-art archive-event-art-${event.theme}`}>
                <span className="archive-event-number">{event.number} / {event.year}</span>
                <span className="archive-event-city">{event.city}</span>
                <span className="archive-event-mark">ВСК</span>
              </div>
              <div className="archive-event-content">
                <div className="archive-event-meta">
                  <span><CalendarDays size={15} />{event.date}</span>
                  <span><MapPin size={15} />{event.venue}</span>
                </div>
                <h3>{event.title}</h3>
                <p>{event.description}</p>
                <div className="archive-event-stats">
                  <strong><Users size={16} />{event.highlight}</strong>
                  <span>{event.detail}</span>
                </div>
                <a className="archive-event-source" href={event.source} target="_blank" rel="noreferrer">
                  {event.sourceLabel} <ArrowUpRight size={16} />
                </a>
              </div>
            </article>
          ))}
        </div>

        <div className="events-archive-note" data-reveal>
          <span>ЕЩЁ БОЛЬШЕ СОБЫТИЙ</span>
          <p>Новые анонсы, фотографии и итоги мероприятий публикуются в официальных информационных каналах ВСК.</p>
          <a href="https://forum-ms.ru/" target="_blank" rel="noreferrer">Сайт форума <ArrowUpRight size={16} /></a>
        </div>
      </section>
    </>
  );
}
