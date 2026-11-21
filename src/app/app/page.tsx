import { redirect } from "next/navigation";

export default function AppHomeRedirectPage() {
  redirect("/app/dashboard");
}
