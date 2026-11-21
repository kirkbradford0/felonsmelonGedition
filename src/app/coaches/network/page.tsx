import FMCoachNetwork from "../../../components/fm/FMCoachNetwork";
import FMProductShell from "../../../components/fm/FMProductShell";

export const metadata = {
  title: "Coach Network | Felon's Melon",
  description: "Explore all 18 FM coaches, their MBTI types, and personality dynamics.",
};

export default function CoachNetworkPage() {
  return (
    <FMProductShell
      title="Coach Network"
      description="Explore all 18 FM coaches, their MBTI types, and personality dynamics."
      planStatus="free"
    >
      <FMCoachNetwork />
    </FMProductShell>
  );
}
