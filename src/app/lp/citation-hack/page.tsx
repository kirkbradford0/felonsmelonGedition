import type { Metadata } from "next";
import FreeKitLandingPage from "../../../components/lp/FreeKitLandingPage";
import { FREE_KITS } from "../../../lib/lp/free-kits";

export const metadata: Metadata = {
  title: "FK2: The Citation Hack — Post-Arrest & Court Prep | Felons Melon",
  description:
    "LP#2 · FK2: Post-arrest and court preparation kit with timestamped proof receipts and direct entry into the free Sparky intake flow (/start).",
};

export default function CitationHackLandingPage() {
  return <FreeKitLandingPage kit={FREE_KITS["citation-hack"]} />;
}
