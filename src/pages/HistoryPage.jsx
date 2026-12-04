import { historyProjects, movementGoals } from '../data/siteContent.js';
import './HistoryPage.css';

const historyHeroImage = `${import.meta.env.BASE_URL}history-hero.jpg`;
const achievementsImage = `${import.meta.env.BASE_URL}achievements-2024.jpg`;

export default function HistoryPage() {
  return (
    <>
      <section className="history-intro">
        <div className="history-intro-inner">
          <div className="history-copy" data-reveal>
            <span className="eyebrow">О ДВИЖЕНИИ / ИСТОРИЯ</span>
            <h1>История создания</h1>
            <p>
              Публично-правовая компания «Военно-строительная компания»
              объединяет специалистов, которые работают над проектами
              строительной и социальной инфраструктуры по всей стране.
            </p>
            <p className="history-accent">
              Молодёжное движение помогает новым поколениям специалистов
              знакомиться с профессией и находить своё место в команде.
            </p>
          </div>

          <div className="history-image" data-reveal>
            <img src={historyHeroImage} alt="История и команда ППК «ВСК»" />
          </div>
        </div>
      </section>

      <section className="history-projects section">
        <div className="section-heading" data-reveal>
          <span className="eyebrow">01 / ПРОЕКТЫ</span>
          <h2>Работа, которую видно</h2>
          <p>
            Проекты компании охватывают разные направления — от образовательной
            инфраструктуры до культурных и общественных пространств.
          </p>
        </div>

        <div className="history-project-layout">
          <div className="history-year-card" data-reveal>
            <img src={achievementsImage} alt="Строительный проект ППК «ВСК»" />
            <div className="history-year-overlay">
              <span>ППК «ВСК»</span>
              <strong>2024</strong>
              <p>Год масштабных строительных проектов</p>
            </div>
          </div>

          <div className="history-project-grid">
            {historyProjects.map((project) => (
              <article className="history-project-card" data-reveal key={project.number}>
                <span className="project-number">{project.number}</span>
                <span className="project-place">{project.place}</span>
                <h3>{project.title}</h3>
                <p>{project.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="history-goals">
        <div className="section">
          <div className="section-heading" data-reveal>
            <span className="eyebrow eyebrow-light">02 / ПРИОРИТЕТЫ</span>
            <h2>Цели и задачи</h2>
            <p>Работать с ответственностью, развиваться и создавать возможности для будущих специалистов.</p>
          </div>

          <div className="goals-grid">
            {movementGoals.map((goal) => (
              <article className="goal-card" data-reveal key={goal.number}>
                <span>{goal.number}</span>
                <h3>{goal.title}</h3>
                <p>{goal.text}</p>
              </article>
            ))}
          </div>

          <div className="history-quote" data-reveal>
            <span>НАШ ПОДХОД</span>
            <p>«Только дела. Только факты». За каждым проектом стоят люди, знания и ежедневная работа.</p>
          </div>
        </div>
      </section>
    </>
  );
}
