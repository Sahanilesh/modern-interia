import { Lock } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import Loader from '../../components/common/Loader.jsx';
import Logo from '../../components/common/Logo.jsx';
import { useAuth } from '../../hooks/useAuth.js';
import { usePageMeta } from '../../hooks/usePageMeta.js';
import { getErrorMessage } from '../../services/api.js';

export default function AdminLoginPage() {
  usePageMeta({ title: 'Admin login', noIndex: true });
  const { login, isAuthenticated, isChecking, sessionNotice } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({ defaultValues: { email: '', password: '' } });

  const redirectTo = location.state?.from?.pathname ?? '/admin';

  if (isChecking) return <Loader label="Checking session" fullScreen />;
  if (isAuthenticated) return <Navigate to={redirectTo} replace />;

  const onSubmit = async (values) => {
    setServerError('');
    try {
      await login(values);
      navigate(redirectTo, { replace: true });
    } catch (error) {
      // Show field-level messages from the API's validation errors, if any.
      const details = error?.response?.data?.details;
      if (details) {
        Object.entries(details).forEach(([field, message]) => setError(field, { type: 'server', message }));
      }
      setServerError(getErrorMessage(error, 'Login failed. Please try again.'));
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-6 py-16">
      <div className="w-full max-w-md">
        <div className="mb-10 flex justify-center">
          <Logo />
        </div>

        <div className="border border-sand bg-white p-8 shadow-[0_20px_60px_-30px_rgba(20,17,15,0.35)] sm:p-10">
          <div className="mb-8 flex items-center gap-3">
            <Lock className="h-5 w-5 text-gold" aria-hidden="true" />
            <h1 className="font-display text-3xl">Admin sign in</h1>
          </div>

          {sessionNotice && !serverError && (
            <p role="status" className="mb-6 border-l-2 border-gold bg-gold/10 px-4 py-3 text-sm text-ink">
              {sessionNotice}
            </p>
          )}

          {serverError && (
            <p role="alert" className="mb-6 border-l-2 border-red-500 bg-red-50 px-4 py-3 text-sm text-red-700">
              {serverError}
            </p>
          )}

          <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-5">
            <div>
              <label htmlFor="email" className="mb-2 block text-xs tracking-[0.2em] text-stone uppercase">
                Email
              </label>
              <input
                id="email"
                type="email"
                autoComplete="username"
                className="input-field"
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? 'email-error' : undefined}
                {...register('email', {
                  required: 'Email is required.',
                  pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Enter a valid email address.' },
                })}
              />
              {errors.email && (
                <p id="email-error" className="mt-2 text-xs text-red-600">
                  {errors.email.message}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="password" className="mb-2 block text-xs tracking-[0.2em] text-stone uppercase">
                Password
              </label>
              <input
                id="password"
                type="password"
                autoComplete="current-password"
                className="input-field"
                aria-invalid={Boolean(errors.password)}
                aria-describedby={errors.password ? 'password-error' : undefined}
                {...register('password', { required: 'Password is required.' })}
              />
              {errors.password && (
                <p id="password-error" className="mt-2 text-xs text-red-600">
                  {errors.password.message}
                </p>
              )}
            </div>

            <button type="submit" className="btn-primary mt-3 w-full" disabled={isSubmitting}>
              {isSubmitting ? 'Signing in…' : 'Sign in'}
            </button>
          </form>
        </div>

        <p className="mt-6 text-center text-xs text-stone">Restricted area. Authorized personnel only.</p>
      </div>
    </div>
  );
}
