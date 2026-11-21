import { notFound } from "next/navigation";
import EntranceFlowGate from "../../../../components/modules/core/EntranceFlowGate";
import ModuleShell from "../../../../components/modules/core/ModuleShell";
import { getModuleDefinition } from "../../../../lib/modules/ModuleRegistry";

type ModulePageProps = {
  params: Promise<{
    moduleNumber: string;
  }>;
};

export default async function ModulePage({ params }: ModulePageProps) {
  const { moduleNumber: moduleNumberParam } = await params;
  const moduleNumber = Number(moduleNumberParam);
  const moduleDefinition = Number.isFinite(moduleNumber)
    ? getModuleDefinition(moduleNumber)
    : null;

  if (!moduleDefinition) {
    notFound();
  }

  return (
    <EntranceFlowGate>
      <ModuleShell moduleDefinition={moduleDefinition} />
    </EntranceFlowGate>
  );
}
