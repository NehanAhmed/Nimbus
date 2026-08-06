export const siteConfig = {
  name: "Nimbus",
  title: "Nimbus — Realtime Kanban Issue Tracker for Teams",
  description:
    "Nimbus is a realtime kanban issue tracker for teams. Boards, cards, comments, and assignments sync to every screen in real time. Free to use with no per-seat pricing, and nothing to install.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  appUrl: process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3003",
  github: "https://github.com/NehanAhmed/Nimbus",
  email: "nehanahmed2k23@gmail.com",
  socials: {
    github: "https://github.com/NehanAhmed",
    linkedin: "https://www.linkedin.com/in/nehanahmed",
    x: "https://x.com/Nehanahmed988",
    instagram: "https://instagram.com/__nehanahmed",
    facebook: "https://www.facebook.com/profile.php?id=61557055856757",
  },
} as const;

export const registerUrl = `${siteConfig.appUrl}/auth/register`;
