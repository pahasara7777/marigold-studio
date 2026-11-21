import { motion } from 'motion/react';
import { AnimatedCounter } from './Animated.jsx';
import { fadeUp } from '../../animations/variants.js';

export const PageHeader = ({ title, sub, actions }) => (
  <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
    <div><h1 className="text-3xl font-extrabold">{title}</h1>{sub && <p className="text-sm text-muted">{sub}</p>}</div>
    <div className="flex flex-wrap gap-2">{actions}</div>
  </div>
);

export const StatCard = ({ label, value, format, icon: Icon, tone = 'sage' }) => (
  <motion.div variants={fadeUp} className="rounded-[var(--radius-lg)] border border-sage-300 bg-off p-5 shadow-card">
    <div className="flex items-center justify-between"><p className="text-sm font-semibold text-muted">{label}</p>{Icon && <span className={`grid h-9 w-9 place-items-center rounded-full ${tone === 'tomato' ? 'bg-tomato text-off' : 'bg-sage'}`}><Icon size={17} /></span>}</div>
    <p className="mt-2 font-display text-3xl font-extrabold"><AnimatedCounter value={value} format={format} /></p>
  </motion.div>
);

export const Panel = ({ title, children, action, className = '' }) => (
  <section className={`rounded-[var(--radius-lg)] border border-sage-300 bg-off p-5 shadow-card ${className}`}>
    {(title || action) && <div className="mb-4 flex items-center justify-between"><h2 className="text-lg font-bold">{title}</h2>{action}</div>}
    {children}
  </section>
);
