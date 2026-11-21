import FMCreditIQTool from "../../../components/fm/FMCreditIQTool";
import FMToolPlaceholderPage from "../../../components/fm/FMToolPlaceholderPage";

export default async function Page({
  params,
}: {
  params: Promise<{ tool: string }>;
}) {
  const { tool } = await params;

  if (tool === "credit-iq") {
    return <FMCreditIQTool />;
  }

  return <FMToolPlaceholderPage toolId={tool} />;
}
