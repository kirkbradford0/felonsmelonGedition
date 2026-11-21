import FMProofDashboard from "../../components/fm/FMProofDashboard";
import FMProductShell from "../../components/fm/FMProductShell";

export const metadata = {
  title: "Proof Dashboard | Felon's Melon",
  description: "Verification records, proof packets, and export-ready documentation for employers, housing, and courts.",
};

export default function ProofDashboardPage() {
  return (
    <FMProductShell
      title="Proof Dashboard"
      description="Verification records, proof packets, and export-ready documentation for employers, housing, and courts."
      planStatus="free"
    >
      <FMProofDashboard />
    </FMProductShell>
  );
}
