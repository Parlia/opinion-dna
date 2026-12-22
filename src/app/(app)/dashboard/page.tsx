"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { Notice } from "@/components/Notice";

interface DashboardState {
  loading: boolean;
  hasPurchase: boolean;
  quizProgress: number; // 0-179
  hasScores: boolean;
  hasReport: boolean;
  hasComparison: boolean;
  userName: string;
}

export default function DashboardPage() {
  return (
    <Suspense fallback={
      <div className="max-w-4xl mx-auto px-4 py-12">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-[var(--beige-dark)] rounded w-48" />
          <div className="h-4 bg-[var(--beige-dark)] rounded w-64" />
          <div className="h-40 bg-[var(--beige-dark)] rounded-2xl mt-8" />
        </div>
      </div>
    }>
      <DashboardContent />
    </Suspense>
  );
}

function DashboardContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [state, setState] = useState<DashboardState>({
    loading: true,
    hasPurchase: false,
    quizProgress: 0,
    hasScores: false,
    hasReport: false,
    hasComparison: false,
    userName: "",
  });

  useEffect(() => {
    async function loadDashboard() {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // Prefer the name the user asked to be called (signup form / Settings).
      const { data: profile } = await supabase
        .from("profiles")
        .select("preferred_name, full_name")
        .eq("id", user.id)
        .single();
      const userName =
        profile?.preferred_name?.trim() ||
        user.user_metadata?.preferred_name ||
        profile?.full_name?.trim() ||
        user.user_metadata?.full_name ||
        user.email?.split("@")[0] ||
        "there";
      const justPurchased = searchParams.get("purchase") === "success";

      // If returning from Stripe checkout, verify the purchase
      const sessionId = searchParams.get("session_id");
      if (searchParams.get("purchase") === "success" && sessionId) {
        try {
          await fetch("/api/stripe/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ session_id: sessionId }),
          });
          // Clean up URL params
          window.history.replaceState({}, "", "/dashboard");
        } catch (err) {
          console.error("Purchase verification failed:", err);
        }
      }

      // Check for completed purchase
      const { data: purchases } = await supabase
        .from("purchases")
        .select("id, type, status")
        .eq("user_id", user.id)
        .eq("status", "completed")
        .limit(1);

      const hasPurchase = (purchases?.length ?? 0) > 0;

      // Count quiz responses
      const { count: quizProgress } = await supabase
        .from("quiz_responses")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id);

      // Check for scores
      const { data: scores } = await supabase
        .from("user_scores")
        .select("id")
        .eq("user_id", user.id)
        .limit(1);

      const hasScores = (scores?.length ?? 0) > 0;

      // Check for personal report (not comparison reports)
      const { data: reports } = await supabase
        .from("reports")
        .select("id, status")
        .eq("user_id", user.id)
        .eq("type", "personal")
        .eq("status", "completed")
        .limit(1);

      const hasReport = (reports?.length ?? 0) > 0;

      // Check for at least one completed comparison report (any relationship type)
      const { data: comparisonReports } = await supabase
        .from("reports")
        .select("id")
        .eq("user_id", user.id)
        .eq("type", "comparison")
        .eq("status", "completed")
        .limit(1);

      const hasComparison = (comparisonReports?.length ?? 0) > 0;

      // Fresh from checkout with the purchase recorded: skip the checklist.
      // Most people now pay after finishing the free quiz, so their scores
      // are already unlocked (by /api/stripe/verify above) and the report can
      // start right away. Anyone who paid first goes to the quiz.
      const quizDone = hasScores || (quizProgress ?? 0) >= 179;
      if (justPurchased && hasPurchase) {
        if (!quizDone) {
          router.replace("/quiz");
          return;
        }
        if (!hasReport) {
          router.replace("/report");
          return;
        }
      }

      setState({
        loading: false,
        hasPurchase,
        quizProgress: quizProgress ?? 0,
        hasScores,
        hasReport,
        hasComparison,
        userName,
      });
    }

    loadDashboard();
  }, []);

  if (state.loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-[var(--beige-dark)] rounded w-48" />
          <div className="h-4 bg-[var(--beige-dark)] rounded w-64" />
          <div className="h-40 bg-[var(--beige-dark)] rounded-2xl mt-8" />
        </div>
      </div>
    );
  }

  const quizComplete = state.hasScores || state.quizProgress >= 179;
  const totalQuestions = 179;

  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <Notice />
      <h1 className="text-2xl font-semibold text-[var(--foreground)]">
        Hello, {state.userName}
      </h1>
      <p className="mt-1 text-[var(--muted)]">
        {quizComplete ? "Here's where you are." : "Start with the quiz. It takes 10 to 15 minutes, and it's free."}
      </p>

      <div className="mt-8 space-y-4">
        {/* Step 1: Take Quiz (free) */}
        <StepCard
          step={1}
          title="Take the quiz"
          description={
            quizComplete
              ? "Quiz complete"
              : state.quizProgress > 0
              ? `${state.quizProgress} of ${totalQuestions} questions answered`
              : "Answer 179 carefully designed questions. It's free, and your progress saves as you go."
          }
          completed={quizComplete}
          active={!quizComplete}
          actionLabel={state.quizProgress > 0 ? "Continue Quiz" : "Start Quiz"}
          actionHref="/quiz"
          progress={state.quizProgress > 0 && !quizComplete ? state.quizProgress / totalQuestions : undefined}
          hideCompletedAction
        />

        {/* Step 2: Unlock (purchase) */}
        <StepCard
          step={2}
          title="Unlock your full results"
          description={
            state.hasPurchase
              ? "Purchase complete"
              : quizComplete
              ? "Your free preview is ready. Unlock all 48 scores and your personal report for $47."
              : "Finish the quiz to see a free preview, then unlock all 48 scores and your personal report for $47."
          }
          completed={state.hasPurchase}
          active={quizComplete && !state.hasPurchase}
          actionLabel="See My Preview"
          actionHref="/scores"
          hideCompletedAction
        />

        {/* Step 3: View Scores */}
        <StepCard
          step={3}
          title="View your scores"
          description="See your 48 element scores across Personality, Values, and Meta-Thinking."
          completed={state.hasScores}
          active={state.hasPurchase && quizComplete && !state.hasScores}
          actionLabel="View Scores"
          actionHref="/scores"
        />

        {/* Step 4: Read Report */}
        <StepCard
          step={4}
          title="Read your report"
          description="Get your AI-generated personal report with detailed insights."
          completed={state.hasReport}
          active={state.hasScores && !state.hasReport}
          actionLabel={state.hasReport ? "View Report" : "Generate Report"}
          actionHref="/report"
        />

        {/* Step 5: Compare with others */}
        <StepCard
          step={5}
          title="Compare with others"
          description={
            state.hasComparison
              ? "Invite another friend, partner, or co-founder to compare — or view the reports you already have."
              : state.hasReport
              ? "Invite a friend, partner, or co-founder. When they complete their own assessment, you unlock a comparison report together."
              : "You can invite someone any time from Compare. Your report unlocks once you both have your results."
          }
          completed={state.hasComparison}
          active={state.hasReport && !state.hasComparison}
          actionLabel={state.hasComparison ? "Invite Someone Else" : "Invite Someone"}
          actionHref="/compare"
        />
      </div>

      {quizComplete && (
        <div className="mt-6 p-6 rounded-2xl border border-[var(--border)] bg-white flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="font-medium text-[var(--foreground)]">Share your results with your AI</h2>
            <p className="mt-1 text-sm text-[var(--muted)]">
              Copy a short profile into ChatGPT, Claude or Gemini, so its answers suit how you think.
            </p>
          </div>
          <Link
            href="/my-ai"
            className="self-start sm:self-auto shrink-0 px-4 py-2.5 border border-[var(--primary)] text-[var(--primary)] rounded-xl text-sm font-medium hover:bg-[var(--primary-light)] transition-colors"
          >
            Get My AI Profile
          </Link>
        </div>
      )}
    </div>
  );
}

function StepCard({
  step,
  title,
  description,
  completed,
  active,
  actionLabel,
  actionHref,
  progress,
  hideCompletedAction,
}: {
  step: number;
  title: string;
  description: string;
  completed: boolean;
  active: boolean;
  actionLabel: string;
  actionHref: string;
  progress?: number;
  hideCompletedAction?: boolean;
}) {
  return (
    <div
      className={`p-6 rounded-2xl border transition-all ${
        completed
          ? "bg-green-50 border-green-200"
          : active
          ? "bg-white border-[var(--primary)] shadow-sm"
          : "bg-[var(--beige-light)] border-[var(--border)] opacity-60"
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4">
        <div className="flex items-start gap-4 min-w-0">
          <div
            className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium shrink-0 mt-0.5 ${
              completed
                ? "bg-green-600 text-white"
                : active
                ? "bg-[var(--primary)] text-white"
                : "bg-[var(--beige-dark)] text-[var(--muted)]"
            }`}
          >
            {completed ? (
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            ) : (
              step
            )}
          </div>
          <div className="min-w-0">
            <h3 className="font-medium text-[var(--foreground)]">{title}</h3>
            <p className="mt-1 text-sm text-[var(--muted)]">{description}</p>
            {progress !== undefined && (
              <div className="mt-3 w-full max-w-xs">
                <div className="h-2 bg-[var(--beige-dark)] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[var(--primary)] rounded-full transition-all"
                    style={{ width: `${Math.round(progress * 100)}%` }}
                  />
                </div>
                <p className="mt-1 text-xs text-[var(--muted)]">
                  {Math.round(progress * 100)}% complete
                </p>
              </div>
            )}
          </div>
        </div>
        {active && (
          <Link
            href={actionHref}
            className="self-start sm:self-auto shrink-0 px-4 py-2.5 bg-[var(--primary)] text-white rounded-xl text-sm font-medium hover:opacity-90 transition-opacity"
          >
            {actionLabel}
          </Link>
        )}
        {completed && !active && !hideCompletedAction && (
          <Link
            href={actionHref}
            className="self-start sm:self-auto shrink-0 px-4 py-2.5 border border-[var(--border)] rounded-xl text-sm text-[var(--muted)] hover:text-[var(--foreground)] transition-colors"
          >
            {actionLabel}
          </Link>
        )}
      </div>
    </div>
  );
}
