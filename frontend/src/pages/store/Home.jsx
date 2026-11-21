import { Link } from 'react-router-dom';
import { motion, useScroll, useTransform, useReducedMotion } from 'motion/react';
import { ArrowRight, CalendarCheck, Leaf, Truck } from 'lucide-react';
import { productApi, serviceApi } from '../../services/index.js';
import { useApi } from '../../hooks/useApi.js';
import { ProductCard, ProductSkeleton } from '../../components/common/ProductCard.jsx';
import { AnimatedSection, Item, PageTransition, ScrollReveal } from '../../components/common/Animated.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { ErrorState } from '../../components/ui/Feedback.jsx';
import { headline } from '../../animations/variants.js';
import { fmtMoney } from '../../utils/format.js';

const Words = ({ text, offset = 0 }) => text.split(' ').map((w, i) => (
  <span key={i} className="mr-[0.25em] inline-block overflow-hidden align-bottom"><motion.span custom={i + offset} variants={headline} initial="hidden" animate="show" className="inline-block">{w}</motion.span></span>
));

export default function Home() {
  const reduce = useReducedMotion();
  const { scrollY } = useScroll();
  const y = useTransform(scrollY, [0, 600], [0, reduce ? 0 : 60]);
  const feat = useApi(() => productApi.list({ featured: 'true', limit: 4 }), []);
  const fresh = useApi(() => productApi.list({ sort: '-createdAt', limit: 4 }), []);
  const svc = useApi(() => serviceApi.list(), []);

  return (
    <PageTransition>
      <section className="relative overflow-hidden border-b border-sage-300 bg-sage-100">
        <div aria-hidden="true" className="floaty absolute -right-24 -top-24 h-96 w-96 rounded-full bg-sage/40 blur-3xl" />
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-16 sm:px-6 md:grid-cols-2 md:py-24">
          <div>
            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mb-4 text-sm font-bold uppercase tracking-widest text-tomato-700">Professional salon care</motion.p>
            <h1 className="text-5xl font-extrabold leading-[1.02] sm:text-6xl"><Words text="Salon results," /><br /><Words text="in your own routine." offset={2} /></h1>
            <motion.p initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }} className="mt-6 max-w-md text-lg text-muted">The same hair, skin and nail products our stylists use every day, delivered to your door. Or book a visit.</motion.p>
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.65 }} className="mt-8 flex flex-wrap gap-3">
              <Link to="/shop"><Button size="lg">Shop products <ArrowRight size={18} /></Button></Link>
              <Link to="/book"><Button size="lg" variant="outline">Book a service</Button></Link>
            </motion.div>
          </div>
          <motion.div style={{ y }} className="relative">
            <motion.img initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.8, delay: 0.2 }} src="/images/n11.jpg" alt="Marigold Studio hair and skin products" className="aspect-[4/3] w-full rounded-[var(--radius-lg)] object-cover shadow-pop" fetchPriority="high" />
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.9 }} className="floaty absolute -bottom-5 -left-3 rounded-[var(--radius-md)] bg-ink px-4 py-3 text-off shadow-pop"><p className="text-xs text-sage-300">Free shipping</p><p className="font-display font-bold">on orders over $60</p></motion.div>
          </motion.div>
        </div>
      </section>

      <AnimatedSection className="mx-auto grid max-w-7xl gap-4 px-4 py-12 sm:grid-cols-3 sm:px-6">
        {[[Leaf, 'Salon-grade', 'Chosen and tested by our stylists'], [Truck, 'Fast delivery', 'Free over $60, tracked to your door'], [CalendarCheck, 'Book online', 'Pick a service, stylist and time']].map(([Icon, t, s]) => (
          <Item key={t} className="flex items-center gap-4 rounded-[var(--radius-lg)] border border-sage-300 bg-white/50 p-5"><span className="grid h-11 w-11 place-items-center rounded-full bg-sage"><Icon size={20} /></span><div><h3 className="font-bold">{t}</h3><p className="text-sm text-muted">{s}</p></div></Item>
        ))}
      </AnimatedSection>

      {[['Best sellers', feat, 'Our stylists reach for these first'], ['New arrivals', fresh, 'Just landed on the shelf']].map(([title, st, sub]) => (
        <section key={title} className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
          <ScrollReveal className="mb-6 flex items-end justify-between gap-4"><div><h2 className="text-3xl font-extrabold">{title}</h2><p className="text-muted">{sub}</p></div><Link to="/shop" className="text-sm font-bold underline-offset-4 hover:underline">View all</Link></ScrollReveal>
          {st.error && !st.data ? <ErrorState error={st.error} onRetry={st.reload} /> : (
            <AnimatedSection as="div" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {st.loading && !st.data ? Array.from({ length: 4 }, (_, i) => <ProductSkeleton key={i} />) : st.data.data.items.map((p) => <ProductCard key={p._id} product={p} />)}
            </AnimatedSection>
          )}
        </section>
      ))}

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <ScrollReveal className="grid overflow-hidden rounded-[var(--radius-lg)] bg-ink text-off md:grid-cols-2">
          <div className="space-y-4 p-8 sm:p-12">
            <h2 className="text-3xl font-extrabold">Prefer to see us in person?</h2>
            <p className="text-sage-300">Choose a service, your stylist and a time. Slots are held the moment you confirm.</p>
            <ul className="space-y-1 text-sm">
              {(svc.data?.data.items || []).slice(0, 4).map((s) => <li key={s._id} className="flex justify-between border-b border-white/10 py-2"><span>{s.name}</span><span className="text-sage">{fmtMoney(s.price)}</span></li>)}
            </ul>
            <Link to="/book" className="inline-block pt-2"><Button variant="sage">Book now <ArrowRight size={16} /></Button></Link>
          </div>
          <img src="/images/n17.jpg" alt="Salon styling tools laid out" loading="lazy" className="h-full min-h-56 w-full object-cover" />
        </ScrollReveal>
      </section>
    </PageTransition>
  );
}
