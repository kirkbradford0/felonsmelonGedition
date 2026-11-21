import type { Metadata } from "next";
import FreeKitLandingPage from "../../../components/lp/FreeKitLandingPage";
import { FREE_KITS } from "../../../lib/lp/free-kits";

export const metadata: Metadata = {
  title: "FK3: Six-Month-Plus Reentry & Employment Continuity Kit | Felons Melon",
  description:
    "FK3: Structured 7-day, 30-day, and 90-day reentry stability and employment continuity kit feeding directly into /start.",
};

export default function ReentryStabilityLandingPage() {
  return <FreeKitLandingPage kit={FREE_KITS["reentry-stability"]} />;
}
