import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "FM Partner Access",
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: { index: false, follow: false },
  },
};

export default function PartnerLayout({ children }: { children: React.ReactNode }) {
  return children;
}