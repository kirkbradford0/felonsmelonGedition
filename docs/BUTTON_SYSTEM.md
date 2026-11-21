# Felons Melon Custom Button System

A comprehensive button component library designed specifically for Felonsmelon.com user flows, onboarding experiences, and key actions.

## Overview

The button system consists of:
- **Base Button Component** (`FMButton`) - Core button with variants and states
- **Specialized Tour Buttons** - Designed for user onboarding flows
- **Action-Specific Buttons** - Common CTAs tailored for the platform
- **Animations & Effects** - Micro-interactions that guide user attention

## File Locations

- Components: `src/components/buttons/FMButtons.tsx`
- Styles: `src/styles/buttons.css`
- Documentation: `docs/BUTTON_SYSTEM.md`

---

## Core Button Component

### FMButton

The base button component supporting all variants, sizes, and states.

```tsx
import { FMButton } from '@/components/buttons/FMButtons';

<FMButton 
  variant="primary" 
  size="lg"
  onClick={() => {}}
>
  Click Me
</FMButton>
```

**Props:**
- `variant` - 'primary' | 'secondary' | 'signal' | 'ghost' | 'outline' (default: 'primary')
- `size` - 'sm' | 'md' | 'lg' | 'xl' (default: 'md')
- `state` - 'default' | 'loading' | 'disabled' | 'success' (default: 'default')
- `isLoading` - Shows spinner when true
- `icon` - Optional ReactNode icon
- `iconPosition` - 'left' | 'right' (default: 'left')
- `className` - Additional Tailwind classes
- `disabled` - Standard HTML disabled attribute

**Size Reference:**
- `sm` - Small, compact, secondary actions
- `md` - Medium, default size for most buttons
- `lg` - Large, primary actions
- `xl` - Extra large, hero/spotlight actions

**Variant Reference:**
| Variant | Use Case | Style |
|---------|----------|-------|
| `primary` | Main CTAs | Bright neon green background |
| `secondary` | Alternative actions | Transparent with border |
| `signal` | Alert/important | Pink gradient, attention-grabbing |
| `ghost` | Low-priority | Text-only with hover border |
| `outline` | Outlined style | Border-focused with glow |

---

## User Journey Buttons

### 1. New User Tour Button

Entry point for first-time visitors. Prominent, glowing, and inviting.

```tsx
import { FMNewUserTourButton } from '@/components/buttons/FMButtons';

<FMNewUserTourButton 
  isNewUser={true}
  onClick={startTour}
/>
```

**Characteristics:**
- Bright neon green (#00ff41) with glow effect
- Pulsing indicator dot on the right
- Large, rounded-full shape for prominence
- Built-in shadow animations
- Shows when user is detected as new

**Example Placement:**
- Hero section of landing page
- Modal for first-time visitors
- Onboarding entry flow

### 2. Returning User Button

Subtle, quick-access button for existing users.

```tsx
import { FMReturningUserButton } from '@/components/buttons/FMButtons';

<FMReturningUserButton onClick={goToDashboard}>
  Continue to Dashboard
</FMReturningUserButton>
```

**Characteristics:**
- Transparent background with subtle border
- Smaller than new user button (less intrusive)
- Glows green on hover
- Quick, friendly access feel

**Example Placement:**
- Top navigation for logged-in users
- Welcome back modal
- Quick-start section

### 3. Tour Click Here Button

Guidance buttons placed throughout the experience.

```tsx
import { FMTourClickHereButton } from '@/components/buttons/FMButtons';

<FMTourClickHereButton 
  tourStep={1}
  onClick={nextStep}
>
  Click Here to Begin
</FMTourClickHereButton>
```

**Props:**
- `tourStep` - Current step in tour sequence
- `isNewUser` - Optional, shows pulsing on step 1

**Characteristics:**
- Green gradient background with glow
- Down arrow indicator
- Pulses on initial steps, dims later
- Instructional feel with guided animations

**Example Placement:**
- Inline within onboarding steps
- Between sections to guide flow
- Call-to-action for tour progression

### 4. Tour Highlight (Subtle Pointer)

Less intrusive alternative for tour guidance.

```tsx
import { FMTourHighlight } from '@/components/buttons/FMButtons';

<FMTourHighlight tourStep={2}>
  Next Step
</FMTourHighlight>
```

**Characteristics:**
- Minimal, outline-only style
- Green text on transparent background
- Subtle border with hover glow
- Non-intrusive but visible

**Example Placement:**
- Step indicators
- Secondary actions within tour
- Breadcrumb-style navigation

---

## Action-Specific Buttons

Pre-configured buttons for common actions across the platform.

### FMContinueButton

Primary call-to-action for moving forward.

```tsx
<FMContinueButton onClick={proceed}>
  Continue
</FMContinueButton>
```

### FMSecondaryButton

Alternative action, usually cancel or go back.

```tsx
<FMSecondaryButton onClick={cancel}>
  Cancel
</FMSecondaryButton>
```

### FMSignalButton

High-priority action that needs attention.

```tsx
<FMSignalButton onClick={alertAction}>
  Take Action Now
</FMSignalButton>
```

### FMLearnMoreButton

Information/expansion button.

```tsx
<FMLearnMoreButton onClick={expandInfo}>
  Learn More About This Feature
</FMLearnMoreButton>
```

### FMSkipButton

Allow users to skip optional steps.

```tsx
<FMSkipButton onClick={skip}>
  Skip for Now
</FMSkipButton>
```

---

## Button Groups

Organize multiple buttons together.

```tsx
import { FMButtonGroup } from '@/components/buttons/FMButtons';

<FMButtonGroup direction="row" gap="md">
  <FMContinueButton>Next</FMContinueButton>
  <FMSecondaryButton>Cancel</FMSecondaryButton>
</FMButtonGroup>
```

**Props:**
- `direction` - 'row' | 'column' (default: 'row')
- `gap` - 'sm' | 'md' | 'lg' (default: 'md')

**Responsive Behavior:**
- Automatically stacks on mobile when using Tailwind's `flex-${direction}`
- Add custom class: `fm-button-group-responsive` for full-width mobile layout

---

## Usage Examples

### Example 1: Landing Page Hero Section

```tsx
import { FMNewUserTourButton } from '@/components/buttons/FMButtons';

export default function HeroSection() {
  const [isNewUser] = useDetectNewUser();

  return (
    <section className="text-center py-20">
      <h1 className="fm-display text-4xl mb-4">Rise Above</h1>
      <p className="text-[var(--fm-muted)] mb-8">
        Transform your narrative, rebuild your life
      </p>
      <FMNewUserTourButton 
        isNewUser={isNewUser}
        onClick={() => startTourFlow()}
      />
    </section>
  );
}
```

### Example 2: Onboarding Flow Step

```tsx
import { 
  FMTourClickHereButton, 
  FMButtonGroup,
  FMSkipButton 
} from '@/components/buttons/FMButtons';

export default function OnboardingStep({ stepNumber, onNext, onSkip }) {
  return (
    <div className="space-y-6">
      <div className="bg-[var(--fm-surface)] p-6 rounded-lg">
        <h2>Step {stepNumber}: Profile Setup</h2>
        <p>Let's get to know you...</p>
      </div>

      <FMButtonGroup direction="column" gap="md">
        <FMTourClickHereButton 
          tourStep={stepNumber}
          onClick={onNext}
        >
          Complete This Step
        </FMTourClickHereButton>
        <FMSkipButton onClick={onSkip} />
      </FMButtonGroup>
    </div>
  );
}
```

### Example 3: Dashboard Quick Actions

```tsx
import { 
  FMReturningUserButton, 
  FMButtonGroup,
  FMLearnMoreButton 
} from '@/components/buttons/FMButtons';

export default function DashboardCard({ title, description }) {
  return (
    <div className="bg-[var(--fm-surface-raised)] p-4 rounded-lg">
      <h3>{title}</h3>
      <p className="text-[var(--fm-muted)]">{description}</p>
      
      <FMButtonGroup direction="row" gap="sm" className="mt-4">
        <FMReturningUserButton>Get Started</FMReturningUserButton>
        <FMLearnMoreButton />
      </FMButtonGroup>
    </div>
  );
}
```

### Example 4: Modal with Actions

```tsx
import { 
  FMButtonGroup, 
  FMContinueButton, 
  FMSecondaryButton 
} from '@/components/buttons/FMButtons';

export default function ConfirmationModal({ onConfirm, onCancel }) {
  return (
    <div className="bg-[var(--fm-surface)] p-8 rounded-lg">
      <h2>Confirm Your Action</h2>
      <p>This action cannot be undone.</p>
      
      <FMButtonGroup direction="row" gap="md" className="mt-6">
        <FMContinueButton onClick={onConfirm}>
          Confirm
        </FMContinueButton>
        <FMSecondaryButton onClick={onCancel}>
          Cancel
        </FMSecondaryButton>
      </FMButtonGroup>
    </div>
  );
}
```

---

## States & Interactions

### Loading State

```tsx
const [isLoading, setIsLoading] = useState(false);

<FMButton 
  isLoading={isLoading}
  onClick={async () => {
    setIsLoading(true);
    await submitForm();
    setIsLoading(false);
  }}
>
  Submit
</FMButton>
```

### Disabled State

```tsx
<FMButton disabled>
  Submit (Form Invalid)
</FMButton>
```

### Success State

```tsx
const [state, setState] = useState('default');

<FMButton 
  state={state}
  onClick={async () => {
    setState('loading');
    await save();
    setState('success');
    setTimeout(() => setState('default'), 2000);
  }}
>
  {state === 'success' ? '✓ Saved' : 'Save'}
</FMButton>
```

---

## Animations

Built-in CSS animations for engaging interactions:

### Available Animations

| Animation | Element | Trigger |
|-----------|---------|---------|
| `newUserGlow` | `FMNewUserTourButton` | Auto on mount |
| `newUserBounce` | New user button | Auto on mount |
| `tourClickPulse` | `FMTourClickHereButton` | Auto on mount |
| `tourArrowBounce` | Tour arrow | Auto on mount |
| `signalAlert` | `FMSignalButton` | Auto on mount |
| `iconSlideRight` | Left-positioned icons | On button hover |
| `iconSlideLeft` | Right-positioned icons | On button hover |
| `successCheckmark` | Success state | After action completes |

### Custom Animations

Import from `src/styles/buttons.css` and apply custom classes:

```tsx
<button className="fm-new-user-glow">
  Animated Button
</button>
```

---

## Accessibility

All buttons follow WCAG 2.1 guidelines:

- ✓ Minimum 44×44px touch target
- ✓ Visible focus indicators
- ✓ Proper contrast ratios
- ✓ Keyboard navigation support
- ✓ Screen reader friendly
- ✓ Disabled state properly indicated

### Keyboard Navigation

- `Tab` - Move through buttons
- `Enter` or `Space` - Activate button
- `Escape` - May close modals with buttons

---

## Mobile Responsiveness

Buttons automatically adjust on mobile:

```tsx
// Use responsive group for full-width on mobile
<div className="fm-button-group-responsive">
  <FMButton>Button 1</FMButton>
  <FMButton>Button 2</FMButton>
</div>
```

**Mobile Adjustments:**
- Full width on screens < 640px
- Stacked vertically with reduced gap
- Touch-friendly padding

---

## Design Tokens

Colors and spacing reference:

```css
/* Primary Colors */
--fm-melon: #00ff41;           /* Main CTA */
--fm-pink: #ff5a7a;            /* Alerts/Signal */
--fm-gold: #ffd700;            /* Secondary hover */
--fm-blue: #8db5ff;            /* Additional accent */

/* Text Colors */
--fm-cream: #f5f5f5;           /* Primary text */
--fm-muted: #8a8a8a;           /* Secondary text */

/* Background */
--fm-bg: #0a0a0a;              /* Page background */
--fm-surface: #111318;         /* Card background */
--fm-surface-raised: #181c22;  /* Elevated surface */
```

---

## Best Practices

1. **Use Semantic Buttons**
   - Use `FMContinueButton` for next/proceed
   - Use `FMSecondaryButton` for cancel/back
   - Use `FMSignalButton` for alerts/important actions

2. **Tour Buttons Sparingly**
   - Don't overload with tour buttons
   - Fade intensity after initial steps
   - Use `tourStep` prop to manage visibility

3. **Grouping**
   - Group related actions together
   - Primary action should be first/largest
   - Use consistent gap spacing

4. **Loading States**
   - Always show loading indicator during async operations
   - Disable interaction during loading
   - Provide success/error feedback after completion

5. **Accessibility**
   - Always provide descriptive button text
   - Use aria-label for icon-only buttons
   - Test keyboard navigation

6. **Visual Hierarchy**
   - Primary buttons: `variant="primary"`
   - Secondary buttons: `variant="secondary"`
   - Tertiary buttons: `variant="ghost"`

---

## Showcase Component

View all button variants and states in one place:

```tsx
import { FMButtonShowcase } from '@/components/buttons/FMButtons';

<FMButtonShowcase />
```

Navigate to the showcase route to explore all button possibilities interactively.

---

## Troubleshooting

### Button not showing animations
- Ensure `src/styles/buttons.css` is imported in your layout
- Check that CSS animations aren't disabled in browser dev tools
- Verify the button component is properly mounted

### Colors not matching design
- Check that CSS variables are defined in `src/index.css`
- Ensure dark color scheme is active (`:root { color-scheme: dark; }`)
- Verify Tailwind configuration includes color variables

### Accessibility issues
- Use semantic HTML (native `<button>` elements)
- Provide focus indicators with visible outlines
- Test with keyboard navigation only
- Use screen reader testing tools

---

## Contributing

When adding new button variants:

1. Define variant in `variantStyles` object
2. Create corresponding CSS animations in `buttons.css`
3. Add example to `FMButtonShowcase`
4. Document in this file
5. Test accessibility with keyboard and screen readers

---

## References

- Design System: `src/index.css`
- Component Library: `src/components/buttons/`
- Style Animations: `src/styles/buttons.css`
- Platform Colors: CSS variables in `:root`

---

**Last Updated:** 2026-06-12  
**Version:** 1.0.0  
**Maintainer:** Claude Code
