/** Prompts for /your-ai/recipes. Each works on its own once a profile is pasted in. */
export interface Recipe {
  id: string;
  title: string;
  when: string;
  prompt: string;
  uses: string;
}

export const RECIPES: Recipe[] = [
  {
    id: "disagree",
    title: "Ask it to disagree with you",
    when: "You've made up your mind and nobody has pushed back.",
    prompt:
      "Here's what I've decided and why: [your decision]. Using my profile, tell me which part of my reasoning comes from how I think and which part comes from the evidence. Then give me the strongest case against it, in the form I'm most likely to listen to.",
    uses: "Intellectual Humility, Dogmatism, Agreeableness",
  },
  {
    id: "decision",
    title: "Make a decision you've been putting off",
    when: "You have too many options, or not enough certainty.",
    prompt:
      "I need to decide [the decision] by [date]. Look at my profile for how I handle uncertainty, risk and choice. Tell me what's probably slowing me down, cut the options to the ones that matter, and give me one small step that would settle it.",
    uses: "Intolerance for Uncertainty, Security, Self-Direction",
  },
  {
    id: "conversation",
    title: "Get ready for a hard conversation",
    when: "Someone sees it differently, and it matters to both of you.",
    prompt:
      "I'm talking to [who] about [what]. Here's their side as fairly as I can put it: [their side]. Using my profile, tell me what I'm likely to miss or overreact to. Then help me with a first sentence, and one question I should ask before I explain myself.",
    uses: "Agreeableness, Suppression Tendency, Care, Fairness",
  },
  {
    id: "learn",
    title: "Learn something the way you learn",
    when: "The usual explanation didn't stick.",
    prompt:
      "Teach me [topic]. Use my profile to choose the depth, the order and the kind of examples. Stop after each part and ask me one question that shows whether I've understood it.",
    uses: "Need for Cognition, Openness, Subjective Numeracy",
  },
  {
    id: "plan",
    title: "Make a plan you'll actually follow",
    when: "Your plans look good on Monday and fall apart by Wednesday.",
    prompt:
      "Help me plan [goal] over the next [time]. My profile says how organized I am and what motivates me. Build a plan for that person, not an ideal one. Tell me where I'll probably drop it, and what to do when I do.",
    uses: "Conscientiousness, Achievement, Stimulation",
  },
  {
    id: "write",
    title: "Edit your writing and keep your voice",
    when: "AI edits make you sound like everyone else.",
    prompt:
      "Edit this and keep it sounding like me: [your text]. Use my profile to judge what's really my style and what's a habit that gets in the way. Show me each change you'd make and why, and let me choose.",
    uses: "Self-Direction, Openness, Extraversion",
  },
  {
    id: "numbers",
    title: "Understand the numbers",
    when: "A bill, a study, a pension letter or a set of odds.",
    prompt:
      "Explain this to me: [paste it]. Match how comfortable my profile says I am with numbers. Tell me what the numbers say, what they leave out, and the one figure I should remember.",
    uses: "Subjective Numeracy, Need for Cognition",
  },
  {
    id: "other",
    title: "See it from the other side",
    when: "You can't understand how anyone could think that.",
    prompt:
      "I can't see why someone would believe [the view]. Look at my values and tell me which one makes this hard for me to see. Then explain the view the way a thoughtful person who holds it would, with no digs.",
    uses: "Fairness, Care, Self-Direction, Security",
  },
  {
    id: "badnews",
    title: "Hear bad news in a useful way",
    when: "Feedback, a rejection, a result you didn't want.",
    prompt:
      "Here's some feedback I got: [paste it]. Using my profile, tell me how I'm likely to hear it, and what it actually says. Separate what I can change from what I can't, and give me one thing to do this week.",
    uses: "Neuroticism, Emotional Reappraisal, Agreeableness",
  },
  {
    id: "check",
    title: "Check whether the profile is right",
    when: "Once a month, or whenever the answers feel off.",
    prompt:
      "Look at my profile and our recent chats. Which lines fit how I really am here, and which don't? Quote what I said that makes you think so. Suggest changes to the profile, and don't change anything until I agree.",
    uses: "All of them",
  },
];
