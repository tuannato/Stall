import { strict as assert } from 'node:assert';
import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, before, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { artNamedBy, checkDist, copyrightLines, distFiles, distLooksProblems, entryCss, lookSheetNames } from './check-dist-looks.mjs';
import { OG_CARD_MAX_BYTES, ogCardPath } from './og-card.mjs';
import { HARNESS_LOOK_CLASSES, LOOK_COPYRIGHT_LINE, publicLookFacts } from './private-looks.mjs';
import {
    FIXTURE_LOOKS_DIR,
    LOOKS_TARGETS,
    MATERIALISED_PREFIX,
    PRIVATE_LOOKS_MODULE,
    RESOLVED_MODULE,
    SELECTION_ENV,
    cardIdsOf,
    crossSheetProblems,
    includedEntries,
    jsString,
    privateLooksModuleCode,
    privateLooksPlugin,
    readSelectedLooks,
    selectedIndex,
    selectedTree,
    selectionFromEnv,
    stampCarriedSheets,
    withCopyrightLine,
} from './private-looks-build.mjs';
import { MAX_SVG_ELEMENTS, SVG_ELEMENTS, sanitizeSvg } from './svg-allow.mjs';
import { LOOK_FONTS_HEADING, noticedLicence } from './notices-lib.mjs';
import { LOOKS_ENV, REQUIRED_ENV, selectionRequired } from './looks-selection.mjs';
import { PLANTED_CLASS, PLANTED_FACE, beforeReduce, oflText, plantFace, plantLooks, plantedFaceBytes, removePlants } from './private-looks-plant.mjs';

/**
 * The private-look join at build time (`scripts/private-looks-build.mjs`,
 * step 8b2): the selection, the public lists, the reads from git, the
 * checks before Vite reads a byte, the module's source, the SVG allow-list,
 * byte identity and the dist check.
 *
 * `node --test`, beside `private-looks.test.mjs`: a TypeScript test
 * importing an `.mjs` breaks `tsc` (TS7016). The subjects are the tracked
 * fixture (`layout/fixture-private-looks/`, read from this checkout's HEAD
 * through the `prefix` road, as a build reads it) and repositories planted
 * outside this checkout — never a `looks/` clone found on this disk. One
 * case alone builds the selection the run itself names, when it names one
 * (`the-served-sheet-carries-the-copyright-line`: the canary, in the owner's
 * run or a deploy job's), and says it skipped when none is named, or fails
 * under `STALL_LOOKS_REQUIRED`. The builds are real `vite build`s of this checkout, spawned with
 * the selection in their environment, as the deploy job will run them; they
 * reach no network (nothing in a build does). Git and the builds run locally
 * and only locally.
 */
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const VITE = join(ROOT, 'node_modules', 'vite', 'bin', 'vite.js');
const facts = await publicLookFacts();
const { runnerImport } = await import('vite');
const { module: lookData } = await runnerImport(join(ROOT, 'src/domain/lookData.ts'), { configFile: false, logLevel: 'silent' });
/** The theme table's values, as `vite.config.ts` hands them to the plugin for the flash rule. */
const vars = await (await import('./look-flash.mjs')).themeVarValues();
/** The app's own validator, as `vite.config.ts` hands it to the plugin. */
const validateLook = (text, place) => lookData.lookDataProblems(text, place);

const scratch = [];
after(() => {
    for (const dir of scratch) {
        rmSync(dir, { recursive: true, force: true });
    }
});
const tempDir = (name) => {
    const dir = realpathSync(mkdtempSync(join(tmpdir(), `stall-${name}-`)));
    scratch.push(dir);
    return dir;
};

/**
 * `run(dir)` with the temporary directory pointed at a folder of its own:
 * other processes on the machine build in the shared one too, and a count
 * there reads their folders as this build's (a second session's build
 * turned one red). `os.tmpdir()` reads `TMPDIR` on every call.
 */
function inOwnTmpdir(run) {
    const own = tempDir('tmpdir');
    const saved = process.env.TMPDIR;
    process.env.TMPDIR = own;
    try {
        return run(own);
    } finally {
        if (saved === undefined) {
            delete process.env.TMPDIR;
        } else {
            process.env.TMPDIR = saved;
        }
    }
}

/** The materialised folders standing in `dir`. */
const materialisedIn = (dir) => readdirSync(dir).filter((name) => name.startsWith(MATERIALISED_PREFIX));

/** The tracked fixture's files as HEAD holds them, from the fixture's root. */
function trackedFixturePaths() {
    return execFileSync('git', ['ls-tree', '-r', '-z', '--name-only', 'HEAD', '--', FIXTURE_LOOKS_DIR], { cwd: ROOT, encoding: 'utf8' })
        .split('\0')
        .filter((path) => path !== '')
        .map((path) => path.slice(FIXTURE_LOOKS_DIR.length + 1));
}

/**
 * A private repository outside this checkout: the tracked fixture's files,
 * its class renamed to `t-planted-look` so it is an ordinary private look's
 * (the fixture's class is the fixture's alone), each file passed through
 * `edit(path, text)` before the commit. No global or system config.
 */
function plantRepo(edit = (_path, text) => text) {
    const dir = tempDir('planted-looks');
    const xdg = tempDir('planted-looks-xdg');
    const env = {
        ...process.env,
        GIT_CONFIG_GLOBAL: '/dev/null',
        GIT_CONFIG_NOSYSTEM: '1',
        XDG_CONFIG_HOME: xdg,
        GIT_AUTHOR_NAME: 'plant',
        GIT_AUTHOR_EMAIL: '',
        GIT_COMMITTER_NAME: 'plant',
        GIT_COMMITTER_EMAIL: '',
    };
    const git = (...args) => execFileSync('git', args, { cwd: dir, env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
    git('init', '-q', '-b', 'main', '.');
    for (const path of trackedFixturePaths()) {
        mkdirSync(join(dir, dirname(path)), { recursive: true });
        // As HEAD holds it: the commit the build and the guards read the fixture at.
        if (path.endsWith('.png')) {
            writeFileSync(join(dir, path), execFileSync('git', ['show', `HEAD:${FIXTURE_LOOKS_DIR}/${path}`], { cwd: ROOT }));
            continue;
        }
        const text = execFileSync('git', ['show', `HEAD:${FIXTURE_LOOKS_DIR}/${path}`], { cwd: ROOT, encoding: 'utf8' }).replaceAll('t-fixture-private', 't-planted-look');
        writeFileSync(join(dir, path), edit(path, text));
    }
    git('add', '-A');
    git('commit', '-q', '-m', 'planted');
    return { dir, env, git, head: () => git('rev-parse', 'HEAD') };
}

const readPlanted = (repo, over = {}) =>
    readSelectedLooks({ root: ROOT, selection: { target: 'preview', dir: repo.dir, ...over }, facts, validateLook, vars, env: repo.env });

/** A `vite build` of this checkout into `outDir`, with `selection` (env names) and nothing else selected. */
function build(outDir, selection = {}) {
    const env = { ...process.env, ...selection };
    for (const name of ['VITEST', ...LOOKS_ENV]) {
        if (!(name in selection)) {
            delete env[name];
        }
    }
    const out = spawnSync(process.execPath, [VITE, 'build', '--outDir', outDir, '--emptyOutDir', '--logLevel', 'error'], {
        cwd: ROOT,
        env,
        encoding: 'utf8',
    });
    return { status: out.status, stderr: out.stderr };
}

const FIXTURE = { [SELECTION_ENV.dir]: FIXTURE_LOOKS_DIR };
/** The tracked fixture's og card, as git holds it. */
const FIXTURE_OG = readFileSync(join(ROOT, FIXTURE_LOOKS_DIR, 'fixture/og.png'));
/**
 * What the build's stderr line names for the fixture at HEAD: its commit and
 * its packed tree — the fixture's subtree, read here by git itself (the
 * fixture holds no root README or log to leave out).
 */
const fixtureCarriesLine = () => {
    const [commit, tree] = ['HEAD', `HEAD:${FIXTURE_LOOKS_DIR}`].map((rev) => execFileSync('git', ['rev-parse', rev], { cwd: ROOT, encoding: 'utf8' }).trim().slice(0, 12));
    return `private looks: this preview build carries fixture (private commit ${commit}, tree ${tree})`;
};
const PREVIEW = { ...FIXTURE, [SELECTION_ENV.target]: 'preview' };
const PRODUCTION = { ...FIXTURE, [SELECTION_ENV.target]: 'production' };
/**
 * The selection this run's own environment names, and whether the run must
 * read one. Read here, at module top, and never in a `describe` body: the
 * skip below is decided at registration, and a throw in a `describe` body is
 * counted by `node --test` as neither a failure nor a pass (the exit stays 0),
 * where a throw at module top fails the file.
 */
const runSelection = selectionFromEnv(process.env);
const mustRead = selectionRequired(process.env);
const NO_RUN_SELECTION_SKIP =
    runSelection === undefined && !mustRead
        ? 'this run names no private-look selection; the tracked fixture and a planted repository stand in above'
        : false;

describe('an-unnamed-selection-carries-no-private-look', () => {
    /**
     * The step-8 critic's items 4 and 12: a build carries a private look
     * only when the environment names one — never because a directory is on
     * the disk — and half a selection, an unknown target or a malformed
     * commit fails the build rather than guessing. A vitest run selects
     * nothing whatever the shell says.
     */
    it('reads no selection from an empty environment, and a whole one as named', () => {
        assert.equal(selectionFromEnv({}), undefined);
        assert.equal(selectionFromEnv({ [SELECTION_ENV.target]: '', [SELECTION_ENV.dir]: '' }), undefined);
        assert.deepEqual(LOOKS_TARGETS, ['preview', 'production']);
        for (const target of LOOKS_TARGETS) {
            assert.deepEqual(selectionFromEnv({ ...FIXTURE, [SELECTION_ENV.target]: target }), { target, dir: FIXTURE_LOOKS_DIR });
        }
        const commit = 'ab'.repeat(20);
        assert.deepEqual(selectionFromEnv({ ...PREVIEW, [SELECTION_ENV.commit]: commit }), { target: 'preview', dir: FIXTURE_LOOKS_DIR, commit });
    });

    it('refuses half a selection, an unknown target and a malformed commit', () => {
        for (const env of [
            { [SELECTION_ENV.target]: 'preview' },
            { ...FIXTURE },
            { [SELECTION_ENV.commit]: 'ab'.repeat(20) },
            { ...FIXTURE, [SELECTION_ENV.target]: 'release' },
            { ...FIXTURE, [SELECTION_ENV.target]: 'Production' },
            { ...PREVIEW, [SELECTION_ENV.commit]: 'HEAD' },
            { ...PREVIEW, [SELECTION_ENV.commit]: 'AB'.repeat(20) },
        ]) {
            assert.throws(() => selectionFromEnv(env), /the selection is not whole/, JSON.stringify(env));
        }
    });

    it('answers an empty module with nothing selected, and under vitest whatever is selected', () => {
        for (const env of [{}, { ...PREVIEW, VITEST: 'true' }]) {
            const plugin = privateLooksPlugin({ facts, validateLook, vars, env });
            plugin.configResolved({ root: ROOT, build: { outDir: 'dist', write: false } });
            try {
                plugin.buildStart();
                const id = plugin.resolveId(PRIVATE_LOOKS_MODULE);
                // A `\0stall:` id, which the notices' module classifier reads as Stall's own.
                assert.equal(id, RESOLVED_MODULE);
                assert.equal(id, '\0stall:private-looks');
                assert.equal(plugin.load(id), 'export const carriesPrivateLooks = false;\nexport const privateLooks = [];\n', JSON.stringify(env));
            } finally {
                // What a build's close does: a red here leaves nothing written.
                plugin.closeBundle();
            }
        }
        const half = privateLooksPlugin({ facts, validateLook, vars, env: { [SELECTION_ENV.target]: 'preview' } });
        half.configResolved({ root: ROOT, build: { outDir: 'dist', write: false } });
        assert.throws(() => half.buildStart(), /the selection is not whole/);
    });

    it('fails a build that must carry its looks and selects none, and only that one', () => {
        // `STALL_LOOKS_REQUIRED` (the deploy job's, 8c): a build with no
        // selection under it fails; one with a selection, or under vitest,
        // or with the variable empty or 0, does not.
        const start = (env) => {
            const plugin = privateLooksPlugin({ facts, validateLook, vars, env });
            plugin.configResolved({ root: ROOT, build: { outDir: 'dist', write: false } });
            try {
                plugin.buildStart();
            } finally {
                plugin.closeBundle();
            }
        };
        assert.throws(() => start({ [REQUIRED_ENV]: '1' }), /STALL_LOOKS_REQUIRED is set and this build selects no private look/);
        for (const env of [{ [REQUIRED_ENV]: '1', VITEST: 'true' }, { [REQUIRED_ENV]: '0' }, { [REQUIRED_ENV]: '' }, { ...PRODUCTION, [REQUIRED_ENV]: '1' }]) {
            assert.doesNotThrow(() => start(env), JSON.stringify(env));
        }
        assert.deepEqual(LOOKS_ENV, ['STALL_LOOKS_TARGET', 'STALL_LOOKS_DIR', 'STALL_LOOKS_COMMIT', 'STALL_LOOKS_REQUIRED']);
    });

    it('reads a repository from its root, and inside this checkout the tracked fixture alone', () => {
        assert.deepEqual(selectedTree({ root: ROOT, selection: { target: 'preview', dir: FIXTURE_LOOKS_DIR } }), {
            dir: realpathSync(ROOT),
            prefix: FIXTURE_LOOKS_DIR,
            fixture: true,
        });
        for (const dir of ['layout', 'layout/fixture-private-looks/fixture', 'src']) {
            assert.throws(() => selectedTree({ root: ROOT, selection: { target: 'preview', dir } }), /read from its own root/, dir);
        }
        const repo = plantRepo();
        assert.deepEqual(selectedTree({ root: ROOT, selection: { target: 'preview', dir: repo.dir }, env: repo.env }), {
            dir: repo.dir,
            prefix: undefined,
            fixture: false,
        });
    });
});

describe('the-public-lists-decide-what-a-build-carries', () => {
    /**
     * The step-8 critic's item 1, the 8a critic's item 11(i): which looks a
     * production build carries is `RELEASED_LOOK_IDS`'s to say, never the
     * index's `stage`; a disagreeing index is refused before this is asked,
     * and the filter never relies on that.
     */
    const index = (looks) => ({ schema: 1, looks });
    const entry = (over) => ({ id: 4, slug: 'a-look', cls: 't-a-look', stage: 'preview', paid: true, ...over });

    it('carries every look to a preview, and to production only an id the public list releases', () => {
        const disagreeing = index([entry({ stage: 'release', paid: false })]);
        assert.deepEqual(includedEntries(disagreeing, 'production', { released: [] }), []);
        assert.deepEqual(includedEntries(index([entry()]), 'production', { released: [4] }).map((e) => e.slug), ['a-look']);
        assert.deepEqual(includedEntries(disagreeing, 'preview', { released: [] }).map((e) => e.slug), ['a-look']);
        assert.deepEqual(facts.released, [], 'step 8 releases nothing');
        assert.throws(() => includedEntries(index([entry()]), 'release', facts), TypeError);
    });

    it('refuses an index whose copies disagree with the public lists, at the build', () => {
        for (const [from, to, pattern] of [
            ['"stage": "preview"', '"stage": "release"', /RELEASED_LOOK_IDS/],
            ['"paid": true', '"paid": false', /PAID_LOOK_IDS/],
        ]) {
            const repo = plantRepo((path, text) => (path === 'index.json' ? text.replace(from, to) : text));
            assert.throws(() => readPlanted(repo), pattern, to);
        }
    });
});

describe('a-private-svg-outside-the-element-list-fails-the-build', () => {
    /**
     * The step-8 critic's item 8 (PROPOSAL §13.4): every SVG a private look
     * ships is parsed, held to an element and attribute list with local
     * references only, and written out again — the build emits the
     * re-serialisation, never the bytes it was given.
     */
    const svg = (inner, attrs = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 8"${attrs}>${inner}</svg>`;

    it('passes the fixture art and writes it back the same way twice', () => {
        const given = readFileSync(join(ROOT, FIXTURE_LOOKS_DIR, 'fixture/art/ground.svg'), 'utf8');
        const { svg: once, problems } = sanitizeSvg(given);
        assert.deepEqual(problems, []);
        assert.equal(sanitizeSvg(once).svg, once);
        const busy = `\uFEFF<?xml version="1.0" encoding="UTF-8"?>\n<!-- a comment -->\n${svg('\n  <defs><linearGradient id="g"><stop offset="0" stop-color="#000"/></linearGradient></defs>\n  <rect width="8" height="8" fill="url(#g)" style="mix-blend-mode: multiply"/>\n')}`;
        const cleaned = sanitizeSvg(busy);
        assert.deepEqual(cleaned.problems, []);
        assert.equal(
            cleaned.svg,
            '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 8"><defs><linearGradient id="g"><stop offset="0" stop-color="#000"/></linearGradient></defs><rect width="8" height="8" fill="url(#g)" style="mix-blend-mode:multiply"/></svg>',
        );
        assert.ok(SVG_ELEMENTS.includes('feGaussianBlur') && !SVG_ELEMENTS.includes('script'));
    });

    /**
     * The 8b2 critic's plant E, as measured: six groups deep, ten `<use>` of
     * the group before in each — 1,247 bytes, a million instances, and no
     * screenshot from headless Chrome in 90 s. `use` is off the list; the
     * plant is kept so a list that grows it back meets the bomb first.
     */
    function useBomb() {
        const groups = ['<g id="g0"><rect width="1" height="1"/></g>'];
        for (let n = 1; n <= 6; n += 1) {
            groups.push(`<g id="g${n}">${Array.from({ length: 10 }, () => `<use href="#g${n - 1}"/>`).join('')}</g>`);
        }
        return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 8"><defs>${groups.join('')}</defs><use href="#g6"/></svg>`;
    }

    it('refuses every road §13.4 closes, and the elements it named and no art uses', () => {
        const USE_BOMB = useBomb();
        assert.ok(USE_BOMB.length < 1_400, `the bomb is small: ${USE_BOMB.length} bytes`);
        for (const element of ['use', 'feTurbulence', 'feDisplacementMap']) {
            assert.ok(!SVG_ELEMENTS.includes(element), element);
        }
        for (const [planted, pattern] of [
            [svg('<script>alert(1)</script>'), /<script> is not an element/],
            [svg('<style>rect{fill:red}</style>'), /<style> is not an element/],
            [svg('<foreignObject><div/></foreignObject>'), /<foreignObject> is not an element/],
            [svg('<image href="x.png"/>'), /<image> is not an element/],
            [svg('<filter id="f"><feImage href="#a"/></filter>'), /<feImage> is not an element/],
            [svg('<a href="#x"><rect/></a>'), /<a> is not an element/],
            [svg('<text>hi</text>'), /<text> is not an element/],
            [svg('<rect><animate attributeName="x"/></rect>'), /<animate> is not an element/],
            [svg('<rect><set attributeName="x"/></rect>'), /<set> is not an element/],
            [svg('<rect onclick="x()"/>'), /onclick: not an attribute/],
            [svg('<rect xml:base="https://x"/>'), /xml:base: not an attribute/],
            [svg('<use href="#a"/>'), /<use> is not an element/],
            [svg('<linearGradient id="b" href="#a"/>'), /href: not an attribute/],
            [svg('<linearGradient id="b" xlink:href="#a"/>'), /xlink:href: not an attribute/],
            [svg('<filter id="f"><feTurbulence baseFrequency=".1"/></filter>'), /<feTurbulence> is not an element/],
            [svg('<filter id="f"><feDisplacementMap scale="9"/></filter>'), /<feDisplacementMap> is not an element/],
            [svg('<rect fill="url(https://example.com/x#a)"/>'), /names something outside the file/],
            [svg('<rect fill="url(data:image/png;base64,AAAA)"/>'), /names something outside the file/],
            [svg('<rect fill="u&#x72;l(http://x)"/>'), /names something outside the file/],
            [svg('<rect fill="javascript:x"/>'), /holds a scheme/],
            [svg('<rect style="background:url(#a)"/>'), /style takes only/],
            [svg('<rect fill="&ext;"/>'), /a reference other than/],
            [`<!DOCTYPE svg [<!ENTITY ext SYSTEM "file:///etc/hosts">]>${svg('')}`, /a declaration, a DOCTYPE/],
            [svg('<![CDATA[x]]>'), /a declaration, a DOCTYPE or a CDATA/],
            [`${svg('')}<?php x ?>`, /a processing instruction/],
            [svg('loose text'), /text outside an element/],
            [svg('<svg:rect/>'), /is not an element/],
            [svg('<rect id="a"/><rect id="a"/>'), /used twice/],
            [svg('<rect x="1" x="2"/>'), /carries x twice/],
            ['<g xmlns="http://www.w3.org/2000/svg"/>', /the root is <g>/],
            [`${svg('')}${svg('')}`, /more than one root/],
            [svg('', ' xmlns:xlink="http://www.w3.org/1999/xlink"'), /xmlns:xlink: not an attribute/],
            ['<svg viewBox="0 0 1 1"/>', /carries no xmlns/],
            [svg(Array.from({ length: MAX_SVG_ELEMENTS }, () => '<rect/>').join('')), /more than 4000 elements/],
            [USE_BOMB, /<use> is not an element/],
        ]) {
            const { svg: out, problems } = sanitizeSvg(planted);
            assert.equal(out, undefined, planted.slice(0, 80));
            assert.ok(problems.some((p) => pattern.test(p)), `${planted.slice(0, 80)}:\n  ${problems.join('\n  ') || '(no problem)'}`);
        }
    });

    it('fails the build on a private look whose art holds one, naming the file', () => {
        const repo = plantRepo((path, text) =>
            path.endsWith('ground.svg') ? text.replace('</svg>', '<foreignObject><p>x</p></foreignObject></svg>') : text,
        );
        assert.throws(() => readPlanted(repo), /fixture\/art\/ground\.svg: <foreignObject> is not an element/);
    });
});

describe('a-private-look-is-read-from-git-and-checked-before-vite-reads-it', () => {
    /**
     * The step-8 critic's item 25 and the 8a critic's item 11(iii): the
     * files are the commit's blobs, never the disk beside them, and every
     * included look's data, sheet and art is checked before a byte reaches
     * Vite — the build fails listing every problem.
     */
    it('reads the commit and not the working tree, and the commit it is named', () => {
        const repo = plantRepo();
        const first = repo.head();
        const sheet = join(repo.dir, 'fixture/sheet.css');
        writeFileSync(sheet, readFileSync(sheet, 'utf8').replace('24px 24px', '25px 25px'));
        const read = readPlanted(repo);
        assert.equal(read.commit, first);
        assert.equal(read.looks.length, 1);
        assert.match(read.looks[0].sheet, /24px 24px/);
        assert.doesNotMatch(read.looks[0].sheet, /25px/);
        // The art is the re-serialisation.
        const ground = read.looks[0].art.find((file) => file.name === 'ground.svg');
        assert.equal(ground?.bytes.toString('utf8'), sanitizeSvg(readFileSync(join(repo.dir, 'fixture/art/ground.svg'), 'utf8')).svg);
        repo.git('commit', '-q', '-am', 'second');
        assert.match(readPlanted(repo).looks[0].sheet, /25px 25px/);
        assert.match(readPlanted(repo, { commit: first }).looks[0].sheet, /24px 24px/);
    });

    it('fails on a look.json the app refuses, a sheet the look rules refuse, and a face that blocks', () => {
        for (const [edit, pattern] of [
            [(path, text) => (path.endsWith('look.json') ? text.replace('"label"', '"script": "x", "label"') : text), /fixture\/look\.json: script: unknown field/],
            [(path, text) => (path.endsWith('look.json') ? text.replace('"f1f1', '"F1F1') : text), /fixture\/look\.json: decorations\[0\]\.tokenId/],
            [(path, text) => (path.endsWith('sheet.css') ? text.replace(/@media \(prefers-reduced-motion: reduce\) \{[\s\S]*$/, '') : text), /fixture\/sheet\.css: /],
            [
                (path, text) =>
                    path.endsWith('sheet.css')
                        ? text.replace('@media (prefers', '@font-face { font-family: t-planted-look-serif; src: url(./art/ground.svg); }\n\n@media (prefers')
                        : text,
                /fixture\/sheet\.css: .*@font-face states font-display/,
            ],
        ]) {
            const repo = plantRepo(edit);
            assert.throws(() => readPlanted(repo), pattern, String(pattern));
        }
    });

    it('fails on an og.png that is no PNG, is the wrong size or is over the ceiling, and carries a good one as git holds it', () => {
        const withCard = (bytes) => {
            const repo = plantRepo();
            writeFileSync(join(repo.dir, 'fixture/og.png'), bytes);
            repo.git('commit', '-q', '-am', 'card');
            return repo;
        };
        assert.throws(() => readPlanted(withCard(Buffer.from('not a png'))), /fixture\/og\.png: is not a PNG/);
        const small = Buffer.from(FIXTURE_OG);
        small.writeUInt32BE(630, 16);
        assert.throws(() => readPlanted(withCard(small)), /fixture\/og\.png: is 630x630, where a card is 1200x630/);
        assert.throws(() => readPlanted(withCard(Buffer.concat([FIXTURE_OG, Buffer.alloc(OG_CARD_MAX_BYTES)]))), /fixture\/og\.png: is \d+ bytes, over the 250000-byte ceiling/);
        assert.ok(readPlanted(plantRepo()).looks[0].og.equals(FIXTURE_OG), 'the card is the bytes git holds');
        const none = plantRepo();
        none.git('rm', '-q', 'fixture/og.png');
        none.git('commit', '-q', '-m', 'no card');
        assert.equal(readPlanted(none).looks[0].og, undefined, 'a look with no og.png reads none');
    });

    it('reads this checkout’s tracked fixture at HEAD, as a build and public CI do', () => {
        const read = readSelectedLooks({ root: ROOT, selection: { target: 'preview', dir: FIXTURE_LOOKS_DIR }, facts, validateLook, vars });
        assert.deepEqual(read.looks.map((look) => look.entry.cls), ['t-fixture-private']);
        const production = readSelectedLooks({ root: ROOT, selection: { target: 'production', dir: FIXTURE_LOOKS_DIR }, facts, validateLook, vars });
        assert.deepEqual(production.looks, [], 'the fixture is at preview and nothing is released');
    });
});

describe('a-carried-look-past-its-art-budget-fails-the-build', () => {
    /**
     * The weight-buckets critic's item 9: the art budget (D-2026-10-06-08,
     * `lookBudgetVerdict` in `scripts/weight-buckets.mjs`) is refused at the
     * build, beside every other check before Vite reads a byte, and not only
     * by the suite — a road that builds without `pnpm test` cannot ship a
     * look past it. Between the target and the cap a look is carried only
     * with its id in `OVER_TARGET_LOOK_IDS` (planted here as the public
     * lists a reviewed diff would give) and a `budgetReason` in its index. The fixture planted with its ground drawn as a run of
     * fixed-seed digits gzip barely shrinks: ~390 KB between the 256,000
     * target and the 512,000 cap, ~775 KB over the cap. The full builds of
     * the same plants are in `src/bundle.test.ts`.
     */
    const digitsSvg = (count) => {
        let seed = 0x2545f491;
        const digits = Array.from({ length: count }, () => {
            seed ^= seed << 13;
            seed ^= seed >>> 17;
            seed ^= seed << 5;
            return String((seed >>> 0) % 10);
        }).join('');
        return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><path d="M0 0L${digits.replace(/(\d{6})/g, '$1 ')}"/></svg>`;
    };
    const plantHeavy = (digits, reason) =>
        plantRepo((path, text) => {
            if (path === 'fixture/art/ground.svg') {
                return digitsSvg(digits);
            }
            if (path === 'index.json' && reason !== undefined) {
                const json = JSON.parse(text);
                json.looks[0].budgetReason = reason;
                return `${JSON.stringify(json, null, 4)}\n`;
            }
            return text;
        });
    const REASON = 'A planted look: its weight is the point of the test.';
    /** The public lists with the planted look's id over the target: the owner's OK, as a public diff would give it. */
    let listed;
    before(() => {
        listed = { ...facts, overTarget: [0xfc] };
    });
    const readListed = (repo) =>
        readSelectedLooks({ root: ROOT, selection: { target: 'preview', dir: repo.dir }, facts: listed, validateLook, vars, env: repo.env });

    it('refuses a look between the target and the cap unless the public list names it and its index says why', () => {
        // Neither: the budget refuses it.
        assert.throws(() => readPlanted(plantHeavy(700_000)), /fixture: its art budget — t-planted-look: [\d,]+ gzip -9 bytes, .* not in OVER_TARGET_LOOK_IDS, and no budgetReason stated/);
        // A reason the public list does not name, or a listing with no reason: the index check refuses it.
        assert.throws(() => readPlanted(plantHeavy(700_000, REASON)), /states a budgetReason, and OVER_TARGET_LOOK_IDS does not name the id/);
        assert.throws(() => readListed(plantHeavy(700_000)), /OVER_TARGET_LOOK_IDS names the id, and its entry states no budgetReason/);
        // Both: carried.
        const read = readListed(plantHeavy(700_000, REASON));
        assert.deepEqual(read.looks.map((look) => look.entry.budgetReason), [REASON]);
    });

    it('refuses a look over the cap whatever the list and its index say, and never prints the reason', () => {
        assert.throws(
            () => readListed(plantHeavy(1_400_000, REASON)),
            (error) => /fixture: its art budget — .* at or over the 512,000 cap/.test(error.message) && !error.message.includes(REASON),
        );
    });

    it('carries the tracked fixture, far under the target', () => {
        const read = readSelectedLooks({ root: ROOT, selection: { target: 'preview', dir: FIXTURE_LOOKS_DIR }, facts, validateLook, vars });
        assert.equal(read.looks.length, 1);
    });
});

describe('a-build-refuses-a-carried-look-that-strobes', () => {
    /**
     * The 8e1 critic's item 2: a carried sheet reached `dist` held only by
     * its own lint, and the checks that need every sheet at once — the flash
     * rule, and a worn sheet's keyframe or face name replacing another
     * sheet's — ran only in a test run that may not have read it. The build
     * runs them itself over the public table and the carried sheets
     * (`crossSheetProblems`) and fails, as the kit's commands do.
     */
    const strobe =
        '@keyframes t-planted-look-strobe { 0%, 20%, 40%, 60%, 80% { opacity: 1; } 10%, 30%, 50%, 70%, 90% { opacity: 0; } }\n' +
        '.t-planted-look .stall-name { animation: t-planted-look-strobe 1s steps(1) infinite; }\n';
    const planted = (rule) => plantRepo((path, text) => (path === 'fixture/sheet.css' ? beforeReduce(text, rule) : text));

    it('fails a real build of a look whose sheet strobes, naming the rule', () => {
        const repo = planted(strobe);
        const out = build(tempDir('dist-strobe'), { [SELECTION_ENV.target]: 'preview', [SELECTION_ENV.dir]: repo.dir });
        assert.notEqual(out.status, 0, 'a strobing look built');
        assert.match(out.stderr, /the flash rule: @keyframes t-planted-look-strobe .* flashes 5 times in one second/);
    });

    it('fails on a keyframe another served sheet declares, and on a public sheet naming the look; passes the look as it is', () => {
        assert.throws(
            () => readPlanted(planted('@keyframes om-flick { from { rotate: 0deg; } to { rotate: 1deg; } }')),
            /fixture\/sheet\.css: @keyframes om-flick is also declared in src\/ui\/stall\.css/,
        );
        assert.doesNotThrow(() => readPlanted(planted('.t-planted-look .item-n { letter-spacing: 0.02em; }')));
        const looks = readPlanted(plantRepo()).looks;
        assert.deepEqual(crossSheetProblems({ root: ROOT, looks, vars }), []);
        assert.deepEqual(crossSheetProblems({ root: ROOT, looks: [], vars }), []);
        assert.throws(() => readSelectedLooks({ root: ROOT, selection: { target: 'preview', dir: FIXTURE_LOOKS_DIR }, facts, validateLook }), /cross-sheet checks read the theme table/);
    });
});

describe('a-private-row-class-is-its-looks-own', () => {
    /**
     * The 8b2 critic's item 4, at the build: two included looks may not
     * share a row class, or one own the other's child — a class one look's
     * sheet paints would dress the other's row. One id is reserved today, so
     * the public lists are planted with a second for this case. A shipped
     * row's class is the validator's to refuse (`lookData.test.ts`).
     */
    let twoIds;
    before(() => {
        twoIds = { ...facts, reserved: [0xfc, 5], paid: [0xfc, 5] };
    });
    function plantTwo(secondTrim) {
        const repo = plantRepo((path, text) =>
            path === 'index.json'
                ? text.replace(
                      ']',
                      ', { "id": 5, "slug": "other", "cls": "t-other-look", "stage": "preview", "paid": true }]',
                  )
                : text,
        );
        // The other look holds no og.png (8j): it emits no card.
        for (const path of trackedFixturePaths().filter((p) => p.startsWith('fixture/') && !p.endsWith('.png'))) {
            const to = join(repo.dir, path.replace(/^fixture\//, 'other/'));
            mkdirSync(dirname(to), { recursive: true });
            let text = execFileSync('git', ['show', `HEAD:${FIXTURE_LOOKS_DIR}/${path}`], { cwd: ROOT, encoding: 'utf8' })
                .replaceAll('t-fixture-private', 't-other-look')
                .replaceAll('att-fixture-dusk', 'att-other-dusk')
                // The two rows below the goods (step 8i), the other look's own.
                .replaceAll('att-fixture-low', 'att-other-low')
                .replaceAll('att-fixture-turn', 'att-other-turn');
            if (path.endsWith('look.json')) {
                text = text
                    .replaceAll('f1f1', 'e1e1')
                    .replaceAll('f2f2', 'e2e2')
                    .replace('"att-fixture-trim"', JSON.stringify(secondTrim))
                    .replace('"att-fixture-crest"', '"att-other-crest"');
            }
            writeFileSync(to, text);
        }
        repo.git('add', '-A');
        repo.git('commit', '-q', '-m', 'two looks');
        return repo;
    }
    const read = (repo) =>
        readSelectedLooks({ root: ROOT, selection: { target: 'preview', dir: repo.dir }, facts: twoIds, validateLook, vars, env: repo.env });

    it('carries two looks whose row classes are their own', () => {
        assert.deepEqual(read(plantTwo('att-other-trim')).looks.map((look) => look.entry.slug), ['fixture', 'other']);
    });

    it('fails on a row class two looks share, or one owns the other’s child', () => {
        for (const trim of ['att-fixture-trim', 'att-fixture-trim-wide', 'att-fixture']) {
            assert.throws(() => read(plantTwo(trim)), /share an owner — a row class is its look's own/, trim);
        }
    });

    it('fails on a decoration named after a shipped row, through the validator', () => {
        const repo = plantRepo((path, text) => (path.endsWith('look.json') ? text.replace('"att-fixture-trim"', '"att-rainfall"') : text));
        assert.throws(() => readPlanted(repo), /class att-rainfall: is att-rainfall .* a private look's row classes are its own/);
    });
});

describe('a-deploy-build-names-every-face-it-serves', () => {
    /**
     * Step 8e1. `public/licenses.txt` stays the public build's notices — what
     * `scripts/notices.mjs` writes, byte for byte — and a build that carries
     * a private look serving a face writes `dist/licenses.txt` as that file,
     * unchanged and first, followed by the face and its licence text whole
     * (`noticesWithLookFonts`); the dist check holds the same
     * (`check-dist-looks.mjs`). Before Vite reads a byte the face is checked
     * (`lookFaceProblems`): named in the look's `fonts.json`, its OFL text
     * beside it, served by its sheet, presenting no name its licence
     * reserves. No real font is tracked for this: the face is a synthetic
     * WOFF2 holding a name table, in a repository planted from the fixture
     * (`scripts/private-looks-plant.mjs`). Real `vite build`s, ~1 s each.
     */
    after(removePlants);
    let PUBLIC_NOTICES;
    before(() => {
        PUBLIC_NOTICES = readFileSync(join(ROOT, 'public', 'licenses.txt'));
    });

    let repo;
    let dist;
    before(() => {
        repo = plantFace();
        dist = tempDir('dist-face');
        const { status, stderr } = build(dist, repo.selection);
        assert.equal(status, 0, stderr);
    });

    it('serves the public notices first and unchanged, then the face and its licence whole', () => {
        const served = readFileSync(join(dist, 'licenses.txt'));
        assert.ok(served.subarray(0, PUBLIC_NOTICES.length).equals(PUBLIC_NOTICES), 'the public notices come first, byte for byte');
        const added = served.subarray(PUBLIC_NOTICES.length).toString('utf8');
        assert.match(added, new RegExp(`^\n${LOOK_FONTS_HEADING.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\n`));
        assert.ok(added.includes(`- Plant Serif, the Latin subset this site serves for a look it carries (${PLANTED_FACE})`), added);
        assert.ok(added.includes(noticedLicence(oflText('The Plant Type Authors'))), 'the licence text, whole');
        assert.match(served.toString('latin1'), /^[\x00-\x7f]*$/, 'ASCII, as the public notices are');
        assert.ok(served.toString('utf8').endsWith('\n') && !served.toString('utf8').endsWith('\n\n'));
        // The tracked file is untouched by the build.
        assert.ok(readFileSync(join(ROOT, 'public', 'licenses.txt')).equals(PUBLIC_NOTICES));
    });

    it('emits the face it names, and every emitted face is named', () => {
        const files = distFiles(dist);
        const faces = [...files].filter(([path]) => path.endsWith('.woff2'));
        assert.ok(faces.some(([, bytes]) => bytes.equals(plantedFaceBytes())), 'the planted face is emitted');
        const notices = files.get('licenses.txt').toString('utf8');
        for (const [path, bytes] of faces) {
            if (bytes.equals(plantedFaceBytes())) {
                assert.ok(notices.includes(PLANTED_FACE), `${path} is the planted face and the notices name it`);
            }
        }
    });

    it('passes the dist check, which goes red when the notices drop the face', async () => {
        assert.deepEqual(await checkDist({ dir: dist, env: repo.selection }), []);
        const files = distFiles(dist).set('licenses.txt', PUBLIC_NOTICES);
        const look = (await import('./check-dist-looks.mjs')).lookFilesOf(
            { dir: repo.dir, commit: repo.head(), prefix: undefined },
            execFileSync('git', ['ls-tree', '-r', '--full-tree', 'HEAD'], { cwd: repo.dir, encoding: 'utf8' })
                .trim()
                .split('\n')
                .map((line) => /^(\d{6}) \w+ [0-9a-f]+\t(.*)$/.exec(line))
                .map((m) => ({ path: m[2], mode: m[1] })),
            { id: 252, slug: 'fixture', cls: PLANTED_CLASS },
        );
        assert.equal(look.fonts.length, 1, 'the dist check reads the face');
        const problems = distLooksProblems({ files, shippedClasses: facts.shippedClasses, included: [look], excluded: [] });
        assert.ok(problems.some((p) => p === `fixture: it serves art/${PLANTED_FACE} and licenses.txt does not name it`), problems.join('\n'));
        assert.ok(problems.some((p) => p === 'fixture: it serves Plant Serif and licenses.txt does not carry its licence whole'), problems.join('\n'));
    });

    it('fails the build on a face with no licence beside it, and on one presenting a name its licence reserves', () => {
        const bare = plantFace({ licence: null });
        const out = build(tempDir('dist-face-bare'), bare.selection);
        assert.notEqual(out.status, 0, 'a face with no licence built');
        assert.match(out.stderr, /fixture\/fonts\.json: fonts\[0\] \(Plant Serif\): its licence art\/LICENSE-OFL-plant-serif\.txt is not beside its faces/);
        const reserved = plantFace({ licence: oflText('The Plant Type Authors', 'Plant Serif') });
        const out2 = build(tempDir('dist-face-reserved'), reserved.selection);
        assert.notEqual(out2.status, 0, 'a face presenting its reserved name built');
        assert.match(out2.stderr, /fixture\/art\/plant-serif-latin\.woff2: name ID 1 presents "Plant Serif", a Reserved Font Name/);
    });
});

describe('the-private-looks-module-is-json-and-nothing-else', () => {
    /**
     * The step-8 critic's item 8: the module's data is `JSON.parse` of a
     * string literal, so no character a look's file holds can end the
     * literal or reach the source as code, and a key named `__proto__` stays
     * a key the runtime validator refuses.
     */
    const evaluate = (code) =>
        new Function(
            code
                .replace(/^import (\w+) from .*;$/gm, 'const $1 = "u";')
                .replace('export const carriesPrivateLooks = true;', '')
                .replace('export const privateLooks =', 'return'),
        )();

    it('is the empty list and a false switch, byte for byte, when nothing is carried', () => {
        // The switch is a literal so a build that carries no look drops the
        // table's runtime validator: Rollup removes the branch that reads it.
        assert.equal(privateLooksModuleCode([]), 'export const carriesPrivateLooks = false;\nexport const privateLooks = [];\n');
        assert.match(
            privateLooksModuleCode([{ id: 4, sheetClass: 't-a', sheetPath: '/s.css', lookText: '{}' }]),
            /^export const carriesPrivateLooks = true;$/m,
        );
    });

    it('carries the file’s text through characters that end a literal, a template or a script', () => {
        const label = 'a ${x} `y` </script><!-- \u2028\u2029 "z" \\ end';
        const lookText = JSON.stringify({ label, nested: { proto: 1 } }) + '\n';
        const code = privateLooksModuleCode([{ id: 4, sheetClass: 't-a-look', sheetPath: '/x/a-look/sheet.css', lookText }]);
        // Inside a double-quoted literal a backtick and `${` are characters;
        // what could end it or a script around it is escaped.
        assert.doesNotMatch(code, /<\/script|<!--|\u2028|\u2029/);
        assert.match(code, /^import sheet0 from "\/x\/a-look\/sheet\.css\?url";$/m);
        const [entry] = evaluate(code);
        assert.deepEqual(entry, { id: 4, sheetClass: 't-a-look', sheetUrl: 'u', look: JSON.parse(lookText) });
        assert.equal(entry.look.label, label);
        // A `__proto__` key is an own key after the parse, never a prototype.
        const [proto] = evaluate(
            privateLooksModuleCode([{ id: 4, sheetClass: 't-a-look', sheetPath: '/s.css', lookText: '{"__proto__": {"label": "x"}}' }]),
        );
        assert.ok(Object.hasOwn(proto.look, '__proto__'));
        assert.equal(Object.getPrototypeOf(proto.look), Object.prototype);
        assert.equal(jsString('<\u2028>'), '"\\u003c\\u2028\\u003e"');
        assert.throws(() => privateLooksModuleCode([{ id: 256, sheetClass: 't-a', sheetPath: '/s.css', lookText: '{}' }]), TypeError);
    });
});

describe('a-build-with-no-released-look-is-the-public-build', () => {
    /**
     * Plan §2.3: a build whose selection carries no look — the fixture at
     * `preview`, built for `production`, with `RELEASED_LOOK_IDS` empty — is
     * the public build, file for file and byte for byte. That is what lets
     * the production road be proven with nothing visible. The same selection
     * at `preview` differs: the look is there.
     */
    let publicDist;
    let productionDist;
    let previewDist;
    before(() => {
        publicDist = tempDir('dist-public');
        productionDist = tempDir('dist-production');
        previewDist = tempDir('dist-preview');
        for (const [dir, selection] of [
            [publicDist, {}],
            [productionDist, PRODUCTION],
            [previewDist, PREVIEW],
        ]) {
            const { status, stderr } = build(dir, selection);
            assert.equal(status, 0, stderr);
        }
    });

    it('emits the same files with the same bytes as the public build', () => {
        const a = distFiles(publicDist);
        const b = distFiles(productionDist);
        assert.deepEqual([...b.keys()].sort(), [...a.keys()].sort());
        for (const [path, bytes] of a) {
            assert.ok(bytes.equals(b.get(path)), path);
        }
        assert.ok([...a.keys()].some((path) => path.endsWith('.js')));
    });

    /**
     * `the-worn-only-loader-ships-only-with-a-worn-only-look` (8d1): the
     * loader (`src/ui/lookSheets.ts`) is reached from the renderer only
     * behind `lookSheetOf`, which a build carrying no private look answers
     * from the module's literal switch — so Rollup folds the ask away and
     * drops the loader, and the public build is the bytes it was before the
     * loader existed (measured: `dist` identical to 90b266e's). A build that
     * carries the fixture carries the loader and names its look's sheet
     * file. Red: a second `return` in `lookSheetOf`, which Rollup cannot
     * read as a literal.
     */
    it('the-worn-only-loader-ships-only-with-a-worn-only-look', () => {
        const LOADER = 'is not a sheet naming';
        const js = (dir) =>
            [...distFiles(dir)]
                .filter(([path]) => path.endsWith('.js'))
                .map(([, bytes]) => bytes.toString('utf8'))
                .join('\n');
        assert.ok(!js(publicDist).includes(LOADER), 'the public build carries the worn-only loader');
        assert.ok(!js(productionDist).includes(LOADER), 'a build that carries no look carries the loader');
        const preview = js(previewDist);
        assert.ok(preview.includes(LOADER), 'a build carrying a look carries no loader for it');
        const sheet = [...distFiles(previewDist)].find(
            ([path, bytes]) => path.endsWith('.css') && lookSheetNames(bytes.toString('utf8')).includes('t-fixture-private'),
        );
        assert.ok(sheet !== undefined && preview.includes(`/${sheet[0]}`), "the script names the look's built sheet");
    });

    /**
     * `the-hold-ships-only-with-a-worn-only-look` (8d2): every road that
     * waits for a worn-only sheet, holds a paint back for it, retries it or
     * speaks about it — the hold in `render.ts` and `app.ts`, the try-on's
     * wait, the unattended screens' retry, the failure sentences — sits
     * behind `CARRIES_WORN_ONLY_LOOKS`, the build's literal, so a build that
     * carries no worn-only look folds all of it away and is the bytes it was
     * before 8d2 (measured: the public `dist` identical to bee004b's). A
     * build carrying the fixture carries every one of them. Held by what
     * survives minification: the sentences, the loader's own give-up
     * message, and the hold's code — the view's `lookSheets` field (a
     * property name, never mangled; the app writes it, the renderer reads
     * it), the picker's `look-status` line and the try-on's `aria-busy`. Red:
     * a hold sentence painted outside the switch, and the paint-time
     * `view.lookSheets` write moved outside it (CRITIC-STEP-8D2 item 6,
     * plant K) — each then ships in the public build.
     */
    it('the-hold-ships-only-with-a-worn-only-look', () => {
        const HOLD = [
            'did not load on this page, so it is showing the default one',
            'this look has not loaded on this page',
            'Loading this look',
            'This look did not load on this page, so it is not shown',
            'did not load within',
            'lookSheets',
            'look-status',
            'aria-busy',
        ];
        const js = (dir) =>
            [...distFiles(dir)]
                .filter(([path]) => path.endsWith('.js'))
                .map(([, bytes]) => bytes.toString('utf8'))
                .join('\n');
        const shipped = js(publicDist);
        const preview = js(previewDist);
        for (const words of HOLD) {
            assert.ok(!shipped.includes(words), `the public build carries the hold: ${words}`);
            assert.ok(preview.includes(words), `a build carrying a worn-only look carries no hold: ${words}`);
        }
    });

    it('carries the look at preview, in its own sheet, its art beside it', () => {
        const files = distFiles(previewDist);
        const sheets = [...files].filter(([path, bytes]) => path.endsWith('.css') && lookSheetNames(bytes.toString('utf8')).includes('t-fixture-private'));
        assert.equal(sheets.length, 1);
        assert.ok(!distFiles(publicDist).has(sheets[0][0]));
        // The fixture serves no face, so the notices are the public file as it is.
        assert.ok(files.get('licenses.txt').equals(readFileSync(join(ROOT, 'public', 'licenses.txt'))), 'a look with no face leaves the notices alone');
    });

    describe('the-dist-holds-what-the-index-names', () => {
        /**
         * `scripts/check-dist-looks.mjs` (plan §2.5): `dist` holds the looks
         * its selection carries and nothing of the ones it does not — by the
         * index, not a count. Each red by a build checked under another
         * selection, or a plant on a built `dist`.
         */
        const env = (selection) => ({ ...selection });
        /**
         * The tracked fixture's art as a build writes it: every file of its
         * `art/` (the ground, and since 8f2 the layer under the sign's name),
         * each re-serialised, with the bytes it was given — read from the
         * directory, so a fixture that grows a file needs no edit here.
         */
        const fixtureArt = () =>
            readdirSync(join(ROOT, FIXTURE_LOOKS_DIR, 'fixture/art'))
                .sort()
                .map((name) => {
                    const given = readFileSync(join(ROOT, FIXTURE_LOOKS_DIR, 'fixture/art', name));
                    return { name, bytes: Buffer.from(sanitizeSvg(given.toString('utf8')).svg), given };
                });

        it('passes each build under its own selection', async () => {
            assert.deepEqual(await checkDist({ dir: publicDist, env: {} }), []);
            assert.deepEqual(await checkDist({ dir: productionDist, env: env(PRODUCTION) }), []);
            assert.deepEqual(await checkDist({ dir: previewDist, env: env(PREVIEW) }), []);
        });

        it('refuses a preview look in a production build, and one missing from a preview build', async () => {
            const asProduction = await checkDist({ dir: previewDist, env: env(PRODUCTION) });
            assert.ok(asProduction.some((p) => /t-fixture-private: a look sheet .* this build's selection does not carry/.test(p)), asProduction.join('\n'));
            assert.ok(asProduction.some((p) => /fixture: .* carries its module entry \(sheetClass t-fixture-private\)/.test(p)), asProduction.join('\n'));
            assert.ok(asProduction.some((p) => /fixture: assets\/ground-.*\.svg is one of its files, and this build does not carry the look/.test(p)), asProduction.join('\n'));
            const unselected = await checkDist({ dir: previewDist, env: {} });
            assert.ok(unselected.some((p) => /does not carry/.test(p)), unselected.join('\n'));
            const missing = await checkDist({ dir: publicDist, env: env(PREVIEW) });
            assert.ok(missing.some((p) => /fixture: the build carries it, and 0 files name its sheet/.test(p)), missing.join('\n'));
        });

        it('refuses a planted extra sheet, a second copy of the look’s, and its art gone', () => {
            const shipped = facts.shippedClasses;
            const base = distFiles(previewDist);
            const [sheetPath, sheetBytes] = [...base].find(
                ([path, bytes]) => path.endsWith('.css') && lookSheetNames(bytes.toString('utf8')).includes('t-fixture-private'),
            );
            const look = {
                cls: 't-fixture-private',
                slug: 'fixture',
                id: 252,
                og: FIXTURE_OG,
                art: fixtureArt(),
                named: new Set(fixtureArt().map((file) => file.name)),
            };
            const check = (files) => distLooksProblems({ files, shippedClasses: shipped, included: [look], excluded: [] });
            assert.deepEqual(check(base), []);
            const extra = new Map(base).set('assets/planted.css', Buffer.from('.t-planted{--look-sheet:t-planted}'));
            assert.ok(check(extra).some((p) => /t-planted: a look sheet in assets\/planted\.css/.test(p)));
            const twice = new Map(base).set('assets/sheet-copy.css', sheetBytes);
            assert.ok(check(twice).some((p) => /2 files name its sheet/.test(p)));
            const artPath = /url\(\/?([^)]+)\)/.exec(sheetBytes.toString('utf8'))[1];
            const gone = new Map(base);
            gone.delete(artPath.replace(/^\//, ''));
            const problems = check(gone);
            assert.ok(problems.some((p) => /its sheet names .* which is not in the dist/.test(p)), problems.join('\n'));
            assert.ok(problems.some((p) => /art\/ground\.svg is named by its sheet and is not in the dist/.test(p)), problems.join('\n'));
            assert.ok(sheetPath.startsWith('assets/'));
        });

        /**
         * The og card (8j, `scripts/og-card.mjs`): a carried look holding
         * `og.png` has exactly one `og/look-<id>.png`, byte for byte, and a
         * look the build does not carry has none. Red: missing, doubled, a
         * byte changed, a card for a look not carried, over the ceiling, the
         * wrong size.
         */
        it('an-og-card-is-where-it-belongs-and-nowhere-else', () => {
            const base = distFiles(previewDist);
            const at = ogCardPath(252);
            assert.equal(at, 'og/look-fc.png');
            assert.ok(base.get(at)?.equals(FIXTURE_OG), 'a preview build of the fixture emits its card, byte for byte');
            assert.ok(![...distFiles(publicDist).keys()].some((path) => path.startsWith('og/look-')), 'the public build emits no look card');
            const look = { cls: 't-fixture-private', slug: 'fixture', id: 252, og: FIXTURE_OG, art: fixtureArt(), named: new Set(fixtureArt().map((file) => file.name)) };
            const check = (files, over = {}) => distLooksProblems({ files, shippedClasses: facts.shippedClasses, included: [look], excluded: [], ...over });
            assert.deepEqual(check(base), []);
            const without = new Map(base);
            without.delete(at);
            assert.ok(check(without).some((p) => /its og card og\/look-fc\.png is not in the dist/.test(p)), 'missing');
            const doubled = new Map(base).set('og/look-fc-copy.png', FIXTURE_OG).set('assets/card.png', FIXTURE_OG);
            assert.ok(check(doubled).some((p) => /assets\/card\.png holds its og card again/.test(p)), 'doubled');
            const flipped = Buffer.from(FIXTURE_OG);
            flipped[flipped.length - 20] ^= 1;
            const changed = new Map(base).set(at, flipped);
            assert.ok(check(changed).some((p) => /is not the og\.png git holds, byte for byte/.test(p)), 'a byte changed');
            const other = new Map(base).set('og/look-05.png', FIXTURE_OG);
            assert.ok(check(other).some((p) => /^og\/look-05\.png: an og card for a look this build carries no card for/.test(p)), 'a card for an unknown look');
            const notCarried = { cls: 't-other', slug: 'other', id: 5, og: undefined, art: [], named: new Set() };
            const asExcluded = check(other, { excluded: [notCarried] });
            assert.ok(asExcluded.some((p) => /^other: og\/look-05\.png is in the dist, and this build does not carry the look/.test(p)), asExcluded.join('\n'));
            // An excluded look's card by bytes, standing under another name (production's guard at step 9).
            const byBytes = check(new Map(base).set('assets/some-card.png', FIXTURE_OG), { included: [], excluded: [{ cls: 't-other', slug: 'other', id: 5, og: FIXTURE_OG, art: [], named: new Set() }] });
            assert.ok(byBytes.some((p) => /^other: assets\/some-card\.png is its og card, and this build does not carry the look/.test(p)), byBytes.join('\n'));
            // A look with no id is refused outright, not skipped.
            assert.throws(() => check(base, { excluded: [{ cls: 't-other', slug: 'other', art: [], named: new Set() }] }), /other has no id/);
            const noCard = check(base, { included: [{ ...look, og: undefined }] });
            assert.ok(noCard.some((p) => /fixture: og\/look-fc\.png is in the dist, and the look holds no og\.png/.test(p)), 'a card for a look with none');
            // The card table (9a-2): a carried look it names (free and released) with no og.png would 404 on a permanent URL.
            const named = check(new Map([...base].filter(([path]) => path !== at)), { included: [{ ...look, og: undefined }], cardIds: [252] });
            assert.ok(named.some((p) => /the card table names og\/look-fc\.png for this look \(free and released\), and the look holds no og\.png/.test(p)), named.join('\n'));
            assert.deepEqual(check(base, { cardIds: [252] }), [], 'a look the table names, with its card, is green');
            assert.deepEqual(check(base, { cardIds: [5] }), [], 'an id the table names that this build does not carry asks nothing');
            assert.deepEqual(cardIdsOf({ reserved: [4, 252], paid: [4, 252], released: [4, 252] }), [], 'paid is never a card');
            assert.deepEqual(cardIdsOf({ reserved: [4, 252], paid: [252], released: [4] }), [4], 'free and released');
            assert.deepEqual(cardIdsOf({ reserved: [4, 252], paid: [252], released: [] }), [], 'free, not released');
            // The ceiling and the size, on the built file as well as at the read.
            const fat = Buffer.concat([FIXTURE_OG, Buffer.alloc(OG_CARD_MAX_BYTES)]);
            const heavy = check(new Map(base).set(at, fat), { included: [{ ...look, og: fat }] });
            assert.ok(heavy.some((p) => /over the 250000-byte ceiling/.test(p)), heavy.join('\n'));
            const small = Buffer.from(FIXTURE_OG);
            small.writeUInt32BE(600, 20);
            const wrong = check(new Map(base).set(at, small), { included: [{ ...look, og: small }] });
            assert.ok(wrong.some((p) => /is 1200x600, where a card is 1200x630/.test(p)), wrong.join('\n'));
        });

        /**
         * `the-dist-check-knows-a-harness-builds-own-looks` (8e2): the layout
         * probe's and the kit's builds carry the harness's own looks beside
         * the app — the step-6 fixture look's sheet, the kit's — and the
         * fixture look's art is the bytes the tracked private fixture copies.
         * Handed the harness's classes (a harness build's config alone, by
         * `forHarness` in `vite.config.ts`), the check reads a sheet naming
         * one, and the files it names, as the harness's; without them both
         * are the strays they are in a deploy build. Nothing else loosens: a
         * private look's own file no carried sheet names is still red, and a
         * harness sheet in the entry CSS is.
         */
        it('the-dist-check-knows-a-harness-builds-own-looks', () => {
            const shipped = facts.shippedClasses;
            const base = distFiles(previewDist);
            const given = readFileSync(join(ROOT, FIXTURE_LOOKS_DIR, 'fixture/art/ground.svg'));
            const look = {
                cls: 't-fixture-private',
                slug: 'fixture',
                id: 252,
                og: FIXTURE_OG,
                art: fixtureArt(),
                named: new Set(fixtureArt().map((file) => file.name)),
            };
            const check = (files, harnessClasses) =>
                distLooksProblems({ files, shippedClasses: shipped, included: [look], excluded: [], harnessClasses });
            assert.deepEqual(check(base, HARNESS_LOOK_CLASSES), []);
            const harness = new Map(base)
                .set('assets/fixture-look-test.css', Buffer.from('.t-fixture-worn{--look-sheet:t-fixture-worn}.stall.t-fixture-worn{background-image:url(/assets/ground-harness.svg)}'))
                .set('assets/ground-harness.svg', given);
            const asDeploy = check(harness, []);
            assert.ok(asDeploy.some((p) => /^t-fixture-worn: a look sheet in assets\/fixture-look-test\.css that this build's selection does not carry$/.test(p)), asDeploy.join('\n'));
            assert.ok(asDeploy.some((p) => /^fixture: assets\/ground-harness\.svg is one of its files, and no carried sheet names it$/.test(p)), asDeploy.join('\n'));
            assert.deepEqual(check(harness, HARNESS_LOOK_CLASSES), []);
            // The private look's own file, named by no sheet, is still its stray.
            const stray = new Map(harness).set('assets/ground-stray.svg', given);
            assert.deepEqual(check(stray, HARNESS_LOOK_CLASSES), ['fixture: assets/ground-stray.svg is one of its files, and no carried sheet names it']);
            // And a harness sheet folded into the entry CSS is not the harness's own file.
            const [entryPath] = [...entryCss(base)];
            assert.ok(entryPath !== undefined && base.has(entryPath), 'the preview dist has an entry CSS');
            const entry = [entryPath, base.get(entryPath)];
            const folded = new Map(base).set(entry[0], Buffer.concat([entry[1], Buffer.from('.t-workshop{--look-sheet:t-workshop}')]));
            assert.deepEqual(check(folded, HARNESS_LOOK_CLASSES), [`t-workshop: a harness look's sheet in the entry CSS (${entry[0]})`]);
            // A harness page's own stylesheet (the showroom's chrome) is its
            // page's entry CSS in a harness build, and a stray in a deploy build.
            const page = new Map(base)
                .set('layout/gallery.html', Buffer.from('<!doctype html><link rel="stylesheet" crossorigin href="/assets/gallery-test.css">'))
                .set('assets/gallery-test.css', Buffer.from('.g-row{display:flex}'));
            assert.deepEqual(check(page, HARNESS_LOOK_CLASSES), []);
            assert.deepEqual(check(page, []), ["assets/gallery-test.css: a built stylesheet outside the entry CSS that is no carried look's sheet"]);
        });

        /**
         * The 8b2 critic's item 7: a carried sheet's every target — a
         * `url()` or an `image-set()` entry — is one of the look's own
         * files, so a stray target the lint missed is red; a private file no
         * carried sheet names is red; a built stylesheet beside the entry CSS
         * that is no look's is red; and a look the build does not carry is
         * matched by its files and its module entry, never by its class
         * appearing anywhere.
         */
        it('holds every target to the look’s own files, and nothing of a private look beside them', () => {
            const shipped = facts.shippedClasses;
            const base = distFiles(previewDist);
            const [sheetPath, sheetBytes] = [...base].find(
                ([path, bytes]) => path.endsWith('.css') && lookSheetNames(bytes.toString('utf8')).includes('t-fixture-private'),
            );
            const ground = Buffer.from(sanitizeSvg(readFileSync(join(ROOT, FIXTURE_LOOKS_DIR, 'fixture/art/ground.svg'), 'utf8')).svg);
            const look = { cls: 't-fixture-private', slug: 'fixture', id: 252, og: FIXTURE_OG, art: [{ name: 'ground.svg', bytes: ground }], named: new Set(['ground.svg']) };
            const check = (files, over = {}) => distLooksProblems({ files, shippedClasses: shipped, included: [look], excluded: [], ...over });
            const decor = [...base.keys()].find((path) => /^assets\/rain-near-.*\.svg$/.test(path));
            assert.ok(decor !== undefined, 'a shipped decoration is in the build to stray to');
            // A stray target, by url() and by image-set().
            const stray = new Map(base).set(sheetPath, Buffer.from(`${sheetBytes}.x{background:url(/${decor})}`));
            assert.ok(check(stray).some((p) => p.includes(`its sheet names /${decor}, which is none of the look's own files`)), check(stray).join('\n'));
            const set = new Map(base).set(sheetPath, Buffer.from(`${sheetBytes}.x{background-image:image-set("/${decor}" 1x)}`));
            assert.ok(check(set).some((p) => p.includes(`its sheet names /${decor}, which is none of the look's own files`)), check(set).join('\n'));
            // A piece of its art no carried sheet names.
            const loose = new Map(base).set('assets/loose.svg', ground);
            assert.ok(check(loose).some((p) => p === 'fixture: assets/loose.svg is one of its files, and no carried sheet names it'), check(loose).join('\n'));
            // A built stylesheet that is no look's.
            const plain = new Map(base).set('assets/extra.css', Buffer.from('.a{color:red}'));
            assert.ok(check(plain).some((p) => p.startsWith('assets/extra.css: a built stylesheet')), check(plain).join('\n'));
            // A public file that merely names a class the index holds is not the look.
            const named = new Map(distFiles(publicDist)).set('assets/sticky.js', Buffer.from('const STICKY = ["t-fixture-private"];'));
            assert.deepEqual(distLooksProblems({ files: named, shippedClasses: shipped, included: [], excluded: [look] }), []);
            // The art named by image-set() in a source sheet counts as named.
            assert.deepEqual([...artNamedBy('.x{background-image:image-set("art/a.svg" 1x, url(./art/b.svg) 2x)}')].sort(), ['a.svg', 'b.svg']);
        });

        it('fails the build that wrote a dist its selection does not hold, and leaves nothing written', () => {
            // The plugin runs the check itself on every build that selected
            // anything and wrote to the disk (the critic's item 7a): planted
            // here over the public build's dist, under a preview selection.
            inOwnTmpdir((own) => {
                const plugin = privateLooksPlugin({ facts, validateLook, vars, env: PREVIEW });
                plugin.configResolved({ root: ROOT, build: { outDir: publicDist, write: true } });
                const writes = [];
                const write = process.stderr.write;
                process.stderr.write = (chunk) => writes.push(String(chunk)) > 0;
                try {
                    plugin.buildStart();
                } finally {
                    process.stderr.write = write;
                }
                assert.ok(writes.includes(`${fixtureCarriesLine()}\n`), writes.join(''));
                assert.ok(materialisedIn(own).length > 0, 'the build wrote its files to the temporary directory');
                // Rollup's `writeBundle`: the dist is on the disk, the one state the check runs in.
                plugin.writeBundle();
                assert.throws(() => plugin.closeBundle(), /does not hold what its selection carries:\n {2}- fixture: the build carries it, and 0 files name its sheet/);
                assert.deepEqual(materialisedIn(own), [], 'and removed them, failing or not');
            });
        });

        it('says on stderr which looks a build carries, and says nothing when it carries none', () => {
            const out = build(tempDir('dist-say'), PREVIEW);
            assert.equal(out.status, 0, out.stderr);
            assert.ok(out.stderr.split('\n').includes(fixtureCarriesLine()), out.stderr);
            const quiet = build(tempDir('dist-quiet'), PRODUCTION);
            assert.equal(quiet.status, 0, quiet.stderr);
            assert.doesNotMatch(quiet.stderr, /private looks/);
        });
    });

    describe('the-served-sheet-carries-the-copyright-line', () => {
        /**
         * PLAN § Decided, "Look files that are not MIT…" (owner, 2026-10-07):
         * every carried look's served sheet opens with the copyright line,
         * `LOOK_COPYRIGHT_LINE`. Vite drops a `/*!` comment when it minifies
         * CSS (its resolved `esbuild.legalComments` is `none`), so the build
         * puts the line back at the head of each carried look's emitted sheet
         * (`stampCarriedSheets`, the plugin's `generateBundle`) — once, never
         * doubled, the rest of the sheet and every other file untouched — and
         * the dist check holds it there (`distLooksProblems`). Never required
         * of a source sheet: the tracked fixture carries none, and a source
         * that opens with it (the canary's) is served with it once. Builds:
         * the parent's public and fixture builds, one planted repository's,
         * and the run's own selection when it names one. Red: the stamp
         * taken out of `generateBundle` (every build carrying a look then
         * fails its own dist check), and the dist check's two rules taken out
         * (the plants below go green where they must not).
         */
        const carriedSheets = (dir) =>
            [...distFiles(dir)].filter(
                ([path, bytes]) => path.endsWith('.css') && lookSheetNames(bytes.toString('utf8')).some((cls) => !facts.shippedClasses.includes(cls)),
            );
        /** `text` opens with the line and a newline, carries it once, and the rest is a look sheet with no line in it. */
        const opensOnce = (path, text, cls) => {
            assert.ok(text.startsWith(`${LOOK_COPYRIGHT_LINE}\n`), `${path} opens with ${JSON.stringify(text.slice(0, 48))}`);
            assert.equal(copyrightLines(text), 1, `${path} carries the line once`);
            const rest = text.slice(LOOK_COPYRIGHT_LINE.length + 1);
            assert.ok(rest.startsWith(`.${cls}{`), `${path}'s rest is the minified sheet, from its naming rule: ${JSON.stringify(rest.slice(0, 48))}`);
        };

        after(removePlants);
        let plantedDist;
        before(() => {
            // The canary's shape: a source sheet that already opens with the line.
            const repo = plantLooks((path, text) => (path === 'fixture/sheet.css' ? `${LOOK_COPYRIGHT_LINE}\n${text}` : text));
            plantedDist = tempDir('dist-copyright');
            const { status, stderr } = build(plantedDist, repo.selection);
            assert.equal(status, 0, stderr);
        });

        it('is the line the plan names, put at the head once and never doubled', () => {
            // Pinned by value: the one home every reader takes it from.
            assert.equal(LOOK_COPYRIGHT_LINE, '/*! © 2026 tuannato (stall.cash) */');
            const sheet = '.t-a{--look-sheet: t-a}';
            const want = `${LOOK_COPYRIGHT_LINE}\n${sheet}`;
            assert.equal(withCopyrightLine(sheet), want);
            // A minifier that kept the line (esbuild's own default) emits it with no newline.
            assert.equal(withCopyrightLine(`${LOOK_COPYRIGHT_LINE}${sheet}`), want);
            assert.equal(withCopyrightLine(`${LOOK_COPYRIGHT_LINE}\n${sheet}`), want);
            assert.equal(withCopyrightLine(withCopyrightLine(sheet)), want);
            // The rest of the sheet is never edited: a line elsewhere stays, for the dist check to refuse.
            assert.equal(copyrightLines(withCopyrightLine(`${sheet}${LOOK_COPYRIGHT_LINE}`)), 2);
        });

        it('stamps the one asset that names each carried look, and nothing else', () => {
            // Found by the key the dist check reads (`--look-sheet`), never by a path:
            // the sheet's `originalFileNames` are not compared (CRITIC-STEP-8C1B item 2).
            const entries = [{ id: 4, sheetClass: 't-a', sheetPath: '/nowhere/sheet.css', lookText: '{}' }];
            const bundle = () => ({
                'assets/sheet-x.css': { type: 'asset', fileName: 'assets/sheet-x.css', source: '@keyframes a{0%{opacity:1}}.t-a{--look-sheet: t-a}', originalFileNames: [] },
                'assets/sheet-v.css': { type: 'asset', fileName: 'assets/sheet-v.css', source: '.t-b{--look-sheet: t-b}', originalFileNames: ['/nowhere/sheet.css'] },
                'assets/index-y.css': { type: 'asset', fileName: 'assets/index-y.css', source: '.a{}', originalFileNames: [] },
                'assets/index-z.js': { type: 'chunk', fileName: 'assets/index-z.js', code: 'const a = "--look-sheet: t-a"' },
            });
            const one = bundle();
            assert.deepEqual(stampCarriedSheets(one, entries), ['assets/sheet-x.css']);
            assert.equal(one['assets/sheet-x.css'].source, `${LOOK_COPYRIGHT_LINE}\n@keyframes a{0%{opacity:1}}.t-a{--look-sheet: t-a}`);
            for (const name of ['assets/sheet-v.css', 'assets/index-y.css', 'assets/index-z.js']) {
                assert.deepEqual(one[name], bundle()[name], name);
            }
            // A sheet given as bytes is read as UTF-8.
            const bytes = bundle();
            bytes['assets/sheet-x.css'].source = new TextEncoder().encode('.t-a{--look-sheet:t-a}');
            stampCarriedSheets(bytes, entries);
            assert.equal(bytes['assets/sheet-x.css'].source, `${LOOK_COPYRIGHT_LINE}\n.t-a{--look-sheet:t-a}`);
            // No entry, nothing touched: the public build's road.
            const none = bundle();
            assert.deepEqual(stampCarriedSheets(none, []), []);
            assert.deepEqual(none, bundle());
            // A carried look named by no asset, or by two, fails the build.
            const lost = bundle();
            delete lost['assets/sheet-x.css'];
            assert.throws(() => stampCarriedSheets(lost, entries), /0 emitted stylesheets name t-a as their look \(--look-sheet\), where one does/);
            const twice = bundle();
            twice['assets/sheet-w.css'] = { ...twice['assets/sheet-x.css'], fileName: 'assets/sheet-w.css' };
            assert.throws(() => stampCarriedSheets(twice, entries), /2 emitted stylesheets name t-a as their look/);
        });

        it('opens the tracked fixture’s served sheet with it, and leaves every other file as the public build has it', () => {
            // The source carries none: the line is never required of it.
            const source = execFileSync('git', ['show', `HEAD:${FIXTURE_LOOKS_DIR}/fixture/sheet.css`], { cwd: ROOT, encoding: 'utf8' });
            assert.equal(copyrightLines(source), 0);
            const sheets = carriedSheets(previewDist);
            assert.equal(sheets.length, 1);
            const [[sheetPath, sheetBytes]] = sheets;
            opensOnce(sheetPath, sheetBytes.toString('utf8'), 't-fixture-private');
            const preview = distFiles(previewDist);
            const shipped = distFiles(publicDist);
            for (const [path, bytes] of preview) {
                if (path !== sheetPath) {
                    assert.equal(copyrightLines(bytes.toString('utf8')), 0, `${path} carries the line`);
                }
            }
            // The entry CSS and the public documents' sheets: the public build's bytes.
            for (const [path, bytes] of shipped) {
                assert.equal(copyrightLines(bytes.toString('utf8')), 0, `the public build's ${path} carries the line`);
                if (path.endsWith('.css')) {
                    assert.ok(preview.get(path)?.equals(bytes), `${path} is not the public build's`);
                }
            }
        });

        it('serves it once from a source sheet that already opens with it', () => {
            const sheets = carriedSheets(plantedDist);
            assert.equal(sheets.length, 1);
            const [[path, bytes]] = sheets;
            opensOnce(path, bytes.toString('utf8'), PLANTED_CLASS);
        });

        it(
            'serves it once on every look the run’s own selection carries',
            { skip: NO_RUN_SELECTION_SKIP },
            async () => {
                assert.ok(runSelection !== undefined, `${REQUIRED_ENV} is set and this run names no private-look selection`);
                const selection = Object.fromEntries(LOOKS_ENV.filter((name) => process.env[name] !== undefined).map((name) => [name, process.env[name]]));
                const dir = tempDir('dist-selected');
                const { status, stderr } = build(dir, selection);
                assert.equal(status, 0, stderr);
                // The looks the selection carries, from its own index — not read off the sheets.
                const { index } = selectedIndex({ root: ROOT, selection: runSelection, facts });
                const classes = includedEntries(index, runSelection.target, facts).map((entry) => entry.cls);
                // Step 9a-1: a production selection carries exactly the released looks, and before a release that is none — then the build is the public build, and no sheet is carried. A preview names its looks, and a selection that carries none at preview is a mistake.
                assert.ok(
                    classes.length > 0 || (runSelection.target === 'production' && facts.released.length === 0),
                    `the selection (${JSON.stringify(runSelection)}) carries no look at ${runSelection.target}`,
                );
                const sheets = carriedSheets(dir);
                assert.deepEqual(sheets.flatMap(([, bytes]) => lookSheetNames(bytes.toString('utf8'))).sort(), [...classes].sort());
                for (const [path, bytes] of sheets) {
                    const text = bytes.toString('utf8');
                    // No order is assumed past the line: a look may open with @font-face or @keyframes.
                    assert.ok(text.startsWith(`${LOOK_COPYRIGHT_LINE}\n`), `${path} opens with ${JSON.stringify(text.slice(0, 48))}`);
                    const rest = text.slice(LOOK_COPYRIGHT_LINE.length + 1);
                    assert.equal(copyrightLines(rest), 0, `${path} carries a second line`);
                    assert.equal(lookSheetNames(rest).filter((cls) => classes.includes(cls)).length, 1, `${path}'s rest names its look`);
                }
                assert.deepEqual(await checkDist({ dir, env: selection }), []);
                process.stdout.write(`copyright line: ${sheets.map(([path]) => path).join(', ')} under ${JSON.stringify(runSelection.target)} ${stderr.trim()}\n`);
            },
        );

        it('the-dist-check-holds-the-copyright-line', () => {
            const base = distFiles(previewDist);
            const [[sheetPath, sheetBytes]] = carriedSheets(previewDist);
            const look = { cls: 't-fixture-private', slug: 'fixture', id: 252, og: FIXTURE_OG, art: [], named: new Set() };
            // Art held aside: what this case reads is the line alone.
            const check = (files) =>
                distLooksProblems({ files, shippedClasses: facts.shippedClasses, included: [look], excluded: [] }).filter((p) => /copyright line/.test(p));
            assert.deepEqual(check(base), []);
            const served = sheetBytes.toString('utf8');
            const rest = served.slice(LOOK_COPYRIGHT_LINE.length + 1);
            const opens = `fixture: its sheet (${sheetPath}) does not open with the copyright line ${LOOK_COPYRIGHT_LINE}`;
            const twice = (n) => `fixture: its sheet (${sheetPath}) carries the copyright line ${n} times, where it carries it once`;
            // Stripped.
            assert.deepEqual(check(new Map(base).set(sheetPath, Buffer.from(rest))), [opens]);
            // Doubled at the head, and carried again at the foot.
            assert.deepEqual(check(new Map(base).set(sheetPath, Buffer.from(`${LOOK_COPYRIGHT_LINE}\n${served}`))), [twice(2)]);
            assert.deepEqual(check(new Map(base).set(sheetPath, Buffer.from(`${served}${LOOK_COPYRIGHT_LINE}`))), [twice(2)]);
            // Not at the head: the line with no newline after it, or after the sheet's first rule.
            assert.deepEqual(check(new Map(base).set(sheetPath, Buffer.from(`${LOOK_COPYRIGHT_LINE}${rest}`))), [opens]);
            assert.deepEqual(check(new Map(base).set(sheetPath, Buffer.from(`${rest}\n${LOOK_COPYRIGHT_LINE}`))), [opens]);
            // On any other stylesheet: the entry CSS, a public document's.
            const [entryPath] = [...entryCss(base)];
            const onEntry = new Map(base).set(entryPath, Buffer.concat([Buffer.from(`${LOOK_COPYRIGHT_LINE}\n`), base.get(entryPath)]));
            assert.deepEqual(check(onEntry), [`${entryPath}: carries the copyright line ${LOOK_COPYRIGHT_LINE}, which only a carried look's sheet carries`]);
            const onDocument = new Map(base).set('404.css', Buffer.from(`${LOOK_COPYRIGHT_LINE}\n${base.get('404.css')}`));
            assert.deepEqual(check(onDocument), [`404.css: carries the copyright line ${LOOK_COPYRIGHT_LINE}, which only a carried look's sheet carries`]);
            // Restored: green again.
            assert.deepEqual(check(new Map(base).set(sheetPath, Buffer.from(served))), []);
        });
    });
});

describe('a-build-whose-stamp-fails-says-why', () => {
    /**
     * CRITIC-STEP-8C1B item 1: the stamp throws in `generateBundle`, after
     * the build phase, where Rollup calls no hook with the error; Vite's
     * `finally` then closes the bundle, and a `closeBundle` that checked the
     * dist would check the `public/` copy Vite left in an `outDir` it never
     * wrote, and throw its own complaint ("no index.html: this is not a built
     * dist", …) in place of the stamp's. `closeBundle` checks only a dist
     * `writeBundle` saw written, so the error the build ends with is the
     * stamp's own sentence — and so for any error thrown after the build
     * phase. Driven through the plugin's hooks, and on a real build whose
     * emitted sheet a planted plugin strips of its `--look-sheet` (so the
     * stamp finds no sheet naming the look). Red: `closeBundle` checking
     * whatever `writeBundle` said.
     */
    const STAMP_FAILS = /0 emitted stylesheets name t-fixture-private as their look \(--look-sheet\), where one does/;

    it('ends a hook-driven build with the stamp’s own sentence, and leaves nothing written', () => {
        const outDir = tempDir('dist-stamp-fails');
        inOwnTmpdir((own) => {
            const plugin = privateLooksPlugin({ facts, validateLook, vars, env: PREVIEW });
            plugin.configResolved({ root: ROOT, build: { outDir, write: true } });
            const write = process.stderr.write;
            process.stderr.write = () => true;
            try {
                plugin.buildStart();
            } finally {
                process.stderr.write = write;
            }
            assert.ok(materialisedIn(own).length > 0, 'the build wrote its files to the temporary directory');
            // A bundle with no sheet naming the look: the stamp's refusal.
            assert.throws(() => plugin.generateBundle.handler({}, {}), STAMP_FAILS);
            // What Vite's `finally` does next: close the bundle. No dist was written, so no check, no second error.
            assert.doesNotThrow(() => plugin.closeBundle());
            assert.deepEqual(materialisedIn(own), [], 'and removed them');
        });
    });

    it('ends a real build with the stamp’s own sentence, never the dist check’s', () => {
        const outDir = tempDir('dist-stamp-fails-real');
        const env = { ...process.env, ...PREVIEW, STALL_TEST_OUT_DIR: outDir };
        for (const name of ['VITEST', ...LOOKS_ENV]) {
            if (!(name in PREVIEW)) {
                delete env[name];
            }
        }
        // This checkout's config, as `vite build` reads it, and one planted
        // plugin whose normal-order `generateBundle` (before the stamp's
        // post-order one) takes the look's name off its emitted sheet.
        const driver = `
            const { build } = await import('vite');
            const strip = {
                name: 'plant-strip-look-sheet',
                generateBundle(_options, bundle) {
                    for (const file of Object.values(bundle)) {
                        if (file.type === 'asset' && file.fileName.endsWith('.css') && typeof file.source === 'string') {
                            file.source = file.source.replace(/--look-sheet\\s*:\\s*t-fixture-private/g, '--plant: t-fixture-private');
                        }
                    }
                },
            };
            try {
                await build({ configFile: 'vite.config.ts', logLevel: 'silent', build: { outDir: process.env.STALL_TEST_OUT_DIR, emptyOutDir: true }, plugins: [strip] });
                process.stdout.write('built\\n');
            } catch (error) {
                process.stderr.write('BUILD FAILED: ' + error.message + '\\n');
                process.exit(1);
            }
        `;
        const out = spawnSync(process.execPath, ['--input-type=module', '-e', driver], { cwd: ROOT, env, encoding: 'utf8' });
        assert.equal(out.status, 1, `${out.stdout}${out.stderr}`);
        assert.match(out.stderr, /BUILD FAILED: .*0 emitted stylesheets name t-fixture-private as their look/, out.stderr);
        assert.doesNotMatch(out.stderr, /does not hold what its selection carries|no index\.html/, out.stderr);
    });
});
