import { redirect } from "next/navigation";

export default function DesktopDashboardRedirectPage() {
  redirect("/app/dashboard");
}