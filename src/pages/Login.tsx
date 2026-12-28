import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, ArrowRight, Check, Lock, Mail, Sparkles } from 'lucide-react';
import { AuthLayout } from '../layouts/AuthLayout';
import { FormInput } from '../components/FormInput';
import { MagneticButton } from '../components/MagneticButton';
import { RoleSelect, ROLES, type Role } from '../components/RoleSelect';
import { useAuth } from '../hooks/useAuth';
import { AuthError, DEMO_OPERATOR_HINT } from '../services/authService';
import { validateEmail, validateLoginPassword } from '../utils/validation';

interface FieldErrors {
  email?: string;
  password?: string;
}

export function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();

  const [role, setRole] = useState<Role>(ROLES[0]);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [touched, setTouched] = useState<{ email?: boolean; password?: boolean }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const redirectTo =
    (location.state as { from?: { pathname?: string } } | null)?.from?.pathname ??
    '/workspace';

  const validateField = (field: 'email' | 'password', value: string) => {
    return field === 'email'
      ? validateEmail(value)
      : validateLoginPassword(value);
  };

  const handleBlur = (field: 'email' | 'password') => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    const value = field === 'email' ? email : password;
    setErrors((prev) => ({ ...prev, [field]: validateField(field, value) }));
  };

  const handleFillDemo = () => {
    setRole('Energy Operator');
    setEmail(DEMO_OPERATOR_HINT.email);
    setPassword(DEMO_OPERATOR_HINT.password);
    setErrors({});
    setFormError(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const nextErrors: FieldErrors = {
      email: validateEmail(email),
      password: validateLoginPassword(password),
    };
    setTouched({ email: true, password: true });
    setErrors(nextErrors);

    if (nextErrors.email || nextErrors.password) {
      return;
    }

    setIsSubmitting(true);
    try {
      const credentials = { email, password, rememberMe, role };
      await login(credentials);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      if (err instanceof AuthError) {
        setFormError(err.message);
      } else {
        setFormError('Unable to sign in right now. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthLayout
      eyebrow="Digital Twin Console"
      title="Welcome back"
      subtitle="Sign in to access your neighborhood energy digital twin workspace."
      footer={
        <span>
          New to AetherGrid Twin?{' '}
          <Link
            to="/register"
            className="font-semibold text-[#53F2B8] transition-colors hover:text-[#FFE14D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE14D]"
          >
            Create an account
          </Link>
        </span>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <AnimatePresence mode="wait">
          {formError && (
            <motion.div
              role="alert"
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="flex items-start gap-2.5 rounded-xl border border-rose-400/40 bg-rose-500/15 px-3.5 py-3 text-xs text-rose-100"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" aria-hidden="true" />
              <span>{formError}</span>
            </motion.div>
          )}
        </AnimatePresence>

        <RoleSelect value={role} onChange={setRole} />

        <FormInput
          label="Email address"
          type="email"
          name="email"
          autoComplete="email"
          placeholder="operator@aethergrid.io"
          icon={Mail}
          value={email}
          onChange={(e) => {
            const val = e.target.value;
            setEmail(val);
            if (touched.email) {
              setErrors((prev) => ({ ...prev, email: validateEmail(val) }));
            }
          }}
          onBlur={() => handleBlur('email')}
          error={errors.email}
        />

        <FormInput
          label="Password"
          icon={Lock}
          name="password"
          autoComplete="current-password"
          placeholder="Enter your password"
          isPassword
          value={password}
          onChange={(e) => {
            const val = e.target.value;
            setPassword(val);
            if (touched.password) {
              setErrors((prev) => ({
                ...prev,
                password: validateLoginPassword(val),
              }));
            }
          }}
          onBlur={() => handleBlur('password')}
          error={errors.password}
          rightSlot={
            <Link
              to="/forgot-password"
              className="text-xs font-medium text-[#3FBFC0] transition-colors hover:text-[#FFE14D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE14D]"
            >
              Forgot password?
            </Link>
          }
        />

        <div className="flex items-center justify-between pt-1">
          <label
            data-interactive="true"
            className="group flex cursor-pointer items-center gap-2.5 select-none"
          >
            <span className="relative flex h-4.5 w-4.5 items-center justify-center">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="peer sr-only"
              />
              <span className="h-4.5 w-4.5 rounded-md border border-white/25 bg-[#040D24]/90 transition-all peer-checked:border-[#53F2B8] peer-checked:bg-[#1C618B] peer-focus-visible:ring-2 peer-focus-visible:ring-[#53F2B8]" />
              <Check
                aria-hidden="true"
                className="pointer-events-none absolute h-3 w-3 scale-0 text-[#F2FEFF] transition-transform duration-150 peer-checked:scale-100"
              />
            </span>
            <span className="text-xs text-[#D0FEFF]/80 transition-colors group-hover:text-[#D0FEFF]">
              Remember me for 7 days
            </span>
          </label>

          <button
            type="button"
            onClick={handleFillDemo}
            data-cursor="interactive"
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#FFE14D]/40 bg-[#FFE14D]/12 px-2.5 py-1 text-[11px] font-medium text-[#FFE14D] transition-colors hover:bg-[#FFE14D]/22 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE14D]"
          >
            <Sparkles className="h-3 w-3" aria-hidden="true" />
            Demo credentials
          </button>
        </div>

        <div className="pt-2">
          <MagneticButton
            type="submit"
            isLoading={isSubmitting}
            loadingText="Authenticating..."
          >
            <span>Sign in</span>
            <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
          </MagneticButton>
        </div>
      </form>
    </AuthLayout>
  );
}
