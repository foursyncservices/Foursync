import { useEffect } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import Header from './components/Header.jsx';
import Footer from './components/Footer.jsx';
import BookFab from './components/BookFab.jsx';
import WhatsApp from './components/WhatsApp.jsx';
import { ScrollProgress } from './components/Effects.jsx';
import { SmoothScroll, HeadingReveals, scrollTop } from './components/Motion.jsx';
import Home from './pages/Home.jsx';
import Services from './pages/Services.jsx';
import About from './pages/About.jsx';
import Contact from './pages/Contact.jsx';
import Book from './pages/Book.jsx';
import ThankYou from './pages/ThankYou.jsx';
import { Privacy, Terms } from './pages/Legal.jsx';

const TITLES = {
  '/': 'FourSync Services – Pest Management, Landscaping, MEP, Valet, Events & Catering',
  '/services': 'Services – FourSync Services',
  '/about': 'About – FourSync Services',
  '/contact': 'Contact – FourSync Services',
  '/book': 'Book a Service – FourSync Services',
  '/thanks': 'Request received – FourSync Services',
  '/privacy': 'Privacy Policy – FourSync Services',
  '/terms': 'Terms of Use – FourSync Services',
};

export default function App() {
  const { pathname } = useLocation();

  useEffect(() => {
    scrollTop();
    document.title = TITLES[pathname] || TITLES['/'];
  }, [pathname]);

  return (
    <>
      <SmoothScroll />
      <ScrollProgress />
      <Header />
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/services" element={<Services />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/book" element={<Book />} />
          <Route path="/thanks" element={<ThankYou />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/terms" element={<Terms />} />
          <Route path="*" element={<Home />} />
        </Routes>
      </main>
      <Footer />
      <BookFab />
      <WhatsApp />
      <HeadingReveals routeKey={pathname} />
    </>
  );
}
