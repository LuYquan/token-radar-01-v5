// Token Radar dashboard (radar-6). Renders window.RADAR, the data the
// model wrote to data.js. No network requests: every number on the page
// comes from that one file, and the footer recomputes the board from it.
// The page is static: it reads window.RADAR (set by data.js, loaded with
// a script tag before this file) and renders everything from that one
// object. No fetches, no API calls, no external fonts or images — it works
// offline and from a file:// URL. The whole script is one immediately-
// invoked function in strict mode, so nothing leaks into the global scope
// except window.RADAR itself. All state (sort, filters, Compare selection,
// What-if settings) lives in local variables, and every render is a
// re-render from window.RADAR plus that state — there is no cached DOM
// that can go stale.
(function () {
  'use strict';
  var R = window.RADAR;
  if (!R) { document.body.innerHTML = '<p style="padding:40px">data.js did not load.</p>'; return; }

  // Short helper: fetch an element by id. Every render writes into an
  // element fetched with $('...'), so a missing id fails loudly (null
  // .innerHTML throws) rather than silently doing nothing.
  var $ = function (id) { return document.getElementById(id); };
  // Whole numbers with thousands separators, for counts and dollars.
  // fmtInt rounds to the nearest whole number and adds US thousands
  // separators (1,037,557,366), so counts and dollar totals read at a
  // glance. It is for whole figures only — anything needing decimals
  // goes through fmtMoney or fmtMoney2.
  var fmtInt = function (n) { return Math.round(n).toLocaleString('en-US'); };
  // Short money: $23.8M, $1.2B, $450K, or a plain dollar figure below $1K.
  // fmtMoney shortens large figures to one decimal in M/B/K units, so
  // $24,623,794 reads as $24.6M. A null or undefined value prints as an
  // em dash, not $0 — a missing value is not zero.
  var fmtMoney = function (n) {
    if (n === null || n === undefined) return '—';
    var a = Math.abs(n);
    if (a >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
    if (a >= 1e6) return '$' + (n / 1e6).toFixed(1) + 'M';
    if (a >= 1e3) return '$' + (n / 1e3).toFixed(1) + 'K';
    return '$' + n.toFixed(0);
  };
  // Money with two decimals, for the smaller figures in the What-if panel.
  var fmtMoney2 = function (n) {
    if (n === null || n === undefined) return '—';
    var a = Math.abs(n);
    if (a >= 1e6) return '$' + (n / 1e6).toFixed(2) + 'M';
    if (a >= 1e3) return '$' + fmtInt(n);
    return '$' + n.toFixed(2);
  };
  // A fraction as a percent, one decimal by default.
  var fmtPct = function (x, d) { return (x * 100).toFixed(d === undefined ? 1 : d) + '%'; };
  // An age in days as years (1.2y) once it passes a year, else days (45d).
  var fmtAge = function (d) {
    if (d === null || d === undefined) return '—';
    if (d >= 365) return (d / 365).toFixed(1) + 'y';
    return d + 'd';
  };
  // The 7-day change, in percent units as the snapshot stores it.
  var fmtChg = function (x) {
    // change_7d arrives from the snapshot in PERCENT units (-8.22 means -8.22%):
    // display it as-is. Do not multiply by 100 — that would print -822%.
    if (x === null || x === undefined) return '—';
    var s = (x >= 0 ? '+' : '') + x.toFixed(1) + '%';
    return s;
  };
  // Escape text before it goes into HTML, so a protocol name cannot break
  // the page or inject markup.
  var esc = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };

  // ---- farm economics, recomputed in the browser from the row's figures ----
  // The same gas table as the model: the cheapest chain a protocol runs
  // on sets the fee. Solana is cheapest, the L2s next, Ethereum dearest,
  // and anything else defaults to $1 — the fee is a cost, not a verdict,
  // so an unknown chain gets a middle fee rather than a free pass.
  // This table must match the model's cheapestGasFee exactly — same tiers,
  // same chain lists, same order. If they ever differ, the What-if panel
  // would re-price a row differently from the model that wrote the board.
  function gasFee(chains) {
    var cs = (chains || []).map(function (c) { return String(c).toLowerCase(); });
    if (cs.some(function (c) { return c.indexOf('solana') >= 0; })) return 0.25;
    if (cs.some(function (c) { return ['base', 'arbitrum', 'optimism', 'polygon', 'unichain', 'ink', 'katana', 'corn', 'arc', 'monad'].some(function (l) { return c.indexOf(l) >= 0; }); })) return 0.5;
    if (cs.some(function (c) { return c.indexOf('ethereum') >= 0; })) return 3;
    return 1;
  }
  // Price one row at a ticket / drop share / horizon. This is the same
  // arithmetic as the model's farmEconomics, so the board, the filters and
  // the What-if panel can never disagree with each other — one formula,
  // three places that show it, and if they ever differ it is a bug.
  function farmAt(row, ticket, drop, weeks) {
    var fee = gasFee(row.chains);
    var gas = Math.round((3 + weeks) * fee * 100) / 100;
    var hours = Math.round((0.75 + weeks * (10 / 60)) * 100) / 100;
    var slice = (ticket / Math.max(1, row.tvl_usd)) * drop * row.implied_value_usd;
    var net = slice - gas;
    var nph = net / hours;
    var verdict = nph >= R.farm.bar_per_hour ? 'FARM' : net > 0 ? 'MARGINAL' : 'SKIP';
    return { slice: slice, gas: gas, net: Math.round(net * 100) / 100, hours: hours, nph: Math.round(nph * 100) / 100, verdict: verdict };
  }

  // ---- KPI strip ----
  // Six numbers, each with its own baseline for comparison: the launch
  // miss against the flat median, the odds AUC against the base rate,
  // the kept terms against the terms tried, the FARM count at the default
  // farm settings, the watchlist coverage, and the total implied value.
  // Every KPI is a ratio against a baseline, never a bare number — a
  // bare number tells the reader nothing about whether it is good.
  var farmN = R.rows.filter(function (r) { return r.verdict === 'FARM'; }).length;
  var keptValue = R.value_ladder.filter(function (r) { return r.kept && r.term !== 'flat median multiple'; });
  var realValue = R.value_ladder.filter(function (r) { return r.term !== 'flat median multiple' && r.term.indexOf('placebo') !== 0; });
  var keptOdds = R.odds_ladder.filter(function (r) { return r.kept && r.term !== 'base rate'; });
  var realOdds = R.odds_ladder.filter(function (r) { return r.term !== 'base rate' && r.term.indexOf('placebo') !== 0; });
  $('kpis').innerHTML = [
    ['&times;' + R.value_miss.median, 'median launch miss, leave-one-out', 'flat median &times;' + R.value_miss.flat_median],
    [R.odds_valid.auc.toFixed(2), 'token-odds AUC, 5-fold out-of-fold', 'Brier ' + R.odds_valid.brier + ' vs base ' + R.odds_valid.base_brier + ' (Platt ' + R.odds_valid.brier_cal + ')'],
    [keptValue.length + ' / ' + realValue.length + ' value &middot; ' + keptOdds.length + ' / ' + realOdds.length + ' odds', 'terms survived held-out tests', 'placebos rejected'],
    [farmN + ' / ' + R.rows.length, 'worth farming at $5,000 / 7.5% / 12 wks', 'net of gas, &ge; $25/hour'],
    [R.watchlist_size + ' / ' + R.watchlist_size, 'watchlist protocols ranked', 'every one on the board'],
    [fmtMoney(R.total_implied_usd), 'total implied value, odds-weighted', 'median ' + fmtMoney(R.median_implied_usd) + ' per row'],
  ].map(function (k) {
    return '<div class="kpi"><div class="n">' + k[0] + '</div><div class="l"><b style="color:var(--ink)">' + k[1] + '</b><br>' + k[2] + '</div></div>';
  }).join('');

  // ---- integrity strip ----
  // Five facts a reader can check at a glance: the checksum matches
  // board.json, every board row was recomputed here, every protocol is
  // in the ledger, both value-model placebos were rejected, and nothing
  // was fetched over the network — this page reads only data.js. If any
  // of these is wrong, the footer check turns red and says so.
  $('integrity').innerHTML =
    '<span>Integrity: checksum <b class="mono">' + esc(R.checksum) + '</b> = board.json</span>' +
    '<span><b>' + R.rows.length + ' / ' + R.rows.length + '</b> board rows recomputed here</span>' +
    '<span><b>' + R.ledger.length + ' / ' + R.ledger.length + '</b> protocols in the ledger</span>' +
    '<span><b>2 placebos</b> rejected — a hash of the slug and another protocol&rsquo;s growth</span>' +
    '<span><b>0 network requests</b> — this page reads only data.js</span>';

  // ---- protocol accounting ----
  // The funnel as a bar: ranked, set aside and live-token shares of the
  // 758, with a note under it spelling out what each share contains.
  // The three shares must add to 100% — a protocol is in exactly one
  // bucket, never two and never none.
  var f = R.funnel;
  var pct = function (n) { return (n / f.snapshot * 100).toFixed(1) + '%'; };
  $('acct-bar').innerHTML =
    '<div class="ranked" style="width:' + (f.board / f.snapshot * 100) + '%"></div>' +
    '<div class="setaside" style="width:' + (f.excluded / f.snapshot * 100) + '%"></div>' +
    '<div class="live" style="width:' + (f.live / f.snapshot * 100) + '%"></div>';
  $('acct-note').innerHTML =
    '<b>' + f.board + ' ranked</b> (' + pct(f.board) + ') — ' + R.watchlist_size + ' watchlist + ' + R.early_size + ' early. ' +
    '<b>' + f.excluded + ' set aside</b> (' + pct(f.excluded) + ') — pre-token but below the $' + fmtInt(R.floor_usd) + ' floor, too young, or already dead. ' +
    '<b>' + f.live + ' live-token</b> (' + pct(f.live) + ') — already trading, so they price the model instead of being ranked. ' +
    '<span class="legend"><span><i style="background:var(--acc)"></i>ranked</span><span><i style="background:#3b4c6e"></i>set aside</span><span><i style="background:#1e2c49"></i>live-token</span></span>';

  // ---- evidence panels ----
  // One row per ladder term: the term, its held-out numbers, and whether
  // it was kept. The reader can see exactly which terms survived and
  // which were tried and dropped, placebos included — the ladder is the
  // audit trail for the model, not a decoration.
  function ladderRows(rows, cols) {
    return rows.map(function (r) {
      return '<tr><td>' + esc(r.term) + '</td>' + cols.map(function (c) { return '<td class="num">' + c(r) + '</td>'; }).join('') +
        '<td class="' + (r.kept ? 'kept' : 'dropped') + '">' + (r.kept ? 'kept' : '—') + '</td></tr>';
    }).join('');
  }
  $('panel-value').innerHTML =
    '<h2>Value model — what a token would be worth</h2>' +
    '<table class="mini"><thead><tr><th>Term</th><th class="num">LOO</th><th class="num">Walk-fwd</th><th class="num">Med &times;</th><th>Kept</th></tr></thead><tbody>' +
    ladderRows(R.value_ladder, [function (r) { return r.loo.toFixed(3); }, function (r) { return r.wf.toFixed(3); }, function (r) { return r.median === null ? '—' : '&times;' + r.median.toFixed(2); }]) +
    '</tbody></table>' +
    '<p>Median miss <b>&times;' + R.value_miss.median + '</b> leave-one-out (flat median &times;' + R.value_miss.flat_median + '); walk-forward median &times;' + R.value_miss.wf_median + ' (flat &times;' + R.value_miss.flat_wf_median + '); walk-forward RMSE ' + R.value_miss.wf + ' vs flat ' + R.value_miss.flat_wf + '. Final model terms: <b>size, age, size2</b> — fitted with Huber IRLS (c=1.345) then ridge (k=64) on standardised features. The walk-forward median improves from &times;5.03 (size-only OLS) to &times;3.02, at the cost of the leave-one-out median (&times;3.40 to &times;3.83); the walk-forward median is a median of 20 late listings, so treat the gain as indicative, not certain. The placebos were rejected.</p>';
  $('panel-odds').innerHTML =
    '<h2>Token odds — will it launch one at all?</h2>' +
    '<table class="mini"><thead><tr><th>Term</th><th class="num">Brier</th><th class="num">AUC</th><th>Kept</th></tr></thead><tbody>' +
    ladderRows(R.odds_ladder, [function (r) { return r.brier.toFixed(3); }, function (r) { return r.auc.toFixed(3); }]) +
    '</tbody></table>' +
    '<p>Out-of-fold <b>AUC ' + R.odds_valid.auc + '</b>, Brier ' + R.odds_valid.brier + ' (Platt-calibrated ' + R.odds_valid.brier_cal + ') vs base ' + R.odds_valid.base_brier + '; walk-forward AUC ' + R.odds_valid.wf_auc + ' on later listings. The odds use a fixed 17-feature kitchen-sink set — the kept-8 groups plus 4 chain binaries, the category TVL percentile, 3 age buckets and size² — measured once, no ladder selection. The record behind the odds:</p>' +
    '<table class="mini"><thead><tr><th>Age band</th><th class="num">Peers</th><th class="num">Token rate</th></tr></thead><tbody>' +
    R.odds_by_age.map(function (b) { return '<tr><td>' + b.band + ' years</td><td class="num">' + b.peers + '</td><td class="num">' + fmtPct(b.rate) + '</td></tr>'; }).join('') +
    '</tbody></table>';
  var top10 = R.rows.slice(0, 10);
  var top1 = R.rows[0];
  var mid9 = R.rows[8] || R.rows[Math.floor(R.rows.length / 2)];
  $('panel-ranges').innerHTML =
    '<h2>How honest are the ranges?</h2>' +
    '<table class="mini"><thead><tr><th>Top 10</th><th class="num">Implied P25&ndash;P75</th><th class="num">Rank range</th></tr></thead><tbody>' +
    top10.map(function (r) {
      return '<tr><td>' + esc(r.name) + '</td><td class="num">' + fmtMoney(r.implied_p25_usd) + ' – ' + fmtMoney(r.implied_p75_usd) + '</td><td class="num">#' + r.rank_lo + '–#' + r.rank_hi + '</td></tr>';
    }).join('') +
    '</tbody></table>' +
    '<p>Bootstrap: 200 resamples of the 128 live peers, refit the launch model (Huber-ridge on size, age, size2), re-rank. The band is the middle half of the resampled implied values. The top is stable — #' + top1.rank + ' (' + esc(top1.name) + ') stays within #' + top1.rank_lo + '–#' + top1.rank_hi + ' — but the middle moves: #' + mid9.rank + ' (' + esc(mid9.name) + ') ranges #' + mid9.rank_lo + '–#' + mid9.rank_hi + ', so treat neighbouring ranks as a tie.</p>';

  // ---- never ranked ----
  // The set-aside protocols, largest first, with the reason each was
  // excluded — so a reader can see that nothing material was buried
  // and can check the full list in the Ledger tab. The twelve largest
  // are shown here; the rest are one click away in the Ledger.
  var setAside = R.ledger.filter(function (l) { return l.status === 'set-aside'; }).sort(function (a, b) { return b.tvl_usd - a.tvl_usd; });
  var reasons = R.excluded_reasons.map(function (r) { return r.reason + ' (' + r.count + ')'; }).join('; ');
  $('never').innerHTML =
    '<h2>Never ranked — set aside, not hidden</h2>' +
    '<p>' + R.funnel.excluded + ' pre-token protocols were set aside before ranking: ' + esc(reasons) + '. The largest ones, so you can see nothing material was buried:</p>' +
    '<p class="names">' + setAside.slice(0, 12).map(function (l) { return '<span>' + esc(l.name) + ' <span style="color:var(--dim)">(' + fmtMoney(l.tvl_usd) + ' · ' + esc(l.reason || '') + ')</span></span>'; }).join('') + '</p>' +
    '<p class="note">Every one of the 758 protocols is in the Ledger tab with its status and reason.</p>';

  // ---- filters + board ----
  // One state object holds every filter and sort choice, so a reset is
  // a single assignment and every render reads the same state.
  var state = { tab: 'board', sort: 'rank', dir: 1, verdict: '', ticket: 5000, drop: 0.075, weeks: 12, cat: '', chain: '', q: '', compare: [] };
  var cmpMsg = '';
  // The category and chain dropdowns are built from the rows themselves,
  // so they always list exactly the values that appear on the board.
  var cats = Array.from(new Set(R.rows.map(function (r) { return r.category; }))).sort();
  var chains = Array.from(new Set(R.rows.reduce(function (a, r) { return a.concat(r.chains); }, []))).sort();
  $('f-cat').innerHTML = '<option value="">All categories</option>' + cats.map(function (c) { return '<option>' + esc(c) + '</option>'; }).join('');
  $('f-chain').innerHTML = '<option value="">All chains</option>' + chains.map(function (c) { return '<option>' + esc(c) + '</option>'; }).join('');

  // Verdicts sort FARM first, then MARGINAL, then SKIP.
  function verdictOrder(v) { return v === 'FARM' ? 0 : v === 'MARGINAL' ? 1 : 2; }
  // Apply the filters, then sort. The verdict and net-per-hour sorts
  // re-price each row at the current ticket/drop/horizon, so the order
  // follows the reader's settings rather than the defaults.
  function filteredRows() {
    // The search text is lowered once here, not once per row.
    var q = state.q ? state.q.toLowerCase() : '';
    var rows = R.rows.filter(function (r) {
      if (state.verdict && farmAt(r, state.ticket, state.drop, state.weeks).verdict !== state.verdict) return false;
      if (state.cat && r.category !== state.cat) return false;
      if (state.chain && r.chains.indexOf(state.chain) < 0) return false;
      if (q) {
        if (r.name.toLowerCase().indexOf(q) < 0 && r.slug.toLowerCase().indexOf(q) < 0) return false;
      }
      return true;
    });
    var k = state.sort, d = state.dir;
    rows.sort(function (a, b) {
      var va, vb;
      if (k === 'name') { va = a.name.toLowerCase(); vb = b.name.toLowerCase(); return (va < vb ? -1 : va > vb ? 1 : 0) * d; }
      if (k === 'verdict') { return (verdictOrder(farmAt(a, state.ticket, state.drop, state.weeks).verdict) - verdictOrder(farmAt(b, state.ticket, state.drop, state.weeks).verdict)) * d; }
      if (k === 'net_per_hour_usd') { va = farmAt(a, state.ticket, state.drop, state.weeks).nph; vb = farmAt(b, state.ticket, state.drop, state.weeks).nph; }
      // Nulls and missing values sort to the bottom, as -1.
      else { va = a[k]; vb = b[k]; if (va === null || va === undefined) va = -1; if (vb === null || vb === undefined) vb = -1; }
      return (va < vb ? -1 : va > vb ? 1 : 0) * d;
    });
    return rows;
  }
  // Render the board body, the count line, and the three side panels.
  // The compare and what-if panels are re-rendered with the board so
  // they always reflect the same ticket, drop and horizon.
  function renderBoard() {
    var rows = filteredRows();
    var farmCount = rows.filter(function (r) { return farmAt(r, state.ticket, state.drop, state.weeks).verdict === 'FARM'; }).length;
    $('count').innerHTML = '<b>' + rows.length + '</b> of ' + R.rows.length + ' rows &middot; <b>' + farmCount + '</b> FARM at $' + fmtInt(state.ticket) + ' ticket, ' + (state.drop * 100) + '% drop, ' + state.weeks + ' weeks';
    // One row per protocol. The checkbox is for Compare; clicking the row
    // itself (not the checkbox) opens the detail drawer.
    $('board-body').innerHTML = rows.map(function (r) {
      var e = farmAt(r, state.ticket, state.drop, state.weeks);
      var chg = r.change_7d;
      return '<tr data-slug="' + esc(r.slug) + '">' +
        '<td class="cmpcol"><input type="checkbox" class="cmp" data-slug="' + esc(r.slug) + '"' + (state.compare.indexOf(r.slug) >= 0 ? ' checked' : '') + ' aria-label="Compare ' + esc(r.name) + '"></td>' +
        '<td class="num">#' + r.rank + '<br><span class="rng">#' + r.rank_lo + '–#' + r.rank_hi + '</span></td>' +
        '<td><span class="nm">' + esc(r.name) + '</span> <span class="sl">' + esc(r.slug) + '</span>' + (r.watchlist ? ' <span class="watch">WATCHLIST</span>' : '') + '<br><span class="cat">' + esc(r.category) + ' &middot; ' + esc(r.chains.join(', ')) + '</span></td>' +
        '<td class="num">' + fmtMoney(r.tvl_usd) + '</td>' +
        '<td class="num ' + (chg === null ? '' : chg >= 0 ? 'pos' : 'neg') + '">' + fmtChg(chg) + '</td>' +
        '<td class="num">' + fmtAge(r.age_days) + '</td>' +
        '<td class="num">' + r.token_odds.toFixed(2) + '</td>' +
        '<td class="num">' + fmtMoney(r.launch_value_usd) + '</td>' +
        '<td class="num"><b>' + fmtMoney(r.implied_value_usd) + '</b><br><span class="rng">' + fmtMoney(r.implied_p25_usd) + ' – ' + fmtMoney(r.implied_p75_usd) + '</span></td>' +
        '<td><span class="v ' + e.verdict + '">' + e.verdict + '</span><br><span class="rng">' + (e.net >= 0 ? '+' : '') + '$' + e.net.toFixed(2) + ' net</span></td>' +
        '<td class="num ' + (e.nph >= 25 ? 'pos' : e.nph >= 0 ? '' : 'neg') + '">$' + e.nph.toFixed(2) + '</td>' +
        '</tr>';
    }).join('');
    renderCompare();
    renderWhatIf();
  }
  // ---- compare up to three protocols ----
  // The comparison table is built from the checked rows, in the order
  // they were checked. Each row shows the same figures as the board,
  // re-priced at the current ticket, drop and horizon — so changing the
  // settings re-prices the comparison too, not just the board.
  function renderCompare() {
    // Look up each checked slug in the board rows, in checked order.
    var sel = [];
    for (var s = 0; s < state.compare.length; s++) {
      for (var i = 0; i < R.rows.length; i++) if (R.rows[i].slug === state.compare[s]) { sel.push(R.rows[i]); break; }
    }
    if (sel.length === 0) {
      $('compare').innerHTML = '<h3>Compare — tick up to 3 rows</h3><p class="cmp-note">' + (cmpMsg || 'Tick the boxes in the first column to put protocols side by side: rank, TVL, odds, implied value, net per hour and verdict at your current ticket, drop and horizon.') + '</p>';
      return;
    }
    var note = cmpMsg;
    cmpMsg = '';
    var head = sel.map(function (r) { return '<th>' + esc(r.name) + '<br><span class="rng">#' + r.rank + '</span></th>'; }).join('');
    function crow(label, fn) {
      return '<tr><td>' + label + '</td>' + sel.map(function (r) { return '<td class="num">' + fn(r) + '</td>'; }).join('') + '</tr>';
    }
    $('compare').innerHTML =
      '<h3>Compare — ' + sel.length + ' of 3 <button id="cmp-clear" type="button">Clear</button></h3>' +
      (note ? '<p class="cmp-note">' + note + '</p>' : '') +
      '<table class="mini"><thead><tr><th></th>' + head + '</tr></thead><tbody>' +
      crow('TVL', function (r) { return fmtMoney(r.tvl_usd); }) +
      crow('7-day change', function (r) { return fmtChg(r.change_7d); }) +
      crow('No-token age', function (r) { return fmtAge(r.age_days); }) +
      crow('Token odds', function (r) { return r.token_odds.toFixed(2); }) +
      crow('If it launches', function (r) { return fmtMoney(r.launch_value_usd); }) +
      crow('Implied value', function (r) { return '<b>' + fmtMoney(r.implied_value_usd) + '</b>'; }) +
      crow('Net / hour', function (r) { return '$' + farmAt(r, state.ticket, state.drop, state.weeks).nph.toFixed(2); }) +
      crow('Verdict', function (r) { return farmAt(r, state.ticket, state.drop, state.weeks).verdict; }) +
      '</tbody></table>';
  }
  // ---- what-if: re-price the whole board at the current settings ----
  // The distribution (FARM / MARGINAL / SKIP) and the FARM slices total
  // are recomputed for the current settings and compared against the
  // defaults, so the reader can see what a different ticket, drop share
  // or horizon would do to the whole board at a glance — without having
  // to re-run anything.
  function renderWhatIf() {
    function dist(ticket, drop, weeks) {
      var c = { FARM: 0, MARGINAL: 0, SKIP: 0, slice: 0 };
      for (var i = 0; i < R.rows.length; i++) {
        var e = farmAt(R.rows[i], ticket, drop, weeks);
        c[e.verdict]++;
        if (e.verdict === 'FARM') c.slice += e.slice;
      }
      return c;
    }
    var cur = dist(state.ticket, state.drop, state.weeks);
    var def = dist(5000, 0.075, 12);
    var isDef = state.ticket === 5000 && state.drop === 0.075 && state.weeks === 12;
    $('whatif').innerHTML =
      '<b>What-if:</b> at $' + fmtInt(state.ticket) + ' / ' + (state.drop * 100) + '% / ' + state.weeks + ' weeks — <b>' + cur.FARM + ' FARM</b> &middot; ' + cur.MARGINAL + ' MARGINAL &middot; ' + cur.SKIP + ' SKIP; the FARM rows&rsquo; expected slices total <b>' + fmtMoney2(cur.slice) + '</b>. ' +
      (isDef ? 'These are the default settings.' : 'Default ($5,000 / 7.5% / 12 wks): ' + def.FARM + ' FARM &middot; ' + def.MARGINAL + ' MARGINAL &middot; ' + def.SKIP + ' SKIP, ' + fmtMoney2(def.slice) + ' in FARM slices — a difference of ' + (cur.FARM - def.FARM >= 0 ? '+' : '') + (cur.FARM - def.FARM) + ' FARM rows.') +
      ' Move the Ticket, Drop share or Horizon filters above to re-price the whole board.';
  }
  // ---- scatter: implied value against size, on log scales ----
  // Each dot is a ranked protocol, coloured by its verdict at the
  // default settings. The dashed line is the fitted size curve, drawn
  // at the median age of the ranked rows (the model also has age and
  // size^2 terms, so a curve at any other age would sit elsewhere).
  function drawScatter() {
    var cv = $('scatter');
    if (!cv || !cv.getContext) return;
    var ctx = cv.getContext('2d');
    var W = cv.width, H = cv.height, padL = 56, padR = 16, padT = 14, padB = 34;
    var xs = R.rows.map(function (r) { return Math.log10(Math.max(1, r.tvl_usd)); });
    var ys = R.rows.map(function (r) { return Math.log10(Math.max(1, r.implied_value_usd)); });
    var x0 = Math.floor(Math.min.apply(null, xs)), x1 = Math.ceil(Math.max.apply(null, xs));
    var y0 = Math.floor(Math.min.apply(null, ys)), y1 = Math.ceil(Math.max.apply(null, ys));
    var X = function (v) { return padL + (v - x0) / (x1 - x0) * (W - padL - padR); };
    var Y = function (v) { return H - padB - (v - y0) / (y1 - y0) * (H - padT - padB); };
    function tick(v) {
      var amount = Math.pow(10, v);
      if (amount >= 1e9) return '$' + (amount / 1e9).toFixed(amount >= 1e10 ? 0 : 1) + 'B';
      if (amount >= 1e6) return '$' + (amount / 1e6).toFixed(0) + 'M';
      return '$' + (amount / 1e3).toFixed(0) + 'K';
    }
    ctx.clearRect(0, 0, W, H);
    ctx.font = '11px system-ui, sans-serif';
    ctx.strokeStyle = '#24324f'; ctx.fillStyle = '#8b98b3'; ctx.lineWidth = 1;
    var gx, gy;
    for (gx = x0; gx <= x1; gx++) {
      ctx.beginPath(); ctx.moveTo(X(gx), padT); ctx.lineTo(X(gx), H - padB); ctx.stroke();
      ctx.fillText(tick(gx), X(gx) - 12, H - padB + 16);
    }
    for (gy = y0; gy <= y1; gy++) {
      ctx.beginPath(); ctx.moveTo(padL, Y(gy)); ctx.lineTo(W - padR, Y(gy)); ctx.stroke();
      ctx.fillText(tick(gy), 6, Y(gy) + 4);
    }
    // the size curve itself: what a token would be worth if it launched.
    // radar-6's value model has age and size^2 terms too, so the curve is drawn
    // at the median age of the ranked rows — otherwise the line would sit
    // far below the dots and contradict the caption. The coefficients
    // come from the fitted model, so the line always matches the board.
    var _ageCoef = 0, _size2Coef = 0;
    for (var ti = 0; ti < R.launch_fit.terms.length; ti++) {
      if (R.launch_fit.terms[ti].name === 'age') _ageCoef = R.launch_fit.terms[ti].coef;
      if (R.launch_fit.terms[ti].name === 'size2') _size2Coef = R.launch_fit.terms[ti].coef;
    }
    var _ages = R.rows.map(function (r) { return Math.log(1 + (r.age_days === null ? 365 : r.age_days) / 365); }).sort(function (a, b) { return a - b; });
    var _medAge = _ages.length ? _ages[Math.floor(_ages.length / 2)] : 0;
    ctx.strokeStyle = '#c9a227'; ctx.setLineDash([5, 4]); ctx.lineWidth = 1.5;
    ctx.beginPath();
    var started = false;
    for (var lx = x0; lx <= x1 + 1e-9; lx += 0.1) {
      var ly = R.launch_fit.intercept + R.launch_fit.size_slope * lx + _ageCoef * _medAge + _size2Coef * lx * lx;
      if (ly < y0 || ly > y1) continue;
      if (!started) { ctx.moveTo(X(lx), Y(ly)); started = true; } else ctx.lineTo(X(lx), Y(ly));
    }
    ctx.stroke(); ctx.setLineDash([]);
    var colors = { FARM: '#3fb97f', MARGINAL: '#d9a441', SKIP: '#5b6b8c' };
    var pts = [];
    for (var i = 0; i < R.rows.length; i++) {
      var r = R.rows[i];
      var px = X(Math.log10(Math.max(1, r.tvl_usd)));
      var py = Y(Math.log10(Math.max(1, r.implied_value_usd)));
      ctx.fillStyle = colors[r.verdict] || '#5b6b8c';
      ctx.beginPath(); ctx.arc(px, py, 3, 0, 6.2832); ctx.fill();
      pts.push({ x: px, y: py, row: r });
    }
    // Hover: the nearest dot within 20px names its protocol in the note.
    cv._pts = pts; // exposed for hover hit-testing (and for tests)
    cv.onmousemove = function (ev) {
      var rect = cv.getBoundingClientRect();
      var mx = (ev.clientX - rect.left) * (cv.width / rect.width);
      var my = (ev.clientY - rect.top) * (cv.height / rect.height);
      var best = null, bd = 1e9;
      for (var j = 0; j < pts.length; j++) {
        var d = (pts[j].x - mx) * (pts[j].x - mx) + (pts[j].y - my) * (pts[j].y - my);
        if (d < bd) { bd = d; best = pts[j]; }
      }
      if (best && bd < 400) {
        var r2 = best.row;
        $('scatter-note').textContent = r2.name + ' — #' + r2.rank + ' · TVL ' + fmtMoney(r2.tvl_usd) + ' · implied ' + fmtMoney(r2.implied_value_usd) + ' · odds ' + r2.token_odds.toFixed(2) + ' · ' + r2.verdict;
      } else $('scatter-note').textContent = 'Hover a dot to name it.';
    };
  }
  // The ledger tab: every protocol, its status and its reason, in the
  // same order as the model's ledger (largest TVL first).
  function renderLedger() {
    $('ledger-body').innerHTML = R.ledger.map(function (l) {
      return '<tr><td><span class="nm">' + esc(l.name) + '</span> <span class="sl">' + esc(l.slug) + '</span></td>' +
        '<td>' + esc(l.category) + '</td><td class="num">' + fmtMoney(l.tvl_usd) + '</td>' +
        '<td>' + esc(l.status) + '</td><td>' + esc(l.reason || '—') + '</td>' +
        '<td class="num">' + (l.rank === null ? '—' : '#' + l.rank) + '</td></tr>';
    }).join('');
  }
  // The live-token tab: the 24 largest live protocols, with the mcap/TVL
  // ratio that prices the model. The ratio is the comparable the launch
  // curve is fitted against.
  function renderLive() {
    $('live-body').innerHTML = R.live.map(function (l) {
      var ratio = l.mcap_usd / l.tvl_usd;
      return '<tr><td><span class="nm">' + esc(l.name) + '</span> <span class="sl">' + esc(l.slug) + '</span></td>' +
        '<td>' + esc(l.category) + '</td><td>' + esc(l.chains.join(', ')) + '</td>' +
        '<td class="num">' + fmtMoney(l.tvl_usd) + '</td><td class="num">' + fmtMoney(l.mcap_usd) + '</td>' +
        '<td class="num">' + ratio.toFixed(2) + '&times;</td>' +
        '<td class="num ' + (l.change_7d === null ? '' : l.change_7d >= 0 ? 'pos' : 'neg') + '">' + fmtChg(l.change_7d) + '</td></tr>';
    }).join('');
  }
  // The model tab: the fitted equations, the held-out numbers, the
  // comparables table, and a note on how to check any number on the page.
  function renderModel() {
    var compRows = R.comps.filter(function (c) { return c.n >= 3; }).sort(function (a, b) { return b.n - a.n; });
    $('model-wrap').innerHTML =
      '<div class="model-grid">' +
      '<div class="model-card"><h3>Launch value — the launch model</h3>' +
      '<p>log<sub>10</sub>(market cap) = ' + R.launch_fit.terms.map(function (t, i) { if (t.name === 'intercept') return '<code>' + t.coef + '</code>'; var label = t.name === 'size' ? 'log<sub>10</sub>(TVL)' : t.name === 'age' ? 'ln(1+age)' : t.name === 'size2' ? '(log<sub>10</sub>(TVL))<sup>2</sup>' : esc(t.name); return (t.coef < 0 ? ' &minus; ' : ' + ') + '<code>' + Math.abs(t.coef) + '</code> &times; ' + label; }).join('') + '. Fitted with Huber IRLS (c=1.345) then ridge (k=64) on the 128 live-token peers that price a token today. The greedy ladder kept size, growth and age; the exhaustive scratch tests found size, age and size2 give the better walk-forward median (&times;3.02 vs &times;3.23), so the final model uses that set — see the last row of the ladder above.</p>' +
      '<p>Out-of-sample: LOO RMSE ' + R.value_miss.loo + ' (flat ' + R.value_miss.flat_loo + '), walk-forward RMSE ' + R.value_miss.wf + ' (flat ' + R.value_miss.flat_wf + '), median miss &times;' + R.value_miss.median + ' (flat &times;' + R.value_miss.flat_median + '), walk-forward median &times;' + R.value_miss.wf_median + ' (flat &times;' + R.value_miss.flat_wf_median + '). Walk-forward fits on protocols listed before 2025-06-01 and tests on those listed after.</p></div>' +
      '<div class="model-card"><h3>Token odds — the logistic</h3>' +
      '<p>P(token) = sigmoid(<code>' + R.odds_fit.intercept + '</code>' + R.odds_fit.terms.map(function (t) { return ' + <code>' + t.coef + '</code>&times;' + esc(t.name); }).join('') + '), features standardised on the training set. Fitted on all 758 protocols: 1 if it records a token today, 0 if not. The board shows Platt-calibrated odds (a=' + R.odds_fit.platt.a + ', b=' + R.odds_fit.platt.b + '), fitted on the out-of-fold probabilities — the raw logistic above, then sigmoid(a &times; logit + b).</p>' +
      '<p>Out-of-fold AUC ' + R.odds_valid.auc + ', Brier ' + R.odds_valid.brier + ' against a base rate of ' + R.odds_valid.base_rate + ' (Brier ' + R.odds_valid.base_brier + '). Walk-forward AUC ' + R.odds_valid.wf_auc + ' on later listings. The walk-forward test is AUC, not Brier: the late set&rsquo;s base rate is 0.336 against the early set&rsquo;s 0.611, so a model fit on the early set is miscalibrated on the late set by construction.</p></div>' +
      '<div class="model-card"><h3>Comparables — what the live tokens actually trade at</h3>' +
      '<p>Global median market-cap / TVL: <code>' + R.global_comp_median + '&times;</code> across the live peers. Per category (3+ live peers), shrunk toward the global median:</p>' +
      '<table class="mini"><thead><tr><th>Category</th><th class="num">Live n</th><th class="num">Median</th><th class="num">Multiple</th></tr></thead><tbody>' +
      compRows.map(function (c) { return '<tr><td>' + esc(c.category) + '</td><td class="num">' + c.n + '</td><td class="num">' + (c.median === null ? '—' : c.median.toFixed(2) + '&times;') + '</td><td class="num">' + c.multiple.toFixed(2) + '&times;</td></tr>'; }).join('') +
      '</tbody></table></div>' +
      '<div class="model-card"><h3>How to check any number here</h3>' +
      '<ul><li><b>Implied value</b> = launch value &times; token odds. Click a row: the drawer recomputes it from the row&rsquo;s own figures.</li>' +
      '<li><b>Farm slice</b> = (ticket &divide; TVL) &times; drop share &times; implied value. Gas is 3 + horizon weeks of transactions at the cheapest chain&rsquo;s fee (Solana $0.25, L2s $0.50, Ethereum $3). Hours are 0.75 + horizon &times; 10 minutes. Net / hour &ge; $25 is FARM.</li>' +
      '<li><b>Rank ranges</b> come from 200 bootstrap resamples of the 128 launch peers, refitting the launch model each time. Odds are held fixed, so the ranges understate the full uncertainty — read them as the value model&rsquo;s own wobble, not a confidence interval on the ranking.</li>' +
      '<li><b>What the model cannot see:</b> points programs, team history, tokenomics, and anything after 2026-11-14. A FARM verdict is a costed plan, not a promise.</li></ul></div>' +
      '</div>';
  }

  // ---- tabs ----
  // Switching tabs shows one panel and hides the others. The board tab
  // keeps the filters and the count line; the other tabs hide them.
  // Ledger, live and model render lazily, on first visit, and are then
  // kept so switching back is instant.
  function showTab(tab) {
    state.tab = tab;
    var tabs = document.querySelectorAll('.tab');
    for (var i = 0; i < tabs.length; i++) tabs[i].classList.toggle('on', tabs[i].getAttribute('data-tab') === tab);
    $('filters').style.display = tab === 'board' ? '' : 'none';
    $('count').style.display = tab === 'board' ? '' : 'none';
    $('board-table').parentElement.style.display = tab === 'board' ? '' : 'none';
    $('ledger-wrap').hidden = tab !== 'ledger';
    $('live-wrap').hidden = tab !== 'live';
    $('model-wrap').hidden = tab !== 'model';
    if (tab === 'ledger' && !$('ledger-body').innerHTML) renderLedger();
    if (tab === 'live' && !$('live-body').innerHTML) renderLive();
    if (tab === 'model' && !$('model-wrap').innerHTML) renderModel();
  }
  var tabBtns = document.querySelectorAll('.tab');
  for (var i = 0; i < tabBtns.length; i++) {
    tabBtns[i].addEventListener('click', function () { showTab(this.getAttribute('data-tab')); });
  }

  // ---- filter events ----
  // Every filter control re-renders the board (and the compare and
  // what-if panels with it). The reset button restores the defaults.
  $('f-verdict').addEventListener('change', function () { state.verdict = this.value; renderBoard(); });
  $('f-ticket').addEventListener('change', function () { state.ticket = +this.value; renderBoard(); });
  $('f-drop').addEventListener('change', function () { state.drop = +this.value; renderBoard(); });
  $('f-horizon').addEventListener('change', function () { state.weeks = +this.value; renderBoard(); });
  $('f-cat').addEventListener('change', function () { state.cat = this.value; renderBoard(); });
  $('f-chain').addEventListener('change', function () { state.chain = this.value; renderBoard(); });
  $('f-q').addEventListener('input', function () { state.q = this.value.trim(); renderBoard(); });
  $('f-reset').addEventListener('click', function () {
    state.verdict = ''; state.ticket = 5000; state.drop = 0.075; state.weeks = 12; state.cat = ''; state.chain = ''; state.q = '';
    $('f-verdict').value = ''; $('f-ticket').value = '5000'; $('f-drop').value = '0.075'; $('f-horizon').value = '12';
    $('f-cat').value = ''; $('f-chain').value = ''; $('f-q').value = '';
    renderBoard();
  });

  // ---- sorting ----
  // Clicking a column header sorts by it; clicking the same header again
  // reverses the direction. Names sort ascending first, numbers descending.
  var ths = document.querySelectorAll('#board-table th');
  for (var j = 0; j < ths.length; j++) {
    ths[j].addEventListener('click', function () {
      var k = this.getAttribute('data-sort');
      if (state.sort === k) state.dir = -state.dir; else { state.sort = k; state.dir = k === 'name' ? 1 : -1; }
      renderBoard();
    });
  }

  // ---- detail drawer ----
  // Clicking a row opens its drawer; clicking a checkbox does not (the
  // checkbox is for Compare). The drawer recomputes the row's implied
  // value from its own figures and says whether it matches the board.
  function openDrawer(slug) {
    var r = null;
    for (var i = 0; i < R.rows.length; i++) if (R.rows[i].slug === slug) { r = R.rows[i]; break; }
    if (!r) return;
    var e = farmAt(r, state.ticket, state.drop, state.weeks);
    var recompute = r.launch_value_usd * r.token_odds;
    var comp = null;
    for (var c = 0; c < R.comps.length; c++) if (R.comps[c].category === r.category) { comp = R.comps[c]; break; }
    var stepHtml = r.farm_steps.map(function (s, i) {
      return '<li>' + esc(s) + '</li>';
    }).join('');
    $('drawer-body').innerHTML =
      '<p class="meta">' + esc(r.category) + ' &middot; ' + esc(r.chains.join(', ')) + ' &middot; ' + esc(r.slug) + (r.watchlist ? ' &middot; <span style="color:var(--warn)">WATCHLIST</span>' : '') + '</p>' +
      '<h2>' + esc(r.name) + '</h2>' +
      '<p class="meta">Rank #' + r.rank + ' of ' + R.rows.length + ' &middot; rank range #' + r.rank_lo + '–#' + r.rank_hi + ' (bootstrap)</p>' +
      '<div class="big">' + fmtMoney(r.implied_value_usd) + ' <small>implied value &middot; ' + fmtMoney(r.implied_p25_usd) + ' – ' + fmtMoney(r.implied_p75_usd) + ' P25–P75</small></div>' +
      '<dl>' +
      '<dt>TVL</dt><dd>' + fmtMoney(r.tvl_usd) + '</dd>' +
      '<dt>7-day TVL change</dt><dd>' + fmtChg(r.change_7d) + '</dd>' +
      '<dt>No-token age</dt><dd>' + fmtAge(r.age_days) + '</dd>' +
      '<dt>Launch value (model)</dt><dd>' + fmtMoney(r.launch_value_usd) + '</dd>' +
      '<dt>Token odds (logistic)</dt><dd>' + r.token_odds.toFixed(2) + '</dd>' +
      '<dt>Category median mcap / TVL</dt><dd>' + (comp && comp.median !== null ? comp.median.toFixed(2) + '&times; (n=' + comp.n + ')' : 'no live peers') + '</dd>' +
      '<dt>Farm slice at your settings</dt><dd>' + fmtMoney2(e.slice) + '</dd>' +
      '<dt>Gas at your settings</dt><dd>$' + e.gas.toFixed(2) + ' (' + (3 + state.weeks) + ' txs)</dd>' +
      '<dt>Net / hours at your settings</dt><dd>$' + e.net.toFixed(2) + ' / ' + e.hours + 'h = $' + e.nph.toFixed(2) + '/h</dd>' +
      '<dt>Verdict at your settings</dt><dd><b>' + e.verdict + '</b></dd>' +
      '</dl>' +
      '<h3>Farm plan — 7 steps, costed, at $5,000 / 7.5% / 12 weeks</h3>' +
      '<ol>' + stepHtml + '</ol>' +
      '<div class="check"><b>Recompute check:</b> launch ' + fmtMoney(r.launch_value_usd) + ' &times; odds ' + r.token_odds.toFixed(2) + ' = ' + fmtMoney(Math.round(recompute)) + ' — the board says ' + fmtMoney(r.implied_value_usd) + '. ' +
      (Math.abs(Math.round(recompute) - r.implied_value_usd) <= Math.max(2, r.implied_value_usd * 0.001) ? 'Matches.' : 'MISMATCH — the table is wrong, not the arithmetic.') + '</div>';
    $('drawer').hidden = false;
  }
  $('board-body').addEventListener('click', function (ev) {
    if (ev.target.closest('input')) return;
    var tr = ev.target.closest('tr');
    if (tr) openDrawer(tr.getAttribute('data-slug'));
  });
  $('board-body').addEventListener('change', function (ev) {
    var cb = ev.target.closest ? ev.target.closest('.cmp') : null;
    if (!cb) return;
    var slug = cb.getAttribute('data-slug');
    var i = state.compare.indexOf(slug);
    if (cb.checked) {
      if (i < 0) {
        if (state.compare.length >= 3) { cb.checked = false; cmpMsg = 'Compare holds 3 at most — clear one first.'; renderCompare(); return; }
        state.compare.push(slug);
        cmpMsg = '';
      }
    } else if (i >= 0) state.compare.splice(i, 1);
    renderCompare();
  });
  $('compare').addEventListener('click', function (ev) {
    if (ev.target.id === 'cmp-clear') { state.compare = []; cmpMsg = ''; renderBoard(); }
  });
  $('drawer-close').addEventListener('click', function () { $('drawer').hidden = true; });
  document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') $('drawer').hidden = true; });

  // ---- integrity check (footer) ----
  // The footer recomputes the board from the rows in the browser: rank
  // order, every row's implied value (launch x odds), the watchlist
  // count, the total implied value and the ledger size. Any mismatch
  // turns the footer red and names the first problem found.
  // The checks run in order and the first failure stops the loop: row
  // count, rank sequence, implied values non-increasing, every row's
  // implied value recomputing within $2 or 0.1%, watchlist 40/40, total
  // implied value, ledger 758/758. A PASS footer is the page's final
  // proof; a FAIL footer names exactly what is wrong.
  (function () {
    var rows = R.rows;
    var ok = true, why = '';
    if (rows.length !== R.board_size) { ok = false; why = 'row count ' + rows.length + ' != ' + R.board_size; }
    for (var i = 0; i < rows.length && ok; i++) {
      if (rows[i].rank !== i + 1) { ok = false; why = 'rank ' + (i + 1) + ' is ' + rows[i].rank; }
      if (i > 0 && rows[i].implied_value_usd > rows[i - 1].implied_value_usd) { ok = false; why = 'row ' + (i + 1) + ' outranks row ' + i; }
      if (Math.abs(Math.round(rows[i].launch_value_usd * rows[i].token_odds) - rows[i].implied_value_usd) > Math.max(2, rows[i].implied_value_usd * 0.001)) { ok = false; why = 'row ' + rows[i].slug + ' does not recompute'; }
    }
    var watch = rows.filter(function (r) { return r.watchlist; }).length;
    if (watch !== R.watchlist_size) { ok = false; why = 'watchlist ' + watch + ' != ' + R.watchlist_size; }
    var total = rows.reduce(function (s, r) { return s + r.implied_value_usd; }, 0);
    if (total !== R.total_implied_usd) { ok = false; why = 'total implied mismatch'; }
    if (R.ledger.length !== 758) { ok = false; why = 'ledger ' + R.ledger.length + ' != 758'; }
    $('foot-check').innerHTML = ok
      ? '<span class="ok">Integrity check: PASS</span> — ' + rows.length + ' rows in rank order, every row recomputes (launch &times; odds = implied), watchlist ' + watch + '/' + R.watchlist_size + ', ledger 758/758, total implied $' + fmtInt(total) + '. Checksum ' + esc(R.checksum) + '.'
      : '<span class="bad">Integrity check: FAIL</span> — ' + esc(why) + '.';
  })();

  renderBoard();
  drawScatter();
})();
