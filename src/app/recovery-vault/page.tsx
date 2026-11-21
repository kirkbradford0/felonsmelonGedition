import RecoveryVaultDashboard from "../../components/recovery-vault/RecoveryVaultDashboard";
import RecoveryVaultShell from "../../components/recovery-vault/RecoveryVaultShell";

export default function RecoveryVaultHomePage() {
  return (
    <RecoveryVaultShell
      title="Recovery is a process. Structure helps."
      description="FM Recovery Vault combines printable worksheets, guided modules, and AI-led weekly process groups into one structured rebuild system."
    >
      <RecoveryVaultDashboard />
    </RecoveryVaultShell>
  );
}
