import { mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { build, type PluginOption } from 'vite';
import { afterAll, describe, expect, it, vi } from 'vitest';
import { loadKitLook } from '../layout/workshopKit';
import { KIT_SKELETON } from '../layout/workshopStarter';
import { PLANTED_CLASS, beforeReduce, plantLooks, removePlants } from '../scripts/private-looks-plant.mjs';
import { guardSheets, privateLookReads, privateRows, type PrivateLookRead } from '../scripts/served-sheets.mjs';
import { OG_CARD_MAX_BYTES, ogCardPath, ogCardProblems } from '../scripts/og-card.mjs';
import { deflateSync } from 'node:zlib';
import { ogImageFor } from '../functions/lib/unfurl';
import { embedImagePath } from './domain/embed';
import { gitCommitOf, gitFilesAt, gitTextAt, publicLookFacts, type PublicLookFacts } from '../scripts/private-looks.mjs';
import { wornSheets } from '../scripts/sheet-roles.mjs';
import { FIXTURE_LOOKS_DIR, SELECTION_ENV, selectionFromEnv, withoutSelection } from '../scripts/looks-selection.mjs';
import {
    LOOK_ART_CAP_GZIP,
    LOOK_ART_TARGET_GZIP,
    bytesOf,
    lookArtBudget,
    lookBudgetVerdict,
    printsPublicly,
    privateLookArtBudget,
    privateLookRows,
    weightBuckets,
    type BuiltPart as WeighedPart,
    type LookBudgetVerdict,
    type WeightBuckets,
} from '../scripts/weight-buckets.mjs';
import { attachmentsForTheme } from './domain/attachments';
import { OVER_TARGET_LOOK_IDS, PRIVATE_LOOK_IDS, RELEASED_LOOK_IDS, SHIPPED_THEMES, decodeTheme } from './domain/theme';
import { cardPathFor } from './domain/ogCard';

/** This checkout's root. */
const ROOT = join(import.meta.dirname, '..');

/** Structural, because `rollup` is not a dependency of this app to import types from. */
type BuiltPart = {
    type: string;
    code?: string;
    fileName?: string;
    source?: string | Uint8Array;
};
type BuiltOutput = { output: readonly BuiltPart[] };

function partsOf(result: unknown): readonly BuiltPart[] {
    const outputs = Array.isArray(result)
        ? (result as readonly BuiltOutput[])
        : [result as BuiltOutput];
    return outputs.flatMap((o) => o.output);
}

/**
 * What the origin actually serves, not what `src/` imports.
 *
 * `directory-walls` greps source for an import of the wallet package and will
 * never see this: the key code arrived through a CommonJS `require` inside a
 * dependency, where no import of ours appears. `CLAUDE.md` said that package was
 * "vendored but unused" and the served script carried `Wallet.fromMnemonic`,
 * `mnemonicToSeed` and `HdNode.fromSeed` for every visitor.
 *
 * So this builds the app and reads the bytes. It cannot pass vacuously against
 * a stale or missing `dist/`, and it cannot be satisfied by a comment.
 */
describe('built-bundle-has-no-key-derivation', () => {
    /**
     * Implementations, not export names. The stubs in `vite.config.ts` must
     * keep the names `ecash-lib`'s barrel re-exports, so forbidding
     * `mnemonicToSeed` outright would forbid the fix. These strings appear only
     * in the real bodies.
     */
    const FORBIDDEN = [
        'fromMnemonic',
        'derivePath',
        'WatchOnlyWallet',
        'DEFAULT_GAP_LIMIT',
        /*
         * `eccScalar.js`, which `ecash-lib`'s barrel re-exports and which
         * `pedersen.js` sits on. Stubbing the mnemonic and HD modules left
         * `randomScalarBytes` — entropy to a valid secp256k1 private key by
         * rejection sampling — in the script every visitor downloads, and
         * this list could not see it: it grepped four names, none of which
         * is in that module (read out of the built bytes, 2026-09-20).
         *
         * These two and not `randomScalarBytes`, because the bundle is
         * minified: a local function's NAME does not survive, and the stub
         * keeps the export name anyway, so grepping for it would be green
         * either way. `CURVE_ORDER` is a property on `exports` and
         * `getRandomValues` is a platform call — both survive minification,
         * both were present before the stub and absent after. This origin
         * holds no key and has nothing to randomise, so a hit on either is
         * a conversation worth forcing.
         */
        'CURVE_ORDER',
        'getRandomValues',
    ] as const;

    /** Proof the stubs are wired, so an empty result cannot read as a pass. */
    const REFUSAL = 'Stall holds no key: key derivation is not bundled';

    it('serves no path from a mnemonic to a private key', async () => {
        const result = (await build({
            logLevel: 'silent',
            build: { write: false },
        })) as unknown as BuiltOutput;

        const scripts = result.output.filter((part) => part.type === 'chunk');
        expect(scripts.length, 'no script chunk was emitted').toBeGreaterThan(0);
        const code = scripts.map((chunk) => chunk.code ?? '').join('\n');

        expect(code).toContain(REFUSAL);
        for (const symbol of FORBIDDEN) {
            expect(code, `${symbol} is in the served script`).not.toContain(symbol);
        }

        // The 1.2 MB wasm was base64-inlined and ran through `initSync` at
        // import — 80% of the script, for one hash. It must not come back: a
        // `.wasm` re-fetch would need `wasm-unsafe-eval`, and an inline blob is
        // the weight `@noble/hashes` replaced.
        expect(code, 'the wasm base64 is back in the bundle').not.toContain(
            'ECASH_LIB_WASM_BASE64',
        );
        expect(code, 'wasm is being instantiated at runtime').not.toContain('initSync');
    }, 120_000);
});

/**
 * Nothing this origin serves may be a `data:` URL. Vite inlines any asset
 * under 4096 bytes unless told otherwise, and the deployed CSP refuses
 * `data:` in both `font-src` and `img-src` — so a small font subset or icon
 * would ship, pass every test that reads code, and silently fail to render in
 * the one place that matters. `assetsInlineLimit: 0` in vite.config.ts is the
 * setting; this proves the output.
 */
describe('nothing-is-served-as-a-data-url', () => {
    it('emits no data: url in its stylesheets, and no cross-origin font', async () => {
        const result = await build({ logLevel: 'silent', build: { write: false } });
        const parts = partsOf(result);
        expect(parts.length, 'nothing was built').toBeGreaterThan(0);
        // The stylesheets specifically: an inlined asset lands in the emitted
        // CSS as `url(data:...)`. Scanning script text instead reads library
        // string constants — a dependency legitimately contains "data:image"
        // as prose, and that is not an asset this origin serves.
        const css = parts
            .filter((part) => (part.fileName ?? '').endsWith('.css'))
            .map((part) => (typeof part.source === 'string' ? part.source : ''))
            .join('\n');
        expect(css.length, 'no stylesheet was emitted').toBeGreaterThan(0);
        expect(css).not.toMatch(/url\(\s*['"]?data:/);
        // Self-hosted means self-hosted: a font fetched from a CDN would need
        // the CSP to grow and hands a third party every visitor.
        expect(css).not.toMatch(/url\(\s*['"]?https?:/);
        // The faces are actually in the output, so an empty CSS file cannot
        // read as a pass.
        const woff = parts.filter((p) => (p.fileName ?? '').endsWith('.woff2'));
        // Inter's two subsets, Stall Serif's four (roman and italic) and JetBrains
        // Mono's two (2026-09-26).
        expect(woff.length, 'every self-hosted subset is emitted as a file').toBe(8);
    }, 120_000);
});

/**
 * The new-build check follows the page's own entry script (`import.meta.url`
 * of the module `boot` lives in, `runningEntry`, step 9a-2), so one fact must
 * hold in the built page: `src/app.ts` sits in the one JS chunk `index.html`
 * names, under `/assets/`. If it did not (a `manualChunks`, an `import()` of
 * the boot module, a second entry), the running script would never equal the
 * document's and every unattended screen would reload about every 20 minutes
 * for ever. And the entry's name must move with its CSS (a CSS-only deploy is
 * then a new build): Vite folds the stylesheet into the entry chunk's hash.
 * Cost: three more full builds (about 15 s). Mutation proofs: a `manualChunks`
 * splitting app.ts out is planted in the test itself and must be refused.
 */
describe('the-boot-module-is-in-the-entry-chunk-the-document-names', () => {
    type Part = { type: string; fileName: string; source?: string | Uint8Array; moduleIds?: string[] };
    const named = (parts: Part[]): string | undefined => /<script[^>]*\ssrc="(\/assets\/[^"]+\.js)"/.exec(String(parts.find((part) => part.fileName === 'index.html')?.source ?? ''))?.[1];
    const problems = (parts: Part[]): string[] => {
        const entryPath = named(parts);
        if (entryPath === undefined) {
            return ['index.html names no module script under /assets/'];
        }
        const out: string[] = [];
        const chunks = parts.filter((part) => part.type === 'chunk');
        if (chunks.length !== 1) {
            out.push(`${chunks.length} JS chunks are emitted, where the entry must be the only one`);
        }
        const entry = chunks.find((part) => `/${part.fileName}` === entryPath);
        if (entry === undefined) {
            out.push(`no chunk is ${entryPath}`);
        } else if (!(entry.moduleIds ?? []).some((id) => /\/src\/app\.ts$/.test(id))) {
            out.push(`${entryPath} does not contain src/app.ts`);
        }
        return out;
    };

    it('holds in the real build, goes red when manualChunks splits app.ts out, and the entry name moves with a CSS-only change', async () => {
        const real = ((await build({ logLevel: 'silent', build: { write: false } })) as unknown as { output: Part[] }).output;
        expect(problems(real)).toEqual([]);
        expect(named(real)).toMatch(/^\/assets\/index-[\w-]+\.js$/);

        const split = ((await build({
            logLevel: 'silent',
            build: { write: false, rollupOptions: { output: { manualChunks: (id: string) => (/\/src\/app\.ts$/.test(id) ? 'boot' : undefined) } } },
        })) as unknown as { output: Part[] }).output;
        expect(problems(split), 'a planted manualChunks that splits app.ts out is refused').not.toEqual([]);

        const restyled = ((await build({
            logLevel: 'silent',
            plugins: [{ name: 'plant-one-css-rule', transform: (code: string, id: string) => (id.endsWith('/src/ui/stall.css') ? `${code}\n.planted-one-rule { color: red; }\n` : undefined) }],
            build: { write: false },
        })) as unknown as { output: Part[] }).output;
        expect(named(restyled), 'one CSS rule moves the entry script\'s name').not.toBe(named(real));
    }, 240_000);
});

/*
 * The weight guard, split by who pays (step 6, 6.1 of the step-6 plan v2):
 * `scripts/weight-buckets.mjs` puts every emitted file in one bucket —
 * every visitor, one worn-only look, or on demand — and each ceiling reads
 * the bucket it is about. One production build and one probe build (the
 * app's config plus `layout/probe.html`, which carries the harness's
 * worn-only fixture look), each built once for this file.
 */
let appBuild: Promise<readonly WeighedPart[]> | undefined;
let probeBuild: Promise<readonly WeighedPart[]> | undefined;
const builtParts = (configFile?: string): Promise<readonly WeighedPart[]> =>
    build({ configFile, logLevel: 'silent', build: { write: false } }).then(
        (result) => partsOf(result) as unknown as readonly WeighedPart[],
    );
const appParts = (): Promise<readonly WeighedPart[]> => (appBuild ??= builtParts());
const probeParts = (): Promise<readonly WeighedPart[]> => (probeBuild ??= builtParts('vite.probe.config.ts'));

/**
 * The workshop kit's build (`vite.workshop.config.ts`, which refuses to
 * build without a command named — `scripts/workshop.mjs` names one), with
 * `plugins` added: the kit's sheet is worn-only since 8d1, so its weight is
 * a look's budget, read here on a real build of the kit.
 */
async function workshopBuiltParts(plugins: PluginOption[] = []): Promise<readonly WeighedPart[]> {
    const before = process.env['STALL_WORKSHOP_CMD'];
    process.env['STALL_WORKSHOP_CMD'] = 'probe';
    try {
        const result = await build({ configFile: 'vite.workshop.config.ts', logLevel: 'silent', plugins, build: { write: false } });
        return partsOf(result) as unknown as readonly WeighedPart[];
    } finally {
        if (before === undefined) delete process.env['STALL_WORKSHOP_CMD'];
        else process.env['STALL_WORKSHOP_CMD'] = before;
    }
}

/** The worn-only look sheets the role table names, as the buckets read them. */
const WORN = wornSheets().map((sheet) => ({ lookClass: sheet.lookClass!, source: sheet.path }));

/** Every emitted CSS file's text, by file name. */
function cssText(parts: readonly WeighedPart[], names: readonly string[]): string {
    return parts
        .filter((part) => names.includes(part.fileName) && part.fileName.endsWith('.css'))
        .map((part) => (typeof part.source === 'string' ? part.source : ''))
        .join('\n');
}

/**
 * A deploy build carrying the private looks `selection` names (8e2), in
 * memory: the app's own config with its private-look plugin made to read
 * that selection (`privateLooks({ env })` in `vite.config.ts`) — a vitest
 * worker selects nothing (`VITEST`), so the selection is handed over rather
 * than read from this process. The one difference from `appParts`. `facts`:
 * public lists of the test's own, for a plant that needs a second reserved
 * id (only one is reserved today).
 */
async function deployParts(selection: Readonly<Record<string, string>>, facts?: PublicLookFacts): Promise<readonly WeighedPart[]> {
    const { default: config, privateLooks } = await import('../vite.config');
    const env: Record<string, string | undefined> = { ...withoutSelection(process.env), ...selection };
    delete env['VITEST'];
    let swapped = 0;
    const plugins = (config.plugins ?? []).map((plugin) => {
        if (typeof plugin === 'object' && plugin !== null && (plugin as { name?: string }).name === 'stall-private-looks') {
            swapped += 1;
            return privateLooks({ env, ...(facts === undefined ? {} : { facts }) });
        }
        return plugin;
    });
    expect(swapped, 'the app config carries one private-look plugin to swap').toBe(1);
    const result = await build({ ...config, configFile: false, plugins, logLevel: 'silent', build: { ...config.build, write: false } });
    return partsOf(result) as unknown as readonly WeighedPart[];
}

/**
 * Every private look a build with `selection` carries, read as that build
 * reads them (`privateLookReads` over the selection alone: the same index,
 * target and commit), and the worn-only entries the buckets file them under
 * — every one of them, not only the look a test is about (the
 * weight-buckets critic's item 5: a preview build carries every look its
 * index names, and a look left out of the worn list lands on demand, raw).
 */
async function carriedLooks(
    selection: Readonly<Record<string, string>>,
    { facts, gitEnv }: { facts?: PublicLookFacts; gitEnv?: Readonly<Record<string, string | undefined>> } = {},
): Promise<readonly PrivateLookRead[]> {
    return privateLookReads({ env: selection, ...(facts === undefined ? {} : { facts }), ...(gitEnv === undefined ? {} : { gitEnv }) });
}
const wornOf = (looks: readonly PrivateLookRead[]) => looks.map((look) => ({ lookClass: look.entry.cls, source: `${look.entry.slug}/sheet.css` }));

/**
 * What a visitor's first load costs, held on the public build and — since
 * 8e2 — on a deploy build carrying the private looks a run reads: the
 * merged rows and the loader ride the entry, a look's sheet and art never do.
 */
const EVERY_VISITOR_CEILING_BYTES = 915_000;

/** A byte count as a run prints it. */
const figure = (bytes: number): string => bytes.toLocaleString('en-US');

describe('every-visitor-weight-has-a-ceiling', () => {
    /*
     * What a first visit to any page of the app downloads before anything
     * is painted: index.html, its entry chunk and every chunk that imports
     * statically, and the CSS they link (`weightBuckets`' every-visitor
     * bucket). Faces, decoration art and pictures a script imports are on
     * demand, and a worn-only look's sheet and art are that look's alone,
     * so neither is here. Measured 860,043 bytes on 2026-09-27 (the three
     * look sheets naming themselves included); the ceiling is that plus the
     * same deliberate 4% the served ceiling's readings have been given.
     * The number to watch is the delta a raise records; the ceiling is the
     * alarm. Red: a ~40 KB static import from render.ts.
     *
     * 861,724 at 8e2 (main 1c95aa0) and 864,512 after step 8f1's hooks and
     * its critic's fixes, measured in a vitest worker with no private look;
     * 866,176 after 8f2 and its critic's fixes (+1,664: the name ladder's
     * fit read by ink, `src/ui/signInk.ts`, its own box only); 866,652 after
     * the critic's re-check (+476: the line measured as painted — its
     * `text-transform`, small caps and width); 866,786 after the face
     * re-subset (+118: the four Latin `unicode-range`s of stall.css's
     * `@font-face` rules, which the entry CSS carries — the faces themselves
     * are on demand; +16: RUB's sign `₽` written after the figure, its
     * `symbolAfter` in the entry chunk); 866,719 once `quoteFigure` took its
     * sign from `withSymbol` (−67: the second copy of that composer gone).
     * **Kept at 895,000 when the ceilings were split by bucket**
     * (D-2026-10-06-07): this alarm is this bucket's alone again, and the
     * on-demand bucket has its own (`on-demand-weight-has-a-ceiling`). The
     * served sum that read this bucket a second time is retired. **The room
     * is two numbers** (the weight-buckets critic's item 2), and the second
     * is the one that ships: 28,281 bytes on this public build, and 11,187
     * on a deploy build carrying the tracked fixture (883,813, 2026-10-10 —
     * the merged rows, the loader and the paid gate ride the entry, and a
     * real look's `look.json` costs more than the fixture's 1,173). Each run
     * prints both: this build's here, the deploy build's in
     * `each-look-keeps-its-art-budget`.
     *
     * **Raised to 915,000 (+20,000) on 2026-10-14** (D-2026-10-14-01, the
     * owner: "Theo khuyến nghị"). The money fixes had eaten the room: 873,351
     * public after the 360px phone work (+5,832 over 867,519) and 876,485
     * with the wall's Cycle-card ladder, which left a deploy build carrying
     * the tracked fixture 1,433 bytes (893,567). Every byte of that rise is a
     * figure that no longer loses a digit; none is ornament. The bound on the
     * two buckets together rises by construction to 915,000 + 274,000 =
     * 1,189,000.
     */

    it(`keeps every visitor's download under ${EVERY_VISITOR_CEILING_BYTES} bytes`, async () => {
        const buckets = weightBuckets(await appParts(), { worn: WORN });
        expect(buckets.problems).toEqual([]);
        const files = buckets.everyVisitor.files;
        expect(files).toContain('index.html');
        expect(files.filter((name) => name.endsWith('.js')).length, 'no entry chunk').toBeGreaterThan(0);
        expect(files.filter((name) => name.endsWith('.css')).length, 'no entry CSS').toBeGreaterThan(0);
        expect(buckets.everyVisitor.bytes, 'nothing was measured').toBeGreaterThan(500_000);
        console.log(`weight · every visitor: ${figure(buckets.everyVisitor.bytes)} bytes against a ceiling of ${figure(EVERY_VISITOR_CEILING_BYTES)}`);
        expect(
            buckets.everyVisitor.bytes,
            `every visitor downloads ${buckets.everyVisitor.bytes} bytes against ${EVERY_VISITOR_CEILING_BYTES}`,
        ).toBeLessThan(EVERY_VISITOR_CEILING_BYTES);
    }, 120_000);
});

/**
 * What a screen fetches when it asks — faces, decoration art the entry CSS
 * names, pictures a script imports, chunks nothing imports statically — has
 * its own ceiling (D-2026-10-06-07, the owner, 2026-10-06), and no ceiling
 * sums two buckets.
 *
 * It replaced `served-weight-has-a-ceiling`, which held every-visitor + on
 * demand under one number (1,130,000 at the end) and so counted the
 * every-visitor bucket twice: measured 1,129,498 after step 8f2, it fired
 * with 502 bytes left while every visitor's own download had room — 28,348
 * bytes on the public build, 11,254 on a deploy build carrying a look (the
 * 8f1 critic's item 5; the weight-buckets critic's item 2). Its raises,
 * each with the feature that spent the room, are in `git log -G 'const
 * CEILING_BYTES = ' -- src/bundle.test.ts`. The sum is printed by this test
 * as a report and gates nothing. **The bound on the two together rose by
 * construction**, from 1,130,000 to 895,000 + 274,000 = 1,169,000: the
 * owner chose the split, and this is its number.
 *
 * **On demand is not "rarely"** (the weight-buckets critic's item 6): the
 * door alone paints three minis in the three looks' faces wearing Neon rain
 * and Bunting, so an apex visit fetches three Latin faces (~129 KB), the
 * rain, the bunting, the deck pictures and likely the logo — read from the
 * CSS, not measured in a browser. Faces stay here (`font-display: swap`:
 * not "before anything is painted"). A code split that moves bytes out of
 * the entry (or an `import()` boot always awaits) is filed here and spends
 * this margin where the sum was neutral. The face re-subset PLAN § Decided
 * names spent 2,540 bytes of it (the four Latin subsets cut again with the
 * `≈ → ◆` and currency signs their upstream fonts draw, `₽` among them,
 * `scripts/subset-faces.py`): 265,386 after it, in the same worker.
 *
 * Measured 262,846 bytes on 2026-10-06 (main 6464b67, in a vitest worker
 * with no private look: the eight woff2 subsets, the decoration art, the
 * door's deck pictures and the logo), the ceiling that plus the house's 4%,
 * rounded up to the thousand — so a font subset or a picture added without
 * a deliberate raise (an 85 KB latin-ext subset re-added by accident, say)
 * lands past it. A deploy build is held to it too (the built case of
 * `each-look-keeps-its-art-budget`): a private look's sheet, art and faces
 * are its own worn bucket, never on demand. Red: a file planted on demand past the
 * ceiling, below, over the real build's own buckets; and by hand, a
 * 12,000-byte `?url` picture imported from `render.ts` — on demand 274,846
 * and refused, while every visitor's bucket grew 88 bytes (the URL) and
 * stayed green, where the served sum would have charged both.
 */
const ON_DEMAND_CEILING_BYTES = 274_000;

/** The on-demand ceiling over a build's buckets: what the real build and the plant both go through. */
function onDemandFaults(buckets: WeightBuckets): string[] {
    return buckets.onDemand.bytes < ON_DEMAND_CEILING_BYTES
        ? []
        : [`on demand is ${buckets.onDemand.bytes} bytes against a ceiling of ${ON_DEMAND_CEILING_BYTES}`];
}

describe('on-demand-weight-has-a-ceiling', () => {
    it(`keeps what a screen fetches on demand under ${ON_DEMAND_CEILING_BYTES} bytes, worn-only looks apart`, async () => {
        const parts = await appParts();
        const buckets = weightBuckets(parts, { worn: WORN });
        expect(buckets.problems).toEqual([]);
        expect(buckets.onDemand.files.filter((name) => name.endsWith('.woff2')).length, 'the faces are on demand').toBe(8);
        expect(buckets.onDemand.bytes, 'nothing was measured').toBeGreaterThan(100_000);
        const worn = Object.values(buckets.worn).reduce((sum, bucket) => sum + bucket.bytes, 0);
        expect(buckets.everyVisitor.bytes + buckets.onDemand.bytes + buckets.cards.bytes + worn, 'a file fell out of every bucket').toBe(
            parts.reduce((sum, part) => sum + bytesOf(part), 0),
        );
        console.log(
            `weight · on demand: ${figure(buckets.onDemand.bytes)} bytes against a ceiling of ${figure(ON_DEMAND_CEILING_BYTES)}` +
                ` · served, every visitor + on demand (a report, no ceiling): ${figure(buckets.everyVisitor.bytes + buckets.onDemand.bytes)}`,
        );
        expect(onDemandFaults(buckets)).toEqual([]);
    }, 120_000);

    it('refuses a file planted on demand past the ceiling, and moves no other bucket', async () => {
        const parts = await appParts();
        const before = weightBuckets(parts, { worn: WORN });
        // A font-shaped file nothing names: on demand by the bucket rule, one
        // byte more than the ceiling has left.
        const planted: WeighedPart = {
            type: 'asset',
            fileName: 'assets/planted-on-demand.woff2',
            source: new Uint8Array(Math.max(1, ON_DEMAND_CEILING_BYTES - before.onDemand.bytes + 1)),
            originalFileNames: ['src/ui/fonts/planted-on-demand.woff2'],
        };
        const after = weightBuckets([...parts, planted], { worn: WORN });
        expect(after.problems).toEqual([]);
        expect(after.onDemand.files).toContain(planted.fileName);
        expect(onDemandFaults(after)).toEqual([expect.stringMatching(/^on demand is \d+ bytes against a ceiling of \d+$/)]);
        // The split is the point: a file on demand costs the every-visitor
        // ceiling nothing, where the served sum spent both ceilings' room on it.
        expect(after.everyVisitor).toEqual(before.everyVisitor);
    }, 120_000);
});

describe('every-emitted-file-is-in-one-weight-bucket', () => {
    /*
     * Every file a build emits lands in exactly one bucket, and a worn-only
     * look's file named anywhere else — the entry CSS, a shared decoration
     * another sheet names, another look's sheet — is a refusal: counted in
     * two places it is either under-counted by the look's budget or dropped
     * by the bucket ceilings where a visitor still pays for it. The
     * production build carries no worn-only look yet; the probe build
     * carries the harness's fixture (`layout/fixture-look.css`), which is
     * the subject until one ships. Red: the fixture sheet naming
     * `../src/ui/decor/rain-near.svg`, which `stall.css` also names.
     */
    for (const [name, parts] of [
        ['the production build', appParts],
        ['the probe build (the fixture look)', probeParts],
    ] as const) {
        it(`puts every file of ${name} in one bucket`, async () => {
            const built = await parts();
            const buckets = weightBuckets(built, { worn: WORN });
            expect(buckets.problems).toEqual([]);
            const all = [
                ...buckets.everyVisitor.files,
                ...buckets.onDemand.files,
                ...buckets.cards.files,
                ...Object.values(buckets.worn).flatMap((bucket) => bucket.files),
            ];
            expect(new Set(all).size, 'a file is in two buckets').toBe(all.length);
            expect([...all].sort()).toEqual(built.map((part) => part.fileName).sort());
        }, 120_000);
    }

    it('files the fixture look under its own bucket, sheet and art, on the probe build', async () => {
        const buckets = weightBuckets(await probeParts(), { worn: WORN });
        const fixture = buckets.worn['t-fixture-worn'];
        expect(fixture, 'the probe build emitted no fixture sheet').toBeDefined();
        expect(fixture!.sheet).toMatch(/^assets\/fixture-look-[\w-]+\.css$/);
        expect(fixture!.art).toEqual([expect.stringMatching(/^assets\/ground-[\w-]+\.svg$/)]);
    }, 120_000);

    it('refuses a worn-only file another sheet names, and a worn sheet built into another file', () => {
        const sheet = (fileName: string, source: string, from: string): WeighedPart => ({
            type: 'asset',
            fileName,
            source,
            originalFileNames: [from],
        });
        const entry: WeighedPart = {
            type: 'chunk',
            fileName: 'assets/index.js',
            code: 'x',
            isEntry: true,
            facadeModuleId: '/r/index.html',
            imports: [],
            viteMetadata: { importedCss: new Set(['assets/index.css']) },
        };
        const html = sheet('index.html', '<!doctype html>', '/r/index.html');
        const rain = sheet('assets/rain.svg', '<svg/>', 'src/ui/decor/rain.svg');
        const shared = weightBuckets(
            [
                entry,
                html,
                sheet('assets/index.css', '.a{background:url(/assets/rain.svg)}', 'index.html'),
                sheet('assets/look.css', '.t-x{background:url(/assets/rain.svg)}', 'src/looks/x/look.css'),
                rain,
            ],
            { worn: [{ lookClass: 't-x', source: 'src/looks/x/look.css' }] },
        );
        expect(shared.problems.join('\n')).toMatch(/assets\/rain\.svg is in more than one weight bucket/);
        const inlined = weightBuckets(
            [
                { ...entry, moduleIds: ['/r/src/looks/x/look.css'] },
                html,
                sheet('assets/index.css', '.t-x{--look-sheet:t-x}', 'index.html'),
            ],
            { worn: [{ lookClass: 't-x', source: 'src/looks/x/look.css' }] },
        );
        expect(inlined.problems.join('\n')).toMatch(/built into another file rather than its own sheet/);
    });
});

describe('a-worn-only-look-sheet-is-not-in-the-entry-css', () => {
    /*
     * A worn-only look's sheet is its own file, fetched for a stall that
     * wears it — never in the CSS every visitor downloads, where it would
     * cost every visitor and paint before any stall asked for it. Read by
     * the sheet's own name (`--look-sheet`), so a side-effect import that
     * inlined it anywhere in the every-visitor CSS is caught however it got
     * there. Red: `import '../../layout/fixture-look.css'` in render.ts.
     */
    for (const [name, parts] of [
        ['the production build', appParts],
        ['the probe build', probeParts],
    ] as const) {
        it(`keeps every worn-only sheet out of ${name}'s every-visitor CSS`, async () => {
            const built = await parts();
            const buckets = weightBuckets(built, { worn: WORN });
            const css = cssText(built, buckets.everyVisitor.files);
            expect(css.length, 'no every-visitor CSS was read').toBeGreaterThan(10_000);
            expect(css, 'the shipped looks name themselves in the entry CSS').toMatch(/--look-sheet:\s*t-neo/);
            for (const worn of WORN) {
                expect(css, `${worn.lookClass} is in the every-visitor CSS`).not.toMatch(
                    new RegExp(`--look-sheet:\\s*${worn.lookClass}(?![\\w-])`),
                );
                expect(css, `${worn.lookClass} has a rule in the every-visitor CSS`).not.toContain(`.${worn.lookClass}`);
            }
        }, 120_000);
    }
});

/**
 * A fixed-seed run of decimal digits in one SVG path: art the allow-list
 * passes and gzip cannot shrink much, so a plant lands where it is meant to.
 * gzip -9 of the SVG measured 2026-10-06: 387,656 bytes at 700,000 digits
 * (between the art budget's target and its cap, once a look's own sheet is
 * added) and 774,614 at 1,400,000 (over the cap).
 */
function digitsSvg(count: number): string {
    let seed = 0x2545f491;
    const digits = Array.from({ length: count }, () => {
        seed ^= seed << 13;
        seed ^= seed >>> 17;
        seed ^= seed << 5;
        return String((seed >>> 0) % 10);
    }).join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><path d="M0 0L${digits.replace(/(\d{6})/g, '$1 ')}"/></svg>`;
}
const BETWEEN_DIGITS = 700_000;
const OVER_CAP_DIGITS = 1_400_000;

describe('each-look-keeps-its-art-budget', () => {
    /*
     * What one visitor to a stall in a worn-only look downloads for it, in
     * gzip -9 bytes (Node zlib): the look's sheet and the art its bare rules
     * name, plus the largest row of each decoration slot (`lookArtBudget`),
     * read against a soft target and a hard cap (D-2026-10-06-08,
     * `lookBudgetVerdict`; both numbers and their reasons are in
     * `scripts/weight-buckets.mjs`). Under `LOOK_ART_TARGET_GZIP` (256,000)
     * a look is admitted; from there up to `LOOK_ART_CAP_GZIP` (512,000)
     * only with its id in `OVER_TARGET_LOOK_IDS` (`src/domain/theme.ts`) —
     * **the owner's OK is that public list**, a reviewable public diff as a
     * release is — and a `budgetReason` in its private index, the two held
     * to each other both ways by the index check (the owner, on the
     * weight-buckets critic's item 1); and at or over the cap never. The
     * build refuses the same looks (`readSelectedLooks`, item 9). A look with no index (the kit, the
     * harness's fixture look, a worn-only look the role table ships) is held
     * to the target. **Every look a run reads prints its line** (`weigh`, on
     * stdout under this test's name): the figure against the target and the
     * cap, and the reason when one admitted it — its text in a local run,
     * its length alone where `GITHUB_ACTIONS` is set, since this
     * repository's Actions logs are public (item 8) — so a heavy look is
     * never admitted in silence. The bundled looks are the every-visitor ceiling's, not
     * this budget's. No shipped look is worn only yet, so the subjects are
     * the harness's fixture look on the probe build, the workshop kit on its
     * own build, and every private look a run reads, from its source and on
     * a deploy build — each proved red by a plant beside it.
     */
    /**
     * The verdict, printed: a reason's text in a local run, its length alone
     * where `env` names a public log (`printsPublicly`). `listed`: its id in
     * `OVER_TARGET_LOOK_IDS`, the owner's public OK to weigh over the target.
     */
    const weigh = (
        look: string,
        total: number,
        reason?: string,
        listed = false,
        env: Readonly<Record<string, string | undefined>> = process.env,
    ): LookBudgetVerdict => {
        const verdict = lookBudgetVerdict({ look, total, reason, listed, publicLog: printsPublicly(env) });
        console.log(`look budget · ${verdict.line}`);
        return verdict;
    };
    const budgetOf = (parts: readonly WeighedPart[], lookClass: string, rows: readonly { cls?: string; slot: string }[]) => {
        const buckets = weightBuckets(parts, { worn: WORN });
        const bucket = buckets.worn[lookClass];
        if (bucket === undefined) throw new Error(`${lookClass}: no worn-only bucket`);
        const byName = new Map(parts.map((part) => [part.fileName, part]));
        const bytes = (name: string): string | Uint8Array => byName.get(name)?.source ?? '';
        return lookArtBudget({
            sheet: String(bytes(bucket.sheet)),
            sheetFile: bucket.sheet,
            files: new Map(bucket.art.map((name) => [name, bytes(name)])),
            rows,
        });
    };
    /** The tracked fixture planted as a repository of its own (`plantLooks`), carrying `digits` of art in one rule and its index entry edited by `index`. */
    const plantedLook = (digits: number, index: (entry: Record<string, unknown>) => void = () => {}) =>
        plantLooks(
            (path, text) => {
                if (path === 'fixture/sheet.css') {
                    return beforeReduce(text, `.${PLANTED_CLASS} .item-n { background-image: url(./art/heavy.svg); }`);
                }
                if (path === 'index.json') {
                    const json = JSON.parse(text) as { looks: Record<string, unknown>[] };
                    index(json.looks[0]!);
                    return `${JSON.stringify(json, null, 4)}\n`;
                }
                return text;
            },
            { 'fixture/art/heavy.svg': digitsSvg(digits) },
        );
    /**
     * The planted look as a run reads it: its index validated against
     * `facts` (the theme table's public lists unless a test hands its own),
     * its entry and its files from the commit.
     */
    const readPlanted = async (repo: ReturnType<typeof plantLooks>, facts?: PublicLookFacts) => {
        const look = (await privateLookReads({ env: repo.selection, gitEnv: repo.env, ...(facts === undefined ? {} : { facts }) })).find(
            (candidate) => candidate.entry.cls === PLANTED_CLASS,
        );
        if (look === undefined) throw new Error('the planted look was not read');
        return { look };
    };
    /**
     * The public lists with the planted look's id (the fixture's, 0xfc) in
     * `OVER_TARGET_LOOK_IDS`: what the owner's reviewed diff would give it.
     */
    const listedFacts = async (): Promise<PublicLookFacts> => ({ ...(await publicLookFacts()), overTarget: [0xfc] });
    const REASON = 'A planted look: its weight is the point of the test.';

    it('reads the target, the cap and a reason at their edges, and pins both numbers by value', () => {
        // By literal value: every other assertion here derives its expectation from the symbol it tests.
        expect(LOOK_ART_TARGET_GZIP).toBe(256_000);
        expect(LOOK_ART_CAP_GZIP).toBe(512_000);
        const at = (total: number, reason?: string, listed = false) => lookBudgetVerdict({ look: 't-x', total, reason, listed });
        expect(at(0)).toMatchObject({ admitted: true, state: 'within' });
        expect(at(255_999)).toMatchObject({ admitted: true, state: 'within' });
        expect(at(255_999).line).toBe('t-x: 255,999 gzip -9 bytes, within the 256,000 target (cap 512,000)');
        // A reason the look no longer needs is printed all the same.
        expect(at(1_000, REASON, true)).toMatchObject({ admitted: true, state: 'within' });
        expect(at(1_000, REASON, true).line).toContain(`not needed under the target: ${JSON.stringify(REASON)}`);
        // Between the target and the cap: the public list AND a reason (the owner, on CRITIC-WEIGHT-BUCKETS item 1).
        expect(at(256_000)).toMatchObject({ admitted: false, state: 'refused-over-target' });
        expect(at(511_999)).toMatchObject({ admitted: false, state: 'refused-over-target' });
        expect(at(256_000, REASON, true)).toMatchObject({ admitted: true, state: 'admitted-over-target' });
        expect(at(511_999, REASON, true)).toMatchObject({ admitted: true, state: 'admitted-over-target' });
        expect(at(300_000, REASON, true).line).toBe(
            `t-x: 300,000 gzip -9 bytes, 44,000 over the 256,000 target, under the 512,000 cap — admitted: in OVER_TARGET_LOOK_IDS, budgetReason ${JSON.stringify(REASON)}`,
        );
        // A reason the public list does not name, and a listing with no reason: each refused, and the line says which.
        expect(at(300_000, REASON, false)).toMatchObject({ admitted: false, state: 'refused-over-target' });
        expect(at(300_000, REASON, false).line).toContain('a budgetReason stated, and its id not in OVER_TARGET_LOOK_IDS');
        expect(at(300_000, REASON, false).line).not.toContain(REASON);
        expect(at(300_000, undefined, true)).toMatchObject({ admitted: false, state: 'refused-over-target' });
        expect(at(300_000, undefined, true).line).toContain('its id in OVER_TARGET_LOOK_IDS, and no budgetReason stated in its index');
        expect(at(512_000, REASON, true)).toMatchObject({ admitted: false, state: 'over-cap' });
        expect(at(2_000_000, REASON, true)).toMatchObject({ admitted: false, state: 'over-cap' });
        // A reason the index reader refuses is no reason here either: fail closed.
        for (const blank of ['', ' ', '\t\n', '\u00a0', 'two\nlines', 'é'.repeat(401)]) {
            expect(at(300_000, blank, true), JSON.stringify(blank)).toMatchObject({ admitted: false, state: 'refused-over-target' });
        }
        // A reading that failed is not a light look.
        for (const broken of [Number.NaN, Number.POSITIVE_INFINITY, -1]) {
            expect(at(broken, REASON, true)).toMatchObject({ admitted: false, state: 'unread' });
        }
        // In a public log a reason is counted, never printed (the weight-buckets critic's item 8).
        expect(printsPublicly({})).toBe(false);
        expect(printsPublicly({ GITHUB_ACTIONS: 'true' })).toBe(true);
        expect(printsPublicly({ GITHUB_ACTIONS: '' })).toBe(true);
        for (const total of [1_000, 300_000]) {
            const hidden = lookBudgetVerdict({ look: 't-x', total, reason: REASON, listed: true, publicLog: true });
            expect(hidden.admitted).toBe(true);
            expect(hidden.line).not.toContain(REASON);
            expect(hidden.line).toContain(`stated (${[...REASON].length} characters; not printed in a public log)`);
            expect(lookBudgetVerdict({ look: 't-x', total, reason: REASON, listed: true, publicLog: false }).line).toContain(JSON.stringify(REASON));
        }
    });

    it(`admits every worn-only look the role table names (none yet), and the fixture look, within the ${LOOK_ART_TARGET_GZIP} target`, async () => {
        const production = await appParts();
        // The loop below weighs nothing while no shipped look is worn only
        // (the critic's item 7): said by count, and held to the theme table,
        // so the day a row is worn only this test names it — and this
        // literal, with the test's "(none yet)", is changed in that diff.
        const wornLooks = wornSheets().filter((s) => s.role === 'look');
        expect(wornLooks.map((s) => s.lookClass).sort()).toEqual(
            SHIPPED_THEMES.map(({ id }) => decodeTheme(id))
                .filter((t) => t.sheetLoad === 'worn')
                .map((t) => t.sheetClass)
                .sort(),
        );
        expect(wornLooks, 'a shipped look is worn only: this test weighs it now, so drop "(none yet)"').toHaveLength(0);
        for (const sheet of wornLooks) {
            const row = SHIPPED_THEMES.map(({ id }) => decodeTheme(id)).find((t) => t.sheetClass === sheet.lookClass)!;
            const reading = budgetOf(production, sheet.lookClass!, attachmentsForTheme(row.id));
            // A shipped look has no private index to state a reason in: the target is its limit.
            const verdict = weigh(sheet.lookClass!, reading.total);
            expect(verdict.admitted, `${verdict.line} ${JSON.stringify(reading)}`).toBe(true);
        }
        const fixture = budgetOf(await probeParts(), 't-fixture-worn', []);
        expect(fixture.total, 'the fixture look was not read').toBeGreaterThan(100);
        expect(weigh('t-fixture-worn', fixture.total).state).toBe('within');
    }, 120_000);

    /*
     * The workshop kit's look, on the kit's own build (8d1; STEP-6-PLAN v2
     * item 6.8): the kit loads its sheet the worn-only way, so what a
     * creator's look costs one visitor is a look's budget — the sheet and
     * its art as the kit build emits them, the rows from `look.json`. A kit
     * has no private index, so the target is its limit. The committed kit is
     * the skeleton, a few dozen bytes; red (`needs-reason`) over a planted
     * kit whose sheet names ~388 KB gzip of art — between the target and the
     * cap, where only a stated reason admits a look — in a folder shaped
     * like the kit's (`…/workshop/theme-workshop.css`, the path the weight
     * guard knows the kit's sheet by). Not covered, stated: the kit's
     * commands do not run this budget; a creator meets it in `pnpm test`.
     */
    it(`keeps the workshop kit's look within the ${LOOK_ART_TARGET_GZIP} target, on the kit's own build`, async () => {
        const parts = await workshopBuiltParts();
        const buckets = weightBuckets(parts, { worn: WORN });
        expect(buckets.problems).toEqual([]);
        expect(buckets.worn['t-workshop'], 'the kit build emitted no sheet of the kit’s own').toBeDefined();
        const reading = budgetOf(parts, 't-workshop', loadKitLook().rows);
        expect(reading.total, 'the kit look was not read').toBeGreaterThan(20);
        expect(weigh('t-workshop', reading.total).state, JSON.stringify(reading)).toBe('within');

        const dir = realpathSync(mkdtempSync(join(tmpdir(), 'stall-kit-budget-')));
        try {
            mkdirSync(join(dir, 'workshop', 'art'), { recursive: true });
            writeFileSync(join(dir, 'workshop', 'art', 'heavy.svg'), digitsSvg(BETWEEN_DIGITS));
            const sheet = join(dir, 'workshop', 'theme-workshop.css');
            writeFileSync(
                sheet,
                '.t-workshop { --look-sheet: t-workshop; background-image: url(art/heavy.svg); }\n' +
                    '@media (prefers-reduced-motion: reduce) {}\n',
            );
            const heavy = await workshopBuiltParts([
                {
                    name: 'test:plant-kit-sheet',
                    enforce: 'pre',
                    resolveId(source) {
                        const [path, query] = source.split('?');
                        if (!/[/\\]workshop[/\\]theme-workshop\.css$/.test(path!)) return undefined;
                        return query === undefined ? sheet : `${sheet}?${query}`;
                    },
                },
            ]);
            const planted = budgetOf(heavy, 't-workshop', []);
            expect(planted.total, 'the planted kit is not between the target and the cap').toBeGreaterThanOrEqual(LOOK_ART_TARGET_GZIP);
            expect(planted.total, 'the planted kit is not between the target and the cap').toBeLessThan(LOOK_ART_CAP_GZIP);
            expect(lookBudgetVerdict({ look: 't-workshop', total: planted.total })).toMatchObject({ admitted: false, state: 'refused-over-target' });
        } finally {
            rmSync(dir, { recursive: true, force: true });
        }
    }, 180_000);

    /*
     * Every private look a run reads (`scripts/served-sheets.mjs`: the
     * tracked fixture always, the selection when the environment names one
     * — the real look in a deploy job's `pnpm test`), from its source: its
     * sheet as written, every target the lint admits read (`url()` and
     * `image-set()` entries, `the-source-budget-reads-image-set-targets`) —
     * not under the build in practice, which minifies the sheet and adds the
     * 37-byte copyright line (by construction it could be, by up to those
     * 37 bytes; the deploy build's own bucket below reads the stamped
     * sheet) — its art as
     * the build writes it (SVGs re-serialised), its rows from its
     * `look.json` (`privateLookArtBudget`), its reason from its index entry.
     * A deploy build's own worn bucket is the case after the plants.
     */
    it('admits every private look a run reads under the target, or under the cap on a stated reason, from its source', async () => {
        const rows = privateRows(await guardSheets());
        expect(rows.some((row) => row.look.source === 'fixture'), 'the fixture is read').toBe(true);
        for (const row of rows) {
            const reading = privateLookArtBudget(row.look);
            expect(reading.total, `${row.path}: the look was not read`).toBeGreaterThan(100);
            const verdict = weigh(row.lookClass, reading.total, row.look.entry.budgetReason, OVER_TARGET_LOOK_IDS.includes(row.look.entry.id));
            expect(verdict.admitted, `${row.path}: ${verdict.line} ${JSON.stringify(reading)}`).toBe(true);
        }
    }, 60_000);

    /*
     * The verdict over planted private looks, read the way a run reads one
     * (`privateLookReads` over a repository planted from the fixture: its index
     * validated, the entry's `budgetReason` carried, `privateLookArtBudget`).
     */
    it('admits a private look between the target and the cap only when the public list names it and its index says why, and prints it', async () => {
        const reasoned = (entry: Record<string, unknown>) => {
            entry['budgetReason'] = REASON;
        };
        // Neither: refused by the budget.
        const without = await readPlanted(plantedLook(BETWEEN_DIGITS));
        expect(without.look.entry.budgetReason).toBeUndefined();
        const total = privateLookArtBudget(without.look).total;
        expect(total, 'the plant is not between the target and the cap').toBeGreaterThanOrEqual(LOOK_ART_TARGET_GZIP);
        expect(total, 'the plant is not between the target and the cap').toBeLessThan(LOOK_ART_CAP_GZIP);
        expect(lookBudgetVerdict({ look: PLANTED_CLASS, total, reason: without.look.entry.budgetReason })).toMatchObject({
            admitted: false,
            state: 'refused-over-target',
        });
        // A reason the public list does not name: the index itself is refused, so the look is never read.
        await expect(readPlanted(plantedLook(BETWEEN_DIGITS, reasoned))).rejects.toThrow(
            /states a budgetReason, and OVER_TARGET_LOOK_IDS does not name the id/,
        );
        // Listed, with no reason: refused the same way.
        await expect(readPlanted(plantedLook(BETWEEN_DIGITS), await listedFacts())).rejects.toThrow(
            /OVER_TARGET_LOOK_IDS names the id, and its entry states no budgetReason/,
        );

        // Listed and reasoned: admitted, and printed.
        const admitted = await readPlanted(plantedLook(BETWEEN_DIGITS, reasoned), await listedFacts());
        expect(admitted.look.entry.budgetReason).toBe(REASON);
        const log = vi.spyOn(console, 'log');
        try {
            const total = privateLookArtBudget(admitted.look).total;
            // A local run prints the reason's text…
            const local = weigh(`${PLANTED_CLASS} (planted by this test)`, total, admitted.look.entry.budgetReason, true, {});
            expect(local).toMatchObject({ admitted: true, state: 'admitted-over-target' });
            expect(log).toHaveBeenLastCalledWith(expect.stringContaining(`in OVER_TARGET_LOOK_IDS, budgetReason ${JSON.stringify(REASON)}`));
            // …and a run in a public log (GitHub Actions) its length alone.
            const inPublic = weigh(`${PLANTED_CLASS} (planted by this test, as an Actions log prints it)`, total, admitted.look.entry.budgetReason, true, {
                GITHUB_ACTIONS: 'true',
            });
            expect(inPublic).toMatchObject({ admitted: true, state: 'admitted-over-target' });
            expect(log).toHaveBeenLastCalledWith(expect.stringContaining(`budgetReason stated (${[...REASON].length} characters`));
            expect(log).toHaveBeenLastCalledWith(expect.not.stringContaining(REASON));
        } finally {
            log.mockRestore();
        }
    }, 60_000);

    /*
     * The source reading reads every target the lint admits (the critic's
     * item 3): a look naming its art through `image-set("./art/x.svg" 1x)`
     * read 2,774 gzip bytes from its source — `within` — and 388,777 built.
     * Read with the lint's own reader now (`urlTargets`, through
     * `builtUrls`), the source and the build agree: between the target and
     * the cap, refused at the build with no reason, and with one admitted
     * from its source and on the build's own worn bucket.
     */
    it('the-source-budget-reads-image-set-targets', async () => {
        const viaImageSet = (index: (entry: Record<string, unknown>) => void = () => {}) =>
            plantLooks(
                (path, text) => {
                    if (path === 'fixture/sheet.css') {
                        return beforeReduce(text, `.${PLANTED_CLASS} .item-n { background-image: image-set("./art/heavy.svg" 1x); }`);
                    }
                    if (path === 'index.json') {
                        const json = JSON.parse(text) as { looks: Record<string, unknown>[] };
                        index(json.looks[0]!);
                        return `${JSON.stringify(json, null, 4)}\n`;
                    }
                    return text;
                },
                { 'fixture/art/heavy.svg': digitsSvg(BETWEEN_DIGITS) },
            );
        const bare = await readPlanted(viaImageSet());
        expect(bare.look.css).toContain('image-set("./art/heavy.svg" 1x)');
        const source = privateLookArtBudget(bare.look).total;
        expect(source, 'the source reading missed the image-set target').toBeGreaterThanOrEqual(LOOK_ART_TARGET_GZIP);
        expect(source).toBeLessThan(LOOK_ART_CAP_GZIP);
        const refused = viaImageSet();
        await expect(deployParts({ ...refused.selection, [SELECTION_ENV.commit]: refused.head() })).rejects.toThrow(
            /its art budget — t-planted-look: [\d,]+ gzip -9 bytes, .* not in OVER_TARGET_LOOK_IDS, and no budgetReason stated/,
        );

        const repo = viaImageSet((entry) => {
            entry['budgetReason'] = REASON;
        });
        const parts = await deployParts({ ...repo.selection, [SELECTION_ENV.commit]: repo.head() }, await listedFacts());
        const buckets = weightBuckets(parts, { worn: [...WORN, { lookClass: PLANTED_CLASS, source: 'fixture/sheet.css' }] });
        expect(buckets.problems).toEqual([]);
        const bucket = buckets.worn[PLANTED_CLASS]!;
        const byName = new Map(parts.map((part) => [part.fileName, part]));
        const built = lookArtBudget({
            sheet: String(byName.get(bucket.sheet)?.source ?? ''),
            sheetFile: bucket.sheet,
            files: new Map(bucket.art.map((name) => [name, byName.get(name)?.source ?? ''])),
            rows: [],
        }).total;
        expect(built, 'the built reading lost the image-set target').toBeGreaterThanOrEqual(LOOK_ART_TARGET_GZIP);
        expect(lookBudgetVerdict({ look: PLANTED_CLASS, total: built, reason: REASON, listed: true }).state).toBe('admitted-over-target');
        // From its source, never under what the build serves.
        expect(source).toBeGreaterThanOrEqual(built);
    }, 120_000);

    it('refuses a private look over the cap whatever the list and its index say, and an index whose reason is blank', async () => {
        const heavy = await readPlanted(
            plantedLook(OVER_CAP_DIGITS, (entry) => {
                entry['budgetReason'] = REASON;
            }),
            await listedFacts(),
        );
        expect(heavy.look.entry.budgetReason).toBe(REASON);
        const reading = privateLookArtBudget(heavy.look);
        expect(lookBudgetVerdict({ look: PLANTED_CLASS, total: reading.total, reason: heavy.look.entry.budgetReason, listed: true })).toMatchObject({
            admitted: false,
            state: 'over-cap',
        });
        // A blank reason refuses the index itself (`budgetReasonProblem`), so the look is never read, let alone admitted.
        for (const blank of ['', '   ']) {
            await expect(
                readPlanted(
                    plantedLook(BETWEEN_DIGITS, (entry) => {
                        entry['budgetReason'] = blank;
                    }),
                ),
            ).rejects.toThrow(/budgetReason is empty/);
        }
    }, 60_000);
    afterAll(removePlants);

    /*
     * And on a deploy build's own worn bucket (8e2): every private look a run
     * reads — the tracked fixture always, the selection when the environment
     * names one — is weighed on a deploy build of its selection
     * (`deployParts`, the fixture at the commit the guards read it), one
     * build per selection, from the bytes the build emits: each carried
     * look's own sheet as built and every file that sheet's `url()`s name,
     * through `weightBuckets` with **every** look that build carries filed
     * worn-only (`carriedLooks`; the critic's item 5), its rows from its
     * `look.json` and its reason from its index entry. Each bucket is its
     * look's alone (no file of it in the every-visitor bucket, no problem
     * over the build), and the build's every-visitor and on-demand buckets
     * stay under the public ceilings — **printed beside the public build's**
     * (the critic's item 2): a deploy build carrying a look is what visitors
     * get the day a look ships, and it costs every visitor more than the
     * public build (the merged rows and the loader ride the entry). Red: a
     * look over the cap with a reason in its index, refused at the build
     * itself (`readSelectedLooks`, the critic's item 9) — and the build
     * proves it read an index carrying a reason to say so.
     */
    it(`weighs every private look a run reads on a deploy build's own worn bucket, and holds that build's other buckets`, async () => {
        const rows = privateRows(await guardSheets());
        expect(rows.some((row) => row.look.source === 'fixture'), 'the fixture is read').toBe(true);
        const selected = selectionFromEnv(process.env);
        const selections = new Map<string, Record<string, string>>();
        for (const row of rows) {
            const selection =
                row.look.source === 'fixture' || selected === undefined
                    ? { [SELECTION_ENV.target]: 'preview', [SELECTION_ENV.dir]: FIXTURE_LOOKS_DIR, [SELECTION_ENV.commit]: row.look.commit }
                    : {
                          [SELECTION_ENV.target]: selected.target,
                          [SELECTION_ENV.dir]: selected.dir,
                          [SELECTION_ENV.commit]: row.look.commit,
                      };
            selections.set(JSON.stringify(selection), selection);
        }
        const weighed = new Set<string>();
        for (const selection of selections.values()) {
            const parts = await deployParts(selection);
            const carried = await carriedLooks(selection);
            expect(carried.length, `${JSON.stringify(selection)} carries no look`).toBeGreaterThan(0);
            const buckets = weightBuckets(parts, { worn: [...WORN, ...wornOf(carried)] });
            expect(buckets.problems, JSON.stringify(selection)).toEqual([]);
            const names = carried.map((look) => look.entry.cls).join(', ');
            console.log(
                `weight · deploy build carrying ${names}: every visitor ${figure(buckets.everyVisitor.bytes)} bytes against ${figure(EVERY_VISITOR_CEILING_BYTES)}` +
                    ` (${figure(EVERY_VISITOR_CEILING_BYTES - buckets.everyVisitor.bytes)} left) · on demand ${figure(buckets.onDemand.bytes)} against ${figure(ON_DEMAND_CEILING_BYTES)}`,
            );
            const byName = new Map(parts.map((part) => [part.fileName, part]));
            const bytes = (name: string): string | Uint8Array => byName.get(name)?.source ?? '';
            for (const look of carried) {
                const bucket = buckets.worn[look.entry.cls];
                expect(bucket, `${look.sheetPath}: the deploy build emitted no sheet of the look's own`).toBeDefined();
                expect(buckets.everyVisitor.files.some((name) => name === bucket!.sheet || bucket!.art.includes(name))).toBe(false);
                const reading = lookArtBudget({
                    sheet: String(bytes(bucket!.sheet)),
                    sheetFile: bucket!.sheet,
                    files: new Map(bucket!.art.map((name) => [name, bytes(name)])),
                    rows: privateLookRows(look),
                });
                expect(reading.total, `${look.sheetPath}: the built look was not read`).toBeGreaterThan(100);
                const verdict = weigh(`${look.entry.cls} (deploy build)`, reading.total, look.entry.budgetReason, OVER_TARGET_LOOK_IDS.includes(look.entry.id));
                expect(verdict.admitted, `${look.sheetPath}: ${verdict.line} ${JSON.stringify(reading)}`).toBe(true);
                weighed.add(look.entry.cls);
            }
            expect(
                buckets.everyVisitor.bytes,
                `a deploy build carrying ${names} costs every visitor ${buckets.everyVisitor.bytes} bytes against ${EVERY_VISITOR_CEILING_BYTES}`,
            ).toBeLessThan(EVERY_VISITOR_CEILING_BYTES);
            expect(onDemandFaults(buckets), `a deploy build carrying ${names}`).toEqual([]);
        }
        expect([...weighed].sort(), 'a look this run read was weighed on no deploy build').toEqual(
            expect.arrayContaining([...new Set(rows.map((row) => row.lookClass))]),
        );
        // Red: the fixture planted with art over the cap, listed, and a reason stated in its index — refused by the build itself.
        const repo = plantedLook(OVER_CAP_DIGITS, (entry) => {
            entry['budgetReason'] = REASON;
        });
        await expect(deployParts({ ...repo.selection, [SELECTION_ENV.commit]: repo.head() }, await listedFacts())).rejects.toThrow(
            /fixture: its art budget — t-planted-look: [\d,]+ gzip -9 bytes, at or over the 512,000 cap/,
        );
    }, 180_000);

    /*
     * Two looks on one deploy build (the critic's item 5): a preview build
     * carries every look its index names, so the worn list is every carried
     * look's, and none of their files lands on demand. One id is reserved
     * today, so the public lists are planted with a second
     * (`deployParts(…, facts)`); the second look is the fixture copied under
     * its own class, rows and token ids. Red: the worn list of the look a
     * test is about alone — what this file passed until the critic — files
     * the other look's sheet and art on demand.
     */
    it('files every look a deploy build carries under its own bucket, two at once, and none on demand', async () => {
        const facts = await publicLookFacts();
        const twoIds: PublicLookFacts = { ...facts, reserved: [...facts.reserved, 5], paid: [...facts.paid, 5] };
        const head = gitCommitOf({ dir: ROOT });
        const fixture = gitFilesAt({ dir: ROOT, commit: head, prefix: FIXTURE_LOOKS_DIR }).filter((file) => file.path.startsWith('fixture/'));
        const other: Record<string, string> = {};
        for (const { path } of fixture) {
            // The other look holds no og.png (8j): it emits no card.
            if (path.endsWith('.png')) continue;
            const text = gitTextAt({ dir: ROOT, commit: head, prefix: FIXTURE_LOOKS_DIR, path })
                .replaceAll('t-fixture-private', 't-other-look')
                .replaceAll('att-fixture-', 'att-other-')
                .replaceAll('f1f1', 'e1e1')
                .replaceAll('f2f2', 'e2e2');
            // Art of its own: byte-identical art is one emitted file two
            // sheets name, which the bucket rule refuses as shared.
            other[path.replace(/^fixture\//, 'other/')] = path.endsWith('.svg') ? text.replace('</svg>', '<path d="M0 0"/></svg>') : text;
        }
        const repo = plantLooks((path, text) => {
            if (path !== 'index.json') return text;
            const json = JSON.parse(text) as { looks: Record<string, unknown>[] };
            json.looks.push({ id: 5, slug: 'other', cls: 't-other-look', stage: 'preview', paid: true });
            return `${JSON.stringify(json, null, 4)}\n`;
        }, other);
        const selection = { ...repo.selection, [SELECTION_ENV.commit]: repo.head() } as Record<string, string>;
        const parts = await deployParts(selection, twoIds);
        const carried = await carriedLooks(selection, { facts: twoIds, gitEnv: repo.env });
        expect(carried.map((look) => look.entry.cls).sort()).toEqual([PLANTED_CLASS, 't-other-look'].sort());
        const publicOnDemand = weightBuckets(await appParts(), { worn: WORN }).onDemand;

        const buckets = weightBuckets(parts, { worn: [...WORN, ...wornOf(carried)] });
        expect(buckets.problems).toEqual([]);
        for (const look of carried) {
            expect(buckets.worn[look.entry.cls], `${look.entry.cls} has no worn bucket`).toBeDefined();
        }
        expect(buckets.onDemand).toEqual(publicOnDemand);
        expect(buckets.cards.files, 'one look holds a card and one does not: one card is emitted').toEqual(['og/look-fc.png']);

        const one = weightBuckets(parts, { worn: [...WORN, ...wornOf(carried.filter((look) => look.entry.cls === PLANTED_CLASS))] });
        expect(one.onDemand.files, 'the other look was not on demand under the old worn list').toContain(buckets.worn['t-other-look']!.sheet);
        expect(one.onDemand.bytes).toBeGreaterThan(publicOnDemand.bytes);
    }, 180_000);

    it('counts the bare look and the largest row of each slot, and refuses 600 KB of art', () => {
        // Bytes gzip cannot shrink: a fixed-seed generator, so the reading is the same every run.
        let seed = 0x2545f491;
        const noise = (n: number): Uint8Array =>
            Uint8Array.from({ length: n }, () => {
                seed ^= seed << 13;
                seed ^= seed >>> 17;
                seed ^= seed << 5;
                return (seed >>> 0) & 0xff;
            });
        const sheet =
            '.t-x{--look-sheet:t-x;background:url(/assets/paper.svg)}' +
            '.t-x.att-a .b{background:url(/assets/a.svg)}' +
            '.t-x.att-b .b{background:url(/assets/b.svg)}' +
            '.t-x.att-c .c{background:url(/assets/c.svg)}';
        const rows = [
            { cls: 'att-a', slot: 'yard' },
            { cls: 'att-b', slot: 'yard' },
            { cls: 'att-c', slot: 'trim' },
        ];
        const files = new Map<string, Uint8Array>([
            ['assets/paper.svg', noise(10_000)],
            ['assets/a.svg', noise(40_000)],
            ['assets/b.svg', noise(20_000)],
            ['assets/c.svg', noise(5_000)],
        ]);
        const reading = lookArtBudget({ sheet, sheetFile: 'assets/look.css', files, rows });
        expect(reading.slots.yard!.cls).toBe('att-a');
        expect(reading.slots.trim!.cls).toBe('att-c');
        expect(reading.total).toBe(reading.bare + reading.slots.yard!.gzip + reading.slots.trim!.gzip);
        // Incompressible, so gzip adds a little and removes nothing.
        expect(reading.bare).toBeGreaterThan(10_000);
        expect(reading.slots.yard!.gzip).toBeGreaterThan(40_000);
        expect(reading.slots.yard!.gzip).toBeLessThan(40_000 + 200);
        expect(reading.total).toBeLessThan(LOOK_ART_TARGET_GZIP);

        // A row's class only inside `:not()`, `:is()` or `:where()` does not
        // scope a rule to that row: its art counts as bare.
        for (const wrapped of [':not(.att-c)', ':is(.att-c)', ':where(.att-c)']) {
            const hidden = lookArtBudget({
                sheet: sheet.replace('.t-x.att-c .c', `.t-x${wrapped} .c`),
                sheetFile: 'assets/look.css',
                files,
                rows,
            });
            expect(hidden.slots.trim, `${wrapped} scoped a rule to its row`).toBeUndefined();
            expect(hidden.bare, `${wrapped}: the art left the bare count`).toBeGreaterThan(reading.bare + 5_000);
        }

        files.set('assets/paper.svg', noise(600_000));
        const heavy = lookArtBudget({ sheet, sheetFile: 'assets/look.css', files, rows });
        expect(heavy.total, 'a 600 KB look is under the cap').toBeGreaterThan(LOOK_ART_CAP_GZIP);
        expect(lookBudgetVerdict({ look: 't-x', total: heavy.total, reason: REASON }).state).toBe('over-cap');
    });
});

/** Every file under `dir`. */
function walk(dir: string): string[] {
    return readdirSync(dir).flatMap((name) => {
        const path = join(dir, name);
        return statSync(path).isDirectory() ? walk(path) : [path];
    });
}

describe('each-private-look-card-has-a-ceiling', () => {
    /*
     * A private look's og card (step 8j; STEP-8-PLAN §4.9): `<slug>/og.png`,
     * emitted by a build that carries the look at `og/look-<id>.png`, byte for
     * byte. The ceiling is `OG_CARD_MAX_BYTES`, 250,000: the owner's approval
     * of about 250 KB for a card on 2026-09-26, re-homed to that constant by
     * §4.9. No visitor's page loads a card (only an unfurler fetches it), so
     * it is filed in neither the every-visitor nor the on-demand bucket
     * (`buckets.cards`) and spends neither ceiling. Every private look a run
     * reads that holds an `og.png` is held to the ceiling, to a 1200x630 PNG,
     * and — on a deploy build of its selection — the emitted card is those
     * same bytes. The tracked fixture holds a flat card (1,606 bytes,
     * `scripts/fixture-og-card.mjs`) so the test has a public subject; a
     * selected look with no card is said, not skipped in silence.
     */
    it('holds every card a run reads to the ceiling, and the emitted card to the same bytes', async () => {
        const rows = privateRows(await guardSheets());
        const reads = [...new Map(rows.map((row) => [row.look.entry.cls, row.look])).values()];
        expect(reads.some((look) => look.source === 'fixture' && look.og !== undefined), 'the fixture holds a card').toBe(true);
        const selected = selectionFromEnv(process.env);
        const built = new Set<string>();
        for (const look of reads) {
            if (look.og === undefined) {
                console.log(`og card · ${look.entry.cls}: no og.png read for it`);
                continue;
            }
            expect(ogCardProblems(look.og), `${look.entry.cls}: its og.png`).toEqual([]);
            expect(look.og.length, `${look.entry.cls}: its og.png is ${look.og.length} bytes`).toBeLessThanOrEqual(OG_CARD_MAX_BYTES);
            const selection =
                look.source === 'fixture' || selected === undefined
                    ? { [SELECTION_ENV.target]: 'preview', [SELECTION_ENV.dir]: FIXTURE_LOOKS_DIR, [SELECTION_ENV.commit]: look.commit }
                    : { [SELECTION_ENV.target]: selected.target, [SELECTION_ENV.dir]: selected.dir, [SELECTION_ENV.commit]: look.commit };
            const key = JSON.stringify(selection);
            const parts = await deployParts(selection);
            const card = parts.find((part) => part.fileName === ogCardPath(look.entry.id));
            expect(card, `${look.entry.cls}: the deploy build emitted no ${ogCardPath(look.entry.id)}`).toBeDefined();
            expect(Buffer.from(card!.source as Uint8Array).equals(look.og), `${look.entry.cls}: the emitted card is not the og.png git holds`).toBe(true);
            expect(card!.source!.length).toBeLessThanOrEqual(OG_CARD_MAX_BYTES);
            // Its bucket: the cards', and no other; the two public ceilings stay true.
            const buckets = weightBuckets(parts, { worn: [...WORN, ...wornOf(await carriedLooks(selection))] });
            expect(buckets.problems, key).toEqual([]);
            expect(buckets.cards.files, key).toContain(card!.fileName);
            expect(buckets.onDemand.files, key).not.toContain(card!.fileName);
            expect(buckets.everyVisitor.files, key).not.toContain(card!.fileName);
            expect(buckets.everyVisitor.bytes).toBeLessThan(EVERY_VISITOR_CEILING_BYTES);
            expect(onDemandFaults(buckets)).toEqual([]);
            console.log(`og card · ${look.entry.cls}: ${figure(look.og.length)} bytes against ${figure(OG_CARD_MAX_BYTES)}, emitted at ${card!.fileName}`);
            built.add(key);
        }
        expect(built.size, 'no deploy build was made').toBeGreaterThan(0);
    }, 180_000);

    it('refuses a card over the ceiling, a card of the wrong size and a file that is no PNG', () => {
        const flat = readFileSync(join(FIXTURE_LOOKS_DIR, 'fixture/og.png'));
        expect(ogCardProblems(flat)).toEqual([]);
        expect(ogCardProblems(Buffer.concat([flat, Buffer.alloc(OG_CARD_MAX_BYTES)]))).toEqual(expect.arrayContaining([expect.stringMatching(/over the 250000-byte ceiling/)]));
        const wrong = Buffer.from(flat);
        wrong.writeUInt32BE(1199, 16);
        expect(ogCardProblems(wrong)).toEqual(expect.arrayContaining([expect.stringMatching(/1199x630/)]));
        expect(ogCardProblems(Buffer.from('<svg/>'.repeat(10)))).toEqual([expect.stringMatching(/not a PNG/)]);
        expect(OG_CARD_MAX_BYTES, 'the owner\'s ~250 KB').toBe(250_000);
    });

    it('the-edge-names-a-look-card-only-for-a-free-released-id: the live lists map nothing, planted lists map exactly free and released, and the edge and the embed read one table', () => {
        // Today both lists are as shipped: no id maps to its own card.
        for (const id of PRIVATE_LOOK_IDS) {
            expect(ogImageFor(id), `ogImageFor(${id})`).toBe('/og/stall-modern.png');
            expect(embedImagePath(id), `embedImagePath(${id})`).toBe('/og/stall-modern.png');
        }
        expect(RELEASED_LOOK_IDS, 'nothing is released in 9a-2').toEqual([]);
        // Planted lists: only free AND released maps; each half alone fails closed.
        const planted = { free: [0x04, 0x05], released: [0x04, 0xfc] };
        expect(cardPathFor(0x04, planted), 'free and released').toBe('/og/look-04.png');
        expect(cardPathFor(0x05, planted), 'free, not released').toBe('/og/stall-modern.png');
        expect(cardPathFor(0xfc, planted), 'released, not free (paid)').toBe('/og/stall-modern.png');
        expect(cardPathFor(0x7f, planted), 'neither').toBe('/og/stall-modern.png');
        expect(cardPathFor(0x02, { free: [0x02], released: [0x02] }), 'a shipped id keeps its still').toBe('/og/stall-neo.png');
        expect(cardPathFor(0x03, planted)).toBe('/og/stall-rural.png');
        expect(cardPathFor(0x01, { free: [0x01], released: [0x01] }), 'a shipped id is never a look card').toBe('/og/stall-modern.png');
        // The path is the one the build emits the card at.
        expect(cardPathFor(0x04, planted).slice(1), 'the table and the build agree on the path').toBe(ogCardPath(0x04));
        expect(cardPathFor(0xab, { free: [0xab], released: [0xab] }).slice(1)).toBe(ogCardPath(0xab));
        // Nothing hand-writes a look card path outside the table, and the edge reads the table.
        const sources = [...walk(join(__dirname, '..', 'functions')), join(__dirname, 'ui', 'render.ts'), join(__dirname, 'domain', 'theme.ts'), join(__dirname, 'domain', 'embed.ts')];
        for (const file of sources.filter((path) => /\.(ts|mjs|js)$/.test(path) && !/\.test\./.test(path))) {
            const text = readFileSync(file, 'utf8');
            expect(text, `${file} names og/look-: only src/domain/ogCard.ts does`).not.toMatch(/og\/look-/);
            expect(text, `${file} imports the build's card path helper`).not.toMatch(/og-card/);
        }
        expect(readFileSync(join(__dirname, '..', 'functions', 'lib', 'unfurl.ts'), 'utf8'), 'the edge reads the one table').toMatch(/cardPathFor\(/);
        expect(readFileSync(join(__dirname, 'domain', 'embed.ts'), 'utf8'), 'the embed reads the one table').toMatch(/cardPathFor\(/);
    });

    it('an-og-card-carries-pixels-and-nothing-else', async () => {
        const flat = readFileSync(join(FIXTURE_LOOKS_DIR, 'fixture/og.png'));
        expect(ogCardProblems(flat), 'the fixture card').toEqual([]);
        // Every private look a run reads that holds a card: green, and said.
        for (const look of new Map(privateRows(await guardSheets()).map((row) => [row.look.entry.cls, row.look])).values()) {
            if (look.og === undefined) continue;
            expect(ogCardProblems(look.og), `${look.entry.cls}: its og.png`).toEqual([]);
            console.log(`og card pixels · ${look.entry.cls} (${look.source}): chunks walked, CRCs and ${1200 * 630} pixels' worth of inflated rows checked`);
        }
        // Crafted files, each red.
        const crc = (buf: Buffer) => {
            let c = 0xffffffff;
            for (const b of buf) {
                c ^= b;
                for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
            }
            return (c ^ 0xffffffff) >>> 0;
        };
        const chunk = (type: string, data: Buffer, badCrc = false) => {
            const body = Buffer.concat([Buffer.from(type, 'latin1'), data]);
            const out = Buffer.alloc(12 + data.length);
            out.writeUInt32BE(data.length, 0);
            body.copy(out, 4);
            out.writeUInt32BE(badCrc ? 0 : crc(body), 8 + data.length);
            return out;
        };
        const sig = flat.subarray(0, 8);
        const ihdr = (depth = 8, colour = 0, w = 1200, h = 630) => {
            const d = Buffer.alloc(13);
            d.writeUInt32BE(w, 0);
            d.writeUInt32BE(h, 4);
            d[8] = depth;
            d[9] = colour;
            return chunk('IHDR', d);
        };
        const rows = () => {
            const r = Buffer.alloc(630 * 1201, 0x80);
            for (let y = 0; y < 630; y++) r[y * 1201] = 0;
            return r;
        };
        const idat = chunk('IDAT', deflateSync(rows()));
        const iend = chunk('IEND', Buffer.alloc(0));
        const good = Buffer.concat([sig, ihdr(), idat, iend]);
        expect(ogCardProblems(good), 'the crafted base is a card').toEqual([]);
        const red = (name: string, bytes: Buffer, pattern: RegExp) => expect(ogCardProblems(bytes), name).toEqual(expect.arrayContaining([expect.stringMatching(pattern)]));
        red('header only', flat.subarray(0, 33), /no IDAT|cut short|no IEND/);
        red('junk with no IDAT or IEND', Buffer.concat([flat.subarray(0, 33), Buffer.alloc(200_000, 0x41)]).subarray(0, 240_000), /cut short|running past|CRC|IDAT|IEND/);
        red('data after IEND', Buffer.concat([good, Buffer.from('<html>x</html>')]), /bytes after its IEND/);
        red('a tEXt chunk with a bad CRC', Buffer.concat([sig, ihdr(), chunk('tEXt', Buffer.from('Author\0someone /Users/x'), true), idat, iend]), /bad CRC/);
        red('a tEXt chunk', Buffer.concat([sig, ihdr(), chunk('tEXt', Buffer.from('Author\0someone')), idat, iend]), /"tEXt" chunk/);
        red('an APNG acTL chunk', Buffer.concat([sig, ihdr(), chunk('acTL', Buffer.alloc(8)), idat, iend]), /"acTL" chunk/);
        red('depth 7 with colour type 9', Buffer.concat([sig, ihdr(7, 9), idat, iend]), /bit depth 7 with colour type 9/);
        red('pixels missing', Buffer.concat([sig, ihdr(), chunk('IDAT', deflateSync(Buffer.alloc(100))), iend]), /inflates to 100 bytes/);
        red('IDAT that is no zlib', Buffer.concat([sig, ihdr(), chunk('IDAT', Buffer.from('not zlib')), iend]), /does not inflate/);
        const raw = rows();
        red('5,000 bytes after the zlib stream', Buffer.concat([sig, ihdr(), chunk('IDAT', Buffer.concat([deflateSync(raw), Buffer.alloc(5000, 0x41)])), iend]), /5000 bytes after its zlib stream/);
        const badFilter = Buffer.from(raw);
        for (let y = 0; y < 630; y++) badFilter[y * 1201] = 9;
        red('filter byte 9 on every row', Buffer.concat([sig, ihdr(), chunk('IDAT', deflateSync(badFilter)), iend]), /filter byte 9 on row 0/);
        red('pHYs after the IDAT', Buffer.concat([sig, ihdr(), idat, chunk('pHYs', Buffer.alloc(9)), iend]), /pHYs chunk after its IDAT/);
        red('sRGB twice', Buffer.concat([sig, ihdr(), chunk('sRGB', Buffer.alloc(1)), chunk('sRGB', Buffer.alloc(1)), idat, iend]), /more than one sRGB chunk/);
        expect(ogCardProblems(Buffer.concat([sig, ihdr(), chunk('pHYs', Buffer.alloc(9)), chunk('sRGB', Buffer.alloc(1)), idat, iend])), 'ancillary chunks in place are fine').toEqual([]);
        red('no IEND', Buffer.concat([sig, ihdr(), idat]), /no IEND/);
        red('a second IHDR', Buffer.concat([sig, ihdr(), ihdr(), idat, iend]), /more than one IHDR/);
        red('interlaced', Buffer.concat([sig, (() => { const c = Buffer.from(ihdr()); c[8 + 12] = 1; c.writeUInt32BE(crc(c.subarray(4, 21)), 21); return c; })(), idat, iend]), /interlaced/);
    });
});

/**
 * The showroom is a workshop tool, not a page this origin serves.
 *
 * `layout/gallery.html` paints the fixture stall with seekable animations and
 * a control strip — exactly the kind of page that must never ride along into
 * production, where its fixture shop would be one route-typo away from looking
 * like a real seller. The build has a single entry (`index.html`), so the
 * gallery is excluded by construction; this reads the emitted output so that a
 * future second entry cannot bring it in silently.
 */
describe('gallery-is-not-served', () => {
    /**
     * The showroom and the workshop kit are dev-only: `vite.workshop.config.ts`
     * builds them for `pnpm workshop`, and the production build must carry
     * nothing of either — no gallery or kit file, no module under `layout/` or
     * `workshop/`, no showroom hook, no kit class, and not the kit's skeleton
     * label, which is the string a look.json leaking in would bring with it.
     */
    it('emits no gallery or workshop file and no showroom or kit code', async () => {
        const result = (await build({
            logLevel: 'silent',
            build: { write: false },
        })) as unknown as BuiltOutput | readonly BuiltOutput[];
        const outputs = Array.isArray(result) ? result : [result as BuiltOutput];
        const parts = outputs.flatMap((o) => o.output) as readonly (BuiltPart & {
            moduleIds?: readonly string[];
            originalFileNames?: readonly string[];
        })[];
        expect(parts.length, 'nothing was built').toBeGreaterThan(0);

        for (const part of parts) {
            expect(part.fileName ?? '', 'a gallery file is in the build').not.toContain(
                'gallery',
            );
            expect(part.fileName ?? '', 'a workshop file is in the build').not.toContain(
                'workshop',
            );
            for (const source of [...(part.moduleIds ?? []), ...(part.originalFileNames ?? [])]) {
                expect(source, 'a layout/ or workshop/ source is in the build').not.toMatch(
                    /(^|[/\\])(layout|workshop)[/\\]/,
                );
            }
        }
        const code = parts
            .filter((part) => part.type === 'chunk')
            .map((part) => part.code ?? '')
            .join('\n');
        expect(code, 'showroom code is in the served script').not.toContain(
            '__galleryReady',
        );
        expect(code, 'the shot plan is in the served script').not.toContain('__shotPlan');
        expect(code, 'the kit look is in the served script').not.toContain(KIT_SKELETON.label);
        const text = parts
            .map((part) =>
                part.type === 'chunk'
                    ? (part.code ?? '')
                    : typeof part.source === 'string'
                      ? part.source
                      : new TextDecoder().decode(part.source ?? new Uint8Array()),
            )
            .join('\n');
        expect(text, 'the kit class is in the served files').not.toContain('t-workshop');
        // The harness's worn-only look (`layout/fixture-look.css`): never served.
        expect(text, 'the fixture look is in the served files').not.toContain('t-fixture-worn');
        // The tracked private-look fixture (`layout/fixture-private-looks/`,
        // step 8): joined only when a run selects it, never by this build.
        expect(text, 'the private fixture look is in the served files').not.toContain('t-fixture-private');
    }, 120_000);
});

/**
 * A chronik request that never returns is how a stall hangs forever.
 *
 * `chronik-client` calls axios with no `timeout`, and axios defaults to `0` —
 * wait indefinitely. Its own `_request` loop is written to fail over to the
 * next host on an error carrying a `code`, but a half-open socket, which is
 * what sleeping a laptop leaves behind, never returns *and never throws*: the
 * loop never advances, the load never settles, and the page sits on `opening`
 * with the browser's spinner running. `src/net/errors.ts` already sorts
 * `ETIMEDOUT` and `ECONNABORTED` onto the unreachable screen — the machinery
 * to report this existed and nothing ever started a clock.
 *
 * `chronikRequestTimeout` in `vite.config.ts` injects one at build time, the
 * same way key derivation is stubbed out. A grep of `src/` cannot see that
 * either, so this reads the bytes the origin actually serves.
 */
describe('built-bundle-times-out-a-chronik-request', () => {
    it('gives both axios calls a timeout, beside the request they belong to', async () => {
        const result = (await build({
            logLevel: 'silent',
            build: { write: false },
        })) as unknown as BuiltOutput | readonly BuiltOutput[];
        const outputs = Array.isArray(result) ? result : [result as BuiltOutput];
        const code = outputs
            .flatMap((o) => o.output)
            .filter((part) => part.type === 'chunk')
            .map((part) => part.code ?? '')
            .join('\n');

        expect(code.length, 'nothing was built').toBeGreaterThan(0);
        // The proxy is in the bundle at all, so an absent match cannot read as
        // a pass because chronik was tree-shaken away.
        expect(code, 'the chronik request path is not in the bundle').toContain(
            'arraybuffer',
        );

        // Minified: 5000 becomes 5e3. Both call sites — the GET the app uses
        // and the POST beside it — must carry it, and it must sit in the same
        // options object as the request, not merely somewhere in the bundle.
        const paired = code.match(/timeout:\s*5e3\s*,\s*responseType:\s*["']arraybuffer["']/g);
        expect(paired?.length, 'both chronik axios calls need the clock').toBe(2);

        // And nothing in the chronik path is left waiting forever.
        expect(code).not.toMatch(/timeout:\s*0\s*,\s*responseType:\s*["']arraybuffer["']/);
    }, 120_000);
});

describe('public-weight-has-a-ceiling', () => {
    /**
     * The build's ceilings (`every-visitor-weight-has-a-ceiling`,
     * `on-demand-weight-has-a-ceiling`) build with `write: false`, so nothing in
     * `public/` is counted — Pages serves every file there whether or not
     * anything links it (`_redirects` names no assets). Measured 947,955
     * bytes on 2026-09-05 and 962,399 on 2026-09-20 against 1,000,000.
     * Raised to 1,120,000 the same evening for round 16's two guide figures
     * (`public/guide/*.jpg`, ~102 KB together) — a deliberate diff, and a
     * trade the owner made knowingly: the headroom this eats is the room a
     * fourth look's og card (~200 KB) would have needed, so that card now
     * needs its own raise. Measured 1,108,312 after the round (the hero is
     * 146 KB now, composed from `broadcast-hero`): about 12 KB of headroom,
     * deliberately tight, so the next image is noticed the day it lands.
     *
     * **Raised to 1,340,000 on 2026-09-22 — the raise that paragraph asked
     * for, taken by the owner** for the fourth look (round 17, `Ink wash`).
     * The three shipped og cards are 195 / 222 / 245 KB, so the reserve is
     * one card of the same order plus the jitter a re-shoot brings. It is
     * still enforcement and still tight on purpose: a FIFTH look needs the
     * next raise, and the question that raise asks is whether four cards of
     * a quarter of a megabyte each are what `public/` should be for, or
     * whether the cards should be generated smaller.
     *
     * **Raised by 20,000 to 1,360,000 on 2026-09-23 for `licenses.txt`**
     * (20,274 bytes: the third-party notices, `scripts/notices.mjs`) — the
     * deliberate diff, so the file does not eat the room the fourth look's
     * card was given. Measured 1,128,248 with it in (and the `_headers` and
     * `/guide` lines beside it), against 1,107,823 before. Emitting the file from the build instead was weighed and
     * refused: it would move the weight onto the build's ceilings
     * and take every licence change out of the diffs a reviewer reads.
     *
     * **Lowered to 1,150,000 with the og card's step (8j, 2026-11-21).** The
     * 20,000 raised for `licenses.txt` stays: `public/` still holds the file.
     * What left is 210,000 of the 220,000 raised on 2026-09-22 for the fourth
     * look's card, which the card never uses: a private look's card lives in
     * its own repository, is emitted by the build at `og/look-<id>.png` and has
     * its own ceiling, `OG_CARD_MAX_BYTES` (250,000; STEP-8-PLAN §4.9 re-homed
     * the approval). `public/` measures 1,137,771 bytes, so 12,229 bytes of
     * margin stay: deliberately tight again, so the next image is noticed the
     * day it lands. The paragraphs above are the history of the numbers they
     * name.
     */
    const PUBLIC_CEILING_BYTES = 1_150_000;

    function sizeOf(dir: string): number {
        let total = 0;
        for (const name of readdirSync(dir)) {
            const p = join(dir, name);
            total += statSync(p).isDirectory() ? sizeOf(p) : statSync(p).size;
        }
        return total;
    }

    it(`keeps public/ under ${PUBLIC_CEILING_BYTES} bytes`, () => {
        const total = sizeOf(join(import.meta.dirname, '..', 'public'));
        expect(total, 'nothing was measured').toBeGreaterThan(100_000);
        expect(
            total,
            `public/ weighs ${total} bytes against a ceiling of ${PUBLIC_CEILING_BYTES}`,
        ).toBeLessThan(PUBLIC_CEILING_BYTES);
    });
});
