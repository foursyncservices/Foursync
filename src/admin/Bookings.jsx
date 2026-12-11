import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Download, RefreshCw, X } from 'lucide-react';
import { api } from './api.js';
import { cap, day, Avatar } from './ui.jsx';

const STATUSES = ['new', 'quoted', 'confirmed', 'done', 'cancelled'];

function Detail({ b, onStatus, onClose }) {
  const [notes, setNotes] = useState([]);
  const [text, setText] = useState('');
  const [error, setError] = useState('');

  const load = () => api(`/admin/bookings/${b.id}/notes`).then(setNotes).catch((e) => setError(e.message));
  useEffect(() => { load(); }, [b.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const esc = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [onClose]);

  const add = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    try {
      await api(`/admin/bookings/${b.id}/notes`, 'POST', { body: text });
      setText('');
      load();
    } catch (err) { setError(err.message); }
  };

  const rows = [
    ['Contact', b.name], ['Phone', <a href={`tel:${b.phone}`}>{b.phone}</a>], ['Email', <a href={`mailto:${b.email}`}>{b.email}</a>],
    ['Site address', b.address], ['Size (sq ft)', b.size], ['How often', b.frequency],
    ['Preferred date', b.preferred_date], ['Preferred time', b.preferred_time], ['Customer notes', b.notes],
  ];

  return (
    <>
    <div className="adm-veil" onClick={onClose} />
    <section className="adm-drawer" role="dialog" aria-label={`Booking from ${b.company}`}>
      <div className="adm-row">
        <h2>#{b.id} {b.company}</h2>
        <button type="button" className="adm-btn" onClick={onClose} aria-label="Close"><X size={16} /></button>
      </div>
      <label>Status
        <select value={b.status} onChange={(e) => onStatus(b, e.target.value)}>
          {STATUSES.map((s) => <option key={s} value={s}>{cap(s)}</option>)}
        </select>
      </label>
      <dl>
        <dt>Services</dt>
        <dd>{b.services.map((s) => <div key={s.id}><b>{s.title}</b>: {s.items.join(', ') || 'not specified'}</div>)}</dd>
        {rows.map(([k, v]) => <div className="adm-pair" key={k}><dt>{k}</dt><dd>{v || '—'}</dd></div>)}
      </dl>
      <h3>Team notes</h3>
      {notes.map((n) => <p key={n.id} className="adm-note">{n.body}<small>{n.author}, {day(n.created_at)}</small></p>)}
      <form onSubmit={add}>
        <textarea aria-label="New note" value={text} maxLength={2000} onChange={(e) => setText(e.target.value)} placeholder="What was said, what happens next" />
        <button className="adm-btn">Add note</button>
      </form>
      {error && <p className="adm-error" role="alert">{error}</p>}
    </section>
    </>
  );
}

export default function Bookings() {
  const [rows, setRows] = useState(null);
  const [params] = useSearchParams();
  const [filter, setFilter] = useState(() => (STATUSES.includes(params.get('status')) ? params.get('status') : ''));
  const [query, setQuery] = useState('');
  const [openId, setOpenId] = useState(() => Number(params.get('open')) || null);
  const [error, setError] = useState('');

  const load = () => api('/admin/bookings').then(setRows).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  const setStatus = async (b, status) => {
    try {
      await api(`/admin/bookings/${b.id}`, 'PATCH', { status });
      load();
    } catch (e) { setError(e.message); }
  };

  const q = query.trim().toLowerCase();
  const shown = (rows || []).filter((b) => (!filter || b.status === filter)
    && (!q || `${b.company} ${b.name} ${b.email} ${b.phone}`.toLowerCase().includes(q)));
  const open = rows?.find((b) => b.id === openId);

  return (
    <>
      <div className="adm-row">
        <h1>Booking requests</h1>
        <a className="adm-btn primary" href="/api/admin/bookings.csv" download><Download size={16} /> Download for Excel</a>
      </div>
      <div className="adm-chips" role="group" aria-label="Status">
        {['', ...STATUSES].map((s) => (
          <button key={s || 'all'} type="button" className={filter === s ? 'on' : ''} aria-pressed={filter === s} onClick={() => setFilter(s)}>
            {s ? cap(s) : 'All'} <em>{(rows || []).filter((b) => !s || b.status === s).length}</em>
          </button>
        ))}
      </div>
      <div className="adm-filters">
        <input type="search" aria-label="Search" placeholder="Search company, name, email or phone" value={query} onChange={(e) => setQuery(e.target.value)} />
        <button type="button" className="adm-btn" onClick={load}><RefreshCw size={15} /> Refresh</button>
      </div>
      {error && <p className="adm-error" role="alert">{error}</p>}
      {open && <Detail key={open.id} b={open} onStatus={setStatus} onClose={() => setOpenId(null)} />}
      <div className="adm-scroll">
        <table>
          <thead><tr><th>Received</th><th>Company</th><th>Services</th><th>Status</th></tr></thead>
          <tbody>
            {shown.map((b) => (
              <tr key={b.id}>
                <td>{day(b.created_at)}</td>
                <td><div className="adm-co"><Avatar name={b.company} /><div><button type="button" className="adm-link" onClick={() => setOpenId(b.id)}>{b.company}</button><small>{b.name}</small></div></div></td>
                <td>{b.services.map((s) => <div key={s.id}>{s.title}{s.items.length > 0 && <small>{s.items.join(', ')}</small>}</div>)}</td>
                <td><span className={`adm-status ${b.status}`}>{cap(b.status)}</span></td>
              </tr>
            ))}
            {rows && !shown.length && <tr><td colSpan="4">{rows.length ? 'Nothing matches.' : 'No booking requests yet.'}</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
