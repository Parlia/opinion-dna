import type { MetadataRoute } from "next";

const PRIVATE = ["/api/", "/dashboard", "/quiz", "/scores", "/report", "/compare", "/my-ai", "/settings"];

/**
 * A crawler that has its own group ignores the "*" group, so the AI crawlers
 * need the private paths listed too. OAI-SearchBot is the one that puts pages
 * into ChatGPT search; GPTBot only collects training data.
 */
const AI_CRAWLERS = [
  "OAI-SearchBot",
  "ChatGPT-User",
  "GPTBot",
  "Claude-SearchBot",
  "Claude-User",
  "ClaudeBot",
  "PerplexityBot",
  "Perplexity-User",
  "Google-Extended",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: PRIVATE },
      { userAgent: AI_CRAWLERS, allow: "/", disallow: PRIVATE },
    ],
    sitemap: "https://www.opiniondna.com/sitemap.xml",
  };
}
