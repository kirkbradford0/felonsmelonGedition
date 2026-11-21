import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
  },
  title: "Investors",
};

export default function InvestorsLayout({ children }: { children: ReactNode }) {
  return children;
}