import RecoveryVaultAdmin from "../../../components/recovery-vault/RecoveryVaultAdmin";
import RecoveryVaultShell from "../../../components/recovery-vault/RecoveryVaultShell";

export default function RecoveryVaultAdminPage() {
  return (
    <RecoveryVaultShell
      title="Recovery Vault Admin"
      description="Create and publish worksheet/module/group assets, schedule AI process sessions, and review engagement analytics."
    >
      <RecoveryVaultAdmin />
    </RecoveryVaultShell>
  );
}
