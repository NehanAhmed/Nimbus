export type FaqItem = {
  q: string;
  a: string;
  accent: string;
  chipBg: string;
};

export const FAQ_ITEMS: FaqItem[] = [
  {
    q: "What is Nimbus?",
    a: "Nimbus is a free, open-source realtime kanban issue tracker for teams. Boards, cards, comments, and assignments sync to every screen over WebSockets the moment they change, with no refresh and no polling. Nothing to install — it runs entirely in the browser.",
    accent: "bg-accent-sky",
    chipBg: "bg-accent-sky/25",
  },
  {
    q: "Is Nimbus free?",
    a: "Yes. Nimbus is free for every team with no trial clock, no per-seat pricing, no board or issue limits, and no feature gates. There is no paid tier today and no credit card required — sign up with your email and start tracking.",
    accent: "bg-accent-purple",
    chipBg: "bg-accent-purple/25",
  },
  {
    q: "Is Nimbus open source?",
    a: "Yes. Nimbus is open source under the MIT license, with the full source available on GitHub. You can read the code, run your own instance, or contribute to the roadmap.",
    accent: "bg-accent-pink",
    chipBg: "bg-accent-pink/25",
  },
  {
    q: "Do I need to install anything to use Nimbus?",
    a: "No. Nimbus is a hosted web app — sign up, sign in, and start tracking from any browser. There is no download, no server to run, and no infrastructure to maintain. Nimbus handles hosting, storage, and access control for you.",
    accent: "bg-accent-orange",
    chipBg: "bg-accent-orange/25",
  },
  {
    q: "How is Nimbus different from Jira, Linear, and Trello?",
    a: "Nimbus combines live presence and realtime sync with $0 pricing. Jira free caps at 10 users, Linear free caps at 250 issues, and Trello free caps at 10 boards — Nimbus has unlimited boards, issues, and members at no cost, and everyone on the board sees changes the moment they happen.",
    accent: "bg-accent-teal",
    chipBg: "bg-accent-teal/25",
  },
  {
    q: "Can Nimbus replace Jira or Trello?",
    a: "For teams that track work on a kanban board, yes. Nimbus is kanban-first and deliberately simple: workspaces with roles, full-text search, labels, presence, and an activity log. Teams that need scrum sprints, burndown reports, or a large integration ecosystem should compare carefully first.",
    accent: "bg-accent-green",
    chipBg: "bg-accent-green/25",
  },
];

export type Stat = {
  value: string;
  label: string;
  chip: string;
  accent: string;
  chipBg: string;
  tape: string;
  rotate: string;
};

export const STATS: Stat[] = [
  {
    value: "$0",
    label: "Forever, with no per-seat pricing",
    chip: "No trial · no card · no catch",
    accent: "bg-accent-green",
    chipBg: "bg-accent-green/25",
    tape: "bg-accent-green/40",
    rotate: "-rotate-2",
  },
  {
    value: "Unlimited",
    label: "Boards, issues, and team members",
    chip: "No caps, no gates",
    accent: "bg-accent-purple",
    chipBg: "bg-accent-purple/25",
    tape: "bg-accent-purple/40",
    rotate: "rotate-1",
  },
  {
    value: "Realtime",
    label: "WebSocket sync, no refresh or polling",
    chip: "Live the moment it changes",
    accent: "bg-accent-sky",
    chipBg: "bg-accent-sky/25",
    tape: "bg-accent-sky/40",
    rotate: "rotate-2",
  },
  {
    value: "MIT",
    label: "Open source on GitHub",
    chip: "Read it, run it, fork it",
    accent: "bg-accent-orange",
    chipBg: "bg-accent-orange/25",
    tape: "bg-accent-orange/40",
    rotate: "-rotate-1",
  },
];
