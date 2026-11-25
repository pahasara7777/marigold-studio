import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { animate, useInView } from 'motion/react';
import { ArrowRight, ArrowUp, Award, Clock, Gift, HeartHandshake, MapPin, Phone, Quote, Scissors, ShieldCheck, Sparkles, Star, Truck, X } from 'lucide-react';
import { AnimatedSection, Item, ScrollReveal } from '../common/Animated.jsx';
import { Button } from '../ui/Button.jsx';
import { fmtMoney } from '../../utils/format.js';
import { useToast } from '../../contexts/ToastContext.jsx';

const Wrap = ({ children, className = '' }) => <section className={`mx-auto max-w-7xl px-4 py-12 sm:px-6 ${className}`}>{children}</section>;
const Head = ({ title, sub }) => <ScrollReveal className="mb-10 flex flex-col gap-1 border-b border-sage-300 pb-5 sm:flex-row sm:items-end sm:justify-between"><h2 className="text-4xl">{title}</h2>{sub && <p className="eyebrow">{sub}</p>}</ScrollReveal>;

/* 1. Announcement bar (dismissible, remembered per session) */
export function AnnouncementBar() {
  const [open, setOpen] = useState(() => { try { return !sessionStorage.getItem('annc'); } catch { return true; } });
  if (!open) return null;
  const close = () => { setOpen(false); try { sessionStorage.setItem('annc', '1'); } catch { /* storage unavailable */ } };
  return (
    <div className="relative bg-tomato px-10 py-2 text-center text-sm font-semibold text-off">
      Free shipping on orders over $60 · New clients get 10% off their first visit
      <button onClick={close} aria-label="Dismiss announcement" className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-1 hover:bg-white/20"><X size={16} /></button>
    </div>
  );
}

/* 2. Back-to-top button */
export function BackToTop() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const on = () => setShow(window.scrollY > 600);
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  if (!show) return null;
  return <button onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} aria-label="Back to top" className="fixed bottom-5 right-5 z-30 grid h-11 w-11 place-items-center rounded-full bg-ink text-off shadow-pop hover:bg-tomato"><ArrowUp size={18} /></button>;
}

/* 3. Brand / promise marquee */
export function Marquee() {
  const words = ['Salon-grade', 'Cruelty-free', 'Stylist tested', 'Fast delivery', 'Easy returns', 'Book online'];
  return (
    <div className="overflow-hidden bg-ink py-4 text-off" aria-hidden="true">
      <div className="flex w-max animate-[marquee_28s_linear_infinite] gap-10 font-display text-xl italic">
        {[...words, ...words, ...words, ...words].map((w, i) => <span key={i} className="flex items-center gap-10">{w}<Sparkles size={16} /></span>)}
      </div>
    </div>
  );
}

/* 4. Animated stats counters */
function Count({ to, suffix = '' }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true });
  const [n, setN] = useState(0);
  useEffect(() => { if (inView) { const c = animate(0, to, { duration: 1.6, onUpdate: (v) => setN(Math.round(v)) }); return () => c.stop(); } }, [inView, to]);
  return <span ref={ref}>{n.toLocaleString()}{suffix}</span>;
}
export const Stats = () => (
  <div className="bg-ink text-off"><AnimatedSection className="mx-auto grid max-w-7xl grid-cols-2 gap-6 px-4 py-12 text-center sm:px-6 md:grid-cols-4">
    {[[12000, '+', 'Happy clients'], [350, '+', 'Salon products'], [15, '', 'Expert stylists'], [9, '', 'Years of care']].map(([n, s, l]) => (
      <Item key={l}><p className="font-display text-4xl font-extrabold text-sage sm:text-5xl"><Count to={n} suffix={s} /></p><p className="mt-1 text-sm text-sage-300">{l}</p></Item>
    ))}
  </AnimatedSection></div>
);

/* 5. How it works */
export const HowItWorks = () => (
  <Wrap>
    <Head title="How it works" sub="From shelf to salon chair in three steps" />
    <AnimatedSection className="grid gap-4 md:grid-cols-3">
      {[['1', 'Pick your products', 'Browse by hair, skin or nails, or ask a stylist.'], ['2', 'Check out securely', 'Fast checkout with tracked, free shipping over $60.'], ['3', 'Book a visit', 'Choose a service, a stylist and a time that suits you.']].map(([n, t, s]) => (
        <Item key={n} className="relative rounded-[var(--radius-lg)] border border-sage-300 bg-white/50 p-6"><span className="mb-3 grid h-10 w-10 place-items-center rounded-full bg-tomato font-display font-extrabold text-off">{n}</span><h3 className="text-lg font-bold">{t}</h3><p className="text-sm text-muted">{s}</p></Item>
      ))}
    </AnimatedSection>
  </Wrap>
);

/* 6. Why choose us */
export const WhyUs = () => (
  <Wrap>
    <Head title="Why Marigold Studio" />
    <AnimatedSection className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {[[Award, 'Award-winning team', 'Trained stylists with years of experience.'], [ShieldCheck, 'Safe formulas', 'Cruelty-free and carefully vetted ingredients.'], [HeartHandshake, 'Personal advice', 'Routines built around your hair and skin.'], [Truck, 'Tracked delivery', 'Know exactly when your order arrives.']].map(([I, t, s]) => (
        <Item key={t} className="rounded-[var(--radius-lg)] bg-sage-100 p-6"><I className="mb-3 text-sage-700" size={26} /><h3 className="font-bold">{t}</h3><p className="text-sm text-muted">{s}</p></Item>
      ))}
    </AnimatedSection>
  </Wrap>
);

/* 7. Offer banner with live countdown to month end */
export function OfferBanner() {
  const [left, setLeft] = useState(0);
  useEffect(() => {
    const tick = () => { const d = new Date(); setLeft(new Date(d.getFullYear(), d.getMonth() + 1, 1) - d); };
    tick(); const id = setInterval(tick, 1000); return () => clearInterval(id);
  }, []);
  const p = (n) => String(Math.floor(n)).padStart(2, '0');
  const parts = [['Days', left / 864e5], ['Hrs', (left / 36e5) % 24], ['Min', (left / 6e4) % 60], ['Sec', (left / 1e3) % 60]];
  return (
    <Wrap>
      <ScrollReveal className="flex flex-col items-center justify-between gap-6 rounded-[var(--radius-lg)] bg-tomato p-8 text-off md:flex-row">
        <div><p className="text-sm font-bold uppercase tracking-widest">Monthly offer</p><h2 className="text-3xl font-extrabold">Save 15% on any hair treatment</h2><p className="text-off/90">Ends when the month does.</p></div>
        <div className="flex gap-3">{parts.map(([l, v]) => <div key={l} className="grid h-16 w-16 place-items-center rounded-[var(--radius-md)] bg-ink text-center"><div><p className="font-display text-xl font-extrabold leading-none">{p(v)}</p><p className="text-[10px] uppercase text-sage-300">{l}</p></div></div>)}</div>
      </ScrollReveal>
    </Wrap>
  );
}
