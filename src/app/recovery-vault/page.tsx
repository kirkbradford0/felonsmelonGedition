import RecoveryVaultDashboard from "../../components/recovery-vault/RecoveryVaultDashboard";
import RecoveryVaultShell from "../../components/recovery-vault/RecoveryVaultShell";

export default function RecoveryVaultHomePage() {
  return (
    <RecoveryVaultShell
      title="Own your recovery. Bank every clean proof step."
      description="Turn clean passes, supervision check-ins, and job targets into verified progress — plus printable worksheets, modules, and weekly process groups."
    >
      <RecoveryVaultDashboard />
    </RecoveryVaultShell>
  );
}
