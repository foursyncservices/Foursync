// Replaces the built-in website content with what is saved in the admin panel.
// If the API is not reachable, the content written in data.js, pricing.js and config.js is used.
import { Sparkles } from 'lucide-react';
import { services, faqs, testimonials, stats } from './data.js';
import { pricing, frequencies } from './pricing.js';
import { config } from './config.js';
import { serviceImages, photos } from './images.js';

export const live = { api: false };

const fill = (target, rows) => target.splice(0, target.length, ...rows);

export async function loadSite() {
  try {
    const res = await fetch('/api/site', { signal: AbortSignal.timeout(4000) });
    if (!res.ok || !res.headers.get('content-type')?.includes('json')) return;
    const site = await res.json();
    if (!site.services?.length) return;

    const icons = Object.fromEntries(services.map((s) => [s.id, s.icon]));
    fill(services, site.services.map((s) => ({ ...s, icon: icons[s.id] || Sparkles })));
    site.services.forEach((s) => {
      pricing[s.id] = s.price;
      serviceImages[s.id] ||= photos.office; // new services share one photo until uploads exist
    });
    Object.assign(config, site.contact);
    fill(faqs, site.faqs);
    fill(testimonials, site.testimonials);
    fill(stats, site.stats);
    frequencies.forEach((f) => { f.discount = site.discounts[f.id] ?? f.discount; });
    live.api = true;
  } catch {
    // keep the built-in content
  }
}
