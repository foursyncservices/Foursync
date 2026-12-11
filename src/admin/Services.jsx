import { useEffect, useState } from 'react';
import { api } from './api.js';

const BLANK = { id: null, title: '', tag: '', short: '', items: [], visible: true, price: { type: 'flat', text: 'Quote on request', hint: '' } };

function Editor({ service, onSaved, onCancel }) {
  const [s, setS] = useState({ ...service, itemsText: service.items.join('\n') });
  const [error, setError] = useState('');
  const set = (k) => (e) => setS((o) => ({ ...o, [k]: e.target.value }));
  const setPrice = (k) => (e) => setS((o) => ({ ...o, price: { ...o.price, [k]: e.target.value } }));

  const save = async (e) => {
    e.preventDefault();
    setError('');
    const body = { ...s, items: s.itemsText.split('\n') };
    try {
      if (s.id) await api(`/admin/services/${s.id}`, 'PUT', body);
      else await api('/admin/services', 'POST', body);
      onSaved();
    } catch (err) { setError(err.message); }
  };

  return (
    <form className="adm-panel" onSubmit={save}>
      <h2>{s.id ? `Edit ${service.title}` : 'New service'}</h2>
      <label>Name<input required maxLength={80} value={s.title} onChange={set('title')} /></label>
      <label>Small label on the photo<input maxLength={40} value={s.tag} onChange={set('tag')} /></label>
      <label>Description<textarea required maxLength={400} value={s.short} onChange={set('short')} /></label>
      <label>Sub-categories, one per line<textarea rows={8} value={s.itemsText} onChange={set('itemsText')} /></label>
      <label>Price type
        <select value={s.price.type} onChange={setPrice('type')}>
          <option value="area">Rate per square foot</option>
          <option value="flat">Fixed text or quote on request</option>
        </select>
      </label>
      {s.price.type === 'area' ? (
        <div className="adm-cols">
          <label>Low rate (₹ per sq ft)<input type="number" min="0" step="any" required value={s.price.low ?? ''} onChange={setPrice('low')} /></label>
          <label>High rate (₹ per sq ft)<input type="number" min="0" step="any" required value={s.price.high ?? ''} onChange={setPrice('high')} /></label>
          <label>Minimum charge (₹)<input type="number" min="0" step="any" required value={s.price.min ?? ''} onChange={setPrice('min')} /></label>
        </div>
      ) : (
        <>
          <label>Price shown<input required maxLength={80} value={s.price.text ?? ''} onChange={setPrice('text')} /></label>
          <label>Note under the price<input maxLength={300} value={s.price.hint ?? ''} onChange={setPrice('hint')} /></label>
        </>
      )}
      <label className="adm-check"><input type="checkbox" checked={s.visible} onChange={(e) => setS((o) => ({ ...o, visible: e.target.checked }))} /> Show on website</label>
      {error && <p className="adm-error" role="alert">{error}</p>}
      <button className="adm-btn primary">Publish</button>
      <button type="button" className="adm-btn" onClick={onCancel}>Cancel</button>
    </form>
  );
}

function Discounts({ initial }) {
  const [d, setD] = useState(() => Object.fromEntries(Object.entries(initial).map(([k, v]) => [k, Math.round(v * 100)])));
  const [msg, setMsg] = useState('');
  const save = async (e) => {
    e.preventDefault();
    try {
      await api('/admin/content/discounts', 'PUT', { value: Object.fromEntries(Object.entries(d).map(([k, v]) => [k, Number(v) / 100])) });
      setMsg('Saved.');
    } catch (err) { setMsg(err.message); }
  };
  return (
    <form className="adm-panel" onSubmit={save}>
      <h2>Discounts for regular work</h2>
      <div className="adm-cols">
        {['Monthly', 'Fortnightly', 'Weekly'].map((k) => (
          <label key={k}>{k} (%)<input type="number" min="0" max="90" value={d[k] ?? 0} onChange={(e) => { setD({ ...d, [k]: e.target.value }); setMsg(''); }} /></label>
        ))}
      </div>
      <button className="adm-btn">Save discounts</button> <span role="status">{msg}</span>
    </form>
  );
}

export default function Services() {
  const [site, setSite] = useState(null);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');

  const load = () => api('/admin/site').then(setSite).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  const run = async (fn) => {
    setError('');
    try { await fn(); await load(); } catch (e) { setError(e.message); }
  };
  const move = (i, by) => {
    const ids = site.services.map((s) => s.id);
    [ids[i], ids[i + by]] = [ids[i + by], ids[i]];
    run(() => api('/admin/service-order', 'PUT', { ids }));
  };
  const remove = (s) => {
    if (window.confirm(`Remove "${s.title}" for good? To take it off the website for a while, untick "Show on website" instead.`)) {
      run(() => api(`/admin/services/${s.id}`, 'DELETE'));
    }
  };

  if (!site) return <p>{error || 'Loading…'}</p>;

  return (
    <>
      <div className="adm-row">
        <h1>Services and prices</h1>
        <button type="button" className="adm-btn primary" onClick={() => setEditing(BLANK)}>Add service</button>
      </div>
      {error && <p className="adm-error" role="alert">{error}</p>}
      {editing && <Editor key={editing.id || 'new'} service={editing} onCancel={() => setEditing(null)} onSaved={() => { setEditing(null); load(); }} />}
      <div className="adm-scroll">
        <table>
          <thead><tr><th>Service</th><th>Price</th><th>On website</th><th>Order</th><th /></tr></thead>
          <tbody>
            {site.services.map((s, i) => (
              <tr key={s.id}>
                <td><button type="button" className="adm-link" onClick={() => setEditing(s)}>{s.title}</button><small>{s.items.length} sub-categories</small></td>
                <td>{s.price.type === 'area' ? `₹${s.price.low}–${s.price.high} per sq ft, min ₹${s.price.min}` : s.price.text}</td>
                <td>{s.visible ? 'Yes' : 'Hidden'}</td>
                <td>
                  <button type="button" className="adm-btn" disabled={i === 0} onClick={() => move(i, -1)} aria-label={`Move ${s.title} up`}>↑</button>
                  <button type="button" className="adm-btn" disabled={i === site.services.length - 1} onClick={() => move(i, 1)} aria-label={`Move ${s.title} down`}>↓</button>
                </td>
                <td><button type="button" className="adm-link danger" onClick={() => remove(s)}>Remove</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Discounts initial={site.discounts} />
    </>
  );
}
