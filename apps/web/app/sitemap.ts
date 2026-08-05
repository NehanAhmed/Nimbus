import type { MetadataRoute } from "next";
import { siteConfig } from "../lib/site";
import { COMPARISONS } from "../components/pages/comparison-data";
import { GLOSSARY_TERMS } from "../components/pages/glossary-data";

const ROUTES = [
  {
    path: "",
    changeFrequency: "weekly",
    priority: 1,
    lastModified: "2026-08-05",
  },
  {
    path: "/features",
    changeFrequency: "monthly",
    priority: 0.8,
    lastModified: "2026-08-05",
  },
  {
    path: "/how-it-works",
    changeFrequency: "monthly",
    priority: 0.8,
    lastModified: "2026-08-05",
  },
  {
    path: "/get-started",
    changeFrequency: "monthly",
    priority: 0.9,
    lastModified: "2026-08-05",
  },
  {
    path: "/pricing",
    changeFrequency: "monthly",
    priority: 0.9,
    lastModified: "2026-08-05",
  },
  {
    path: "/pricing.md",
    changeFrequency: "monthly",
    priority: 0.5,
    lastModified: "2026-08-05",
  },
  {
    path: "/llms.txt",
    changeFrequency: "monthly",
    priority: 0.4,
    lastModified: "2026-08-05",
  },
  {
    path: "/okf/index.md",
    changeFrequency: "monthly",
    priority: 0.3,
    lastModified: "2026-08-05",
  },
  {
    path: "/compare",
    changeFrequency: "monthly",
    priority: 0.7,
    lastModified: "2026-08-05",
  },
  {
    path: "/glossary",
    changeFrequency: "monthly",
    priority: 0.7,
    lastModified: "2026-08-05",
  },
  {
    path: "/okf/glossary.md",
    changeFrequency: "monthly",
    priority: 0.3,
    lastModified: "2026-08-05",
  },
  {
    path: "/about",
    changeFrequency: "yearly",
    priority: 0.5,
    lastModified: "2026-08-05",
  },
  {
    path: "/contact",
    changeFrequency: "yearly",
    priority: 0.4,
    lastModified: "2026-08-05",
  },
  {
    path: "/privacy",
    changeFrequency: "yearly",
    priority: 0.3,
    lastModified: "2026-08-05",
  },
  {
    path: "/security",
    changeFrequency: "yearly",
    priority: 0.5,
    lastModified: "2026-08-05",
  },
  {
    path: "/terms",
    changeFrequency: "yearly",
    priority: 0.3,
    lastModified: "2026-08-05",
  },
] as const;

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    ...ROUTES.map((route) => ({
      url: `${siteConfig.url}${route.path}`,
      lastModified: route.lastModified,
      changeFrequency: route.changeFrequency,
      priority: route.priority,
    })),
    ...COMPARISONS.map((comparison) => ({
      url: `${siteConfig.url}/compare/${comparison.slug}`,
      lastModified: comparison.updatedIso,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
    ...GLOSSARY_TERMS.map((term) => ({
      url: `${siteConfig.url}/glossary/${term.slug}`,
      lastModified: "2026-08-05",
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
  ];
}
