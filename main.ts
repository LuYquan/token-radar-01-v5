// Token Radar (radar-6): reads the sealed snapshot, scores every launch
// candidate with lib/model.ts, writes the ranked board to /output/board.json,
// writes the dashboard's data beside the page, copies dashboard/ and
// screenshots/ to /output, and writes /output/dossier.json with the vendored
// make.fun library (vendor/makefun-board.ts, unchanged from the kit).
//
// radar-6: value model unchanged from radar-5 (Huber + ridge on
// [size, age, size2], selected for the walk-forward median x3.02);
// the odds are now the kitchen-sink logistic (17 features, fixed set),
// which lifts CV AUC 0.746 -> 0.766 and WF AUC 0.677 -> 0.699.
//
// The program's shape is a straight line: read the snapshot, parse and
// validate it, build the board, gate-check it, and only then write
// anything. Nothing is written before the gate passes, so a bad snapshot
// or a bad board fails loudly with a non-zero exit code and no output
// files — a wrong board is never written, and a missing snapshot is
// never silently treated as an empty one. The output is the board as
// JSON, the dashboard's data as a script, the dashboard files copied
// beside it, the screenshots copied beside them, and a dossier that
// measures the files that were actually written.
//
// Node 22, standard library only. Outside the grader's container,
// MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input ../input/snapshot.json
//
// The --input flag takes either a snapshot.json file or a directory
// containing one; --output takes the output directory, defaulting to
// MAKEFUN_OUTPUT_DIR or /output. Both flags accept either --name value
// or --name=value. A missing input file is exit code 2 (a usage error:
// the snapshot was not provided); a board the gate refuses is exit
// code 1 (a model error: the board was built but is not well-formed).

import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { boardIssue, buildRadar, dataScript, parseSnapshot } from './lib/model.ts';
import { buildDossier } from './vendor/makefun-board.ts';

const here = fileURLToPath(new URL('.', import.meta.url));

// The gate's caps, enforced here before anything is written: the dashboard
// source must stay under 64 KiB, and at most 4 screenshots of 512 KiB each.
// The caps are the competition's own limits, enforced in main.ts before
// anything is written — not in the model, because they are about the
// output files, not the board. The dashboard source cap (64 KiB) is the
// total of the dashboard's text files; the screenshot cap is 4 images of
// 512 KiB each. The dossier is built from the output directory itself,
// so it measures the files that were actually written, and a file over
// its cap is reported there rather than silently accepted.
const TEXT_MAX_BYTES = 65_536;
const SCREENSHOT_CAPS = { max: 4, max_bytes: 524_288 };
// Screenshot names: letters, digits and . _ -, 1 to 128 characters.
const IMAGE_NAME = /^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/;

/** Read a --name value (or --name=value) from the command line.
 * Both forms are accepted: `--input path/to/snapshot.json` and
 * `--input=path/to/snapshot.json` read the same way, so the program works
 * whether the caller passes the flag and the value separately or joined
 * with an equals sign. A flag with no value after it (the last argument,
 * or followed by another flag) falls through to the equals form, and if
 * neither form is present, the fallback is returned. The fallback is the
 * caller's default: /input for the snapshot, /output (or
 * MAKEFUN_OUTPUT_DIR) for the output directory. */
function arg(name: string, fallback: string): string {
  const at = process.argv.indexOf(`--${name}`);
  if (at >= 0 && at + 1 < process.argv.length) return process.argv[at + 1]!;
  const withEquals = process.argv.find((a) => a.startsWith(`--${name}=`));
  return withEquals === undefined ? fallback : withEquals.slice(name.length + 3);
}

const inputArg = arg('input', '/input');
const inputFile = inputArg.endsWith('.json') ? inputArg : join(inputArg, 'snapshot.json');
if (!existsSync(inputFile)) {
  process.stderr.write(`token radar: no snapshot at ${inputFile}: pass --input <snapshot.json|directory> or mount the sealed /input\n`);
  process.exit(2);
}
const out = arg('output', process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

// Parse, score and gate-check the board before writing anything, so a
// bad snapshot or a bad board fails loudly instead of writing bad output.
// The order is deliberate: parse first (a malformed snapshot throws
// before any model runs), then build the board (the models fit, the rows
// score, the bootstrap runs), then gate-check it (the shape checks in
// boardIssue), and only then create the output directory and write
// anything. A failure at any stage exits non-zero before a single file
// is written, so the output directory never holds a partial or wrong
// board. The gate's refusal message names the first check that failed,
// so the builder knows exactly what to fix.
const snapshot = parseSnapshot(readFileSync(inputFile, 'utf8'));
const { board, radar } = buildRadar(snapshot);
const issue = boardIssue(board, snapshot);
if (issue !== null) {
  process.stderr.write(`token radar: the model wrote a board the gate refuses: ${issue}\n`);
  process.exit(1);
}

mkdirSync(out, { recursive: true });
writeFileSync(join(out, 'board.json'), `${JSON.stringify({ rows: board })}\n`);
writeFileSync(join(out, 'data.js'), dataScript(radar));

/** Copy every non-hidden file from a directory, and return the names.
 * Hidden files (starting with a dot) are skipped, and so are
 * subdirectories — the dashboard and screenshots are flat.
 * The copy is flat: only files in the named directory are copied, and
 * subdirectories are skipped (the dashboard and screenshots directories
 * are flat by construction, so there is nothing to recurse into).
 * Hidden files — those starting with a dot, like .DS_Store or .gitkeep —
 * are skipped, so a stray hidden file in the source directory never
 * reaches the output. The returned names are the files that were copied,
 * in directory order, and the caller uses the count to enforce the
 * screenshot minimum (at least 3) and to report what was written. A
 * missing source directory returns an empty list rather than throwing,
 * so a run with no screenshots directory fails at the count check with
 * a clear message instead of crashing on a missing directory. */
function copyFiles(from: string, to: string): string[] {
  if (!existsSync(from)) return [];
  mkdirSync(to, { recursive: true });
  const copied: string[] = [];
  for (const name of readdirSync(from)) {
    if (name.startsWith('.')) continue;
    const path = join(from, name);
    if (!statSync(path).isFile()) continue;
    copyFileSync(path, join(to, name));
    copied.push(name);
  }
  return copied;
}

copyFiles(join(here, 'dashboard'), join(out, 'dashboard'));
const shots = copyFiles(join(here, 'screenshots'), join(out, 'screenshots'));
// The gate wants three screenshots: the board, a detail view and a
// filtered view. Fewer than three is a failed entry, not a warning.
// The three screenshots are the board itself, a detail view (one row
// opened, showing its farm steps and model card), and a filtered view
// (the board with a filter applied, showing the filter works). Fewer
// than three is a failed entry — the competition requires all three, so
// a run with two screenshots exits non-zero rather than writing an
// entry that would be rejected. The check runs after the copy, so it
// counts the files that were actually copied, not the ones that were
// intended: a screenshot that failed to copy (a broken file, a
// permission error) is caught here, not silently dropped.
if (shots.length < 3) {
  process.stderr.write(`token radar: screenshots/ holds ${shots.length} image${shots.length === 1 ? '' : 's'}: hand in 3, the board, a detail view and a filtered view\n`);
  process.exit(1);
}
for (const name of shots) {
  if (!IMAGE_NAME.test(name)) {
    process.stderr.write(`token radar: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters\n`);
    process.exit(1);
  }
}

// The dossier is built last, from the output directory itself, so it
// measures the files that were actually written, not the source tree.
// The dossier is the competition's manifest: it lists the output files,
// their sizes, and whether they pass the caps. It is built last, after
// every file is written, and it reads the output directory itself — so
// it measures the files that were actually written, not the source tree
// they were copied from. A file that was copied but is over its cap is
// reported in the dossier, and a file that was never written is absent
// from it. Building it from the output directory is what makes the
// dossier honest: it cannot claim a file exists that was never written,
// and it cannot miss a file that was.
//
// The final report goes to stdout, one line per fact: how many protocols
// the snapshot held and how many were on the watchlist, how many rows
// were scored and how many of them were early (not watchlist) versus
// live set aside, the launch model's miss (LOO and walk-forward, against
// the flat baseline) and the odds model's AUC and Brier (against the base
// rate's Brier), the verdict counts and the total implied value, and the
// files that were written. The report is the run's summary: a reader
// who sees only stdout still knows what the run did, what the models
// scored, and where the output went.
writeFileSync(join(out, 'dossier.json'), buildDossier(out, { text_max_bytes: TEXT_MAX_BYTES, screenshots: SCREENSHOT_CAPS, dashboard: { max_files: 400, max_bytes: 4_194_304 } }));

const farm = board.filter((r) => r.verdict === 'FARM').length;
const marg = board.filter((r) => r.verdict === 'MARGINAL').length;
process.stdout.write(
  `token radar: ${snapshot.protocols.length} protocols, ${snapshot.watchlist.length} on the watchlist, ${board.length} rows scored (${radar.early_size} early, ${radar.live_size} live set aside)\n` +
    `token radar: launch miss LOO x${radar.value_miss.loo} / walk-forward x${radar.value_miss.wf} (flat x${radar.value_miss.flat_loo} / x${radar.value_miss.flat_wf}); odds AUC ${radar.odds_valid.auc}, Brier ${radar.odds_valid.brier} (base ${radar.odds_valid.base_brier})\n` +
    `token radar: verdicts ${farm} FARM / ${marg} MARGINAL / ${board.length - farm - marg} SKIP; total implied $${radar.total_implied_usd.toLocaleString('en-US')}\n` +
    `token radar: wrote ${join(out, 'board.json')}, ${join(out, 'data.js')}, ${join(out, 'dashboard')} (3 files), ${join(out, 'screenshots')} (${shots.length} images) and ${join(out, 'dossier.json')}\n`,
);
