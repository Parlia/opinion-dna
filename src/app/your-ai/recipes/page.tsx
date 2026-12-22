import type { Metadata } from "next";
import Link from "next/link";
import { ROOT_OG_IMAGES, ROOT_TWITTER_IMAGES } from "@/lib/seo/share-images";
import SEOPageLayout, {
  articleJsonLd,
  Breadcrumbs,
  SEOPageCTA,
} from "@/components/seo/SEOPageLayout";
import { CopyBlock } from "@/components/CopyBlock";
import { RECIPES } from "@/lib/ai-profile/recipes";

const TITLE = "10 AI Prompts That Use Your Personality | Opinion DNA®";
const DESCRIPTION =
  "Prompts for ChatGPT, Claude or Gemini that use your personality and values: make a decision, prepare for a hard conversation, or get honest disagreement.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: "https://www.opiniondna.com/your-ai/recipes" },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: "https://www.opiniondna.com/your-ai/recipes",
    images: ROOT_OG_IMAGES,
  },
  twitter: { card: "summary_large_image", images: ROOT_TWITTER_IMAGES },
};

export default function RecipesPage() {
  return (
    <SEOPageLayout
      jsonLd={[articleJsonLd({
        headline: "10 AI prompts that use your personality",
        description: DESCRIPTION,
        path: "/your-ai/recipes",
      })]}
    >
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Your AI", href: "/your-ai" },
          { label: "Recipes" },
        ]}
      />
      <h1 className="text-3xl md:text-4xl lg:text-5xl text-black leading-tight">
        10 things to ask an AI that knows you
      </h1>
      <p className="mt-4 text-lg text-muted max-w-2xl leading-relaxed">
        Each one works once your profile is saved in ChatGPT, Claude or Gemini. No Opinion DNA
        profile yet? Paste in whatever you know about yourself, Big Five scores included, and most of
        them still work.{" "}
        <Link href="/your-ai#setup" className="text-primary underline underline-offset-4">
          Where to paste it
        </Link>
      </p>

      <nav aria-label="Recipes" className="mt-8">
        <ol className="grid sm:grid-cols-2 gap-x-8 gap-y-2 list-decimal pl-5">
          {RECIPES.map((r) => (
            <li key={r.id}>
              <a href={`#${r.id}`} className="text-primary hover:underline">
                {r.title}
              </a>
            </li>
          ))}
        </ol>
      </nav>

      {RECIPES.map((r, i) => (
        <section key={r.id} id={r.id} className="mt-14 scroll-mt-24">
          <h2 className="text-2xl text-black">
            {i + 1}. {r.title}
          </h2>
          <p className="mt-2 mb-5 text-muted">{r.when}</p>
          <CopyBlock text={r.prompt} label="Copy" />
          <p className="mt-3 text-sm text-muted">Leans on: {r.uses}</p>
        </section>
      ))}

      <section className="mt-16">
        <h2 className="text-2xl md:text-3xl text-black mb-4">Two habits worth keeping</h2>
        <ul className="space-y-3 text-lg leading-relaxed list-disc pl-6">
          <li>Check facts somewhere else when they matter. A profile changes how an AI talks to you. It doesn&apos;t make it right.</li>
          <li>For health, money or legal trouble, use it to prepare your questions, then ask a person who&apos;s qualified.</li>
        </ul>
      </section>

      <SEOPageCTA label="Start the Free Quiz" />
    </SEOPageLayout>
  );
}
