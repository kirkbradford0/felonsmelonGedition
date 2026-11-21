import type { Metadata } from "next";
import FreeKitLandingPage from "../../../components/lp/FreeKitLandingPage";
import { FREE_KITS } from "../../../lib/lp/free-kits";

export const metadata: Metadata = {
  title: "FK4: Neurodivergent Dilemma & Executive Dysfunction Kit | Felons Melon",
  description:
    "LP#3 · FK4: Executive dysfunction reentry scaffolding, single-move momentum, and direct entry into the free Sparky intake flow (/start).",
};

export default function NeuroReentryLandingPage() {
  return <FreeKitLandingPage kit={FREE_KITS["neuro-reentry"]} />;
}
