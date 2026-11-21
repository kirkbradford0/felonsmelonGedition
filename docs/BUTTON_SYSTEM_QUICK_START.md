# Felons Melon Button System - Quick Start Guide

Custom button components specifically designed for Felonsmelon.com user flows.

## 🚀 Quick Start

### View All Buttons

```bash
npm run dev
# Navigate to http://localhost:3000/buttons-demo
```

### View Real-World Examples

```bash
npm run dev
# Navigate to http://localhost:3000/button-examples
```

## 📦 What's Included

```
src/
├── components/buttons/
│   ├── FMButtons.tsx          # Main button components
│   └── ButtonExamples.tsx     # Real-world usage examples
├── styles/
│   └── buttons.css            # Button animations & utilities
└── app/
    ├── buttons-demo/          # Interactive showcase
    └── button-examples/       # Usage examples
docs/
├── BUTTON_SYSTEM.md           # Full documentation
└── BUTTON_SYSTEM_QUICK_START.md  # This file
```

## 🎯 Main Button Components

### 1. **FMNewUserTourButton**
Entry point for first-time visitors
```tsx
<FMNewUserTourButton isNewUser={true} onClick={startTour} />
```
- Bright neon green with glow effect
- Pulsing indicator dot
- Rounded pill shape

### 2. **FMReturningUserButton**
Quick access for returning users
```tsx
<FMReturningUserButton onClick={goToDashboard}>
  Continue to Dashboard
</FMReturningUserButton>
```
- Subtle, transparent design
- Green border on hover
- Friendly feel

### 3. **FMTourClickHereButton**
Guidance buttons throughout the flow
```tsx
<FMTourClickHereButton tourStep={1} onClick={nextStep}>
  Click Here to Begin
</FMTourClickHereButton>
```
- Green gradient background
- Down arrow indicator
- Pulses on initial steps

### 4. **FMButton** (Base Component)
Generic button with customization
```tsx
<FMButton 
  variant="primary"      // 'primary' | 'secondary' | 'signal' | 'ghost' | 'outline'
  size="lg"             // 'sm' | 'md' | 'lg' | 'xl'
  isLoading={false}
>
  Click Me
</FMButton>
```

### 5. **Action-Specific Buttons**
Pre-configured for common actions:
- `FMContinueButton` - Primary CTA
- `FMSecondaryButton` - Cancel/back
- `FMSignalButton` - High-priority
- `FMLearnMoreButton` - Info expansion
- `FMSkipButton` - Optional steps

## 🎨 Quick Examples

### Landing Page
```tsx
import { FMNewUserTourButton } from '@/components/buttons/FMButtons';

export default function Hero() {
  return (
    <section>
      <h1>Rise Above</h1>
      <FMNewUserTourButton isNewUser={true} onClick={startTour} />
    </section>
  );
}
```

### Onboarding Flow
```tsx
import { FMTourClickHereButton, FMSkipButton, FMButtonGroup } from '@/components/buttons/FMButtons';

export default function OnboardingStep() {
  return (
    <FMButtonGroup direction="column" gap="md">
      <FMTourClickHereButton tourStep={1} onClick={nextStep}>
        Complete This Step
      </FMTourClickHereButton>
      <FMSkipButton onClick={skip} />
    </FMButtonGroup>
  );
}
```

### Button Group
```tsx
import { FMButtonGroup, FMContinueButton, FMSecondaryButton } from '@/components/buttons/FMButtons';

<FMButtonGroup direction="row" gap="md">
  <FMContinueButton>Next</FMContinueButton>
  <FMSecondaryButton>Cancel</FMSecondaryButton>
</FMButtonGroup>
```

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

## 🎬 Available States

| State | Usage | Example |
|-------|-------|---------|
| `default` | Normal button | `<FMButton>Click</FMButton>` |
| `loading` | Processing action | `<FMButton isLoading>Wait...</FMButton>` |
| `disabled` | Cannot interact | `<FMButton disabled>Disabled</FMButton>` |
| `success` | Action completed | `<FMButton state="success">✓ Done</FMButton>` |

## 🎨 Available Variants

| Variant | Use Case | Color |
|---------|----------|-------|
| `primary` | Main CTA | Bright green |
| `secondary` | Alternative | Transparent border |
| `signal` | Alert/important | Pink gradient |
| `ghost` | Low priority | Text only |
| `outline` | Outlined | Green border |

## 📏 Size Options

| Size | Use Case |
|------|----------|
| `sm` | Small, secondary actions |
| `md` | Default, standard buttons |
| `lg` | Primary actions, CTAs |
| `xl` | Hero buttons, spotlight |

## ✨ Animations Included

All buttons have built-in animations:
- **New User Button**: Glowing pulse with bounce
- **Tour Click Buttons**: Pulsing highlight with arrow animation
- **Hover Effects**: Smooth transitions and glow effects
- **Success State**: Checkmark animation
- **Loading State**: Spinning indicator

## 🔧 Customization

Add custom classes using Tailwind:
```tsx
<FMButton className="uppercase tracking-wider">
  Custom Styled
</FMButton>
```

Apply custom animations:
```tsx
<button className="fm-new-user-glow">
  Custom Animated
</button>
```

## ♿ Accessibility

All buttons follow WCAG 2.1 standards:
- ✓ 44×44px minimum touch target
- ✓ Visible focus indicators
- ✓ Keyboard navigation support
- ✓ Proper contrast ratios
- ✓ Screen reader friendly

## 📱 Mobile Responsive

Buttons automatically adjust on mobile:
```tsx
<div className="fm-button-group-responsive">
  <FMButton>Button 1</FMButton>
  <FMButton>Button 2</FMButton>
</div>
```

On mobile (< 640px):
- Full width
- Stacked vertically
- Optimized padding for touch

## 🎓 Learn More

- **Full Documentation**: `docs/BUTTON_SYSTEM.md`
- **Interactive Demo**: `/buttons-demo` page
- **Usage Examples**: `/button-examples` page
- **Component Code**: `src/components/buttons/FMButtons.tsx`
- **Styles**: `src/styles/buttons.css`

## 💡 Common Patterns

### Modal with Actions
```tsx
<FMButtonGroup direction="column" gap="md">
  <FMContinueButton>Confirm</FMContinueButton>
  <FMSecondaryButton>Cancel</FMSecondaryButton>
</FMButtonGroup>
```

### Feature Card
```tsx
<div>
  <h3>Feature Title</h3>
  <p>Description</p>
  <FMButtonGroup direction="column" gap="sm">
    <FMReturningUserButton>Get Started</FMReturningUserButton>
    <FMLearnMoreButton />
  </FMButtonGroup>
</div>
```

### Multi-Step Form
```tsx
<form>
  {/* form fields */}
  <FMTourClickHereButton tourStep={currentStep}>
    Next Step
  </FMTourClickHereButton>
  {currentStep > 1 && (
    <FMButton variant="ghost">Back</FMButton>
  )}
</form>
```

## 🚨 Common Issues

### Buttons not showing animations
→ Ensure `src/styles/buttons.css` is imported in your layout

### Colors not matching
→ Check that CSS variables are defined in `src/index.css`
→ Verify dark color scheme is active

### Focus indicators not visible
→ Run in browser dev tools to check focus states
→ Use keyboard `Tab` to navigate buttons

## 📞 Support

For issues or questions:
1. Check `docs/BUTTON_SYSTEM.md` for detailed docs
2. Review examples at `/button-examples`
3. Inspect interactive demo at `/buttons-demo`
4. Check `src/components/buttons/ButtonExamples.tsx` for code samples

## 🔄 Version Info

- **Version**: 1.0.0
- **Created**: 2026-06-12
- **Framework**: Next.js 16 + React 19
- **Styling**: Tailwind CSS 3.4
- **Components**: TypeScript with React

---

**Ready to use?** Start with `/button-examples` page to see buttons in action! 🚀
