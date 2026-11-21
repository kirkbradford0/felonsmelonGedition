import type { Metadata } from "next";
import SupportCircleDashboard from "../../components/support-circle/SupportCircleDashboard";

export const metadata: Metadata = {
  title: "Support Circle Dashboard",
  description:
    "Invite trusted support people into a user-controlled weekly view of progress, proof, goals, and restart support.",
};

export default function SupportCirclePage() {
  return <SupportCircleDashboard />;
}
