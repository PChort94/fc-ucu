import { Link } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { Emblem } from '../components/Emblem';

const COMING = [
  { icon: '📅', title: 'Календар', text: 'Дні народження, тренування, ігри та події клубу' },
  { icon: '✅', title: 'Буду / не буду', text: 'Відмітка присутності на найближчих подіях' },
  { icon: '🛍️', title: 'Пакетоносці', text: 'Хто приносить пакет зі смаколиками, з нагадуваннями' },
  { icon: '📊', title: 'Статистика', text: 'Голи, асисти, сухі матчі, картки, відвідуваність' },
  { icon: '🐝', title: 'Джміль матчу', text: 'Голосування за кращого гравця й рейтинг сезону' },
  { icon: '🏆', title: 'Таблиця сезону', text: 'Результати й турнірна таблиця ліги' },
];

export function HomePage() {
  const { me, settings } = useAuth();
  return (
    <div className="stack">
      <section className="hero">
        <Emblem size={72} />
        <div>
          <p className="muted small">Привіт,</p>
          <h1>{me?.first_name || 'друже'}!</h1>
          <p className="muted">{settings.team_name} · футзальний клуб</p>
        </div>
      </section>

      <Link to="/team" className="card card-link">
        <h3>👥 Склад команди</h3>
        <p className="muted">Усі учасники клубу та їхні ролі</p>
      </Link>

      <h2 className="section-title">Незабаром</h2>
      <div className="grid">
        {COMING.map((c) => (
          <div className="card soon" key={c.title}>
            <div className="soon-icon">{c.icon}</div>
            <h4>{c.title}</h4>
            <p className="muted small">{c.text}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
