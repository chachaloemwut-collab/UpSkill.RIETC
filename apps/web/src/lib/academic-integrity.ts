import type { Metadata } from "next";

/**
 * Shared Next.js metadata applied to credited lessons and graded certification exams.
 * Declares standard crawler opt-out (`noindex, nofollow, nocache`) plus W3C TDM reservation
 * and explicit official certification assessment metadata.
 */
export function academicIntegrityMetadata(title: string): Metadata {
  return {
    title,
    robots: {
      index: false,
      follow: false,
      nocache: true,
      noarchive: true,
      googleBot: {
        index: false,
        follow: false,
        noimageindex: true,
      },
    },
    other: {
      "tdm-reservation": "1",
      "ai-automation": "prohibited-official-graded-certification",
      "assessment-policy": "personal-human-completion-required",
    },
  };
}
