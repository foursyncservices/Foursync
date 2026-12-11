import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { CalendarCheck } from 'lucide-react';

// Desktop "Book now" button that appears after scrolling. Phones already have a fixed one.
export default function BookFab() {
  const { pathname } = useLocation();
  const [on, setOn] = useState(false);

  useEffect(() => {
    const check = () => setOn(window.scrollY > 600);
    check();
    window.addEventListener('scroll', check, { passive: true });
    return () => window.removeEventListener('scroll', check);
  }, [pathname]);

  if (pathname === '/book' || pathname === '/thanks') return null;
  return (
    <div className={`fab ${on ? 'on' : ''}`}>
      <Link to="/book" className="btn btn-primary btn-lg"><CalendarCheck size={18} /> Book now</Link>
    </div>
  );
}
