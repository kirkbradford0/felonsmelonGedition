import RecoveryVaultModules from "../../../components/recovery-vault/RecoveryVaultModules";
import RecoveryVaultShell from "../../../components/recovery-vault/RecoveryVaultShell";

export default function RecoveryVaultModulesPage() {
  return (
    <RecoveryVaultShell
      title="Guided Module System"
      description="Structured lessons, reflection checkpoints, worksheet integration, streaks, and continue-where-you-left-off progress tracking."
    >
      <RecoveryVaultModules />
    </RecoveryVaultShell>
  );
}
