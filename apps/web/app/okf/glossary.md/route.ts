import { siteConfig } from "../../../lib/site";
import { GLOSSARY_TERMS } from "../../../components/pages/glossary-data";

export const dynamic = "force-static";

const HEADERS = {
  "Content-Type": "text/markdown; charset=utf-8",
  "Cache-Control": "public, max-age=3600",
};

export function GET() {
  const base = siteConfig.url;
  const glossaryLinks = GLOSSARY_TERMS.map(
    (term) =>
      `- [${term.term}](${base}/glossary/${term.slug}) — ${term.description}`,
  ).join("\n");
  const content = `---
type: Collection
title: Nimbus — Glossary
description: Plain-language definitions of kanban, agile, scrum, and project management terms.
resource: ${base}/glossary
tags: [glossary, kanban, agile, scrum, definitions]
timestamp: 2026-08-05
---

# Nimbus — Glossary

Plain-language definitions of the terms your team actually uses, each with a dedicated human-readable page.

${glossaryLinks}

Related: [index](index.md), [Product](product.md).
`;
  return new Response(content, { headers: HEADERS });
}
