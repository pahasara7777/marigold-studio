import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { cartReducer } from '../contexts/CartContext.jsx';
import { loginSchema, registerSchema, passwordStrength } from '../validations/index.js';
import { parseError } from '../api/client.js';
import { RequireAuth } from '../routes/guards.jsx';
import { StateView } from '../components/ui/Feedback.jsx';
import { ToastProvider } from '../contexts/ToastContext.jsx';

const authState = { user: null, ready: true };
vi.mock('../contexts/AuthContext.jsx', () => ({
  useAuth: () => authState,
  AuthProvider: ({ children }) => children,
  STAFF: ['admin', 'manager', 'stylist', 'cashier'],
}));

const p = (o = {}) => ({ _id: 'a', name: 'Serum', price: 10, stock: 3, image: '', brand: 'X', slug: 'serum', ...o });

describe('cart reducer', () => {
  it('adds, merges and caps at stock', () => {
    let s = cartReducer([], { type: 'add', product: p(), qty: 2 });
    s = cartReducer(s, { type: 'add', product: p(), qty: 5 });
    expect(s).toHaveLength(1);
    expect(s[0].qty).toBe(3);
  });
  it('never drops below 1 or above stock when changing quantity', () => {
    const s = cartReducer([{ ...p(), qty: 1 }], { type: 'qty', id: 'a', qty: 0 });
    expect(s[0].qty).toBe(1);
    expect(cartReducer(s, { type: 'qty', id: 'a', qty: 99 })[0].qty).toBe(3);
  });
  it('removes and clears', () => {
    const s = [{ ...p(), qty: 1 }];
    expect(cartReducer(s, { type: 'remove', id: 'a' })).toEqual([]);
    expect(cartReducer(s, { type: 'clear' })).toEqual([]);
  });
});

describe('validation', () => {
  it('login requires a valid email', () => {
    expect(loginSchema.safeParse({ email: 'bad', password: 'x' }).success).toBe(false);
    expect(loginSchema.safeParse({ email: 'A@B.co', password: 'x' }).data.email).toBe('a@b.co');
  });
  it('register enforces the password policy used by the server', () => {
    expect(registerSchema.safeParse({ name: 'Ann Lee', email: 'a@b.co', password: 'abcdefgh' }).success).toBe(false);
    expect(registerSchema.safeParse({ name: 'Ann Lee', email: 'a@b.co', password: 'abcdefg1' }).success).toBe(true);
  });
  it('scores password strength', () => {
    expect(passwordStrength('abc')).toBe(0);
    expect(passwordStrength('Abcdefg1!')).toBe(4);
  });
});

describe('error parsing', () => {
  it('maps a network failure', () => expect(parseError({ code: 'ERR_NETWORK' }).code).toBe('NETWORK'));
  it('maps timeouts', () => expect(parseError({ code: 'ECONNABORTED' }).message).toMatch(/timed out/));
  it('maps server validation details to fields', () => {
    const e = parseError({ response: { status: 400, data: { message: 'Validation failed', errorCode: 'VALIDATION_ERROR', details: [{ field: 'email', message: 'Taken' }] } } });
    expect(e.fields.email).toBe('Taken');
  });
});

describe('route guards', () => {
  const tree = (path) => (
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/login" element={<p>login page</p>} />
        <Route path="/account" element={<p>account page</p>} />
        <Route path="/admin" element={<RequireAuth roles={['admin']} />}><Route index element={<p>admin page</p>} /></Route>
      </Routes>
    </MemoryRouter>
  );
  it('redirects anonymous visitors to login', () => {
    Object.assign(authState, { user: null, ready: true });
    render(tree('/admin'));
    expect(screen.getByText('login page')).toBeInTheDocument();
  });
  it('sends customers away from admin', () => {
    Object.assign(authState, { user: { role: 'customer' }, ready: true });
    render(tree('/admin'));
    expect(screen.getByText('account page')).toBeInTheDocument();
  });
  it('lets an admin in', () => {
    Object.assign(authState, { user: { role: 'admin' }, ready: true });
    render(tree('/admin'));
    expect(screen.getByText('admin page')).toBeInTheDocument();
  });
  it('shows a loader while the session is restoring', () => {
    Object.assign(authState, { user: null, ready: false });
    render(tree('/admin'));
    expect(screen.getByRole('status')).toBeInTheDocument();
  });
});

describe('StateView', () => {
  const reload = vi.fn();
  it('shows loading, error with retry, empty and data', async () => {
    const { rerender } = render(<StateView state={{ loading: true, data: null, error: null }}>{() => <p>data</p>}</StateView>);
    expect(screen.getByRole('status')).toBeInTheDocument();
    rerender(<StateView state={{ loading: false, data: null, error: { message: 'Boom' }, reload }}>{() => <p>data</p>}</StateView>);
    await userEvent.click(screen.getByRole('button', { name: /try again/i }));
    expect(reload).toHaveBeenCalled();
    rerender(<StateView state={{ loading: false, data: [], error: null }} isEmpty={(d) => !d.length} empty={<p>nothing</p>}>{() => <p>data</p>}</StateView>);
    expect(screen.getByText('nothing')).toBeInTheDocument();
    rerender(<StateView state={{ loading: false, data: [1], error: null }} isEmpty={(d) => !d.length}>{() => <p>data</p>}</StateView>);
    expect(screen.getByText('data')).toBeInTheDocument();
  });
});

describe('Auth form', () => {
  it('shows validation errors before calling the API', async () => {
    const { default: Auth } = await import('../pages/store/Auth.jsx');
    authState.user = null; authState.login = vi.fn();
    render(<ToastProvider><MemoryRouter><Auth mode="login" /></MemoryRouter></ToastProvider>);
    await userEvent.click(screen.getByRole('button', { name: /sign in/i }));
    await waitFor(() => expect(screen.getAllByRole('alert').length).toBeGreaterThan(0));
    expect(authState.login).not.toHaveBeenCalled();
  });
});
