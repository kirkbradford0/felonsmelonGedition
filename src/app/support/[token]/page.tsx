import SupporterDashboard from "../../../components/support-circle/SupporterDashboard";

type SupportTokenPageProps = {
  params: Promise<{
    token: string;
  }>;
};

export default async function SupportTokenPage({ params }: SupportTokenPageProps) {
  const { token } = await params;

  return <SupporterDashboard mode="supporter" token={token} />;
}
