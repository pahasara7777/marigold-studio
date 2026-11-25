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
