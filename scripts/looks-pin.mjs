/**
 * The pin (step 8c1): which commit of the private look repository a deploy
 * reads, and the tree that commit carries — `deploy/looks.commit`, a public
 * file in this repository, so a look change is a private commit plus a
 * public commit bumping it, and a deploy is always the pair (this
 * repository's commit, the pin at that commit).
 *
 * **The file is exactly `<commit> <tree>\n`**: two runs of 40 lower-case hex,
 * one space, one newline, `LOOKS_PIN_BYTES` (82) bytes and nothing else
 * (STEP-8C-PLAN v2, V3), tracked as a plain file. `<commit>` is the private
 * commit; `<tree>` is that commit's root tree with the root `README.md` and
 * `LOG.md` taken out (`PACKED_OUT`) — the tree every road carries (the
 * design log never leaves the runner, D-2026-10-06-06). Pinning the tree
 * beside the commit is what lets a later step check the files it received
 * against a hash reviewed in a public commit, not only against a value from
 * the same run (the 8c critic's item 10).
 *
 * **Two readers, one plant list.** The deploy workflow's `looks` job reads
 * the pin in shell (`PIN_SCRIPT`, held verbatim by the workflow test from
 * 8c3), and every script reads it with `readLooksPin`; both refuse the same
 * malformed files and accept the same one
 * (`the-pin-is-read-the-same-way-by-the-shell-and-the-scripts`). The shell
 * refuses a link before it reads (`wc` on a link to a device would hang),
 * counts bytes first because `$(cat …)` strips every trailing newline, and
 * compares the whole file with the line it parsed last because command
 * substitution also drops a NUL (the 8c critic's item 8).
 *
 * **The packed tree is computed, never written** (`packedTreeOf`): the
 * pinned commit's root entries less `PACKED_OUT`, hashed as git hashes a
 * tree, so asking for it on the owner's machine leaves no object in the
 * clone — and computed independently of the shell's `git mktree`
 * (`PACKED_TREE_SCRIPT`, the line the `looks` job's `PACK_SCRIPT`
 * computes its tree with), which `the-packed-tree-is-the-same-in-the-shell-and-the-scripts`
 * holds it to, replace objects off on both sides. `pinLineFor` is what the
 * window writes when it bumps the pin (`node scripts/looks-pin.mjs --write`):
 * the line for a commit, refused when the build's own read of that commit
 * — its files, its index against the public lists, its directories and
 * required files (`readPrivateLooksAt`, as `selectedIndex` reads it) —
 * refuses it, when it names no look, when its packed tree is not
 * `CANARY_TREE` (the gate: until a release only the canary's tree travels,
 * a public literal a public test rebuilds from this repository's bytes),
 * when the commit is not `CANARY_COMMIT` (the canary's commit: until a
 * release the road fetches that commit and no other — both literals are
 * required at once), or when it names or holds a look `PACKED_SLUGS` does
 * not (a belt that reads names only).
 *
 * **The pinned pair is a sentence, not a refusal** (STEP-8C-PLAN v1 §3,
 * kept by v2): since 8a the private files are read from git at a commit and
 * the selection is explicit, so a harness run over an unpinned commit
 * measures exactly the commit it names — what is left to prevent is a
 * verdict cited for the wrong pair. `pinnedPair` answers, for a selection
 * of a private repository (preview or, since 9a-1, production: both read
 * this pin), whether a run measured **the pinned pair** — and nothing more: the
 * pin as this repository's HEAD holds it (and the file on the disk the
 * same), the selection's commit the pin's, the pin's tree that commit's
 * packed tree, and this repository's tree clean. Whether the private commit
 * is on GitHub and this one is `main` is the dispatch's to find out, loudly.
 * It names this repository's HEAD **tree**, never its commit, so the line
 * stays true in the body of the very commit that bumps the pin.
 * `harnessLooks` prints it on the line every harness command prints before
 * it builds (`the-harness-says-whether-it-measured-the-pinned-pair`,
 * `scripts/harness-looks.test.mjs`).
 *
 * Node built-ins and git; a `.d.mts` beside it. Run as a script from the
 * checkout's root, it prints the pin line for a private repository's HEAD
 * (`node scripts/looks-pin.mjs [dir]`, `looks` by default), or with
 * `--write` writes it to `deploy/looks.commit` — only once the line is
 * computed, so a refusal leaves the old pin in place.
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, lstatSync, readFileSync, realpathSync, renameSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { runAsScript } from './run-as-script.mjs';
import {
    CANARY_COMMIT,
    CANARY_TREE,
    FULL_COMMIT,
    GIT_LOCATION_VARS,
    PACKED_SLUGS,
    PACKED_CLASSES,
    PREVIEW_LOOK_IDS,
    TRAVELLING_CANARY_ID,
    gitTextAt,
    servedArtProblems,
    TREE_PREFIX,
    gitCommitOf,
    gitTopOf,
    parsePrivateIndex,
    previewRoadProblem,
    publicLookFacts,
    readPrivateLooksAt,
} from './private-looks.mjs';

/** The pin, from this repository's root. */
export const LOOKS_PIN_FILE = 'deploy/looks.commit';

/** Its size: two runs of 40 hex, one space, one newline. */
export const LOOKS_PIN_BYTES = 82;

/** The root files of a private look repository the packed tree leaves out: its README and its design log. */
export const PACKED_OUT = Object.freeze(['README.md', 'LOG.md']);

const PIN_SHAPE = /^[0-9a-f]{40} [0-9a-f]{40}\n$/;

/* The pin step names the canary's commit in its gate: a value of another shape is refused before it is written into a shell line. */
if (!FULL_COMMIT.test(CANARY_COMMIT)) {
    throw new Error('looks-pin: CANARY_COMMIT is not 40 lower-case hex, and the pin step names it in its gate');
}

/**
 * Why `bytes` (a Buffer, or a string read as bytes) is not a pin, or
 * undefined when it is one. Exact: the byte count, then the shape over every
 * byte — a BOM, a CR, a NUL, a tab, upper case or a second line each refuse.
 */
export function pinProblem(bytes) {
    const buf = Buffer.isBuffer(bytes) ? bytes : Buffer.from(String(bytes), 'utf8');
    if (buf.length !== LOOKS_PIN_BYTES) {
        return `${LOOKS_PIN_FILE} is ${buf.length} bytes, where a pin is ${LOOKS_PIN_BYTES}: <commit> <tree> and one newline`;
    }
    if (!PIN_SHAPE.test(buf.toString('latin1'))) {
        return `${LOOKS_PIN_FILE} is not <commit> <tree> and one newline: two runs of 40 lower-case hex, one space`;
    }
    return undefined;
}

/** The pin's two hashes, from bytes `pinProblem` accepts. */
function pinOf(bytes) {
    const [commit, tree] = bytes.toString('latin1').slice(0, -1).split(' ');
    return { commit, tree };
}

/**
 * The pin `root` (this repository's checkout) holds on the disk: `{ commit,
 * tree }`. Throws when the file is missing, is not a plain file (a link is
 * refused before it is read), or is not exactly a pin (`pinProblem`) — never
 * a guess at what a malformed pin meant.
 */
export function readLooksPin(root) {
    const path = join(root, LOOKS_PIN_FILE);
    if (!existsSync(path) && !isLink(path)) {
        throw new Error(`no ${LOOKS_PIN_FILE}: nothing pins a private commit`);
    }
    if (!lstatSync(path).isFile()) {
        throw new Error(`${LOOKS_PIN_FILE} is not a plain file (a link or a directory): a pin is read where it is`);
    }
    const bytes = readFileSync(path);
    const why = pinProblem(bytes);
    if (why !== undefined) {
        throw new Error(why);
    }
    return pinOf(bytes);
}

function isLink(path) {
    try {
        return lstatSync(path).isSymbolicLink();
    } catch {
        return false;
    }
}

/**
 * The pin read in shell, as the deploy workflow's `looks` job runs it, from
 * the checkout's root. It opens with `set -euo pipefail`, so it is safe
 * under any bash invocation and not only under `shell: bash` (the 8c1
 * critic's item 3; `PACK_SCRIPT`, in `scripts/looks-artifact.mjs`, which
 * re-exports this one, opens with the same line). Then: a link refused
 * before anything reads it, the byte count, the shape (an explicit
 * character list, never a range a locale could widen), the whole file
 * against the line it parsed — the shape `readLooksPin` reads too —
 * **then the gate, a line of its own written from `CANARY_COMMIT`** (step
 * 8g-pre): until a release the commit half is the canary's and no other,
 * refused in one line naming no path and no hash, before the outputs the
 * private checkout reads are written — so another commit of the private
 * repository is never fetched onto a public runner, where the checkout
 * prints its subject — and **one** write to `$GITHUB_OUTPUT` carrying
 * `commit=` and `tree=`. A refusal writes nothing and names no private
 * thing: the file is public. No blank line, so the workflow grammar's
 * `run: |` block holds it as it is (V5). The workflow test holds the step
 * to this string verbatim (8c3). The gate is not `readLooksPin`'s or
 * `pinProblem`'s: the harness's pinned-pair reads share that shape over
 * planted canaries, whose commit is another.
 */
export const PIN_SCRIPT = `set -euo pipefail
pin=${LOOKS_PIN_FILE}
refuse() { echo "$pin is not one commit and its packed tree: two runs of 40 lower-case hex, one space, one newline, ${LOOKS_PIN_BYTES} bytes, a plain file" >&2; exit 1; }
[ ! -L "$pin" ] || refuse
[ "$(wc -c < "$pin")" -eq ${LOOKS_PIN_BYTES} ] || refuse
line="$(cat "$pin")"
shape='^[0123456789abcdef]{40} [0123456789abcdef]{40}$'
[[ "$line" =~ $shape ]] || refuse
commit="\${line%% *}"
tree="\${line##* }"
printf '%s %s\\n' "$commit" "$tree" | cmp -s - "$pin" || refuse
[ "$commit" = "${CANARY_COMMIT}" ] || { echo "the pin names another commit than the canary's (CANARY_COMMIT): until a release a preview fetches that commit and no other" >&2; exit 1; }
printf 'commit=%s\\ntree=%s\\n' "$commit" "$tree" >> "$GITHUB_OUTPUT"
`;

/**
 * The line the deploy workflow's `looks` job computes its packed tree with
 * (`PACK_SCRIPT` in `scripts/looks-artifact.mjs` holds it verbatim, after
 * its own `set -euo pipefail`, which this line needs: without `pipefail`
 * an unreadable `$PIN` assigns the empty tree and carries on): the root
 * entries of the pinned commit `$PIN` in the clone at `looks`, read with
 * replace objects off and from the tree's root whatever the directory
 * (`--no-replace-objects`, `--full-tree`, as every private-look read),
 * less the root `README.md` and `LOG.md`, written by `git mktree` — into
 * `$tree`.
 */
export const PACKED_TREE_SCRIPT = `tree="$(git --no-replace-objects -C looks ls-tree --full-tree "$PIN" | awk -F '\\t' '$2 != "README.md" && $2 != "LOG.md"' | git -C looks mktree)"`;

/** `env` with the variables that tell git where a repository is dropped, and replace objects off — as every private-look read runs. */
function gitEnv(env) {
    const clean = { ...env, GIT_NO_REPLACE_OBJECTS: '1' };
    for (const name of GIT_LOCATION_VARS) {
        delete clean[name];
    }
    return clean;
}

/** A git runner over the repository whose root is `dir`, or a throw when `dir` is not a repository's own root. */
function gitAt({ dir, git = 'git', env = process.env }) {
    const top = gitTopOf({ dir, git, env });
    if (realpathSync(top) !== realpathSync(dir)) {
        throw new Error(`${dir} is not a repository's root (git reads ${top})`);
    }
    const clean = gitEnv(env);
    return (args, encoding = 'utf8') =>
        execFileSync(git, ['--no-replace-objects', ...args], {
            cwd: dir,
            env: clean,
            encoding,
            maxBuffer: 256 * 1024 * 1024,
            stdio: ['ignore', 'pipe', 'pipe'],
        });
}

/**
 * The packed tree of `commit` in the private repository whose root is `dir`
 * — its root entries (`git ls-tree -z`, not recursive) less `PACKED_OUT`,
 * hashed as git hashes a tree object (`tree <size>\0`, then per entry the
 * mode without its leading zero, the name, a NUL and the 20-byte id, in the
 * commit's own order) — as 40 lower-case hex. With `prefix`, the same of
 * that subtree of the commit (how this repository's tracked fixture is
 * read: `layout/fixture-private-looks`). Writes nothing: no object enters
 * the clone. Throws when git cannot run, `dir` is not a repository's root,
 * or the commit (or the subtree) is not there.
 */
export function packedTreeOf({ dir, commit, prefix, git, env }) {
    if (typeof commit !== 'string' || !FULL_COMMIT.test(commit)) {
        throw new TypeError(`a packed tree is read at a full commit (40 lower-case hex), not ${JSON.stringify(commit)}`);
    }
    if (prefix !== undefined && (typeof prefix !== 'string' || !TREE_PREFIX.test(prefix))) {
        throw new TypeError(`a subtree is named by lower-case words and hyphens, slash-separated, not ${JSON.stringify(prefix)}`);
    }
    const tree = prefix === undefined ? commit : `${commit}:${prefix}`;
    const out = gitAt({ dir, git, env })(['ls-tree', '-z', '--full-tree', tree], 'buffer').toString('latin1');
    const parts = [];
    for (const entry of out.split('\0')) {
        if (entry === '') {
            continue;
        }
        // "<mode> <type> <object>\t<name>", the name as git stores its bytes.
        const m = /^(\d{6}) (\w+) ([0-9a-f]{40})\t([\s\S]+)$/.exec(entry);
        if (m === null) {
            throw new Error(`git ls-tree: an entry this reader does not know: ${JSON.stringify(entry)}`);
        }
        if (PACKED_OUT.includes(m[4])) {
            continue;
        }
        parts.push(Buffer.from(`${m[1].replace(/^0+/, '')} ${m[4]}\0`, 'latin1'), Buffer.from(m[3], 'hex'));
    }
    const body = Buffer.concat(parts);
    return createHash('sha1').update(Buffer.concat([Buffer.from(`tree ${body.length}\0`, 'latin1'), body])).digest('hex');
}

/**
 * **The belt on the deploy road** (step 9a-1; STEP-9-PLAN §3.2 and §13),
 * pure over an index's entries and the look directories a tree holds:
 * every refusal as a sentence. The artifact `looks.tar` is uploaded before
 * any job reads the index, so this runs at pin time (`pinLineFor`), before
 * the pack. An entry is admitted when its id is in `released` or `preview`
 * (`RELEASED_LOOK_IDS`, `PREVIEW_LOOK_IDS`) — or it is the travelling
 * canary's (`canaryId`), which is admitted only when `tree` (the pin's packed
 * tree) is `CANARY_TREE`, so the clause goes with that literal at 9b.
 * Refused: an entry whose id is none of those; an entry whose slug is not in
 * `packedSlugs` (`PACKED_SLUGS`); a look directory in `packedSlugs` that no
 * admitted entry names, and any other look directory; and an entry carrying
 * a `budgetReason` (a private sentence that must not travel; a look over its
 * target first moves its reason to a file the pack leaves out, STEP-9-PLAN
 * §13, a stated latent limit). `includedEntries` is untouched: a local
 * preview build and the harness still carry every look a selection names.
 */
export function beltProblems({ entries, dirs, released, tree, preview = PREVIEW_LOOK_IDS, packedSlugs = PACKED_SLUGS, packedClasses = PACKED_CLASSES, canaryId = TRAVELLING_CANARY_ID }) {
    const hex = (id) => `0x${id.toString(16).padStart(2, '0')}`;
    // The canary's id is admitted only for the canary's own packed tree: deleting CANARY_TREE at 9b deletes this clause with it.
    const admittedIds = new Set([...released, ...preview, ...(tree !== undefined && tree === CANARY_TREE ? [canaryId] : [])]);
    const problems = [];
    const named = new Set();
    for (const entry of entries) {
        if (!admittedIds.has(entry.id)) {
            problems.push(`the index names ${entry.slug} at ${hex(entry.id)}, an id in neither RELEASED_LOOK_IDS nor PREVIEW_LOOK_IDS: a pin carries only released or listed looks`);
        } else if (packedSlugs.includes(entry.slug)) {
            named.add(entry.slug);
        }
        if (!packedSlugs.includes(entry.slug)) {
            problems.push(`the index names ${entry.slug}, which PACKED_SLUGS does not — the pack carries only ${packedSlugs.join(', ')}`);
        }
        if (typeof entry.cls === 'string' && !packedClasses.includes(entry.cls)) {
            problems.push(`the index gives ${entry.slug} the class ${entry.cls}, which PACKED_CLASSES does not name — the pack carries only ${packedClasses.join(', ')}`);
        }
        if (entry.budgetReason !== undefined) {
            problems.push(`the index entry for ${entry.slug} carries a budgetReason, a private sentence that must not travel in the artifact: move it to a file the pack leaves out and keep a flag`);
        }
    }
    for (const name of dirs) {
        if (!packedSlugs.includes(name)) {
            problems.push(`${name}/: a look directory PACKED_SLUGS does not name — the pack carries only ${packedSlugs.join(', ')}`);
        } else if (!named.has(name)) {
            problems.push(`${name}/: a look directory no admitted index entry names: a pin carries only released or listed looks`);
        }
    }
    return problems;
}

/**
 * The pin line for `commit` (the repository's HEAD by default) in the
 * private repository whose root is `dir`: `<commit> <packed tree>\n`.
 * Refuses — one error listing every problem — what the build's own read of
 * that commit refuses (`readPrivateLooksAt` over the public lists `facts`,
 * read from the theme table when not given, as `selectedIndex` reads it:
 * every file's shape and mode, an index there and valid and agreeing with
 * the public lists, every directory one the index names, every named look's
 * required files) and an index that names no look, which carries nothing:
 * a pin never names a commit the road would carry and the build refuse to
 * read. **And the preview road's gate**: while `RELEASED_LOOK_IDS` is
 * empty a preview carries one tree, `CANARY_TREE`, so a commit whose packed
 * tree is any other is refused — Ink wash's bytes under `canary/`, a
 * `Canary/` folded into `canary/` on a case-insensitive disk, one name
 * twice in a tree, an index naming another look beside the canary's files,
 * a face one byte off (the second 8c2 critic's items 1, 2 and 5); behind
 * it, the belt that reads names only — a commit whose index names a slug
 * `PACKED_SLUGS` does not, or whose tree holds another look directory;
 * and once a release names an id every pin is refused
 * (`previewRoadProblem`) until step 9 rewrites this rule. **And the
 * commit**: one that is not `canaryCommit` (`CANARY_COMMIT` unless a test
 * plants a canary under a commit of its own — its tree is the canary's,
 * its commit cannot be) is refused, and both literals are required at
 * once: the commit `CANARY_COMMIT` with any other packed tree is said to
 * be the two literals drifting apart (step 8g-pre). **Not read here**,
 * stated: a look's own files against their validators (`look.json`, the
 * sheet's lint, the SVG allow-list, its faces, its budget) — the build and
 * `pnpm test` read those under the selection.
 */
export async function pinLineFor({ dir, commit, facts, canaryCommit = CANARY_COMMIT, git, env }) {
    if (typeof canaryCommit !== 'string' || !FULL_COMMIT.test(canaryCommit)) {
        throw new TypeError(`the canary's commit is a full commit (40 lower-case hex), not ${JSON.stringify(canaryCommit)}`);
    }
    const at = commit ?? gitCommitOf({ dir, git, env });
    const known = facts ?? (await publicLookFacts());
    const road = previewRoadProblem(known.released);
    const repo = readPrivateLooksAt({ dir, commit: at, facts: known, git, env });
    const problems = [...repo.problems];
    const dirs = [...new Set(repo.files.filter((file) => file.path.includes('/')).map((file) => file.path.slice(0, file.path.indexOf('/'))))].sort();
    const index = repo.indexText === undefined ? undefined : parsePrivateIndex(repo.indexText).index;
    const tree = packedTreeOf({ dir, commit: at, git, env });
    problems.push(...beltProblems({ entries: index?.looks ?? [], dirs, released: known.released, tree }));
    // Every art file a packed look carries is one its look serves (9a-1, the critic's P2-1).
    for (const slug of dirs.filter((name) => PACKED_SLUGS.includes(name))) {
        const art = repo.files.filter((file) => file.path.startsWith(`${slug}/art/`)).map((file) => file.path.slice(slug.length + 5));
        const text = (path) => {
            try {
                return gitTextAt({ dir, commit: at, path, git, env });
            } catch {
                return undefined;
            }
        };
        problems.push(...servedArtProblems({ slug, art, sheet: text(`${slug}/sheet.css`), fontsText: text(`${slug}/fonts.json`) }));
    }
    if (index !== undefined && index.looks.length === 0) {
        problems.push('the index names no look: a pin names a commit that carries one');
    }
    if (road !== undefined) {
        // After the belt, so a draft beside a released look is refused by its own sentence, not only by the road's tripwire.
        throw new Error(`private looks at ${at}: ${road}${problems.length > 0 ? `\n  - ${problems.join('\n  - ')}` : ''}`);
    }
    if (at !== canaryCommit) {
        problems.push(
            `it is not CANARY_COMMIT ${canaryCommit.slice(0, 12)}, the canary's commit: until a release a preview fetches that commit and no other (the pin step refuses every other before the private checkout)`,
        );
    }
    if (tree !== CANARY_TREE) {
        problems.push(
            `its packed tree ${tree.slice(0, 12)} is not CANARY_TREE ${CANARY_TREE.slice(0, 12)}, the canary's: until a release a preview carries that tree and no other (the-canary-is-public-bytes rebuilds it from this repository's own bytes)` +
                (at === canaryCommit
                    ? ' — and the commit is CANARY_COMMIT: the two literals no longer name one canary (a canary change moves both, the pin and the recipe in one public commit)'
                    : ''),
        );
    }
    if (problems.length > 0) {
        throw new Error(`private looks at ${at}: a pin names no commit the build would refuse, and before a release no commit or tree but the canary's:\n  - ${problems.join('\n  - ')}`);
    }
    return `${at} ${tree}\n`;
}

/**
 * Write `line` (a pin `pinProblem` accepts) to `root`'s `deploy/looks.commit`
 * through a file beside it renamed into place, so the pin is the old one or
 * the new one and never half of either.
 */
export function writeLooksPin(root, line) {
    const why = pinProblem(line);
    if (why !== undefined) {
        throw new Error(why);
    }
    const path = join(root, LOOKS_PIN_FILE);
    const next = `${path}.next`;
    writeFileSync(next, line);
    renameSync(next, path);
}

/**
 * The verdict on one harness run's pair, from facts read elsewhere (pure):
 * `commit` the private commit the run measured; `pin` the pin as this
 * repository's HEAD holds it (`{ commit, tree }`), or `pinError` why it
 * could not be read there; `diskDiffers` whether the file on the disk is
 * other bytes than HEAD's (a `--skip-worktree` or `--assume-unchanged` file
 * that `git status` would not show); `packedTree` the packed tree of
 * `commit`; `publicTree` this repository's HEAD tree; `publicClean` and
 * `privateClean` whether each working tree has no uncommitted change.
 * **The pinned pair** is exactly: the pin at HEAD and on the disk alike, the
 * run's commit the pin's, the pin's tree that commit's packed tree, and a
 * clean public tree; uncommitted changes in the private repository are said
 * and do not count against it, since every read is of the commit and none
 * of the disk. Answers `{ pinned, sentence }`.
 */
export function pairVerdict({ commit, pin, pinError, diskDiffers, packedTree, publicTree, publicClean, privateClean }) {
    const short = (hex) => hex.slice(0, 12);
    const notMeasured = privateClean ? '' : ' (uncommitted changes in the private repository are not measured)';
    let pinned = false;
    let sentence;
    if (pin === undefined) {
        sentence = `${LOOKS_PIN_FILE} at HEAD does not read as a pin — not the pinned pair (${pinError ?? 'no pin'})`;
    } else if (diskDiffers) {
        sentence = `not the pinned pair: ${LOOKS_PIN_FILE} on the disk differs from HEAD's`;
    } else if (commit !== pin.commit) {
        sentence = `not the pin ${short(pin.commit)} — not the pinned pair`;
    } else if (packedTree !== pin.tree) {
        sentence = `the pin's commit, and the pin's tree ${short(pin.tree)} is not its packed tree ${short(packedTree)} — not the pinned pair`;
    } else if (!publicClean) {
        sentence = `the pin, with Stall tree ${short(publicTree)} — not the pinned pair: the public tree has uncommitted changes`;
    } else {
        pinned = true;
        sentence = `the pin, with Stall tree ${short(publicTree)} clean — the pinned pair`;
    }
    return { pinned, sentence: `${sentence}${notMeasured}` };
}

/** Whether the working tree of the repository whose root is `dir` has no uncommitted change, untracked files included (ignored ones not). */
function cleanAt(run) {
    return run(['--no-optional-locks', 'status', '--porcelain', '--untracked-files=normal']).trim() === '';
}

/**
 * The pin as `root`'s HEAD holds it — a plain file there, read as git
 * stores it — and whether the disk's file is other bytes:
 * `{ pin, pinError, diskDiffers }`.
 */
function pinAtHead(run, root) {
    const entry = run(['ls-tree', '-z', '--full-tree', 'HEAD', '--', LOOKS_PIN_FILE]).split('\0')[0];
    const m = /^(\d{6}) blob ([0-9a-f]{40})\t/.exec(entry ?? '');
    if (m === null) {
        return { pinError: `no ${LOOKS_PIN_FILE} at HEAD` };
    }
    if (m[1] !== '100644') {
        return { pinError: `${LOOKS_PIN_FILE} at HEAD is mode ${m[1]}, where a pin is a plain file` };
    }
    const bytes = run(['cat-file', 'blob', m[2]], 'buffer');
    const why = pinProblem(bytes);
    if (why !== undefined) {
        return { pinError: why };
    }
    const path = join(root, LOOKS_PIN_FILE);
    let disk;
    try {
        disk = lstatSync(path).isFile() ? readFileSync(path) : undefined;
    } catch {
        disk = undefined;
    }
    return { pin: pinOf(bytes), diskDiffers: disk === undefined || !disk.equals(bytes) };
}

/**
 * Whether a run that measured `commit` of the private repository at `dir`
 * measured the pinned pair of this repository at `root` (`pairVerdict`,
 * over the facts read here). A pin that does not read is a verdict, not a
 * throw: the harness says so and goes on.
 */
export function pinnedPair({ root, dir, commit, git, env }) {
    const pub = gitAt({ dir: root, git, env });
    const { pin, pinError, diskDiffers } = pinAtHead(pub, root);
    return pairVerdict({
        commit,
        pin,
        pinError,
        diskDiffers,
        packedTree: pin !== undefined && pin.commit === commit ? packedTreeOf({ dir, commit, git, env }) : undefined,
        publicTree: pub(['rev-parse', '--verify', 'HEAD^{tree}']).trim(),
        publicClean: cleanAt(pub),
        privateClean: cleanAt(gitAt({ dir, git, env })),
    });
}

/**
 * The command line, `node scripts/looks-pin.mjs [--write] [dir]` run from
 * `cwd` (the checkout's root): the pin line for the private repository at
 * `dir` (`looks` by default) printed, or with `--write` written to
 * `deploy/looks.commit` — only once the line is computed, so a refusal
 * leaves the old pin. Answers `{ status, stdout, stderr }`. `canaryCommit`
 * is the fact `pinLineFor` reads; the command line never sets it, so it
 * pins the canary's own commit or nothing — a test hands it a planted
 * canary's commit, in-process, to drive the write.
 */
export async function looksPinCommand(args, { cwd = process.cwd(), canaryCommit } = {}) {
    const write = args.includes('--write');
    const dirs = args.filter((arg) => arg !== '--write');
    try {
        if (dirs.length > 1 || dirs.some((arg) => arg.startsWith('-'))) {
            throw new Error('usage: node scripts/looks-pin.mjs [--write] [dir], from the checkout root');
        }
        const line = await pinLineFor({ dir: resolve(cwd, dirs[0] ?? 'looks'), ...(canaryCommit === undefined ? {} : { canaryCommit }) });
        if (write) {
            writeLooksPin(cwd, line);
            return { status: 0, stdout: '', stderr: `looks-pin: wrote ${LOOKS_PIN_FILE}: ${line}` };
        }
        return { status: 0, stdout: line, stderr: '' };
    } catch (error) {
        return { status: 1, stdout: '', stderr: `looks-pin: ${error.message}\n` };
    }
}

if (runAsScript(import.meta.url)) {
    const { status, stdout, stderr } = await looksPinCommand(process.argv.slice(2));
    process.stdout.write(stdout);
    process.stderr.write(stderr);
    process.exitCode = status;
}
