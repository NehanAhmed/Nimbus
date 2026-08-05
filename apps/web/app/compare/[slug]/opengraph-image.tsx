import { renderNimbusOg, wrapLines } from "../../../components/og/og-image";
import { COMPARISONS, getComparison } from "../../../components/pages/comparison-data";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export function generateStaticParams() {
  return COMPARISONS.map((comparison) => ({ slug: comparison.slug }));
}

export const alt = "Nimbus vs a competitor — Free Realtime Kanban Alternative";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const comparison = getComparison(slug);

  if (!comparison) {
    return renderNimbusOg({
      headline: ["Issue tracking", "that moves in", "real time."],
      sub: [
        "Boards, cards, comments, and assignments sync to",
        "every screen the moment they change. Free for teams.",
      ],
    });
  }

  return renderNimbusOg({
    headline: [`Nimbus vs ${comparison.competitor}`],
    sub: wrapLines(comparison.description, 3, 38),
  });
}
