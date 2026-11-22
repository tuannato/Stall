/**
 * A private look repository, as data (step 8): the files it may hold, the
 * index that names its looks, and how both are read — from git at a commit,
 * never from the disk.
 *
 * A private look is one whose files live in a repository this one does not
 * publish, cloned at the top-level `looks/` of a checkout that builds it
 * (ignored by exactly `/looks/` and refused by the look-art guard if forced in
 * — `scripts/licence-map-lib.mjs`). **Data only**: nothing in that repository
 * runs, so it may hold the index, its README and design log, and per look a
 * `look.json`, a `sheet.css`, an `og.png`, a `fonts.json` naming its faces,
 * a `guard.json` holding its decorations' reasons for the decor gate, and
 * an `art/` directory of SVGs, faces and the faces' OFL texts — no
 * script, no page, no symlink, no gitlink, no executable bit
 * (`privateFileProblems`).
 *
 * **The public lists decide, the index only agrees** (the step-8 critic's
 * item 1): which ids a private look may take, which are paid and which may
 * reach production are literals in `src/domain/theme.ts`
 * (`PRIVATE_LOOK_IDS`, `PAID_LOOK_IDS`, `RELEASED_LOOK_IDS`), and an index
 * whose `paid` or `stage` disagrees with them is refused, so a release is a
 * reviewable public diff and never an opaque pin bump.
 *
 * **Read from git, never the disk** (the critic's item 25): the files are
 * the tree of one commit (`gitFilesAt`), so a `.DS_Store` Finder drops into
 * the clone, or anything else untracked there, is not a file of the look.
 * The reader reads a repository's own root and nothing above it, with the
 * inherited `GIT_DIR`-style variables dropped (`GIT_LOCATION_VARS`); a
 * `prefix` reads one subtree of a commit instead, which is how this
 * repository's tracked fixture is read (`{ dir: <checkout>, commit,
 * prefix: 'layout/fixture-private-looks', fixture: true }`). The reader
 * takes the commit as an argument; the pin that names the one a deploy reads
 * is `deploy/looks.commit` (`scripts/looks-pin.mjs`, 8c1), and a harness
 * run says whether the commit it measured is the pinned one.
 *
 * Pure checks over facts the caller reads, plus the two git readers — Node
 * built-ins only. A `.d.mts` beside it, because a TypeScript test importing
 * an untyped `.mjs` breaks `tsc` (TS7016). Tests:
 * `a-private-file-outside-the-allow-list-fails`,
 * `a-private-look-id-is-reserved-and-unshared`,
 * `a-private-index-cannot-free-a-reserved-id`, `a-release-is-a-public-diff`,
 * `private-files-are-read-from-git-at-a-commit` (`scripts/private-looks.test.mjs`);
 * a private look's sheet against the look rules is
 * `every-private-look-sheet-passes-the-look-rules` (`scripts/look-lint.test.mjs`,
 * over every private look a run reads — `scripts/served-sheets.mjs`).
 */
import { execFileSync } from 'node:child_process';
import { realpathSync } from 'node:fs';
import { OWN_ART_NAME } from './workshop-css.mjs';

/** The index at the repository's root. */
export const PRIVATE_INDEX = 'index.json';

/**
 * The index's one schema; a later one is a new number and a new reader.
 * An optional field **whose absence is exactly the prior reading** joins
 * schema 1 without a new number (`PRIVATE_INDEX_OPTIONAL_FIELDS`; absent
 * `budgetReason` is the old hard 256,000 budget): an index that does not
 * carry it reads the same to every reader, and a reader older than the field
 * refuses an index that does (an unknown field) — fail closed, never a
 * misreading. A deploy moves the public commit and the private pin
 * together, so no rollback pairs an old reader with a new index.
 */
export const PRIVATE_INDEX_SCHEMA = 1;

/** Where a look stands: `preview` builds carry it, `release` builds may (with its id in `RELEASED_LOOK_IDS`). */
export const PRIVATE_LOOK_STAGES = Object.freeze(['preview', 'release']);

/** The fields of one index entry every entry carries. */
export const PRIVATE_INDEX_FIELDS = Object.freeze(['id', 'slug', 'cls', 'stage', 'paid']);

/**
 * The fields an entry may carry beside them, and nothing else (2026-10-06,
 * D-2026-10-06-08). `budgetReason`: why this look may weigh more than the
 * soft target of a look's art budget (`LOOK_ART_TARGET_GZIP` in
 * `scripts/weight-buckets.mjs`) and still be admitted under the hard cap
 * (`LOOK_ART_CAP_GZIP`). **The reason is private; the owner's OK is
 * public**: an entry states one exactly when `OVER_TARGET_LOOK_IDS`
 * (`src/domain/theme.ts`) names its id (`privateIndexProblems`), so the OK
 * is a reviewable public diff, as a release is (PLAN § Decided).
 * `each-look-keeps-its-art-budget` prints the reason on every run — its
 * length alone in a public log — so a look is never admitted in silence.
 */
export const PRIVATE_INDEX_OPTIONAL_FIELDS = Object.freeze(['budgetReason']);

/**
 * The longest `budgetReason`, in code points: one sentence, printed on one
 * line. Its text is printed by a local run only: a run in a public log
 * (GitHub Actions, `printsPublicly` in `scripts/weight-buckets.mjs`) prints
 * its length, so the deploy job's log never carries the private index's
 * words.
 */
export const BUDGET_REASON_MAX = 400;

/**
 * Every code point a `budgetReason` may not hold: controls and format
 * characters (`Cc`, `Cf` — a newline, an escape sequence, a bidi override),
 * the line and paragraph separators (`Zl`, `Zp`: U+2028 and U+2029, which a
 * terminal breaks a line on and `JSON.stringify` prints raw — the
 * weight-buckets critic's item 4), lone surrogates (`Cs`), private-use
 * (`Co`) and unassigned (`Cn`) code points: one plain printed line, or no
 * reason.
 */
const REASON_REFUSED = /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}\p{Cs}\p{Co}\p{Cn}]/u;

/**
 * Why `value` is not a `budgetReason`, or undefined when it is one: a
 * string with something to read after trimming — never empty, never only
 * whitespace — at most `BUDGET_REASON_MAX` code points, and holding nothing
 * `REASON_REFUSED` names, since a line break or a bidi override would let
 * the printed line say something else than the index does. Fail closed:
 * anything else is refused, and a refused reason refuses the whole index
 * (`parsePrivateIndex`), so no reader ever admits a look on a reason it
 * could not print as one line.
 */
export function budgetReasonProblem(value) {
    if (typeof value !== 'string') {
        return `budgetReason ${JSON.stringify(value)} is not a sentence`;
    }
    if (value.trim() === '') {
        return 'budgetReason is empty, where it states why the look may weigh more than the target';
    }
    if ([...value].length > BUDGET_REASON_MAX) {
        return `budgetReason is ${[...value].length} characters, over ${BUDGET_REASON_MAX}`;
    }
    if (REASON_REFUSED.test(value)) {
        return 'budgetReason carries a control, format, separator, surrogate, private-use or unassigned character, where it is one plain line';
    }
    return undefined;
}

/** A look's directory name: lower-case words joined by hyphens. */
export const PRIVATE_SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const PRIVATE_SLUG_MAX = 32;

/**
 * **The look directories the deploy road packs, by name** (renamed from
 * `PREVIEW_SLUGS`, step 9a-1: from a release on, production packs them too).
 * Until 9b it names the canary alone; at 9b it names the slug of every
 * released and preview-listed look (`pinLineFor` holds each pinned entry's
 * slug to it, and its id to `RELEASED_LOOK_IDS` and `PREVIEW_LOOK_IDS`).
 * A belt behind `CANARY_TREE`, which is the gate (PLAN § Decided
 * "Until a look is sold…": only a canary of public bytes travels, held by
 * a hash and not by a name; the owner, 2026-10-07 and 2026-10-08, on the
 * two 8c2 critics). Today the canary alone. Two readers: the pack's
 * allow-list admits a look directory only under one of these, by exact
 * equality (`packAllowProgram`, `scripts/looks-artifact.mjs`), and
 * `pinLineFor` (`scripts/looks-pin.mjs`) refuses a commit whose index
 * names, or whose tree holds, any other look directory. **It reads names
 * only**: Ink wash's bytes committed under `canary/` pass it, and so does a
 * `Canary/` written on a case-insensitive disk, which git records as
 * `canary/` (the second 8c2 critic's item 1, roads r3 and r9) — what holds
 * the bytes is `CANARY_TREE`. It stays because it refuses earlier, by a
 * count, where the pin names the canary's tree and the clone holds a look
 * directory under another name. It lives here, beside `PRIVATE_SLUG`, and
 * not with the public id lists in `src/domain/theme.ts`: a slug is the
 * private repository's directory name, which the app never reads (it keys
 * a look by id and class), and both readers read this module synchronously
 * — the unwrap's road runs before anything is installed, with no type
 * stripping asked for. It lifts only with step 9's release commit:
 * `the-packed-slugs-are-the-canary-until-a-release`
 * (`scripts/looks-artifact.test.mjs`) fails the day `RELEASED_LOOK_IDS`
 * names an id, and `pinLineFor` refuses every pin then
 * (`previewRoadProblem`), so the release commit decides the preview road.
 * Pinned by its literal value in that test.
 */
export const PACKED_SLUGS = Object.freeze(['canary']);

/**
 * **The look classes the deploy road packs** (step 9a-1, the re-check's P3-2):
 * the `cls` of every look `PACKED_SLUGS` names — public once the look is
 * served, `t-canary` today. The pack's index check admits a `cls` value only
 * from this list, and `beltProblems` holds each entry's `cls` to it, so a
 * class cannot carry a draft's name. Changed with `PACKED_SLUGS` at 9b.
 */
export const PACKED_CLASSES = Object.freeze(['t-canary']);

/**
 * **The private looks, besides the released ones, that a pinned index may
 * name** (step 9a-1; STEP-9-PLAN §3.2 and §13): a public list of ids, frozen
 * and empty — a preview-listed draft rides every dispatch's artifact,
 * production's included, so listing one is a reviewable public diff, as a
 * release is. In `scripts/`, never in `src/domain/theme.ts`: the app reads
 * no such list, and the unwrap's road reads this module before anything is
 * installed. `pinLineFor` refuses a pinned index entry whose id is in neither
 * this nor `RELEASED_LOOK_IDS`. A local preview build and the harness are not
 * held to it: they carry whatever a selection names, so a draft is measured
 * on the owner's machine without being listed anywhere. Pinned by its
 * literal value in `a-pin-carries-only-released-or-listed-looks`.
 */
export const PREVIEW_LOOK_IDS = Object.freeze([]);

/**
 * The id of the travelling canary (`CANARY_TREE`), the one private look the
 * deploy road admits before any release: `pinLineFor` admits it only while
 * `RELEASED_LOOK_IDS` is empty, and 9b retires it with the canary's gate.
 * The tracked fixture is `0xfc` and never this.
 */
export const TRAVELLING_CANARY_ID = 0x04;

/**
 * **The one tree the preview road carries before any release**, the gate
 * (PLAN § Decided "Until a look is sold…"; the owner chose the second 8c2
 * critic's option (a′), 2026-10-08): the canary's packed tree — the root
 * tree of the canary's commit less `README.md` and `LOG.md` (`PACKED_OUT`),
 * as `deploy/looks.commit` pins it — written here as a public literal, so
 * "a canary of public bytes" is a hash anyone can recompute.
 * `the-canary-is-public-bytes` (`scripts/looks-artifact.test.mjs`) rebuilds
 * it from this repository's own bytes, read at the commit the canary was
 * made from (`CANARY_MADE_FROM`, `scripts/private-looks-plant.mjs`): the
 * tracked fixture renamed, the copyright line and the face's CSS, the
 * tracked JetBrains Mono Latin subset with one byte changed, its tracked
 * licence and a `fonts.json` — and holds the tracked pin's tree to it.
 * Two readers refuse every other tree: `PACK_SCRIPT` refuses a
 * `$PINNED_TREE` that is not this before it reads the clone, and its own
 * tree check then makes the archived tree this one; `pinLineFor` refuses a
 * commit whose packed tree is not this. So the index travels as the
 * canary's own bytes, and a tree holding one name twice is not this tree
 * (the second 8c2 critic's items 2 and 5). **What moves it**: a change to
 * the canary is a new canary commit in the private repository, a new pin,
 * a new value here and the recipe (`canaryFiles`,
 * `scripts/private-looks-plant.mjs`), in one public commit; step 9's
 * release commit rewrites the gate with the road. Pinned by its literal
 * value in `the-canary-is-public-bytes`.
 */
export const CANARY_TREE = '1a92f4fc0ed2c2b8ae2ae775455c867f54c90c13';

/**
 * **The test canary's packed tree** (step 9a-1): the canary's public recipe
 * (`canaryFiles`, `scripts/private-looks-plant.mjs`) with its index naming
 * the tracked fixture's own id, `0xfc`, instead of `0x04`. It never
 * travels: no pin names it and no deploy road admits it. It is the subject
 * of the tests that read a canary's faces, content and served files
 * (`served-faces`, `private-content`), so those never depend on the look at
 * `0x04` or on the travelling canary. Rebuilt from public bytes, beside
 * `CANARY_TREE`, by `the-canary-is-public-bytes`; pinned by its literal
 * value there.
 */
export const TEST_CANARY_TREE = '02dc14f8ca2d26b41448b97fac7ff9691105b225';

/**
 * **The one commit the preview road fetches before any release** (step
 * 8g-pre): the canary's commit, as `deploy/looks.commit` pins it.
 * `CANARY_TREE` holds what travels; this holds what is fetched. The deploy
 * workflow's private checkout runs between the pin step and the pack, and
 * prints the commit's subject, so a hand-edited pin naming another commit
 * of the private repository beside the canary's tree fetched that commit
 * onto a public runner, and printed its subject in a public log, before
 * the pack's tree check refused it. Two readers refuse every other commit:
 * `PIN_SCRIPT` (`scripts/looks-pin.mjs`), in a line of its own written from
 * this constant, after the pin is parsed and before its outputs are
 * written — so before the checkout; and `pinLineFor`, which requires this
 * commit and `CANARY_TREE` at once. **Not in `readLooksPin` or
 * `pinProblem`**: those read the pin's shape, which the harness's
 * pinned-pair reads share over planted canaries, whose tree is the
 * canary's and whose commit is another. **No public test can tie it to
 * `CANARY_TREE`**: a commit object carries its author line, date and
 * message, so it cannot be rebuilt from this repository's bytes. The two
 * meet only where the clone is read — `pinLineFor` on the owner's machine,
 * `PACK_SCRIPT`'s clone-at-the-pin and tree checks on the runner — so a
 * drift between them fails closed at the dispatch, and fetches no other
 * commit. **What moves it**: a canary change, with `CANARY_TREE`, the pin
 * and the recipe, in one public commit; step 9's release rewrites it with
 * the road. Pinned by its literal value in `the-canary-is-public-bytes`,
 * which holds the tracked pin's commit half to it.
 */
export const CANARY_COMMIT = '760237c8e9f246c7b7f28a8a91ce933832100930';

/**
 * **A private look's seal, pinned by hash** (step 8g6; STEP-8G-PLAN §4.3):
 * by the look's class — never its id, since the tracked fixture sits at
 * its own id, `0xfc`, and carries none — the one art file that names the look as
 * artwork, and the SHA-256 of its **served** bytes: `sanitizeSvg`'s
 * re-serialisation (`scripts/svg-allow.mjs`), what a build emits for an
 * SVG, so a source edit that serves the same bytes keeps the pin. A hash
 * is not the art and cannot be turned back into it; it lets someone who
 * holds a candidate file confirm it. Here, beside `CANARY_TREE`, rather
 * than beside the id lists in `src/domain/theme.ts`: it is a fact about a
 * private repository's bytes that only the Node guards read, as
 * `CANARY_TREE` is, while `theme.ts` is the table the app decodes a record
 * against and ships to every visitor. Read by `the-seal-is-the-pinned-seal`
 * and `the-seal-paints-only-under-its-own-look` (`scripts/look-seals.mjs`,
 * tested in `scripts/look-seals.test.mjs`, which pins it by value).
 * **What moves it**: a new seal, in one public commit beside the private
 * one.
 */
export const LOOK_SEALS = Object.freeze({
    't-inkwash': Object.freeze({ file: 'seal.svg', sha256: 'f6304c7adf9df768c4f36aea6bfd3f1e8316479696565b7d29a7ac6412c9a379' }),
});

/**
 * Why the preview road's gate no longer holds, or undefined: once
 * `RELEASED_LOOK_IDS` (`released`) names an id, a release carries a private
 * look, and the gate written for "only the canary until a look is sold"
 * must be rewritten with it, never left to stand by default.
 */
export function previewRoadProblem(released) {
    if (!Array.isArray(released)) {
        throw new TypeError('private looks: the preview road is held to RELEASED_LOOK_IDS (`released`), and none was given');
    }
    return released.length === 0
        ? undefined
        : 'a release carries a private look: step 9 rewrites the preview road and this rule (CANARY_TREE, CANARY_COMMIT, the pin\'s and the pack\'s gate lines, PACKED_SLUGS, the pack\'s slug gate, pinLineFor)';
}

/** A look's scoping class, one token under `t-` (`dressLook` adds it with `classList.add`). */
export const PRIVATE_LOOK_CLASS = /^t-[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const PRIVATE_LOOK_CLASS_MAX = 40;

/**
 * The classes the harness paints and no private look may take: the kit's,
 * the skeleton's and the step-6 fixture look's (`layout/workshopLook.ts`,
 * `layout/looks.ts`; held to them by `layout/looks.test.ts`). The shipped
 * looks' classes come from the theme table (`publicLookFacts`).
 */
export const HARNESS_LOOK_CLASSES = Object.freeze(['t-workshop', 't-skeleton', 't-fixture-worn']);

/**
 * The tracked fixture's class (`layout/fixture-private-looks/`, held to its
 * index by `a-private-look-id-is-reserved-and-unshared`): taken by no private
 * look but the fixture's, so a real index can never be mistaken for the
 * fixture, nor the fixture for it. Lifted only by a caller that reads the
 * fixture on purpose (`{ fixture: true }`).
 */
export const FIXTURE_PRIVATE_LOOK_CLASS = 't-fixture-private';

/** Files at the repository's root: the index, what the repository is, and the design log. */
export const PRIVATE_ROOT_FILES = Object.freeze([PRIVATE_INDEX, 'README.md', 'LOG.md']);

/**
 * Files in a look's directory; the first two are required. `fonts.json`
 * names the faces its `art/` serves and the licence each travels with — the
 * build's alone, never the runtime's `look.json` (`scripts/look-faces.mjs`).
 * `guard.json` (step 8i) holds the reasons the decor gate reads for the
 * look's decorations — the colours each follows, art under a mood, a
 * mover's reader, the art its own sheet lays — and is read by tests alone,
 * never by the build or the app, so it never reaches a bundle; optional,
 * and a look with none is judged in the one shape that needs no reason
 * (`a-private-row-the-gate-cannot-judge-is-refused`).
 */
export const PRIVATE_LOOK_FILES = Object.freeze(['look.json', 'sheet.css', 'og.png', 'fonts.json', 'guard.json']);
export const PRIVATE_LOOK_REQUIRED = Object.freeze(['look.json', 'sheet.css']);

/** A face's licence text beside the face, in `art/`. */
export const PRIVATE_FACE_LICENCE = /^LICENSE-OFL(?:-[a-z0-9-]{1,64})?\.txt$/;

/** The one mode a file of a private look may have: a plain, non-executable blob. */
export const PRIVATE_FILE_MODE = '100644';

/**
 * The copyright line (PLAN § Decided, "Look files that are not MIT…"):
 * PLAN asks a private look's files to open with it where they take a
 * comment (nothing checks a source for it), and **the served
 * sheet of every look a build carries opens with it too** (owner,
 * 2026-10-07) — Vite drops a `/*!` comment when it minifies CSS (its
 * resolved `esbuild.legalComments` defaults to `none`, and its CSS minify
 * reads that option), so the build puts the line back at the head of each
 * carried look's emitted sheet (`withCopyrightLine`, `privateLooksPlugin`'s
 * `generateBundle`, `scripts/private-looks-build.mjs`) and the dist check
 * holds it there, once (`distLooksProblems`, `scripts/check-dist-looks.mjs`).
 * Its one home: both read it from here. Never required of a source sheet —
 * the tracked fixture is MIT content and carries none; SVG and JSON files
 * carry no comment either way. **One line for every look** (the owner's
 * decision, CRITIC-STEP-8C1B item 5): whatever a source's own first line
 * says, whatever its year or author, the served sheet says this — and an
 * edit here serves new bytes under the old hashed names (the name is
 * computed before the line), so a cache that kept a sheet keeps the old
 * line. Test:
 * `the-served-sheet-carries-the-copyright-line`
 * (`scripts/private-looks-build.test.mjs`).
 */
export const LOOK_COPYRIGHT_LINE = '/*! © 2026 tuannato (stall.cash) */';

const MODE_WHY = {
    100755: 'an executable file',
    120000: 'a symlink',
    160000: 'a gitlink (another repository)',
};

const SHAPES =
    'index.json, README.md or LOG.md at the root; <slug>/look.json, <slug>/sheet.css, <slug>/og.png, <slug>/fonts.json or <slug>/guard.json; <slug>/art/<name>.svg, <name>.woff2 or LICENSE-OFL-<name>.txt';

/** Why `path` is not a file a private look repository may hold, or undefined. */
function shapeProblem(path) {
    const parts = path.split('/');
    const slugOk = (slug) => PRIVATE_SLUG.test(slug) && slug.length <= PRIVATE_SLUG_MAX;
    if (parts.length === 1 && PRIVATE_ROOT_FILES.includes(parts[0])) {
        return undefined;
    }
    if (parts.length === 2 && slugOk(parts[0]) && PRIVATE_LOOK_FILES.includes(parts[1])) {
        return undefined;
    }
    if (parts.length === 3 && slugOk(parts[0]) && parts[1] === 'art' && (OWN_ART_NAME.test(parts[2]) || PRIVATE_FACE_LICENCE.test(parts[2]))) {
        return undefined;
    }
    return `not a file a private look repository holds (data only: ${SHAPES})`;
}

/**
 * Every file is one of the shapes above, a plain blob. `files`: `{ path,
 * mode }[]`, paths from the repository's root with forward slashes, modes as
 * git writes them. A script, a page, a stylesheet outside a look's
 * `sheet.css`, a nested directory, a symlink, a gitlink or an executable bit
 * is refused — nothing in the repository is ever run, and nothing reaches the
 * build that the shapes do not name.
 */
export function privateFileProblems(files) {
    const problems = [];
    for (const { path, mode } of files) {
        const shape = shapeProblem(path);
        if (shape !== undefined) {
            problems.push(`${JSON.stringify(path)}: ${shape}`);
        }
        if (mode !== PRIVATE_FILE_MODE) {
            problems.push(`${JSON.stringify(path)}: ${MODE_WHY[mode] ?? `mode ${mode}`}, where a private look holds plain files only`);
        }
    }
    return problems;
}

const isPlainObject = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * The index, parsed and shaped: `{ schema: 1, looks: [{ id, slug, cls,
 * stage, paid, budgetReason? }] }`, no required field missing, the optional
 * one well formed where present (`budgetReasonProblem`), and none beside
 * them. Answers `{ index, problems }`; `index` is undefined whenever a
 * problem was found, so nothing downstream reads half an index.
 */
export function parsePrivateIndex(text) {
    let json;
    try {
        json = JSON.parse(text);
    } catch (error) {
        return { index: undefined, problems: [`${PRIVATE_INDEX}: not JSON (${error.message})`] };
    }
    const problems = [];
    if (!isPlainObject(json)) {
        return { index: undefined, problems: [`${PRIVATE_INDEX}: not an object`] };
    }
    for (const key of Object.keys(json)) {
        if (key !== 'schema' && key !== 'looks') {
            problems.push(`${PRIVATE_INDEX}: an unknown field ${JSON.stringify(key)}`);
        }
    }
    if (json.schema !== PRIVATE_INDEX_SCHEMA) {
        problems.push(`${PRIVATE_INDEX}: schema ${JSON.stringify(json.schema)}, where this reader knows ${PRIVATE_INDEX_SCHEMA}`);
    }
    if (!Array.isArray(json.looks)) {
        problems.push(`${PRIVATE_INDEX}: looks is not a list`);
        return { index: undefined, problems };
    }
    json.looks.forEach((entry, at) => {
        const where = `${PRIVATE_INDEX}: looks[${at}]`;
        if (!isPlainObject(entry)) {
            problems.push(`${where}: not an object`);
            return;
        }
        for (const key of Object.keys(entry)) {
            if (!PRIVATE_INDEX_FIELDS.includes(key) && !PRIVATE_INDEX_OPTIONAL_FIELDS.includes(key)) {
                problems.push(`${where}: an unknown field ${JSON.stringify(key)}`);
            }
        }
        if (Object.hasOwn(entry, 'budgetReason')) {
            const why = budgetReasonProblem(entry.budgetReason);
            if (why !== undefined) {
                problems.push(`${where}: ${why}`);
            }
        }
        if (!Number.isInteger(entry.id) || entry.id < 0 || entry.id > 0xff) {
            problems.push(`${where}: id ${JSON.stringify(entry.id)} is not a one-byte theme id`);
        }
        if (typeof entry.slug !== 'string' || !PRIVATE_SLUG.test(entry.slug) || entry.slug.length > PRIVATE_SLUG_MAX) {
            problems.push(`${where}: slug ${JSON.stringify(entry.slug)} is not lower-case words joined by hyphens, at most ${PRIVATE_SLUG_MAX}`);
        }
        if (typeof entry.cls !== 'string' || !PRIVATE_LOOK_CLASS.test(entry.cls) || entry.cls.length > PRIVATE_LOOK_CLASS_MAX) {
            problems.push(`${where}: cls ${JSON.stringify(entry.cls)} is not one class token under t-, at most ${PRIVATE_LOOK_CLASS_MAX}`);
        }
        if (!PRIVATE_LOOK_STAGES.includes(entry.stage)) {
            problems.push(`${where}: stage ${JSON.stringify(entry.stage)} is not one of ${PRIVATE_LOOK_STAGES.join(', ')}`);
        }
        if (typeof entry.paid !== 'boolean') {
            problems.push(`${where}: paid ${JSON.stringify(entry.paid)} is not true or false`);
        }
    });
    return problems.length > 0 ? { index: undefined, problems } : { index: json, problems };
}

/**
 * The index against the public lists. `facts`: `{ reserved, paid, released,
 * overTarget, shippedClasses }` — `PRIVATE_LOOK_IDS`, `PAID_LOOK_IDS`,
 * `RELEASED_LOOK_IDS`, `OVER_TARGET_LOOK_IDS` and the shipped rows' classes
 * (`publicLookFacts`); facts without `overTarget` are refused outright, so a
 * caller that forgot the list never reads as "no look is over the target".
 *
 * - **Reserved and unshared**: an entry's id is one `PRIVATE_LOOK_IDS`
 *   reserves, and no two entries share an id, a slug or a class.
 * - **The index cannot free or release a reserved id**: `paid` is exactly
 *   whether `PAID_LOOK_IDS` names the id, and `stage` is `release` exactly
 *   when `RELEASED_LOOK_IDS` does — both directions, so the public list and
 *   the private index move in one reviewed pair.
 * - **Over the target only by the public list** (D-2026-10-06-08, the
 *   owner's OK on CRITIC-WEIGHT-BUCKETS item 1): an entry states a
 *   `budgetReason` exactly when `OVER_TARGET_LOOK_IDS` names its id — both
 *   directions, so the owner's OK is a reviewable public diff and the
 *   reason stays private — and every id that list names is a reserved one.
 *   The tracked fixture states none: its index is public, and the public
 *   lists are the owner's alone to move.
 * - **Its own class**: never a shipped look's, the harness's or — unless
 *   `fixture` says this is the tracked fixture — the fixture's.
 */
export function privateIndexProblems(index, { reserved, paid, released, overTarget, shippedClasses }, { fixture = false } = {}) {
    if (!Array.isArray(overTarget)) {
        throw new TypeError('private looks: the public lists include OVER_TARGET_LOOK_IDS (`overTarget`), and none was given');
    }
    const problems = [];
    for (const id of overTarget) {
        if (!reserved.includes(id)) {
            problems.push(`OVER_TARGET_LOOK_IDS names 0x${id.toString(16).padStart(2, '0')}, which PRIVATE_LOOK_IDS does not reserve`);
        }
    }
    const taken = new Set([...shippedClasses, ...HARNESS_LOOK_CLASSES, ...(fixture ? [] : [FIXTURE_PRIVATE_LOOK_CLASS])]);
    const seen = { id: new Map(), slug: new Map(), cls: new Map() };
    index.looks.forEach((entry, at) => {
        const where = `${PRIVATE_INDEX}: looks[${at}] (${entry.slug})`;
        if (!reserved.includes(entry.id)) {
            problems.push(`${where}: id 0x${entry.id.toString(16).padStart(2, '0')} is not reserved for a private look (PRIVATE_LOOK_IDS)`);
        }
        if (entry.paid !== paid.includes(entry.id)) {
            problems.push(
                `${where}: paid is ${entry.paid}, and PAID_LOOK_IDS says ${paid.includes(entry.id)} — whether a look is paid is the public list's to say`,
            );
        }
        if ((entry.stage === 'release') !== released.includes(entry.id)) {
            problems.push(
                `${where}: stage ${entry.stage}, and RELEASED_LOOK_IDS ${released.includes(entry.id) ? 'names' : 'does not name'} the id — a release is the public list's to make`,
            );
        }
        const reasoned = Object.hasOwn(entry, 'budgetReason');
        if (fixture && reasoned) {
            problems.push(`${where}: the tracked fixture states a budgetReason — its index is public, and no fixture is admitted over the target`);
        } else if (reasoned !== overTarget.includes(entry.id)) {
            problems.push(
                reasoned
                    ? `${where}: states a budgetReason, and OVER_TARGET_LOOK_IDS does not name the id — the owner's OK to weigh over the target is the public list's`
                    : `${where}: OVER_TARGET_LOOK_IDS names the id, and its entry states no budgetReason — a look admitted over the target says why, privately`,
            );
        }
        if (taken.has(entry.cls)) {
            problems.push(`${where}: cls ${entry.cls} is a shipped, harness or fixture look's class`);
        }
        for (const field of ['id', 'slug', 'cls']) {
            const first = seen[field].get(entry[field]);
            if (first !== undefined) {
                problems.push(`${where}: ${field} ${JSON.stringify(entry[field])} is looks[${first}]'s too`);
            } else {
                seen[field].set(entry[field], at);
            }
        }
    });
    return problems;
}

/**
 * The whole repository at one commit: its files (`privateFileProblems`), an
 * index there and valid (`parsePrivateIndex`, `privateIndexProblems`), every
 * look directory one the index names, and every look the index names with
 * its `look.json` and `sheet.css`. `files`: `{ path, mode }[]`; `indexText`:
 * the index's text, or undefined when there is none; `facts` and `fixture`:
 * as `privateIndexProblems` takes them. What `look.json` and `sheet.css` say
 * is read by the look's own validators, not here.
 */
export function privateLooksProblems({ files, indexText, facts, fixture = false }) {
    const problems = privateFileProblems(files);
    const paths = new Set(files.map((file) => file.path));
    if (!paths.has(PRIVATE_INDEX) || indexText === undefined) {
        problems.push(`no ${PRIVATE_INDEX} at the root: nothing names a look`);
        return problems;
    }
    const { index, problems: shape } = parsePrivateIndex(indexText);
    problems.push(...shape);
    if (index === undefined) {
        return problems;
    }
    problems.push(...privateIndexProblems(index, facts, { fixture }));
    const named = new Set(index.looks.map((entry) => entry.slug));
    const dirs = new Set([...paths].filter((path) => path.includes('/')).map((path) => path.slice(0, path.indexOf('/'))));
    for (const dir of [...dirs].sort()) {
        if (!named.has(dir)) {
            problems.push(`${dir}/: a directory the index does not name`);
        }
    }
    for (const entry of index.looks) {
        for (const file of PRIVATE_LOOK_REQUIRED) {
            if (!paths.has(`${entry.slug}/${file}`)) {
                problems.push(`${entry.slug}/${file}: the index names the look and the file is not there`);
            }
        }
    }
    return problems;
}

/**
 * The public lists a private index is held to, read from the theme table by
 * Node's own type stripping (`src/domain/theme.ts` imports nothing, the road
 * `scripts/look-flash.mjs` takes).
 */
export async function publicLookFacts() {
    const theme = await import('../src/domain/theme.ts');
    return {
        reserved: [...theme.PRIVATE_LOOK_IDS],
        paid: [...theme.PAID_LOOK_IDS],
        released: [...theme.RELEASED_LOOK_IDS],
        overTarget: [...theme.OVER_TARGET_LOOK_IDS],
        shippedClasses: theme.SHIPPED_THEMES.map(({ id }) => theme.decodeTheme(id).sheetClass),
    };
}

/** A commit named in full: 40 lower-case hex, never a ref or anything git could read as an option. */
export const FULL_COMMIT = /^[0-9a-f]{40}$/;

function requireCommit(commit) {
    if (typeof commit !== 'string' || !FULL_COMMIT.test(commit)) {
        throw new TypeError(`a private look repository is read at a full commit (40 lower-case hex), not ${JSON.stringify(commit)}`);
    }
}

/**
 * The variables that tell git where a repository is. Inherited — a hook runs
 * with some of them set — they override `-C`, so the reader drops them and
 * names the repository by its directory alone.
 */
export const GIT_LOCATION_VARS = Object.freeze([
    'GIT_DIR',
    'GIT_WORK_TREE',
    'GIT_INDEX_FILE',
    'GIT_OBJECT_DIRECTORY',
    'GIT_ALTERNATE_OBJECT_DIRECTORIES',
    'GIT_COMMON_DIR',
    'GIT_NAMESPACE',
    'GIT_PREFIX',
]);

/** A path inside a commit's tree that names a subtree: lower-case words and hyphens, slash-separated. */
export const TREE_PREFIX = /^[a-z0-9-]+(?:\/[a-z0-9-]+)*$/;

/**
 * The environment a read runs in: the location variables dropped, and
 * replace objects off (`GIT_NO_REPLACE_OBJECTS`, with `--no-replace-objects`
 * on every command): a local `refs/replace/*` in the clone would make
 * `cat-file blob <commit>:<path>` answer another blob while `rev-parse HEAD`
 * still equals the pin (the 8b2 critic's item 8,
 * `a-replace-ref-does-not-change-what-a-commit-holds`).
 */
function gitEnv(env) {
    const clean = { ...env, GIT_NO_REPLACE_OBJECTS: '1' };
    for (const name of GIT_LOCATION_VARS) {
        delete clean[name];
    }
    return clean;
}

function gitRunner({ dir, git = 'git', env = process.env }) {
    const clean = gitEnv(env);
    const run = (args, encoding = 'utf8') =>
        execFileSync(git, ['--no-replace-objects', '-C', dir, ...args], {
            env: clean,
            encoding,
            maxBuffer: 256 * 1024 * 1024,
            stdio: ['ignore', 'pipe', 'pipe'],
        });
    // `-C dir` finds the repository that holds `dir`, which is the Stall
    // checkout itself when `dir` has no `.git` of its own: the reader reads a
    // repository's root, or nothing.
    const top = run(['rev-parse', '--show-toplevel']).trim();
    if (top !== realpathSync(dir)) {
        throw new Error(`${dir} is not a repository's root (git reads ${top}): a private look repository is read from its own root`);
    }
    return run;
}

/** The tree-ish and the path prefix a read names: the commit, or one subtree of it. */
function treeOf(commit, prefix) {
    requireCommit(commit);
    if (prefix === undefined) {
        return { tree: commit, under: '' };
    }
    if (typeof prefix !== 'string' || !TREE_PREFIX.test(prefix)) {
        throw new TypeError(`a subtree is named by lower-case words and hyphens, slash-separated, not ${JSON.stringify(prefix)}`);
    }
    return { tree: `${commit}:${prefix}`, under: `${prefix}/` };
}

/**
 * Every file in the tree of `commit` in the repository whose root is `dir`
 * — or, with `prefix`, in that subtree of it, with paths from the subtree's
 * root (how a repository that carries a private look's files in one
 * directory, like this one's tracked fixture, is read) — with its mode: `git
 * ls-tree -r -z --full-tree`, so what the disk holds beside the commit —
 * untracked, ignored or uncommitted — is not a file of the look. Throws when
 * git cannot run, `dir` is not a repository's root or the commit is not
 * there; never an empty list for a failure.
 */
export function gitFilesAt({ dir, commit, prefix, git, env }) {
    const { tree } = treeOf(commit, prefix);
    const out = gitRunner({ dir, git, env })(['ls-tree', '-r', '-z', '--full-tree', tree]);
    const files = [];
    for (const entry of out.split('\0')) {
        if (entry === '') {
            continue;
        }
        // "<mode> <type> <object>\t<path>"
        const m = /^(\d{6}) (\w+) [0-9a-f]+\t(.*)$/s.exec(entry);
        if (m === null) {
            throw new Error(`git ls-tree: an entry this reader does not know: ${JSON.stringify(entry)}`);
        }
        files.push({ path: m[3], mode: m[1] });
    }
    return files;
}

/** The text of `path` in the tree of `commit` (or its `prefix` subtree): `git cat-file blob <commit>:<prefix/><path>`. */
export function gitTextAt({ dir, commit, prefix, path, git, env }) {
    const { under } = treeOf(commit, prefix);
    return gitRunner({ dir, git, env })(['cat-file', 'blob', `${commit}:${under}${path}`]);
}

/**
 * The bytes of `path` in the tree of `commit` (or its `prefix` subtree), as
 * git stores them — no eol or attribute filter between the object and the
 * build (the step-8a critic's item 11(iii)): a face is binary, and a sheet
 * read through `core.autocrlf` would be a different sheet from the one the
 * commit names.
 */
export function gitBlobAt({ dir, commit, prefix, path, git, env }) {
    const { under } = treeOf(commit, prefix);
    return gitRunner({ dir, git, env })(['cat-file', 'blob', `${commit}:${under}${path}`], 'buffer');
}

/**
 * The full commit `ref` names in the repository whose root is `dir`
 * (`HEAD` by default), as 40 lower-case hex — the commit a build reads when
 * its selection names none. Throws when git cannot run or `dir` is not a
 * repository's root, never an empty answer.
 */
export function gitCommitOf({ dir, ref = 'HEAD', git, env }) {
    if (typeof ref !== 'string' || !/^[A-Za-z0-9_./-]+$/.test(ref) || ref.startsWith('-')) {
        throw new TypeError(`a ref is a plain name, not ${JSON.stringify(ref)}`);
    }
    const commit = gitRunner({ dir, git, env })(['rev-parse', '--verify', '--quiet', `${ref}^{commit}`]).trim();
    requireCommit(commit);
    return commit;
}

/**
 * The repository root git finds from `dir` — `dir` itself for a private
 * clone, the checkout for a directory inside one (the tracked fixture) —
 * with the inherited location variables dropped, as every read here does.
 */
export function gitTopOf({ dir, git = 'git', env = process.env }) {
    return execFileSync(git, ['--no-replace-objects', '-C', dir, 'rev-parse', '--show-toplevel'], {
        env: gitEnv(env),
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'pipe'],
    }).trim();
}

/**
 * Every path the tree of `commit` (or its `prefix` subtree) lists more than
 * once, case folded, trees and files alike (`git ls-tree -r -t -z
 * --full-tree`), sorted. Git writes no such tree, but `git mktree` takes
 * one: two `canary` entries, the second holding a draft sheet, read as one
 * look whose `canary/sheet.css` has two sources (the third 8c2 critic's
 * item 3). A checkout cannot hold it, and a case-insensitive disk cannot
 * hold two spellings of one path either.
 */
export function gitPathsListedTwice({ dir, commit, prefix, git, env }) {
    const { tree } = treeOf(commit, prefix);
    const out = gitRunner({ dir, git, env })(['ls-tree', '-r', '-t', '-z', '--full-tree', tree]);
    const seen = new Map();
    for (const entry of out.split('\0')) {
        if (entry === '') {
            continue;
        }
        const path = entry.slice(entry.indexOf('\t') + 1);
        const key = path.toLowerCase();
        seen.set(key, [...(seen.get(key) ?? []), path]);
    }
    return [...seen.values()].filter((paths) => paths.length > 1).map((paths) => paths[0]).sort();
}

/**
 * The private look repository at `dir`, at `commit` (or its `prefix`
 * subtree): its files and the problems `privateLooksProblems` finds with
 * `facts` and `fixture` — and, first, every path its tree lists twice
 * (`gitPathsListedTwice`), which no file list can show. The index is read
 * only when the tree holds one as a plain file.
 */
export function readPrivateLooksAt({ dir, commit, prefix, facts, fixture = false, git, env }) {
    const files = gitFilesAt({ dir, commit, prefix, git, env });
    const twice = gitPathsListedTwice({ dir, commit, prefix, git, env }).map(
        (path) => `${JSON.stringify(path)}: listed twice in the tree (one name, two entries), which no checkout holds`,
    );
    const index = files.find((file) => file.path === PRIVATE_INDEX && file.mode === PRIVATE_FILE_MODE);
    const indexText = index === undefined ? undefined : gitTextAt({ dir, commit, prefix, path: PRIVATE_INDEX, git, env });
    return { files, indexText, problems: [...twice, ...privateLooksProblems({ files, indexText, facts, fixture })] };
}

/** Every file a stylesheet's text names: each `url()` target, and each quoted `image-set()` entry. */
export function cssTargets(css) {
    const out = [];
    for (const m of css.matchAll(/url\(\s*(['"]?)([^'")\s]+)\1\s*\)/g)) {
        out.push(m[2]);
    }
    for (const m of css.matchAll(/image-set\(([^;{}]*)\)/g)) {
        for (const q of m[1].matchAll(/(['"])([^'"]+)\1/g)) {
            out.push(q[2]);
        }
    }
    return out;
}

/** The art names a source sheet reaches, `./art/<name>` or `art/<name>`, by `url()` or `image-set()`. */
export function artNamedBy(sheet) {
    return new Set(
        cssTargets(sheet).flatMap((target) => {
            const m = /^(?:\.\/)?art\/([a-z0-9-]+\.(?:svg|woff2))$/.exec(target);
            return m === null ? [] : [m[1]];
        }),
    );
}

/**
 * **Every art file of a look is one its look serves** (step 9a-1; the
 * critic's P2-1): the problems of `art` (the file names under a look's
 * `art/`) against `sheet` (its `sheet.css` text) and `fontsText` (its
 * `fonts.json`, or undefined). An SVG must be named by the sheet; a face
 * (`.woff2`) by the sheet **and** by `fonts.json`; a licence (`.txt`) by
 * `fonts.json`'s `licence`. Fail closed: a `fonts.json` that is not JSON of
 * the expected shape names nothing. Pure; `pinLineFor` reads the files from
 * git, and the pack runs its own shell twin of the sheet half
 * (`PACK_SCRIPT`).
 */
export function servedArtProblems({ slug, art, sheet, fontsText }) {
    // Comments stripped first: a name inside a comment is no reference (the pack's shell twin cannot tell the two apart, and says so).
    const named = artNamedBy((sheet ?? '').replace(/\/\*[\s\S]*?\*\//g, ''));
    const faces = new Set();
    const licences = new Set();
    try {
        for (const font of JSON.parse(fontsText ?? '{}').fonts ?? []) {
            for (const file of Object.keys(font.files ?? {})) faces.add(file);
            if (typeof font.licence === 'string') licences.add(font.licence);
        }
    } catch {
        // Names nothing: every face and licence below is then refused.
    }
    const problems = [];
    for (const name of art) {
        if (name.endsWith('.txt')) {
            if (!licences.has(name)) problems.push(`${slug}/art/${name}: a licence fonts.json does not name`);
        } else if (name.endsWith('.woff2')) {
            if (!named.has(name) || !faces.has(name)) problems.push(`${slug}/art/${name}: a face its sheet and its fonts.json do not both name`);
        } else if (!named.has(name)) {
            problems.push(`${slug}/art/${name}: a file its sheet does not name — a look's art is what it serves, and an unnamed file would travel in every dispatch's artifact`);
        }
    }
    return problems;
}

/**
 * **The released ids the pack's index check embeds** — a mirror of
 * `RELEASED_LOOK_IDS` (`src/domain/theme.ts`), here because the pack's
 * module closure is plain `.mjs` and runs before anything is installed.
 * `a-pin-carries-only-released-or-listed-looks` holds it equal to the theme
 * table's list, so the release commit that names an id there goes red here
 * until this is changed with it. Frozen, empty.
 */
export const PACKED_RELEASED_IDS = Object.freeze([]);
