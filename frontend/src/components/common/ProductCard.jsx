import { memo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { Heart, Plus } from 'lucide-react';
import { fmtMoney } from '../../utils/format.js';
import { useCart } from '../../contexts/CartContext.jsx';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { useToast } from '../../contexts/ToastContext.jsx';
import { authApi } from '../../services/index.js';
import { parseError } from '../../api/client.js';
import { hoverLift } from '../../animations/transitions.js';
import { fadeUp } from '../../animations/variants.js';
import { Badge } from '../ui/Feedback.jsx';

export function ProductImage({ product, className = '' }) {
  const [broken, setBroken] = useState(false);
  return (
    <div className={`grid place-items-center overflow-hidden bg-sage-50 ${className}`}>
      {product.image && !broken ? (
        <img src={product.image} alt={product.name} loading="lazy" decoding="async" onError={() => setBroken(true)} className="h-full w-full object-contain p-4 transition-transform duration-500 group-hover:scale-105" />
      ) : <span className="font-display text-4xl font-extrabold text-sage-300" aria-hidden="true">{product.name[0]}</span>}
    </div>
  );
}

export function WishlistButton({ id, className = '' }) {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const nav = useNavigate();
  const on = !!user?.wishlist?.includes(id);
  const click = async (e) => {
    e.preventDefault(); e.stopPropagation();
    if (!user) return nav('/login', { state: { from: '/shop' } });
    try {
      const res = await authApi.toggleWishlist(id);
      setUser({ ...user, wishlist: res.data.wishlist });
      toast.success(res.message);
    } catch (err) { toast.error(parseError(err).message); }
  };
  return (
    <button onClick={click} aria-pressed={on} aria-label={on ? 'Remove from wishlist' : 'Add to wishlist'} className={`grid h-9 w-9 place-items-center rounded-full bg-off/90 hover:bg-off ${className}`}>
      <motion.span key={on} initial={{ scale: 0.6 }} animate={{ scale: 1 }}><Heart size={17} className={on ? 'fill-tomato text-tomato' : ''} /></motion.span>
    </button>
  );
}

function Card({ product }) {
  const { add } = useCart();
  const toast = useToast();
  const out = product.stock < 1;
  const sale = product.compareAtPrice > product.price;
  return (
    <motion.article variants={fadeUp} whileHover={hoverLift} className="group relative flex flex-col overflow-hidden rounded-[var(--radius-lg)] border border-sage-300 bg-white/50 shadow-card">
      <Link to={`/product/${product.slug}`} className="block" aria-label={product.name}>
        <ProductImage product={product} className="aspect-square" />
      </Link>
      <div className="absolute left-3 top-3 flex gap-1.5">
        {sale && <Badge tone="tomato">Sale</Badge>}
        {out && <Badge tone="ink">Sold out</Badge>}
      </div>
      <WishlistButton id={product._id} className="absolute right-3 top-3" />
      <div className="flex flex-1 flex-col gap-1 p-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted">{product.brand}</p>
        <Link to={`/product/${product.slug}`} className="font-display text-base font-bold leading-snug hover:underline">{product.name}</Link>
        <div className="mt-auto flex items-end justify-between pt-3">
          <p className="flex items-baseline gap-2"><span className="text-lg font-bold">{fmtMoney(product.price)}</span>{sale && <s className="text-sm text-muted">{fmtMoney(product.compareAtPrice)}</s>}</p>
          <button disabled={out} onClick={() => { add(product); toast.success(`${product.name} added to cart`); }} aria-label={`Add ${product.name} to cart`}
            className="grid h-10 w-10 place-items-center rounded-full bg-tomato text-off transition-colors hover:bg-tomato-700 disabled:cursor-not-allowed disabled:bg-sage-300 disabled:text-muted"><Plus size={20} /></button>
        </div>
      </div>
    </motion.article>
  );
}
export const ProductCard = memo(Card);

export const ProductSkeleton = () => (
  <div className="overflow-hidden rounded-[var(--radius-lg)] border border-sage-300"><div className="skeleton aspect-square rounded-none" /><div className="space-y-2 p-4"><div className="skeleton h-3 w-1/3" /><div className="skeleton h-5 w-4/5" /><div className="skeleton h-6 w-1/3" /></div></div>
);
