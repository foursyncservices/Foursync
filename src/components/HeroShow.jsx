import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { services } from '../data.js';
import { px, photos, serviceImages } from '../images.js';

// Hero photos that cross-fade through the team and each service.
// Choosing a dot stops the rotation; reduced-motion visitors get no automatic changes.
export default function HeroShow() {
  const slides = [
    { id: 'team', title: 'One team for your property', photo: photos.hero },
    ...services.map((s) => ({ id: s.id, title: s.title, photo: serviceImages[s.id] })),
  ];
  const [i, setI] = useState(0);
  const [auto, setAuto] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const n = slides.length;

  useEffect(() => {
    if (!auto) return;
    const t = setInterval(() => setI((x) => (x + 1) % n), 3500);
    return () => clearInterval(t);
  }, [auto, n]);

  return (
    <div className={`show ${auto ? 'auto' : ''}`}>
      {slides.map((s, k) => (
        // only the current and next photos are fetched until the rotation reaches the others
        (k <= i + 1 || i === n - 1) && (
          <img key={s.id} className={k === i ? 'on' : ''} src={px(s.photo, 1100)} alt={k === i ? s.title : ''} decoding="async" />
        )
      ))}
      <div className="show-bar">
        <b key={slides[i].id}>{slides[i].title}</b>
        <Link to={i ? `/book?service=${slides[i].id}` : '/book'}>Book now →</Link>
        <div className="show-dots">
          {slides.map((s, k) => (
            <button key={s.id} type="button" aria-label={`Show ${s.title}`} aria-pressed={k === i} onClick={() => { setI(k); setAuto(false); }} />
          ))}
        </div>
      </div>
    </div>
  );
}
