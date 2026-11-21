import type { Metadata } from "next";
import FreeKitLandingPage from "../../../components/lp/FreeKitLandingPage";
import { FREE_KITS } from "../../../lib/lp/free-kits";

export const metadata: Metadata = {
  title: "FK1: Damage Control & 72-Hour Stability Kit | Felons Melon",
  description:
    "LP#1 · FK1: Immediate 72-hour stability, controlled employer communication, and direct entry into the free Sparky intake flow (/start).",
};

export default function ResourceKitLandingPage() {
  return <FreeKitLandingPage kit={FREE_KITS["resource-kit"]} />;
}
