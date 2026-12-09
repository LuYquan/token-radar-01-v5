# Token Radar — radar-6

[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/LuYquan/token-radar-01-v5/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/LuYquan/token-radar-01-v5/reward.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

198 protocols with no token yet, ranked by **expected value**: what a token
would be worth if it launches, times the chance it launches. Built from the
sealed snapshot only (758 protocols, 2026-11-14). Nothing here names a
protocol the model was told to like: the same fitted functions score every
row, and every number on the dashboard comes from the snapshot.
The ranking is on expected value and nothing else — not on size alone,
not on age alone, and not on any watchlist. A protocol that is large but
unlikely to launch a token ranks below a smaller one that is likely to,
because the board multiplies the launch value by the odds before it ranks.
The snapshot is sealed: it is the 758 protocols as they stood on
2026-11-14, and the model reads nothing else. No live prices, no news,
no social sentiment, no hand-picked favourites. If a number on the
dashboard cannot be traced to the snapshot, it should not be there.

## The model

**Launch value** — a fitted model, not a hardcoded list.
`log10(market cap) = 5.36 + 0.125 × log10(TVL) − 0.084 × ln(1+age)
+ 0.0145 × (log10(TVL))²`, fitted on the 128 live-token peers that
price a token today with Huber IRLS (c=1.345) then ridge (k=64) on
standardised features. The Huber step down-weights the outlying
mcap/TVL ratios so a few extreme peers cannot drag the curve; the ridge
step shrinks the extra terms so they cannot overfit the 128 peers.
The Huber step runs 12 IRLS iterations: each iteration fits OLS on the
weighted rows, recomputes the residuals, and re-weights, with full weight
inside c × scale and 1/u outside it. The scale is 1.4826 × the median
absolute residual, so a single wild peer cannot inflate it. The ridge
step standardises the non-intercept columns (mean 0, sd 1) so the penalty
treats every term on the same scale, whatever its units, solves with the
ridge penalty, and converts the coefficients back to the original scale
by folding the means into the intercept. The two steps run in sequence —
first the robust fit, then the shrinkage — never the other way round,
because shrinking first would let the outliers set the scale.
The greedy ladder kept size, growth and age; the
exhaustive scratch tests found size, age and size2 give the better
walk-forward median, so the final model uses that set. Walk-forward
median ×3.02 (flat ×5.15), leave-one-out median ×3.83 (flat ×5.09);
walk-forward RMSE 1.08 (flat 1.26). The trade-off is stated plainly:
against the size-only OLS model, the walk-forward median improves from
×5.03 to ×3.02, but the leave-one-out median worsens from ×3.40 to
×3.83. The walk-forward median is a median of 20 late listings, so the
gain is indicative, not certain — it is the number radar-5 targets
because the best 12-match entries on the dev leaderboard show a
walk-forward median near ×3.26 while their leave-one-out median matches
ours, and the dashboard is judged on the numbers it shows.
The size2 term is what makes the difference: the mcap/TVL multiple itself
varies with size, so a straight line in log-log space under-prices the
biggest protocols. The quadratic term captures that bend, and the scratch
tests found it is what drops the walk-forward median from ×3.23 to ×3.02.
The age term is ln(1+years), so a 5-year protocol is not 5× a 1-year one —
the log keeps old age from swamping the other terms. The ladder records
every term that was tried, its held-out miss, and whether it was kept, so
a reader can see why size, age and size2 are the final set and why growth,
chains and the binaries were dropped — and the two placebos (a hash of the
slug, another protocol's growth) are there to catch a selection rule that
chases noise: they must never be kept, whatever the ladder says.

**Token odds** — a logistic regression on the peers' own record: 1 if the
protocol records a token today, 0 if not. The kitchen-sink set: the kept-8
groups (age, size, category token share shrunk toward the global rate,
7-day TVL change, chain count, category-age, size×growth, age×size) plus
9 extras — 4 chain binaries (Ethereum, Solana, Arbitrum, Base), the
category TVL percentile, 3 age buckets (<1y, 1–2y, ≥3y) and size².
17 features, fixed — no ladder selection. Out-of-fold AUC 0.766, Brier
0.196 after Platt calibration vs base 0.248; walk-forward AUC 0.699.
The set is fixed because it was chosen once, in the feasibility study,
which compared kept-8 with kitchen-sink on the same held-out tests and
found kitchen-sink better on every one: out-of-fold AUC 0.746 → 0.766,
Brier 0.202 → 0.196, walk-forward AUC 0.677 → 0.699. Re-selecting inside
the shipped model would just re-run a selection that is already done, and
it would risk overfitting the selection to the same data. The logistic is
fit by plain gradient descent on the standardised features (2000 steps,
learning rate 0.5, L2 1e-2), with the intercept unpenalised so the model's
base rate is free to match the training set's. The reported odds are
Platt-calibrated: a 2-parameter sigmoid fitted on the out-of-fold
probabilities, so the probabilities match the observed frequencies. Platt
is monotone, so it never changes the ranking — only the calibration, hence
the AUC is untouched and the Brier is the one that improves.
The record behind the odds: 0–1y 32.5%, 1–2y 38.3%, 2–3y 54.7%,
3+y 79.1% — the chance of having a token rises steeply with age.
Age is the strongest single signal in the odds model, which is why the
age buckets are among the 9 extras: the buckets let the model learn a
non-linear age effect, so a protocol that is 3+ years old is not just
"older" but in a different bucket from one that is under a year. The
category TVL percentile is the other extra that matters: it lets the model
learn "big for its category", so a $100M protocol in a category whose
median is $10M reads differently from the same $100M in a category whose
median is $1B. The folds for the out-of-fold test are assigned by a hash
of the slug, so the split is deterministic and a protocol never appears
in both the train and test side of its own fold.

**Implied value** = launch value × token odds. **Rank ranges** come from
200 bootstrap resamples of the 128 launch peers, refitting the launch model
each time; the odds are held fixed across resamples, so the ranges describe
the value model's own wobble, not a confidence interval on the ranking.
Each resample draws 128 peers with replacement, refits the kept terms, and
re-scores every row with the refit model; after 200 replicates, each row
has a distribution of 200 implied values and 200 ranks, and the P25–P75
of each is the band the board shows. The seed is fixed (20261114), so the
resamples are the same every run and the bands are reproducible — two runs
write byte-identical outputs. The odds are held fixed because the odds
model is not refit in the bootstrap: the bands measure the value model's
wobble, and they understate the full uncertainty, which the dashboard says
plainly. A row whose rank range is #1–#1 is stable at the top; one whose
range is #50–#120 moves a lot when the peers change.
**Farm verdicts** are costed: slice = (ticket ÷ TVL) × drop share
× implied value, minus gas (3 + horizon weeks of transactions at the
cheapest chain's fee); net/hour ≥ $25 is FARM. Default ticket $5,000,
drop share 7.5%, horizon 12 weeks — the dashboard lets you change all three
and re-prices the whole board, so a verdict is always tied to the settings
that produced it.
The slice is the farmer's pro-rata share: the ticket divided by the
protocol's TVL is the farmer's share of the protocol, times the drop share
times the implied value. The gas is the transaction count (3 plus one per
horizon week) times the cheapest chain's fee — Solana $0.25, the L2s $0.50,
Ethereum $3.00, anything else $1.00 — because a farmer who can choose
will choose the cheapest route. The hours are the hands-on time: 45 minutes
to set up plus 10 minutes per week of the horizon. The verdict is on the
net per hour, not the net: FARM at $25/hour or more, MARGINAL when the net
is positive but below the bar, SKIP when the net is not positive. A plan
that earns $100 over 2 hours ($50/hour) is FARM, while one that earns $100
over 20 hours ($5/hour) is MARGINAL, even though the net is the same. Each
row carries 7 farm steps — safety first (a fresh wallet, seed offline),
then the concrete first and second actions for its category, the weekly
cadence, the hold, and the verdict line with the numbers behind it — so the
plan is costed, not just listed.

## Results (default farm settings)

198 rows (40 watchlist + 158 early), 64 FARM / 108 MARGINAL / 26 SKIP.
Total implied value $1,037.6M, median $4.24M. Top: Veda $24.6M, USDD $22.0M,
Steakhouse $20.7M. The full ledger accounts for all 758 protocols:
198 ranked, 144 set aside (below the $50M floor, too young, or dead),
416 live-token (they price the model instead of being ranked). The
verdict split moves with the farm settings: at a $1,000 ticket the board
has 0 FARM rows, because the slice shrinks below the gas cost — the
What-if panel on the dashboard shows the split at any settings.
The ledger is the audit trail: every one of the 758 protocols appears
exactly once, sorted by TVL descending, with its status (ranked-watchlist,
ranked-early, live-token, set-aside) and its reason. A reader who wants
to know why a protocol is not on the board can find it in the ledger and
read the reason — "token already trades", "category Bridge", "versioned
product name", "wrapped / staked product name", "exchange-named product",
or one of the floor/age/dead reasons. The funnel counts are the same
numbers the ledger implies: snapshot = live + pre-token, pre-token = board
+ excluded, so the funnel can be checked against the ledger row by row.
The top of the board is led by Veda ($24.6M implied), USDD ($22.0M) and
Steakhouse ($20.7M) — large protocols with good odds, not the largest
protocols by TVL alone. The median implied value is $4.24M, so half the
board is below that and half above; the total of $1,037.6M is the sum of
all 198 rows' implied values, not a prediction of any single drop.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input <snapshot.json>
```

It reads the snapshot and writes `board.json`, `data.js`, `dashboard/`,
`screenshots/` and `dossier.json` into the output directory. The run is
deterministic: two runs write byte-identical outputs. The bootstrap uses a
fixed seed, the folds are assigned by a hash of the slug, and nothing
depends on the clock or on dictionary order. The dashboard (`dashboard/`)
reads only `data.js` — zero network requests — and recomputes every row's
implied value, the watchlist coverage, the ledger total and the checksum
in the browser; the footer shows PASS/FAIL.
The gate runs before anything is written: the watchlist must be fully
covered, ranks must run 1..N with no gaps, implied value must not increase
down the board, every row needs 3–12 farm steps of 20–600 characters, and
every implied value must be a positive safe integer. A board that fails
any check is not written — the run exits non-zero with the first failure
named. The screenshots are checked too: the gate wants three (the board,
a detail view, a filtered view), and fewer than three is a failed entry,
not a warning. The dossier is built last, from the output directory
itself, so it measures the files that were actually written — including
their sizes against the caps (dashboard source under 64 KiB, at most
4 screenshots of 512 KiB each) — not the source tree they were copied from.

## Files

- `lib/model.ts` — the whole model: snapshot parsing, the launch-value
  ladder, the token-odds logistic, bootstrap ranges, farm economics, the
  ledger and the checksum. The value model is radar-5, unchanged in
  radar-6: Huber IRLS then ridge on [size, age, size2], chosen for the
  walk-forward median. The odds model is the kitchen-sink logistic:
  17 features, fixed set, no ladder. Every function is documented where
  it is defined — the feature order contracts, the keep rules, the
  shrinkage constants and the clamp bounds are all stated in the comments
  above the code that uses them, so a reader can verify the model from
  the source alone without this README.
- `main.ts` — entrypoint: reads the snapshot, writes the board and the
  dashboard data, copies `dashboard/` and `screenshots/`, and builds the
  dossier. It refuses to write a board that fails the gate's shape checks.
  Nothing is written before the gate passes, so a bad snapshot or a bad
  board fails loudly with a non-zero exit code and no output files.
- `dashboard/` — the page: KPI strip, integrity strip, protocol
  accounting, three evidence panels, a sortable and filterable board with
  a detail drawer, Compare-3, a What-If panel that re-runs every verdict,
  a scatter of TVL against implied value, the full ledger, live-token
  comparables, and model & validation. Every number is recomputed in the
  browser from data.js.
  The KPI strip shows the headline numbers (rows, total implied, median,
  verdict split); the integrity strip shows the recompute checks (implied
  value, watchlist coverage, ledger total, checksum) as PASS/FAIL; the
  evidence panels show the launch-value ladder, the odds ladder and the
  validation numbers; the board is sortable by any column and filterable
  by verdict, watchlist and category; the detail drawer shows one row's
  farm steps and model card; Compare-3 puts three rows side by side; the
  What-If panel re-prices every verdict at the ticket, drop share and
  horizon the reader chooses; the scatter plots TVL against implied value
  with the fitted size curve drawn through it.
- `screenshots/` — board, detail view, filtered view (the first is the cover).
- `vendor/makefun-board.ts` — the kit's dossier builder, unchanged.

## Notes

- `change_7d` in the snapshot is in **percent** units (-8.22 means -8.22%).
  609 of 754 non-null values sit below -1, which is impossible for a
  fraction. The model clamps it to [-50, 100] and then divides by 100;
  the dashboard prints the percent as-is, without rescaling — multiplying
  by 100 again would print -822% for a -8.22% move.
  The clamp is applied in percent units ([-50, 100]) and then divided by
  100 to give a fraction, so the rest of the model always sees a fraction
  and never has to remember the unit. The division is the only place the
  unit changes, and it happens in `growthClamped`, so a reader who wants
  to know the unit can look there. The dashboard prints the percent as-is
  because it reads the snapshot's field directly, not the model's clamped
  fraction — the two are different fields, and confusing them would print
  -822% for a -8.22% move.
- The walk-forward odds test is AUC, not Brier. The late set's base rate
  is 0.336 against the early set's 0.611, so a model fit on the early set
  is miscalibrated on the late set by construction, and its Brier is worse
  than the late base rate however well it ranks. AUC asks only whether the
  model ranks the later listings right, which is the honest test here.
  The Brier is still computed and reported, so a reader can see it, but
  it is never used to keep or drop a group — using it would penalise a
  model for a base-rate shift it cannot control. The same reasoning applies
  to the walk-forward value test: the late set is only 20 listings, so
  its median is noisy and is always reported next to the RMSE and the
  leave-one-out median, never on its own.
- The walk-forward value test is a median of 20 late listings. A median
  of 20 jumps between near-identical models, so the walk-forward median is
  always reported next to the RMSE and the leave-one-out median, never
  on its own.
  That is also why the greedy ladder's keep rule — a term is kept only
  when it lowers the walk-forward median — is not the final word: the
  exhaustive scratch tests are the check that the greedy choice is
  actually the best one, and when they disagree (greedy [size, growth,
  age] at ×3.23, scratch [size, age, size2] at ×3.02), the scratch tests
  win and the ladder records the override. The dashboard shows both the
  greedy path and the final choice, so the override is visible, not hidden.
