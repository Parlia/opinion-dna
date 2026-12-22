import type { SupabaseClient } from "@supabase/supabase-js";
import { deriveChannel } from "@/lib/attribution";
import { HEARD_FROM_SKIPPED, readHeardFrom } from "@/lib/heard-from";

/**
 * Admin scorecard metrics — the single source of truth for opiniondna.com/admin.
 *
 * Opinion DNA is a one-time purchase ($47 personal + paid comparison reports),
 * so there is no MRR. The scorecard is built around MONTHLY sales velocity:
 * month-to-date revenue and a daily run-rate against the £10K/month goal — not a
 * cumulative all-time total. All headline numbers are computed on REAL sales
 * (a completed Stripe charge with amount > 0 from a non-internal user). Comped
 * $0 rows and internal/test/founder accounts are excluded and reported
 * separately so the real number is never overstated.
 *
 * Both the embedded JSON blob on /admin and GET /api/admin/metrics serialize the
 * `AdminMetrics` object below, so a human and an automated agent read the exact
 * same snapshot. Numbers that can't be computed yet are `null` (the consumer
 * flags them "not yet tracked") rather than a wrong value.
 */

// ---------------------------------------------------------------------------
// Live product prices (source of truth: src/lib/stripe/products.ts).
// The upgrade brief used $67/$97 placeholders; the real prices are below.
// ---------------------------------------------------------------------------
const PRICE_PERSONAL_USD = 47;
const PRICE_COUPLES_USD = 49;
const PRICE_COFOUNDERS_USD = 399;

// £10,000/month goal. USD target uses ~1.26 USD/GBP (brief's figure); sales
// target derives from the $47 personal price.
const TARGET_GBP = 10000;
const TARGET_USD = 12600;
const MONTHLY_SALES_TARGET = Math.round(TARGET_USD / PRICE_PERSONAL_USD); // 268
const DAILY_SALES_TARGET = 9;

const DAY_MS = 24 * 60 * 60 * 1000;

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------
export interface FunnelWindow {
  signups: number;
  /** Answered the first question. Null if the answer data wasn't loaded. */
  quiz_starts: number | null;
  /** Answered every question, whether or not they have paid (the quiz is free). */
  quiz_completed: number;
  paid_personal: number;
  report_ready: number;
  signup_to_paid_rate: number | null;
  /** quiz starts / signups */
  quiz_start_rate: number | null;
  /** quiz completed / quiz starts (or / signups when starts aren't known) */
  quiz_complete_rate: number | null;
  /** paid / quiz completed: how well the free preview sells the unlock */
  quiz_to_paid_rate: number | null;
  paid_to_report_rate: number | null;
}

interface ProductStat {
  price_usd: number;
  sales_mtd: number;
  revenue_mtd_usd: number;
  sales_all_time: number;
  revenue_all_time_usd: number;
}

export interface AdminMetrics {
  as_of: string;
  timezone: string;
  goal: {
    monthly_revenue_target_gbp: number;
    monthly_revenue_target_usd: number;
    monthly_sales_target: number;
    daily_sales_target: number;
  };
  sales: {
    today_count: number;
    today_revenue_usd: number;
    mtd_count: number;
    mtd_revenue_usd: number;
    mtd_net_revenue_usd: number;
    mtd_progress_pct: number;
    mtd_run_rate_per_day: number;
    projected_month_end_usd: number;
    last_7d_count: number;
    last_7d_revenue_usd: number;
    last_30d_count: number;
    last_30d_revenue_usd: number;
    all_time_count: number;
    all_time_revenue_usd: number;
    refunds_mtd_count: number;
    refunds_mtd_usd: number;
    days_since_last_real_sale: number | null;
  };
  products: {
    personal: ProductStat;
    couples: ProductStat;
    cofounders: ProductStat;
  };
  comparisons: {
    friends_mtd: number;
    couples_mtd: number;
    cofounders_mtd: number;
    total_mtd: number;
    friends_all_time: number;
    couples_all_time: number;
    cofounders_all_time: number;
    total_all_time: number;
  };
  attach: {
    personal_buyers_mtd: number;
    buyers_with_paid_comparison: number;
    attach_rate: number | null;
  };
  funnel_mtd: FunnelWindow;
  funnel: {
    mtd: FunnelWindow;
    last_7d: FunnelWindow;
    last_30d: FunnelWindow;
    all_time: FunnelWindow;
  };
  channels: {
    tracked: boolean;
    note: string;
    rows: {
      source: string;
      signups: number;
      sales: number;
      revenue_usd: number;
      signup_to_paid_rate: number | null;
    }[];
  };
  /**
   * What people say when asked "How did you find us?" (real users only).
   * Separate from `channels`, which is what the browser reported. `not_asked`
   * covers accounts from before the question and people who never opened the quiz.
   */
  self_reported: {
    rows: {
      answer: string;
      signups_mtd: number;
      sales_mtd: number;
      revenue_mtd_usd: number;
      signups_all_time: number;
      sales_all_time: number;
      revenue_all_time_usd: number;
    }[];
    skipped_mtd: number;
    skipped_all_time: number;
    not_asked_all_time: number;
  };
  /**
   * First landing path (first public page of the attributed visit), grouped
   * across REAL users. Forward-looking: users who signed up before capture
   * (or whose capture missed) are counted in `not_captured`, never guessed.
   */
  landing_pages: {
    tracked: boolean;
    not_captured_users: number;
    rows: {
      path: string;
      signups_mtd: number;
      signups_all_time: number;
      sales_all_time: number;
      revenue_usd_all_time: number;
      /** First-touch channel → signup count, for this landing path. */
      channels: Record<string, number>;
    }[];
  };
  /** Latest real sales with first-touch channel + landing path (no emails). */
  recent_sales: {
    created_at: string;
    product: string;
    amount_usd: number;
    channel: string;
    landing_path: string | null;
  }[];
  referral_loop: {
    invites_sent_mtd: number;
    invites_accepted_mtd: number;
    invites_sent_all_time: number;
    invites_accepted_all_time: number;
    invite_accept_rate: number | null;
    invited_signups: number;
    invited_paid: number;
  };
  data_quality: {
    real_users: number;
    internal_or_test_users: number;
    comped_purchases_excluded_mtd: number;
    internal_flag_source: "db" | "heuristic";
  };
  history: { date: string; sales: number; revenue_usd: number; signups: number }[];
}

export interface AdminUserRow {
  userId: string;
  email: string;
  fullName: string | null;
  isInternal: boolean;
  channel: string;
  landingPath: string | null;
  createdAt: string;
  quizCompleted: boolean;
  personalPaid: boolean;
  personalPaidAmountCents: number;
  personalReportStatus: "none" | "generating" | "completed" | "failed";
  invitesSent: number;
  invitesAccepted: number;
  comparisonsCompleted: number;
  lastActivityAt: string;
}

// ---------------------------------------------------------------------------
// Raw, normalized data — fetched once, reused by buildMetrics + buildUserRows
// ---------------------------------------------------------------------------
interface RawUser {
  id: string;
  email: string;
  createdAt: string;
  /** Answer to "How did you find us?", "skipped", or null if never asked. */
  heardFrom?: string | null;
}
interface RawProfile {
  id: string;
  fullName: string | null;
  isInternal: boolean;
  utmSource: string | null;
  utmMedium: string | null;
  referrer: string | null;
  landingPath: string | null;
}
interface RawPurchase {
  id: string;
  userId: string;
  type: string;
  status: string;
  amountCents: number;
  createdAt: string;
  updatedAt: string;
}
interface RawScore {
  userId: string;
  createdAt: string;
}
interface RawReport {
  userId: string;
  type: string;
  status: string;
  updatedAt: string;
}
interface RawInvite {
  id: string;
  fromUserId: string;
  toUserId: string | null;
  status: string;
  createdAt: string;
  updatedAt: string;
}
interface RawSelection {
  selectedBy: string;
  confirmedBy: string | null;
  reportId: string | null;
  relationshipType: string;
  updatedAt: string;
}

export interface AdminRaw {
  users: RawUser[];
  profiles: RawProfile[];
  scores: RawScore[];
  /** One entry per user who answered the first quiz question. */
  quizStarts?: RawScore[];
  /** One entry per user who answered all the questions, paid or not. */
  quizFinishes?: RawScore[];
  purchases: RawPurchase[];
  reports: RawReport[];
  invites: RawInvite[];
  selections: RawSelection[];
  /** Whether profiles.is_internal exists (migration 020 applied). */
  hasInternalColumn: boolean;
  /** Whether the attribution columns exist (migration 021 applied). */
  hasAttributionColumns: boolean;
}

/** Email-based fallback used only before migration 020 adds is_internal. */
export function isInternalByHeuristic(email: string | null | undefined): boolean {
  if (!email) return false;
  const e = email.toLowerCase();
  return (
    e.endsWith("@neeleyworldwide.com") ||
    e.includes("+test") ||
    e.startsWith("odna.testflow") ||
    [
      "jpaulneeley@gmail.com",
      "tmunthe@gmail.com",
      "ewortham6@gmail.com",
      "alessandramillar@gmail.com",
    ].includes(e)
  );
}

const LAST_QUESTION_INDEX = 178;
const QUIZ_LENGTH = LAST_QUESTION_INDEX + 1;

/**
 * Quiz starts and finishes, read from the saved answers. The quiz is free, so
 * user_scores (written only once someone has paid) no longer tells us who
 * finished. Reading every answer row would be ~179 rows per user, so this
 * reads just the first-question rows (starts) and last-question rows
 * (candidates for "finished"), then confirms each unpaid candidate with a
 * count. Returns undefined fields on a query error so the funnel degrades to
 * the old behaviour instead of failing the dashboard.
 */
async function fetchQuizProgress(
  admin: SupabaseClient,
  scoredUserIds: Set<string>,
): Promise<{ quizStarts?: RawScore[]; quizFinishes?: RawScore[] }> {
  const PAGE = 1000;
  async function rowsFor(index: number, timeColumn: "created_at" | "updated_at") {
    const out: RawScore[] = [];
    for (let page = 0; page < 100; page++) {
      const { data, error } = await admin
        .from("quiz_responses")
        .select(`user_id, ${timeColumn}`)
        .eq("question_index", index)
        .order("id", { ascending: true })
        .range(page * PAGE, (page + 1) * PAGE - 1);
      if (error) return null;
      for (const row of (data ?? []) as unknown as Record<string, string>[]) {
        out.push({ userId: row.user_id, createdAt: row[timeColumn] });
      }
      if (!data || data.length < PAGE) break;
    }
    return out;
  }

  const [starts, lastAnswered] = await Promise.all([
    rowsFor(0, "created_at"),
    rowsFor(LAST_QUESTION_INDEX, "updated_at"),
  ]);
  if (!starts || !lastAnswered) return {};

  // Anyone with user_scores finished by definition. For the rest, answering
  // the last question isn't proof (questions can be skipped), so count.
  const quizFinishes: RawScore[] = [];
  const unconfirmed: RawScore[] = [];
  for (const row of lastAnswered) {
    (scoredUserIds.has(row.userId) ? quizFinishes : unconfirmed).push(row);
  }
  const CHUNK = 20;
  for (let i = 0; i < unconfirmed.length; i += CHUNK) {
    const chunk = unconfirmed.slice(i, i + CHUNK);
    const counts = await Promise.all(
      chunk.map((row) =>
        admin
          .from("quiz_responses")
          .select("id", { count: "exact", head: true })
          .eq("user_id", row.userId),
      ),
    );
    chunk.forEach((row, j) => {
      if ((counts[j].count ?? 0) >= QUIZ_LENGTH) quizFinishes.push(row);
    });
  }

  return { quizStarts: starts, quizFinishes };
}

export async function fetchAdminRaw(admin: SupabaseClient): Promise<AdminRaw> {
  // Read the richest set of profile columns available, degrading gracefully so
  // the dashboard never 500s before migrations 020 (is_internal) / 021
  // (attribution) are applied.
  type ProfileSelectRow = {
    id: string;
    full_name: string | null;
    is_internal?: boolean;
    utm_source?: string | null;
    utm_medium?: string | null;
    referrer?: string | null;
    landing_path?: string | null;
  };
  let profilesRows: ProfileSelectRow[] = [];
  let hasInternalColumn = true;
  let hasAttributionColumns = true;

  const full = await admin
    .from("profiles")
    .select("id, full_name, is_internal, utm_source, utm_medium, referrer, landing_path");
  if (full.error) {
    hasAttributionColumns = false;
    const withFlag = await admin.from("profiles").select("id, full_name, is_internal");
    if (withFlag.error) {
      hasInternalColumn = false;
      const noFlag = await admin.from("profiles").select("id, full_name");
      profilesRows = (noFlag.data ?? []) as ProfileSelectRow[];
    } else {
      profilesRows = (withFlag.data ?? []) as ProfileSelectRow[];
    }
  } else {
    profilesRows = (full.data ?? []) as ProfileSelectRow[];
  }

  const [usersResult, scoresResult, purchasesResult, reportsResult, invitesResult, selectionsResult] =
    await Promise.all([
      admin.auth.admin.listUsers({ perPage: 1000 }),
      admin.from("user_scores").select("user_id, created_at"),
      admin
        .from("purchases")
        .select("id, user_id, type, status, amount_cents, created_at, updated_at")
        .order("created_at", { ascending: false }),
      admin.from("reports").select("user_id, type, status, updated_at"),
      admin.from("invites").select("id, from_user_id, to_user_id, status, created_at, updated_at"),
      admin
        .from("comparison_selections")
        .select("selected_by, confirmed_by, report_id, relationship_type, updated_at"),
    ]);

  const users: RawUser[] = (usersResult.data?.users ?? []).map((u) => ({
    id: u.id,
    email: u.email ?? "(no email)",
    createdAt: u.created_at,
    heardFrom: readHeardFrom(u.app_metadata),
  }));

  const emailById = new Map(users.map((u) => [u.id, u.email]));

  const profiles: RawProfile[] = profilesRows.map((p) => ({
    id: p.id,
    fullName: p.full_name,
    isInternal: hasInternalColumn
      ? !!p.is_internal
      : isInternalByHeuristic(emailById.get(p.id)),
    utmSource: p.utm_source ?? null,
    utmMedium: p.utm_medium ?? null,
    referrer: p.referrer ?? null,
    landingPath: p.landing_path ?? null,
  }));

  const scores = (scoresResult.data ?? []).map((s) => {
    const r = s as { user_id: string; created_at: string };
    return { userId: r.user_id, createdAt: r.created_at };
  });
  const { quizStarts, quizFinishes } = await fetchQuizProgress(
    admin,
    new Set(scores.map((s) => s.userId)),
  );

  return {
    users,
    profiles,
    hasInternalColumn,
    hasAttributionColumns,
    scores,
    quizStarts,
    quizFinishes,
    purchases: (purchasesResult.data ?? []).map((p) => {
      const r = p as {
        id: string;
        user_id: string;
        type: string;
        status: string;
        amount_cents: number;
        created_at: string;
        updated_at: string;
      };
      return {
        id: r.id,
        userId: r.user_id,
        type: r.type,
        status: r.status,
        amountCents: r.amount_cents,
        createdAt: r.created_at,
        updatedAt: r.updated_at,
      };
    }),
    reports: (reportsResult.data ?? []).map((r) => {
      const x = r as { user_id: string; type: string; status: string; updated_at: string };
      return { userId: x.user_id, type: x.type, status: x.status, updatedAt: x.updated_at };
    }),
    invites: (invitesResult.data ?? []).map((i) => {
      const x = i as {
        id: string;
        from_user_id: string;
        to_user_id: string | null;
        status: string;
        created_at: string;
        updated_at: string;
      };
      return {
        id: x.id,
        fromUserId: x.from_user_id,
        toUserId: x.to_user_id,
        status: x.status,
        createdAt: x.created_at,
        updatedAt: x.updated_at,
      };
    }),
    selections: (selectionsResult.data ?? []).map((s) => {
      const x = s as {
        selected_by: string;
        confirmed_by: string | null;
        report_id: string | null;
        relationship_type: string;
        updated_at: string;
      };
      return {
        selectedBy: x.selected_by,
        confirmedBy: x.confirmed_by,
        reportId: x.report_id,
        relationshipType: x.relationship_type,
        updatedAt: x.updated_at,
      };
    }),
  };
}

// ---------------------------------------------------------------------------
// Metric computation
// ---------------------------------------------------------------------------
const usd = (cents: number) => Math.round(cents) / 100;
const rate = (num: number, denom: number): number | null =>
  denom > 0 ? Math.round((num / denom) * 1000) / 1000 : null;

export function buildMetrics(raw: AdminRaw, now: Date): AdminMetrics {
  const internalIds = new Set(raw.profiles.filter((p) => p.isInternal).map((p) => p.id));
  const isInternal = (userId: string) => internalIds.has(userId);

  // UTC window boundaries (as_of is UTC; run-rate just needs consistent bounds).
  const monthStart = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1);
  const todayStart = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const nowMs = now.getTime();
  const sevenMs = nowMs - 7 * DAY_MS;
  const thirtyMs = nowMs - 30 * DAY_MS;
  const daysInMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0)).getUTCDate();
  const daysElapsed = now.getUTCDate(); // 1..daysInMonth, counts today as a (partial) day
  const ms = (iso: string) => new Date(iso).getTime();

  // Real sale = completed, amount > 0, non-internal user.
  const realSales = raw.purchases.filter(
    (p) => p.status === "completed" && p.amountCents > 0 && !isInternal(p.userId)
  );
  const sumUsd = (rows: RawPurchase[]) => usd(rows.reduce((s, p) => s + p.amountCents, 0));
  const inWin = (rows: RawPurchase[], startMs: number) => rows.filter((p) => ms(p.createdAt) >= startMs);

  const mtdSales = inWin(realSales, monthStart);
  const todaySales = inWin(realSales, todayStart);
  const last7Sales = inWin(realSales, sevenMs);
  const last30Sales = inWin(realSales, thirtyMs);

  // Refunds: refunded rows whose refund (updated_at) lands this month.
  const refundsMtd = raw.purchases.filter(
    (p) => p.status === "refunded" && !isInternal(p.userId) && ms(p.updatedAt) >= monthStart
  );

  const mtdRevenue = sumUsd(mtdSales);
  const refundsMtdUsd = sumUsd(refundsMtd);
  const mtdNet = mtdRevenue - refundsMtdUsd;

  const sortedRealByDate = [...realSales].sort((a, b) => ms(b.createdAt) - ms(a.createdAt));
  const lastSale = sortedRealByDate[0];
  const daysSinceLastSale = lastSale
    ? Math.floor((nowMs - ms(lastSale.createdAt)) / DAY_MS)
    : null;

  const sales: AdminMetrics["sales"] = {
    today_count: todaySales.length,
    today_revenue_usd: sumUsd(todaySales),
    mtd_count: mtdSales.length,
    mtd_revenue_usd: mtdRevenue,
    mtd_net_revenue_usd: mtdNet,
    mtd_progress_pct: Math.round((mtdNet / TARGET_USD) * 1000) / 10,
    mtd_run_rate_per_day: daysElapsed > 0 ? Math.round((mtdSales.length / daysElapsed) * 100) / 100 : 0,
    projected_month_end_usd:
      daysElapsed > 0 ? Math.round((mtdRevenue / daysElapsed) * daysInMonth) : 0,
    last_7d_count: last7Sales.length,
    last_7d_revenue_usd: sumUsd(last7Sales),
    last_30d_count: last30Sales.length,
    last_30d_revenue_usd: sumUsd(last30Sales),
    all_time_count: realSales.length,
    all_time_revenue_usd: sumUsd(realSales),
    refunds_mtd_count: refundsMtd.length,
    refunds_mtd_usd: refundsMtdUsd,
    days_since_last_real_sale: daysSinceLastSale,
  };

  // Per-product (real paid only).
  const productStat = (type: string, priceUsd: number): ProductStat => {
    const all = realSales.filter((p) => p.type === type);
    const mtd = inWin(all, monthStart);
    return {
      price_usd: priceUsd,
      sales_mtd: mtd.length,
      revenue_mtd_usd: sumUsd(mtd),
      sales_all_time: all.length,
      revenue_all_time_usd: sumUsd(all),
    };
  };
  const products = {
    personal: productStat("personal", PRICE_PERSONAL_USD),
    couples: productStat("couples_comparison", PRICE_COUPLES_USD),
    cofounders: productStat("cofounders_comparison", PRICE_COFOUNDERS_USD),
  };

  // Comparisons by type (completed selections = has a report). Not revenue —
  // friends are free — so this is a volume read, kept windowed.
  const completedSelections = raw.selections.filter((s) => !!s.reportId);
  const compCount = (type: string, startMs?: number) =>
    completedSelections.filter(
      (s) => s.relationshipType === type && (startMs === undefined || ms(s.updatedAt) >= startMs)
    ).length;
  const comparisons = {
    friends_mtd: compCount("friends", monthStart),
    couples_mtd: compCount("couples", monthStart),
    cofounders_mtd: compCount("cofounders", monthStart),
    total_mtd: completedSelections.filter((s) => ms(s.updatedAt) >= monthStart).length,
    friends_all_time: compCount("friends"),
    couples_all_time: compCount("couples"),
    cofounders_all_time: compCount("cofounders"),
    total_all_time: completedSelections.length,
  };

  // Attach rate: of distinct real personal buyers this month, how many also have
  // any real paid comparison purchase (couples/cofounders, ever).
  const personalBuyersMtd = new Set(
    mtdSales.filter((p) => p.type === "personal").map((p) => p.userId)
  );
  const paidComparisonBuyers = new Set(
    realSales
      .filter((p) => p.type === "couples_comparison" || p.type === "cofounders_comparison")
      .map((p) => p.userId)
  );
  let buyersWithComparison = 0;
  personalBuyersMtd.forEach((uid) => {
    if (paidComparisonBuyers.has(uid)) buyersWithComparison += 1;
  });
  const attach = {
    personal_buyers_mtd: personalBuyersMtd.size,
    buyers_with_paid_comparison: buyersWithComparison,
    attach_rate: rate(buyersWithComparison, personalBuyersMtd.size),
  };

  // Funnel — flow within a window, real signals only. The quiz is free, so
  // the order is signup -> quiz start -> quiz done -> paid -> report.
  const realUsers = raw.users.filter((u) => !isInternal(u.id));
  const realStarts = raw.quizStarts
    ? raw.quizStarts.filter((s) => !isInternal(s.userId))
    : null;
  // "Quiz done" = answered everything, paid or not. Prefer the time they
  // actually finished; fall back to when scores were written for anyone the
  // answer data doesn't cover (and for everything, if it wasn't loaded).
  const finishedAt = new Map<string, string>();
  for (const f of raw.quizFinishes ?? []) finishedAt.set(f.userId, f.createdAt);
  for (const s of raw.scores) {
    if (!finishedAt.has(s.userId)) finishedAt.set(s.userId, s.createdAt);
  }
  const realScores = [...finishedAt]
    .filter(([userId]) => !isInternal(userId))
    .map(([userId, createdAt]) => ({ userId, createdAt }));
  const realPersonalSales = realSales.filter((p) => p.type === "personal");
  const reportReady = raw.reports.filter(
    (r) => r.type === "personal" && r.status === "completed" && !isInternal(r.userId)
  );
  const funnelWindow = (startMs: number | null): FunnelWindow => {
    const inW = (iso: string) => startMs === null || ms(iso) >= startMs;
    const signups = realUsers.filter((u) => inW(u.createdAt)).length;
    const quizCompleted = realScores.filter((s) => inW(s.createdAt)).length;
    const paid = realPersonalSales.filter((p) => inW(p.createdAt)).length;
    const reportReadyCount = reportReady.filter((r) => inW(r.updatedAt)).length;
    const quizStarts = realStarts ? realStarts.filter((s) => inW(s.createdAt)).length : null;
    return {
      signups,
      quiz_starts: quizStarts,
      quiz_completed: quizCompleted,
      paid_personal: paid,
      report_ready: reportReadyCount,
      signup_to_paid_rate: rate(paid, signups),
      quiz_start_rate: quizStarts === null ? null : rate(quizStarts, signups),
      quiz_complete_rate: rate(quizCompleted, quizStarts ?? signups),
      quiz_to_paid_rate: rate(paid, quizCompleted),
      paid_to_report_rate: rate(reportReadyCount, paid),
    };
  };
  const funnel = {
    mtd: funnelWindow(monthStart),
    last_7d: funnelWindow(sevenMs),
    last_30d: funnelWindow(thirtyMs),
    all_time: funnelWindow(null),
  };

  // Channels — group real users + real MTD sales by first-touch channel
  // (derived from each user's stored attribution). Legacy users with no capture
  // fall into "unknown". signup→paid is approximated within the MTD window.
  const profileById = new Map(raw.profiles.map((p) => [p.id, p]));
  const channelOf = (userId: string) => deriveChannel(profileById.get(userId));
  interface ChannelAgg {
    signups: number;
    sales: number;
    revenueCents: number;
    paidPersonal: number;
  }
  const bySource = new Map<string, ChannelAgg>();
  const agg = (src: string): ChannelAgg => {
    let e = bySource.get(src);
    if (!e) {
      e = { signups: 0, sales: 0, revenueCents: 0, paidPersonal: 0 };
      bySource.set(src, e);
    }
    return e;
  };
  for (const u of realUsers) {
    if (ms(u.createdAt) >= monthStart) agg(channelOf(u.id)).signups += 1;
  }
  for (const p of mtdSales) {
    const e = agg(channelOf(p.userId));
    e.sales += 1;
    e.revenueCents += p.amountCents;
    if (p.type === "personal") e.paidPersonal += 1;
  }
  const channelRows = [...bySource.entries()]
    .map(([source, e]) => ({
      source,
      signups: e.signups,
      sales: e.sales,
      revenue_usd: usd(e.revenueCents),
      signup_to_paid_rate: rate(e.paidPersonal, e.signups),
    }))
    .sort(
      (a, b) =>
        b.revenue_usd - a.revenue_usd ||
        b.signups - a.signups ||
        a.source.localeCompare(b.source)
    );
  const channels = {
    tracked: raw.hasAttributionColumns,
    note: raw.hasAttributionColumns
      ? "First-touch attribution (utm_* + external referrer captured at signup). Google is split by referrer: google-search (www.google.*), gmail, google-oauth (sign-in round trip, legacy rows only), google-other (e.g. the Google Android app). 'unknown' = signed up before capture was wired."
      : "Attribution columns not present — apply migration 021_profile_attribution.sql. All signups shown as unknown until then.",
    rows: channelRows,
  };

  // Landing pages — real users grouped by stored first landing path.
  const salesByUser = new Map<string, RawPurchase[]>();
  for (const p of realSales) {
    const list = salesByUser.get(p.userId) ?? [];
    list.push(p);
    salesByUser.set(p.userId, list);
  }
  const byPath = new Map<
    string,
    { signupsMtd: number; signups: number; sales: number; revenueCents: number; channels: Record<string, number> }
  >();
  let notCaptured = 0;
  for (const u of realUsers) {
    const path = profileById.get(u.id)?.landingPath;
    if (!path) {
      notCaptured += 1;
      continue;
    }
    let e = byPath.get(path);
    if (!e) {
      e = { signupsMtd: 0, signups: 0, sales: 0, revenueCents: 0, channels: {} };
      byPath.set(path, e);
    }
    e.signups += 1;
    if (ms(u.createdAt) >= monthStart) e.signupsMtd += 1;
    const ch = channelOf(u.id);
    e.channels[ch] = (e.channels[ch] ?? 0) + 1;
    for (const p of salesByUser.get(u.id) ?? []) {
      e.sales += 1;
      e.revenueCents += p.amountCents;
    }
  }
  const landing_pages = {
    tracked: raw.hasAttributionColumns,
    not_captured_users: notCaptured,
    rows: [...byPath.entries()]
      .map(([path, e]) => ({
        path,
        signups_mtd: e.signupsMtd,
        signups_all_time: e.signups,
        sales_all_time: e.sales,
        revenue_usd_all_time: usd(e.revenueCents),
        channels: e.channels,
      }))
      .sort(
        (a, b) =>
          b.revenue_usd_all_time - a.revenue_usd_all_time ||
          b.signups_all_time - a.signups_all_time ||
          a.path.localeCompare(b.path)
      ),
  };

  // Self-reported source, one row per answer.
  const answers = new Map<string, AdminMetrics["self_reported"]["rows"][number]>();
  let skippedMtd = 0;
  let skippedAll = 0;
  let notAsked = 0;
  for (const u of realUsers) {
    const isMtd = ms(u.createdAt) >= monthStart;
    if (!u.heardFrom) {
      notAsked += 1;
      continue;
    }
    if (u.heardFrom === HEARD_FROM_SKIPPED) {
      skippedAll += 1;
      if (isMtd) skippedMtd += 1;
      continue;
    }
    let row = answers.get(u.heardFrom);
    if (!row) {
      row = {
        answer: u.heardFrom,
        signups_mtd: 0,
        sales_mtd: 0,
        revenue_mtd_usd: 0,
        signups_all_time: 0,
        sales_all_time: 0,
        revenue_all_time_usd: 0,
      };
      answers.set(u.heardFrom, row);
    }
    const bought = salesByUser.get(u.id) ?? [];
    const boughtMtd = inWin(bought, monthStart);
    row.signups_all_time += 1;
    if (isMtd) row.signups_mtd += 1;
    row.sales_all_time += bought.length;
    row.sales_mtd += boughtMtd.length;
    row.revenue_all_time_usd += sumUsd(bought);
    row.revenue_mtd_usd += sumUsd(boughtMtd);
  }
  const self_reported = {
    rows: [...answers.values()].sort(
      (a, b) =>
        b.revenue_all_time_usd - a.revenue_all_time_usd ||
        b.signups_all_time - a.signups_all_time ||
        a.answer.localeCompare(b.answer)
    ),
    skipped_mtd: skippedMtd,
    skipped_all_time: skippedAll,
    not_asked_all_time: notAsked,
  };

  const recent_sales = [...realSales]
    .sort((a, b) => ms(b.createdAt) - ms(a.createdAt))
    .slice(0, 12)
    .map((p) => ({
      created_at: p.createdAt,
      product: p.type,
      amount_usd: usd(p.amountCents),
      channel: channelOf(p.userId),
      landing_path: profileById.get(p.userId)?.landingPath ?? null,
    }));

  // Referral / invite loop. Exclude internal senders (founder test invites).
  const realInvites = raw.invites.filter((i) => !isInternal(i.fromUserId));
  const acceptedInvites = realInvites.filter((i) => i.status === "accepted");
  const invitedUserIds = new Set(
    acceptedInvites.map((i) => i.toUserId).filter((id): id is string => !!id)
  );
  let invitedPaid = 0;
  invitedUserIds.forEach((uid) => {
    if (realPersonalSales.some((p) => p.userId === uid)) invitedPaid += 1;
  });
  const referral_loop = {
    invites_sent_mtd: realInvites.filter((i) => ms(i.createdAt) >= monthStart).length,
    invites_accepted_mtd: acceptedInvites.filter((i) => ms(i.updatedAt) >= monthStart).length,
    invites_sent_all_time: realInvites.length,
    invites_accepted_all_time: acceptedInvites.length,
    invite_accept_rate: rate(acceptedInvites.length, realInvites.length),
    invited_signups: invitedUserIds.size,
    invited_paid: invitedPaid,
  };

  // Data quality.
  const compedExcludedMtd = raw.purchases.filter(
    (p) =>
      p.status === "completed" &&
      ms(p.createdAt) >= monthStart &&
      (p.amountCents === 0 || isInternal(p.userId))
  ).length;
  const data_quality = {
    real_users: realUsers.length,
    internal_or_test_users: raw.users.length - realUsers.length,
    comped_purchases_excluded_mtd: compedExcludedMtd,
    internal_flag_source: raw.hasInternalColumn ? ("db" as const) : ("heuristic" as const),
  };

  // History — derived from real-sale + signup timestamps over the last 30 UTC
  // days (zero-filled). Real, retroactive, no snapshot table needed.
  const history: AdminMetrics["history"] = [];
  for (let i = 29; i >= 0; i--) {
    const dayStart = todayStart - i * DAY_MS;
    const dayEnd = dayStart + DAY_MS;
    const dayName = new Date(dayStart).toISOString().slice(0, 10);
    const daySales = realSales.filter((p) => ms(p.createdAt) >= dayStart && ms(p.createdAt) < dayEnd);
    history.push({
      date: dayName,
      sales: daySales.length,
      revenue_usd: sumUsd(daySales),
      signups: realUsers.filter((u) => ms(u.createdAt) >= dayStart && ms(u.createdAt) < dayEnd).length,
    });
  }

  return {
    as_of: now.toISOString(),
    timezone: "UTC",
    goal: {
      monthly_revenue_target_gbp: TARGET_GBP,
      monthly_revenue_target_usd: TARGET_USD,
      monthly_sales_target: MONTHLY_SALES_TARGET,
      daily_sales_target: DAILY_SALES_TARGET,
    },
    sales,
    products,
    comparisons,
    attach,
    funnel_mtd: funnel.mtd,
    funnel,
    channels,
    self_reported,
    landing_pages,
    recent_sales,
    referral_loop,
    data_quality,
    history,
  };
}

export interface RecentSale {
  createdAt: string;
  email: string;
  type: string;
  amountCents: number;
  channel: string;
  landingPath: string | null;
}

/** Recent REAL sales (completed, amount > 0, non-internal), newest first. */
export function buildRecentRealSales(raw: AdminRaw, limit = 12): RecentSale[] {
  const internalIds = new Set(raw.profiles.filter((p) => p.isInternal).map((p) => p.id));
  const emailById = new Map(raw.users.map((u) => [u.id, u.email]));
  const profileById = new Map(raw.profiles.map((p) => [p.id, p]));
  return raw.purchases
    .filter((p) => p.status === "completed" && p.amountCents > 0 && !internalIds.has(p.userId))
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, limit)
    .map((p) => ({
      createdAt: p.createdAt,
      email: emailById.get(p.userId) ?? "(unknown)",
      type: p.type,
      amountCents: p.amountCents,
      channel: deriveChannel(profileById.get(p.userId)),
      landingPath: profileById.get(p.userId)?.landingPath ?? null,
    }));
}

export function buildUserRows(raw: AdminRaw): AdminUserRow[] {
  const internalIds = new Set(raw.profiles.filter((p) => p.isInternal).map((p) => p.id));
  const profileById = new Map(raw.profiles.map((p) => [p.id, p]));
  const scoreByUser = new Set(raw.scores.map((s) => s.userId));
  const ms = (iso: string) => new Date(iso).getTime();

  const rows = raw.users.map((u): AdminUserRow => {
    const myPurchases = raw.purchases.filter((p) => p.userId === u.id);
    const personalCompleted = myPurchases.find(
      (p) => p.type === "personal" && p.status === "completed"
    );
    const myReports = raw.reports.filter((r) => r.userId === u.id);
    const personalReport = myReports.find((r) => r.type === "personal");
    const myInvites = raw.invites.filter((i) => i.fromUserId === u.id);
    const mySelections = raw.selections.filter(
      (s) => s.selectedBy === u.id || s.confirmedBy === u.id
    );

    const activity = [
      u.createdAt,
      ...myPurchases.map((p) => p.createdAt),
      ...myReports.map((r) => r.updatedAt),
      ...myInvites.map((i) => i.updatedAt),
      ...mySelections.map((s) => s.updatedAt),
    ].filter(Boolean);
    const lastActivityAt = activity.sort((a, b) => ms(b) - ms(a))[0] ?? u.createdAt;

    return {
      userId: u.id,
      email: u.email,
      fullName: profileById.get(u.id)?.fullName ?? null,
      isInternal: internalIds.has(u.id),
      channel: deriveChannel(profileById.get(u.id)),
      landingPath: profileById.get(u.id)?.landingPath ?? null,
      createdAt: u.createdAt,
      quizCompleted: scoreByUser.has(u.id),
      personalPaid: !!personalCompleted,
      personalPaidAmountCents: personalCompleted?.amountCents ?? 0,
      personalReportStatus: (personalReport?.status ?? "none") as AdminUserRow["personalReportStatus"],
      invitesSent: myInvites.length,
      invitesAccepted: myInvites.filter((i) => i.status === "accepted").length,
      comparisonsCompleted: mySelections.filter((s) => !!s.reportId).length,
      lastActivityAt,
    };
  });

  rows.sort((a, b) => ms(b.lastActivityAt) - ms(a.lastActivityAt));
  return rows;
}
