/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * What Sennit can do for someone, for "Find tools for me" (CUS-08, docs/personalization.md). A fixed list, chosen by
 * hand. Answers are asked for, never guessed from pages or names, and they are not kept. No browser objects, so Node can
 * test it.
 */

const QUESTIONS = {
  goals: {
    name: "What would help today?",
    answers: { compare: "Compare pages", later: "Come back later", quiet: "Stay on one thing", apart: "Keep topics apart", plan: "Plan my day", write: "Write things down" },
  },
  roles: {
    name: "What do you do here?",
    answers: { development: "Development", study: "Study", research: "Research", design: "Design", writing: "Writing", teaching: "Teaching", planning: "Everyday planning" },
  },
  interests: {
    name: "What do you enjoy?",
    answers: { reading: "Reading", making: "Cooking and making", travel: "Travel", photography: "Photography", music: "Music", shopping: "Shopping" },
  },
};

/** What someone wants now says more than what they enjoy, and that more than what they do. */
const ORDER = ["goals", "interests", "roles"];

/** `home` is a kind of card, `bar` the ID of a button, and `for` the answers a tool fits. */
const TOOLS = [
  { id: "next", name: "Pick up here", icon: "pick-up", about: "Save your next step and your place on the page, and go on there later.", how: "Also in the menu", home: "next", bar: "sennit-pick-up", for: ["later", "development", "study", "writing", "making"] },
  { id: "split", name: "Split view", icon: "layout-columns", about: "Up to four pages beside each other.", how: "Drag a tab onto a page or onto another tab", for: ["compare", "research", "design", "writing", "travel", "shopping"] },
  { id: "focus", name: "Focus", icon: "list-check", about: "Show only what belongs to your work, for as long as you say.", how: "Also in the menu", bar: "sennit-focus-button", for: ["quiet", "study", "writing", "development"] },
  { id: "space", name: "A Space of its own", icon: "folder", about: "Its own tabs, colors and Home, and its own logins if you want.", how: "The plus beside your Spaces", for: ["apart", "planning", "teaching", "music"] },
  { id: "reading", name: "Reading list", icon: "books", about: "Pages you want to read, in one place until you have.", how: "The side panel, or the ribbon beside the Spaces", home: "reading", for: ["later", "reading", "research", "study"] },
  { id: "notes", name: "Notes", icon: "notes", about: "A place to write beside the page you are on.", how: "The side panel", home: "notes", for: ["write", "research", "study", "writing", "teaching"] },
  { id: "tasks", name: "Tasks", icon: "receipt", about: "What you want to get done, with reminders if you like.", home: "tasks", for: ["plan", "planning", "development"] },
  { id: "today", name: "Today", icon: "calendar-time", about: "Your plan for the day, hour by hour.", home: "today", for: ["plan", "planning", "teaching"] },
  { id: "collections", name: "Collections", icon: "bookmark", about: "Bookmarks for one topic, each with your reason for keeping it.", how: "The ribbon beside the Spaces", for: ["photography", "shopping", "design", "research", "teaching"] },
  { id: "timer", name: "Timer", icon: "hourglass", about: "Counts down and tells you when time is up. It is no alarm clock.", home: "timer", for: ["making", "music", "quiet", "study"] },
  { id: "until", name: "Countdown", icon: "calendar", about: "Days until a trip or something else that matters.", home: "until", for: ["travel", "teaching"] },
  { id: "zones", name: "World clock", icon: "world", about: "The time where you are going, or where others are.", home: "zones", for: ["travel"] },
  { id: "habits", name: "Habits", icon: "leaf", about: "Mark the days you practiced.", home: "habits", for: ["music", "reading"] },
  { id: "developer", name: "Developer tools", icon: "code", about: "Look into a page and what it loads.", how: "Press F12", bar: "developer-button", for: ["development"] },
];

const MOST = 3;

export const Tools = {
  QUESTIONS,
  TOOLS,

  /**
   * At most three tools, each with the answers it is there for. What someone has placed already stays, also when
   * another answer would no longer bring it.
   *
   * @param {{goals: string[], roles: string[], interests: string[]}} answers
   * @param {{placed?: string[], refused?: string[]}} [made] what the person decided about single tools
   */
  suggest(answers, { placed = [], refused = [] } = {}) {
    const fits = TOOLS.map(tool => {
      const why = ORDER.map(question => (answers[question] ?? []).filter(answer => tool.for.includes(answer)));
      const rank = why.findIndex(found => found.length);
      return { tool, rank, why: ORDER.flatMap((question, i) => why[i].map(answer => QUESTIONS[question].answers[answer])) };
    }).filter(({ tool, rank }) => placed.includes(tool.id) || (rank >= 0 && !refused.includes(tool.id)));
    const kept = fits.filter(({ tool }) => placed.includes(tool.id));
    const more = fits.filter(one => !kept.includes(one)).sort((a, b) => a.rank - b.rank); // Equal ones stay in the order of the list.
    return [...kept, ...more.slice(0, Math.max(0, MOST - kept.length))];
  },
};
