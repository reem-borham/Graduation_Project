import { useId, useState, type InputHTMLAttributes } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Eye, EyeOff, type LucideIcon } from 'lucide-react';

interface FormInputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> {
  label: string;
  icon: LucideIcon;
  error?: string;
  isPassword?: boolean;
  rightSlot?: React.ReactNode;
}

export function FormInput({
  label,
  icon: Icon,
  error,
  isPassword = false,
  rightSlot,
  type = 'text',
  className = '',
  ...rest
}: FormInputProps) {
  const inputId = useId();
  const [showPassword, setShowPassword] = useState(false);
  const [isFocused, setIsFocused] = useState(false);

  const effectiveType = isPassword ? (showPassword ? 'text' : 'password') : type;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor={inputId}
          className="block text-xs font-medium tracking-wide text-[#D0FEFF]/90"
        >
          {label}
        </label>
        {rightSlot}
      </div>

      <div className="relative">
        {/* Subtle ambient focus halo */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -inset-[1px] rounded-xl transition-opacity duration-300 ${
            error
              ? 'bg-gradient-to-r from-rose-500/70 to-amber-400/60 opacity-100'
              : isFocused
              ? 'bg-gradient-to-r from-[#3FBFC0]/90 via-[#53F2B8]/85 to-[#FFE14D]/80 opacity-100'
              : 'opacity-0'
          }`}
        />

        <div className="relative flex items-center rounded-xl border border-white/12 bg-[#040D24]/90 backdrop-blur-md transition-colors duration-200 hover:border-[#3FBFC0]/40">
          <Icon
            aria-hidden="true"
            className={`ml-3.5 h-4 w-4 shrink-0 transition-colors duration-200 ${
              error
                ? 'text-rose-400'
                : isFocused
                ? 'text-[#53F2B8]'
                : 'text-[#3FBFC0]/70'
            }`}
          />

          <input
            id={inputId}
            type={effectiveType}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? `${inputId}-error` : undefined}
            onFocus={(e) => {
              setIsFocused(true);
              rest.onFocus?.(e);
            }}
            onBlur={(e) => {
              setIsFocused(false);
              rest.onBlur?.(e);
            }}
            className={`w-full bg-transparent px-3 py-3 text-sm text-[#F2FEFF] placeholder:text-[#D0FEFF]/40 focus:outline-none ${
              isPassword ? 'pr-11' : 'pr-3.5'
            } ${className}`}
            {...rest}
          />

          {isPassword && (
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              data-cursor="interactive"
              className="absolute right-2.5 flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[#D0FEFF]/65 transition-colors hover:bg-[#1C618B]/40 hover:text-[#53F2B8] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#53F2B8]"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          )}
        </div>
      </div>

      <AnimatePresence mode="wait">
        {error && (
          <motion.p
            id={`${inputId}-error`}
            role="alert"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.18 }}
            className="text-xs font-medium text-rose-300"
          >
            {error}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}
