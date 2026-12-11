import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BadgeCheck, ShieldCheck, Award } from 'lucide-react';
import { services } from '../data.js';
import { px, serviceImages } from '../images.js';

const SECONDS = 5;

// Full-screen opening: service photos fill the background and the strip below picks one.
// Choosing a service stops the rotation; reduced-motion visitors get no automatic changes.
export default function CineHero() {
  const [i, setI] = useState(0);
  const [seen, setSeen] = useState(1); // photos are only fetched once the rotation gets near them
  const [auto, setAuto] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const n = services.length;
  const current = services[i];

  useEffect(() => {
    if (!auto) return;
    const t = setTimeout(() => setI((i + 1) % n), SECONDS * 1000);
    return () => clearTimeout(t);
  }, [auto, i, n]);
  useEffect(() => setSeen((s) => Math.max(s, i + 1)), [i]);

  const pick = (k) => { setSeen(n); setI(k); setAuto(false); };

  return (
    <section className={`chero ${auto ? 'auto' : ''}`} style={{ '--s': `${SECONDS}s` }}>
      <div className="chero-bg" aria-hidden="true">
        {services.map((s, k) => k <= seen && (
          <img key={s.id} className={k === i ? 'on' : ''} src={px(serviceImages[s.id], 1600)}
            srcSet={`${px(serviceImages[s.id], 960)} 960w, ${px(serviceImages[s.id], 1600)} 1600w`} sizes="100vw" alt="" decoding="async" />
        ))}
      </div>

      <div className="container chero-copy">
        <span className="pill-live"><span className="dot" /> Crews available this week</span>
        <h1>Your property, <span className="hl">fully looked after.</span></h1>
        <p>Pest management, landscaping, engineering, valet, events and catering. One trusted partner, one simple invoice, and nothing left for you to chase.</p>
        <div className="chero-cta">
          <Link to="/book" className="btn btn-primary btn-lg">Book a service <ArrowRight size={18} /></Link>
          <Link to={`/book?service=${current.id}`} className="btn btn-ghost btn-lg" aria-label={`Get a quote for ${current.title}`}>Get a free quote</Link>
        </div>
        <div className="chero-checks">
          <span><BadgeCheck size={18} /> Fully insured</span>
          <span><ShieldCheck size={18} /> Background-checked crews</span>
          <span><Award size={18} /> Licensed specialists</span>
        </div>
      </div>

      <div className="container chero-tabs">
        {services.map((s, k) => {
          const Ico = s.icon;
          return (
            <button key={s.id} type="button" aria-pressed={k === i} onClick={() => pick(k)}>
              <i /><Ico size={22} /><span>{s.title}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
