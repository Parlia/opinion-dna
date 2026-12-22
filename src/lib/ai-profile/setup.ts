/** Where each AI keeps its saved instructions. Checked December 2026. */
export const AI_SETUP = [
  {
    name: "ChatGPT",
    steps: [
      "Open Settings, then Personalization.",
      "Choose Custom instructions.",
      "Paste your short profile and save.",
    ],
    note: "Free and Go accounts allow 1,500 characters. The short profile always fits.",
  },
  {
    name: "Claude",
    steps: [
      "Open Settings, then Your Claude.",
      "Find Instructions.",
      "Paste your short profile and save.",
    ],
    note: "For longer work, add the full profile to a project.",
  },
  {
    name: "Gemini",
    steps: [
      "On gemini.google.com, open Settings and help, then Personal Intelligence.",
      "Choose Instructions for Gemini.",
      "Paste your short profile and save.",
    ],
    note: "You may need a personal Google account. Work and school accounts can differ.",
  },
];
