import { CoachConversationPage } from "../../../components/coaches/CoachConversationPage";

type CoachPageProps = {
  params: Promise<{
    coachId: string;
  }>;
};

export default async function Page({ params }: CoachPageProps) {
  const { coachId } = await params;

  return <CoachConversationPage coachSlug={coachId} />;
}
