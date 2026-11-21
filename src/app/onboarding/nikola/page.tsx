import NikolaDisambiguationFlow from "../../../components/onboarding/v2/NikolaDisambiguationFlow";
import OnboardingAuthGate from "../../../components/onboarding/v2/OnboardingAuthGate";

export default function OnboardingNikolaPage() {
  return (
    <OnboardingAuthGate>
      <main className="min-h-screen bg-[#0a0a0a] px-4 py-10 text-[#F5F5F5] sm:px-6">
        <div className="mx-auto w-full max-w-3xl">
          <NikolaDisambiguationFlow />
        </div>
      </main>
    </OnboardingAuthGate>
  );
}