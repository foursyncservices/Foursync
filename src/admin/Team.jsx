import { useEffect, useState } from 'react';
import { api } from './api.js';

const BLANK = { name: '', email: '', role: 'bookings', password: '' };

export default function Team() {
  const [users, setUsers] = useState([]);
  const [activity, setActivity] = useState([]);
  const [v, setV] = useState(BLANK);
  const [reset, setReset] = useState(null); // { id, name, password }
  const [msg, setMsg] = useState('');

  const load = () => Promise.all([api('/admin/users').then(setUsers), api('/admin/activity').then(setActivity)]).catch((e) => setMsg(e.message));
  useEffect(() => { load(); }, []);

  const run = async (fn, done) => {
    setMsg('');
    try { await fn(); setMsg(done); await load(); } catch (e) { setMsg(e.message); }
  };
  const set = (k) => (e) => setV({ ...v, [k]: e.target.value });

  return (
    <>
      <h1>Team and activity</h1>
      <p role="status">{msg}</p>
      <div className="adm-scroll">
        <table>
          <thead><tr><th>Name</th><th>Email</th><th>Role</th><th /></tr></thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td>{u.name}</td><td>{u.email}</td><td>{u.role}</td>
                <td>
                  <button type="button" className="adm-link" onClick={() => setReset({ id: u.id, name: u.name, password: '' })}>Reset password</button>{' '}
                  <button type="button" className="adm-link danger" onClick={() => window.confirm(`Remove ${u.name}'s sign-in?`) && run(() => api(`/admin/users/${u.id}`, 'DELETE'), 'Removed.')}>Remove</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {reset && (
        <form className="adm-panel" onSubmit={(e) => { e.preventDefault(); run(async () => { await api(`/admin/users/${reset.id}/password`, 'PUT', { password: reset.password }); setReset(null); }, 'Password changed.'); }}>
          <h2>New password for {reset.name}</h2>
          <label>Password, at least 10 characters<input type="password" autoComplete="new-password" minLength={10} required value={reset.password} onChange={(e) => setReset({ ...reset, password: e.target.value })} /></label>
          <button className="adm-btn primary">Change password</button>
          <button type="button" className="adm-btn" onClick={() => setReset(null)}>Cancel</button>
        </form>
      )}

      <form className="adm-panel" onSubmit={(e) => { e.preventDefault(); run(async () => { await api('/admin/users', 'POST', v); setV(BLANK); }, 'Sign-in added.'); }}>
        <h2>Add a person</h2>
        <label>Name<input required value={v.name} onChange={set('name')} /></label>
        <label>Email<input type="email" required autoComplete="off" value={v.email} onChange={set('email')} /></label>
        <label>Role
          <select value={v.role} onChange={set('role')}>
            <option value="bookings">Bookings: booking requests only</option>
            <option value="editor">Editor: website text</option>
            <option value="admin">Admin: everything</option>
          </select>
        </label>
        <label>First password, at least 10 characters<input type="password" autoComplete="new-password" minLength={10} required value={v.password} onChange={set('password')} /></label>
        <button className="adm-btn primary">Add sign-in</button>
      </form>

      <h2>Recent changes</h2>
      <div className="adm-scroll">
        <table>
          <tbody>
            {activity.map((a) => <tr key={a.id}><td>{new Date(a.at).toLocaleString('en-IN')}</td><td>{a.who}</td><td>{a.action}</td></tr>)}
            {!activity.length && <tr><td>No changes yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
