import GateIntakeFlow from "../../../components/onboarding/v2/GateIntakeFlow";
import OnboardingAuthGate from "../../../components/onboarding/v2/OnboardingAuthGate";

export default function OnboardingIntakePage() {
  return (
    <OnboardingAuthGate>
      <main className="min-h-screen bg-[#0a0a0a] px-4 py-10 text-[#F5F5F5] sm:px-6">
        <div className="mx-auto w-full max-w-3xl">
          <GateIntakeFlow />
        </div>
      </main>
    </OnboardingAuthGate>
  );
}