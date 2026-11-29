// @vitest-environment happy-dom
import { encodeCashAddress } from 'ecashaddrjs';
import { shaRmd160, toHex } from 'ecash-lib';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { stallPath } from './domain/route';
import type { StallView, TokenMeta } from './domain/state';
import { assetRefs, entryScript, runningEntry } from './net/buildCheck';

/*
 * The new-build check for the screens nobody reloads (step 9a-2; PLAN §5
 * and §13). In its OWN file for the shop-window tests' reason: three `boot()`
 * calls under fake timers leave a context the neighbours share.
 *
 * `fetch` is stubbed itself (a real one reaches the no-network guard) and
 * `location.reload` is a spy: nothing here reaches a network or a page.
 */
vi.mock('./net', async (importOriginal) => {
    const real = await importOriginal<typeof import('./net')>();
    return {
        ...real,
        createChronik: () => ({}) as never,
        agoraOfferReader: () => ({}) as never,
        loadOffers: async () => ({ kind: 'empty' as const }),
    };
});

vi.mock('./net/live', async (importOriginal) => {
    const real = await importOriginal<typeof import('./net/live')>();
    return {
        ...real,
        watchStall: () => ({ close: () => undefined, pause: () => undefined, resume: () => undefined }),
    };
});

const { boot: bootApp, BUILD_CHECK_BEATS, BUILD_CHECK_MS, WINDOW_BEAT_MS, WINDOW_CARD_MS } = await import('./app');

const running: Array<() => void> = [];
/** The page is a built one: its entry script is the real shape `/assets/index-<hash>.js`, running build A. */
const RUNNING_A = 'https://stall.example/assets/index-A.js';
function boot(root: HTMLElement, load: Parameters<typeof bootApp>[1], options: Parameters<typeof bootApp>[2] = { entryUrl: RUNNING_A }): () => void {
    const stop = bootApp(root, load, options);
    running.push(stop);
    return stop;
}

const PK_BYTES = (() => {
    const bytes = new Uint8Array(33);
    bytes[0] = 2;
    bytes.fill(0x11, 1);
    return bytes;
})();
const PK = toHex(PK_BYTES);
const ADDR = encodeCashAddress('ecash', 'p2pkh', shaRmd160(PK_BYTES));
const TOKEN = 'ab'.repeat(32);
const SECOND = TOKEN.slice(0, 62) + 'ff';
const OFFER = {
    outpoint: { txid: 'de'.repeat(32), outIdx: 1 },
    tokenId: TOKEN,
    atoms: 12n,
    variant: 'PARTIAL' as const,
    askedSats: 120_000n,
    askedAtoms: 1n,
};
const META: TokenMeta = { tokenId: TOKEN, name: 'Ripe Beans', ticker: 'RB', decimals: 0 };
const OFFERS = [OFFER, { ...OFFER, outpoint: { txid: 'ab'.repeat(32), outIdx: 0 }, tokenId: SECOND }];
const TOKENS = new Map<string, TokenMeta>([
    [TOKEN, META],
    [SECOND, { ...META, tokenId: SECOND, name: 'Second Thing', ticker: 'ST' }],
]);

const wallState = (mode: 'cycle' | 'browse') => ({
    view: {
        route: { kind: 'pubkey' as const, pubkeyHex: PK, address: ADDR },
        fetch: { kind: 'offers' as const, offers: OFFERS },
        overlay: { kind: 'idle' as const },
        address: ADDR,
        stallName: 'Riverside Goods',
        tokens: TOKENS,
        window: { show: 'listings' as const, mode, payCode: true, turn: 'none' as const, touch: false as const },
    } as unknown as StallView,
    offers: OFFERS,
});

const overlayState = (preset: 'corner' | 'rail' | 'ticker', fetchKind: 'offers' | 'empty' = 'offers', route: 'pubkey' | 'invalid' = 'pubkey') => ({
    view: {
        route: route === 'invalid' ? { kind: 'invalid' as const, raw: 'x' } : { kind: 'pubkey' as const, pubkeyHex: PK, address: ADDR },
        fetch: fetchKind === 'empty' ? { kind: 'empty' as const } : { kind: 'offers' as const, offers: OFFERS },
        overlay: { kind: 'idle' as const },
        address: ADDR,
        stallName: 'Riverside Goods',
        tokens: TOKENS,
        broadcast: { preset, mode: 'fixed', transparent: false, cards: 'listings', side: 'right', edge: 'bottom' },
    } as unknown as StallView,
    offers: OFFERS,
});

/** The document of build `x`, shaped as `pnpm build` writes it (module script, stylesheet, comments, a preconnect). */
const page = (x: string): string =>
    `<!doctype html><html><head><!-- <script src="/assets/in-a-comment.js"></script> -->
    <link rel="preconnect" href="https://icons.example" />
    <script type="module" crossorigin src="/assets/index-${x}.js"></script>
    <link rel="stylesheet" crossorigin href="/assets/index-${x}.css">
    </head><body><div id="app"></div></body></html>`;

type Plan = {
    /** What `/` answers: a build letter, or a failure. */
    root: string | 'reject' | 'status-500' | 'junk' | 'hang' | 'hang-body';
    /** What each `/assets/` file answers. */
    assets: 'ok' | 'missing' | 'html' | 'reject';
};

describe('the-new-build-check', () => {
    let plan: Plan;
    let calls: Array<{ url: string; init?: RequestInit }>;
    let reload: ReturnType<typeof vi.fn>;
    /** While set, every `/assets/` answer waits for it: a check held in flight. */
    let hold: Promise<void> | undefined;

    const stub = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
        const url = String(input);
        calls.push({ url, init });
        if (url === '/') {
            if (plan.root === 'reject') throw new TypeError('network down');
            if (plan.root === 'hang-body') {
                // Headers arrive, the body never ends (it errors only when the request is aborted).
                const body = new ReadableStream({ start: (controller) => init?.signal?.addEventListener('abort', () => controller.error(new Error('aborted'))) });
                return new Response(body, { status: 200, headers: { 'content-type': 'text/html' } });
            }
            if (plan.root === 'hang') {
                return new Promise<Response>((_, fail) => init?.signal?.addEventListener('abort', () => fail(new Error('aborted'))));
            }
            if (plan.root === 'status-500') return new Response('oops', { status: 500, headers: { 'content-type': 'text/html' } });
            if (plan.root === 'junk') return new Response('<html>not our page</html>', { status: 200, headers: { 'content-type': 'text/html' } });
            return new Response(page(plan.root), { status: 200, headers: { 'content-type': 'text/html' } });
        }
        if (url.startsWith('/assets/')) {
            if (hold !== undefined) await hold;
            if (plan.assets === 'reject') throw new TypeError('network down');
            if (plan.assets === 'missing') return new Response('nope', { status: 404, headers: { 'content-type': 'text/html' } });
            if (plan.assets === 'html') return new Response('<html></html>', { status: 200, headers: { 'content-type': 'text/html' } });
            return new Response('x', { status: 200, headers: { 'content-type': url.endsWith('.css') ? 'text/css' : 'text/javascript' } });
        }
        return new Response('', { status: 599 });
    };
    const rootChecks = (): number => calls.filter((call) => call.url === '/').length;

    beforeEach(() => {
        plan = { root: 'A', assets: 'ok' };
        calls = [];
        reload = vi.fn();
        vi.stubGlobal('fetch', stub);
        vi.spyOn(window.location, 'reload').mockImplementation(reload as never);
    });
    afterEach(() => {
        for (const stop of running.splice(0)) {
            stop();
        }
        vi.useRealTimers();
        vi.unstubAllGlobals();
        vi.restoreAllMocks();
        delete (document.documentElement as { outerHTML?: string }).outerHTML;
        hold = undefined;
    });

    const wall = async (mode: 'cycle' | 'browse' = 'cycle', search = ''): Promise<HTMLElement> => {
        vi.useFakeTimers();
        window.history.replaceState(null, '', `${stallPath(ADDR)}?view=window&mode=${mode}${search}`);
        const root = document.createElement('div');
        boot(root, async () => wallState(mode));
        await vi.advanceTimersByTimeAsync(0);
        return root;
    };
    const at = async (ms: number): Promise<void> => {
        await vi.advanceTimersByTimeAsync(ms);
    };

    it('keeps its pace: ten heartbeats, about ten minutes', () => {
        expect(BUILD_CHECK_BEATS).toBe(10);
        expect(WINDOW_BEAT_MS).toBe(60_000);
        expect(BUILD_CHECK_MS).toBe(600_000);
    });

    it('reads every /assets/ reference of the built document, and nothing else', () => {
        expect(assetRefs(page('A'))).toEqual(['/assets/index-A.css', '/assets/index-A.js']);
        expect(assetRefs('<link rel="icon" href="/favicon.ico"><script src="https://x.example/assets/a.js"></script><img src="/assets/a.png">')).toEqual([]);
        expect(assetRefs('<link rel="modulepreload" href="/assets/chunk-1.js?x=1"><script src=/assets/a.js></script>')).toEqual(['/assets/a.js', '/assets/chunk-1.js']);
    });

    it('an-unattended-screen-reloads-only-onto-a-new-build', async () => {
        await wall('cycle');
        plan.root = 'A';
        await at(BUILD_CHECK_MS * 2 + WINDOW_CARD_MS);
        expect(rootChecks(), 'it asked, twice').toBeGreaterThanOrEqual(2);
        expect(reload, 'the same build: nothing to reload onto').not.toHaveBeenCalled();
        expect(calls.some((call) => call.url.startsWith('/assets/')), 'and nothing was prefetched').toBe(false);

        plan.root = 'B';
        const sees = rootChecks();
        await at(BUILD_CHECK_MS);
        expect(rootChecks()).toBeGreaterThan(sees);
        expect(reload, 'one sighting is not enough').not.toHaveBeenCalled();
        await at(BUILD_CHECK_MS + WINDOW_CARD_MS);
        expect(reload, 'the same new set on two checks in a row').toHaveBeenCalledTimes(1);
        const asked = calls.filter((call) => call.url.startsWith('/assets/')).map((call) => call.url);
        expect(new Set(asked), 'each new reference was fetched first, the stylesheet too').toEqual(new Set(['/assets/index-B.js', '/assets/index-B.css']));
        const check = calls.find((call) => call.url === '/');
        expect(check?.init?.cache, 'the document is never read from the cache').toBe('no-store');
    });

    it('a-rollback-between-two-sightings-never-reloads', async () => {
        await wall('cycle');
        const seen: string[] = ['B', 'A', 'B'];
        for (const build of seen) {
            plan.root = build;
            await at(BUILD_CHECK_MS);
        }
        await at(WINDOW_CARD_MS * 2);
        expect(reload, 'B, then the old build again, then B: one sighting each time').not.toHaveBeenCalled();
        plan.root = 'B';
        await at(BUILD_CHECK_MS + WINDOW_CARD_MS);
        expect(reload, 'B twice in a row after the rollback').toHaveBeenCalledTimes(1);
    });

    it('an-unreachable-origin-never-reloads-the-screen', async () => {
        await wall('cycle');
        for (const failure of ['reject', 'status-500', 'junk'] as const) {
            plan.root = failure;
            await at(BUILD_CHECK_MS * 3);
        }
        expect(rootChecks(), 'it kept asking').toBeGreaterThanOrEqual(9);
        expect(reload).not.toHaveBeenCalled();
        // A failure between two sightings is no news: it changes nothing.
        plan.root = 'B';
        await at(BUILD_CHECK_MS);
        plan.root = 'reject';
        await at(BUILD_CHECK_MS);
        expect(reload).not.toHaveBeenCalled();
        plan.root = 'B';
        await at(BUILD_CHECK_MS + WINDOW_CARD_MS);
        expect(reload, 'the candidate survived the outage').toHaveBeenCalledTimes(1);
    });

    it('a-screen-never-reloads-onto-assets-the-edge-cannot-serve', async () => {
        await wall('cycle');
        plan.root = 'B';
        for (const bad of ['missing', 'html', 'reject'] as const) {
            plan.assets = bad;
            await at(BUILD_CHECK_MS * 3);
            expect(reload, `assets answering "${bad}"`).not.toHaveBeenCalled();
        }
        expect(calls.some((call) => call.url === '/assets/index-B.css'), 'it did try the new stylesheet').toBe(true);
        plan.assets = 'ok';
        await at(BUILD_CHECK_MS + WINDOW_CARD_MS);
        expect(reload, 'once the edge serves them').toHaveBeenCalledTimes(1);
    });

    it('a-reload-waits-for-the-card-change-and-never-under-a-customer', async () => {
        await wall('cycle');
        plan.root = 'B';
        // A customer touches the screen ten seconds before the confirming check (the 20th beat, 1,200 s).
        await at(BUILD_CHECK_MS * 2 - 10_000);
        document.dispatchEvent(new Event('pointerdown'));
        await at(11_000);
        expect(reload, 'the build is confirmed, and a customer is at the screen').not.toHaveBeenCalled();
        // The 45 s of quiet end at 1,235 s; the cards turn at multiples of 20 s.
        await at(37_000);
        expect(reload, 'quiet again, but a reload waits for the card change').not.toHaveBeenCalled();
        await at(3_000);
        expect(reload, 'and lands at the card change at 1,240 s').toHaveBeenCalledTimes(1);
    });

    it('a-touch-wall-with-a-selection-is-never-reloaded-under-it', async () => {
        const quoteToken = 'cd'.repeat(32);
        vi.useFakeTimers();
        window.history.replaceState(null, '', `${stallPath(PK)}?view=window&mode=browse&show=quotes&touch=on`);
        const state = {
            view: {
                ...wallState('browse').view,
                tokens: new Map([
                    [TOKEN, META],
                    [quoteToken, { tokenId: quoteToken, name: 'Roasted Beans', ticker: 'RB', decimals: 0, tokenType: { protocol: 'SLP', type: 'SLP_TOKEN_TYPE_FUNGIBLE' } } as unknown as TokenMeta],
                ]),
                prices: new Map([[quoteToken, { code: 'xec', exponent: 2, amount: 500_000n }]]),
                window: { show: 'quotes' as const, mode: 'browse' as const, payCode: true, turn: 'none' as const, touch: true },
            } as unknown as StallView,
            offers: OFFERS,
            pubkeyHex: PK,
        };
        const root = document.createElement('div');
        boot(root, async () => state as never);
        await vi.advanceTimersByTimeAsync(0);
        (root.querySelector('[data-role="window-step-more"]') as HTMLButtonElement | null)?.click();
        await vi.advanceTimersByTimeAsync(0);
        expect(root.querySelector('[data-role="selection-total"]'), 'a customer has chosen something').not.toBeNull();
        plan.root = 'B';
        await at(BUILD_CHECK_MS * 4);
        expect(reload, 'a selection stands: this build stays').not.toHaveBeenCalled();
        (root.querySelector('[data-role="window-clear"]') as HTMLButtonElement | null)?.click();
        await at(10_000);
        expect(reload, 'Browse has no card change: it lands once nothing is chosen').toHaveBeenCalledTimes(1);
    });

    it('an-overlay-checks-on-its-own-timer-and-the-teardown-clears-it', async () => {
        vi.useFakeTimers();
        window.history.replaceState(null, '', `${stallPath(ADDR)}?view=broadcast&preset=corner&mode=fixed`);
        const root = document.createElement('div');
        const stop = boot(root, async () => overlayState('corner'));
        await vi.advanceTimersByTimeAsync(0);
        plan.root = 'B';
        await at(BUILD_CHECK_MS * 2 + 10_000);
        expect(reload, 'the stream overlay follows a new build too').toHaveBeenCalledTimes(1);

        // A rail overlay has no card change: it lands at once. And the teardown stops it all.
        reload.mockClear();
        stop();
        calls.length = 0;
        await at(BUILD_CHECK_MS * 5);
        expect(rootChecks(), 'a stopped app asks nothing').toBe(0);
        expect(reload).not.toHaveBeenCalled();
    });

    it('a-pending-reload-is-dropped-with-the-app', async () => {
        vi.useFakeTimers();
        window.history.replaceState(null, '', `${stallPath(ADDR)}?view=broadcast&preset=rail`);
        const root = document.createElement('div');
        const stop = boot(root, async () => overlayState('rail'));
        await vi.advanceTimersByTimeAsync(0);
        plan.root = 'B';
        await at(BUILD_CHECK_MS);
        // Held: the second check is about to land; stop before it does.
        stop();
        await at(BUILD_CHECK_MS * 3);
        expect(reload).not.toHaveBeenCalled();
    });

    it('an-ordinary-stall-never-checks-for-a-build', async () => {
        vi.useFakeTimers();
        for (const path of [`${stallPath(ADDR)}`, '/']) {
            window.history.replaceState(null, '', path);
            const root = document.createElement('div');
            const stop = boot(root, async () => ({
                view: (path === '/' ? { route: { kind: 'home' }, overlay: { kind: 'idle' }, tokens: new Map() } : { ...wallState('cycle').view, window: undefined }) as unknown as StallView,
                offers: [],
            }));
            await vi.advanceTimersByTimeAsync(0);
            plan.root = 'B';
            await at(BUILD_CHECK_MS * 4);
            stop();
        }
        // The ordinary stall has no `window` or `broadcast` option, so strip it as the URL would.
        expect(rootChecks(), 'no check on a stall or the door').toBe(0);
        expect(reload).not.toHaveBeenCalled();
    });

    it('a-ticker-with-nothing-to-wrap-still-follows-a-new-build', async () => {
        // An empty stall's ticker builds no ribbon, so no wrap ever comes: it lands by the poll.
        vi.useFakeTimers();
        window.history.replaceState(null, '', `${stallPath(ADDR)}?view=broadcast&preset=ticker`);
        const root = document.createElement('div');
        boot(root, async () => overlayState('ticker', 'empty'));
        await vi.advanceTimersByTimeAsync(0);
        plan.root = 'B';
        await at(BUILD_CHECK_MS * 2 + 10_000);
        expect(reload).toHaveBeenCalledTimes(1);
    });

    it('a-reload-decided-on-a-wall-never-lands-on-the-stall-left-for-it', async () => {
        vi.useFakeTimers();
        window.history.replaceState(null, '', `${stallPath(ADDR)}?view=window&mode=cycle`);
        const root = document.createElement('div');
        boot(root, async () => (location.search.includes('view=window') ? wallState('cycle') : { view: { ...wallState('cycle').view, window: undefined } as unknown as StallView, offers: OFFERS }));
        await vi.advanceTimersByTimeAsync(0);
        plan.root = 'B';
        await at(BUILD_CHECK_MS + 1_000); // first sighting
        let release: () => void = () => undefined;
        hold = new Promise<void>((resolve) => (release = resolve));
        await at(BUILD_CHECK_MS); // the confirming check starts and waits on its prefetch
        // The seller goes to the ordinary stall in this same document.
        window.history.pushState(null, '', stallPath(ADDR));
        window.dispatchEvent(new PopStateEvent('popstate'));
        await at(1_000);
        release();
        await at(WINDOW_CARD_MS + 60_000);
        expect(reload, 'the verdict was for a wall this page no longer is').not.toHaveBeenCalled();
    });

    it('an-overlay-over-an-unreadable-link-never-checks', async () => {
        vi.useFakeTimers();
        window.history.replaceState(null, '', `${stallPath(ADDR)}?view=broadcast&preset=corner`);
        const root = document.createElement('div');
        boot(root, async () => overlayState('corner', 'offers', 'invalid'));
        await vi.advanceTimersByTimeAsync(0);
        plan.root = 'B';
        await at(BUILD_CHECK_MS * 4);
        expect(rootChecks()).toBe(0);
        expect(reload).not.toHaveBeenCalled();
    });

    it('one-hung-request-never-ends-the-checks', async () => {
        await wall('cycle');
        plan.root = 'hang';
        await at(BUILD_CHECK_MS + 1_000); // a check hangs, then is aborted by its own deadline
        plan.root = 'B';
        await at(BUILD_CHECK_MS * 2.2);
        expect(reload, 'the checks after the hang still ran').toHaveBeenCalledTimes(1);
    });

    it('a-corner-verdict-lands-at-a-card-change-and-never-mid-card', async () => {
        vi.useFakeTimers();
        window.history.replaceState(null, '', `${stallPath(ADDR)}?view=broadcast&preset=corner&mode=fixed`);
        const root = document.createElement('div');
        boot(root, async () => overlayState('corner'));
        await vi.advanceTimersByTimeAsync(0);
        plan.root = 'B';
        await at(BUILD_CHECK_MS + 100);
        let release: () => void = () => undefined;
        hold = new Promise<void>((resolve) => (release = resolve));
        await at(BUILD_CHECK_MS - 100); // the confirming check is in flight
        await at(3_000);
        release();
        await at(1_000);
        expect(reload, 'mid-card: the cards turn every 8 s').not.toHaveBeenCalled();
        await at(8_000);
        expect(reload).toHaveBeenCalledTimes(1);
    });

    it('the-build-timers-leave-with-the-teardown', async () => {
        // Pin: timers the check owns (the overlay's, the poll's) are cleared by the teardown.
        vi.useFakeTimers();
        window.history.replaceState(null, '', `${stallPath(ADDR)}?view=broadcast&preset=rail`);
        const root = document.createElement('div');
        const stop = boot(root, async () => overlayState('rail'));
        await vi.advanceTimersByTimeAsync(0);
        stop();
        expect(vi.getTimerCount(), 'no timer of this app is left').toBe(0);
    });

    it('the-running-build-is-the-entry-scripts-own-url', () => {
        expect(runningEntry('https://stall.cash/assets/index-B1x-xZDt.js')).toBe('/assets/index-B1x-xZDt.js');
        expect(runningEntry('file:///work/src/app.ts'), 'vitest').toBeUndefined();
        expect(runningEntry('http://localhost:5173/src/app.ts'), 'a dev server').toBeUndefined();
        expect(runningEntry('not a url')).toBeUndefined();
        expect(entryScript(page('B'))).toBe('/assets/index-B.js');
        expect(entryScript('<script>1</script><link rel="stylesheet" href="/assets/a.css">')).toBeUndefined();
    });

    it('a-page-not-served-from-assets-asks-nothing', async () => {
        vi.useFakeTimers();
        window.history.replaceState(null, '', `${stallPath(ADDR)}?view=window&mode=cycle`);
        const root = document.createElement('div');
        boot(root, async () => wallState('cycle'), {}); // import.meta.url under vitest is a file URL
        await vi.advanceTimersByTimeAsync(0);
        plan.root = 'B';
        await at(BUILD_CHECK_MS * 4);
        expect(rootChecks()).toBe(0);
        expect(reload).not.toHaveBeenCalled();
    });

    it('a-screen-whose-first-read-is-already-new-still-follows-it', async () => {
        plan.root = 'B'; // deployed before the screen's first check
        await wall('cycle');
        await at(BUILD_CHECK_MS * 2 + WINDOW_CARD_MS);
        expect(reload).toHaveBeenCalledTimes(1);
    });

    it('a-failed-first-read-then-a-deploy-still-follows-it', async () => {
        plan.root = 'reject';
        await wall('cycle');
        await at(BUILD_CHECK_MS * 2);
        plan.root = 'B';
        await at(BUILD_CHECK_MS * 2 + WINDOW_CARD_MS);
        expect(reload).toHaveBeenCalledTimes(1);
    });

    it('a-body-that-never-ends-is-aborted-and-the-checks-go-on', async () => {
        await wall('cycle');
        plan.root = 'hang-body';
        await at(BUILD_CHECK_MS + 1_000);
        plan.root = 'B';
        await at(BUILD_CHECK_MS * 2.2);
        expect(reload).toHaveBeenCalledTimes(1);
    });

    it('a-verdict-for-a-wall-left-and-come-back-to-is-void', async () => {
        // Pins the verdict guard alone: the gate's own address check would pass again on the way back.
        vi.useFakeTimers();
        window.history.replaceState(null, '', `${stallPath(ADDR)}?view=window&mode=cycle`);
        const root = document.createElement('div');
        boot(root, async () => wallState('cycle'));
        await vi.advanceTimersByTimeAsync(0);
        plan.root = 'B';
        await at(BUILD_CHECK_MS + 1_000);
        let release: () => void = () => undefined;
        hold = new Promise<void>((resolve) => (release = resolve));
        await at(BUILD_CHECK_MS); // the confirming check waits on its prefetch
        const first = `${location.pathname}${location.search}`;
        window.history.pushState(null, '', `${stallPath(ADDR)}?view=window&mode=cycle&other=1`);
        window.dispatchEvent(new PopStateEvent('popstate'));
        await at(1_000);
        release();
        await at(1_000); // the verdict lands on the other wall
        window.history.pushState(null, '', first);
        window.dispatchEvent(new PopStateEvent('popstate'));
        plan.root = 'A'; // nothing new is on offer any more: only a stale verdict could reload
        await at(WINDOW_CARD_MS + 5_000);
        expect(reload).not.toHaveBeenCalled();
    });

    it('a-cancelled-ticker-animation-lets-a-pending-reload-land-at-the-guard', async () => {
        // A ribbon is measured (widths given) and running, but its animation never iterates.
        vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
            const w = this.classList.contains('tk-run') ? 2400 : this.classList.contains('tk-clip') ? 1550 : 100;
            return { width: w, height: 80, x: 0, y: 0, top: 0, left: 0, right: w, bottom: 80, toJSON: () => ({}) } as DOMRect;
        });
        vi.useFakeTimers();
        window.history.replaceState(null, '', `${stallPath(ADDR)}?view=broadcast&preset=ticker`);
        const root = document.createElement('div');
        boot(root, async () => overlayState('ticker'));
        await vi.advanceTimersByTimeAsync(0);
        expect(root.querySelector('.tk-run'), 'a ribbon is painted').not.toBeNull();
        plan.root = 'B';
        await at(BUILD_CHECK_MS * 2 + 1_000);
        await at(120_000); // two passes (about 88 s) with no wrap
        expect(reload).toHaveBeenCalledTimes(1);
    });

    it('refresh-clears-the-build-timers-and-the-sync-arms-them-again', async () => {
        // Pin: `refresh` clears the build timers at once (the load is held), and the paint after it arms them again.
        vi.useFakeTimers();
        window.history.replaceState(null, '', `${stallPath(ADDR)}?view=broadcast&preset=rail`);
        const root = document.createElement('div');
        let calls2 = 0;
        let release2: () => void = () => undefined;
        boot(root, async () => {
            calls2 += 1;
            if (calls2 > 1) {
                await new Promise<void>((resolve) => (release2 = resolve));
            }
            return overlayState('rail');
        });
        await vi.advanceTimersByTimeAsync(0);
        expect(vi.getTimerCount(), 'the overlay timer stands').toBeGreaterThan(0);
        window.dispatchEvent(new PopStateEvent('popstate'));
        expect(vi.getTimerCount(), 'refresh cleared every timer while its load is out').toBe(0);
        release2();
        await vi.advanceTimersByTimeAsync(0);
        expect(vi.getTimerCount(), 'and the paint arms the check again').toBeGreaterThan(0);
    });
});
