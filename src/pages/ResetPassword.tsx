import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  KeyRound,
  Lock,
  Mail,
} from 'lucide-react';
import { AuthLayout } from '../layouts/AuthLayout';
import { FormInput } from '../components/FormInput';
import { MagneticButton } from '../components/MagneticButton';
import { useAuth } from '../hooks/useAuth';
import { AuthError, DEMO_OPERATOR_HINT } from '../services/authService';
import {
  evaluatePasswordStrength,
  validateConfirmPassword,
  validateEmail,
  validateNewPassword,
} from '../utils/validation';

interface FieldErrors {
  email?: string;
  newPassword?: string;
  confirmPassword?: string;
}

export function ResetPassword() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { resetPassword } = useAuth();

  const queryEmail = searchParams.get('email') ?? '';
  const queryToken = searchParams.get('token') ?? '';

  const [email, setEmail] = useState(queryEmail || DEMO_OPERATOR_HINT.email);
  const [token] = useState(queryToken || 'demo-reset-token');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [touched, setTouched] = useState<Record<keyof FieldErrors, boolean>>({
    email: false,
    newPassword: false,
    confirmPassword: false,
  });
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResetComplete, setIsResetComplete] = useState(false);

  const strength = evaluatePasswordStrength(newPassword);

  const handleBlur = (field: keyof FieldErrors) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    setErrors((prev) => {
      if (field === 'email') return { ...prev, email: validateEmail(email) };
      if (field === 'newPassword') {
        return {
          ...prev,
          newPassword: validateNewPassword(newPassword),
          confirmPassword: touched.confirmPassword
            ? validateConfirmPassword(newPassword, confirmPassword)
            : prev.confirmPassword,
        };
      }
      return {
        ...prev,
        confirmPassword: validateConfirmPassword(newPassword, confirmPassword),
      };
    });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const nextErrors: FieldErrors = {
      email: queryEmail ? undefined : validateEmail(email),
      newPassword: validateNewPassword(newPassword),
      confirmPassword: validateConfirmPassword(newPassword, confirmPassword),
    };

    setTouched({ email: true, newPassword: true, confirmPassword: true });
    setErrors(nextErrors);

    if (
      nextErrors.email ||
      nextErrors.newPassword ||
      nextErrors.confirmPassword
    ) {
      return;
    }

    setIsSubmitting(true);
    try {
      await resetPassword({ email, token, newPassword });
      setIsResetComplete(true);
    } catch (err) {
      if (err instanceof AuthError) {
        setFormError(err.message);
      } else {
        setFormError('Failed to update password. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const strengthBarColors = [
    'bg-[#3FBFC0]/20',
    'bg-rose-400',
    'bg-[#FFE14D]',
    'bg-[#3FBFC0]',
    'bg-[#53F2B8]',
  ];

  return (
    <AuthLayout
      eyebrow="Security Update"
      title={isResetComplete ? 'Password updated' : 'Set a new password'}
      subtitle={
        isResetComplete
          ? 'Your operator credentials have been rotated. You may now sign in.'
          : 'Choose a strong password to secure your Digital Twin session.'
      }
      footer={
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 font-medium text-[#53F2B8] transition-colors hover:text-[#FFE14D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE14D]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to sign in
        </Link>
      }
    >
      <AnimatePresence mode="wait">
        {!isResetComplete ? (
          <motion.form
            key="reset-form"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.25 }}
            onSubmit={handleSubmit}
            noValidate
            className="space-y-4"
          >
            {formError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-rose-400/40 bg-rose-500/15 px-3.5 py-3 text-xs text-rose-100"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" aria-hidden="true" />
                <span>{formError}</span>
              </div>
            )}

            {!queryEmail && (
              <FormInput
                label="Account email"
                type="email"
                name="email"
                autoComplete="email"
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
            )}

            {queryEmail && (
              <div className="flex items-center gap-2 rounded-xl border border-[#3FBFC0]/30 bg-[#040D24]/85 px-3.5 py-2.5 text-xs text-[#D0FEFF]/80">
                <KeyRound className="h-3.5 w-3.5 text-[#53F2B8]" aria-hidden="true" />
                <span>
                  Updating password for{' '}
                  <strong className="text-[#D0FEFF]">{queryEmail}</strong>
                </span>
              </div>
            )}

            <div className="space-y-2">
              <FormInput
                label="New password"
                name="newPassword"
                autoComplete="new-password"
                placeholder="At least 8 characters with letters & numbers"
                icon={Lock}
                isPassword
                value={newPassword}
                onChange={(e) => {
                  const val = e.target.value;
                  setNewPassword(val);
                  if (touched.newPassword) {
                    setErrors((prev) => ({
                      ...prev,
                      newPassword: validateNewPassword(val),
                    }));
                  }
                  if (touched.confirmPassword) {
                    setErrors((prev) => ({
                      ...prev,
                      confirmPassword: validateConfirmPassword(val, confirmPassword),
                    }));
                  }
                }}
                onBlur={() => handleBlur('newPassword')}
                error={errors.newPassword}
              />

              {newPassword.length > 0 && (
                <div className="space-y-1 px-0.5">
                  <div className="grid grid-cols-4 gap-1.5">
                    {[1, 2, 3, 4].map((level) => (
                      <div
                        key={level}
                        className={`h-1 rounded-full transition-colors duration-300 ${
                          strength.score >= level
                            ? strengthBarColors[strength.score]
                            : 'bg-[#3FBFC0]/15'
                        }`}
                      />
                    ))}
                  </div>
                  <div className="flex justify-between text-[11px] text-[#D0FEFF]/65">
                    <span>Password strength</span>
                    <span className="font-medium text-[#53F2B8]">
                      {strength.label}
                    </span>
                  </div>
                </div>
              )}
            </div>

            <FormInput
              label="Confirm new password"
              name="confirmPassword"
              autoComplete="new-password"
              placeholder="Re-enter your new password"
              icon={Lock}
              isPassword
              value={confirmPassword}
              onChange={(e) => {
                const val = e.target.value;
                setConfirmPassword(val);
                if (touched.confirmPassword) {
                  setErrors((prev) => ({
                    ...prev,
                    confirmPassword: validateConfirmPassword(newPassword, val),
                  }));
                }
              }}
              onBlur={() => handleBlur('confirmPassword')}
              error={errors.confirmPassword}
            />

            <div className="pt-2">
              <MagneticButton
                type="submit"
                isLoading={isSubmitting}
                loadingText="Updating password..."
              >
                <span>Update password</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
              </MagneticButton>
            </div>
          </motion.form>
        ) : (
          <motion.div
            key="reset-success"
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.28 }}
            className="space-y-5"
          >
            <div className="rounded-2xl border border-[#53F2B8]/35 bg-[#040D24]/85 p-5">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#53F2B8]/15 text-[#53F2B8]">
                  <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="space-y-1 text-xs leading-relaxed text-[#D0FEFF]/80">
                  <p className="text-sm font-semibold text-[#D0FEFF]">
                    Credentials updated successfully
                  </p>
                  <p>
                    Your new password is active for{' '}
                    <span className="font-medium text-[#53F2B8]">{email}</span>.
                  </p>
                </div>
              </div>
            </div>

            <MagneticButton
              type="button"
              onClick={() => navigate('/login', { replace: true })}
            >
              <span>Continue to sign in</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </MagneticButton>
          </motion.div>
        )}
      </AnimatePresence>
    </AuthLayout>
  );
}
