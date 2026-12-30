import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "สตูดิโอตัวอย่างวุฒิบัตร",
  robots: { index: false, follow: false },
};

export default function CertificatePreviewLayout({ children }: { children: React.ReactNode }) {
  return children;
}
