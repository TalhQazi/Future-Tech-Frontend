import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Eye, EyeOff, ShieldCheck, Wrench } from 'lucide-react';
import { api, session, refreshSession } from '../api/client.js';
import { navigate } from '../router.js';
import { BrandLogo } from '../components/BrandLogo.jsx';
import { Button, Field, Input, Alert, Spinner, ToastProvider, useAction } from './ui.jsx';
import './app.css';

const AuthCtx = createContext(null);
export const useAuth = () => useContext(AuthCtx);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => session.onChange(setUser), []);
  useEffect(() => {
    if (!session.hasRefresh()) { setChecking(false); return; }
    refreshSession().then(r => setUser(r.user)).catch(() => setUser(null)).finally(() => setChecking(false));
  }, []);

  const logout = useCallback(async () => {
    try { await api.post('/auth/logout', {}); } catch { /* ignore */ }
    session.clear();
    navigate('#/login');
  }, []);

  const can = useCallback((perm) => Boolean(user?.permissions?.includes(perm)), [user]);
  const reloadMe = useCallback(async () => setUser((await api.get('/auth/me')).user), []);
  return <AuthCtx.Provider value={{ user, checking, logout, can, reloadMe }}>{children}</AuthCtx.Provider>;
};

const homeFor = (user) => (user.role === 'customer' ? '#/portal' : '#/app');

const Brand = () => (
  <div className="row" style={{ gap: 10 }}>
    <BrandLogo size="sm" style={{ width: 34, height: 34, borderRadius: 8 }} alt="" />
    <div><strong style={{ fontSize: 16 }}>FutureTech 2.0</strong><div className="muted small">Shop OS &amp; Customer Portal</div></div>
  </div>
);

const MfaEnroll = ({ enrollmentToken, onDone }) => {
  const [setup, setSetup] = useState(null);
  const [qr, setQr] = useState('');
  const [code, setCode] = useState('');
  const [codes, setCodes] = useState(null);
  const [run, busy] = useAction();
  useEffect(() => {
    run(async () => {
      const s = await api.post('/auth/mfa/enroll/start', { enrollmentToken });
      setSetup(s);
      setQr(await QRCode.toDataURL(s.otpauthUri, { margin: 1, width: 200 }));
    });
  }, [enrollmentToken, run]);
  const confirm = () => run(async () => {
    const res = await api.post('/auth/mfa/enroll/confirm', { enrollmentToken, code });
    setCodes({ list: res.recoveryCodes, res });
  });
  if (codes) {
    return (
      <div className="stack">
        <Alert tone="ok">Authenticator enabled. Save these one-time recovery codes now; they will not be shown again.</Alert>
        <div className="grid-2 mono" style={{ background: 'var(--surface-3)', padding: 12, borderRadius: 8 }}>{codes.list.map(c => <span key={c}>{c}</span>)}</div>
        <Button variant="primary" block onClick={() => onDone(codes.res)}>I saved my recovery codes</Button>
      </div>
    );
  }
  if (!setup) return <Spinner />;
  return (
    <div className="stack">
      <Alert tone="info"><strong>Set up multi-factor authentication.</strong> Scan the code with an authenticator app (Microsoft Authenticator, Google Authenticator, 1Password).</Alert>
      {qr && <img src={qr} alt="Authenticator QR code" style={{ width: 200, height: 200, margin: '0 auto', borderRadius: 8, background: '#fff', padding: 6 }} />}
      <div className="small muted">Or enter this key manually: <span className="mono" style={{ wordBreak: 'break-all', color: 'var(--text)' }}>{setup.secret}</span></div>
      <Field label="6-digit code"><Input inputMode="numeric" autoComplete="one-time-code" value={code} onChange={e => setCode(e.target.value)} maxLength={6} /></Field>
      <Button variant="primary" block loading={busy} disabled={code.length !== 6} onClick={confirm}>Verify and enable</Button>
    </div>
  );
};

export const AuthScreen = ({ mode, query }) => {
  const { user } = useAuth();
  const [step, setStep] = useState({ kind: 'form' });
  const [form, setForm] = useState({ name: '', email: query?.email || '', password: '', phone: '', code: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);
  const [run, busy] = useAction();
  const set = (k) => (e) => {
    setError(null);
    setForm(f => ({ ...f, [k]: e.target.value }));
  };

  useEffect(() => { setError(null); setMessage(null); }, [mode]);
  useEffect(() => { if (user && mode === 'login' && step.kind === 'form') navigate(homeFor(user)); }, [user, mode, step.kind]);

  const finish = (res) => {
    session.set(res);
    navigate(homeFor(res.user));
  };

  const formatErr = (err) => {
    if (!err) return 'Unable to complete request.';
    return err.correlationId ? `${err.message} (ref ${err.correlationId.slice(0, 8)})` : (err.message || 'Unable to complete request.');
  };

  const submit = (e) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    const cleanEmail = form.email.trim();
    run(async () => {
      try {
        if (mode === 'login') {
          const res = await api.post('/auth/login', { email: cleanEmail, password: form.password });
          if (res.requiresMfa) return setStep({ kind: 'mfa', mfaToken: res.mfaToken });
          if (res.requiresMfaEnrollment) return setStep({ kind: 'enroll', enrollmentToken: res.enrollmentToken });
          return finish(res);
        }
        if (mode === 'register') return finish(await api.post('/auth/register', { name: form.name.trim(), email: cleanEmail, password: form.password, phone: form.phone.trim() }));
        if (mode === 'forgot') return setMessage((await api.post('/auth/password/forgot', { email: cleanEmail })).message);
        if (mode === 'reset') {
          setMessage((await api.post('/auth/password/reset', { email: query.email, token: query.token, newPassword: form.password })).message);
          return setTimeout(() => navigate('#/login'), 1500);
        }
        if (mode === 'invite') {
          setMessage((await api.post('/auth/invite/accept', { email: query.email, token: query.token, password: form.password })).message);
          return setTimeout(() => navigate('#/login'), 1500);
        }
        return null;
      } catch (err) {
        setError(formatErr(err));
        throw err;
      }
    });
  };

  const verifyMfa = (e) => {
    e.preventDefault();
    setError(null);
    run(async () => {
      try {
        return finish(await api.post('/auth/mfa/verify', { mfaToken: step.mfaToken, code: form.code.trim() }));
      } catch (err) {
        setError(formatErr(err));
        throw err;
      }
    });
  };

  const titles = { login: 'Sign in', register: 'Create customer account', forgot: 'Reset password', reset: 'Choose a new password', invite: 'Activate your account' };

  return (
    <ToastProvider>
      <div className="ft">
        <main className="ft-auth">
          <div className="ft-auth-card">
            <Brand />
            {step.kind === 'enroll' && <MfaEnroll enrollmentToken={step.enrollmentToken} onDone={finish} />}
            {step.kind === 'mfa' && (
              <form className="stack" onSubmit={verifyMfa}>
                <div className="row"><ShieldCheck size={18} /><h2 style={{ fontSize: 18 }}>Two-step verification</h2></div>
                <p className="muted">Enter the 6-digit code from your authenticator app, or a recovery code.</p>
                {error && <Alert tone="danger">{error}</Alert>}
                <Field label="Verification code"><Input autoFocus autoComplete="one-time-code" value={form.code} onChange={set('code')} /></Field>
                <Button type="submit" variant="primary" block loading={busy}>Verify</Button>
                <Button variant="ghost" onClick={() => { setError(null); setStep({ kind: 'form' }); }}>Back</Button>
              </form>
            )}
            {step.kind === 'form' && (
              <form className="stack" onSubmit={submit}>
                <h2 style={{ fontSize: 20 }}>{titles[mode]}</h2>
                {error && <Alert tone="danger">{error}</Alert>}
                {message && <Alert tone="ok">{message}</Alert>}
                {mode === 'register' && <Alert tone="info">Customer accounts only. Staff accounts are provisioned by your shop administrator.</Alert>}
                {mode === 'register' && <Field label="Full name"><Input required value={form.name} onChange={set('name')} autoComplete="name" /></Field>}
                {!['reset', 'invite'].includes(mode) && <Field label="Email"><Input required type="email" value={form.email} onChange={set('email')} autoComplete="email" /></Field>}
                {mode === 'register' && <Field label="Mobile phone (optional)"><Input value={form.phone} onChange={set('phone')} autoComplete="tel" /></Field>}
                {mode !== 'forgot' && (
                  <Field label={mode === 'login' ? 'Password' : 'New password'} hint={mode === 'login' ? undefined : 'At least 10 characters with letters and numbers'}>
                    <div className="ft-pass-wrap">
                      <Input required type={showPassword ? 'text' : 'password'} value={form.password} onChange={set('password')} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />
                      <button
                        type="button"
                        className="ft-pass-toggle"
                        onClick={() => setShowPassword(v => !v)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </Field>
                )}
                <Button type="submit" variant="primary" block loading={busy}>{mode === 'login' ? 'Sign in' : mode === 'register' ? 'Create account' : mode === 'forgot' ? 'Send reset link' : 'Save password'}</Button>
                <div className="row between small">
                  {mode === 'login' ? <a href="#/forgot-password">Forgot password?</a> : <a href="#/login">Back to sign in</a>}
                  {mode === 'login' && <a href="#/register">Customer registration</a>}
                </div>
                {mode === 'login' && (
                  <p className="small muted">Vehicle owners can register above. Shop staff sign in with administrator-issued credentials.</p>
                )}
                <a href="#/" className="small muted row"><Wrench size={13} /> Back to website</a>
              </form>
            )}
          </div>
        </main>
      </div>
    </ToastProvider>
  );
};

export { MfaEnroll };
