import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Mail,
  Send,
} from 'lucide-react';
import { AuthLayout } from '../layouts/AuthLayout';
import { FormInput } from '../components/FormInput';
import { MagneticButton } from '../components/MagneticButton';
import { useAuth } from '../hooks/useAuth';
import { type ForgotPasswordResult } from '../services/authService';
import { validateEmail } from '../utils/validation';

export function ForgotPassword() {
  const { requestPasswordReset } = useAuth();

  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState<string | undefined>();
  const [touched, setTouched] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState<ForgotPasswordResult | null>(
    null
  );

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setTouched(true);

    const err = validateEmail(email);
    setEmailError(err);
    if (err) return;

    setIsSubmitting(true);
    try {
      const result = await requestPasswordReset(email);
      setConfirmation(result);
    } catch {
      setFormError('Unable to process reset request. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthLayout
      eyebrow="Credential Recovery"
      title={confirmation ? 'Check your inbox' : 'Reset your password'}
      subtitle={
        confirmation
          ? 'If an account matches that address, recovery instructions have been dispatched.'
          : 'Enter the email associated with your operator account to receive a reset link.'
      }
      footer={
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 font-medium text-[#65E8D0] transition-colors hover:text-[#D8B878]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to sign in
        </Link>
      }
    >
      <AnimatePresence mode="wait">
        {!confirmation ? (
          <motion.form
            key="forgot-form"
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
                className="flex items-start gap-2.5 rounded-xl border border-rose-400/35 bg-rose-500/10 px-3.5 py-3 text-xs text-rose-200"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                <span>{formError}</span>
              </div>
            )}

            <FormInput
              label="Account email"
              type="email"
              name="email"
              autoComplete="email"
              placeholder="operator@aethergrid.io"
              icon={Mail}
              value={email}
              onChange={(e) => {
                const val = e.target.value;
                setEmail(val);
                if (touched) setEmailError(validateEmail(val));
              }}
              onBlur={() => {
                setTouched(true);
                setEmailError(validateEmail(email));
              }}
              error={emailError}
            />

            <div className="pt-2">
              <MagneticButton
                type="submit"
                isLoading={isSubmitting}
                loadingText="Dispatching reset link..."
              >
                <Send className="h-4 w-4" />
                <span>Send reset instructions</span>
              </MagneticButton>
            </div>
          </motion.form>
        ) : (
          <motion.div
            key="forgot-confirmation"
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.97 }}
            transition={{ duration: 0.28 }}
            className="space-y-5"
          >
            <div className="rounded-2xl border border-[#65E8D0]/25 bg-[#080B20]/70 p-5">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#65E8D0]/15 text-[#65E8D0]">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
                <div className="space-y-1 text-xs leading-relaxed text-[#F5F5FA]/75">
                  <p className="text-sm font-semibold text-[#F5F5FA]">
                    Reset link queued
                  </p>
                  <p>
                    We sent password recovery instructions to{' '}
                    <span className="font-semibold text-[#65E8D0]">
                      {confirmation.email}
                    </span>
                    . The link remains valid for 30 minutes.
                  </p>
                </div>
              </div>
            </div>

            {/* Simulated Email Link Action for Local Mock Testing */}
            <div className="rounded-xl border border-[#D8B878]/25 bg-[#D8B878]/8 p-3.5 text-xs text-[#D8B878]/90">
              <div className="mb-2 font-medium">
                Mock Mode Preview — Simulated Email Link
              </div>
              <Link
                to={`/reset-password?email=${encodeURIComponent(
                  confirmation.email
                )}&token=${encodeURIComponent(confirmation.simulatedResetToken)}`}
                className="inline-flex items-center gap-1.5 font-semibold text-[#F5F5FA] underline decoration-[#D8B878]/60 underline-offset-4 transition-colors hover:text-[#65E8D0]"
              >
                <span>Open Reset Password screen</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <button
              type="button"
              onClick={() => setConfirmation(null)}
              data-cursor="interactive"
              className="w-full rounded-xl border border-white/12 bg-white/[0.03] px-4 py-2.5 text-xs font-medium text-[#F5F5FA]/80 transition-colors hover:border-[#6655D9]/50 hover:bg-[#6655D9]/15 hover:text-[#F5F5FA]"
            >
              Use a different email address
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </AuthLayout>
  );
}
