import React from 'react';

/**
 * ─────────────────────────────────────────────────────────────────────
 * Felons Melon Custom Button System
 * ─────────────────────────────────────────────────────────────────────
 * A comprehensive set of buttons tailored for Felonsmelon.com user flows:
 * - New User Tour Buttons
 * - Returning User CTAs
 * - Tour "Click Here" Variants
 * - Common Action Buttons
 * - Special State Indicators
 */

// ─────────────────────────────────────────────────────────────────────
// TYPE DEFINITIONS
// ─────────────────────────────────────────────────────────────────────

type ButtonSize = 'sm' | 'md' | 'lg' | 'xl';
type ButtonVariant = 'primary' | 'secondary' | 'signal' | 'ghost' | 'outline';
type ButtonState = 'default' | 'loading' | 'disabled' | 'success';

interface FMButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  state?: ButtonState;
  icon?: React.ReactNode;
  iconPosition?: 'left' | 'right';
  isLoading?: boolean;
  children?: React.ReactNode;
}

interface FMTourButtonProps extends FMButtonProps {
  tourStep?: number;
  isNewUser?: boolean;
}

// ─────────────────────────────────────────────────────────────────────
// SIZE CONFIGURATIONS
// ─────────────────────────────────────────────────────────────────────

const sizeStyles = {
  sm: 'px-3 py-1.5 text-xs font-semibold uppercase',
  md: 'px-4 py-2.5 text-sm font-semibold uppercase',
  lg: 'px-5 py-3 text-sm font-semibold uppercase',
  xl: 'px-6 py-4 text-base font-semibold uppercase',
};

const baseStyles = 'inline-flex items-center justify-center gap-2 rounded-lg transition-all duration-150 ease-out cursor-pointer focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-[#0a0a0a] active:scale-95';

// ─────────────────────────────────────────────────────────────────────
// VARIANT STYLES
// ─────────────────────────────────────────────────────────────────────

const variantStyles = {
  primary: `
    border border-[var(--fm-melon)] bg-[var(--fm-melon)] text-[#000000] font-bold
    hover:bg-[#00e63a] hover:border-[#00e63a] hover:shadow-[0_0_24px_rgba(0,255,65,0.32)]
    focus:ring-[rgba(0,255,65,0.5)]
    disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-[var(--fm-melon)]
  `,
  secondary: `
    border border-[var(--fm-border)] bg-transparent text-[var(--fm-cream)]
    hover:border-[var(--fm-gold)] hover:bg-[rgba(201,168,76,0.12)] hover:text-[var(--fm-gold-light)]
    focus:ring-[rgba(255,215,0,0.4)]
    disabled:opacity-50 disabled:cursor-not-allowed
  `,
  signal: `
    border border-[rgba(255,90,122,0.48)] bg-[linear-gradient(180deg,rgba(255,90,122,0.22),rgba(255,90,122,0.14))]
    text-[#fff4f7]
    hover:border-[rgba(255,90,122,0.82)] hover:shadow-[0_0_22px_rgba(255,90,122,0.28)]
    focus:ring-[rgba(255,90,122,0.4)]
    disabled:opacity-50 disabled:cursor-not-allowed
  `,
  ghost: `
    border border-transparent bg-transparent text-[var(--fm-cream)]
    hover:text-[var(--fm-melon)] hover:border-[rgba(0,255,65,0.28)]
    focus:ring-[rgba(0,255,65,0.3)]
    disabled:opacity-50 disabled:cursor-not-allowed
  `,
  outline: `
    border-2 border-[var(--fm-melon)] bg-transparent text-[var(--fm-melon)]
    hover:bg-[rgba(0,255,65,0.12)] hover:shadow-[0_0_20px_rgba(0,255,65,0.24)]
    focus:ring-[rgba(0,255,65,0.5)]
    disabled:opacity-50 disabled:cursor-not-allowed
  `,
};

// ─────────────────────────────────────────────────────────────────────
// BASE BUTTON COMPONENT
// ─────────────────────────────────────────────────────────────────────

export const FMButton = React.forwardRef<HTMLButtonElement, FMButtonProps>(
  (
    {
      variant = 'primary',
      size = 'md',
      state = 'default',
      icon,
      iconPosition = 'left',
      isLoading = false,
      className = '',
      disabled = false,
      children,
      ...props
    },
    ref
  ) => {
    const isDisabled = disabled || state === 'disabled' || isLoading;
    const isSuccess = state === 'success';

    return (
      <button
        ref={ref}
        disabled={isDisabled}
        className={`${baseStyles} ${sizeStyles[size]} ${variantStyles[variant]} ${isSuccess ? 'opacity-75' : ''} ${className}`}
        {...props}
      >
        {isLoading && (
          <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
        )}
        {!isLoading && icon && iconPosition === 'left' && <span>{icon}</span>}
        <span>{children}</span>
        {!isLoading && icon && iconPosition === 'right' && <span>{icon}</span>}
      </button>
    );
  }
);
FMButton.displayName = 'FMButton';

// ─────────────────────────────────────────────────────────────────────
// NEW USER TOUR BUTTON
// Entry point for first-time visitors - prominent, inviting CTA
// ─────────────────────────────────────────────────────────────────────

export const FMNewUserTourButton = React.forwardRef<HTMLButtonElement, FMTourButtonProps>(
  ({ tourStep = 1, isNewUser = true, className = '', ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={`
          relative px-6 py-3 text-base font-bold uppercase
          bg-[var(--fm-melon)] text-[#000000]
          border border-[var(--fm-melon)]
          rounded-full
          shadow-[0_0_32px_rgba(0,255,65,0.32)]
          hover:shadow-[0_0_48px_rgba(0,255,65,0.48)] hover:bg-[#00e63a]
          transition-all duration-200 ease-out
          focus:outline-none focus:ring-2 focus:ring-[rgba(0,255,65,0.6)] focus:ring-offset-2 focus:ring-offset-[#0a0a0a]
          active:scale-95
          ${isNewUser ? 'animate-pulse' : ''}
          ${className}
        `}
        {...props}
      >
        <span className="flex items-center justify-center gap-2">
          <span className="relative">
            Start Your Journey
            {isNewUser && (
              <span className="absolute -top-1 -right-2 h-2 w-2 rounded-full bg-[var(--fm-pink)] animate-pulse" />
            )}
          </span>
        </span>
      </button>
    );
  }
);
FMNewUserTourButton.displayName = 'FMNewUserTourButton';

// ─────────────────────────────────────────────────────────────────────
// RETURNING USER BUTTON
// Designed for users who've been before - less intrusive, quick access
// ─────────────────────────────────────────────────────────────────────

export const FMReturningUserButton = React.forwardRef<HTMLButtonElement, FMButtonProps>(
  ({ className = '', ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={`
          px-5 py-2.5 text-sm font-semibold uppercase
          bg-transparent text-[var(--fm-cream)]
          border border-[var(--fm-border)]
          rounded-lg
          hover:border-[var(--fm-melon)] hover:text-[var(--fm-melon)]
          hover:shadow-[0_0_16px_rgba(0,255,65,0.16)]
          transition-all duration-150 ease-out
          focus:outline-none focus:ring-2 focus:ring-[rgba(0,255,65,0.4)] focus:ring-offset-2 focus:ring-offset-[#0a0a0a]
          active:scale-95
          ${className}
        `}
        {...props}
      />
    );
  }
);
FMReturningUserButton.displayName = 'FMReturningUserButton';

// ─────────────────────────────────────────────────────────────────────
// TOUR CLICK HERE BUTTONS
// Guidance buttons throughout the experience - friendly & instructional
// ─────────────────────────────────────────────────────────────────────

export const FMTourClickHereButton = React.forwardRef<HTMLButtonElement, FMTourButtonProps>(
  ({ tourStep = 1, className = '', children, ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={`
          relative px-4 py-2 text-xs font-bold uppercase tracking-wider
          bg-[linear-gradient(180deg,rgba(0,255,65,0.2),rgba(0,255,65,0.08))]
          text-[var(--fm-melon)]
          border border-[rgba(0,255,65,0.48)]
          rounded-md
          shadow-[0_0_16px_rgba(0,255,65,0.12)]
          hover:shadow-[0_0_24px_rgba(0,255,65,0.24)] hover:border-[rgba(0,255,65,0.72)]
          transition-all duration-150 ease-out
          focus:outline-none focus:ring-2 focus:ring-[rgba(0,255,65,0.5)] focus:ring-offset-2 focus:ring-offset-[#0a0a0a]
          active:scale-95
          before:absolute before:inset-0 before:rounded-md before:pointer-events-none
          ${tourStep > 1 ? 'opacity-75' : 'animate-pulse'}
          ${className}
        `}
        {...props}
      >
        <span className="relative flex items-center justify-center gap-1">
          ↓ {children}
        </span>
      </button>
    );
  }
);
FMTourClickHereButton.displayName = 'FMTourClickHereButton';

// ─────────────────────────────────────────────────────────────────────
// GHOST TOUR HIGHLIGHT
// Subtle tour pointer for less intrusive guidance
// ─────────────────────────────────────────────────────────────────────

export const FMTourHighlight = React.forwardRef<HTMLButtonElement, FMTourButtonProps>(
  ({ tourStep = 1, className = '', children, ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={`
          px-3 py-1.5 text-xs font-semibold uppercase
          bg-transparent text-[var(--fm-melon)]
          border border-[rgba(0,255,65,0.28)]
          rounded-md
          hover:border-[rgba(0,255,65,0.72)] hover:text-[#00ff41]
          transition-all duration-150 ease-out
          focus:outline-none focus:ring-2 focus:ring-[rgba(0,255,65,0.3)] focus:ring-offset-2 focus:ring-offset-[#0a0a0a]
          active:scale-95
          ${className}
        `}
        {...props}
      >
        {children}
      </button>
    );
  }
);
FMTourHighlight.displayName = 'FMTourHighlight';

// ─────────────────────────────────────────────────────────────────────
// COMMON ACTION BUTTONS
// ─────────────────────────────────────────────────────────────────────

export const FMButtonGroup = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement> & { direction?: 'row' | 'column'; gap?: 'sm' | 'md' | 'lg' }
>(
  ({ direction = 'row', gap = 'md', className = '', ...props }, ref) => {
    const gapClasses = {
      sm: 'gap-2',
      md: 'gap-4',
      lg: 'gap-6',
    };

    return (
      <div
        ref={ref}
        className={`flex flex-${direction} ${gapClasses[gap]} ${className}`}
        {...props}
      />
    );
  }
);
FMButtonGroup.displayName = 'FMButtonGroup';

// ─────────────────────────────────────────────────────────────────────
// ACTION: Proceed / Next / Continue
// ─────────────────────────────────────────────────────────────────────

export const FMContinueButton = React.forwardRef<HTMLButtonElement, FMButtonProps>(
  (props, ref) => <FMButton ref={ref} variant="primary" size="lg" {...props} />
);
FMContinueButton.displayName = 'FMContinueButton';

// ─────────────────────────────────────────────────────────────────────
// ACTION: Secondary / Cancel / Go Back
// ─────────────────────────────────────────────────────────────────────

export const FMSecondaryButton = React.forwardRef<HTMLButtonElement, FMButtonProps>(
  (props, ref) => <FMButton ref={ref} variant="secondary" size="lg" {...props} />
);
FMSecondaryButton.displayName = 'FMSecondaryButton';

// ─────────────────────────────────────────────────────────────────────
// ACTION: Signal / Alert / Important CTA
// Used for high-priority actions or notifications
// ─────────────────────────────────────────────────────────────────────

export const FMSignalButton = React.forwardRef<HTMLButtonElement, FMButtonProps>(
  (props, ref) => <FMButton ref={ref} variant="signal" size="lg" {...props} />
);
FMSignalButton.displayName = 'FMSignalButton';

// ─────────────────────────────────────────────────────────────────────
// ACTION: Learn More / Info / Expand
// ─────────────────────────────────────────────────────────────────────

export const FMLearnMoreButton = React.forwardRef<HTMLButtonElement, FMButtonProps>(
  ({ children = 'Learn More', ...props }, ref) => (
    <FMButton ref={ref} variant="ghost" size="md" {...props}>
      {children}
    </FMButton>
  )
);
FMLearnMoreButton.displayName = 'FMLearnMoreButton';

// ─────────────────────────────────────────────────────────────────────
// ACTION: Skip / Later / Not Now
// ─────────────────────────────────────────────────────────────────────

export const FMSkipButton = React.forwardRef<HTMLButtonElement, FMButtonProps>(
  ({ children = 'Skip for Now', ...props }, ref) => (
    <FMButton ref={ref} variant="ghost" size="sm" {...props}>
      {children}
    </FMButton>
  )
);
FMSkipButton.displayName = 'FMSkipButton';

// ─────────────────────────────────────────────────────────────────────
// DEMO / SHOWCASE
// ─────────────────────────────────────────────────────────────────────

export function FMButtonShowcase() {
  const [tourStep, setTourStep] = React.useState(1);

  return (
    <div className="space-y-8 p-8 bg-[var(--fm-bg)] min-h-screen">
      {/* HEADER */}
      <div>
        <h1 className="fm-display text-4xl font-bold text-[var(--fm-cream)] mb-2">
          Felons Melon Button System
        </h1>
        <p className="text-[var(--fm-muted)] text-lg">
          Custom buttons designed for user onboarding and key actions
        </p>
      </div>

      {/* NEW USER BUTTONS */}
      <section className="space-y-4">
        <h2 className="fm-kicker text-[var(--fm-melon)]">New User Flow</h2>
        <div className="bg-[var(--fm-surface)] p-6 rounded-lg border border-[var(--fm-border)] space-y-4">
          <FMNewUserTourButton isNewUser={true} onClick={() => alert('Starting tour...')} />
          <p className="text-[var(--fm-muted)] text-sm">
            Prominent, glowing entry point with pulsing indicator for first-time visitors
          </p>
        </div>
      </section>

      {/* RETURNING USER BUTTONS */}
      <section className="space-y-4">
        <h2 className="fm-kicker text-[var(--fm-melon)]">Returning User Flow</h2>
        <div className="bg-[var(--fm-surface)] p-6 rounded-lg border border-[var(--fm-border)] space-y-4">
          <FMReturningUserButton onClick={() => alert('Welcome back!')}>
            Continue to Dashboard
          </FMReturningUserButton>
          <p className="text-[var(--fm-muted)] text-sm">
            Subtle, friendly access for existing users
          </p>
        </div>
      </section>

      {/* TOUR GUIDANCE BUTTONS */}
      <section className="space-y-4">
        <h2 className="fm-kicker text-[var(--fm-melon)]">Tour Guidance</h2>
        <div className="bg-[var(--fm-surface)] p-6 rounded-lg border border-[var(--fm-border)] space-y-6">
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-[var(--fm-cream)]">Click Here Buttons (Step {tourStep})</h3>
            <FMTourClickHereButton tourStep={tourStep} onClick={() => setTourStep(2)}>
              Click Here to Begin
            </FMTourClickHereButton>
          </div>
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-[var(--fm-cream)]">Tour Highlights</h3>
            <div className="flex gap-3 flex-wrap">
              <FMTourHighlight tourStep={tourStep}>Next Step</FMTourHighlight>
              <FMTourHighlight tourStep={tourStep}>Learn More</FMTourHighlight>
            </div>
          </div>
        </div>
      </section>

      {/* STANDARD ACTION BUTTONS */}
      <section className="space-y-4">
        <h2 className="fm-kicker text-[var(--fm-melon)]">Standard Actions</h2>
        <div className="bg-[var(--fm-surface)] p-6 rounded-lg border border-[var(--fm-border)] space-y-4">
          <FMButtonGroup direction="row" gap="md">
            <FMContinueButton>Continue</FMContinueButton>
            <FMSecondaryButton>Cancel</FMSecondaryButton>
          </FMButtonGroup>
        </div>
      </section>

      {/* SIGNAL / ALERT BUTTONS */}
      <section className="space-y-4">
        <h2 className="fm-kicker text-[var(--fm-melon)]">Important Actions</h2>
        <div className="bg-[var(--fm-surface)] p-6 rounded-lg border border-[var(--fm-border)] space-y-4">
          <FMSignalButton>Take Action Now</FMSignalButton>
        </div>
      </section>

      {/* SECONDARY ACTIONS */}
      <section className="space-y-4">
        <h2 className="fm-kicker text-[var(--fm-melon)]">Secondary Actions</h2>
        <div className="bg-[var(--fm-surface)] p-6 rounded-lg border border-[var(--fm-border)] space-y-4">
          <FMButtonGroup direction="column" gap="sm">
            <FMLearnMoreButton>Learn More About This Feature</FMLearnMoreButton>
            <FMSkipButton />
          </FMButtonGroup>
        </div>
      </section>

      {/* SIZE VARIANTS */}
      <section className="space-y-4">
        <h2 className="fm-kicker text-[var(--fm-melon)]">Size Variants</h2>
        <div className="bg-[var(--fm-surface)] p-6 rounded-lg border border-[var(--fm-border)] space-y-4">
          <div className="flex gap-4 items-center flex-wrap">
            <FMButton size="sm">Small</FMButton>
            <FMButton size="md">Medium</FMButton>
            <FMButton size="lg">Large</FMButton>
            <FMButton size="xl">Extra Large</FMButton>
          </div>
        </div>
      </section>

      {/* VARIANT STYLES */}
      <section className="space-y-4">
        <h2 className="fm-kicker text-[var(--fm-melon)]">Variant Styles</h2>
        <div className="bg-[var(--fm-surface)] p-6 rounded-lg border border-[var(--fm-border)] space-y-4">
          <div className="flex gap-3 flex-wrap">
            <FMButton variant="primary">Primary</FMButton>
            <FMButton variant="secondary">Secondary</FMButton>
            <FMButton variant="signal">Signal</FMButton>
            <FMButton variant="ghost">Ghost</FMButton>
            <FMButton variant="outline">Outline</FMButton>
          </div>
        </div>
      </section>

      {/* STATES */}
      <section className="space-y-4">
        <h2 className="fm-kicker text-[var(--fm-melon)]">Button States</h2>
        <div className="bg-[var(--fm-surface)] p-6 rounded-lg border border-[var(--fm-border)] space-y-4">
          <div className="flex gap-3 flex-wrap">
            <FMButton state="default">Default</FMButton>
            <FMButton isLoading>Loading</FMButton>
            <FMButton disabled>Disabled</FMButton>
            <FMButton state="success">Success</FMButton>
          </div>
        </div>
      </section>
    </div>
  );
}
