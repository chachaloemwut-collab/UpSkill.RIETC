import type { MetadataRoute } from "next";

const PROTECTED_LEARNING_AND_ASSESSMENT_PATHS = [
  "/api/",
  "/admin/",
  "/instructor/",
  "/me/",
  "/my-courses",
  "/certificates",
  "/courses/*/lessons/",
  "/courses/*/quiz",
  "/courses/*/pre-test",
  "/courses/*/apply",
  "/courses/*/certificate",
  "/recovery",
  "/reset-password",
  "/verify-email",
  "/bind-email",
];

const AI_AGENT_AND_CRAWLER_USER_AGENTS = [
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-User",
  "anthropic-ai",
  "Google-Extended",
  "PerplexityBot",
  "Perplexity-User",
  "CCBot",
  "Bytespider",
  "Applebot-Extended",
  "meta-externalagent",
];

/**
 * Standard machine-readable robots policy:
 * Public course catalog and certificate verification pages remain discoverable,
 * while credited lessons, graded exams, personal accounts, and APIs explicitly disallow
 * automated crawlers and AI agents.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/courses", "/programs", "/announcements", "/verify", "/privacy"],
        disallow: PROTECTED_LEARNING_AND_ASSESSMENT_PATHS,
      },
      {
        userAgent: AI_AGENT_AND_CRAWLER_USER_AGENTS,
        disallow: PROTECTED_LEARNING_AND_ASSESSMENT_PATHS,
      },
    ],
  };
}
