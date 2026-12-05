import React, { useMemo, useState } from 'react';
import { AlertCircle, ArrowLeft, CheckCircle2, Eye, EyeOff } from 'lucide-react';
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from '../../shared/schemas';
import { BrandMark } from '../components/ui/BrandMark';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { AppRoute } from './LandingPage';

interface AuthPagesProps {
  mode: 'signin' | 'signup' | 'forgot-password' | 'reset-password';
  onNavigate: (route: AppRoute) => void;
  redirectNotice?: string | null;
}

export function AuthPages({ mode, onNavigate, redirectNotice }: AuthPagesProps) {
  const { register, login, requestPasswordReset, resetPassword } = useAuth();
  const { showToast } = useToast();

  const initialToken = useMemo(() => {
    if (typeof window === 'undefined') return '';
    return new URLSearchParams(window.location.search).get('token') || '';
  }, []);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [resetToken, setResetToken] = useState(initialToken);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const passwordChecks = useMemo(
    () => [
      { label: 'At least 8 characters', met: password.length >= 8 },
      { label: 'Uppercase & lowercase letters', met: /[A-Z]/.test(password) && /[a-z]/.test(password) },
      { label: 'At least one number', met: /[0-9]/.test(password) },
      { label: 'At least one special character', met: /[^A-Za-z0-9]/.test(password) },
    ],
    [password]
  );

  const switchMode = (nextRoute: AppRoute) => {
    setError(null);
    setSuccessMessage(null);
    setPassword('');
    setConfirmPassword('');
    setShowPassword(false);
    setShowConfirmPassword(false);
    onNavigate(nextRoute);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);

    if (mode === 'forgot-password') {
      const parsed = forgotPasswordSchema.safeParse({ email });
      if (!parsed.success) {
        setError(parsed.error.issues[0]?.message || 'Please enter a valid email address.');
        return;
      }

      setSubmitting(true);
      try {
        const message = await requestPasswordReset(parsed.data.email);
        setSuccessMessage(message);
        showToast('success', 'Check your inbox for password reset instructions.');
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Could not send reset email.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (mode === 'reset-password') {
      const parsed = resetPasswordSchema.safeParse({
        token: resetToken,
        password,
        confirmPassword,
      });
      if (!parsed.success) {
        setError(parsed.error.issues[0]?.message || 'Please check your reset details.');
        return;
      }

      setSubmitting(true);
      try {
        const message = await resetPassword(parsed.data);
        setSuccessMessage(message);
        setPassword('');
        setConfirmPassword('');
        showToast('success', 'Password updated. Please sign in.');
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to reset password.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (mode === 'signup') {
      const parsed = registerSchema.safeParse({
        fullName,
        email,
        password,
        confirmPassword,
      });
      if (!parsed.success) {
        setError(parsed.error.issues[0]?.message || 'Please review your registration details.');
        return;
      }

      setSubmitting(true);
      try {
        await register(parsed.data);
        showToast('success', 'Account created. Welcome to BriefReady.');
        onNavigate('/dashboard');
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to create account.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    // Login mode
    const parsed = loginSchema.safeParse({ email, password, rememberMe });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Please enter your email and password.');
      return;
    }

    setSubmitting(true);
    try {
      await login(parsed.data);
      showToast('success', 'Signed in to BriefReady.');
      onNavigate('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Incorrect email or password.');
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    'mt-1.5 w-full rounded-lg border border-[#E4DDD3] bg-[#F5F0E8]/60 px-3.5 py-2.5 text-sm text-[#3B2F29] focus:border-[#B87555] focus:bg-white focus:outline-none dark:border-[#382F29] dark:bg-[#191512] dark:text-[#F5F0E8]';

  const heading =
    mode === 'signin'
      ? 'Welcome back.'
      : mode === 'signup'
        ? 'Create your account.'
        : mode === 'forgot-password'
          ? 'Forgot your password?'
          : 'Set a new password.';

  const subtitle =
    mode === 'signin'
      ? 'Sign in to continue to your workspace.'
      : mode === 'signup'
        ? 'Start turning unclear requests into clear project briefs.'
        : mode === 'forgot-password'
          ? 'Enter your registered email address to receive a reset link.'
          : 'Choose a strong password for your BriefReady account.';

  return (
    <div className="min-h-screen bg-[#F5F0E8] flex flex-col justify-between px-4 py-8 dark:bg-[#191512]">
      <div className="mx-auto flex w-full max-w-md items-center justify-between">
        <button
          type="button"
          onClick={() => onNavigate('/')}
          className="inline-flex items-center gap-2 text-sm text-[#78685F] hover:text-[#55443B] dark:text-[#B9ABA0] dark:hover:text-[#F5F0E8]"
        >
          <ArrowLeft className="h-4 w-4" />
          Home
        </button>
        <BrandMark />
      </div>

      <div className="mx-auto my-8 w-full max-w-md rounded-2xl border border-[#E4DDD3] bg-white p-6 sm:p-8 shadow-sm dark:border-[#382F29] dark:bg-[#221D19]">
        <h1 className="font-display text-2xl text-[#55443B] dark:text-[#F5F0E8]">{heading}</h1>
        <p className="mt-1 text-sm text-[#78685F] dark:text-[#B9ABA0]">{subtitle}</p>

        {redirectNotice && mode === 'signin' && !error && !successMessage && (
          <div className="mt-4 rounded-xl border border-[#E4DDD3] bg-[#F5F0E8] px-3.5 py-2.5 text-xs text-[#55443B] dark:border-[#382F29] dark:bg-[#191512] dark:text-[#E6D8C8]">
            {redirectNotice}
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mt-5 flex items-start gap-2.5 rounded-xl border border-[#B87555]/45 bg-[#B87555]/10 p-3.5 text-xs text-[#55443B] dark:text-[#F5F0E8]"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-[#B87555]" />
            <span>{error}</span>
          </div>
        )}

        {successMessage && (
          <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-[#A5A58D]/50 bg-[#A5A58D]/15 p-3.5 text-xs text-[#3B2F29] dark:text-[#F5F0E8]">
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-[#5E7A61]" />
            <div className="space-y-1.5">
              <p>{successMessage}</p>
              {mode === 'reset-password' && (
                <button
                  type="button"
                  onClick={() => switchMode('/signin')}
                  className="font-semibold text-[#B87555] hover:underline"
                >
                  Go to Sign In
                </button>
              )}
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          {mode === 'signup' && (
            <div>
              <label htmlFor="auth-fullname" className="block text-xs font-medium text-[#55443B] dark:text-[#F5F0E8]">
                Full Name
              </label>
              <input
                id="auth-fullname"
                type="text"
                required
                autoComplete="name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Alex Rivera"
                className={inputClass}
              />
            </div>
          )}

          {(mode === 'signin' || mode === 'signup' || mode === 'forgot-password') && (
            <div>
              <label htmlFor="auth-email" className="block text-xs font-medium text-[#55443B] dark:text-[#F5F0E8]">
                Email Address
              </label>
              <input
                id="auth-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@studio.com"
                className={inputClass}
              />
            </div>
          )}

          {mode === 'reset-password' && !initialToken && (
            <div>
              <label htmlFor="reset-token" className="block text-xs font-medium text-[#55443B] dark:text-[#F5F0E8]">
                Reset Token
              </label>
              <input
                id="reset-token"
                type="text"
                required
                value={resetToken}
                onChange={(e) => setResetToken(e.target.value)}
                placeholder="Paste token from your reset email"
                className={inputClass}
              />
            </div>
          )}

          {mode !== 'forgot-password' && (
            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="auth-password" className="block text-xs font-medium text-[#55443B] dark:text-[#F5F0E8]">
                  {mode === 'reset-password' ? 'New Password' : 'Password'}
                </label>
                {mode === 'signin' && (
                  <button
                    type="button"
                    onClick={() => switchMode('/forgot-password')}
                    className="text-xs font-medium text-[#B87555] hover:underline"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <div className="relative">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className={`${inputClass} pr-10`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-[calc(50%+3px)] -translate-y-1/2 rounded p-1 text-[#78685F] hover:text-[#55443B] dark:text-[#B9ABA0] dark:hover:text-[#F5F0E8]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>

              {(mode === 'signup' || mode === 'reset-password') && (
                <ul className="mt-2.5 grid grid-cols-1 gap-1 text-[11px] sm:grid-cols-2">
                  {passwordChecks.map((rule) => (
                    <li
                      key={rule.label}
                      className={
                        rule.met
                          ? 'text-[#5E7A61] dark:text-[#8FB593]'
                          : 'text-[#78685F] dark:text-[#B9ABA0]'
                      }
                    >
                      {rule.met ? '✓ ' : '· '}
                      {rule.label}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {(mode === 'signup' || mode === 'reset-password') && (
            <div>
              <label htmlFor="auth-confirm" className="block text-xs font-medium text-[#55443B] dark:text-[#F5F0E8]">
                Confirm Password
              </label>
              <div className="relative">
                <input
                  id="auth-confirm"
                  type={showConfirmPassword ? 'text' : 'password'}
                  required
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className={`${inputClass} pr-10`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((v) => !v)}
                  aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                  className="absolute right-2.5 top-[calc(50%+3px)] -translate-y-1/2 rounded p-1 text-[#78685F] hover:text-[#55443B] dark:text-[#B9ABA0] dark:hover:text-[#F5F0E8]"
                >
                  {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
          )}

          {mode === 'signin' && (
            <label className="flex items-center gap-2 text-xs text-[#78685F] cursor-pointer select-none dark:text-[#B9ABA0]">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="h-4 w-4 rounded border-[#E4DDD3] accent-[#B87555]"
              />
              <span>Remember me for 30 days</span>
            </label>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-[#B87555] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#A16346] transition-colors disabled:opacity-50"
          >
            {submitting
              ? 'Please wait...'
              : mode === 'signin'
                ? 'Sign In'
                : mode === 'signup'
                  ? 'Create Account'
                  : mode === 'forgot-password'
                    ? 'Send Reset Link'
                    : 'Update Password'}
          </button>
        </form>

        <div className="mt-6 border-t border-[#E4DDD3] pt-5 text-center text-xs text-[#78685F] dark:border-[#382F29] dark:text-[#B9ABA0]">
          {mode === 'signin' && (
            <>
              New here?{' '}
              <button
                type="button"
                onClick={() => switchMode('/signup')}
                className="font-semibold text-[#55443B] hover:underline dark:text-[#F5F0E8]"
              >
                Create an account
              </button>
            </>
          )}
          {mode === 'signup' && (
            <>
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => switchMode('/signin')}
                className="font-semibold text-[#55443B] hover:underline dark:text-[#F5F0E8]"
              >
                Sign in
              </button>
            </>
          )}
          {(mode === 'forgot-password' || mode === 'reset-password') && (
            <button
              type="button"
              onClick={() => switchMode('/signin')}
              className="font-semibold text-[#55443B] hover:underline dark:text-[#F5F0E8]"
            >
              Back to Sign In
            </button>
          )}
        </div>
      </div>

      <div className="text-center text-xs text-[#78685F] dark:text-[#B9ABA0]">BriefReady</div>
    </div>
  );
}
