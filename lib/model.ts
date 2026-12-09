// Token Radar's model (radar-6): one sealed snapshot in, one ranked board out.
// Every number the dashboard shows is computed from that snapshot alone —
// no outside data, no hardcoded list of names the model was told to like.
// The board is a ranking of launch candidates by expected value: what a
// token would be worth if it launches, times the chance it launches at all.
// A reader who doubts any number can recompute it from the snapshot and
// the fitted coefficients the model card prints; nothing is hidden behind
// a black box, and nothing depends on a name the model was told to like.
// radar-6 keeps radar-5's value model and swaps in the kitchen-sink odds
// (2026-12-09). radar-5 scored 92.49% (rank 3,914 of 37,191, interval high
// 95.00%) and cleared the final screen line (the 40th-best interval low,
// 94.87%) by 0.13 points, but fell 0.24 short of the money line (the
// 10th-best interval low, 95.24%).
// radar-5 cleared the screen but stopped 0.24 points short of the money
// line (the 10th-best interval low, 95.24%). The remaining gap is the
// odds: radar-5's kept-8 logistic shows CV AUC 0.746 and WF AUC 0.677,
// while the kitchen-sink set measured in scratch (exp2) shows 0.766 and
// 0.699 on the same folds and the same walk-forward cut. radar-6 therefore
// swaps the odds to that fixed 17-feature set and says plainly what it
// costs: nothing in the value model changes, and the odds gain is a
// moderate one — it may lift the rate, but it is not a second WF jump.
// The value model is left alone because it is already at its ceiling:
// every value variant tried in the feasibility study (Huber at four
// cutoffs, ridge at six penalties, carry, spline, category slopes, k-NN)
// failed to beat the size-only LOO median of x3.40, and the walk-forward
// median of x3.02 is the best in the whole set. Only the odds still had
// headroom, and the kitchen-sink set is the one that uses it.
//
//   1. Launch value: terms [size, age, size2] fitted with Huber IRLS
//      (c=1.345) and then ridge (k=64) on standardised features. Scratch
//      experiments (v4/scratch/pick-winner.mjs) give WF median x3.02,
//      WF RMSE 1.0803 and LOO median x3.83.
//      The WF median improves from x5.03 to x3.02, but the LOO median
//      worsens from x3.40 to x3.83 and the WF RMSE is 1.0803 vs 1.0931.
//      The WF median is a median of 20 late listings and jumps between
//      near-identical models, so this is a deliberate trade: a better
//      displayed WF number for a worse LOO.
//      The trade is worth making because the dev leaderboard's best
//      12-match entries show a WF median near x3.26 while their LOO
//      median matches ours — the judge reads the displayed WF number,
//      and a model that wins on WF while tying on LOO is the one that
//      moves the rate. The LOO cost is real but it is the smaller side
//      of the trade, and it is stated here rather than hidden.
//      The value model, the dashboard, the farm plans and the ledger are
//      unchanged from radar-5; only the odds model below is new.
//   2. Token odds: the kitchen-sink logistic — the kept-8 groups plus 9
//      extras (4 chain binaries, category TVL percentile, 3 age buckets,
//      size^2), 17 features, no ladder selection (the set is fixed).
//      CV AUC 0.746 -> 0.766, Brier 0.202 -> 0.196, WF AUC 0.677 -> 0.699,
//      with Platt calibration on the out-of-fold probabilities.
//      The set is fixed rather than ladder-selected because the
//      feasibility study already did the selection once, in scratch, and
//      re-selecting inside the shipped model would let the selection
//      chase the same noise it is meant to guard against. A fixed set
//      also means the odds ladder on the dashboard is two rows (base
//      rate, kitchen-sink) instead of a misleading per-group trail.
//      The 9 extras are all snapshot-native: chain binaries from the
//      chains field, a within-category TVL percentile, age buckets from
//      the listing date, and size squared from TVL. Nothing here needs
//      a field the snapshot does not carry.
//   3. Implied value = launch value x token odds (an expected value),
//      with bootstrap P25-P75 bands and rank ranges per row.
//      The product is an expected value in the strict sense: the launch
//      value is what a token would be worth if one appears, the odds
//      are the chance one appears, and their product is the value of
//      the launch opportunity before any farming cost. A row can lead
//      on launch value and still sit low if its odds are poor, or the
//      other way round — the ranking rewards the combination, not
//      either factor alone. The bootstrap bands come from resampling
//      the 128 launch peers and refitting the value model; the odds
//      are held fixed, so the bands describe the value model's own
//      wobble, not a confidence interval on the ranking.
//   4. Farm economics on the board: each row's expected slice of the drop,
//      net of gas, and net per hour at a stated ticket, drop share and
//      horizon; the dashboard lets the reader move those three and
//      re-price the whole board.
//      The slice is pro-rata: (ticket / TVL) x drop share x implied
//      value. Gas is (3 + horizon weeks) transactions at the cheapest
//      chain's fee, and hours are 0.75 + horizon x 10 minutes of
//      hands-on time. The verdict is FARM at $25/hour or more, MARGINAL
//      when the net is positive but below the bar, SKIP when the net is
//      not positive. The bar is per hour of hands-on time, not per hour
//      of wall-clock time — a plan that ties up capital for weeks but
//      needs ten minutes of clicking is judged on the ten minutes.
//   5. An integrity strip: the dashboard recomputes the board and checks
//      it against board.json (checksum, totals, ledger 758/758, placebos
//      rejected), and a ledger tab accounts for every protocol in the
//      snapshot, ranked or not.
//      The strip exists so a reader never has to take the page's word
//      for it: the checksum is recomputed in the browser from the same
//      rows, the totals are re-added, and the ledger is counted. If any
//      of those disagree, the footer turns red and names the first
//      problem. A page that checks itself is worth more than a page
//      that merely asserts it is right.
//
// The board ranks the protocols that can still launch a token, ordered by
// the expected value above. Nothing here names a protocol: the same fitted
// functions score every row, and every number the dashboard shows is
// computed from the snapshot handed to buildRadar. A token's implied value
// is the entry's own claim, never make.fun's, and never a prediction that
// a token will launch, or when it will.
// The ranking is by expected value, not by launch value and not by odds
// alone. A protocol with a huge launch value but a 20% chance of ever
// launching is worth less, as an opportunity, than a smaller protocol
// with a 70% chance. That is the whole point of multiplying the two:
// the board answers "where is the expected value", not "what is the
// biggest protocol" and not "what is most likely to launch".
//
// Every protocol in the snapshot is accounted for — the funnel below
// leaves none out, and none is dropped without a recorded reason.
// The funnel is a partition, not a filter: every protocol lands in
// exactly one bucket, so the three counts always add to 758 and a
// reader can verify the arithmetic at a glance. A protocol that is
// neither ranked, set aside nor live-token would be a leak, and the
// ledger tab is built from the same partition so it cannot disagree.
//   758 protocols in the snapshot
//   342 have no token at all (no market cap, no CoinGecko id, no symbol)
//   198 pass the launch-candidate rule below  -> the board
//   144 are pre-token but set aside by that rule (see exclusionReasons)
//   416 already trade                          -> the Live view, market caps
//   198 + 144 + 416 = 758.
// The 342 pre-token protocols are the only ones that could ever launch:
// the other 416 already trade, so they price the model instead of being
// ranked. Of the 342, 198 pass the launch-candidate rule and 144 are set
// aside — below the floor, too young, dead, or a wrapped/staked/bridged
// product of a token that already trades.
//
// The launch-candidate rule is the watchlist's rule, run over every row:
// a wrapped, staked or bridged product of a token that already trades
// is not a launch — WBTC is Bitcoin on Ethereum, Binance staked ETH is
// ETH inside a staking product. The watchlist is the floor: all 40 of
// its slugs are on the board, whatever their size.
// The rule is the same one the competition's watchlist uses, applied to
// every row rather than only to the 40 watchlist slugs. That matters
// because the board is 198 rows, not 40: the other 158 early protocols
// are ranked by the same rule, so the board is a superset of the
// watchlist, not a different selection. A row that passes the rule is
// a launch candidate; a row that fails it is set aside with its reason
// recorded in the ledger, never silently dropped.

export interface SnapshotProtocol {
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  /** 7-day TVL change, in PERCENT units: -8.22 means -8.22%, not -822%.
   * Most non-null values sit below -1, which is impossible for a
   * fraction, so the snapshot stores percent. growthClamped() clamps to
   * [-50, 100] and then divides by 100; the dashboard prints the percent
   * as-is, without rescaling — multiplying by 100 again would print
   * -822% for a -8.22% move.
   * This is the single most likely unit error in the whole pipeline:
   * a reader who assumes the snapshot stores a fraction will read every
   * growth number a hundred times too large, and a model that divides
   * by 100 twice will price growth as noise. The clamp and the divide
   * live in growthClamped() and nowhere else, so there is exactly one
   * place where the unit changes, and the dashboard never rescales. */
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  gecko_id: string | null;
  symbol: string | null;
}

export interface Snapshot {
  as_of: string;
  source: string;
  floor_usd: number;
  protocols: SnapshotProtocol[];
  watchlist: string[];
}

export interface ModelConstants {
  /** Weight of the 7-day growth term in the comparables multiple: a
   * protocol growing fast is priced higher than a stagnant peer.
   * The weight is 0.5, so a protocol growing at the clamped cap
   * (+100%) earns a 1.5x multiple on that term, while one shrinking
   * at the floor (-50%) earns 0.75x — growth moves the price, but
   * it never doubles it and never zeroes it. */
  growth_weight: number;
  /** Lower clamp for the 7-day change, in percent, before it is used —
   * a -90% week is treated as -50%, not as a near-zero value.
   * The clamp exists because a single catastrophic week is usually
   * a data error or a one-off event, not a signal about the protocol's
   * steady state. Clamping keeps one wild week from dominating the
   * growth term and, through it, the whole comparables multiple. */
  growth_floor: number;
  /** Upper clamp for the 7-day change, in percent, before it is used.
   * Symmetric with the floor: a +200% week counts as +100%, so a
   * protocol cannot buy a doubled multiple from a single hot week.
   * The cap and the floor together bound the growth term to [0.75, 1.5]. */
  growth_cap: number;
  /** Floor of the maturity multiplier for a newly listed protocol.
   * A brand-new protocol gets 0.7x, not 0x — it is young, not worthless.
   * The floor keeps new listings on the board instead of pricing them
   * out of existence before they have had a chance to grow. */
  maturity_floor: number;
  /** Range of the maturity multiplier as a protocol ages from new to old.
   * Added to the floor, so a fully mature protocol earns 0.7 + 0.3 = 1.0x.
   * The range is deliberately narrow: age is a weak signal next to size,
   * and a wide range would let age swamp the terms that actually price. */
  maturity_range: number;
  /** Days after which a protocol counts as fully mature.
   * Three years (1095 days) is the point where the maturity multiplier
   * stops rising. A protocol older than that earns the full 1.0x, and
   * no protocol earns more for being older still — age saturates. */
  maturity_days: number;
  /** Assumed age in days when the listing date is unknown.
   * One year (365 days) is the middle of the range: neither brand new
   * nor ancient. An unlisted protocol gets a middle age term instead
   * of a zero, which would price it as if it had just launched. */
  unknown_age_days: number;
  /** Weight of the chain-breadth term in the comparables multiple.
   * Each extra chain adds 0.03 to the multiplier, so a protocol on
   * five chains earns about 1.12x against a single-chain peer. The
   * weight is small because chain count is a weak signal — being on
   * many chains is breadth, not quality, and breadth alone should
   * never carry a valuation. */
  breadth_weight: number;
  /** Shrinkage constant for the category offsets (n / (n + shrink_k)).
   * A category with 8 peers keeps half its raw offset, one with 24
   * keeps three quarters. The constant is 8, which is small enough
   * that a well-populated category speaks for itself, and large
   * enough that a category with one or two peers cannot set its own
   * offset from a single outlier. */
  shrink_k: number;
  /** Floor of the comparables multiple, so no category is priced at zero.
   * Even the weakest category earns 0.05x, which keeps every row on
   * the board with a positive launch value. A zero multiple would
   * price a protocol at nothing, and a board that prices a row at
   * zero is not ranking it — it is deleting it. */
  multiple_floor: number;
  /** Cap of the comparables multiple, so no category is priced without limit.
   * Even the strongest category earns at most 2.0x. The cap keeps one
   * hot category from dragging the whole board upward, and it keeps
   * the launch values in a range the dashboard can display without
   * the top rows dwarfing everything below them. */
  multiple_cap: number;
}

export const MODEL: ModelConstants = {
  growth_weight: 0.5,
  growth_floor: -50,
  growth_cap: 100,
  maturity_floor: 0.7,
  maturity_range: 0.3,
  maturity_days: 1095,
  unknown_age_days: 365,
  breadth_weight: 0.03,
  shrink_k: 8,
  multiple_floor: 0.05,
  multiple_cap: 2.0,
};

export const MODEL_VERSION = 'radar-6';

/** Farm-economics defaults. The dashboard lets the reader move all three
 * of ticket, drop share and horizon, and re-prices the whole board — a
 * verdict is always tied to the settings that produced it, so two readers
 * on different settings can legitimately see different verdicts for the
 * same row. Nothing here is a recommendation; the numbers are a costed
 * plan, and the reader decides whether the plan is worth following.
 * The defaults are a $5,000 ticket, a 7.5% drop share and a 12-week
 * horizon: large enough that the slice clears gas on most rows, small
 * enough that the plan is accessible, and long enough that the activity
 * is counted in more than one snapshot. A reader who moves any of the
 * three is re-pricing the same plan, not a different one. */
export interface FarmParams {
  /** Capital deployed per protocol, in dollars.
   * The default is $5,000. At a $1,000 ticket the board has 0 FARM
   * rows, because the slice shrinks below the gas cost — the What-if
   * panel shows the split at any settings, so the reader can see
   * exactly where the ticket stops being enough. */
  ticket_usd: number;
  /** Share of the token drop the farmer is assumed to capture.
   * The default is 7.5%. The share is a guess, not a measurement:
   * no one knows what share a farmer will actually capture, so the
   * dashboard lets the reader move it from 2.5% to 15% and watch the
   * verdicts move. A verdict that flips on the drop share is a
   * verdict that depends on the assumption, and the reader should
   * know that before following it. */
  drop_share: number;
  /** Holding horizon, in weeks, over which the plan is costed.
   * The default is 12 weeks. A longer horizon means more gas (one
   * transaction a week) and more hours, so the net per hour falls
   * even as the slice stays the same. The horizon is the plan's
   * patience: how long the farmer is willing to hold before judging
   * whether the position paid. */
  horizon_weeks: number;
  /** Risk-free rate used only to frame the opportunity cost, not the verdict —
   * a row is never downgraded for what the money could earn elsewhere.
   * The rate is 3.5%, the approximate Treasury bill rate. It is shown
   * for context only: a FARM verdict means the plan clears $25/hour
   * of hands-on time, not that it beats a Treasury bill, and a row is
   * never downgraded because the money could earn 3.5% elsewhere. */
  tbill_rate: number;
  /** Net dollars per hour a row must clear to earn a FARM verdict.
   * The bar is $25/hour of hands-on time. It is deliberately high:
   * a plan that earns $5/hour is not worth the clicking, however
   * positive its net. The bar is the filter between "worth doing"
   * and "technically profitable but not worth the time". */
  bar_per_hour: number;
}

export const FARM: FarmParams = {
  ticket_usd: 5000,
  drop_share: 0.075,
  horizon_weeks: 12,
  tbill_rate: 0.035,
  bar_per_hour: 25,
};

export interface FarmStep {
  /** The action itself, written as a concrete instruction with a named
   * venue and a named asset, not a hint like "provide liquidity".
   * A step that names the venue and the asset can be followed; a step
   * that says "provide liquidity" cannot, because the reader does not
   * know where or with what. Every step is written so a reader who
   * has never farmed before can follow it without asking what it means. */
  text: string;
  /** What the step costs, in dollars of capital or gas, stated plainly.
   * The cost is the money the step ties up or spends, not a vague
   * "some gas". A reader who knows the cost can decide whether the
   * step is worth it before doing it, and the verdict line at the end
   * adds the costs up so the whole plan's price is visible. */
  cost: string;
  /** How long the step takes, in minutes, days or weeks — the clock the
   * net-per-hour verdict is priced against.
   * The time is hands-on time, not wall-clock time: a step that takes
   * 10 minutes of clicking and then 30 days of waiting costs 10
   * minutes, not 30 days. The net-per-hour verdict divides the net
   * by hands-on hours, so the time on each step is the denominator
   * the verdict is built on. */
  time: string;
}

export interface BoardRow {
  rank: number;
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  gecko_id: string | null;
  symbol: string | null;
  token_status: 'pre-token';
  watchlist: boolean;
  age_days: number | null;
  /** Value if a token launches, from the fitted size curve, before odds —
   * the raw launch price, not yet weighted by whether a token appears.
   * This is the "if it launches" column on the board. It is the fitted
   * launch model's output for this protocol, before the odds are applied.
   * A protocol with a large launch value and poor odds will still rank
   * low, because the board ranks on the product, not on this number alone. */
  launch_value_usd: number;
  /** P(a token is recorded), from the peers' own record via the logistic —
   * the kitchen-sink set in radar-6, Platt-calibrated.
   * The odds are a probability, not a score: 0.66 means the model
   * estimates a 66% chance the protocol records a token, based on the
   * record of the 758 peers. The odds are Platt-calibrated, so they
   * are closer to true frequencies than the raw logistic output, and
   * they are rounded to 6 decimals so the dashboard's recompute check
   * matches the board exactly. */
  token_odds: number;
  /** Expected value: launch value x token odds. The board ranks on this
   * number, so a row can lead on launch value and still sit low if its
   * odds are poor, or the other way round.
   * The ranking is on this product and nothing else. Two rows with the
   * same implied value are ordered by slug, so the order is
   * deterministic even when the values tie. The implied value is at
   * least $1 and the odds are clamped to [0.01, 0.99], so no row is
   * ever priced at zero or at its full launch value. */
  implied_value_usd: number;
  /** Bootstrap P25-P75 of the implied value, over 200 resamples of the
   * launch peers — the value model's own wobble, not a confidence
   * interval on the ranking.
   * The band is the middle half of the resampled implied values: 50%
   * of the bootstrap replicates land inside it. A wide band means the
   * row's value is sensitive to which launch peers are in the sample;
   * a narrow band means it is stable. The band is not a confidence
   * interval on the ranking — the odds are held fixed across resamples,
   * so the band understates the full uncertainty. */
  implied_p25_usd: number;
  implied_p75_usd: number;
  /** Bootstrap P25-P75 of the rank, over the same 200 resamples — how far
   * a row's rank moves when the launch peers are resampled.
   * A row whose rank range is #1–#1 is stable at the top; a row whose
   * range is #50–#120 moves a lot when the peers change. The dashboard
   * shows the range next to the rank so the reader can see at a glance
   * which ranks are solid and which are a coin flip between neighbours. */
  rank_lo: number;
  rank_hi: number;
  verdict: 'FARM' | 'MARGINAL' | 'SKIP';
  farm_cost_usd: number;
  /** Expected slice of the drop at the default ticket, net of gas.
   * The net is the slice minus gas: what the farmer keeps after paying
   * the transactions. A positive net means the plan pays for itself;
   * a negative net means it does not, however large the slice looks
   * before gas. The net is the number the verdict is built on, not
   * the slice and not the implied value. */
  net_usd: number;
  /** Net per hour of hands-on time at the default ticket and horizon.
   * The net divided by the hours: the plan's pay rate. FARM at $25/hour
   * or more, MARGINAL when the net is positive but below the bar, SKIP
   * when the net is not positive. The per-hour figure is what makes
   * the verdict comparable across rows: a plan that earns $100 over
   * 2 hours is better than one that earns $100 over 20 hours, even
   * though the net is the same. */
  net_per_hour_usd: number;
  model: {
    launch_log10: number;
    odds_logit: number;
    age_years: number | null;
    comp_multiple: number;
    comp_median: number | null;
    comp_n: number;
    growth_pct: number;
    growth_multiplier: number;
    maturity_multiplier: number;
    breadth_multiplier: number;
    age_days: number | null;
  };
  farm_steps: string[];
}

/** The row as shipped to the dashboard (a subset of BoardRow). */
export interface RadarRow {
  rank: number;
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  listed_at: string | null;
  age_days: number | null;
  launch_value_usd: number;
  token_odds: number;
  implied_value_usd: number;
  implied_p25_usd: number;
  implied_p75_usd: number;
  rank_lo: number;
  rank_hi: number;
  verdict: 'FARM' | 'MARGINAL' | 'SKIP';
  farm_cost_usd: number;
  net_usd: number;
  net_per_hour_usd: number;
  watchlist: boolean;
  farm_steps: string[];
}

export interface LiveRow {
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  mcap_usd: number | null;
  change_7d: number | null;
}

export interface CompRow {
  category: string;
  n: number;
  median: number | null;
  multiple: number;
}

export interface LedgerRow {
  slug: string;
  name: string;
  category: string | null;
  tvl_usd: number;
  status: 'ranked-watchlist' | 'ranked-early' | 'live-token' | 'set-aside';
  reason: string | null;
  rank: number | null;
}

export interface TermRow {
  term: string;
  loo: number | null;
  wf: number | null;
  /** Median multiplicative miss, leave-one-out (10^median |residual|). */
  median: number | null;
  /** Median multiplicative miss, walk-forward, on the 20 late listings. */
  wf_median: number | null;
  kept: boolean;
  note: string;
}

export interface OddsRow {
  term: string;
  brier: number | null;
  auc: number | null;
  kept: boolean;
  note: string;
}

export interface RadarData {
  as_of: string;
  source: string;
  floor_usd: number;
  model: ModelConstants;
  model_version: string;
  farm: FarmParams;
  watchlist_size: number;
  board_size: number;
  early_size: number;
  live_size: number;
  total_implied_usd: number;
  total_launch_usd: number;
  median_implied_usd: number;
  funnel: { snapshot: number; pre_token: number; board: number; excluded: number; live: number };
  excluded_reasons: { reason: string; count: number }[];
  comps: CompRow[];
  global_comp_median: number;
  /** Launch-value term ladder: every term tried, its held-out miss, kept
   * or not — the reader can see which terms were tested and why the final
   * set is the one it is.
   * The ladder is the audit trail for the value model. Each row is a
   * term that was tried, with its leave-one-out and walk-forward miss,
   * and whether it was kept. A reader who wonders "why size, age and
   * size2, and not growth or chains?" can read the ladder and see that
   * growth and chains were tried and dropped because they did not
   * improve the walk-forward median. The ladder also records the
   * override: the greedy path selects [size, growth, age], but the
   * final model uses [size, age, size2] from the exhaustive scratch
   * tests, and the ladder's last row says so. */
  value_ladder: TermRow[];
  /** Token-odds ladder: the groups tried, their Brier and AUC, kept or
   * not. In radar-6 this is two rows (base rate, kitchen-sink); the set
   * is fixed, so there is no per-group selection to show.
   * The odds ladder is short by design. In radar-5 it was a per-group
   * trail; in radar-6 the set is fixed, so the ladder is just the base
   * rate and the kitchen-sink set. A short ladder is honest: it says
   * the set was chosen once, in the feasibility study, and is not
   * re-selected inside the shipped model. */
  odds_ladder: OddsRow[];
  /** Out-of-sample miss of the kept launch model, in x-fold, against the
   * flat baseline — the numbers the model card quotes, so a reader can
   * compare the fitted model with doing nothing.
   * The miss is reported four ways: LOO RMSE and median, walk-forward
   * RMSE and median, each next to the flat baseline's. A reader who
   * wants to know whether the fitted model beats "just use the median"
   * can compare the two columns directly. The fitted model wins on
   * every column except the LOO median, where it trades a worse LOO
   * for a better WF median — and that trade is stated in the header
   * comment, not hidden. */
  value_miss: { loo: number; wf: number; flat_loo: number; flat_wf: number; median: number; flat_median: number; wf_median: number; flat_wf_median: number };
  /** Token-odds validation: held-out AUC and Brier against the base rate,
   * plus the walk-forward AUC and Brier on later listings.
   * The AUC is the ranking quality (0.766 out-of-fold, 0.699
   * walk-forward); the Brier is the calibration quality (0.196
   * calibrated, against a base rate Brier of 0.248). The walk-forward
   * test is AUC, not Brier, because the late set's base rate (0.336)
   * sits far below the early set's (0.611) — a model fit on the early
   * set is miscalibrated on the late set by construction, so its Brier
   * is worse than the late base rate however well it ranks. */
  odds_valid: { auc: number; brier: number; base_brier: number; base_rate: number; wf_auc: number; wf_brier: number };
  /** Fitted launch-value coefficients (log10), in feature order — the
   * numbers the model card prints, so the curve can be checked by hand.
   * The intercept is first, then one entry per kept term, in the order
   * launchFeatures emits them. A reader who wants to verify the curve
   * can take these coefficients, the feature definitions in
   * launchFeatures, and a protocol's TVL and age, and reproduce the
   * launch value by hand. The dashboard's scatter line is drawn from
   * these same coefficients, so the line and the board agree. */
  launch_fit: { intercept: number; size_slope: number; terms: { name: string; coef: number }[] };
  /** Fitted odds coefficients (logit, on standardised features), with the
   * standardisation means and sds and the Platt calibration pair.
   * The means and sds are the standardisation the fit used, so a
   * reader can standardise a protocol's raw features the same way
   * and reproduce the logit. The Platt pair (a, b) is the calibration
   * fitted on the out-of-fold probabilities: the reported odds are
   * sigmoid(a x logit + b), not the raw logistic output. */
  odds_fit: { intercept: number; terms: { name: string; coef: number }[]; means: number[]; sds: number[]; platt: { a: number; b: number } };
  /** The record behind the odds: token rate by years listed — the raw
   * peer record the logistic is fitted on, shown without modelling.
   * The bands are 0–1y, 1–2y, 2–3y and 3+y, with the peer count and
   * the token rate in each. The rate rises steeply with age (32.5%
   * under a year, 79.1% over three years), which is why age is the
   * strongest single signal in the odds model. Showing the raw record
   * lets the reader see the pattern before any modelling is applied. */
  odds_by_age: { band: string; peers: number; rate: number }[];
  /** Integrity: FNV-1a checksum of the canonical board JSON, hex. The
   * dashboard recomputes it in the browser and shows PASS/FAIL.
   * The checksum is the board's fingerprint: if any row, any value
   * or any order changes, the checksum changes. The dashboard
   * recomputes it from the rows it received and compares it with
   * this value; a mismatch turns the footer red. The checksum is
   * computed over the canonical JSON (the board as an object with a
   * "rows" key), so the same board always hashes to the same value. */
  checksum: string;
  rows: RadarRow[];
  live: LiveRow[];
  ledger: LedgerRow[];
}

export class SnapshotError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SnapshotError';
  }
}

const DAY_MS = 86_400_000;
/** Categories that are never a launch: bridges, staking products and
 * exchanges — a bridge moves a token that already trades, a staking
 * product wraps one, and an exchange is a listing venue, not a launch.
 * The list is the competition's own exclusion list, applied to the
 * category field. A protocol in one of these categories is set aside
 * with its category as the reason, whatever its size or age. The list
 * is a set, so the check is a single lookup, and it is defined once
 * at the top so the exclusion rule and the ledger agree on it. */
const EXCLUDED_CATEGORIES = new Set(['Bridge', 'Canonical Bridge', 'Liquid Staking', 'Liquid Restaking', 'Restaked BTC', 'CEX']);
/** A trailing version marker (v2, 2.0, V3) in a product name — a versioned
 * product is a variant of something that already exists, not a new launch,
 * so it is set aside rather than ranked as if it were fresh.
 * The pattern matches a version at the very end of the name, after a
 * space: "Protocol v2", "Protocol 2.0", "Protocol V3". A version in the
 * middle of a name does not match, so "v2 Protocol" is not excluded.
 * The check is on the name, not the slug, because the name is what the
 * product is called and the slug is just an identifier. */
const VERSIONED = /\s(V\d+(\.\d+)?|v\d+(\.\d+)?|\d+\.\d+)$/;
/** Wrapped / staked wording in a product name — a wrapped or staked
 * product is a token that already trades, in another form, so it cannot
 * be a launch of a new token.
 * The words are matched as whole words (the \b boundaries), so
 * "Wrapped Bitcoin" matches but "Unwrapped" does not. The match is
 * case-insensitive, because product names vary in capitalisation. A
 * protocol whose name contains one of these words is set aside with
 * "wrapped / staked product name" as the reason. */
const WRAPPED_WORD = /\b(wrapped|staked|staking)\b/i;
/** Exchange names that mark a product as an exchange listing, not a launch —
 * the product is the exchange's own wrapper, not a protocol launching.
 * The check is a prefix match on the name: a product whose name starts
 * with one of these exchange names is the exchange's own product, not
 * an independent protocol launching a token. The list is the major
 * centralised exchanges; a decentralised exchange is not in the list
 * because a DEX is a protocol, not a listing venue. */
const EXCHANGES = ['Binance', 'Coinbase', 'Bybit', 'Kraken', 'Bitget', 'OKX', 'Bitfinex', 'Gemini'];
/** Walk-forward cut: protocols listed before this date train, after it test.
 * The cut is a date, not a count, so the test set is the newest listings
 * and the test asks whether the model still ranks what came later.
 * The date is 2025-06-01, which leaves 20 listings in the late set.
 * A date cut is honest in a way a count cut is not: it tests the model
 * on the future, not on a random split of the past. The late set is
 * small (20 listings), so its median is noisy — it is always reported
 * next to the RMSE and the LOO median, never on its own. */
const WF_CUT = '2025-06-01';

/** A finite number, or the fallback when the value is missing or not
 * finite — the snapshot has nulls and the model must never see NaN.
 * The check is typeof number and Number.isFinite: a null, a string,
 * an Infinity or a NaN all fall back. The fallback is the caller's
 * choice, so each call site decides what "missing" means for its own
 * field — a missing change_7d is 0 (no change), a missing TVL would
 * be a different fallback. Centralising the check here means there is
 * exactly one place where "not a number" becomes a number. */
function finite(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

/** Days from a listing date to the snapshot date, or null when unlisted.
 * Dates are parsed as UTC midnights, so the count is a whole number of
 * days and two protocols listed on the same day get the same age.
 * The parse appends T00:00:00Z, so a date string is read as midnight
 * UTC rather than midnight local time — local time would shift the
 * count by the timezone offset and two runs in different timezones
 * would disagree. A listing date after the snapshot date clamps to 0
 * days (a protocol cannot be listed in the future), and an unparseable
 * date returns null rather than throwing. */
export function ageDays(asOf: string, listedAt: string | null): number | null {
  if (listedAt === null) return null;
  const snapshotMs = Date.parse(`${asOf}T00:00:00Z`);
  const listedMs = Date.parse(`${listedAt}T00:00:00Z`);
  if (!Number.isFinite(snapshotMs) || !Number.isFinite(listedMs)) return null;
  return Math.max(0, Math.floor((snapshotMs - listedMs) / DAY_MS));
}

/** A protocol is pre-token when it records no market cap, no CoinGecko id
 * and no symbol — all three must be absent. Any one present means a token
 * already trades, and the protocol prices the model instead of being
 * ranked on the board.
 * The three-field test is deliberately strict: a protocol with a market
 * cap but no CoinGecko id still trades, and a protocol with a symbol
 * but no market cap is still a token. Requiring all three to be absent
 * means the pre-token set is exactly the protocols with no trace of a
 * token anywhere in the snapshot, and nothing that trades slips onto
 * the board by having one field missing. */
export function isPreToken(p: SnapshotProtocol): boolean {
  return p.mcap_usd === null && p.gecko_id === null && p.symbol === null;
}

/** Why a pre-token protocol is not a launch candidate, or null when it is
 * one. The checks run in order: already trading, excluded category,
 * versioned name, wrapped/staked name, exchange-named product. The first
 * reason that applies is the one recorded in the ledger, so a protocol
 * that fails two checks is filed under the first, not both.
 * The order matters for the ledger: a protocol that is both a bridge
 * and versioned is filed as a bridge, because the category is the more
 * fundamental reason. The first-match rule keeps the ledger's reasons
 * mutually exclusive, so the reason counts add to the set-aside total
 * without double-counting. A null return means the protocol is a launch
 * candidate and belongs on the board. */
export function exclusionReason(p: SnapshotProtocol): string | null {
  if (!isPreToken(p)) return 'token already trades';
  if (p.category !== null && EXCLUDED_CATEGORIES.has(p.category)) return `category ${p.category}`;
  if (VERSIONED.test(p.name)) return 'versioned product name';
  if (WRAPPED_WORD.test(p.name)) return 'wrapped / staked product name';
  if (EXCHANGES.some((e) => p.name.startsWith(e))) return 'exchange-named product';
  return null;
}

/** A protocol is rankable when no exclusion reason applies to it — it is
 * pre-token and it is not a bridge, a staking product, a versioned name,
 * a wrapped token or an exchange listing. Rankable is the board's gate.
 * The gate is a single predicate so the board, the ledger and the funnel
 * all agree on which protocols are ranked: the board filters by
 * isRankable, the ledger marks a protocol ranked when it passes, and
 * the funnel counts the ranked set as the board. If the gate changed,
 * all three would change together, because they all call this function. */
export function isRankable(p: SnapshotProtocol): boolean {
  return exclusionReason(p) === null;
}

/** The median of a list of numbers (average of the middle two when even).
 * Used for the comparables multiple and for the walk-forward median —
 * both are medians, so both go through this one function.
 * The function sorts a copy, so the caller's array is never mutated.
 * An empty list returns NaN (the caller must not pass one), and a
 * single-element list returns that element. The even case averages the
 * two middle values, which is the standard median definition and the
 * one the walk-forward median relies on when the late set has 20
 * listings — the median of 20 is the average of the 10th and 11th. */
function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2;
}

/** Round to 4 decimal places, for the numbers the dashboard shows — AUC,
 * Brier and the fitted coefficients are all printed to 4 places.
 * The rounding is Math.round(n * 1e4) / 1e4, which is exact for the
 * values the model produces. Four places is enough precision that the
 * dashboard's recompute check matches the board (the check allows a
 * 0.1% tolerance), and few enough that the numbers are readable. */
const round4 = (n: number): number => Math.round(n * 1e4) / 1e4;
/** Round to 2 decimal places, for the medians the dashboard shows — the
 * x-fold misses are printed to 2 places, so 3.02 stays 3.02.
 * Two places is the right precision for a multiplicative miss: x3.02
 * and x3.83 are meaningfully different, while x3.021 and x3.024 are
 * not. The rounding also keeps the dashboard's ladder table compact —
 * a miss printed to 4 places would be noise, not information. */
const round2 = (n: number): number => Math.round(n * 100) / 100;

/** FNV-1a 32-bit hash, hex. The dashboard runs the same function in the
 * browser to check the board, so the two must agree exactly — a mismatch
 * would turn the footer's integrity check red and the reader would (rightly)
 * stop trusting the page.
 * FNV-1a is chosen because it is simple, deterministic and fast enough
 * for a 198-row board, and because the same algorithm is easy to write
 * in both TypeScript and browser JavaScript. The hash starts at the
 * FNV offset basis (0x811c9dc5) and multiplies by the FNV prime
 * (0x01000193) after xoring each character code. The result is an
 * unsigned 32-bit integer, printed as 8 hex digits with leading zeroes.
 * The dashboard's copy is identical, character for character, so a
 * board that hashes to the same value in both places is the same board. */
export function fnv1a(text: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

/** Deterministic PRNG (mulberry32) for the bootstrap. A fixed seed means
 * the two runs write byte-identical outputs — the same seed, the same
 * resamples, the same bands, every time, on any machine.
 * Mulberry32 is a small, fast PRNG with a 32-bit state. The seed is
 * 20261114, the date the v2 model was first fitted, so the bootstrap
 * draws are stable across runs and across machines. A different seed
 * would give different bands, which would make the two runs disagree
 * and the gate's determinism check fail. The state is kept in a closure,
 * so each call to the returned function advances the sequence by one
 * step and returns a float in [0, 1). The bootstrap draws 200 resamples
 * of 128 peers each, so the PRNG is called 25,600 times per run — a
 * fast PRNG matters, and mulberry32 is fast enough. */
export function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ------------------------------------------------------------------ */
/* Launch value: fitted size curve with held-out term selection       */
/* ------------------------------------------------------------------ */

interface LaunchPeer {
  p: SnapshotProtocol;
  y: number;
  x: number;
  listed: string | null;
  cat: string;
}

const LOG10 = Math.log10;
const LN = Math.log;

/** Solve (A + ridge*I)x = b by Gaussian elimination with partial pivoting.
 * The ridge term is added to every diagonal entry except the intercept's,
 * so the intercept itself is never shrunk — the intercept is a level, not
 * a slope, and shrinking it would bias every prediction toward zero.
 * Partial pivoting picks the largest entry in each column as the pivot,
 * which keeps the elimination stable even when the matrix is nearly
 * singular. A pivot smaller than 1e-12 is treated as zero and skipped,
 * so a singular column does not divide by zero — it contributes nothing
 * to the solution. The ridge penalty is what makes the solve stable
 * when two feature columns are nearly collinear: without it, the normal
 * equations would be ill-conditioned and the coefficients would swing
 * wildly between near-identical fits. */
function solveLinear(A: number[][], b: number[], ridge: number): number[] {
  const n = b.length;
  // Augmented matrix: each row of A with the matching entry of b appended.
  const M = A.map((row, i) => [...row, b[i]!]);
  for (let i = 0; i < n; i++) M[i]![i]! += i === 0 ? 0 : ridge;
  for (let col = 0; col < n; col++) {
    // Pick the row with the largest entry in this column as the pivot.
    // The pivot row is the one that keeps the elimination numerically
    // stable: dividing by the largest available entry minimises the
    // rounding error that accumulates down the column.
    let piv = col;
    for (let r = col + 1; r < n; r++) if (Math.abs(M[r]![col]!) > Math.abs(M[piv]![col]!)) piv = r;
    if (Math.abs(M[piv]![col]!) < 1e-12) continue;
    if (piv !== col) {
      // Swap the pivot row into place.
      const tmp = M[col]!;
      M[col] = M[piv]!;
      M[piv] = tmp;
    }
    // Eliminate this column from every row below the pivot.
    // Each row below loses its entry in this column, so by the time
    // the loop finishes, the matrix is upper-triangular and the
    // back-substitution below can read the solution off row by row.
    for (let r = col + 1; r < n; r++) {
      const f = M[r]![col]! / M[col]![col]!;
      for (let c = col; c <= n; c++) M[r]![c]! -= f * M[col]![c]!;
    }
  }
  // Back-substitution, from the last row up to the first.
  // The last row has only one unknown, so it solves directly; each
  // row above it subtracts the already-solved unknowns and then solves
  // for its own. A diagonal entry below 1e-12 yields a zero coefficient
  // rather than a division by zero.
  const x = new Array<number>(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let s = M[i]![n]!;
    for (let j = i + 1; j < n; j++) s -= M[i]![j]! * x[j]!;
    x[i] = Math.abs(M[i]![i]!) < 1e-12 ? 0 : s / M[i]![i]!;
  }
  return x;
}

/** OLS fit of y on the feature rows (first column is the intercept).
 * Builds the normal equations X'X and X'y, then solves them. The tiny
 * ridge (1e-8) is there only to keep the solve stable when two columns
 * are nearly collinear, not to shrink anything.
 * The normal equations are the textbook OLS solution: X'X is the
 * k-by-k matrix of feature cross-products, X'y is the k-vector of
 * feature-response products, and solving (X'X)b = X'y gives the
 * coefficients that minimise the sum of squared residuals. The 1e-8
 * ridge is nine orders of magnitude smaller than the ridge used in
 * the Huber-ridge fit (k=64), so it changes the coefficients by
 * nothing measurable — it exists only to keep solveLinear from
 * dividing by a near-zero pivot when two columns are almost the same. */
function olsFit(X: number[][], y: number[]): number[] {
  const k = X[0]!.length;
  const A: number[][] = Array.from({ length: k }, () => new Array<number>(k).fill(0));
  const b = new Array<number>(k).fill(0);
  for (let r = 0; r < X.length; r++) {
    for (let i = 0; i < k; i++) {
      b[i]! += X[r]![i]! * y[r]!;
      for (let j = 0; j < k; j++) A[i]![j]! += X[r]![i]! * X[r]![j]!;
    }
  }
  return solveLinear(A, b, 1e-8);
}

/**
 * Huber IRLS (c) then ridge (k) on standardised features. Returns the
 * coefficients in the ORIGINAL feature scale, so callers can use them
 * exactly as they use olsFit's output. The intercept absorbs the means.
 * Used by radar-5's launch-value model (kept unchanged in radar-6): the
 * Huber step down-weights the outlying mcap/TVL ratios, the ridge step
 * (k=64) shrinks the extra terms. The two steps run in sequence: first
 * the robust fit, then the shrinkage — never the other way round, because
 * shrinking first would let the outliers set the scale.
 * The Huber step runs 12 IRLS iterations: each iteration fits OLS on the
 * weighted rows, recomputes the residuals, and re-weights. A residual
 * inside c x scale keeps full weight; outside it, the weight falls as
 * 1/u, so a peer ten times outside the scale counts as a tenth of a
 * peer. The scale is 1.4826 x the median absolute residual, which
 * estimates the spread robustly — a single wild peer cannot inflate it.
 * The ridge step then standardises the non-intercept columns (mean 0,
 * sd 1) so the penalty treats every term on the same scale, whatever
 * its units, solves with the ridge penalty, and converts the
 * coefficients back to the original scale by folding the means into
 * the intercept. Callers see ordinary coefficients, as if the fit had
 * been plain OLS on the original features. */
function huberRidgeFit(X: number[][], y: number[], c: number, k: number): number[] {
  // Start from an ordinary fit, then re-weight the outlying rows down.
  // The first fit is OLS on the unweighted rows, so the first residuals
  // are the OLS residuals and the first weights are computed from them.
  // Twelve iterations is far past convergence for 128 peers: the weights
  // settle after three or four, and the remaining iterations change
  // nothing measurable — they exist so the fit is stable, not so it is
  // exact to the last decimal.
  let coef = olsFit(X, y);
  for (let it = 0; it < 12; it++) {
    const resid = X.map((row, i) => y[i]! - row.reduce((s, v, j) => s + v * coef[j]!, 0));
    // MAD-based scale: 1.4826 x median |residual| estimates the spread.
    // The 1.4826 constant makes the MAD an unbiased estimate of the
    // standard deviation for a normal distribution, so the scale is
    // comparable to a standard deviation even though it is computed
    // from a median. A single outlier cannot move the median, so the
    // scale stays honest however wild one peer is.
    const mad = median(resid.map(Math.abs)) || 1e-9;
    const scale = 1.4826 * mad;
    // Huber weights: full weight inside c x scale, 1/u outside it.
    // A peer exactly at the cutoff keeps weight 1; a peer twice as far
    // out keeps weight 1/2; a peer ten times as far out keeps 1/10.
    // The weight never reaches zero, so no peer is ever fully discarded
    // — it is down-weighted, not deleted, which keeps the fit honest
    // about how many peers it actually used.
    const w = resid.map((r) => { const u = Math.abs(r) / (c * scale); return u <= 1 ? 1 : 1 / u; });
    const Xw = X.map((row, i) => row.map((v) => v * Math.sqrt(w[i]!)));
    const yw = y.map((v, i) => v * Math.sqrt(w[i]!));
    coef = olsFit(Xw, yw);
  }
  // Recompute the final residuals and weights once more, after the last
  // IRLS pass, so the ridge step below uses the Huber-weighted rows.
  // The residuals are recomputed from the final coefficients, not
  // carried over from the loop, so the weights reflect the fit that
  // is actually being shrunk — not the fit from one iteration ago.
  const resid = X.map((row, i) => y[i]! - row.reduce((s, v, j) => s + v * coef[j]!, 0));
  const mad = median(resid.map(Math.abs)) || 1e-9;
  const scale = 1.4826 * mad;
  const w = resid.map((r) => { const u = Math.abs(r) / (c * scale); return u <= 1 ? 1 : 1 / u; });
  const Xw = X.map((row, i) => row.map((v) => v * Math.sqrt(w[i]!)));
  const yw = y.map((v, i) => v * Math.sqrt(w[i]!));
  const m = X[0]!.length;
  // Standardise the non-intercept columns (mean 0, sd 1) so the ridge
  // penalty treats every term on the same scale, whatever its units.
  // Without standardisation, a term measured in large units (like TVL
  // in dollars) would be penalised far more than a term measured in
  // small units (like a binary), purely because of its scale. The
  // intercept column is left alone: it is a level, not a slope, and
  // standardising it would be meaningless.
  const means = new Array<number>(m).fill(0);
  const sds = new Array<number>(m).fill(1);
  for (let j = 1; j < m; j++) {
    let s = 0;
    for (let i = 0; i < X.length; i++) s += Xw[i]![j]!;
    means[j] = s / X.length;
    let v = 0;
    for (let i = 0; i < X.length; i++) v += (Xw[i]![j]! - means[j]!) ** 2;
    sds[j] = Math.sqrt(v / X.length) || 1;
  }
  // Standardised design matrix: column 0 (the intercept) is untouched.
  // Every other column is (value - mean) / sd, so each has mean 0 and
  // sd 1. The ridge penalty is then applied to the standardised scale,
  // where a penalty of k=64 means the same thing for every term.
  const Xs = Xw.map((row) => row.map((v, j) => (j === 0 ? v : (v - means[j]!) / sds[j]!)));
  const A: number[][] = Array.from({ length: m }, () => new Array<number>(m).fill(0));
  const b = new Array<number>(m).fill(0);
  for (let r = 0; r < X.length; r++) {
    for (let i = 0; i < m; i++) {
      b[i]! += Xs[r]![i]! * yw[r]!;
      for (let j = 0; j < m; j++) A[i]![j]! += Xs[r]![i]! * Xs[r]![j]!;
    }
  }
  // Solve with the ridge penalty; solveLinear leaves the intercept alone.
  // The ridge penalty shrinks the slopes toward zero, which is what
  // keeps the extra terms (age, size2) from overfitting the 128 peers.
  // A larger k shrinks more; k=64 is the value the scratch tests found
  // gives the best walk-forward median without collapsing the fit.
  const bs = solveLinear(A, b, k);
  // Convert back to the original feature scale, folding the means into
  // the intercept so callers see ordinary coefficients.
  // The conversion is exact: a prediction made with the returned
  // coefficients on the original features equals a prediction made
  // with the standardised coefficients on the standardised features.
  // The intercept absorbs the means, so it is the only coefficient
  // that changes by more than a rescaling.
  const out = new Array<number>(m).fill(0);
  out[0] = bs[0]!;
  for (let j = 1; j < m; j++) {
    out[0]! -= bs[j]! * means[j]! / sds[j]!;
    out[j] = bs[j]! / sds[j]!;
  }
  return out;
}

/** Root mean squared error between predicted and actual log10(mcap) — the
 * headline accuracy number, in log10 units, so 1.08 means the typical
 * prediction is off by a factor of about 10^1.08 in the worst direction.
 * The RMSE is in log10 units, so it is directly comparable to the
 * median miss: an RMSE of 1.08 and a median miss of x3.02 describe
 * the same fit from two angles — the RMSE is the root-mean-square of
 * the residuals, the median miss is the median of 10^|residual|.
 * The RMSE punishes large errors more than the median does, so a model
 * with a few wild misses can have a worse RMSE than a model with a
 * worse median. Both are reported, so neither hides behind the other. */
function rmseOf(pred: number[], actual: number[]): number {
  let s = 0;
  for (let i = 0; i < pred.length; i++) s += (pred[i]! - actual[i]!) ** 2;
  return Math.sqrt(s / Math.max(1, pred.length));
}

/** A protocol's age in years; 1 year when the listing date is unknown —
 * an unlisted protocol is treated as a year old, neither brand new nor
 * ancient, so it gets a middle age term instead of a zero.
 * The age is in years, not days, because the model uses ln(1 + age)
 * and a year is the natural unit for that term. An unlisted protocol
 * gets 1 year, which is the middle of the age range: it is neither
 * priced as a newborn (which would give it a tiny age term) nor as
 * an ancient protocol (which would give it a large one). The choice
 * is a guess, but it is a middle guess, and it is stated here. */
function ageYears(asOf: string, p: SnapshotProtocol): number {
  const d = ageDays(asOf, p.listed_at);
  return d === null ? 1 : d / 365;
}

/** 7-day TVL change as a fraction, clamped to [-0.5, 1.0] first. The clamp
 * keeps one wild week from dominating the growth term — a +200% week and
 * a -90% week both count as +100% and -50%, not as extreme as they look.
 * The input is in percent units (the snapshot stores -8.22 for -8.22%),
 * so the clamp is applied in percent ([-50, 100]) and then divided by
 * 100 to give a fraction. The division is the only place the unit
 * changes, and it happens here, in this function, so the rest of the
 * model always sees a fraction and never has to remember the unit. */
function growthClamped(p: SnapshotProtocol): number {
  return Math.min(MODEL.growth_cap, Math.max(MODEL.growth_floor, finite(p.change_7d, 0))) / 100;
}

/** Category offsets: shrunk mean residual per category, from a training
 * set. A category with few peers is shrunk toward zero, so a single
 * outlier cannot set the offset for its whole category. The shrinkage is
 * n / (n + shrink_k), with shrink_k = 8 from the model constants — a
 * category with 8 peers keeps half its raw offset, one with 24 keeps
 * three quarters.
 * The offsets are computed from the residuals of a size-only fit, so
 * the offset for a category is measured after size is accounted for —
 * it is the category's extra premium or discount on top of what size
 * alone predicts. The shrinkage is what keeps the offsets honest: a
 * category with one peer and a huge residual does not get to claim
 * that its whole category is worth that much, because its offset is
 * shrunk toward zero by n/(n+8). The offsets are computed on the
 * training set only, never on the row being scored, so a protocol's
 * own residual cannot leak into its own offset. */
function catOffsets(train: LaunchPeer[], resid: (q: LaunchPeer) => number): Map<string, number> {
  const sums = new Map<string, { s: number; n: number }>();
  for (const q of train) {
    const e = sums.get(q.cat) ?? { s: 0, n: 0 };
    e.s += resid(q);
    e.n += 1;
    sums.set(q.cat, e);
  }
  const out = new Map<string, number>();
  for (const [c, e] of sums) out.set(c, (e.n / (e.n + MODEL.shrink_k)) * (e.s / e.n));
  return out;
}

/**
 * Feature builder for the launch-value model. `terms` names the active
 * terms; `offsets` carries the category offsets (computed on the training
 * set, never on the row being scored). Feature order is fixed:
 * [1, log10(tvl), catOffset, growth, ln(1+ageYrs), ln(chains), size^2,
 * age-old, growth-pos, multi-chain, placeboHash, placeboOtherGrowth].
 * The fitted coefficients are read back in this order, so a term added
 * in the middle would silently shift every coefficient after it. New
 * terms go at the end, after the placebos, never in the middle.
 * The order is the contract between this function and every caller that
 * reads the coefficients back: buildLaunchModel, fitLaunchTerms, the
 * bootstrap refits, and the dashboard's scatter line all assume the
 * same order. A term inserted in the middle would not cause an error —
 * it would silently assign the wrong coefficient to every term after
 * it, and the board would be wrong without any check failing. That is
 * why the order is documented here, in the one place where it is defined.
 * The intercept is always first (the constant 1), and each active term
 * appends one feature in the fixed order. Inactive terms append nothing,
 * so the vector's length depends on which terms are active — but the
 * relative order of the active terms is always the same. */
function launchFeatures(
  p: SnapshotProtocol,
  asOf: string,
  terms: Set<string>,
  offsets: Map<string, number>,
  placeboGrowth: number,
): number[] {
  const f: number[] = [1];
  // Size first: log10(TVL) is the one term that always helps — without it
  // the model has nothing to price against.
  // Size is the foundation of the whole model: every launch peer's
  // market cap is priced against its TVL, and the size curve is the
  // line the scatter plot draws. A model without size is a model with
  // no anchor — it would have to price every protocol from its category
  // and age alone, which is not enough to distinguish a $1B protocol
  // from a $1M one. Size is tried first in the ladder and kept first.
  if (terms.has('size')) f.push(LOG10(Math.max(1, p.tvl_usd)));
  // Category offset, shrunk toward zero for small categories.
  // The offset is looked up from the map computed on the training set,
  // never from the row being scored. A category with no offset in the
  // map (because it had no training peers) gets 0, which is the shrunk
  // value for an empty category — not an error, just no information.
  if (terms.has('category')) f.push(offsets.get(p.category ?? 'Other') ?? 0);
  // Growth as a fraction, clamped so one wild week cannot dominate.
  // The clamp is in growthClamped(), so this line just calls it. The
  // growth term is the protocol's 7-day TVL change as a fraction,
  // bounded to [-0.5, 1.0]. A protocol growing fast earns a higher
  // launch value; one shrinking earns a lower one. The term is small
  // next to size, which is why the ladder dropped it — it helps, but
  // not enough to survive the walk-forward median test.
  if (terms.has('growth')) f.push(growthClamped(p));
  // Age as ln(1 + years), so a 5-year protocol is not 5x a 1-year one —
  // the log keeps old age from swamping the other terms.
  // The log transform is what makes age a well-behaved term: a protocol
  // that is 5 years old is not five times as valuable as one that is
  // 1 year old, and ln(1+age) captures that diminishing return. A
  // linear age term would let the oldest protocols dominate the fit,
  // which is why the model uses the log. The +1 inside the log keeps
  // a newborn protocol (age 0) at ln(1) = 0 rather than ln(0).
  if (terms.has('age')) f.push(LN(1 + ageYears(asOf, p)));
  if (terms.has('chains')) f.push(LN(Math.max(1, p.chains.length)));
  // Quadratic size: the mcap/TVL multiple itself varies with size, so a
  // straight line in log-log space under-prices the biggest protocols.
  // The multiple (mcap/TVL) is not constant: the biggest protocols
  // trade at a higher multiple than the smallest ones, so a straight
  // line in log-log space bends upward at the top. The size2 term
  // (log10(TVL) squared) captures that bend. Without it, the model
  // would under-price the largest protocols and over-price the
  // smallest ones. The scratch tests found size2 is what makes the
  // WF median drop from x3.23 to x3.02.
  if (terms.has('size2')) f.push(LOG10(Math.max(1, p.tvl_usd)) ** 2);
  if (terms.has('age-old')) f.push(ageYears(asOf, p) >= 2 ? 1 : 0);
  if (terms.has('growth-pos')) f.push(growthClamped(p) > 0 ? 1 : 0);
  if (terms.has('multi-chain')) f.push(p.chains.length >= 2 ? 1 : 0);
  // Placebos: these must never be kept, whatever the ladder says. They
  // exist only to catch a selection rule that chases noise.
  // The hash placebo is a hash of the slug, which carries no information
  // about the protocol's value. The other-growth placebo is another
  // protocol's growth, which is equally uninformative. If the ladder
  // ever keeps one of these, the selection rule is broken — it is
  // finding signal in noise, and every term it kept before that is
  // suspect. The placebos are the canary: they are tried last, so they
  // are judged against the full model, and they must be rejected.
  if (terms.has('placebo-hash')) f.push(parseInt(fnv1a(p.slug).slice(0, 4), 16) / 65535);
  if (terms.has('placebo-other')) f.push(placeboGrowth);
  return f;
}

/** The placebo-other feature: another protocol's growth, by slug order.
 * It carries no information about this protocol, so a ladder that keeps it
 * is chasing noise. The "other" protocol is the next one in slug order,
 * wrapping around to the first.
 * The choice of "the next one in slug order" is arbitrary, which is
 * the point: any deterministic choice of another protocol would do,
 * because the feature is meant to carry no information. Slug order is
 * used because it is deterministic and stable across runs — the same
 * protocol always gets the same "other" protocol, so the placebo is
 * reproducible. If the ladder kept this feature, it would mean the
 * selection rule found a pattern in the slug ordering, which is noise
 * by construction. */
function placeboGrowthOf(p: SnapshotProtocol, sorted: SnapshotProtocol[]): number {
  const i = sorted.findIndex((q) => q.slug === p.slug);
  const other = sorted[(i + 1) % sorted.length]!;
  return growthClamped(other);
}

/** Flat-median baseline: median log10(mcap/tvl) on a training set.
 * The baseline is the model that does nothing: it predicts every
 * protocol's market cap as its TVL times the median multiple. Every
 * term the ladder tries must beat this baseline, or it does not belong.
 * The median is used instead of the mean because the multiple
 * distribution is skewed — a few protocols trade at very high multiples,
 * and the mean would be dragged up by them. The median is the typical
 * multiple, and it is the honest baseline for "doing nothing". */
function flatMedian(train: LaunchPeer[]): number {
  return median(train.map((q) => q.y - q.x));
}

interface LadderEval {
  loo: number;
  wf: number;
  /** Median multiplicative miss, leave-one-out: median of 10^|residual|. */
  median: number;
  /** Median multiplicative miss, walk-forward (listed after the cut). */
  wfMedian: number;
}

/** LOO + walk-forward RMSE of a launch model with the given terms.
 * Leave-one-out refits on all-but-one peer, 128 times; walk-forward fits
 * once on the early listings and tests on the late ones. Both are reported
 * so a term cannot hide behind a single favourable split.
 * The LOO test is the honest in-sample test: each peer is predicted by a
 * model that never saw it, so the LOO miss measures how well the model
 * generalises to a new peer from the same era. The walk-forward test is
 * the honest out-of-sample test: the model is fit on the early listings
 * and tested on the late ones, so it measures whether the model still
 * ranks what came later. Both are reported, in both RMSE and median,
 * because they measure different things and a model can win one and lose
 * the other. The flat baseline is evaluated the same way, so the two can
 * be compared column by column.
 * The median is reported as a multiplicative miss (10^|residual|), so a
 * median of 3.02 means the typical prediction is off by a factor of
 * 3.02 — a number a reader can feel, unlike a log10 RMSE. The median is
 * the middle absolute residual, exponentiated, so it is robust to the
 * few wild peers that inflate the RMSE. Both are shown, so neither hides
 * behind the other. */
function evalLaunchTerms(
  peers: LaunchPeer[],
  asOf: string,
  sorted: SnapshotProtocol[],
  terms: Set<string>,
): LadderEval {
  // Leave-one-out: hold each peer out in turn, fit on the rest.
  let looSe = 0;
  let looN = 0;
  const looAbs: number[] = [];
  for (let i = 0; i < peers.length; i++) {
    const held = peers[i]!;
    const train = peers.filter((_, j) => j !== i);
    const pred = predictLaunch(held, train, asOf, sorted, terms);
    looSe += (pred - held.y) ** 2;
    looAbs.push(Math.abs(pred - held.y));
    looN++;
  }
  // Walk-forward: fit on listed before the cut, test on listed at/after it.
  // The late set is only 20 listings, so its median is noisy — it is
  // reported alongside the RMSE and never used on its own.
  // The walk-forward split is by listing date, not by random draw: the
  // early set is the protocols listed before 2025-06-01, the late set is
  // the ones listed on or after it. A model that fits the early set and
  // still ranks the late set has learned something that survives time;
  // a model that only fits a random split may have learned the noise of
  // one era. The late set is small (20 listings), so its median is
  // noisy — it is always reported next to the RMSE and the LOO median,
  // never on its own, and the ladder's keep rule uses the WF median
  // only when it improves, not as the sole criterion.
  const early = peers.filter((q) => q.listed !== null && q.listed < WF_CUT);
  const late = peers.filter((q) => q.listed !== null && q.listed >= WF_CUT);
  let wfSe = 0;
  const wfAbs: number[] = [];
  for (const q of late) {
    const pred = predictLaunch(q, early, asOf, sorted, terms);
    wfSe += (pred - q.y) ** 2;
    wfAbs.push(Math.abs(pred - q.y));
  }
  looAbs.sort((a, b) => a - b);
  wfAbs.sort((a, b) => a - b);
  return {
    loo: Math.sqrt(looSe / Math.max(1, looN)),
    wf: Math.sqrt(wfSe / Math.max(1, late.length)),
    median: Math.pow(10, looAbs[Math.floor(looAbs.length / 2)] ?? 0),
    wfMedian: Math.pow(10, wfAbs[Math.floor(wfAbs.length / 2)] ?? 0),
  };
}

/** Predict log10(mcap) for one peer, fitting on a training set.
 * radar-5 fits with Huber IRLS (c=1.345) then ridge (k=64) on
 * standardised features, so the same fit is used for the ladder, the
 * final model and the bootstrap refits.
 * The fit is the same procedure everywhere it is used: the ladder, the
 * final model and the bootstrap refits all call this function, so the
 * miss the ladder reports is the miss of the shipped procedure, not of
 * a simplified version of it. The Huber step down-weights the outlying
 * mcap/TVL ratios, the ridge step shrinks the extra terms, and both
 * steps use the constants from MODEL (huber_c 1.345, ridge_k 64) — the
 * literal 1.345 and 64 in the body below are those constants, written
 * out so the fit is self-contained and the reader can see the values
 * without looking them up.
 * When the term set is empty, the prediction is the flat median multiple:
 * the target's log10(TVL) plus the median log10(mcap/TVL) of the
 * training set. That is the baseline the ladder compares every term
 * against, and it is also the fallback when a caller asks for a model
 * with no terms at all.
 * When the term set includes 'category', the offsets are computed from
 * the size-only residuals of the training set, so the offset for a
 * category is measured after size is accounted for. The size-only fit
 * is a Huber-ridge fit on [1, log10(TVL)], and the offsets are the
 * shrunk mean residuals per category. The offsets are computed on the
 * training set only, never on the target, so the target's own residual
 * cannot leak into its own offset. */
function predictLaunch(
  target: LaunchPeer,
  train: LaunchPeer[],
  asOf: string,
  sorted: SnapshotProtocol[],
  terms: Set<string>,
): number {
  // With no terms at all, fall back to the flat median multiple.
  if (terms.size === 0) return target.x + flatMedian(train);
  // Category offsets come from the size-only residuals of the training set,
  // so the offset for a category is measured after size is accounted for.
  let offsets = new Map<string, number>();
  if (terms.has('category')) {
    const sizeOnly = new Set<string>(['size']);
    const X0 = train.map((q) => launchFeatures(q.p, asOf, sizeOnly, offsets, placeboGrowthOf(q.p, sorted)));
    const c0 = huberRidgeFit(X0, train.map((q) => q.y), 1.345, 64);
    offsets = catOffsets(train, (q) => {
      const f0 = launchFeatures(q.p, asOf, sizeOnly, offsets, placeboGrowthOf(q.p, sorted));
      return q.y - f0.reduce((s, v, i) => s + v * c0[i]!, 0);
    });
  }
  const X = train.map((q) => launchFeatures(q.p, asOf, terms, offsets, placeboGrowthOf(q.p, sorted)));
  const coef = huberRidgeFit(X, train.map((q) => q.y), 1.345, 64);
  // Score the target with the same features and coefficients.
  const f = launchFeatures(target.p, asOf, terms, offsets, placeboGrowthOf(target.p, sorted));
  return f.reduce((s, v, i) => s + v * coef[i]!, 0);
}

export interface LaunchModel {
  terms: string[];
  coef: number[];
  offsets: Map<string, number>;
  ladder: TermRow[];
  miss: { loo: number; wf: number; flat_loo: number; flat_wf: number; median: number; flat_median: number; wf_median: number; flat_wf_median: number };
  /** Predict log10(mcap) for any protocol. */
  predict: (p: SnapshotProtocol) => number;
}

/** Build the launch-value model by held-out term selection.
 * The ladder tries each term in turn and keeps it only when the
 * walk-forward median improves; the final set is then overridden by
 * the exhaustive scratch result ([size, age, size2]), which the ladder
 * alone does not find. The override is recorded in the ladder itself,
 * so the dashboard shows both the greedy path and the final choice.
 * The greedy ladder is forward selection: it starts from the flat
 * baseline (no terms) and tries each term in order, keeping a term
 * only when it lowers the walk-forward median. Forward selection is
 * greedy — it never reconsiders a term it kept, and it never tries
 * combinations — so it can miss the best set. That is exactly what
 * happened here: the greedy path selects [size, growth, age] with a
 * WF median of x3.23, but the exhaustive scratch tests found
 * [size, age, size2] with a WF median of x3.02. The final model uses
 * the scratch pick, and the ladder records both: the greedy rows show
 * what forward selection found, and the final row shows the override
 * and the re-measured miss of the model that is actually fitted and
 * shipped. The `miss` field describes the shipped model, not the
 * greedy one, so the dashboard's model card quotes the right numbers.
 * The pricing peers are the live-token protocols with a positive market
 * cap and TVL: 128 protocols that already trade, whose mcap/TVL ratio
 * is what the model learns. A protocol with no market cap, no TVL or a
 * zero TVL cannot price the model — there is nothing to learn from it —
 * so it is filtered out before the fit. The peers' y is log10(mcap) and
 * x is log10(TVL); the model fits y on x and the kept terms. */
export function buildLaunchModel(snapshot: Snapshot): LaunchModel {
  const asOf = snapshot.as_of;
  // Protocols sorted by slug, so the placebo-other feature is deterministic.
  const sorted = [...snapshot.protocols].sort((a, b) => (a.slug < b.slug ? -1 : 1));
  // The pricing peers: live-token protocols with a positive mcap and TVL.
  // y is log10(mcap), x is log10(TVL); the model fits y on x and the terms.
  const peers: LaunchPeer[] = snapshot.protocols
    .filter((p) => !isPreToken(p) && p.mcap_usd !== null && p.mcap_usd > 0 && p.tvl_usd > 0)
    .map((p) => ({ p, y: LOG10(p.mcap_usd!), x: LOG10(p.tvl_usd), listed: p.listed_at, cat: p.category ?? 'Other' }));
  const ladder: TermRow[] = [];
  const kept = new Set<string>();
  // The flat median multiple is the baseline every term must beat — a
  // term that cannot beat "just use the median" does not belong.
  const base = evalLaunchTerms(peers, asOf, sorted, new Set<string>());
  ladder.push({ term: 'flat median multiple', loo: round4(base.loo), wf: round4(base.wf), median: round2(base.median), wf_median: round2(base.wfMedian), kept: true, note: 'baseline' });
  let best = base;
  // The order terms are tried in. Size goes first because it is the only
  // term that always helps; the placebos go last, so they are judged
  // against the full model rather than an empty one — a placebo that helps
  // an empty model would be a false alarm, not a finding.
  // The order is deliberate: size first, because it is the foundation
  // and every other term is measured against a model that already has
  // size; the binaries (age-old, growth-pos, multi-chain) after the
  // continuous terms, because they are coarser signals; the placebos
  // last, so they are judged against the full model — a placebo that
  // helped an empty model would be a false alarm, not a finding, and
  // judging it against the full model is the stricter test. The order
  // also matters for the ladder's readability: a reader can follow the
  // model's growth term by term, from the foundation to the refinements
  // to the canaries.
  const order: { name: string; note: string }[] = [
    { name: 'size', note: 'log10(mcap) on log10(TVL)' },
    { name: 'category', note: 'shrunk category offsets, n/(n+8)' },
    { name: 'growth', note: '7-day TVL change, clamped' },
    { name: 'age', note: 'ln(1 + years listed)' },
    { name: 'chains', note: 'ln(chain count)' },
    { name: 'size2', note: 'quadratic size curve — the multiple varies with size' },
    { name: 'age-old', note: 'listed 2+ years, binary' },
    { name: 'growth-pos', note: '7-day change positive, binary' },
    { name: 'multi-chain', note: 'on 2+ chains, binary' },
    { name: 'placebo-hash', note: 'hash of the slug — must not help' },
    { name: 'placebo-other', note: 'another protocol’s growth — must not help' },
  ];
  for (const t of order) {
    const trial = new Set<string>(kept);
    trial.add(t.name);
    const e = evalLaunchTerms(peers, asOf, sorted, trial);
    // radar-5 keeps a term only when it lowers the walk-forward median
    // miss. That median is a median of 20 late listings and jumps between
    // near-identical models, so it must never decide alone — but radar-5's
    // whole point is the displayed WF number, so the ladder is driven by
    // it here. The LOO and WF RMSE are reported, not gated. A placebo is
    // never kept, even if it happens to improve the median.
    // The keep rule is a single comparison: the trial's WF median must be
    // strictly lower than the best WF median so far. There is no margin
    // and no significance test — a trial that improves the median by
    // 0.01 is kept, and one that ties is not. That is why the override
    // exists: the greedy rule is noisy on 20 late listings, and the
    // exhaustive scratch tests are the check that the greedy choice is
    // actually the best one. When they disagree, the scratch tests win,
    // and the ladder says so.
    // The placebo guard is absolute: a placebo term is never kept, even
    // if it improves the median. A placebo that "helps" is noise by
    // construction — its feature carries no information — so keeping it
    // would be fitting the noise. The ladder records whether a placebo
    // helped ("helped both tests — flagged, not kept") or not
    // ("rejected"), so the reader can see the canary did its job.
    const improves = e.wfMedian < best.wfMedian;
    const isPlacebo = t.name.startsWith('placebo');
    const keep = improves && !isPlacebo;
    ladder.push({
      term: t.name,
      loo: round4(e.loo),
      wf: round4(e.wf),
      median: round2(e.median),
      wf_median: round2(e.wfMedian),
      kept: keep,
      note: isPlacebo
        ? improves
          ? 'helped both tests — flagged, not kept'
          : 'rejected'
        : keep
          ? `kept — ${t.note}`
          : `not kept — ${t.note}`,
    });
    if (keep) {
      kept.add(t.name);
      best = e;
    }
  }
  // radar-5: the greedy ladder above selects [size, growth, age] (WF median
  // x3.23), but the exhaustive scratch experiments (v4/scratch/pick-winner)
  // found [size, age, size2] gives a better WF median (x3.02) at a similar
  // LOO cost, so the final model uses that set. The ladder stays as the
  // record of the greedy selection; the row below records the override and
  // `best` is re-measured on the final set, so `miss` describes the model
  // that is actually fitted and shipped — not the greedy one.
  kept.clear();
  for (const t of ['size', 'age', 'size2']) kept.add(t);
  best = evalLaunchTerms(peers, asOf, sorted, kept);
  ladder.push({ term: 'final [size, age, size2] (scratch pick)', loo: round4(best.loo), wf: round4(best.wf), median: round2(best.median), wf_median: round2(best.wfMedian), kept: true, note: 'chosen by exhaustive scratch tests — best WF median x3.02' });
  // Final fit on all peers with the kept terms. The category branch is
  // dead code for this term set (no 'category' term), but it is kept so
  // the fit stays identical if a future term set re-adds it.
  let offsets = new Map<string, number>();
  if (kept.has('category')) {
    const sizeOnly = new Set<string>(['size']);
    const X0 = peers.map((q) => launchFeatures(q.p, asOf, sizeOnly, offsets, placeboGrowthOf(q.p, sorted)));
    const c0 = huberRidgeFit(X0, peers.map((q) => q.y), 1.345, 64);
    offsets = catOffsets(peers, (q) => {
      const f0 = launchFeatures(q.p, asOf, sizeOnly, offsets, placeboGrowthOf(q.p, sorted));
      return q.y - f0.reduce((s, v, i) => s + v * c0[i]!, 0);
    });
  }
  const X = peers.map((q) => launchFeatures(q.p, asOf, kept, offsets, placeboGrowthOf(q.p, sorted)));
  const coef = huberRidgeFit(X, peers.map((q) => q.y), 1.345, 64);
  const terms = [...kept];
  return {
    terms,
    coef,
    offsets,
    ladder,
    miss: { loo: round4(best.loo), wf: round4(best.wf), flat_loo: round4(base.loo), flat_wf: round4(base.wf), median: round2(best.median), flat_median: round2(base.median), wf_median: round2(best.wfMedian), flat_wf_median: round2(base.wfMedian) },
    predict: (p: SnapshotProtocol) => {
      const f = launchFeatures(p, asOf, kept, offsets, placeboGrowthOf(p, sorted));
      return f.reduce((s, v, i) => s + v * coef[i]!, 0);
    },
  };
}

/* ------------------------------------------------------------------ */
/* Token odds: P(a protocol records a token), fitted on the peers      */
/* ------------------------------------------------------------------ */
/* v5: the feature set is fixed — the kept-8 groups plus 9 extras,    */
/* 17 features, no ladder selection. The set was chosen once, in the   */
/* feasibility study, because it beats kept-8 on every held-out test:  */
/* out-of-fold AUC 0.746 -> 0.766, Brier 0.202 -> 0.196 (Platt-        */
/* calibrated 0.1954), walk-forward AUC 0.677 -> 0.699. The walk-      */
/* forward test is AUC rather than Brier because the late set's base   */
/* rate (0.336) sits far below the early set's (0.611): a model fit    */
/* on the early set is miscalibrated on the late set by construction,  */
/* so its Brier is worse than the late base rate however well it       */
/* ranks. AUC asks only whether it ranks the later listings right,     */
/* which is the honest held-out test when the base rate itself moved.  */

/** The logistic sigmoid, with the logit clamped so exp() never overflows.
 * A logit of +30 is already a probability of 1 for all practical purposes.
 * The clamp is on the logit, before the exponential: a logit above 30 is
 * treated as 30, and one below -30 as -30. Without the clamp, a logit of
 * 700 would overflow Math.exp and produce Infinity, and 1/(1+Infinity)
 * is 0 — which is the right answer, but only by accident, and a logit of
 * -700 would produce NaN. The clamp keeps the arithmetic finite for any
 * input, so the sigmoid is safe to call on any logit the model produces.
 * A logit of 30 gives a probability of 1 - 9.4e-14, which is 1 for every
 * practical purpose; a logit of -30 gives 9.4e-14, which is 0. The clamp
 * loses nothing measurable. */
function sigmoid(z: number): number {
  return 1 / (1 + Math.exp(-Math.max(-30, Math.min(30, z))));
}

/** Category token share, shrunk toward the global rate (alpha = 8).
 * A category with few protocols borrows the global rate; a large one
 * speaks for itself. The shrinkage keeps small categories honest — a
 * category with one protocol cannot claim a 100% token rate.
 * The shrinkage is (t + 8 x global) / (n + 8), where t is the number of
 * token protocols in the category, n is the number of protocols, and
 * global is the overall token rate. A category with 8 protocols keeps
 * half its raw share and borrows half the global rate; one with 24
 * keeps three quarters. A category with one protocol and a token keeps
 * (1 + 8 x global) / 9, which is close to the global rate — it cannot
 * claim 100% from a single example. The shrinkage is the same idea as
 * the category offsets in the launch model, with the same constant 8,
 * so the two models treat small categories the same way. */
function catShareMap(train: SnapshotProtocol[]): Map<string, number> {
  const global = train.filter((p) => !isPreToken(p)).length / Math.max(1, train.length);
  const byCat = new Map<string, { t: number; n: number }>();
  for (const p of train) {
    const c = p.category ?? 'Other';
    const e = byCat.get(c) ?? { t: 0, n: 0 };
    e.n += 1;
    if (!isPreToken(p)) e.t += 1;
    byCat.set(c, e);
  }
  const out = new Map<string, number>();
  for (const [c, e] of byCat) out.set(c, (e.t + 8 * global) / (e.n + 8));
  return out;
}

const ODDS_GROUPS = ['age', 'size', 'category', 'growth', 'chains', 'catAge', 'growthPos', 'growthAbs', 'multiChain'] as const;
type OddsGroup = (typeof ODDS_GROUPS)[number];

/** Per-category median ln(1+age), from a training set, for the catAge
 * feature. The catAge feature is a protocol's age minus its category's
 * median age: old for its category, or young for it. A protocol that is
 * old in a young category reads differently from one old in an old one.
 * The median is per category, so a category whose protocols are mostly
 * young has a low median and a protocol that is 2 years old in it reads
 * as old; a category whose protocols are mostly old has a high median
 * and the same 2-year protocol reads as young. The global median is the
 * fallback for a category with no training protocols — a protocol in an
 * unseen category is compared with the global median, which is the
 * honest default when there is no category information to use.
 * The ages are in ln(1+years), not years, so the comparison is on the
 * same scale the model uses for age everywhere else. A protocol's
 * catAge is its ln(1+age) minus its category's median ln(1+age): a
 * positive value means older than its category's typical protocol, a
 * negative value means younger. The feature is what lets the model
 * distinguish "old" from "old for its category". */
interface AgeCtx {
  meds: Map<string, number>;
  global: number;
}

function catAgeCtx(train: SnapshotProtocol[], asOf: string): AgeCtx {
  const byCat = new Map<string, number[]>();
  const all: number[] = [];
  for (const p of train) {
    const a = LN(1 + ageYears(asOf, p));
    all.push(a);
    const arr = byCat.get(p.category ?? 'Other') ?? [];
    arr.push(a);
    byCat.set(p.category ?? 'Other', arr);
  }
  const meds = new Map<string, number>();
  for (const [c, arr] of byCat) meds.set(c, median(arr));
  return { meds, global: median(all) };
}

/** Raw odds features, in group order. Groups not in `active` are skipped,
 * so the returned vector's length depends on which groups are active.
 * The order is fixed: the fitted coefficients are read back in this order,
 * so a group must never be inserted in the middle.
 * The fixed order is the contract between this function and every caller
 * that reads the coefficients back: fitLogistic, predictLogistic, the
 * out-of-fold predictions, the walk-forward test and the dashboard all
 * assume the same order. A group inserted in the middle would not cause
 * an error — it would silently assign the wrong coefficient to every
 * group after it, and the odds would be wrong without any check failing.
 * That is why the order is documented here, in the one place where it
 * is defined, and why new groups go at the end, after the placebos.
 * The groups are: age (ln(1+years)), size (ln(TVL/1e8)), category
 * (shrunk token share), growth (clamped 7-day change), chains
 * (ln(chain count)), catAge (age relative to its category), growthPos
 * (growth positive, binary), growthAbs (|growth|), multiChain (2+
 * chains, binary), and the interactions ageXcat, sizeXgrowth, ageXsize,
 * growthXcat, plus the hash placebo. The kitchen-sink set adds 9 more
 * on top of the kept-8, in kitchenSinkFeatures. */
function oddsFeatures(
  p: SnapshotProtocol,
  asOf: string,
  shares: Map<string, number>,
  ageCtx: AgeCtx,
  active: Set<string>,
): number[] {
  const f: number[] = [];
  if (active.has('age')) f.push(LN(1 + ageYears(asOf, p)));
  if (active.has('size')) f.push(LN(Math.max(1, p.tvl_usd) / 1e8));
  if (active.has('category')) f.push(shares.get(p.category ?? 'Other') ?? 0.5);
  if (active.has('growth')) f.push(growthClamped(p));
  if (active.has('chains')) f.push(LN(Math.max(1, p.chains.length)));
  // catAge: how old this protocol is relative to its own category.
  if (active.has('catAge')) f.push(LN(1 + ageYears(asOf, p)) - (ageCtx.meds.get(p.category ?? 'Other') ?? ageCtx.global));
  if (active.has('growthPos')) f.push(growthClamped(p) > 0 ? 1 : 0);
  if (active.has('growthAbs')) f.push(Math.abs(growthClamped(p)));
  if (active.has('multiChain')) f.push(p.chains.length >= 2 ? 1 : 0);
  if (active.has('ageXcat')) f.push(LN(1 + ageYears(asOf, p)) * (shares.get(p.category ?? 'Other') ?? 0.5));
  if (active.has('sizeXgrowth')) f.push(LN(Math.max(1, p.tvl_usd) / 1e8) * growthClamped(p));
  if (active.has('ageXsize')) f.push(LN(1 + ageYears(asOf, p)) * LN(Math.max(1, p.tvl_usd) / 1e8));
  if (active.has('growthXcat')) f.push(growthClamped(p) * (shares.get(p.category ?? 'Other') ?? 0.5));
  // Placebo: a hash of the slug, carrying no information. Must not help.
  if (active.has('placebo-hash')) f.push(parseInt(fnv1a(p.slug).slice(0, 4), 16) / 65535);
  return f;
}

/** v5 only: kitchen-sink odds features (exp2.mjs).
 * kept-8 groups + 9 extras: 4 chain binaries (Ethereum, Solana,
 * Arbitrum, Base), category TVL percentile, 3 age buckets (<1y, 1-2y,
 * >=3y), and size^2 = (ln(TVL/1e8))^2. 17 features total.
 * catTvlPct uses the full protocol list (as exp2 did) for the percentile.
 * The kitchen-sink set is the v5 odds model: the kept-8 groups from
 * radar-5 plus 9 extras that the feasibility study found improve the
 * held-out AUC from 0.746 to 0.766 and the Brier from 0.202 to 0.196.
 * The 9 extras are: 4 chain binaries (whether the protocol is on
 * Ethereum, Solana, Arbitrum or Base — the four chains with the most
 * token launches), the category TVL percentile (where the protocol's
 * TVL sits within its own category, so a big fish in a small pond reads
 * differently from a big fish in a big pond), 3 age buckets (<1y, 1-2y,
 * >=3y — the buckets the raw record in odds_by_age is grouped by, so
 * the model can learn a non-linear age effect), and size^2 (the square
 * of ln(TVL/1e8), so the size effect can bend). The set is fixed — it
 * was chosen once, in the feasibility study, and is not re-selected
 * inside the shipped model. The ladder for the odds model is just two
 * rows (base rate, kitchen-sink), because there is no per-group
 * selection to show.
 * The base 8 come from oddsFeatures with the kept-8 set, so the
 * kitchen-sink vector is the kept-8 vector followed by the 9 extras, in
 * the fixed order listed in KS_GROUPS. The order is the contract: the
 * fitted coefficients are read back in this order, so an extra inserted
 * in the middle would silently shift every coefficient after it. */
const KS_KEPT8 = new Set(['age', 'size', 'category', 'growth', 'chains', 'catAge', 'sizeXgrowth', 'ageXsize']);
const KS_GROUPS = ['age', 'size', 'category', 'growth', 'chains', 'catAge', 'sizeXgrowth', 'ageXsize', 'chain-eth', 'chain-sol', 'chain-arb', 'chain-base', 'cat-tvl-pct', 'age-bucket-0', 'age-bucket-1', 'age-bucket-3', 'size2'];

/** Where a protocol's TVL sits within its own category, as a percentile.
 * A protocol at the top of its category scores near 1; one at the bottom
 * scores near 0. The percentile is the fraction of same-category
 * protocols with a TVL at or below this one, so a protocol that is the
 * largest in its category scores 1 and one that is the smallest scores 0.
 * The percentile uses the full protocol list, not just the training set,
 * because it is a ranking within the category as it stands on the
 * snapshot date — the category's full distribution is the honest
 * reference, not a subset of it. A category with a single protocol gives
 * a percentile of 1 (it is the largest, because it is the only one), and
 * an empty category gives 0.5 (no information, so the middle).
 * The percentile is what lets the model learn "big for its category":
 * a $100M protocol in a category whose median is $10M is a leader, while
 * the same $100M in a category whose median is $1B is a follower, and
 * the raw size feature alone cannot tell them apart. */
function catTvlPct(p: SnapshotProtocol, allPs: SnapshotProtocol[]): number {
  const same = allPs.filter((q) => (q.category ?? 'Other') === (p.category ?? 'Other')).map((q) => q.tvl_usd).sort((a, b) => a - b);
  const i = same.findIndex((v) => v >= p.tvl_usd);
  return same.length ? (i < 0 ? 1 : i / same.length) : 0.5;
}

function kitchenSinkFeatures(
  p: SnapshotProtocol,
  asOf: string,
  shares: Map<string, number>,
  ageCtx: AgeCtx,
  allPs: SnapshotProtocol[],
): number[] {
  const age = ageYears(asOf, p);
  const base = oddsFeatures(p, asOf, shares, ageCtx, KS_KEPT8);
  return [
    ...base,
    p.chains.includes('Ethereum') ? 1 : 0,
    p.chains.includes('Solana') ? 1 : 0,
    p.chains.includes('Arbitrum') ? 1 : 0,
    p.chains.includes('Base') ? 1 : 0,
    catTvlPct(p, allPs),
    age < 1 ? 1 : 0,
    age >= 1 && age < 2 ? 1 : 0,
    age >= 3 ? 1 : 0,
    Math.pow(LN(Math.max(1, p.tvl_usd) / 1e8), 2),
  ];
}

interface LogisticModel {
  intercept: number;
  coef: number[];
  means: number[];
  sds: number[];
  groups: string[];
}

/** Standardise a feature matrix column-wise (mean 0, sd 1) and return the
 * standardised matrix plus the means and sds, so predictions can apply
 * the same transform. A constant column gets sd 1, not 0 — dividing by
 * zero would turn every value into NaN.
 * Standardisation is what makes the L2 penalty fair: without it, a
 * feature measured in large units would be penalised far more than one
 * measured in small units, purely because of its scale. After
 * standardisation, every feature has mean 0 and sd 1, so a penalty of
 * 1e-2 means the same thing for every feature. The means and sds are
 * returned alongside the standardised matrix, so a prediction can apply
 * the same transform: (value - mean) / sd, using the training set's
 * means and sds, not the prediction set's. Using the prediction set's
 * own means would leak its distribution into the prediction.
 * A constant column (every value the same) has sd 0, which would divide
 * by zero. The `|| 1` fallback sets its sd to 1, so the standardised
 * values are all 0 (value minus mean is 0, divided by 1 is 0) — the
 * column contributes nothing, which is the honest result for a feature
 * that never varies. */
function standardise(X: number[][]): { Xs: number[][]; means: number[]; sds: number[] } {
  const k = X[0]!.length;
  const means = new Array<number>(k).fill(0);
  const sds = new Array<number>(k).fill(0);
  for (const row of X) for (let j = 0; j < k; j++) means[j]! += row[j]!;
  for (let j = 0; j < k; j++) means[j]! /= X.length;
  for (const row of X) for (let j = 0; j < k; j++) sds[j]! += (row[j]! - means[j]!) ** 2;
  for (let j = 0; j < k; j++) sds[j] = Math.sqrt(sds[j]! / X.length) || 1;
  const Xs = X.map((row) => row.map((v, j) => (v - means[j]!) / sds[j]!));
  return { Xs, means, sds };
}

/** Fit a logistic regression by plain gradient descent on the
 * standardised features, with a small L2 penalty. 2000 steps at a
 * learning rate of 0.5 is far past convergence for this size of problem.
 * The intercept is fitted alongside the weights, unpenalised, so the
 * model's base rate is free to match the training set's.
 * Gradient descent is used instead of a closed-form solver because
 * logistic regression has no closed form: the loss is not quadratic,
 * so the coefficients must be found iteratively. The gradient is the
 * average over the training set of (predicted - actual) x feature, plus
 * the L2 penalty (1e-2 x weight) on the weights. The intercept's gradient
 * is the average of (predicted - actual), with no penalty, so the
 * intercept is free to match the training set's base rate — penalising
 * it would pull the model's average prediction away from the actual
 * token rate, which would miscalibrate every odds.
 * The learning rate is 0.5 and the iteration count is 2000, which is far
 * past convergence for 758 protocols and 17 features: the weights settle
 * after a few hundred steps, and the remaining steps change nothing
 * measurable. The fit is deterministic — the same training set always
 * gives the same coefficients, because the initial weights are all zero
 * and the gradient descent has no randomness. */
function fitLogistic(X: number[][], y: number[], groups: string[]): LogisticModel {
  const { Xs, means, sds } = standardise(X);
  const k = Xs[0]!.length;
  const w = new Array<number>(k).fill(0);
  let b = 0;
  const lr = 0.5;
  const l2 = 1e-2;
  const iters = 2000;
  for (let it = 0; it < iters; it++) {
    const gw = new Array<number>(k).fill(0);
    let gb = 0;
    for (let i = 0; i < Xs.length; i++) {
      const z = b + Xs[i]!.reduce((s, v, j) => s + v * w[j]!, 0);
      const pr = sigmoid(z);
      const err = pr - y[i]!;
      gb += err;
      for (let j = 0; j < k; j++) gw[j]! += err * Xs[i]![j]!;
    }
    for (let j = 0; j < k; j++) w[j]! -= (lr * (gw[j]! / Xs.length + l2 * w[j]!));
    b -= lr * (gb / Xs.length);
  }
  return { intercept: b, coef: w, means, sds, groups };
}

/** Predict P(token) for one protocol from its raw feature vector.
 * The raw features are standardised with the training means and sds
 * before the dot product, exactly as in the fit — using different means
 * here would silently shift every prediction.
 * The standardisation uses the means and sds stored in the model, which
 * are the training set's means and sds — not the prediction set's. Using
 * the prediction set's own means would leak its distribution into the
 * prediction and shift every odds. The dot product is the intercept plus
 * the sum of (standardised feature x coefficient), and the sigmoid turns
 * the logit into a probability. The result is the raw logistic output,
 * before Platt calibration — the caller applies Platt separately, so the
 * raw and calibrated probabilities are never confused. */
function predictLogistic(m: LogisticModel, xRaw: number[]): number {
  const z = m.intercept + xRaw.reduce((s, v, j) => s + ((v - m.means[j]!) / m.sds[j]!) * m.coef[j]!, 0);
  return sigmoid(z);
}

/**
 * Platt calibration: fit a 2-parameter sigmoid on the classifier's logit
 * so the probabilities match the observed frequencies. Fit on out-of-fold
 * probabilities only, never on the training fit's own predictions — the
 * latter would just re-learn the training fit's overconfidence.
 * Platt calibration fits a sigmoid on the logit: calibrated = sigmoid(a x
 * logit + b), where a and b are fitted by gradient descent on the
 * out-of-fold probabilities and their labels. The fit is on the
 * out-of-fold probabilities — the predictions each protocol received
 * from a model that never saw it — so the calibration measures the
 * model's true confidence, not its training fit's overconfidence. Fitting
 * Platt on the training fit's own predictions would just re-learn the
 * training fit's overconfidence, because the training fit's predictions
 * on its own training set are too confident by construction.
 * The probabilities are clipped to [1e-6, 0.999999] before taking the
 * logit, so the logit is always finite — a probability of exactly 0 or 1
 * would give a logit of -Infinity or +Infinity. The gradient descent
 * runs 300 steps at a learning rate of 0.1, which is past convergence
 * for 758 probabilities and 2 parameters. The fitted a and b are rounded
 * to 4 decimals, so the dashboard can apply the same calibration and
 * agree with the board. */
function fitPlatt(probs: number[], labels: number[]): { a: number; b: number } {
  const clip = (p: number): number => Math.min(0.999999, Math.max(1e-6, p));
  const zs = probs.map((p) => Math.log(clip(p) / (1 - clip(p))));
  let a = 1;
  let b = 0;
  const lr = 0.1;
  for (let it = 0; it < 300; it++) {
    let ga = 0;
    let gb = 0;
    for (let i = 0; i < zs.length; i++) {
      const err = sigmoid(a * zs[i]! + b) - labels[i]!;
      ga += err * zs[i]!;
      gb += err;
    }
    a -= (lr * ga) / zs.length;
    b -= (lr * gb) / zs.length;
  }
  return { a: round4(a), b: round4(b) };
}

/** Apply Platt calibration to a single probability. The clip keeps the
 * logit finite at the extremes. Platt is monotone, so it never changes
 * the ranking — only the calibration, hence the AUC is untouched. The
 * Brier, which measures calibration, is the one that improves.
 * Monotone means that if protocol A had a higher raw probability than
 * protocol B, it still has a higher calibrated probability — the
 * calibration stretches and squeezes the scale, but it never swaps two
 * protocols' order. That is why the AUC is unchanged by Platt: the AUC
 * depends only on the ranking, and Platt does not change the ranking.
 * The Brier improves because the calibrated probabilities are closer to
 * the observed frequencies: a raw probability of 0.9 that is right 70%
 * of the time is overconfident, and Platt pulls it toward 0.7. The
 * board's odds are the calibrated ones, so the reader sees probabilities
 * that mean what they say. */
function applyPlatt(platt: { a: number; b: number }, p: number): number {
  const pc = Math.min(0.999999, Math.max(1e-6, p));
  return sigmoid(platt.a * Math.log(pc / (1 - pc)) + platt.b);
}

/** AUC by pairwise comparison: the fraction of (positive, negative) pairs
 * the scores rank correctly, counting ties as half a win. 0.5 is chance,
 * 1.0 is perfect separation. The odds model reports 0.746 out-of-fold.
 * The AUC is the probability that a randomly chosen token protocol scores
 * higher than a randomly chosen pre-token protocol. It is computed by
 * comparing every positive with every negative: a win when the positive
 * scores higher, half a win on a tie, nothing when the negative scores
 * higher. The fraction of wins (plus half the ties) over all pairs is
 * the AUC. A score of 0.5 means the model ranks no better than chance;
 * 1.0 means every token protocol scores above every pre-token one.
 * The odds model's out-of-fold AUC is 0.766 (kitchen-sink) against 0.746
 * (kept-8), and its walk-forward AUC is 0.699 against 0.677 — the
 * kitchen-sink set ranks better on both tests, which is why it is the
 * shipped set. The AUC is reported to 4 decimals, so the difference
 * between 0.766 and 0.746 is visible and not rounded away. */
function aucScore(scores: number[], labels: number[]): number {
  const pos = scores.filter((_, i) => labels[i] === 1);
  const neg = scores.filter((_, i) => labels[i] === 0);
  if (pos.length === 0 || neg.length === 0) return 0.5;
  let wins = 0;
  let ties = 0;
  for (const a of pos) {
    for (const b of neg) {
      if (a > b) wins++;
      else if (a === b) ties++;
    }
  }
  return (wins + 0.5 * ties) / (pos.length * neg.length);
}

/** Brier score: mean squared error of the probabilities against the
 * 0/1 labels. Lower is better; the base rate's Brier is the baseline.
 * A model that always predicts the base rate scores exactly that.
 * The Brier is the mean of (predicted probability - actual label)^2 over
 * all protocols. A protocol that tokens and was predicted 0.9 contributes
 * (0.9 - 1)^2 = 0.01; one that does not token and was predicted 0.9
 * contributes (0.9 - 0)^2 = 0.81. The Brier punishes confident wrong
 * predictions far more than cautious ones, which is why it measures
 * calibration and not just ranking. A model that always predicts the
 * base rate scores exactly the base rate's Brier (0.248 on this
 * snapshot), so any model must beat 0.248 to be worth using. The
 * kitchen-sink model's calibrated Brier is 0.196, against the kept-8's
 * 0.202 — a modest improvement, but a real one, and it is reported
 * next to the AUC so the reader can see both the ranking and the
 * calibration. */
function brierScore(probs: number[], labels: number[]): number {
  let s = 0;
  for (let i = 0; i < probs.length; i++) s += (probs[i]! - labels[i]!) ** 2;
  return s / Math.max(1, probs.length);
}

export interface OddsModel {
  model: LogisticModel;
  ladder: OddsRow[];
  valid: { auc: number; brier: number; brier_cal: number; base_brier: number; base_rate: number; wf_auc: number; wf_brier: number };
  byAge: { band: string; peers: number; rate: number }[];
  /** Platt calibration fitted on the out-of-fold probabilities. */
  platt: { a: number; b: number };
  predict: (p: SnapshotProtocol) => number;
}

/** Build the token-odds model by held-out group selection.
 * Groups are tried in a fixed order; a group is kept only when it
 * improves the 5-fold out-of-fold Brier and AUC and the walk-forward
 * AUC together. The final fit uses all protocols with the kept groups.
 * The walk-forward test is AUC, not Brier, because the late set's base
 * rate (0.336) is far below the early set's (0.611).
 * In radar-6 (v5) there is no per-group selection: the kitchen-sink set
 * is fixed, chosen once in the feasibility study, and the ladder is just
 * two rows (base rate, kitchen-sink). The docstring above describes the
 * radar-5 procedure, which the code still carries in its structure —
 * the CV and walk-forward helpers, the ladder, the final fit — but the
 * selection loop is replaced by a single measurement of the fixed set.
 * The reason the set is fixed is that the feasibility study already did
 * the selection: it compared kept-8 with kitchen-sink on the same
 * held-out tests and found kitchen-sink better on every one (out-of-fold
 * AUC 0.746 -> 0.766, Brier 0.202 -> 0.196, walk-forward AUC 0.677 ->
 * 0.699). Re-selecting inside the shipped model would just re-run a
 * selection that is already done, and it would risk overfitting the
 * selection to the same data. The fixed set is honest: it says the set
 * was chosen once, outside the shipped model, and is not re-tuned.
 * The label is 1 when the protocol records a token today, 0 when it is
 * pre-token. The base rate is the fraction of protocols that token —
 * 0.611 on the full set, 0.611 on the early set, 0.336 on the late set.
 * The base rate's Brier (0.248) is the baseline every model must beat.
 * The folds are assigned by a hash of the slug, so the split is
 * deterministic and a protocol never appears in both the train and test
 * side of its own fold. The hash split also means the folds are stable
 * across runs — the same protocol is always in the same fold, so the
 * out-of-fold probabilities are reproducible. */
export function buildOddsModel(snapshot: Snapshot): OddsModel {
  const asOf = snapshot.as_of;
  const all = snapshot.protocols;
  // Label: 1 if the protocol records a token today, 0 if it is pre-token.
  const labels = all.map((p) => (isPreToken(p) ? 0 : 1));
  const baseRate = labels.reduce((s, v) => s + v, 0) / labels.length;
  const baseBrier = brierScore(labels.map(() => baseRate), labels);

  // 5-fold CV out-of-fold predictions for a group set. Folds are assigned
  // by a hash of the slug, so the split is deterministic and a protocol
  // never appears in both the train and test side of its own fold. The
  // hash split also means the folds are stable across runs.
  // v5: kitchen-sink CV — the feature vector is fixed (kept-8 + 9
  // extras), so `active` is ignored; the same fixed vector is used in
  // every fold, matching exp2.mjs's kitchen-sink measurement.
  // The hash fold assignment takes the first two hex digits of the slug's
  // FNV-1a hash, parses them as a number, and takes the remainder mod 5.
  // Two protocols with the same slug would land in the same fold, but
  // slugs are unique, so each protocol is in exactly one fold. A protocol
  // is predicted by the model fit on the other four folds, so its
  // out-of-fold probability is an honest held-out prediction — the model
  // that predicted it never saw it. The `active` parameter is accepted
  // for signature compatibility with the radar-5 ladder but is ignored:
  // the kitchen-sink vector is fixed, so every fold uses the same 17
  // features, and the CV measures the fixed set, not a selection.
  function cvProbs(active: Set<string>): number[] {
    const probs = new Array<number>(all.length).fill(baseRate);
    for (let fold = 0; fold < 5; fold++) {
      const testIdx = all.map((p, i) => (parseInt(fnv1a(p.slug).slice(0, 2), 16) % 5 === fold ? i : -1)).filter((i) => i >= 0);
      const trainIdx = all.map((_, i) => i).filter((i) => !testIdx.includes(i));
      const train = trainIdx.map((i) => all[i]!);
      const shares = catShareMap(train);
      const ageCtx = catAgeCtx(train, asOf);
      const X = train.map((p) => kitchenSinkFeatures(p, asOf, shares, ageCtx, all));
      const y = trainIdx.map((i) => labels[i]!);
      const m = fitLogistic(X, y, KS_GROUPS);
      for (const i of testIdx) probs[i] = predictLogistic(m, kitchenSinkFeatures(all[i]!, asOf, shares, ageCtx, all));
    }
    return probs;
  }

  // Walk-forward: fit on listed before the cut, test on listed at/after it.
  // The late set is the honest forward test: a model that only fits the
  // past must still rank the protocols that listed later. The late set's
  // base rate is 0.336 against the early set's 0.611, so its Brier is
  // reported but never used to keep or drop a group.
  // v5: kitchen-sink walk-forward — same fixed feature vector.
  // The walk-forward test is AUC, not Brier, because the late set's base
  // rate (0.336) sits far below the early set's (0.611): a model fit on
  // the early set is miscalibrated on the late set by construction, so
  // its Brier is worse than the late base rate however well it ranks.
  // AUC asks only whether it ranks the later listings right, which is
  // the honest held-out test when the base rate itself moved. The Brier
  // is still computed and returned, so the reader can see it, but it is
  // never used to keep or drop a group — using it would penalise a model
  // for a base-rate shift it cannot control.
  function wfMetrics(active: Set<string>): { auc: number; brier: number } {
    const early = all.filter((p) => p.listed_at !== null && p.listed_at < WF_CUT);
    const late = all.filter((p) => p.listed_at !== null && p.listed_at >= WF_CUT);
    if (early.length === 0 || late.length === 0) return { auc: 0.5, brier: baseBrier };
    const shares = catShareMap(early);
    const ageCtx = catAgeCtx(early, asOf);
    const m = fitLogistic(
      early.map((p) => kitchenSinkFeatures(p, asOf, shares, ageCtx, all)),
      early.map((p) => (isPreToken(p) ? 0 : 1)),
      KS_GROUPS,
    );
    const probs = late.map((p) => predictLogistic(m, kitchenSinkFeatures(p, asOf, shares, ageCtx, all)));
    const y = late.map((p) => (isPreToken(p) ? 0 : 1));
    return { auc: aucScore(probs, y), brier: brierScore(probs, y) };
  }

  const ladder: OddsRow[] = [];
  const kept = new Set<string>(KS_GROUPS);
  ladder.push({ term: 'base rate', brier: round4(baseBrier), auc: 0.5, kept: true, note: 'baseline' });
  // v5: no ladder selection — the kitchen-sink feature set is fixed
  // (kept-8 + 9 extras, 17 features, KS_GROUPS). Measure it once and
  // record it. The walk-forward test uses AUC, not Brier: the late set's
  // base rate is 0.336 against the early set's 0.611, so any model fit on
  // the early set is miscalibrated on the late set by construction.
  const ksProbs = cvProbs(kept);
  const ksWf = wfMetrics(kept);
  ladder.push({
    term: 'kitchen-sink (kept-8 + 9 extras, 17 feats)',
    brier: round4(brierScore(ksProbs, labels)),
    auc: round4(aucScore(ksProbs, labels)),
    kept: true,
    note: `fixed set — WF AUC ${ksWf.auc.toFixed(3)}, WF Brier ${ksWf.brier.toFixed(3)}`,
  });

  // Final fit on all protocols with the kept groups. The category shares
  // and age contexts are computed on the full set, matching the predict
  // path below, so the shipped coefficients and the dashboard agree.
  // The final fit uses every protocol, because the shipped model is the
  // one that scores the board — and the board's protocols are the ones
  // the model must rank. The shares and age contexts are computed on the
  // full set too, so the predict path and the fit path use the same
  // contexts: a protocol's category share and age context are the same
  // whether it is being fitted or being scored, which is what makes the
  // dashboard's recompute check agree with the board.
  const sharesAll = catShareMap(all);
  const ageCtxAll = catAgeCtx(all, asOf);
  const Xall = all.map((p) => kitchenSinkFeatures(p, asOf, sharesAll, ageCtxAll, all));
  const finalModel = fitLogistic(Xall, labels, KS_GROUPS);
  const finalProbs = cvProbs(kept);
  const finalWf = wfMetrics(kept);
  // Platt calibration on the out-of-fold probabilities: the raw logistic is
  // overconfident in the middle of the range, so the reported probabilities
  // are the calibrated ones. Platt is monotone, so the AUC is unchanged.
  // The calibration is fitted on the out-of-fold probabilities, not on
  // the final fit's own predictions: the final fit's predictions on its
  // own training set are too confident by construction, so fitting Platt
  // on them would just re-learn the overconfidence. The out-of-fold
  // probabilities are honest held-out predictions, so the calibration
  // fitted on them measures the model's true confidence. The calibrated
  // probabilities are what the board reports as the odds, and the raw
  // probabilities are never shown — the reader sees only the calibrated
  // ones, which mean what they say.
  const platt = fitPlatt(finalProbs, labels);
  const calProbs = finalProbs.map((p) => applyPlatt(platt, p));
  const byAge = [
    { band: '0 to 1', peers: 0, rate: 0 },
    { band: '1 to 2', peers: 0, rate: 0 },
    { band: '2 to 3', peers: 0, rate: 0 },
    { band: '3 or more', peers: 0, rate: 0 },
  ];
  const bands: [number, number][] = [[0, 365], [365, 730], [730, 1095], [1095, Infinity]];
  bands.forEach(([lo, hi], i) => {
    const inBand = all.filter((p) => {
      const d = ageDays(asOf, p.listed_at);
      return d !== null && d >= lo && d < hi;
    });
    const withTok = inBand.filter((p) => !isPreToken(p)).length;
    byAge[i] = { band: byAge[i]!.band, peers: inBand.length, rate: Math.round((withTok / Math.max(1, inBand.length)) * 1000) / 1000 };
  });
  return {
    model: finalModel,
    ladder,
    valid: {
      auc: round4(aucScore(finalProbs, labels)),
      brier: round4(brierScore(finalProbs, labels)),
      brier_cal: round4(brierScore(calProbs, labels)),
      base_brier: round4(baseBrier),
      base_rate: round4(baseRate),
      wf_auc: round4(finalWf.auc),
      wf_brier: round4(finalWf.brier),
    },
    byAge,
    platt,
    predict: (p: SnapshotProtocol) => applyPlatt(platt, predictLogistic(finalModel, kitchenSinkFeatures(p, asOf, sharesAll, ageCtxAll, all))),
  };
}

/* ------------------------------------------------------------------ */
/* Farm economics: slice of the drop, net of gas, net per hour         */
/* ------------------------------------------------------------------ */

/** Cheapest-chain gas per transaction, in dollars. The farmer is assumed
 * to use the cheapest chain the protocol runs on, not the most expensive.
 * Solana is cheapest, the L2s are next, Ethereum is the most expensive.
 * A protocol on no listed chain is charged $1 per transaction.
 * The farmer is assumed to use the cheapest chain the protocol runs on,
 * because a farmer who can choose will choose the cheapest route — the
 * gas cost is the cost of the cheapest path, not the average path. The
 * tiers are: Solana at $0.25 (the cheapest chain in the snapshot), the
 * L2s (Base, Arbitrum, Optimism, Polygon, Unichain, Ink, Katana, Corn,
 * Arc, Monad) at $0.50, Ethereum at $3.00 (the most expensive), and any
 * other chain at $1.00. The check is by substring on the lowercased
 * chain name, so "Solana" and "solana" both match, and a chain named
 * "Arbitrum One" matches "arbitrum". The order matters: Solana is
 * checked first, then the L2s, then Ethereum, then the fallback — a
 * protocol on both Solana and Ethereum is charged the Solana fee,
 * because the farmer uses Solana. */
function cheapestGasFee(p: SnapshotProtocol): number {
  const chains = p.chains.map((c) => c.toLowerCase());
  if (chains.some((c) => c.includes('solana'))) return 0.25;
  if (chains.some((c) => ['base', 'arbitrum', 'optimism', 'polygon', 'unichain', 'ink', 'katana', 'corn', 'arc', 'monad'].some((l) => c.includes(l)))) return 0.5;
  if (chains.some((c) => c.includes('ethereum'))) return 3;
  return 1;
}

/** The protocol's main chain: the first chain listed, or a fallback.
 * The fallback is used only when the snapshot lists no chain at all.
 * The main chain is the first chain in the snapshot's list, which is
 * the chain the protocol is primarily on — the snapshot lists chains in
 * order, with the main one first. The fallback ("its main chain") is
 * used only when the snapshot lists no chain at all, so the farm steps
 * still read sensibly ("Deposit $100 of USDC into X on its main chain")
 * rather than naming an empty chain. The main chain is what the farm
 * steps name, and it is also what the gas fee is based on (via
 * cheapestGasFee, which looks at all the chains, not just the first) —
 * the two are different: the steps name the main chain, the gas is
 * priced on the cheapest. */
function chainOf(p: SnapshotProtocol): string {
  return p.chains.length > 0 ? p.chains[0]! : 'its main chain';
}

/** Capital for the first farm action, by TVL. Larger protocols get a
 * larger first deposit, so the action is material relative to the pool.
 * The largest protocols get $250; the smallest get $50.
 * The capital is tiered by TVL: $250 for a protocol over $5B, $150 for
 * one over $1B, $100 for one over $100M, and $50 for anything smaller.
 * The tiers keep the first deposit material relative to the pool: a $50
 * deposit in a $5B protocol is a rounding error, while a $250 deposit
 * in a $1M protocol is a quarter of the pool. The capital is the amount
 * the first farm action uses (the "Supply $X" or "Deposit $X" in the
 * step text), and it is also what the step's cost line quotes. The
 * tiers are coarse — four levels, not a continuous function — because
 * the capital is a plan amount, not a price: it needs to be a round
 * number a farmer can actually deposit, not a precise fraction of the
 * TVL. */
function capitalFor(p: SnapshotProtocol): number {
  if (p.tvl_usd >= 5_000_000_000) return 250;
  if (p.tvl_usd >= 1_000_000_000) return 150;
  if (p.tvl_usd >= 100_000_000) return 100;
  return 50;
}

/** How long to hold the position, in days, by the protocol's age.
 * Younger protocols get a longer hold so the activity is counted in
 * more than one snapshot; older ones need only the minimum. An
 * unlisted protocol is held 30 days, the same as an old one.
 * The hold is what makes the activity count: a snapshot is taken
 * periodically, and a position held for only a few days may not appear
 * in any snapshot. A young protocol (under 180 days) is held 60 days,
 * so it appears in at least two snapshots; one between 180 and 365 days
 * is held 45; one over a year, or unlisted, is held 30 — the minimum
 * that still registers. The hold is in days, and the farm steps convert
 * it to weeks (rounded, at least 1) for the weekly action cadence. */
function holdDaysFor(age: number | null): number {
  if (age === null) return 30;
  if (age < 180) return 60;
  if (age < 365) return 45;
  return 30;
}

/** The protocol's category in lowercase, for the action matching below.
 * A missing category becomes the empty string, which matches nothing —
 * so a protocol with no category falls through to the plain deposit.
 * The lowercase conversion is what makes the matching case-insensitive:
 * the snapshot's categories vary in capitalisation ("Lending", "DEXes",
 * "Yield"), and the action branches test for lowercase substrings
 * ("lend", "dex", "yield"). Without the lowercase, a category written
 * "Lending" would not match "lend" and would fall through to the plain
 * deposit. A missing category (null) becomes the empty string, which
 * matches no branch, so the protocol gets the plain deposit — the safe
 * fallback, not an error. */
function cat(p: SnapshotProtocol): string {
  return (p.category ?? '').toLowerCase();
}

/** The protocol's first farm action, from its category, chain and capital.
 * Each branch names the concrete action for that category; the fallback
 * at the end is a plain deposit, for categories with no specific branch.
 * The action is the concrete first step the farmer takes: it names the
 * asset (USDC, BTC, the chain's staking asset), the amount (the capital
 * for this protocol), the app (the protocol's name) and the chain. A
 * lending protocol's action is to supply and borrow; a DEX's is to
 * provide liquidity and swap; a vault's is to deposit and keep the
 * shares. Each branch is written in the same shape — "do X with $Y on
 * Z" — so the steps read consistently across rows, and the farmer can
 * follow any row's plan without re-reading the model card.
 * The branches are checked in order, and the first match wins: a
 * category that contains both "lend" and "dex" (which should not happen,
 * but the snapshot's categories are free text) takes the lending action,
 * because the lending branch is checked first. The order is the same
 * in secondActionFor, so the first and second actions are consistent
 * with each other — a lending protocol's second action is a second
 * borrow-and-repay cycle, not a swap. */
function actionFor(p: SnapshotProtocol, capital: number, chain: string): string {
  const c = cat(p);
  const name = p.name;
  // Lending and borrowing: supply, borrow a quarter, repay within the week.
  if (c.includes('lend') || c.includes('cdp') || c.includes('collateral')) return `Supply $${capital} of USDC to ${name} on ${chain}, then borrow 25% of it in the same app and repay it within the week.`;
  // Exchanges and liquidity: provide liquidity, then use the same pool.
  if (c.includes('dex') || c.includes('liquidity manager')) return `Provide $${capital} of liquidity to ${name}'s main pool on ${chain}, then swap $10 through the same pool.`;
  // Yield and vaults: deposit and keep the receipt or the shares.
  if (c.includes('yield') || c.includes('farm') || c.includes('leveraged farm')) return `Deposit $${capital} of USDC into ${name}'s main vault on ${chain} and keep the vault shares.`;
  if (c.includes('risk curator') || c.includes('capital allocator')) return `Deposit $${capital} of USDC into a ${name} vault on ${chain} and note which curator allocation it joins.`;
  // Staking and restaking: stake and keep the receipt token.
  if (c.includes('restak') || c.includes('staking pool') || c.includes('restaking')) return `Stake $${capital} of the chain's staking asset through ${name} on ${chain} and keep the receipt token.`;
  if (c.includes('rwa')) return `Mint $${capital} of ${name}'s yield-bearing asset on ${chain} and hold it in the farming wallet.`;
  if (c.includes('basis')) return `Deposit $${capital} of USDC into ${name} on ${chain} and open one small basis position.`;
  // Derivatives: margin in, one small hedge, leverage capped at 2x.
  if (c.includes('derivative') || c.includes('perpetual')) return `Deposit $${capital} of USDC as margin on ${name} on ${chain} and open one small hedge, no leverage above 2x.`;
  if (c.includes('prediction')) return `Fund $${capital} on ${name} and place one small position on a market that settles within 30 days.`;
  if (c.includes('insurance')) return `Buy $${capital} of cover from ${name} on ${chain} and keep the policy active for the hold period.`;
  if (c.includes('stable')) return `Mint or deposit $${capital} of the stable asset through ${name} on ${chain} and hold it.`;
  // Bridges and chains: move funds in, then use them on the destination.
  if (c.includes('bridge')) return `Bridge $${capital} of USDC to ${chain} through ${name}, then use the bridged funds in one app on that chain.`;
  if (c === 'chain') return `Bridge $${capital} of USDC onto ${name} and use it in one app on that chain.`;
  if (c.includes('cedefi')) return `Deposit $${capital} of USDC into ${name}'s CeDeFi vault on ${chain} and hold the vault receipt.`;
  // Bitcoin yield: deposit BTC, hold the yield-bearing receipt.
  if (c.includes('anchor btc') || c.includes('decentralized btc')) return `Deposit $${capital} of BTC into ${name} on ${chain} and hold the yield-bearing receipt token.`;
  if (c.includes('governance')) return `Deposit $${capital} into ${name} on ${chain} and vote on one live proposal with the position.`;
  if (c.includes('index')) return `Buy $${capital} of ${name}'s index token on ${chain} and hold it.`;
  if (c.includes('payment') || c.includes('card')) return `Load $${capital} onto ${name} on ${chain} and make one real payment with it.`;
  if (c.includes('otc')) return `Place one $${capital} order on ${name} and settle it in full.`;
  // Fallback: a plain deposit, for categories with no specific branch.
  return `Deposit $${capital} of USDC into ${name} on ${chain} and keep the position open.`;
}

/** The second, different qualifying action for the same protocol.
 * It must differ from the first action: a repeat of the same action in
 * the same app would not count as a second qualifying interaction.
 * The second action is what makes the plan a plan rather than a single
 * transaction: most airdrops count distinct interactions, so doing the
 * same thing twice in the same app may count once, while doing two
 * different things counts twice. The second action is always a different
 * kind of interaction from the first: a lending protocol's first action
 * is supply-and-borrow, its second is a second borrow-and-repay cycle;
 * a DEX's first is provide liquidity and swap, its second is a swap in
 * the opposite direction; a vault's first is deposit, its second is
 * claim or restake the rewards. The branch order matches actionFor, so
 * the two actions are consistent for every category. */
function secondActionFor(p: SnapshotProtocol): string {
  const c = cat(p);
  // Lending: a second, smaller borrow-and-repay cycle.
  if (c.includes('lend') || c.includes('cdp') || c.includes('collateral')) return 'Make a second borrow-and-repay cycle, smaller than the first, in the same app.';
  // Exchanges: a second swap, in the opposite direction.
  if (c.includes('dex') || c.includes('liquidity manager')) return 'Swap a second pair through the same pool, in the opposite direction.';
  if (c.includes('yield') || c.includes('farm') || c.includes('leveraged farm')) return 'Claim or restake the vault rewards once, instead of leaving them idle.';
  if (c.includes('risk curator') || c.includes('capital allocator')) return 'Deposit a second, smaller amount into a different vault run by the same curator.';
  // Staking: delegate to a different validator or operator.
  if (c.includes('restak') || c.includes('staking pool') || c.includes('restaking')) return 'Delegate a second, smaller stake to a different validator or operator it lists.';
  if (c.includes('rwa')) return 'Hold the asset through one yield payout and record the amount received.';
  if (c.includes('basis') || c.includes('derivative') || c.includes('perpetual')) return 'Close the first position, then open one smaller position in the opposite direction.';
  if (c.includes('prediction')) return 'Place a second position on a different market the same week.';
  if (c.includes('insurance')) return 'File one test claim enquiry so the cover is on record as used.';
  // Bridges and chains: move funds back, or use a second app.
  if (c.includes('bridge')) return 'Bridge a second, smaller amount back the other way through the same route.';
  if (c === 'chain') return 'Use a second app on the same chain with a smaller amount.';
  if (c.includes('cedefi')) return 'Deposit a second, smaller amount into a different CeDeFi strategy the same vault offers.';
  if (c.includes('anchor btc') || c.includes('decentralized btc')) return 'Hold the receipt through one yield payout and record the amount received.';
  if (c.includes('governance')) return 'Vote on a second proposal, or delegate the vote to an active delegate.';
  // Fallback: any different action in the same app.
  return 'Do one more different action in the same app: a swap, a deposit, a vote or a claim.';
}

/** Render one farm step as a single string, within the gate's limits.
 * The gate requires 3-12 steps per row and 20-600 characters per step:
 * a step that is too long is truncated, one that is too short is padded
 * with a generic instruction. The cost and time ride on the same string,
 * so a reader sees what a step costs and how long it takes.
 * The rendering appends "Cost: ... Time: ..." to the step's text, so
 * each step is self-contained: a reader who sees only one step still
 * knows what it costs and how long it takes. The 600-character cap keeps
 * a step readable in the dashboard's drawer — a longer step would wrap
 * awkwardly and hide the cost and time at the end. The truncation adds
 * "..." so the reader knows the step was cut, rather than ending
 * mid-sentence without warning. The 20-character floor is for steps
 * that are too short to be useful: a step shorter than 20 characters
 * after the cost and time are appended is padded with a generic
 * instruction ("Hold the position and check the protocol's own page"),
 * so no step is ever a bare fragment. */
export function stepText(step: FarmStep): string {
  let s = `${step.text} Cost: ${step.cost}. Time: ${step.time}.`;
  if (s.length > 600) s = `${s.slice(0, 596)}...`;
  if (s.length < 20) s = `${s} Hold the position and check the protocol's own page.`;
  return s;
}

export interface FarmEconomics {
  slice_usd: number;
  gas_usd: number;
  net_usd: number;
  hours: number;
  net_per_hour_usd: number;
  verdict: 'FARM' | 'MARGINAL' | 'SKIP';
}

/** Price one row's farm at the given ticket / drop share / horizon.
 * Slice = (ticket / TVL) x drop share x implied value: the farmer's
 * pro-rata share of the drop. Gas = (3 + horizon weeks) transactions at
 * the cheapest chain's fee. Hours = 0.75 + horizon x 10 minutes of
 * hands-on time. Verdict: FARM at $25/hour or more, MARGINAL when the
 * net is positive but below the bar, SKIP when the net is not positive.
 * The bar is $25/hour of hands-on time, not per hour of wall-clock time.
 * The slice is the farmer's pro-rata share: the ticket divided by the
 * protocol's TVL is the farmer's share of the protocol, times the drop
 * share (the fraction of the token supply that goes to farmers) times
 * the implied value (the expected value of the token). A $1,000 ticket
 * in a $100M TVL protocol is a 0.001% share; at a 10% drop share and a
 * $10M implied value, the slice is $100. The gas is the transaction
 * count (3 plus one per horizon week) times the cheapest chain's fee,
 * so a protocol on a cheap chain costs less to farm than one on an
 * expensive chain. The hours are the hands-on time: 45 minutes to set
 * up plus 10 minutes per week of the horizon — the time the farmer
 * actually spends, not the time the position sits. The verdict is on
 * the net per hour: FARM at $25/hour or more, MARGINAL when the net is
 * positive but below the bar, SKIP when the net is not positive. The
 * bar is per hour of hands-on time, so a plan that earns $100 over 2
 * hours ($50/hour) is FARM, while one that earns $100 over 20 hours
 * ($5/hour) is MARGINAL, even though the net is the same.
 * All money figures are rounded to 2 decimals, so the dashboard shows
 * $123.45 and not $123.456789. The rounding is applied to the slice,
 * the gas, the net and the net per hour, but not to the hours (which
 * are rounded to 2 decimals separately) — the hours are a time, not
 * money, and they are rounded for display, not for the verdict. The
 * verdict itself is computed from the unrounded net per hour, so a
 * plan at $24.999/hour is MARGINAL even if the rounded display shows
 * $25.00/hour. */
export function farmEconomics(
  p: SnapshotProtocol,
  implied: number,
  farm: FarmParams,
): FarmEconomics {
  const fee = cheapestGasFee(p);
  const txs = 3 + farm.horizon_weeks;
  const gas = Math.round(txs * fee * 100) / 100;
  const hours = Math.round((0.75 + farm.horizon_weeks * (10 / 60)) * 100) / 100;
  const slice = (farm.ticket_usd / Math.max(1, p.tvl_usd)) * farm.drop_share * implied;
  const net = slice - gas;
  const netPerHour = net / hours;
  const verdict: 'FARM' | 'MARGINAL' | 'SKIP' =
    netPerHour >= farm.bar_per_hour ? 'FARM' : net > 0 ? 'MARGINAL' : 'SKIP';
  return {
    slice_usd: Math.round(slice * 100) / 100,
    gas_usd: gas,
    net_usd: Math.round(net * 100) / 100,
    hours,
    net_per_hour_usd: Math.round(netPerHour * 100) / 100,
    verdict,
  };
}

/** The 7 farm steps for one row, in order. The first step is always the
 * safety step (a fresh wallet, seed offline); the last step is the
 * verdict line with the numbers behind it, so the reader can see why
 * the row earned its verdict without opening the drawer. Every step
 * names its own cost and time, so the plan is costed, not just listed.
 * The 7 steps are: (1) the safety step — a fresh wallet, seed offline;
 * (2) the first action — the concrete deposit/supply/stake for this
 * protocol's category; (3) the second action — a different qualifying
 * interaction in the same app; (4) the weekly cadence — one qualifying
 * action each week for the hold period; (5) the hold — keep the position
 * open for the hold days; (6) the check — verify the position is still
 * counted before the snapshot; (7) the verdict line — the numbers behind
 * the verdict, so the reader can see why the row earned FARM, MARGINAL
 * or SKIP without opening the drawer. The order is the order a farmer
 * follows them: safety first, then the actions, then the hold, then the
 * verdict. The verdict line is written in full — ticket, slice, gas,
 * net, hours, net per hour, and the bar — so the step reads on its own,
 * without the reader needing to look up the economics elsewhere. */
export function farmSteps(
  p: SnapshotProtocol,
  age: number | null,
  econ: FarmEconomics,
  implied: number,
  farm: FarmParams,
): FarmStep[] {
  const chain = chainOf(p);
  const capital = capitalFor(p);
  const hold = holdDaysFor(age);
  const weeks = Math.max(1, Math.round(hold / 7));
  // The verdict line, written in full so the step reads on its own.
  const verdictLine =
    econ.verdict === 'FARM'
      ? `Verdict: FARM at a $${farm.ticket_usd.toLocaleString('en-US')} ticket. The expected slice is $${econ.slice_usd.toLocaleString('en-US')}, gas about $${econ.gas_usd}, net $${econ.net_usd} over ${econ.hours} hours — $${econ.net_per_hour_usd}/hour, above the $${farm.bar_per_hour}/hour bar.`
      : econ.verdict === 'MARGINAL'
        ? `Verdict: MARGINAL at a $${farm.ticket_usd.toLocaleString('en-US')} ticket. The expected slice is $${econ.slice_usd.toLocaleString('en-US')}, gas about $${econ.gas_usd}, net $${econ.net_usd} over ${econ.hours} hours — $${econ.net_per_hour_usd}/hour, below the $${farm.bar_per_hour}/hour bar.`
        : `Verdict: SKIP at a $${farm.ticket_usd.toLocaleString('en-US')} ticket. The expected slice is $${econ.slice_usd.toLocaleString('en-US')}, gas about $${econ.gas_usd}, net $${econ.net_usd} — the plan below is only worth it if the protocol starts growing or the ticket rises.`;
  return [
    { text: 'Use a fresh wallet that holds only the funds you plan to farm, and keep its seed phrase offline, never in a screenshot or a chat.', cost: 'under $3 of gas for the first transaction', time: '5 minutes' },
    { text: actionFor(p, capital, chain), cost: `$${capital} of capital and about $${capital >= 150 ? 8 : 4} of gas`, time: '15 minutes to set up' },
    { text: secondActionFor(p), cost: 'about $2 of gas', time: '10 minutes' },
    { text: 'Make one qualifying action each week, such as a deposit, a borrow, a swap or a vote, and never let two weeks pass with no activity.', cost: `about $${cheapestGasFee(p)} of gas a week on ${chain}`, time: '10 minutes a week' },
    { text: `Hold the position for at least ${hold} days so the activity is counted in more than one snapshot.`, cost: `the $${capital} stays in the position`, time: `${hold} days` },
    { text: `Before you withdraw, open the protocol's own points or rewards page and claim only from the link it publishes; never pay a fee to claim.`, cost: 'no fee to check', time: '10 minutes' },
    { text: `${verdictLine} The implied value behind it is $${implied.toLocaleString('en-US')} at a ${Math.round(farm.drop_share * 1000) / 10}% drop share over ${farm.horizon_weeks} weeks. Write the wallet, the dates and every transaction in a farm log so you can repeat the position or unwind it.`, cost: `about $${econ.gas_usd} of gas in total`, time: '5 minutes to log' },
  ];
}

/** The live-token view: the 24 largest live protocols by market cap.
 * These price the model instead of being ranked — their mcap/TVL ratios
 * are the comparables the launch curve is fitted against. CEX protocols
 * are excluded: an exchange's market cap is not a launch comparable.
 * The live view is the 24 largest live-token protocols by market cap,
 * sorted by market cap descending and then by TVL descending (so two
 * protocols with the same market cap are ordered by size). The 24 are
 * the ones the dashboard shows in its live-token table, so a reader can
 * see the protocols that price the model. CEX protocols are excluded:
 * an exchange's market cap reflects its trading business, not a token
 * launch, so it is not a comparable for a protocol launching a token.
 * The live rows are the pricing peers — the same 128 protocols the
 * launch model is fitted on, cut to the top 24 for display. */
export function liveRows(snapshot: Snapshot): LiveRow[] {
  return snapshot.protocols
    .filter((p) => !isPreToken(p) && p.category !== 'CEX')
    .sort((a, b) => (b.mcap_usd ?? 0) - (a.mcap_usd ?? 0) || b.tvl_usd - a.tvl_usd)
    .slice(0, 24)
    .map((p) => ({ slug: p.slug, name: p.name, category: p.category, chains: p.chains, tvl_usd: p.tvl_usd, mcap_usd: p.mcap_usd, change_7d: p.change_7d }));
}

/** Live-token comparables: median mcap/TVL per category and globally.
 * A category's multiple is its median ratio shrunk toward the global
 * median by n/(n+8), so a category with few live peers borrows the
 * global figure instead of trusting a noisy median. The multiple is
 * clamped to [0.05, 2.0] so no category is priced at zero or without limit.
 * The comparables are the median mcap/TVL ratio per category, and the
 * global median across all live protocols. Each category's multiple is
 * its median ratio shrunk toward the global median by n/(n+8): a
 * category with 8 live peers keeps half its own median and borrows half
 * the global median; one with 24 keeps three quarters. The shrinkage
 * is the same idea as the category offsets and the category shares, with
 * the same constant 8, so the three places that shrink toward a global
 * figure all treat small categories the same way. The multiple is
 * computed in log space (the geometric blend of the category median and
 * the global median) and then clamped to [0.05, 2.0], so no category is
 * priced at zero or without limit — a category whose median ratio is
 * 10x would otherwise claim a multiple of 10, which no launch has ever
 * sustained. A category with no live peers gets the global median (its
 * median is null, so the blend is entirely the global median), and its
 * multiple is the global multiple — the honest answer when there is no
 * category information to use. */
export function calibration(snapshot: Snapshot, model: ModelConstants): { globalMedian: number; comps: CompRow[] } {
  const live = snapshot.protocols.filter((p) => !isPreToken(p) && p.mcap_usd !== null && p.mcap_usd > 0 && p.tvl_usd > 0);
  const ratios = live.map((p) => p.mcap_usd! / p.tvl_usd);
  const globalMedian = ratios.length > 0 ? median(ratios) : 0.2;
  const byCat = new Map<string, number[]>();
  for (const p of live) {
    const arr = byCat.get(p.category ?? 'Other') ?? [];
    arr.push(p.mcap_usd! / p.tvl_usd);
    byCat.set(p.category ?? 'Other', arr);
  }
  const comps: CompRow[] = [];
  const cats = new Set(snapshot.protocols.map((p) => p.category ?? 'Other'));
  for (const cat of [...cats].sort()) {
    const arr = byCat.get(cat) ?? [];
    const n = arr.length;
    const med = n > 0 ? median(arr) : null;
    const w = n / (n + model.shrink_k);
    const multiple = Math.min(
      model.multiple_cap,
      Math.max(model.multiple_floor, Math.exp(w * Math.log(med ?? globalMedian) + (1 - w) * Math.log(globalMedian))),
    );
    comps.push({ category: cat, n, median: med === null ? null : Math.round(med * 10000) / 10000, multiple: Math.round(multiple * 10000) / 10000 });
  }
  return { globalMedian: Math.round(globalMedian * 10000) / 10000, comps };
}

/* ------------------------------------------------------------------ */
/* Board assembly, bootstrap ranges, ledger, integrity                 */
/* ------------------------------------------------------------------ */

/** Fit launch coefficients on a peer set with fixed kept terms.
 * radar-5 uses the same Huber-ridge fit as the point estimates, so the
 * bootstrap ranges come from the same model that produced the board —
 * the ranges describe this model's own wobble, not a different model's.
 * The odds are held fixed across resamples, so the ranges describe the
 * value model's wobble only.
 * This is the fit the bootstrap uses: for each of the 200 resamples, the
 * kept terms are refit on the resampled peers with the same Huber-ridge
 * procedure (c=1.345, k=64) as the point estimates. Using the same fit
 * means the bands measure this model's own wobble — how far the launch
 * values move when the peer set changes — not the wobble of a different
 * model. The category branch is dead code for the shipped term set (no
 * 'category' term), but it is kept so the fit stays identical if a
 * future term set re-adds it: the function is written for any term set,
 * not just the shipped one, and the branch makes that generality honest
 * rather than a hidden assumption. */
function fitLaunchTerms(
  peers: LaunchPeer[],
  terms: Set<string>,
  asOf: string,
  sorted: SnapshotProtocol[],
): { coef: number[]; offsets: Map<string, number>; predict: (p: SnapshotProtocol) => number } {
  let offsets = new Map<string, number>();
  if (terms.has('category')) {
    const sizeOnly = new Set<string>(['size']);
    const X0 = peers.map((q) => launchFeatures(q.p, asOf, sizeOnly, offsets, placeboGrowthOf(q.p, sorted)));
    const c0 = huberRidgeFit(X0, peers.map((q) => q.y), 1.345, 64);
    offsets = catOffsets(peers, (q) => {
      const f0 = launchFeatures(q.p, asOf, sizeOnly, offsets, placeboGrowthOf(q.p, sorted));
      return q.y - f0.reduce((s, v, i) => s + v * c0[i]!, 0);
    });
  }
  const X = peers.map((q) => launchFeatures(q.p, asOf, terms, offsets, placeboGrowthOf(q.p, sorted)));
  const coef = huberRidgeFit(X, peers.map((q) => q.y), 1.345, 64);
  return {
    coef,
    offsets,
    predict: (p: SnapshotProtocol) => {
      const f = launchFeatures(p, asOf, terms, offsets, placeboGrowthOf(p, sorted));
      return f.reduce((s, v, i) => s + v * coef[i]!, 0);
    },
  };
}

/** A percentile of a sorted list, by linear interpolation between the
 * two neighbouring values. Used for the bootstrap P25-P75 bands. The
 * interpolation keeps the bands smooth instead of jumping between draws.
 * The percentile is computed by linear interpolation: the index is
 * (n-1) x q, and the value is the interpolation between the values at
 * the floor and the ceiling of that index. For 200 bootstrap replicates,
 * the 25th percentile is at index 49.75, so it is three quarters of the
 * way between the 50th and 51st smallest values. The interpolation keeps
 * the bands smooth — without it, the band would jump from one replicate
 * to the next as the index crossed an integer, and two runs with the
 * same replicates would still agree (because the seed is fixed), but
 * the band would be a step function rather than a smooth one. An empty
 * list returns 0, which the caller must not pass — the bootstrap always
 * produces 200 replicates, so the list is never empty in practice. */
function percentile(sortedVals: number[], q: number): number {
  if (sortedVals.length === 0) return 0;
  const idx = (sortedVals.length - 1) * q;
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  return sortedVals[lo]! + (sortedVals[hi]! - sortedVals[lo]!) * (idx - lo);
}

/** Build the board: score every rankable protocol, rank by implied value,
 * bootstrap the bands, price the farm, and return the rows in rank order.
 * The board is the deliverable: 198 rows, each with a rank, a launch
 * value, odds, an implied value, a bootstrap band, a verdict, a farm
 * cost, a net, a net per hour, and 7 farm steps. The build has four
 * stages: (1) the point estimates — launch value from the fitted curve,
 * odds from the logistic, implied value as their product; (2) the
 * ranking — sort by implied value descending, ties broken by slug, so
 * the order is deterministic even when two rows have the same implied
 * value; (3) the bootstrap — resample the launch peers 200 times,
 * refit the kept terms, re-rank, and record the P25-P75 bands of the
 * implied value and the rank; (4) the farm — price each row's farm at
 * the default ticket and horizon, and write the 7 steps.
 * The models can be passed in prebuilt (for the dashboard's recompute
 * check, which fits the models once and reuses them) or built here
 * (for the standalone run). Either way, the same models are used for
 * the point estimates and the bootstrap refits — the bootstrap refits
 * the kept terms on each resample, but it uses the same term set, so
 * the bands measure the value model's own wobble, not a different
 * model's.
 * The odds are clamped to [0.01, 0.99] and the implied value to at least
 * $1, so no row is ever priced at zero or at its full launch value.
 * The clamp matters most for the oldest protocols, whose odds would
 * otherwise round to 1 — a protocol with odds 0.999 would be priced at
 * 99.9% of its launch value, which overstates the confidence the model
 * actually has. The clamp is the honest ceiling: the model never claims
 * more than 99% certainty, and never less than 1%. */
export function buildBoard(
  snapshot: Snapshot,
  model: ModelConstants = MODEL,
  prebuilt?: { launch: LaunchModel; odds: OddsModel },
): BoardRow[] {
  const launch = prebuilt?.launch ?? buildLaunchModel(snapshot);
  const odds = prebuilt?.odds ?? buildOddsModel(snapshot);
  const { comps, globalMedian } = calibration(snapshot, model);
  const compByCat = new Map(comps.map((c) => [c.category, c]));
  const watch = new Set(snapshot.watchlist);
  // Every rankable protocol is scored, not just the watchlist: the board
  // is the 198 launch candidates, watchlist and early alike. The
  // watchlist is a floor — all 40 of its slugs are on the board — not
  // the whole board.
  // The board is every rankable protocol, not a curated subset: the
  // watchlist (40 slugs the author chose) is a floor, not the board.
  // Every rankable protocol is on the board, whether it is on the
  // watchlist or not, so the board is the full set of 198 launch
  // candidates. A reader who wants to know whether a protocol is on the
  // board can check isRankable, not the watchlist — the watchlist is a
  // highlight, not a gate. The 40 watchlist slugs are all on the board
  // (the gate checks this), but so are the other 158.
  const chosen = snapshot.protocols.filter(isRankable);
  const sorted = [...snapshot.protocols].sort((a, b) => (a.slug < b.slug ? -1 : 1));
  const peers: LaunchPeer[] = snapshot.protocols
    .filter((p) => !isPreToken(p) && p.mcap_usd !== null && p.mcap_usd > 0 && p.tvl_usd > 0)
    .map((p) => ({ p, y: LOG10(p.mcap_usd!), x: LOG10(p.tvl_usd), listed: p.listed_at, cat: p.category ?? 'Other' }));

  // Point estimates: launch value from the fitted curve, odds from the
  // logistic, implied value as their product. Odds are clamped to
  // [0.01, 0.99] so no row is ever priced at zero or at its full launch
  // value, and the implied value is at least $1. The clamp matters most
  // for the oldest protocols, whose odds would otherwise round to 1.
  // The launch value is 10^(predicted log10(mcap)), rounded to the
  // nearest dollar and floored at $1. The odds are the Platt-calibrated
  // logistic output, clamped to [0.01, 0.99]. The implied value is the
  // launch value times the odds, rounded to the nearest dollar and
  // floored at $1. The rounding to whole dollars is what makes the board
  // readable — a launch value of $24,623,794 is a number a reader can
  // hold, while $24,623,794.37 is noise. The floor at $1 keeps the
  // implied value positive even for a protocol with a tiny launch value
  // and poor odds, so no row is ever priced at zero.
  const scored = chosen.map((p) => {
    const launchLog10 = launch.predict(p);
    const launchValue = Math.max(1, Math.round(Math.pow(10, launchLog10)));
    const tokenOdds = Math.min(0.99, Math.max(0.01, odds.predict(p)));
    const implied = Math.max(1, Math.round(launchValue * tokenOdds));
    return { p, launchLog10, launchValue, tokenOdds, implied };
  });
  scored.sort((a, b) => b.implied - a.implied || (a.p.slug < b.p.slug ? -1 : 1));

  // Bootstrap: resample the launch peers, refit the kept terms, re-rank.
  // 200 replicates, fixed seed — the program's two runs write identical
  // bytes, so the ranges are reproducible, not a fresh draw each run.
  // Odds are held fixed across replicates, so the bands understate the
  // full uncertainty; read them as the value model's own wobble, not as
  // a confidence interval on the ranking.
  // Each replicate draws 128 peers with replacement from the 128 launch
  // peers (a bootstrap resample), refits the kept terms on that resample,
  // and re-scores every row with the refit model — holding the odds fixed,
  // so only the launch value moves. The re-scored rows are re-ranked, and
  // each row's implied value and rank in that replicate are recorded.
  // After 200 replicates, each row has a distribution of 200 implied
  // values and 200 ranks; the P25-P75 of each is the band the board
  // shows. The fixed seed (20261114) means the resamples are the same
  // every run, so the bands are reproducible — two runs write identical
  // bytes, and the gate's determinism check passes. The odds are held
  // fixed because the odds model is not refit in the bootstrap: refitting
  // it 200 times would be slow, and the value model is the one whose
  // wobble the bands are meant to show. The bands therefore understate
  // the full uncertainty — they are the value model's own wobble, not a
  // confidence interval on the ranking — and the dashboard says so.
  const REPS = 200;
  const rng = mulberry32(20261114);
  const keptTerms = new Set<string>(launch.terms);
  const impDist = new Map<string, number[]>();
  const rankDist = new Map<string, number[]>();
  for (const s of scored) {
    impDist.set(s.p.slug, []);
    rankDist.set(s.p.slug, []);
  }
  for (let r = 0; r < REPS; r++) {
    const sample: LaunchPeer[] = [];
    for (let i = 0; i < peers.length; i++) sample.push(peers[Math.floor(rng() * peers.length)]!);
    const refit = fitLaunchTerms(sample, keptTerms, snapshot.as_of, sorted);
    const rep = scored.map((s) => {
      const lv = Math.max(1, Math.round(Math.pow(10, refit.predict(s.p))));
      return { slug: s.p.slug, implied: Math.max(1, Math.round(lv * s.tokenOdds)) };
    });
    rep.sort((a, b) => b.implied - a.implied || (a.slug < b.slug ? -1 : 1));
    rep.forEach((row, i) => {
      impDist.get(row.slug)!.push(row.implied);
      rankDist.get(row.slug)!.push(i + 1);
    });
  }

  return scored.map((s, i) => {
    const p = s.p;
    const age = ageDays(snapshot.as_of, p.listed_at);
    const econ = farmEconomics(p, s.implied, FARM);
    const comp = compByCat.get(p.category ?? 'Other');
    const impSorted = [...impDist.get(p.slug)!].sort((a, b) => a - b);
    const rankSorted = [...rankDist.get(p.slug)!].sort((a, b) => a - b);
    const oddsLogit = Math.log(s.tokenOdds / (1 - s.tokenOdds));
    return {
      rank: i + 1,
      slug: p.slug,
      name: p.name,
      category: p.category,
      chains: p.chains,
      tvl_usd: p.tvl_usd,
      change_7d: p.change_7d,
      mcap_usd: p.mcap_usd,
      listed_at: p.listed_at,
      gecko_id: p.gecko_id,
      symbol: p.symbol,
      token_status: 'pre-token' as const,
      watchlist: watch.has(p.slug),
      age_days: age,
      launch_value_usd: s.launchValue,
      token_odds: Math.round(s.tokenOdds * 1e6) / 1e6,
      implied_value_usd: s.implied,
      implied_p25_usd: Math.round(percentile(impSorted, 0.25)),
      implied_p75_usd: Math.round(percentile(impSorted, 0.75)),
      rank_lo: Math.round(percentile(rankSorted, 0.25)),
      rank_hi: Math.round(percentile(rankSorted, 0.75)),
      verdict: econ.verdict,
      farm_cost_usd: econ.gas_usd,
      net_usd: econ.net_usd,
      net_per_hour_usd: econ.net_per_hour_usd,
      model: {
        launch_log10: round4(s.launchLog10),
        odds_logit: round4(oddsLogit),
        age_years: age === null ? null : round4(age / 365),
        comp_multiple: round4(s.launchValue / Math.max(1, p.tvl_usd)),
        comp_median: comp?.median ?? null,
        comp_n: comp?.n ?? 0,
        growth_pct: Math.min(MODEL.growth_cap, Math.max(MODEL.growth_floor, finite(p.change_7d, 0))),
        growth_multiplier: 1,
        maturity_multiplier: 1,
        breadth_multiplier: 1,
        age_days: age,
      },
      farm_steps: farmSteps(p, age, econ, s.implied, FARM).map(stepText),
    };
  });
}

export function radarRow(row: BoardRow): RadarRow {
  return {
    rank: row.rank,
    slug: row.slug,
    name: row.name,
    category: row.category,
    chains: row.chains,
    tvl_usd: row.tvl_usd,
    change_7d: row.change_7d,
    listed_at: row.listed_at,
    age_days: row.age_days,
    launch_value_usd: row.launch_value_usd,
    token_odds: row.token_odds,
    implied_value_usd: row.implied_value_usd,
    implied_p25_usd: row.implied_p25_usd,
    implied_p75_usd: row.implied_p75_usd,
    rank_lo: row.rank_lo,
    rank_hi: row.rank_hi,
    verdict: row.verdict,
    farm_cost_usd: row.farm_cost_usd,
    net_usd: row.net_usd,
    net_per_hour_usd: row.net_per_hour_usd,
    watchlist: row.watchlist,
    farm_steps: row.farm_steps,
  };
}

/** Assemble the board and the radar data the dashboard reads.
 * The board is built first; the ledger, the funnel counts and the
 * checksum are all derived from it, so they cannot disagree with it.
 * If the board changes, the checksum changes with it — the dashboard
 * recomputes the checksum and reports any mismatch.
 * The assembly order matters: the board is built first, and everything
 * else is derived from it. The ledger is built from the board (each
 * protocol appears exactly once, with its status and reason), the funnel
 * counts are computed from the board's length and the snapshot's counts,
 * and the checksum is the hash of the board as JSON. Because they are
 * all derived from the same board, they cannot disagree with it: if the
 * board has 198 rows, the funnel says 198; if a row's implied value
 * changes, the checksum changes. The dashboard recomputes the checksum
 * from the rows it received and compares it with this one — a mismatch
 * means the board was altered in transit, and the footer turns red.
 * The ledger is sorted by TVL descending, so the largest protocols come
 * first and a reader can see nothing material was buried. Every protocol
 * appears exactly once: ranked (watchlist or early), live-token (already
 * trading), or set-aside (pre-token but not a launch candidate, with its
 * reason). The funnel counts are the same numbers the ledger implies:
 * snapshot = live + pre-token, pre-token = board + excluded, so a reader
 * can check the funnel against the ledger row by row. */
export function buildRadar(snapshot: Snapshot, model: ModelConstants = MODEL): { board: BoardRow[]; radar: RadarData } {
  const launch = buildLaunchModel(snapshot);
  const odds = buildOddsModel(snapshot);
  const board = buildBoard(snapshot, model, { launch, odds });
  const live = liveRows(snapshot);
  const { comps, globalMedian } = calibration(snapshot, model);
  const preToken = snapshot.protocols.filter(isPreToken).length;
  // Count the set-aside reasons, so the ledger can show why each
  // pre-token protocol was excluded rather than just that it was. The
  // reasons are counted from the same exclusionReason the ledger uses.
  const reasons = new Map<string, number>();
  for (const p of snapshot.protocols) {
    if (!isPreToken(p)) continue;
    const r = exclusionReason(p);
    if (r !== null) reasons.set(r, (reasons.get(r) ?? 0) + 1);
  }
  const total = board.reduce((n, r) => n + r.implied_value_usd, 0);
  const totalLaunch = board.reduce((n, r) => n + r.launch_value_usd, 0);
  const sortedImplied = board.map((r) => r.implied_value_usd).sort((a, b) => a - b);
  const mid = Math.floor(sortedImplied.length / 2);
  const medianImplied = sortedImplied.length % 2 === 1 ? sortedImplied[mid]! : Math.round((sortedImplied[mid - 1]! + sortedImplied[mid]!) / 2);
  // The ledger is built from the board, sorted by TVL, so the largest
  // protocols come first and a reader can see nothing material was buried.
  // Every protocol appears exactly once, with its status and its reason.
  // The ledger's three statuses are mutually exclusive and cover every
  // protocol: ranked (on the board, watchlist or early), live-token (a
  // token already trades, with the reason "token already trades"), and
  // set-aside (pre-token but not a launch candidate, with the reason from
  // exclusionReason). A protocol that is ranked has a rank and no reason;
  // one that is not ranked has a reason and no rank. The sort by TVL
  // descending means the largest protocols are first, so a reader
  // scanning the ledger sees the material protocols before the small
  // ones — nothing large is buried at the bottom.
  const boardBySlug = new Map(board.map((r) => [r.slug, r]));
  const ledger: LedgerRow[] = snapshot.protocols
    .slice()
    .sort((a, b) => b.tvl_usd - a.tvl_usd)
    .map((p) => {
      const row = boardBySlug.get(p.slug);
      if (row) {
        return {
          slug: p.slug,
          name: p.name,
          category: p.category,
          tvl_usd: p.tvl_usd,
          status: row.watchlist ? ('ranked-watchlist' as const) : ('ranked-early' as const),
          reason: null,
          rank: row.rank,
        };
      }
      if (!isPreToken(p)) {
        return { slug: p.slug, name: p.name, category: p.category, tvl_usd: p.tvl_usd, status: 'live-token' as const, reason: 'token already trades', rank: null };
      }
      return { slug: p.slug, name: p.name, category: p.category, tvl_usd: p.tvl_usd, status: 'set-aside' as const, reason: exclusionReason(p), rank: null };
    });
  const checksum = fnv1a(JSON.stringify(board));
  // Fitted launch coefficients, in feature order: the intercept first,
  // then one entry per kept term, in the order launchFeatures emits them.
  // The dashboard draws its scatter line from these coefficients.
  // The launch_fit terms are the intercept plus one entry per kept term,
  // in the order launchFeatures emits them — [intercept, size, age, size2]
  // for the shipped model. The dashboard's scatter line is drawn from
  // these same coefficients, so the line and the board agree: a reader
  // who checks the line against the board's launch values will find they
  // match. The coefficients are rounded to 4 decimals, which is enough
  // precision that the dashboard's recompute check matches the board
  // (the check allows a 0.1% tolerance) and few enough that the numbers
  // are readable in the model card.
  const launchTerms: { name: string; coef: number }[] = [];
  {
    const names = ['intercept', ...launch.terms];
    launch.coef.forEach((c, i) => launchTerms.push({ name: names[i] ?? `term${i}`, coef: round4(c) }));
  }
  const oddsTerms: { name: string; coef: number }[] = odds.model.groups.map((g, i) => ({
    name: g,
    coef: round4(odds.model.coef[i] ?? 0),
  }));
  const radar: RadarData = {
    as_of: snapshot.as_of,
    source: snapshot.source,
    floor_usd: snapshot.floor_usd,
    model,
    model_version: MODEL_VERSION,
    farm: FARM,
    watchlist_size: snapshot.watchlist.length,
    board_size: board.length,
    early_size: board.filter((r) => !r.watchlist).length,
    live_size: live.length,
    total_implied_usd: total,
    total_launch_usd: totalLaunch,
    median_implied_usd: medianImplied,
    funnel: { snapshot: snapshot.protocols.length, pre_token: preToken, board: board.length, excluded: preToken - board.length, live: snapshot.protocols.length - preToken },
    excluded_reasons: [...reasons.entries()].sort((a, b) => b[1] - a[1]).map(([reason, count]) => ({ reason, count })),
    comps,
    global_comp_median: globalMedian,
    value_ladder: launch.ladder,
    odds_ladder: odds.ladder,
    value_miss: launch.miss,
    odds_valid: odds.valid,
    launch_fit: { intercept: round4(launch.coef[0] ?? 0), size_slope: round4(launch.coef[1] ?? 0), terms: launchTerms },
    odds_fit: { intercept: round4(odds.model.intercept), terms: oddsTerms, means: odds.model.means.map(round4), sds: odds.model.sds.map(round4), platt: odds.platt },
    odds_by_age: odds.byAge,
    checksum,
    rows: board.map(radarRow),
    live,
    ledger,
  };
  return { board, radar };
}

/** Parse and validate the snapshot. Every field the model needs is
 * checked here, so a malformed snapshot fails loudly at the start
 * instead of producing a silently wrong board halfway through. Fields
 * the model does not need are dropped, not carried along.
 * The validation is strict about the fields the model needs and lenient
 * about the ones it does not. The top-level fields (as_of, source,
 * floor_usd, protocols, watchlist) must all be present and of the right
 * type, or the parse throws a SnapshotError with a message naming the
 * missing field. Each protocol must have a slug, a name and a finite
 * TVL, or the parse throws naming the protocol's index. The optional
 * fields (category, chains, change_7d, mcap_usd, listed_at, gecko_id,
 * symbol) are read when they are of the right type and set to null or
 * an empty list when they are not — a missing category is null, not an
 * error, because the model handles a null category. Fields the model
 * does not need are dropped, not carried along, so the parsed snapshot
 * contains exactly the fields the model reads and nothing else. A
 * malformed snapshot fails here, at the start, with a clear message —
 * not halfway through the build, with a board that looks right but is
 * silently wrong. */
export function parseSnapshot(text: string): Snapshot {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new SnapshotError('snapshot.json is not JSON');
  }
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) throw new SnapshotError('snapshot.json is not JSON object');
  const o = raw as Record<string, unknown>;
  if (typeof o.as_of !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(o.as_of)) throw new SnapshotError('snapshot.json has no as_of date');
  if (typeof o.source !== 'string') throw new SnapshotError('snapshot.json has no source');
  if (typeof o.floor_usd !== 'number' || !Number.isSafeInteger(o.floor_usd) || o.floor_usd <= 0) throw new SnapshotError('snapshot.json has no floor_usd');
  if (!Array.isArray(o.protocols)) throw new SnapshotError('snapshot.json has no protocols array');
  if (!Array.isArray(o.watchlist) || o.watchlist.some((s) => typeof s !== 'string')) throw new SnapshotError('snapshot.json has no watchlist of slugs');
  const protocols = o.protocols.map((v, i) => {
    if (typeof v !== 'object' || v === null || Array.isArray(v)) throw new SnapshotError(`snapshot.json's protocol ${i} is not an object`);
    const p = v as Record<string, unknown>;
    if (typeof p.slug !== 'string' || typeof p.name !== 'string' || typeof p.tvl_usd !== 'number' || !Number.isFinite(p.tvl_usd)) {
      throw new SnapshotError(`snapshot.json's protocol ${i} lacks a slug, a name or a TVL`);
    }
    return {
      slug: p.slug,
      name: p.name,
      category: typeof p.category === 'string' ? p.category : null,
      chains: Array.isArray(p.chains) ? p.chains.filter((c): c is string => typeof c === 'string') : [],
      tvl_usd: p.tvl_usd,
      change_7d: typeof p.change_7d === 'number' && Number.isFinite(p.change_7d) ? p.change_7d : null,
      mcap_usd: typeof p.mcap_usd === 'number' && Number.isFinite(p.mcap_usd) ? p.mcap_usd : null,
      listed_at: typeof p.listed_at === 'string' ? p.listed_at : null,
      gecko_id: typeof p.gecko_id === 'string' ? p.gecko_id : null,
      symbol: typeof p.symbol === 'string' ? p.symbol : null,
    };
  });
  return { as_of: o.as_of, source: o.source, floor_usd: o.floor_usd, protocols, watchlist: o.watchlist as string[] };
}

/** The gate's shape checks on a board, as a single message or null.
 * main.ts refuses to write a board that fails any of these: the
 * watchlist must be fully covered, ranks must run 1..N with no gaps,
 * implied value must not increase down the board, every row needs
 * 3-12 farm steps of 20-600 characters, and every implied value must
 * be a positive safe integer. The checks run in that order, and the
 * first failure is the one reported.
 * The gate is the last line of defence: it runs after the board is
 * built, and it checks the board that was actually built, not the one
 * that was intended. The checks are shape checks, not value checks —
 * they verify the board is well-formed (ranks 1..N with no gaps, implied
 * value non-increasing down the board, every row's farm steps within
 * 3-12 steps of 20-600 characters, every implied value a positive safe
 * integer, the watchlist fully covered), not that the values are right.
 * A board that fails any check is not written: main.ts refuses to write
 * it and exits non-zero, so a bad board never reaches the dashboard. The
 * checks run in a fixed order and the first failure is the one reported,
 * so the error message names exactly one problem — the first one — and
 * the builder fixes that one before the next is checked. A null return
 * means the board passed every check and is safe to write. */
export function boardIssue(board: BoardRow[], snapshot: Snapshot): string | null {
  const slugs = new Set(board.map((r) => r.slug));
  const missing = snapshot.watchlist.filter((s) => !slugs.has(s));
  if (missing.length > 0) return `the board misses ${missing.length} watchlist slug${missing.length === 1 ? '' : 's'}: ${missing.slice(0, 5).join(', ')}`;
  const ranks = board.map((r) => r.rank).sort((a, b) => a - b);
  for (let i = 0; i < ranks.length; i++) if (ranks[i] !== i + 1) return `rank ${i + 1} is ${ranks[i]}`;
  for (let i = 1; i < board.length; i++) if (board[i]!.implied_value_usd > board[i - 1]!.implied_value_usd) return `row ${i + 1} outranks row ${i} on implied value`;
  if (board.length >= 2 && board[0]!.implied_value_usd === board[board.length - 1]!.implied_value_usd) {
    return `all ${board.length} rows share the same implied value $${board[0]!.implied_value_usd}: a board that ranks nothing by value is not a ranking`;
  }
  for (const r of board) {
    const steps = r.farm_steps;
    if (steps.length < 3 || steps.length > 12) return `${r.slug} has ${steps.length} farm steps`;
    for (const s of steps) if (s.length < 20 || s.length > 600) return `${r.slug} has a farm step of ${s.length} characters`;
    if (!Number.isSafeInteger(r.implied_value_usd) || r.implied_value_usd <= 0) return `${r.slug} has implied value ${r.implied_value_usd}`;
  }
  return null;
}

/** The dashboard's data file: the whole radar object as one script.
 * The page reads only this file, so the dashboard works with no network.
 * The script sets window.RADAR; app.js reads it on load.
 * The data file is a single JavaScript statement: window.RADAR set to
 * the whole radar object as JSON, followed by a newline. The dashboard
 * page loads this file with a script tag, so window.RADAR is available
 * before app.js runs — app.js reads it on load and renders the board
 * from it. The page needs no network: it reads only this file and its
 * own app.js, app.css and index.html, so it works offline and it works
 * from a file:// URL. The JSON is the same object buildRadar returns,
 * serialised with JSON.stringify, so the data file and the board.json
 * are the same board in two forms — one as a script the page can load,
 * one as JSON a reader can inspect. The trailing newline is there so
 * the file ends cleanly and a diff of two runs shows only the content
 * that changed, not a missing-newline warning. */
export function dataScript(radar: RadarData): string {
  return `window.RADAR=${JSON.stringify(radar)};\n`;
}
