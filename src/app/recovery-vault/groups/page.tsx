import RecoveryVaultGroups from "../../../components/recovery-vault/RecoveryVaultGroups";
import RecoveryVaultShell from "../../../components/recovery-vault/RecoveryVaultShell";

export default function RecoveryVaultGroupsPage() {
  return (
    <RecoveryVaultShell
      title="AI Process Groups"
      description="Weekly topic-based process groups with guided check-ins, rotating prompts, worksheet integration, and practical accountability challenges."
    >
      <RecoveryVaultGroups />
    </RecoveryVaultShell>
  );
}
