import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, ArrowRight, Check, Circle, Lock, Mail, User } from 'lucide-react';
import { AuthLayout } from '../layouts/AuthLayout';
import { FormInput } from '../components/FormInput';
import { MagneticButton } from '../components/MagneticButton';
import { RoleSelect, ROLES, type Role } from '../components/RoleSelect';
import { useAuth } from '../hooks/useAuth';
import { AuthError } from '../services/authService';
import {
  evaluatePasswordStrength,
  validateConfirmPassword,
  validateEmail,
  validateFullName,
  validateNewPassword,
} from '../utils/validation';

interface FieldErrors {
  fullName?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
}

const PASSWORD_RULES = [
  { label: '8+ characters', test: (v: string) => v.length >= 8 },
  { label: 'A letter', test: (v: string) => /[A-Za-z]/.test(v) },
  { label: 'A number', test: (v: string) => /\d/.test(v) },
];

const STRENGTH_BAR_COLORS = [
  'bg-[#3FBFC0]/20',
  'bg-rose-400',
  'bg-[#FFE14D]',
  'bg-[#3FBFC0]',
  'bg-[#53F2B8]',
];

export function Register() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { register } = useAuth();

  const [role, setRole] = useState<Role>(ROLES[0]);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState(() => searchParams.get('email') ?? '');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [touched, setTouched] = useState<Record<keyof FieldErrors, boolean>>({
    fullName: false,
    email: false,
    password: false,
    confirmPassword: false,
  });
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const strength = evaluatePasswordStrength(password);
  const passwordsMatch = confirmPassword.length > 0 && password === confirmPassword;

  const handleBlur = (field: keyof FieldErrors) => {
    const values = { fullName, email, password, confirmPassword };
    if (!values[field] && !touched[field]) return;

    setTouched((prev) => ({ ...prev, [field]: true }));
    setErrors((prev) => {
      if (field === 'fullName') return { ...prev, fullName: validateFullName(fullName) };
      if (field === 'email') return { ...prev, email: validateEmail(email) };
      if (field === 'password') {
        return {
          ...prev,
          password: validateNewPassword(password),
          confirmPassword: touched.confirmPassword
            ? validateConfirmPassword(password, confirmPassword)
            : prev.confirmPassword,
        };
      }
      return {
        ...prev,
        confirmPassword: validateConfirmPassword(password, confirmPassword),
      };
    });
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormError(null);
    const form = e.currentTarget;

    const nextErrors: FieldErrors = {
      fullName: validateFullName(fullName),
      email: validateEmail(email),
      password: validateNewPassword(password),
      confirmPassword: validateConfirmPassword(password, confirmPassword),
    };

    setTouched({
      fullName: true,
      email: true,
      password: true,
      confirmPassword: true,
    });
    setErrors(nextErrors);

    const firstInvalid = (
      ['fullName', 'email', 'password', 'confirmPassword'] as const
    ).find((key) => nextErrors[key]);

    if (firstInvalid) {
      const input = form.elements.namedItem(firstInvalid);
      if (input instanceof HTMLInputElement) input.focus();
      return;
    }

    setIsSubmitting(true);
    try {
      const details = { fullName: fullName.trim(), email: email.trim(), password, role };
      await register(details);
      navigate('/workspace', { replace: true });
    } catch (err) {
      if (err instanceof AuthError) {
        setFormError(err.message);
      } else {
        setFormError('Unable to create account right now. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthLayout
      eyebrow="Sign up"
      title="Create your account"
      subtitle="Join and step into your city’s digital twin."
      footer={
        <span>
          Already have an account?{' '}
          <Link
            to="/login"
            className="font-semibold text-[#53F2B8] transition-colors hover:text-[#FFE14D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE14D]"
          >
            Sign in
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
          label="Full name"
          type="text"
          name="fullName"
          autoComplete="name"
          placeholder="Elena Vance"
          icon={User}
          value={fullName}
          onChange={(e) => {
            const val = e.target.value;
            setFullName(val);
            if (touched.fullName) {
              setErrors((prev) => ({ ...prev, fullName: validateFullName(val) }));
            }
          }}
          onBlur={() => handleBlur('fullName')}
          error={errors.fullName}
        />

        <FormInput
          label="Email"
          type="email"
          name="email"
          autoComplete="email"
          placeholder="you@example.com"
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

        <div className="space-y-2">
          <FormInput
            label="Password"
            name="password"
            autoComplete="new-password"
            placeholder="Create a password"
            icon={Lock}
            isPassword
            value={password}
            onChange={(e) => {
              const val = e.target.value;
              setPassword(val);
              if (touched.password) {
                setErrors((prev) => ({
                  ...prev,
                  password: validateNewPassword(val),
                }));
              }
              if (touched.confirmPassword) {
                setErrors((prev) => ({
                  ...prev,
                  confirmPassword: validateConfirmPassword(val, confirmPassword),
                }));
              }
            }}
            onBlur={() => handleBlur('password')}
            error={errors.password}
          />

          {password.length > 0 && (
            <div className="flex items-center gap-3 px-0.5">
              <div className="grid flex-1 grid-cols-4 gap-1.5">
                {[1, 2, 3, 4].map((level) => (
                  <div
                    key={level}
                    className={`h-1 rounded-full transition-colors duration-300 ${
                      strength.score >= level
                        ? STRENGTH_BAR_COLORS[strength.score]
                        : 'bg-[#3FBFC0]/15'
                    }`}
                  />
                ))}
              </div>
              <span className="text-[11px] font-medium text-[#53F2B8]">
                {strength.label}
              </span>
            </div>
          )}

          <ul
            aria-label="Password requirements"
            className="flex flex-wrap gap-x-4 gap-y-1 px-0.5 text-[11px]"
          >
            {PASSWORD_RULES.map(({ label, test }) => {
              const met = test(password);
              const Icon = met ? Check : Circle;
              return (
                <li
                  key={label}
                  className={`flex items-center gap-1.5 transition-colors ${
                    met ? 'text-[#53F2B8]' : 'text-[#D0FEFF]/60'
                  }`}
                >
                  <Icon className="h-3 w-3" aria-hidden="true" />
                  {label}
                  <span className="sr-only">{met ? ' (done)' : ' (needed)'}</span>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="space-y-2">
          <FormInput
            label="Confirm password"
            name="confirmPassword"
            autoComplete="new-password"
            placeholder="Re-enter your password"
            icon={Lock}
            isPassword
            value={confirmPassword}
            onChange={(e) => {
              const val = e.target.value;
              setConfirmPassword(val);
              if (touched.confirmPassword) {
                setErrors((prev) => ({
                  ...prev,
                  confirmPassword: validateConfirmPassword(password, val),
                }));
              }
            }}
            onBlur={() => handleBlur('confirmPassword')}
            error={errors.confirmPassword}
          />

          {passwordsMatch && (
            <p role="status" className="flex items-center gap-1.5 px-0.5 text-[11px] text-[#53F2B8]">
              <Check className="h-3 w-3" aria-hidden="true" />
              Passwords match
            </p>
          )}
        </div>

        <div className="pt-2">
          <MagneticButton
            type="submit"
            isLoading={isSubmitting}
            loadingText="Creating account..."
          >
            <span>Create account</span>
            <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
          </MagneticButton>
        </div>
      </form>
    </AuthLayout>
  );
}
