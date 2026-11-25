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

/* 8. Services showcase: photo per service, matched by category (names come from the API) */
const svcImg = {
  'Signature Cut & Blow-dry': 'svc-cut.jpg', 'Full Colour': 'svc-colour.jpg', Balayage: 'svc-balayage.jpg', 'Keratin Smoothing': 'svc-keratin.jpg',
  'Hydra Facial': 'svc-facial.jpg', 'Gel Manicure': 'svc-manicure.jpg', 'Aroma Massage': 'svc-massage.jpg',
  Hair: 'svc-cut.jpg', Colour: 'svc-colour.jpg', Skin: 'svc-facial.jpg', Nails: 'svc-manicure.jpg', Spa: 'svc-massage.jpg',
};
export const ServiceShowcase = ({ services }) => services.length === 0 ? null : (
  <Wrap>
    <Head title="Our services" sub="Book a visit with one of our stylists" />
    <AnimatedSection className="grid grid-cols-2 gap-4 md:grid-cols-4">
      {services.slice(0, 8).map((s) => (
        <Item key={s._id}><Link to="/book" className="group block overflow-hidden rounded-[var(--radius-lg)] border border-sage-300 bg-white/50 shadow-card">
          <div className="aspect-[4/5] overflow-hidden"><img src={`/images/${svcImg[s.name] || svcImg[s.category] || 'n18.jpg'}`} alt={s.name} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" /></div>
          <div className="p-4"><h3 className="font-bold leading-tight">{s.name}</h3><p className="text-sm text-muted">{s.durationMin} min · from {fmtMoney(s.price)}</p></div>
        </Link></Item>
      ))}
    </AnimatedSection>
  </Wrap>
);

/* Team (placeholder names and roles: replace with your real staff and photos) */
export const Team = () => (
  <Wrap>
    <Head title="Meet our stylists" sub="The people behind the chair" />
    <AnimatedSection className="grid grid-cols-2 gap-4 md:grid-cols-4">
      {[['Amara', 'Colour specialist', 'team-1.jpg'], ['Dev', 'Cut & styling', 'team-2.jpg'], ['Lena', 'Skin therapist', 'team-3.jpg'], ['Noor', 'Nail artist', 'team-4.jpg']].map(([n, r, img]) => (
        <Item key={n} className="overflow-hidden rounded-[var(--radius-lg)] border border-sage-300 bg-white/50 shadow-card"><img src={`/images/${img}`} alt={`${n}, ${r}`} loading="lazy" className="aspect-square w-full object-cover" /><div className="p-4"><h3 className="font-bold">{n}</h3><p className="text-sm text-muted">{r}</p></div></Item>
      ))}
    </AnimatedSection>
  </Wrap>
);

/* 9. Testimonials carousel (auto-advancing, pauses on hover) */
const reviews = [['Priya D.', 'The skin routine they put together cleared things up in a month. Love this place.', 'reviews-1.jpg'], ['Sofia M.', 'My hair has never felt this healthy. The stylist recommended exactly what I needed.', 'reviews-2.jpg'], ['Elena R.', 'Booking was effortless and the products arrived in two days. Highly recommend.', 'reviews-3.jpg']];
export function Testimonials() {
  const [i, setI] = useState(0);
  const [hover, setHover] = useState(false);
  useEffect(() => { if (hover) return; const id = setInterval(() => setI((x) => (x + 1) % reviews.length), 5000); return () => clearInterval(id); }, [hover]);
  const [name, text, avatar] = reviews[i];
  return (
    <Wrap>
      <Head title="Loved by our clients" />
      <div onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)} className="mx-auto max-w-2xl rounded-[var(--radius-lg)] bg-sage-100 p-8 text-center" aria-live="polite">
        <img src={`/images/${avatar}`} alt={name} className="mx-auto mb-3 h-16 w-16 rounded-full object-cover ring-2 ring-tomato" />
        <p className="text-xl font-medium">{text}</p>
        <div className="mt-3 flex justify-center text-tomato">{Array.from({ length: 5 }, (_, k) => <Star key={k} size={16} className="fill-current" />)}</div>
        <p className="mt-1 text-sm font-bold">{name}</p>
        <div className="mt-4 flex justify-center gap-2">{reviews.map((_, k) => <button key={k} onClick={() => setI(k)} aria-label={`Review ${k + 1}`} className={`h-2.5 rounded-full transition-all ${k === i ? 'w-6 bg-tomato' : 'w-2.5 bg-sage-300'}`} />)}</div>
      </div>
    </Wrap>
  );
}

/* 10. Gallery */
const shots = [['n18.jpg', 'Product wall in the studio', 'row-span-2'], ['n13.jpg', 'Our signature care trio', ''], ['l1.jpg', 'Blow-dry at the chair', 'row-span-2'], ['n15.jpg', 'Shampoo ritual at the basin', 'row-span-2'], ['n12.jpg', 'Soft waves after a colour visit', 'row-span-2'], ['n19.jpg', 'Gel manicure in rose clay', ''], ['l8.jpg', 'Shelves of salon products', ''], ['n14.jpg', 'Finishing oil treatment', '']];
export const Gallery = () => (
  <Wrap>
    <Head title="Inside the studio" sub="A look at our work and space" />
    <AnimatedSection className="grid auto-rows-[10rem] grid-cols-2 gap-3 md:auto-rows-[13rem] md:grid-cols-4">
      {shots.map(([img, alt, span]) => (
        <Item key={img} className={`overflow-hidden rounded-[var(--radius-md)] ${span}`}><img src={`/images/${img}`} alt={alt} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 hover:scale-[1.04]" /></Item>
      ))}
    </AnimatedSection>
  </Wrap>
);

/* 11. Gift card CTA */
export const GiftCta = () => (
  <Wrap>
    <ScrollReveal className="grid overflow-hidden rounded-[var(--radius-lg)] border border-sage-300 bg-white/50 md:grid-cols-2">
      <img src="/images/gift-box.jpg" alt="Studio gift box with a serum, oil and jar, dried orange and eucalyptus" loading="lazy" className="h-full min-h-56 w-full object-cover" />
      <div className="flex flex-col items-start justify-center gap-4 p-8 sm:p-12">
        <Gift size={32} className="text-tomato" /><h2 className="text-3xl font-extrabold">Give the gift of self-care</h2>
        <p className="max-w-md text-muted">Studio gift cards work for any service or product. Ask in store or book a visit and mention a gift.</p>
        <Link to="/shop?category=Gifts"><Button>Shop gift boxes <ArrowRight size={16} /></Button></Link>
      </div>
    </ScrollReveal>
  </Wrap>
);

/* 12. FAQ accordion */
export const Faq = () => (
  <Wrap className="max-w-3xl">
    <Head title="Questions, answered" />
    <div className="space-y-2">
      {[['How long does delivery take?', 'Most orders arrive in 2–4 working days, and shipping is free over $60.'], ['Can I return a product?', 'Yes, unopened products can be returned within 30 days.'], ['How do I book a service?', 'Use Book a service, choose your service, stylist and time, and confirm.'], ['Can I cancel or move my booking?', 'Yes, from your account page up to 24 hours before your slot.']].map(([q, a]) => (
        <details key={q} className="group rounded-[var(--radius-md)] border border-sage-300 bg-white/50 p-4 open:bg-sage-50"><summary className="flex cursor-pointer list-none items-center justify-between font-bold">{q}<span className="text-xl transition-transform group-open:rotate-45" aria-hidden="true">+</span></summary><p className="mt-2 text-sm text-muted">{a}</p></details>
      ))}
    </div>
  </Wrap>
);

/* 13. Opening hours + contact */
export const Visit = () => (
  <Wrap>
    <Head title="Visit the studio" />
    <ScrollReveal className="mb-4"><img src="/images/about-studio.jpg" alt="Our sunlit studio with round mirrors and tan chairs" loading="lazy" className="aspect-[21/9] w-full rounded-[var(--radius-lg)] object-cover" /></ScrollReveal>
    <AnimatedSection className="grid gap-4 md:grid-cols-3">
      <Item className="rounded-[var(--radius-lg)] bg-sage-100 p-6"><Clock className="mb-2 text-sage-700" /><h3 className="font-bold">Opening hours</h3><ul className="mt-2 text-sm text-muted"><li>Mon–Fri: 9am – 7pm</li><li>Saturday: 9am – 5pm</li><li>Sunday: closed</li></ul></Item>
      <Item className="rounded-[var(--radius-lg)] bg-sage-100 p-6"><MapPin className="mb-2 text-sage-700" /><h3 className="font-bold">Find us</h3><p className="mt-2 text-sm text-muted">12 Marigold Lane<br />Your City, 10001</p></Item>
      <Item className="rounded-[var(--radius-lg)] bg-sage-100 p-6"><Phone className="mb-2 text-sage-700" /><h3 className="font-bold">Get in touch</h3><p className="mt-2 text-sm text-muted">hello@marigold.studio<br />(555) 010-2030</p></Item>
    </AnimatedSection>
  </Wrap>
);

/* 14. Newsletter signup (frontend-only until a mailing endpoint exists) */
export function Newsletter() {
  const toast = useToast();
  const [email, setEmail] = useState('');
  const submit = (e) => { e.preventDefault(); toast.success('Thanks for subscribing!'); setEmail(''); };
  return (
    <Wrap>
      <ScrollReveal className="rounded-[var(--radius-lg)] bg-ink p-8 text-center text-off sm:p-12">
        <Scissors className="mx-auto mb-3 text-sage" /><h2 className="text-3xl font-extrabold">Stay in the loop</h2><p className="mt-1 text-sage-300">Tips, offers and new arrivals. No spam.</p>
        <form onSubmit={submit} className="mx-auto mt-6 flex max-w-md flex-col gap-2 sm:flex-row">
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" aria-label="Email address" className="h-11 flex-1 rounded-[var(--radius-md)] px-4 text-ink" />
          <Button type="submit" variant="sage">Subscribe</Button>
        </form>
      </ScrollReveal>
    </Wrap>
  );
}
