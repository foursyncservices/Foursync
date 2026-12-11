import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Inbox, Send, CalendarCheck, CircleCheckBig, ArrowRight } from 'lucide-react';
import { api } from './api.js';
import { day, cap, Avatar } from './ui.jsx';

const TILES = [
  ['new', 'New, waiting for you', Inbox],
  ['quoted', 'Quote sent', Send],
  ['confirmed', 'Confirmed', CalendarCheck],
  ['done', 'Completed', CircleCheckBig],
];

export default function Overview({ user }) {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { api('/admin/bookings').then(setRows).catch((e) => setError(e.message)); }, []);

  if (!rows) return <p>{error || 'Loading…'}</p>;

  const count = (s) => rows.filter((b) => b.status === s).length;
  const byService = Object.entries(rows.flatMap((b) => b.services).reduce((m, s) => ({ ...m, [s.title]: (m[s.title] || 0) + 1 }), {}))
    .sort((a, b) => b[1] - a[1]);
  const top = byService[0]?.[1] || 1;
  const hour = new Date().getHours();

  return (
    <>
      <h1>{hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'}, {user.name.split(' ')[0]}</h1>
      <p className="adm-sub">{count('new') ? `${count('new')} new request${count('new') > 1 ? 's' : ''} to follow up.` : 'No new requests to follow up.'}</p>

      <div className="adm-tiles">
        {TILES.map(([status, label, Ico]) => (
          <Link key={status} to={`/admin/bookings?status=${status}`} className={`adm-tile ${status}`}>
            <span className="ic"><Ico size={22} /></span>
            <b>{count(status)}</b>
            <span>{label}</span>
          </Link>
        ))}
      </div>

      <div className="adm-two">
        <section className="adm-panel">
          <div className="adm-row"><h2>Latest requests</h2><Link className="adm-more" to="/admin/bookings">See all <ArrowRight size={15} /></Link></div>
          {rows.slice(0, 5).map((b) => (
            <Link key={b.id} to={`/admin/bookings?open=${b.id}`} className="adm-item">
              <Avatar name={b.company} />
              <span><b>{b.company}</b><small>{b.services.map((s) => s.title).join(', ')} · {day(b.created_at)}</small></span>
              <span className={`adm-status ${b.status}`}>{cap(b.status)}</span>
            </Link>
          ))}
          {!rows.length && <p>No booking requests yet. They appear here when a customer uses the website form.</p>}
        </section>
        <section className="adm-panel">
          <h2>Most requested</h2>
          {byService.map(([title, n]) => (
            <div className="adm-bar" key={title}>
              <div><span>{title}</span><b>{n}</b></div>
              <i style={{ width: `${(n / top) * 100}%` }} />
            </div>
          ))}
          {!byService.length && <p>Nothing to show yet.</p>}
        </section>
      </div>
    </>
  );
}
