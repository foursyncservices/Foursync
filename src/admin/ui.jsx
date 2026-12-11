export const cap = (s) => s[0].toUpperCase() + s.slice(1);
export const day = (d) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

export function Avatar({ name }) {
  const letters = name.split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  return <span className="adm-avatar" aria-hidden="true">{letters}</span>;
}
