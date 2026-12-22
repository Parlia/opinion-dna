import Link from "next/link";
import AnimateIn from "@/components/ui/AnimateIn";

const features = [
  {
    dimension: "Personality",
    count: 12,
    color: "#00B922",
    colorLight: "#00B92210",
    description:
      "Deep traits that determine how you engage with the world. Biologically embedded and remarkably stable over a lifetime.",
    anchor: "personality",
    elements: [
      { name: "Openness", slug: "openness" },
      { name: "Conscientiousness", slug: "conscientiousness" },
      { name: "Extraversion", slug: "extraversion" },
      { name: "Agreeableness", slug: "agreeableness" },
      { name: "Neuroticism", slug: "neuroticism" },
      { name: "Narcissism", slug: "narcissism" },
    ],
  },
  {
    dimension: "Values",
    count: 24,
    color: "#0054FF",
    colorLight: "#0054FF10",
    description:
      "Your motivational forces: beliefs animated by emotion that guide your decisions. Generally stable but shaped by culture and experience.",
    anchor: "values",
    elements: [
      { name: "Care", slug: "care" },
      { name: "Fairness", slug: "fairness" },
      { name: "Loyalty", slug: "loyalty" },
      { name: "Self-Direction", slug: "self-direction" },
      { name: "Achievement", slug: "achievement" },
      { name: "Tradition", slug: "tradition" },
    ],
  },
  {
    dimension: "Meta-Thinking",
    count: 12,
    color: "#8A00FF",
    colorLight: "#8A00FF10",
    description:
      "How your mind naturally works: where it rests, what it tends toward, the distinctive features of your mental processing.",
    anchor: "meta-thinking",
    elements: [
      { name: "Dogmatism", slug: "dogmatism" },
      { name: "Need for Cognition", slug: "need-for-cognition" },
      { name: "Intellectual Humility", slug: "intellectual-humility" },
      { name: "Intolerance for Uncertainty", slug: "intolerance-for-uncertainty" },
      { name: "Just World", slug: "just-world-belief" },
    ],
  },
];

export default function Features() {
  return (
    <section id="what-it-is" className="px-6 py-24 max-w-6xl mx-auto">
      <AnimateIn>
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl text-black">
            Three dimensions. 48 elements.
          </h2>
          <p className="mt-4 text-lg text-muted max-w-2xl mx-auto">
            Most tests stop at personality. This one adds your values and how
            you think, so you can see how the three work together.
          </p>
        </div>
      </AnimateIn>

      <div className="grid md:grid-cols-3 gap-8">
        {features.map((feature, i) => (
          <AnimateIn key={feature.dimension} delay={i * 100}>
            <div
              className="bg-white rounded-xl p-8 shadow-sm border border-border relative overflow-hidden transition-all duration-300 hover:shadow-lg hover:-translate-y-1"
            >
              {/* Colored top accent */}
              <div
                className="absolute top-0 left-0 right-0 h-1"
                style={{ backgroundColor: feature.color }}
              />
              {/* Subtle color fade on right edge */}
              <div
                className="absolute top-0 right-0 bottom-0 w-1/3 pointer-events-none"
                style={{
                  background: `linear-gradient(to right, transparent, ${feature.color}12)`,
                }}
              />
              <div className="flex items-center gap-3 mb-4">
                <div
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-xs font-bold"
                  style={{ backgroundColor: feature.color }}
                >
                  {feature.count}
                </div>
                <h3 className="text-xl text-black">
                  {feature.dimension}
                </h3>
              </div>
              <p className="text-foreground leading-relaxed mb-4">
                {feature.description}
              </p>
              <p className="text-sm text-muted">
                {feature.elements.map((el, j) => (
                  <span key={el.slug}>
                    {j > 0 && ", "}
                    <Link
                      href={`/dimensions/${el.slug}`}
                      className="hover:text-primary hover:underline transition-colors"
                    >
                      {el.name}
                    </Link>
                  </span>
                ))}
                {", "}
                <Link
                  href={`/dimensions#${feature.anchor}`}
                  className="text-primary hover:underline"
                >
                  all {feature.count} &rarr;
                </Link>
              </p>
            </div>
          </AnimateIn>
        ))}
      </div>
    </section>
  );
}
