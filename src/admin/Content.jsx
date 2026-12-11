import { useEffect, useState } from 'react';
import { api } from './api.js';

const CONTACT = [
  ['phone', 'Phone number (as shown)'], ['phoneLink', 'Phone number for dialling, no spaces'], ['email', 'Email'],
  ['address', 'Address'], ['hours', 'Opening hours'], ['offer', 'Offer in the top bar (leave empty to hide)'],
];
const LISTS = [
  { key: 'faqs', title: 'Questions and answers', fields: [['q', 'Question'], ['a', 'Answer', true]] },
  { key: 'testimonials', title: 'Client comments', fields: [['quote', 'Comment', true], ['name', 'Name'], ['role', 'Role and company']] },
  { key: 'stats', title: 'Figures', fields: [['value', 'Figure'], ['label', 'What it counts']] },
];

function useSave(key, value) {
  const [msg, setMsg] = useState('');
  const save = async (e) => {
    e.preventDefault();
    setMsg('Saving…');
    try {
      await api(`/admin/content/${key}`, 'PUT', { value });
      setMsg('Published.');
    } catch (err) { setMsg(err.message); }
  };
  return [msg, save, () => setMsg('')];
}

function Contact({ initial }) {
  const [v, setV] = useState(initial);
  const [msg, save, clear] = useSave('contact', v);
  return (
    <form className="adm-panel" onSubmit={save}>
      <h2>Contact details and offer</h2>
      {CONTACT.map(([k, label]) => (
        <label key={k}>{label}<input required={k !== 'offer'} maxLength={200} value={v[k] || ''} onChange={(e) => { setV({ ...v, [k]: e.target.value }); clear(); }} /></label>
      ))}
      <button className="adm-btn primary">Publish</button> <span role="status">{msg}</span>
    </form>
  );
}

function List({ section, initial }) {
  const [rows, setRows] = useState(() => initial.map((r, i) => ({ ...r, _k: i })));
  const [msg, save, clear] = useSave(section.key, rows);
  const change = (next) => { setRows(next); clear(); };

  return (
    <form className="adm-panel" onSubmit={save}>
      <h2>{section.title}</h2>
      {rows.map((r, i) => (
        <fieldset key={r._k}>
          {section.fields.map(([k, label, long]) => {
            const props = { required: k !== 'role', value: r[k] || '', onChange: (e) => change(rows.map((x, j) => (j === i ? { ...x, [k]: e.target.value } : x))) };
            return <label key={k}>{label}{long ? <textarea {...props} /> : <input {...props} />}</label>;
          })}
          <button type="button" className="adm-link danger" onClick={() => change(rows.filter((_, j) => j !== i))}>Remove</button>
        </fieldset>
      ))}
      <button type="button" className="adm-btn" onClick={() => change([...rows, { _k: Date.now() }])}>Add another</button>
      <button className="adm-btn primary">Publish</button> <span role="status">{msg}</span>
    </form>
  );
}

export default function Content() {
  const [site, setSite] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { api('/admin/site').then(setSite).catch((e) => setError(e.message)); }, []);

  if (!site) return <p>{error || 'Loading…'}</p>;
  return (
    <>
      <h1>Website text</h1>
      <Contact initial={site.contact} />
      {LISTS.map((l) => <List key={l.key} section={l} initial={site[l.key]} />)}
    </>
  );
}
