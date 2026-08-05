export type GlossarySection = {
  heading: string;
  body: string;
};

export type GlossaryTerm = {
  slug: string;
  term: string;
  title: string;
  description: string;
  definition: string;
  sections: GlossarySection[];
  nimbus: string;
  related: string[];
  faq: { q: string; a: string }[];
};

export const GLOSSARY_TERMS: GlossaryTerm[] = [
  {
    slug: "kanban-board",
    term: "Kanban board",
    title: "What is a Kanban Board?",
    description:
      "A kanban board is a visual work management tool that organizes tasks into columns like Todo, In Progress, and Done. Here is how kanban boards work and why teams use them.",
    definition:
      "A kanban board is a visual tool that organizes work into columns representing stages of a workflow, such as Todo, In Progress, and Done. Each task is a card that moves from left to right as it progresses. Kanban boards give a team a single, shared view of all work in flight, which is why they are the backbone of kanban-style project management.",
    sections: [
      {
        heading: "How a kanban board works",
        body: "A kanban board has three parts: columns (the workflow stages), cards (the individual tasks), and work-in-progress limits (the maximum number of cards allowed in a column). Team members pull cards from one column to the next only when there is capacity, which prevents bottlenecks and keeps work flowing instead of stacking up.",
      },
      {
        heading: "Why teams use kanban boards",
        body: "Kanban boards make work visible. Everyone can see what is being worked on, who owns it, and where it sits without asking. That visibility reduces status meetings, surfaces blockers early, and keeps the team focused on finishing work rather than just starting it.",
      },
      {
        heading: "Digital kanban boards vs physical boards",
        body: "A physical whiteboard works until the team is remote or the board is full. Digital kanban boards sync to every screen in real time, add search, labels, and permissions, and keep a permanent activity log of every move — which is what Nimbus is built around.",
      },
    ],
    nimbus:
      "In Nimbus, the board is the product: cards, comments, and assignments sync to every screen over WebSockets the moment they change, with unlimited columns' worth of history in the activity log.",
    related: ["kanban", "wip-limit", "workflow", "issue-tracker"],
    faq: [
      {
        q: "What are the typical columns on a kanban board?",
        a: "The classic three are Todo, In Progress, and Done. Teams add columns like In Review, Blocked, or Backlog to match their workflow, and digital tools let you name columns freely.",
      },
      {
        q: "Who uses kanban boards?",
        a: "Any team that tracks work: software teams, marketing teams, agencies, product teams, and solo freelancers. Kanban boards are workflow-agnostic, so the same board pattern works across industries.",
      },
      {
        q: "Is a kanban board the same as a scrum board?",
        a: "No. Both use columns and cards, but a scrum board is reset each sprint and works with sprints, velocity, and burndown reports. A kanban board is continuous — work flows through it with no fixed cycles.",
      },
    ],
  },
  {
    slug: "kanban",
    term: "Kanban",
    title: "What is Kanban?",
    description:
      "Kanban is a visual work management method that uses boards, columns, and cards to make work visible and limit work in progress. Learn how kanban works.",
    definition:
      "Kanban is a work management method that visualizes work as cards on a board, limits how much work is in progress at once, and lets work flow continuously through stages instead of in fixed cycles. It originated at Toyota in the 1940s and was formalized for knowledge work by David J. Anderson in the 2000s.",
    sections: [
      {
        heading: "The core principles of kanban",
        body: "Kanban has four core practices: visualize work on a board, limit work in progress, manage flow (watch where work gets stuck), and make process policies explicit. The method is famously easy to start — you can begin with your existing workflow and change it gradually.",
      },
      {
        heading: "Kanban vs scrum",
        body: "Scrum works in fixed timeboxes called sprints with defined roles and ceremonies. Kanban is continuous: work flows through the board as capacity allows, with no sprint boundaries. Many teams run a hybrid — kanban board, scrum-style planning.",
      },
      {
        heading: "Why kanban works for teams",
        body: "By limiting work in progress, kanban reduces context switching and multitasking, which are the biggest killers of throughput. Work finishes faster not because people work harder, but because they finish what they started.",
      },
    ],
    nimbus:
      "Nimbus is a realtime kanban tool: a hosted kanban board where cards, comments, and assignments sync to every screen the moment they change — free, with no per-seat pricing.",
    related: ["kanban-board", "scrum", "wip-limit", "backlog"],
    faq: [
      {
        q: "Is kanban agile?",
        a: "Yes. Kanban is one of the agile methodologies, alongside scrum. It shares agile's values of iterative work and continuous improvement, but without scrum's fixed sprints and prescribed roles.",
      },
      {
        q: "How do you start using kanban?",
        a: "Draw your existing workflow as columns, put your current work on cards, and start moving them. The best kanban transition is the one that starts today — digital boards like Nimbus make it a five-minute setup.",
      },
      {
        q: "Does kanban work for a solo developer?",
        a: "Yes. Kanban for a solo developer is a personal backlog with a WIP limit — typically one card in progress — which keeps focus on finishing instead of starting.",
      },
    ],
  },
  {
    slug: "issue-tracker",
    term: "Issue tracker",
    title: "What is an Issue Tracker?",
    description:
      "An issue tracker is software for recording, assigning, and tracking bugs, tasks, and feature requests. Learn how issue tracking works and how teams use it.",
    definition:
      "An issue tracker is software where a team records bugs, tasks, and feature requests as issues, assigns owners, and tracks each one through to done. It replaces the spreadsheet-and-chat approach with a single searchable backlog. Issue trackers are the category that includes Jira, Linear, Trello, and Nimbus.",
    sections: [
      {
        heading: "What counts as an issue",
        body: "An issue is any unit of work worth tracking: a bug report, a feature request, a design task, a content edit. Each issue carries a title, a description, an assignee, a status, and labels. What makes a tracker useful is finding any of them again in a keystroke.",
      },
      {
        heading: "Why teams need a tracker instead of chat",
        body: "Chat loses work. An issue tracker keeps every task in one searchable place with an owner, a status, and a history. When someone asks 'where is that bug report?', the answer is a search, not a scroll through Slack.",
      },
      {
        heading: "Issue tracker vs project management tool",
        body: "The line is blurry: trackers are project management tools focused on work items, while full PM suites add roadmaps, portfolios, and reports. Modern trackers like Nimbus keep the board central and add just enough around it.",
      },
    ],
    nimbus:
      "Nimbus is a realtime issue tracker: issues live on a kanban board that syncs to every screen over WebSockets, with full-text search, labels, and an activity log — free for unlimited teams.",
    related: ["kanban-board", "backlog", "user-story", "sprint"],
    faq: [
      {
        q: "What is the difference between an issue and a bug?",
        a: "A bug is one kind of issue. Issues also cover tasks, features, and improvements. In an issue tracker, all of them live in the same backlog with the same workflow.",
      },
      {
        q: "Do small teams need an issue tracker?",
        a: "Yes — a two-person team forgets tasks just like a twenty-person one. A free tracker like Nimbus removes the only reason small teams ever used spreadsheets: cost.",
      },
      {
        q: "What should an issue tracker have?",
        a: "The essentials are: a backlog, a board, assignment, statuses, search, and a history of changes. Everything else — automation, reports, integrations — is optional and often priced per seat.",
      },
    ],
  },
  {
    slug: "sprint",
    term: "Sprint",
    title: "What is a Sprint?",
    description:
      "A sprint is a fixed timebox — usually one to four weeks — in which a team commits to completing a set of work. Learn how sprints work in agile teams.",
    definition:
      "A sprint is a fixed period, typically one to four weeks, during which an agile team commits to completing a set of work pulled from the backlog. At the end of the sprint, the team reviews what shipped and starts the next cycle. Sprints are the core timebox of scrum, and the rhythm many kanban teams still use for planning.",
    sections: [
      {
        heading: "How sprints are planned",
        body: "Sprint planning starts with a goal. The team pulls backlog items they believe they can finish, estimates them, and locks the sprint scope. During the sprint, work should only be added in emergencies — changing scope mid-sprint is what breaks the timebox.",
      },
      {
        heading: "Sprint reviews and retrospectives",
        body: "Every sprint ends with a review (demo what shipped to stakeholders) and a retrospective (what went well, what to improve). These two meetings are where continuous improvement actually happens.",
      },
      {
        heading: "Sprints vs continuous flow",
        body: "Kanban's continuous flow has no sprints — work ships when it is ready. Teams that want the planning rhythm of sprints but the flexibility of a board often keep a kanban board and simply plan in sprints on top of it.",
      },
    ],
    nimbus:
      "Nimbus is kanban-first, so there is no sprint engine or burndown report. Teams that plan in sprints still use Nimbus's board for the work itself — the four-step loop of workspace, invite, triage, ship is built to repeat every sprint.",
    related: ["scrum", "backlog", "burndown-chart", "kanban"],
    faq: [
      {
        q: "How long should a sprint be?",
        a: "One to two weeks for most product teams; four weeks is the traditional maximum. Shorter sprints tighten feedback but add planning overhead, so pick the shortest cadence your team can sustain.",
      },
      {
        q: "What happens if the team cannot finish the sprint?",
        a: "Unfinished work goes back to the backlog and is reprioritized. The point of the timebox is to reveal what the team can actually ship, not to punish the team.",
      },
      {
        q: "Can you do sprints without scrum?",
        a: "Yes. Many teams use a kanban board and plan in sprint-sized batches without scrum's roles and ceremonies. The board stays continuous; the planning gets a rhythm.",
      },
    ],
  },
  {
    slug: "backlog",
    term: "Backlog",
    title: "What is a Backlog?",
    description:
      "A backlog is the prioritized list of all work a team could do but has not started yet. Learn how to build and maintain a healthy backlog.",
    definition:
      "A backlog is the ordered list of everything a team might work on — bugs, tasks, features, improvements — that has not been started. The highest-priority items sit at the top and get pulled into the board when the team has capacity. A healthy backlog is the team's source of truth for what comes next.",
    sections: [
      {
        heading: "Backlog grooming",
        body: "A backlog rots without upkeep. Grooming means splitting big items, rewriting vague ones, deleting the obsolete, and reordering by priority — a fifteen-minute habit that keeps planning fast and honest.",
      },
      {
        heading: "Product backlog vs sprint backlog",
        body: "In scrum terms, the product backlog holds everything; the sprint backlog is the subset the team committed to this sprint. On a pure kanban board, the backlog is simply the 'to do' side of the board.",
      },
      {
        heading: "How big should a backlog be?",
        body: "Small enough to scan, big enough to matter. A backlog with hundreds of stale items hides the ten that matter. When it stops being scannable, it stops being useful.",
      },
    ],
    nimbus:
      "In Nimbus, the backlog lives on the board itself — every issue is one search away, and full-text search plus labels keep even a large backlog scannable.",
    related: ["kanban-board", "issue-tracker", "user-story", "sprint"],
    faq: [
      {
        q: "What is the difference between a backlog and a to-do list?",
        a: "A to-do list is personal; a backlog is the shared, prioritized work of a team. Backlogs also carry metadata — estimates, owners, labels — that a to-do list does not.",
      },
      {
        q: "Who owns the backlog?",
        a: "In scrum, the product owner. In a kanban team, ownership is usually shared, with a lead who keeps it prioritized. Someone has to say what is next, or everything is.",
      },
      {
        q: "How do you keep a backlog healthy?",
        a: "Groom it weekly, delete or archive stale items, split large ones, and keep the top of the list genuinely ready to start. A healthy backlog makes planning a five-minute job.",
      },
    ],
  },
  {
    slug: "workflow",
    term: "Workflow",
    title: "What is a Workflow?",
    description:
      "A workflow is the sequence of stages work passes through from start to done. Learn how to design a workflow and turn it into board columns.",
    definition:
      "A workflow is the defined path a piece of work follows from start to finish — for example, Todo, In Progress, In Review, Done. On a kanban board, the workflow becomes the columns. Designing a workflow means deciding the minimum stages your work genuinely passes through, and the rules for moving between them.",
    sections: [
      {
        heading: "Designing a workflow",
        body: "Start with your real process, not an ideal one. List the stages work actually passes through, merge the ones that rarely change, and name each column in the team's own language. A workflow with too many stages is bureaucracy; too few is ambiguity.",
      },
      {
        heading: "Workflow rules and handoffs",
        body: "Every column transition is a handoff, so each one needs a definition of done: when can a card enter In Review, and who approves it? Explicit rules remove the most common team argument — 'I thought it was done'.",
      },
      {
        heading: "Workflow and WIP limits",
        body: "A workflow only manages flow when the stages have limits. Limiting work in progress per column is what turns a workflow diagram into a working system, and it is the single highest-leverage change most teams can make.",
      },
    ],
    nimbus:
      "Nimbus turns your workflow into columns in seconds: create the workspace, name the columns the way your team talks, and the board enforces the flow as cards move with everyone watching in realtime.",
    related: ["kanban-board", "wip-limit", "kanban", "issue-tracker"],
    faq: [
      {
        q: "What is a workflow in project management?",
        a: "It is the sequence of stages a task passes through — from creation, to assigned, to in progress, to review, to done. Project management tools implement workflows as board columns or status fields.",
      },
      {
        q: "How many stages should a workflow have?",
        a: "Between three and six for most teams. Three (Todo, In Progress, Done) is a fine start; add stages only when a real handoff needs a name.",
      },
      {
        q: "Can a workflow change?",
        a: "It should. Workflows are living agreements — when the team's process changes, the columns should change with it, and the activity log keeps the history.",
      },
    ],
  },
  {
    slug: "wip-limit",
    term: "WIP limit",
    title: "What is a WIP Limit?",
    description:
      "A WIP limit caps how many tasks can be in a workflow stage at once. Learn why limiting work in progress is the highest-leverage kanban practice.",
    definition:
      "A WIP (work-in-progress) limit is the maximum number of cards a column may hold at once. When a column hits its limit, the team must finish existing work before pulling new work in. WIP limits are kanban's pressure valve: they force finishing over starting and surface bottlenecks immediately.",
    sections: [
      {
        heading: "Why WIP limits work",
        body: "Multitasking costs throughput: context switching eats focus, and partially done work ties up attention and capital. A WIP limit of one or two per person means the team finishes things — and finishing is what actually ships value.",
      },
      {
        heading: "Setting your first WIP limits",
        body: "A common starting rule is one card per person per column, plus one buffer card for interruptions. Watch where cards pile up: the column that keeps hitting its limit is your bottleneck, and that is information, not failure.",
      },
      {
        heading: "WIP limits and blocked work",
        body: "Blocked cards are the reason limits exist. When a card cannot move, the team's job is to swarm the blocker, not to pull more work around it. A WIP limit makes blockers visible instead of hiding them under new work.",
      },
    ],
    nimbus:
      "Nimbus boards make WIP visible: everyone sees which column is full and which cards are stuck, in realtime — no refresh, no status meeting required.",
    related: ["kanban", "kanban-board", "workflow", "backlog"],
    faq: [
      {
        q: "What does WIP mean in kanban?",
        a: "WIP stands for work in progress — the cards currently being worked on. The WIP limit is the cap on that number per column or per person.",
      },
      {
        q: "What is a good WIP limit?",
        a: "Start at one card per person per column. If the team interrupts constantly, add a buffer; if cards rot, tighten it. The right limit is the one that keeps work flowing.",
      },
      {
        q: "Can WIP limits slow the team down?",
        a: "They feel that way at first, but they accelerate delivery. The team finishes more work per week with a strict limit because the work being done is work that ships.",
      },
    ],
  },
  {
    slug: "burndown-chart",
    term: "Burndown chart",
    title: "What is a Burndown Chart?",
    description:
      "A burndown chart shows remaining work in a sprint versus time. Learn how to read one and what it tells you about team velocity.",
    definition:
      "A burndown chart plots the amount of work remaining (vertical axis) against the time left in a sprint (horizontal axis). The ideal line slopes steadily to zero; the actual line shows how the team is really pacing. Burndown charts are scrum's standard way to answer 'will we finish this sprint?'",
    sections: [
      {
        heading: "How to read a burndown chart",
        body: "The chart has two lines: the ideal burndown (a straight diagonal from total work to zero) and the actual burndown (the team's real remaining work each day). An actual line above the ideal means the team is behind pace; below it means ahead. A flat line means no work is finishing.",
      },
      {
        heading: "Burndown vs burnup",
        body: "A burnup chart plots work completed over time and is often fairer, because it still trends up even when scope grows. Burndown charts go up when scope is added mid-sprint — which is its own useful signal.",
      },
      {
        heading: "What burndown charts are for",
        body: "They are a planning aid, not a performance review. The real value is in the conversation: why is the line flat, what is blocked, what can the team unblock this afternoon?",
      },
    ],
    nimbus:
      "Nimbus is kanban-first, so there is no built-in burndown chart — the board and activity log show flow directly, and teams that want sprint pacing plan in sprints on top of the board.",
    related: ["sprint", "scrum", "backlog", "kanban"],
    faq: [
      {
        q: "What does a burndown chart show?",
        a: "It shows how much work remains in a sprint versus how much time is left, making it obvious whether the team is on pace to finish.",
      },
      {
        q: "Why is my burndown chart going up?",
        a: "Scope was added to the sprint, or estimates changed. Either way, the bump is a conversation starter about what counts as 'in the sprint'.",
      },
      {
        q: "Do kanban teams use burndown charts?",
        a: "Rarely — kanban is continuous, so there is no sprint boundary to burn down against. Kanban teams watch flow and cycle time instead.",
      },
    ],
  },
  {
    slug: "agile",
    term: "Agile",
    title: "What is Agile?",
    description:
      "Agile is a set of principles for delivering work in small, continuous increments. Learn what agile actually means and how kanban fits into it.",
    definition:
      "Agile is an approach to work that delivers in small, frequent increments and adapts to change, rather than planning everything up front. It comes from the Agile Manifesto (2001), which values individuals, working software, and responding to change over processes and plans. Scrum and kanban are both agile methodologies.",
    sections: [
      {
        heading: "Agile values and principles",
        body: "The four values — individuals over processes, working software over documentation, customer collaboration over contracts, responding to change over following a plan — are the whole philosophy. The twelve principles add the how: deliver frequently, welcome changing requirements, and let the team self-organize.",
      },
      {
        heading: "Agile vs waterfall",
        body: "Waterfall plans the entire project up front and executes it in phases. Agile builds in small loops: plan a little, build a little, ship a little, learn, repeat. Agile fits work where requirements change; waterfall fits fixed, well-understood projects.",
      },
      {
        heading: "Scrum vs kanban vs agile",
        body: "Agile is the umbrella; scrum and kanban are two of its methodologies. Scrum adds timeboxes, roles, and ceremonies; kanban adds visualization and flow control. Both are agile; neither owns the word.",
      },
    ],
    nimbus:
      "Nimbus is an agile tool without the ceremony: a realtime kanban board that makes iterative work visible, so teams can be agile without configuring workflows or attending training.",
    related: ["scrum", "kanban", "sprint", "kanban-board"],
    faq: [
      {
        q: "What are the 4 values of agile?",
        a: "Individuals and interactions over processes and tools, working software over comprehensive documentation, customer collaboration over contract negotiation, and responding to change over following a plan.",
      },
      {
        q: "Is kanban agile or lean?",
        a: "Both. Kanban is an agile methodology and also draws heavily from lean manufacturing's focus on flow, waste reduction, and continuous improvement.",
      },
      {
        q: "Do I need a tool to be agile?",
        a: "No — agile is a mindset and a set of practices. A board, physical or digital, is the main practical requirement; tools like Nimbus just make the board realtime and searchable.",
      },
    ],
  },
  {
    slug: "scrum",
    term: "Scrum",
    title: "What is Scrum?",
    description:
      "Scrum is an agile framework built on sprints, roles, and ceremonies. Learn how scrum works and how it compares to kanban.",
    definition:
      "Scrum is an agile framework that organizes work into fixed sprints, typically one to four weeks, with three roles (product owner, scrum master, developers) and four ceremonies (sprint planning, daily standup, review, retrospective). It is the most widely used agile methodology and the one Jira is built around.",
    sections: [
      {
        heading: "Scrum roles",
        body: "The product owner owns the backlog and priorities; the scrum master coaches the process and removes blockers; the developers self-organize to deliver the sprint goal. Scrum deliberately keeps roles to three, because each one has a clear job.",
      },
      {
        heading: "Scrum ceremonies",
        body: "Sprint planning selects the sprint backlog; the daily standup coordinates the day; the review demos the increment; the retrospective improves the process. Skip the ceremonies and scrum is just sprints with extra steps.",
      },
      {
        heading: "Scrum vs kanban",
        body: "Scrum is a timeboxed framework with roles and ceremonies; kanban is a continuous flow method with just a board and WIP limits. Scrum answers 'what will we ship by a date'; kanban answers 'how do we keep work moving'. Many teams use kanban's board inside scrum's cadence.",
      },
    ],
    nimbus:
      "Nimbus is kanban-first: no sprint engine, no burndown reports, no roles to configure. Scrum teams that want the framework's cadence can still plan in sprints while the board itself stays simple.",
    related: ["sprint", "agile", "kanban", "burndown-chart"],
    faq: [
      {
        q: "What are the 3 roles in scrum?",
        a: "Product owner (owns the backlog), scrum master (owns the process), and developers (own the delivery). There is no project manager role in scrum — the team manages itself within the framework.",
      },
      {
        q: "Is scrum the same as agile?",
        a: "No. Agile is the broader philosophy; scrum is one specific framework for practicing it, alongside kanban, XP, and others.",
      },
      {
        q: "Can scrum teams use a kanban board?",
        a: "Yes, and most do. The board visualizes the sprint backlog; the scrum events handle planning and reflection on top of it.",
      },
    ],
  },
  {
    slug: "user-story",
    term: "User story",
    title: "What is a User Story?",
    description:
      "A user story is a short description of a feature from the user's perspective. Learn how teams write stories and turn them into issues.",
    definition:
      "A user story is a short, simple description of a feature told from the perspective of the person who needs it, typically formatted as 'As a [user], I want [goal], so that [benefit]'. User stories keep the focus on the outcome rather than the implementation, and they are the standard unit of work in agile backlogs.",
    sections: [
      {
        heading: "The user story format",
        body: "The classic template — As a / I want / So that — forces three things: who the user is, what they are trying to do, and why it matters. If the 'so that' is missing or weak, the story is probably not ready.",
      },
      {
        heading: "Acceptance criteria",
        body: "A story without acceptance criteria is a wish. Criteria define done in testable terms ('when I click X, Y appears'). Most disagreements about whether work is done come from stories without criteria.",
      },
      {
        heading: "Epics, stories, and tasks",
        body: "An epic is a large body of work split into stories; stories are sized to fit a sprint; tasks are the technical steps inside a story. Slicing big work into stories is the skill that keeps estimates honest.",
      },
    ],
    nimbus:
      "In Nimbus, each user story becomes an issue: assignable, searchable, labeled, and tracked on the board with its full history in the activity log.",
    related: ["backlog", "issue-tracker", "sprint", "scrum"],
    faq: [
      {
        q: "What is the format of a user story?",
        a: "'As a [type of user], I want [something], so that [benefit].' The three clauses are the story's who, what, and why.",
      },
      {
        q: "Who writes user stories?",
        a: "The product owner or product manager usually drafts them, but anyone with insight into the user can contribute. Good stories survive a debate in planning.",
      },
      {
        q: "Is a user story the same as a task?",
        a: "No. A story describes a user-valued outcome; a task is implementation detail. A story typically breaks down into several tasks.",
      },
    ],
  },
  {
    slug: "project-management",
    term: "Project management",
    title: "What is Project Management?",
    description:
      "Project management is planning, organizing, and tracking work to hit a goal. Learn the essentials and which tools fit which team.",
    definition:
      "Project management is the practice of planning, organizing, and tracking work so a team delivers a goal on time. It covers scope, people, priorities, and progress. Modern project management is increasingly visual — kanban boards, backlogs, and shared views replace Gantt charts and status reports for most software and operations teams.",
    sections: [
      {
        heading: "The essentials of project management",
        body: "Every project needs four things decided: what is in scope, who does the work, what comes first, and how we know it is done. Tools exist to keep those answers visible — and the best tool is the one the team actually looks at daily.",
      },
      {
        heading: "Project management methods",
        body: "Waterfall plans everything up front; agile builds in loops; kanban manages flow continuously. The method matters less than the loop: plan, execute, review, improve. Teams that skip the review repeat their mistakes.",
      },
      {
        heading: "Project management tools",
        body: "The category runs from simple boards (Trello, Nimbus) to heavyweight suites (Jira, Asana, ClickUp). For most teams, the differentiator is not features but whether the tool stays live — realtime sync and presence beat a tool with fifty views nobody opens.",
      },
    ],
    nimbus:
      "Nimbus covers the essentials of project management with one quiet board: workspaces with roles, realtime boards, full-text search, and an activity log — free for unlimited teams.",
    related: ["kanban", "issue-tracker", "backlog", "workflow"],
    faq: [
      {
        q: "What are the 5 phases of project management?",
        a: "Initiation, planning, execution, monitoring and control, and closing. Small teams compress them into one loop: plan a little, execute, review, repeat.",
      },
      {
        q: "Do small teams need formal project management?",
        a: "Formal process, no — but the discipline, yes. A shared board with clear owners beats a project manager who sends status emails.",
      },
      {
        q: "What is the simplest project management tool?",
        a: "A kanban board — physical or digital. It makes work visible with zero configuration, which is why Nimbus is built around exactly that.",
      },
    ],
  },
];

export function getGlossaryTerm(slug: string): GlossaryTerm | undefined {
  return GLOSSARY_TERMS.find((term) => term.slug === slug);
}
