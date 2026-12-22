import type { Metadata } from "next";
import Link from "next/link";
import { ROOT_OG_IMAGES, ROOT_TWITTER_IMAGES } from "@/lib/seo/share-images";
import SEOPageLayout, {
  articleJsonLd,
  Breadcrumbs,
  SEOFinalCTA,
  SEOPageFAQ,
  SEOPricingCard,
} from "@/components/seo/SEOPageLayout";
import { CopyBlock } from "@/components/CopyBlock";
import { buildShortProfile } from "@/lib/ai-profile/profile";
import { SAMPLE_SCORES } from "@/lib/ai-profile/sample";
import { RECIPES } from "@/lib/ai-profile/recipes";

const TITLE = "Help ChatGPT, Claude or Gemini Understand You | Opinion DNA®";
const DESCRIPTION =
  "Take a personality, values and thinking-style quiz, then paste your results into ChatGPT, Claude or Gemini so its answers suit how you think. Free to start.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: "https://www.opiniondna.com/your-ai" },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: "https://www.opiniondna.com/your-ai",
    images: ROOT_OG_IMAGES,
  },
  twitter: { card: "summary_large_image", images: ROOT_TWITTER_IMAGES },
};

const setup = [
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

const faq = [
  {
    question: "Do I have to pay?",
    answer:
      "No. The quiz is free, and so is a short AI profile made from 8 of your scores: the Big Five, and the 3 where you differ most from other people. For $47 you unlock all 48 scores, your personal report and the full profile.",
  },
  {
    question: "Which AIs does it work with?",
    answer:
      "Any that lets you paste text. ChatGPT, Claude and Gemini each have a place to save it, so you only do it once. With the others, paste it at the start of a chat.",
  },
  {
    question: "Can my AI just work out my personality from our chats?",
    answer:
      "It can guess, and it only sees the side of you that asks it questions. A profile gives it a starting point you've read and agreed with. You can see every line, change it or take it away.",
  },
  {
    question: "Will it make the AI agree with me more?",
    answer:
      "It's written to do the opposite. Every profile tells the AI to put facts first, to say when you're wrong and not to flatter you. If you tend to go along with things, it asks the AI to check that you mean it.",
  },
  {
    question: "Is it private?",
    answer:
      "You decide where it goes. We don't connect to your AI or send it anything. Your profile leaves out 10 sensitive scores, such as the Dark Triad and views on authority, unless you add them. Once you paste it into another company's service, that company's privacy policy applies.",
  },
  {
    question: "Is there an MCP server or an app to connect?",
    answer:
      "Not yet. Your results don't change from day to day, so pasting them once does the same job with nothing to connect. If you'd use a live connection, tell us at hello@opiniondna.com.",
  },
];

export default function YourAiPage() {
  return (
    <SEOPageLayout
      jsonLd={[articleJsonLd({ headline: "Help your AI understand you", description: DESCRIPTION, path: "/your-ai" })]}
      afterContent={
        <SEOFinalCTA
          heading="Tell your AI who it's talking to"
          subheading="179 questions, 10 to 15 minutes. Then copy, paste and ask it something you've been stuck on."
          ctaLabel="Start the Free Quiz"
          trustLine="Free to take, with a free AI profile. $47 unlocks everything."
        />
      }
    >
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Your AI" }]} />

      <h1 className="text-3xl md:text-4xl lg:text-5xl text-black leading-tight">
        Your AI gives everyone the same answer. Tell it who you are.
      </h1>
      <p className="mt-4 text-lg text-muted max-w-2xl leading-relaxed">
        Take the Opinion DNA quiz and get a short profile of how you think, what you value and how
        you like to be told things. Paste it into ChatGPT, Claude or Gemini once, and it has
        something to go on.
      </p>
      <div className="mt-8 flex flex-col sm:flex-row gap-4">
        <Link
          href="/signup"
          className="inline-flex items-center justify-center px-8 py-4 bg-primary text-white font-semibold rounded-lg text-lg hover:bg-primary/90 transition-colors"
        >
          Start the Free Quiz
        </Link>
        <a
          href="#sample"
          className="inline-flex items-center justify-center px-8 py-4 border-2 border-border text-foreground font-semibold rounded-lg text-lg hover:border-primary hover:text-primary transition-colors"
        >
          See a Sample
        </a>
      </div>

      <section className="mt-16">
        <h2 className="text-2xl md:text-3xl text-black mb-3">One question, two people</h2>
        <p className="text-muted mb-6">
          Two invented people ask: &ldquo;Should I take the new job?&rdquo; Here&apos;s the kind of
          difference a profile makes.
        </p>
        <div className="grid sm:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl border border-border p-6">
            <h3 className="text-lg text-black">Priya goes along with things</h3>
            <p className="mt-1 text-sm text-muted">High Agreeableness, high Intellectual Humility</p>
            <p className="mt-4 leading-relaxed">
              &ldquo;Before the pros and cons: three of your four reasons are about what your manager
              hopes for. What would you choose if nobody would be disappointed? Start there, and
              don&apos;t drop your doubt about the commute so quickly.&rdquo;
            </p>
          </div>
          <div className="bg-white rounded-xl border border-border p-6">
            <h3 className="text-lg text-black">Tom wants it settled</h3>
            <p className="mt-1 text-sm text-muted">High Intolerance for Uncertainty, high Security</p>
            <p className="mt-4 leading-relaxed">
              &ldquo;Two things are certain: the pay and the start date. Two aren&apos;t: the team and
              the budget. One call would settle both. If it goes badly, your notice period is a
              month, so you can undo this.&rdquo;
            </p>
          </div>
        </div>
      </section>

      <section id="sample" className="mt-16 scroll-mt-24">
        <h2 className="text-2xl md:text-3xl text-black mb-3">What a profile looks like</h2>
        <p className="text-muted mb-6">
          This one belongs to an invented person. Yours is built from your own answers.
        </p>
        <CopyBlock text={buildShortProfile(SAMPLE_SCORES)} label="Copy the sample" />
      </section>

      <section id="setup" className="mt-16 scroll-mt-24">
        <h2 className="text-2xl md:text-3xl text-black mb-3">Where to paste it</h2>
        <p className="text-muted mb-6">Menus move. We checked these in December 2026.</p>
        <div className="grid md:grid-cols-3 gap-6">
          {setup.map((s) => (
            <div key={s.name} className="bg-white rounded-xl border border-border p-6">
              <h3 className="text-lg text-black">{s.name}</h3>
              <ol className="mt-3 space-y-2 list-decimal pl-5 leading-relaxed">
                {s.steps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
              <p className="mt-4 text-sm text-muted">{s.note}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-16">
        <h2 className="text-2xl md:text-3xl text-black mb-3">Then ask it something real</h2>
        <p className="text-muted mb-6">
          We&apos;ve written {RECIPES.length} prompts that make use of a profile. Three to start with:
        </p>
        <ul className="grid sm:grid-cols-3 gap-4">
          {RECIPES.slice(0, 3).map((r) => (
            <li key={r.id}>
              <Link
                href={`/your-ai/recipes#${r.id}`}
                className="block h-full bg-white rounded-xl border border-border p-5 hover:border-primary transition-colors"
              >
                <span className="font-semibold text-black">{r.title}</span>
                <span className="mt-2 block text-sm text-muted">{r.when}</span>
              </Link>
            </li>
          ))}
        </ul>
        <p className="mt-6">
          <Link href="/your-ai/recipes" className="text-primary underline underline-offset-4">
            See all {RECIPES.length} recipes
          </Link>
        </p>
      </section>

      <section className="mt-16">
        <h2 className="text-2xl md:text-3xl text-black mb-4">Does it work?</h2>
        <div className="space-y-4 leading-relaxed text-lg">
          <p>
            It&apos;s early. In{" "}
            <a
              href="https://arxiv.org/abs/2608.18085"
              className="text-primary underline underline-offset-4"
            >
              one 2026 study with simulated users
            </a>
            , answers from an AI that knew the person&apos;s main trait were preferred 57% of the
            time, against 39% for one that didn&apos;t.
          </p>
          <p>
            The same study found a cost. The AIs that knew more were a little less truthful, and with
            disagreeable people some of them copied the person&apos;s tone. That&apos;s why every profile we write
            tells the AI to put facts first, and to disagree with you when you&apos;re wrong.
          </p>
          <p>
            We haven&apos;t tested our own profiles this way yet. The best check is yours: ask the
            same question with the profile and without it, and keep the one that helps.
          </p>
        </div>
      </section>

      <SEOPricingCard
        heading="Start free, add the rest later"
        subheading="The free profile uses 8 scores. The full one adds your values and your thinking style."
        planName="Personal"
        price="$47"
        priceSuffix="one-time"
        features={[
          "Your full AI profile, short and long versions",
          "All 48 scores, compared with the average",
          "A personal report on life, relationships and work",
          "Compare with a partner, friend or co-founder",
        ]}
        ctaLabel="Start Free"
      />

      <SEOPageFAQ items={faq} pageUrl="/your-ai" />
    </SEOPageLayout>
  );
}
