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
import { Faq, Gallery, GiftCta, HowItWorks, Marquee, Newsletter, OfferBanner, ServiceShowcase, Stats, Team, Testimonials, Visit, WhyUs } from '../../components/home/Sections.jsx';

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
      <section className="border-b border-sage-300">
        <div className="mx-auto grid max-w-7xl items-stretch gap-10 px-4 py-12 sm:px-6 md:grid-cols-12 md:py-20">
          <div className="flex flex-col justify-center md:col-span-6">
            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="eyebrow mb-6">Marigold Studio · Salon &amp; shop</motion.p>
            <h1 className="text-5xl leading-[1.04] sm:text-6xl lg:text-7xl"><Words text="Salon results," /><br /><em className="not-italic"><Words text="in your own" offset={2} /></em> <em><Words text="routine." offset={5} /></em></h1>
            <motion.p initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }} className="mt-8 max-w-md text-lg leading-relaxed text-muted">The same hair, skin and nail products our stylists use every day, delivered to your door. Or come and sit in the chair.</motion.p>
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.65 }} className="mt-10 flex flex-wrap items-center gap-6">
              <Link to="/shop"><Button size="lg">Shop products <ArrowRight size={18} /></Button></Link>
              <Link to="/book" className="text-sm font-semibold uppercase tracking-[0.14em] underline decoration-tomato decoration-2 underline-offset-8 hover:text-tomato-700">Book a service</Link>
            </motion.div>
          </div>
          <motion.div style={{ y }} className="relative md:col-span-6">
            <motion.img initial={{ opacity: 0, scale: 1.04 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 1 }} src="/images/n12.jpg" alt="Client with soft waves after a colour visit at Marigold Studio" className="aspect-[4/5] w-full rounded-[var(--radius-lg)] object-cover" fetchPriority="high" />
            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.9 }} className="mt-3 text-xs uppercase tracking-[0.18em] text-muted">Free shipping on orders over $60</motion.p>
          </motion.div>
        </div>
      </section>

      <div className="border-b border-sage-300"><AnimatedSection className="mx-auto grid max-w-7xl divide-y divide-sage-300 px-4 sm:grid-cols-3 sm:divide-x sm:divide-y-0 sm:px-6">
        {[[Leaf, 'Salon-grade', 'Chosen and tested by our stylists'], [Truck, 'Fast delivery', 'Free over $60, tracked to your door'], [CalendarCheck, 'Book online', 'Pick a service, stylist and time']].map(([Icon, t, s]) => (
          <Item key={t} className="flex items-center gap-4 py-8 sm:px-8 sm:first:pl-0"><Icon size={22} className="shrink-0 text-tomato" strokeWidth={1.5} /><div><h3 className="font-display text-lg">{t}</h3><p className="text-sm text-muted">{s}</p></div></Item>
        ))}
      </AnimatedSection></div>

      <section className="mx-auto max-w-7xl px-4 pt-14 sm:px-6"><ScrollReveal className="mb-6 flex items-end justify-between gap-4 border-b border-sage-300 pb-5"><div><p className="eyebrow mb-1">Find your ritual</p><h2 className="text-4xl">Shop by category</h2></div><Link to="/shop" className="text-xs font-semibold uppercase tracking-[0.14em] underline decoration-tomato decoration-2 underline-offset-8 hover:text-tomato-700">All products</Link></ScrollReveal><AnimatedSection className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[['Hair', 'n14.jpg'], ['Skin', 'n16.jpg'], ['Nails', 'n19.jpg']].map(([c, img]) => (
          <Item key={c}><Link to={`/shop?category=${c}`} className="group relative flex h-48 items-end justify-between overflow-hidden rounded-[var(--radius-lg)] p-6 text-off sm:h-72">
            <img src={`/images/${img}`} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
            <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-ink/75 via-ink/10 to-transparent" />
            <span className="relative font-display text-2xl font-extrabold sm:text-3xl">{c}</span><ArrowRight size={20} className="relative transition-transform group-hover:translate-x-1" />
          </Link></Item>
        ))}
      </AnimatedSection></section>

      {[['Best sellers', feat, 'Our stylists reach for these first'], ['New arrivals', fresh, 'Just landed on the shelf']].map(([title, st, sub]) => (
        <section key={title} className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
          <ScrollReveal className="mb-8 flex items-end justify-between gap-4 border-b border-sage-300 pb-5"><div><p className="eyebrow mb-1">{sub}</p><h2 className="text-4xl">{title}</h2></div><Link to="/shop" className="text-xs font-semibold uppercase tracking-[0.14em] underline decoration-tomato decoration-2 underline-offset-8 hover:text-tomato-700">View all</Link></ScrollReveal>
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

      <Marquee />
      <HowItWorks />
      <OfferBanner />
      <WhyUs />
      <Stats />
      <ServiceShowcase services={svc.data?.data.items || []} />
      <Team />
      <Testimonials />
      <Gallery />
      <GiftCta />
      <Faq />
      <Visit />
      <Newsletter />
    </PageTransition>
  );
}
