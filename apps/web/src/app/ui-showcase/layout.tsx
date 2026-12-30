import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "UI Showcase",
  robots: { index: false, follow: false },
};

export default function UiShowcaseLayout({ children }: { children: React.ReactNode }) {
  return children;
}
