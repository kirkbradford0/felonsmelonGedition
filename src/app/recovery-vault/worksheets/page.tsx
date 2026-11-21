import RecoveryVaultShell from "../../../components/recovery-vault/RecoveryVaultShell";
import RecoveryVaultWorksheets from "../../../components/recovery-vault/RecoveryVaultWorksheets";

export default function RecoveryVaultWorksheetsPage() {
  return (
    <RecoveryVaultShell
      title="Worksheet Store"
      description="Printable and digital workbook tools for anxiety reset, emotional regulation, accountability, identity rebuild, and reentry translation."
    >
      <RecoveryVaultWorksheets />
    </RecoveryVaultShell>
  );
}
