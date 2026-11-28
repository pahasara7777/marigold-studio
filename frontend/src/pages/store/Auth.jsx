import { useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { authApi } from '../../services/index.js';
import { parseError } from '../../api/client.js';
import { forgotSchema, loginSchema, registerSchema, resetSchema } from '../../validations/index.js';
import { Input, PasswordInput } from '../../components/forms/Fields.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { PageTransition } from '../../components/common/Animated.jsx';

const COPY = {
  login: ['Welcome back', 'Sign in to see your orders, wishlist and bookings.', loginSchema, 'Sign in'],
  register: ['Create your account', 'Track orders, save favourites and book faster.', registerSchema, 'Create account'],
  forgot: ['Reset your password', 'Enter your email and we will send a reset link.', forgotSchema, 'Send reset link'],
  reset: ['Choose a new password', 'Use at least 8 characters with a letter and a number.', resetSchema, 'Update password'],
};

export default function Auth({ mode }) {
  const [title, sub, schema, cta] = COPY[mode];
  const { login, register: signUp } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const [sp] = useSearchParams();
  const [formError, setFormError] = useState('');
  const [done, setDone] = useState('');
  const [shake, setShake] = useState(0);
  const { register, handleSubmit, watch, setError, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(schema) });

  const submit = async (v) => {
    setFormError('');
    try {
      if (mode === 'login' || mode === 'register') {
        const user = await (mode === 'login' ? login(v) : signUp(v));
        nav(loc.state?.from || (user.role === 'customer' ? '/account' : '/admin'), { replace: true });
      } else if (mode === 'forgot') { const r = await authApi.forgot(v); setDone(r.message); }
      else { const r = await authApi.reset({ token: sp.get('token') || '', password: v.password }); setDone(r.message); }
    } catch (err) {
      const e = parseError(err);
      setFormError(e.message);
      Object.entries(e.fields).forEach(([f, m]) => setError(f, { message: m }));
      setShake((s) => s + 1);
    }
  };

  return (
    <PageTransition className="mx-auto grid max-w-5xl items-center gap-10 px-4 py-12 sm:px-6 md:grid-cols-2 md:gap-16 md:py-20">
      <img src="/images/svc-balayage.jpg" alt="" className="hidden aspect-[4/5] w-full rounded-[var(--radius-lg)] object-cover md:block" />
      <div className="mx-auto w-full max-w-md">
        <p className="eyebrow mb-3">Marigold Studio</p><h1 className="text-5xl">{title}</h1><p className="mt-2 text-muted">{sub}</p>
        <AnimatePresence mode="wait">
          {done ? (
            <motion.div key="done" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="mt-8 space-y-4 rounded-[var(--radius-lg)] bg-sage-100 p-6" role="status">
              <CheckCircle2 className="text-sage-700" /><p className="font-semibold">{done}</p>{mode === 'reset' && <Link to="/login"><Button>Go to sign in</Button></Link>}
            </motion.div>
          ) : (
            <motion.form key={shake} className={`mt-8 space-y-5 ${shake ? 'shake' : ''}`} onSubmit={handleSubmit(submit)} noValidate>
              {mode === 'register' && <Input label="Full name" autoComplete="name" error={errors.name?.message} {...register('name')} />}
              {mode !== 'reset' && <Input label="Email" type="email" autoComplete="email" error={errors.email?.message} {...register('email')} />}
              {mode !== 'forgot' && <PasswordInput label={mode === 'reset' ? 'New password' : 'Password'} meter={mode !== 'login'} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={watch('password')} error={errors.password?.message} {...register('password')} />}
              {formError && <p role="alert" className="rounded-[var(--radius-md)] bg-tomato-50 p-3 text-sm font-semibold text-tomato-700">{formError}</p>}
              <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>{cta}</Button>
              {mode === 'login' && <p className="text-sm"><Link to="/forgot-password" className="font-semibold underline decoration-tomato decoration-2 underline-offset-4">Forgot password?</Link></p>}
            </motion.form>
          )}
        </AnimatePresence>
        <p className="mt-6 text-sm text-muted">
          {mode === 'login' ? <>New here? <Link to="/register" className="font-bold text-ink underline decoration-tomato decoration-2 underline-offset-4">Create an account</Link></> : <>Have an account? <Link to="/login" className="font-bold text-ink underline decoration-tomato decoration-2 underline-offset-4">Sign in</Link></>}
        </p>
      </div>
    </PageTransition>
  );
}
