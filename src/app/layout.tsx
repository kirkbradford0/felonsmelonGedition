import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import FMAuthCookieSync from "../components/auth/FMAuthCookieSync";
import FMFloatingCoachChat from "../components/fm/FMFloatingCoachChat";
import SparkyAsideSpeaker from "../components/fm/SparkyAsideSpeaker";
import FMHomeButton from "../components/fm/FMHomeButton";
import FMQuickActionsDrawer from "../components/fm/FMQuickActionsDrawer";
import PwaRegistration from "../components/pwa/PwaRegistration";
import "../index.css";

export const metadata: Metadata = {
  title: "Felon's Melon",
  description:
    "Felon's Melon is a personal operating system for rebuilding life after chaos through structure, accountability, and measurable proof of progress.",
  applicationName: "Felon's Melon",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/favicon.ico",
    shortcut: "/favicon.ico",
    apple: "/apple-icon",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Felon's Melon",
  },
  formatDetection: {
    telephone: false,
  },
};

export const viewport: Viewport = {
  themeColor: "#0a0a0a",
  colorScheme: "dark",
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-[var(--fm-bg)] text-[var(--fm-body)] antialiased">
        <PwaRegistration />
        <FMAuthCookieSync />
        <FMHomeButton />
        {children}
        <FMQuickActionsDrawer />
        <SparkyAsideSpeaker />
        <FMFloatingCoachChat />
      </body>
    </html>
  );
}
