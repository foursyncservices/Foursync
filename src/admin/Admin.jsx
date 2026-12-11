import { useEffect, useState } from 'react';
import { Routes, Route, NavLink, Navigate } from 'react-router-dom';
import { LayoutDashboard, Inbox, Briefcase, FileText, Users, ExternalLink, LogOut } from 'lucide-react';
import { api } from './api.js';
import Overview from './Overview.jsx';
import { Avatar } from './ui.jsx';
import Bookings from './Bookings.jsx';
import Services from './Services.jsx';
import Content from './Content.jsx';
import Team from './Team.jsx';
import './admin.css';

const PAGES = [
  { path: 'overview', label: 'Overview', icon: LayoutDashboard, roles: ['admin', 'bookings'], el: (u) => <Overview user={u} /> },
  { path: 'bookings', label: 'Bookings', icon: Inbox, roles: ['admin', 'bookings'], el: () => <Bookings /> },
  { path: 'services', label: 'Services and prices', icon: Briefcase, roles: ['admin'], el: () => <Services /> },
  { path: 'content', label: 'Website text', icon: FileText, roles: ['admin', 'editor'], el: () => <Content /> },
  { path: 'team', label: 'Team and activity', icon: Users, roles: ['admin'], el: () => <Team /> },
];

const Brand = () => (
  <div className="adm-brand">
    <img src="/brand/foursync-mark.webp" alt="" width="34" height="36" />
    <img src="/brand/foursync-wordmark.webp" alt="FourSync Services" width="140" height="27" />
  </div>
);

function Login({ onDone }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      onDone(await api('/auth/login', 'POST', { email, password }));
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <div className="adm adm-login">
      <form className="adm-panel" onSubmit={submit}>
        <Brand />
        <h1>Welcome back</h1>
        <p className="adm-sub">Sign in to manage bookings and your website.</p>
        <label>Email<input type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <label>Password<input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} /></label>
        {error && <p className="adm-error" role="alert">{error}</p>}
        <button className="adm-btn primary" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
    </div>
  );
}

export default function Admin() {
  const [user, setUser] = useState(undefined); // undefined = still checking

  useEffect(() => {
    document.title = 'Admin – FourSync Services';
    api('/auth/me').then(setUser).catch(() => setUser(null));
  }, []);

  if (user === undefined) return <div className="adm adm-login">Loading…</div>;
  if (!user) return <Login onDone={setUser} />;

  const pages = PAGES.filter((p) => p.roles.includes(user.role));
  const signOut = () => api('/auth/logout', 'POST').finally(() => setUser(null));

  return (
    <div className="adm adm-shell">
      <aside className="adm-side">
        <Brand />
        <nav>
          {pages.map((p) => {
            const Ico = p.icon;
            return <NavLink key={p.path} to={`/admin/${p.path}`}><Ico size={18} />{p.label}</NavLink>;
          })}
        </nav>
        <div className="adm-who">
          <div className="me"><Avatar name={user.name} /><span><b>{user.name}</b><small>{user.role}</small></span></div>
          <a href="/" target="_blank" rel="noreferrer"><ExternalLink size={15} /> View website</a>
          <button type="button" onClick={signOut}><LogOut size={15} /> Sign out</button>
        </div>
      </aside>
      <main className="adm-main">
        <Routes>
          {pages.map((p) => <Route key={p.path} path={p.path} element={p.el(user)} />)}
          <Route path="*" element={<Navigate to={`/admin/${pages[0].path}`} replace />} />
        </Routes>
      </main>
    </div>
  );
}
