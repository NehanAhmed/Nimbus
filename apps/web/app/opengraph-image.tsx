import { renderNimbusOg } from "../components/og/og-image";

export const alt = "Nimbus — Realtime Kanban Issue Tracker for Teams";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image() {
  return renderNimbusOg({
    headline: ["Issue tracking", "that moves in", "real time."],
    sub: [
      "Boards, cards, comments, and assignments sync to",
      "every screen the moment they change. Free for teams.",
    ],
  });
}
