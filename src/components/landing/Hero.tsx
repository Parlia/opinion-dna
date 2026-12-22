export default function Hero() {
  return (
    <section className="relative overflow-hidden">
      {/* Animated gradient strip */}
      <div className="absolute top-0 left-0 right-0 h-[300px] -z-10 opacity-30">
        <div
          className="absolute inset-0 animate-gradient-shift"
          style={{
            background:
              "linear-gradient(115deg, #ec4899, #a855f7, #6366f1, #22d3ee, #84cc16, #f97316, #ec4899, #a855f7, #6366f1)",
            backgroundSize: "300% 100%",
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(to bottom, transparent 0%, var(--background) 100%)",
          }}
        />
      </div>

      {/* Abstract concentric rings */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 -z-10 pointer-events-none">
        <div className="relative w-[600px] h-[600px] md:w-[800px] md:h-[800px] opacity-[0.04]">
          {[...Array(6)].map((_, i) => (
            <div
              key={i}
              className="absolute rounded-full border border-foreground"
              style={{ inset: `${i * 60}px` }}
            />
          ))}
        </div>
      </div>

      <div className="px-6 pt-28 pb-24 text-center max-w-4xl mx-auto">
        <div>
          <h1 className="text-4xl md:text-5xl lg:text-6xl tracking-tight text-black leading-[1.1]">
            See how you think.{" "}
            <span className="italic text-primary">Then compare notes.</span>
          </h1>
        </div>
        <div>
          <p className="mt-6 text-lg md:text-xl text-muted max-w-2xl mx-auto leading-relaxed">
            179 questions about your personality, your values and how you make
            up your mind. Finish, and you&apos;ll see your Big Five and the 3
            places you differ most from other people, free.
          </p>
        </div>
        <div>
          <div className="mt-10 flex flex-col sm:flex-row gap-4 justify-center">
            <a
              href="/signup"
              className="inline-flex items-center justify-center px-8 py-4 bg-primary text-white font-semibold rounded-lg text-lg hover:bg-primary/90 transition-all hover:shadow-lg hover:shadow-primary/20"
            >
              Start the Free Quiz
            </a>
            <a
              href="#how-it-works"
              className="inline-flex items-center justify-center px-8 py-4 border-2 border-border text-foreground font-semibold rounded-lg text-lg hover:border-primary hover:text-primary transition-colors"
            >
              Learn More
            </a>
          </div>
          <p className="mt-4 text-sm text-muted">
            $47 unlocks all 48 scores and your personal report.
          </p>
        </div>
        <div>
          <div className="mt-12 flex items-center justify-center gap-8 text-sm text-muted">
            <span className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#00B922]" />
              48 dimensions
            </span>
            <span className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#0054FF]" />
              60+ experts interviewed
            </span>
            <span className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#8A00FF]" />
              10-15 minutes
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
