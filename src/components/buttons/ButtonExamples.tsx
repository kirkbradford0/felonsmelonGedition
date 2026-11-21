'use client';

import React, { useState } from 'react';
import {
  FMNewUserTourButton,
  FMReturningUserButton,
  FMTourClickHereButton,
  FMTourHighlight,
  FMContinueButton,
  FMSecondaryButton,
  FMSignalButton,
  FMLearnMoreButton,
  FMSkipButton,
  FMButtonGroup,
  FMButton,
} from './FMButtons';

/**
 * ─────────────────────────────────────────────────────────────────────
 * Real-World Button Usage Examples
 * ─────────────────────────────────────────────────────────────────────
 * Integration examples showing how to use buttons in actual flows
 */

// ─────────────────────────────────────────────────────────────────────
// EXAMPLE 1: Landing Page - New User vs Returning User
// ─────────────────────────────────────────────────────────────────────

export function LandingPageExample() {
  const [isNewUser] = useState(true); // In real app, detect from auth/analytics

  return (
    <section className="min-h-screen bg-[var(--fm-bg)] flex items-center justify-center py-20 px-5">
      <div className="max-w-2xl text-center space-y-8">
        <div>
          <h1 className="fm-display text-5xl font-bold text-[var(--fm-cream)] mb-4">
            Rise Above. Rise Forward.
          </h1>
          <p className="text-xl text-[var(--fm-muted)] leading-relaxed">
            Your criminal past doesn't define your future. We provide the tools,
            narrative, and network to prove your transformation.
          </p>
        </div>

        {isNewUser ? (
          <div>
            <FMNewUserTourButton
              isNewUser={true}
              onClick={() => console.log('Starting new user tour')}
            />
            <p className="text-sm text-[var(--fm-muted)] mt-6">
              ↑ Click to see your personalized journey
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <FMReturningUserButton onClick={() => console.log('Going to dashboard')}>
              Welcome Back - View Dashboard
            </FMReturningUserButton>
            <FMButton variant="ghost" size="sm">
              Not you? Sign out
            </FMButton>
          </div>
        )}
      </div>
    </section>
  );
}

// ─────────────────────────────────────────────────────────────────────
// EXAMPLE 2: Onboarding Flow - Multi-Step Tour
// ─────────────────────────────────────────────────────────────────────

export function OnboardingFlowExample() {
  const [currentStep, setCurrentStep] = useState(1);
  const totalSteps = 4;

  const steps = [
    {
      title: 'Welcome to Felons Melon',
      description: 'We help formerly incarcerated people prove their transformation.',
      action: 'Get Started',
    },
    {
      title: 'Build Your Proof Profile',
      description: 'Document your achievements, skills, and transformation.',
      action: 'Create Profile',
    },
    {
      title: 'Connect with Coaches',
      description: 'Get guidance from mentors who understand your journey.',
      action: 'View Coaches',
    },
    {
      title: 'Find Opportunities',
      description: 'Access job opportunities from employers who value your growth.',
      action: 'Explore Jobs',
    },
  ];

  const currentStepData = steps[currentStep - 1];

  return (
    <section className="min-h-screen bg-[var(--fm-bg)] flex items-center justify-center py-20 px-5">
      <div className="w-full max-w-lg space-y-8">
        {/* PROGRESS INDICATOR */}
        <div className="space-y-2">
          <div className="flex justify-between items-center mb-4">
            <span className="text-sm font-semibold text-[var(--fm-melon)]">
              STEP {currentStep} OF {totalSteps}
            </span>
            <div className="flex gap-1">
              {Array.from({ length: totalSteps }).map((_, i) => (
                <div
                  key={i}
                  className={`h-1 rounded-full flex-1 transition-all ${
                    i < currentStep
                      ? 'bg-[var(--fm-melon)]'
                      : 'bg-[var(--fm-border)]'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>

        {/* STEP CONTENT */}
        <div className="bg-[var(--fm-surface-raised)] border border-[var(--fm-border)] rounded-lg p-8 space-y-6">
          <div>
            <h2 className="fm-display text-2xl font-bold text-[var(--fm-cream)] mb-3">
              {currentStepData.title}
            </h2>
            <p className="text-[var(--fm-muted)] leading-relaxed">
              {currentStepData.description}
            </p>
          </div>

          {/* TOUR HIGHLIGHT BUTTON */}
          <div className="bg-[var(--fm-surface)] p-4 rounded-lg border border-[rgba(0,255,65,0.16)]">
            <p className="text-xs font-semibold text-[var(--fm-melon)] uppercase tracking-wider mb-3">
              ✓ Key Point
            </p>
            <p className="text-[var(--fm-cream)] text-sm">
              This step is crucial for building your credibility.
            </p>
          </div>
        </div>

        {/* ACTION BUTTONS */}
        <FMButtonGroup direction="column" gap="md">
          <FMTourClickHereButton
            tourStep={currentStep}
            onClick={() => setCurrentStep(Math.min(currentStep + 1, totalSteps))}
          >
            {currentStep === totalSteps ? 'Complete Setup' : 'Next Step'}
          </FMTourClickHereButton>

          <FMSkipButton onClick={() => console.log('Skipped onboarding')} />
        </FMButtonGroup>

        {/* STEP NAVIGATION */}
        {currentStep > 1 && (
          <FMButton
            variant="ghost"
            size="sm"
            className="w-full"
            onClick={() => setCurrentStep(currentStep - 1)}
          >
            ← Back to Previous Step
          </FMButton>
        )}
      </div>
    </section>
  );
}

// ─────────────────────────────────────────────────────────────────────
// EXAMPLE 3: Feature Card with Multiple Actions
// ─────────────────────────────────────────────────────────────────────

export function FeatureCardExample() {
  return (
    <section className="min-h-screen bg-[var(--fm-bg)] py-20 px-5">
      <div className="max-w-4xl mx-auto grid md:grid-cols-2 gap-6">
        {/* CARD 1: Proof Profile */}
        <div className="bg-[var(--fm-surface-raised)] border border-[var(--fm-border)] rounded-lg p-6 space-y-4">
          <div>
            <h3 className="text-xl font-bold text-[var(--fm-cream)] mb-2">
              Build Your Proof
            </h3>
            <p className="text-[var(--fm-muted)] text-sm">
              Create a comprehensive profile that shows your transformation
            </p>
          </div>

          <FMButtonGroup direction="column" gap="sm">
            <FMReturningUserButton className="w-full justify-center">
              Start Building
            </FMReturningUserButton>
            <FMLearnMoreButton className="w-full justify-center">
              How Proof Works
            </FMLearnMoreButton>
          </FMButtonGroup>
        </div>

        {/* CARD 2: Coach Network */}
        <div className="bg-[var(--fm-surface-raised)] border border-[var(--fm-border)] rounded-lg p-6 space-y-4">
          <div>
            <h3 className="text-xl font-bold text-[var(--fm-cream)] mb-2">
              Connect with Coaches
            </h3>
            <p className="text-[var(--fm-muted)] text-sm">
              Get guidance from mentors who've walked the same path
            </p>
          </div>

          <FMButtonGroup direction="column" gap="sm">
            <FMContinueButton className="w-full justify-center">
              View Coaches
            </FMContinueButton>
            <FMTourHighlight className="w-full justify-center">
              New: Video Coaching
            </FMTourHighlight>
          </FMButtonGroup>
        </div>

        {/* CARD 3: Job Opportunities */}
        <div className="bg-[var(--fm-surface-raised)] border border-[var(--fm-border)] rounded-lg p-6 space-y-4">
          <div>
            <h3 className="text-xl font-bold text-[var(--fm-cream)] mb-2">
              Find Jobs
            </h3>
            <p className="text-[var(--fm-muted)] text-sm">
              Access opportunities with employers committed to second chances
            </p>
          </div>

          <FMButtonGroup direction="column" gap="sm">
            <FMButton variant="primary" className="w-full justify-center">
              Search Jobs
            </FMButton>
            <FMButton variant="ghost" size="sm" className="w-full justify-center">
              View All Features
            </FMButton>
          </FMButtonGroup>
        </div>

        {/* CARD 4: Limited Time Offer */}
        <div className="bg-[linear-gradient(135deg,rgba(255,90,122,0.1),rgba(0,255,65,0.05))] border border-[rgba(255,90,122,0.28)] rounded-lg p-6 space-y-4">
          <div>
            <p className="fm-kicker text-[var(--fm-pink)] mb-2">⚡ LIMITED TIME</p>
            <h3 className="text-xl font-bold text-[var(--fm-cream)] mb-2">
              Early Bird Pricing
            </h3>
            <p className="text-[var(--fm-muted)] text-sm">
              Get 50% off premium features through end of month
            </p>
          </div>

          <FMButtonGroup direction="column" gap="sm">
            <FMSignalButton className="w-full justify-center">
              Claim Offer Now
            </FMSignalButton>
            <FMButton variant="ghost" size="sm" className="w-full justify-center">
              See All Plans
            </FMButton>
          </FMButtonGroup>
        </div>
      </div>
    </section>
  );
}

// ─────────────────────────────────────────────────────────────────────
// EXAMPLE 4: Form with Submit Actions
// ─────────────────────────────────────────────────────────────────────

export function FormExample() {
  const [isLoading, setIsLoading] = useState(false);
  const [formState, setFormState] = useState('default');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setFormState('loading');

    // Simulate API call
    await new Promise((resolve) => setTimeout(resolve, 2000));

    setFormState('success');
    setIsLoading(false);

    // Reset after 3 seconds
    setTimeout(() => {
      setFormState('default');
    }, 3000);
  };

  return (
    <section className="min-h-screen bg-[var(--fm-bg)] flex items-center justify-center py-20 px-5">
      <div className="w-full max-w-md">
        <form onSubmit={handleSubmit} className="bg-[var(--fm-surface-raised)] border border-[var(--fm-border)] rounded-lg p-8 space-y-6">
          <div>
            <h2 className="fm-display text-2xl font-bold text-[var(--fm-cream)] mb-2">
              Create Account
            </h2>
            <p className="text-[var(--fm-muted)]">
              Start building your proof profile today
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-[var(--fm-cream)] mb-2">
                Full Name
              </label>
              <input
                type="text"
                className="fm-input w-full"
                placeholder="John Doe"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-[var(--fm-cream)] mb-2">
                Email Address
              </label>
              <input
                type="email"
                className="fm-input w-full"
                placeholder="john@example.com"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-[var(--fm-cream)] mb-2">
                Password
              </label>
              <input
                type="password"
                className="fm-input w-full"
                placeholder="••••••••"
              />
            </div>
          </div>

          <FMButtonGroup direction="column" gap="md">
            <button
              type="submit"
              disabled={isLoading}
              className={`${
                formState === 'success'
                  ? 'fm-button-success'
                  : ''
              }`}
            >
              <FMButton
                type="submit"
                variant="primary"
                size="lg"
                isLoading={isLoading}
                className="w-full justify-center"
              >
                {formState === 'success' ? '✓ Account Created' : 'Create Account'}
              </FMButton>
            </button>

            <FMSecondaryButton type="reset" className="w-full justify-center">
              Clear Form
            </FMSecondaryButton>
          </FMButtonGroup>

          <p className="text-xs text-[var(--fm-muted)] text-center">
            Already have an account?{' '}
            <span className="text-[var(--fm-melon)] cursor-pointer hover:underline">
              Sign in here
            </span>
          </p>
        </form>
      </div>
    </section>
  );
}

// ─────────────────────────────────────────────────────────────────────
// EXAMPLE 5: Modal with Decision
// ─────────────────────────────────────────────────────────────────────

export function ModalExample() {
  const [showModal, setShowModal] = useState(true);
  const [actionState, setActionState] = useState('default');

  const handleConfirm = async () => {
    setActionState('loading');
    await new Promise((resolve) => setTimeout(resolve, 1500));
    setActionState('success');
  };

  if (!showModal) {
    return (
      <section className="min-h-screen bg-[var(--fm-bg)] flex items-center justify-center p-5">
        <FMButton onClick={() => setShowModal(true)}>
          Show Modal Example
        </FMButton>
      </section>
    );
  }

  return (
    <section className="min-h-screen bg-[var(--fm-bg)] flex items-center justify-center p-5">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-sm"
        onClick={() => setShowModal(false)}
      />

      {/* Modal */}
      <div className="relative bg-[var(--fm-surface)] border border-[var(--fm-border)] rounded-lg p-8 max-w-md w-full shadow-2xl space-y-6">
        <div>
          <h2 className="text-2xl font-bold text-[var(--fm-cream)] mb-2">
            Share Your Proof?
          </h2>
          <p className="text-[var(--fm-muted)]">
            Make your profile visible to employers. You can adjust your privacy settings
            anytime.
          </p>
        </div>

        {actionState === 'success' && (
          <div className="bg-[rgba(0,255,65,0.1)] border border-[rgba(0,255,65,0.28)] rounded-lg p-4">
            <p className="text-[var(--fm-melon)] font-semibold">
              ✓ Profile visibility updated successfully
            </p>
          </div>
        )}

        <FMButtonGroup direction="column" gap="md">
          <FMContinueButton
            onClick={handleConfirm}
            isLoading={actionState === 'loading'}
            className="w-full justify-center"
          >
            {actionState === 'success' ? '✓ Shared' : 'Share Profile'}
          </FMContinueButton>

          <FMSecondaryButton
            onClick={() => setShowModal(false)}
            disabled={actionState === 'loading'}
            className="w-full justify-center"
          >
            Keep Private
          </FMSecondaryButton>
        </FMButtonGroup>

        <FMButton
          variant="ghost"
          size="sm"
          className="w-full justify-center"
          onClick={() => setShowModal(false)}
        >
          Learn More About Privacy
        </FMButton>
      </div>
    </section>
  );
}

/**
 * ─────────────────────────────────────────────────────────────────────
 * ALL EXAMPLES SHOWCASE
 * ─────────────────────────────────────────────────────────────────────
 */

export function AllExamples() {
  const [activeExample, setActiveExample] = useState(0);

  const examples = [
    { title: 'Landing Page', component: <LandingPageExample /> },
    { title: 'Onboarding Flow', component: <OnboardingFlowExample /> },
    { title: 'Feature Cards', component: <FeatureCardExample /> },
    { title: 'Form Example', component: <FormExample /> },
    { title: 'Modal Example', component: <ModalExample /> },
  ];

  return (
    <div className="bg-[var(--fm-bg)]">
      {/* NAVIGATION */}
      <nav className="sticky top-0 z-50 bg-[var(--fm-surface)] border-b border-[var(--fm-border)] backdrop-blur-sm">
        <div className="max-w-6xl mx-auto px-5 py-4 flex gap-2 overflow-x-auto">
          {examples.map((example, i) => (
            <button
              key={i}
              onClick={() => setActiveExample(i)}
              className={`px-4 py-2 rounded-lg font-semibold text-sm transition-all whitespace-nowrap ${
                activeExample === i
                  ? 'bg-[var(--fm-melon)] text-black'
                  : 'bg-[var(--fm-surface-raised)] text-[var(--fm-cream)] hover:text-[var(--fm-melon)]'
              }`}
            >
              {example.title}
            </button>
          ))}
        </div>
      </nav>

      {/* CONTENT */}
      <div key={activeExample}>{examples[activeExample].component}</div>
    </div>
  );
}
