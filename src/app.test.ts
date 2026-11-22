import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
    boot as bootApp,
    type AppState,
    BROADCAST_AFTER_RUN_MS,
} from './app';
import { resetMarqueesForTests, setMarqueeMeasure } from './ui/marquee';
import { FIAT_GLANCE_MAX_AGE_MS } from './ui/render';

/*
 * The price feed answers instantly and never touches the network: a real
 * coingecko round (observed rate-limited mid-suite, while every `boot` here
 * still lived on after its test) resolved late, repainted with a stale view
 * and rewrote the global document.title after the next test's assertion —
 * a cross-test flake that only showed under load. The apps are torn down
 * after each test now (`running`, below); the feed stays stubbed, since no
 * test here may reach it either way.
 */
const { glanceFeed } = vi.hoisted(() => ({
    glanceFeed: vi.fn(async (): Promise<bigint | undefined> => undefined),
}));
vi.mock('./net/price', () => ({
    fetchXecPrice: glanceFeed,
}));
vi.mock('./net/priceCheck', () => ({
    fetchXecPriceCheck: async () => undefined,
}));
/*
 * The socket is stubbed for the same reason the feed is, and the reason is in
 * `MIN_REREAD_MS`'s own docblock: chronik-client reconnects with no backoff,
 * so a sandbox that refuses connections spins as fast as it can refuse them
 * and every spin asks for the offers again. A test that advances a clock by
 * minutes then collects that storm as unhandled rejections. What the socket
 * does is `src/net/live.test.ts`'s subject; nothing here asserts it.
 */
vi.mock('./net/live', async (importOriginal) => ({
    ...(await importOriginal<typeof import('./net/live')>()),
    watchStall: () => ({ close: () => {}, pause: () => {}, resume: () => {} }),
}));
import { parseItemParam, parseSellerParam, sellerFromPath, stallPath } from './domain/route';
import { windowItemLink } from './ui/window';
import type { StallOffer } from './domain/state';
import {
    HOME_LEDE,
    HOME_TITLE,
    OPEN_ANOTHER_STALL,
    OPENING_BODY,
    ITEM_BACK_LISTINGS,
    ITEM_HINT_PARTIAL,
    ITEM_HINT_SEVERAL,
    ITEM_HINT_UNKNOWN,
    ITEM_HINT_UNREAD,
    ITEM_HINT_WITHHELD,
    PAY_HINT_UNKNOWN,
    PAY_HINT_UNREAD,
    PAY_HINT_WITHHELD,
    SHOP_TAB_LISTINGS,
    PLUGIN_MISSING_BODY,
    UNREACHABLE_BODY,
    BROADCAST_TICKER_QUOTES_LINE,
    BROADCAST_TICKER_LISTINGS,
} from './ui/copy';
import { DEFAULT_THEME } from './domain/theme';
import type { DescriptionLookup } from './net/descriptions';
import type { ManifestLookup } from './net/manifest';

const EMPTY_TITLE = DEFAULT_THEME.sparse.emptyTitle;

const PK = '03aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa';
const ADDR = 'ecash:qpjqjm0lasd3k54dmuczp20sr05tsykrlyc3j7hv09';

function stallNamed(name: string): AppState {
    return {
        view: {
            route: { kind: 'pubkey', pubkeyHex: PK, address: ADDR },
            fetch: { kind: 'empty' },
            overlay: { kind: 'idle' },
            stallName: name,
            address: ADDR,
            tokens: new Map(),
        },
        offers: [],
        pubkeyHex: PK,
    };
}

function homeState(): AppState {
    return {
        view: { route: { kind: 'home' }, overlay: { kind: 'idle' }, tokens: new Map() },
        offers: [],
    };
}

function stallUnnamedEmpty(): AppState {
    return {
        view: {
            route: { kind: 'pubkey', pubkeyHex: PK, address: ADDR },
            fetch: { kind: 'empty' },
            overlay: { kind: 'idle' },
            address: ADDR,
            tokens: new Map(),
        },
        offers: [],
        pubkeyHex: PK,
    };
}

/** Let queued promise callbacks run. */
async function flush(): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve, 0));
}

/**
 * Every app a test booted, torn down after it (CRITIC-CARRYOVER-10 item 2;
 * app.live.test.ts's `running`, CRITIC-CARRYOVER-9 item 5). One document
 * holds every test's app, and `boot` puts its listeners on the window and
 * the document: an app no test tore down went on refreshing on every later
 * `popstate`, so "keeps the typed address across a repaint of the door"
 * took 0.75 s by name and 8–10 s in this file, and once passed vitest's
 * 20 s in `pnpm test`. So `boot` here is the app's, keeping the teardown it
 * returns, and each test's apps stop when it ends: their listeners off,
 * their sockets closed, their timers cleared, and nothing of theirs
 * painting again.
 */
const running: Array<() => void> = [];
function boot(...args: Parameters<typeof bootApp>): void {
    running.push(bootApp(...args));
}
afterEach(() => {
    for (const stop of running.splice(0)) {
        stop();
    }
});

beforeEach(() => {
    window.history.replaceState(null, '', '/');
});

describe('stale-refresh-does-not-paint', () => {
    it('drops a load that resolves after a newer navigation started', async () => {
        const root = document.createElement('div');
        const pending: Array<(state: AppState) => void> = [];
        const load = (): Promise<AppState> =>
            new Promise<AppState>((resolve) => {
                pending.push(resolve);
            });

        boot(root, load);
        expect(pending).toHaveLength(1);

        // The visitor navigates before the first stall answered.
        window.dispatchEvent(new PopStateEvent('popstate'));
        expect(pending).toHaveLength(2);

        pending[1]!(stallNamed('Second Stall'));
        await flush();
        expect(root.textContent).toContain('Second Stall');

        // The abandoned page answers late. It must not paint over the new one.
        pending[0]!(stallNamed('First Stall'));
        await flush();
        expect(root.textContent).toContain('Second Stall');
        expect(root.textContent).not.toContain('First Stall');
    });

    it('a late home load cannot paint over a stall opened from the apex', async () => {
        const root = document.createElement('div');
        const pending: Array<(state: AppState) => void> = [];
        boot(
            root,
            () =>
                new Promise<AppState>((resolve) => {
                    pending.push(resolve);
                }),
        );
        expect(pending).toHaveLength(1);

        const input = root.querySelector('.paste-in') as HTMLInputElement;
        const form = root.querySelector('form.paste') as HTMLFormElement;
        input.value = ADDR;
        form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
        expect(pending).toHaveLength(2);

        pending[1]!(stallNamed('Opened Stall'));
        await flush();
        expect(root.textContent).toContain('Opened Stall');

        pending[0]!(homeState());
        await flush();
        expect(root.textContent).toContain('Opened Stall');
        expect(root.textContent).not.toContain(HOME_LEDE);
    });
});

describe('open-stall-from-apex', () => {
    it('pushState then load sees /s/… and paints opening immediately', async () => {
        const root = document.createElement('div');
        const pending: Array<(state: AppState) => void> = [];
        boot(
            root,
            () =>
                new Promise<AppState>((resolve) => {
                    pending.push(resolve);
                }),
        );
        expect(root.textContent).toContain(HOME_LEDE);

        const input = root.querySelector('.paste-in') as HTMLInputElement;
        const form = root.querySelector('form.paste') as HTMLFormElement;
        input.value = ADDR;
        form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

        // A parse round trip: the canonical path carries the address bare.
        const back = parseSellerParam(sellerFromPath(location.pathname)!);
        expect(back.kind === 'address' && back.address).toBe(ADDR);
        expect(location.pathname).toBe(stallPath(ADDR));
        expect(pending).toHaveLength(2);
        expect(root.textContent).toContain(OPENING_BODY);
        expect(root.textContent).not.toContain(HOME_LEDE);

        pending[1]!(stallNamed('Opened Stall'));
        await flush();
        expect(root.textContent).toContain('Opened Stall');
        expect(root.textContent).not.toContain(OPENING_BODY);
    });

    it('invalid open does not push and does not load', () => {
        const root = document.createElement('div');
        const pending: Array<(state: AppState) => void> = [];
        boot(
            root,
            () =>
                new Promise<AppState>((resolve) => {
                    pending.push(resolve);
                }),
        );
        expect(pending).toHaveLength(1);

        const input = root.querySelector('.paste-in') as HTMLInputElement;
        const form = root.querySelector('form.paste') as HTMLFormElement;
        input.value = 'not-a-seller';
        form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

        expect(pending).toHaveLength(1);
        expect(location.pathname).toBe('/');
        expect(sellerFromPath(location.pathname)).toBeUndefined();
    });

    it('a cold /s/<seller> paints opening before the load resolves', () => {
        window.history.replaceState(null, '', stallPath(PK));
        const root = document.createElement('div');
        boot(
            root,
            () =>
                new Promise<AppState>(() => {
                    /* never resolves */
                }),
        );
        expect(root.textContent).toContain(OPENING_BODY);
        expect(root.textContent).not.toContain(HOME_LEDE);
        expect(document.title).not.toBe(HOME_TITLE);
    });

    it('paste that loads an unnamed stall keeps the address, not the site name', async () => {
        const root = document.createElement('div');
        const pending: Array<(state: AppState) => void> = [];
        boot(
            root,
            () =>
                new Promise<AppState>((resolve) => {
                    pending.push(resolve);
                }),
        );

        const input = root.querySelector('.paste-in') as HTMLInputElement;
        const form = root.querySelector('form.paste') as HTMLFormElement;
        input.value = ADDR;
        form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

        pending[1]!(stallUnnamedEmpty());
        await flush();
        expect(root.textContent).toContain(EMPTY_TITLE);
        expect(root.querySelector('.stall-name')?.textContent).toBe(ADDR);
        expect(document.title).toBe(ADDR);
        expect(document.title).not.toBe(HOME_TITLE);
        expect(root.textContent).not.toContain(HOME_LEDE);
    });
});

describe('open-another-stall', () => {
    it('pushState to / then load paints the apex paste', async () => {
        const root = document.createElement('div');
        const pending: Array<(state: AppState) => void> = [];
        boot(
            root,
            () =>
                new Promise<AppState>((resolve) => {
                    pending.push(resolve);
                }),
        );

        const input = root.querySelector('.paste-in') as HTMLInputElement;
        const form = root.querySelector('form.paste') as HTMLFormElement;
        input.value = ADDR;
        form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
        pending[1]!(stallUnnamedEmpty());
        await flush();

        const back = root.querySelector('[data-role="open-another"]') as HTMLButtonElement;
        expect(back.textContent).toBe(OPEN_ANOTHER_STALL);
        back.click();
        expect(location.pathname).toBe('/');
        expect(pending).toHaveLength(3);
        expect(root.textContent).toContain(HOME_LEDE);

        pending[2]!(homeState());
        await flush();
        expect(root.textContent).toContain(HOME_LEDE);
        expect(root.querySelector('.paste-in')).not.toBeNull();
        expect(document.title).toBe(HOME_TITLE);
    });
});

describe('default-stall-does-not-trap-the-door', () => {
    afterEach(() => {
        localStorage.clear();
    });

    it('a freshly typed bare domain opens the saved stall', () => {
        localStorage.setItem('stall.default', ADDR);
        // A fresh navigation has null history state.
        window.history.replaceState(null, '', '/');
        boot(document.createElement('div'), async () => homeState());
        expect(location.pathname).toContain('/s/');
    });

    it('a-link-in-capitals-is-rewritten-to-the-canonical-path, search and state kept', () => {
        const lower = 'ecash:qpjqjm0lasd3k54dmuczp20sr05tsykrlyc3j7hv09';
        const upper = `ecash:${lower.slice('ecash:'.length).toUpperCase()}`;
        window.history.replaceState({ pasted: true }, '', `/s/${upper}?pay=abcdef012345`);
        boot(document.createElement('div'), async () => homeState());
        expect(location.pathname).toBe(`/s/${lower.slice('ecash:'.length)}`);
        expect(location.search).toBe('?pay=abcdef012345');
        expect((history.state as { pasted?: boolean }).pasted).toBe(true);
    });

    it('reloading a door reached via open-another stays on the door', () => {
        localStorage.setItem('stall.default', ADDR);
        // onGoHome stamps the entry; the stamp survives a reload of it, which a
        // fresh type does not carry.
        window.history.replaceState({ door: true }, '', '/');
        boot(document.createElement('div'), async () => homeState());
        expect(location.pathname).toBe('/');
    });
});

describe('decoration-does-not-queue-behind-the-price', () => {
    /**
     * `loadDescriptions` and `loadManifest` need only an address and a hash,
     * both computed before the offers are asked for. They were sequential purely
     * by the order they were written in, and it cost the visitor up to 34 round
     * trips before a price could be painted — 22 of them decoration.
     *
     * This reads the source rather than timing anything, because a timing test
     * on a stub proves whatever the stub was built to prove. What must stay
     * true is structural: both are *started* before the offers await, and only
     * awaited after.
     */
    const source = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'app.ts'), 'utf8');
    const body = (() => {
        const from = source.indexOf('async function loadCurrent');
        return source.slice(from, source.indexOf('\n}\n', from));
    })();

    it('starts both settings reads before it waits on the offers', () => {
        const startDesc = body.indexOf('loadDescriptions(');
        const startManifest = body.indexOf('loadManifest(');
        const awaitOffers = body.indexOf('await loadOffers(');
        expect(startDesc, 'descriptions are never read').toBeGreaterThan(-1);
        expect(startManifest, 'settings are never read').toBeGreaterThan(-1);
        expect(awaitOffers, 'offers are never read').toBeGreaterThan(-1);
        expect(startDesc, 'descriptions queue behind the offers').toBeLessThan(awaitOffers);
        expect(startManifest, 'settings queue behind the offers').toBeLessThan(awaitOffers);
    });

    it('still waits for both before returning, so nothing is dropped', () => {
        // Reordering, not skipping: every field the view carried before is
        // still filled from a read that was awaited.
        expect(body).toMatch(/await descriptionsSoon/);
        expect(body).toMatch(/await manifestSoon/);
    });

    it('cannot leave a rejection with nobody listening', () => {
        // The offers branch can return before either is awaited, so the guard
        // has to sit at creation rather than at use.
        const desc = body.slice(body.indexOf('loadDescriptions('));
        const manifest = body.slice(body.indexOf('loadManifest('));
        expect(desc.slice(0, 200)).toMatch(/\.catch\(/);
        expect(manifest.slice(0, 200)).toMatch(/\.catch\(/);
    });
});

describe('a-full-load-wears-nothing-it-cannot-prove', () => {
    /**
     * §7: the flag is not the entitlement. `wornForLook` skips the
     * holdings check when handed `undefined` — the picker's preview
     * affordance — and `loadCurrent`'s `heldTokens` is `undefined` on
     * exactly the two paths that must fail closed on a visitor's screen: a
     * holdings read that did not answer, and a record whose bits name only
     * unminted rows. The live path (`refreshHoldings`) already guards this;
     * the full load shipped without the guard while its own comment claimed
     * "fails closed".
     *
     * Source-read, like the ordering test above: `loadCurrent` is wiring, and
     * the fail-closed behaviour itself is pinned in `attachments.test.ts` —
     * what has to stay true here is that the wiring never hands the preview
     * affordance to a visitor.
     */
    const source = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'app.ts'), 'utf8');
    const body = (() => {
        const from = source.indexOf('async function loadCurrent');
        return source.slice(from, source.indexOf('\n}\n', from));
    })();

    it('the view\'s worn list is computed against a definite holdings set', () => {
        // Through the look table's gate since step 8b2 (`paintableLook`,
        // which takes a definite set and never skips the check): the site
        // moved twice, the rule did not. An anchor that is not found is a
        // failure, never a one-character slice from the end of the body.
        const at = body.indexOf('worn: paintableLook(');
        expect(at, 'loadCurrent no longer computes worn through the gate').toBeGreaterThanOrEqual(0);
        expect(body.slice(at, at + 200)).toMatch(/heldTokens \?\? NOTHING_HELD/);
    });
});

const TOKEN_A = 'aa'.repeat(32);
const TOKEN_B = 'bb'.repeat(32);
const BROADCAST_CORNER_FIXED = {
    preset: 'corner' as const,
    mode: 'fixed' as const,
    transparent: false,
    // The carousel's list: the shop's own listings unless the link asks
    // for the seller's quotes.
    cards: 'listings' as const, side: 'right' as const, edge: 'bottom' as const
};
const BROADCAST_RAIL = {
    preset: 'rail' as const,
    mode: 'rail' as const,
    transparent: false,
    cards: 'listings' as const, side: 'right' as const, edge: 'bottom' as const
};
const BROADCAST_RETRY_MS = 30_000;
const BROADCAST_FIXED_MS = 8_000;
const BROADCAST_RAIL_REST_MS = 3_000;
const BROADCAST_RAIL_LIVE_MS = 5_000;

function offerAt(tokenId: string, askedSats: bigint, outIdx: number): StallOffer {
    return {
        outpoint: { txid: 'de'.repeat(32), outIdx },
        tokenId,
        atoms: 12n,
        variant: 'PARTIAL',
        askedSats,
        askedAtoms: 1n,
    };
}

const TWO_OFFERS = [offerAt(TOKEN_A, 120_000n, 1), offerAt(TOKEN_B, 200_000n, 2)];

function overlayState(
    over: Partial<AppState['view']> = {},
    offers: StallOffer[] = TWO_OFFERS,
): AppState {
    return {
        view: {
            route: { kind: 'pubkey', pubkeyHex: PK, address: ADDR },
            fetch: offers.length > 0 ? { kind: 'offers', offers } : { kind: 'empty' },
            overlay: { kind: 'idle' },
            address: ADDR,
            tokens: new Map(),
            broadcast: BROADCAST_CORNER_FIXED,
            ...over,
        },
        offers,
        pubkeyHex: PK,
    };
}

describe('a-broadcast-url-never-paints-the-shop-chrome', () => {
    /**
     * `refresh` paints `openingFromLocation` first. If that helper ignores
     * `location.search`, the first frame OBS captures is the shop — tabs,
     * footer, opening copy — which is the C1 failure arriving through the
     * route layer. C3 reads the params in both that helper and `loadCurrent`.
     */
    it('the opening frame of a broadcast url is the overlay, not the shop', () => {
        window.history.replaceState(null, '', `${stallPath(PK)}?view=broadcast`);
        const root = document.createElement('div');
        boot(
            root,
            () =>
                new Promise<AppState>(() => {
                    /* never resolves — this is the first frame */
                }),
        );
        expect(root.querySelector('.stall')?.classList.contains('broadcast')).toBe(true);
        expect(root.querySelector('[data-role="broadcast"]')).not.toBeNull();
        expect(root.querySelector('.tabs'), 'no tab bar on the first frame').toBeNull();
        expect(root.querySelector('.stall-foot'), 'no footer on the first frame').toBeNull();
        expect(root.textContent).not.toContain(OPENING_BODY);
        expect(root.textContent).not.toContain(HOME_LEDE);
    });
});

describe('a-broadcast-retries-our-failure-on-its-own', () => {
    /**
     * A resolved stall whose fetch failed has no socket to heal the
     * screen, and the overlay has no retry control. An index that is
     * down at source-start must heal without the streamer restarting
     * the Browser Source. Waiting screens keep their script socket
     * and must not be polled.
     */
    afterEach(() => {
        vi.useRealTimers();
    });

    const hosts = [{ host: 'chronik-native1.fabien.cash', result: 'timeout' as const }];

    it.each(['unreachable', 'plugin-missing', 'unreadable'] as const)(
        'retries on its own when the overlay loaded %s',
        async (kind) => {
            vi.useFakeTimers();
            window.history.replaceState(null, '', `${stallPath(PK)}?view=broadcast`);
            let loads = 0;
            const root = document.createElement('div');
            const fetch =
                kind === 'unreadable'
                    ? { kind, triedAtMs: 0, returned: 1 }
                    : { kind, triedAtMs: 0, hosts };
            boot(root, async () => {
                loads += 1;
                return overlayState(
                    {
                        fetch,
                        broadcast: {
                            preset: 'corner',
                            mode: 'rail',
                            transparent: false,
                            cards: 'listings', side: 'right' as const, edge: 'bottom' as const,
                        },
                    },
                    [],
                );
            });
            await vi.advanceTimersByTimeAsync(0);
            expect(loads).toBe(1);
            expect(root.querySelector('[data-role="broadcast"]')).not.toBeNull();
            await vi.advanceTimersByTimeAsync(BROADCAST_RETRY_MS - 1);
            expect(loads, 'does not retry early').toBe(1);
            await vi.advanceTimersByTimeAsync(1);
            expect(loads, 'retries refresh after BROADCAST_RETRY_MS').toBe(2);
        },
    );

    it('an ordinary stall does not retry our failure on a timer', async () => {
        vi.useFakeTimers();
        window.history.replaceState(null, '', stallPath(PK));
        let loads = 0;
        boot(document.createElement('div'), async () => {
            loads += 1;
            return {
                view: {
                    route: { kind: 'pubkey', pubkeyHex: PK, address: ADDR },
                    fetch: { kind: 'unreachable', triedAtMs: 0, hosts },
                    overlay: { kind: 'idle' },
                    address: ADDR,
                    tokens: new Map(),
                },
                offers: [],
                pubkeyHex: PK,
            };
        });
        await vi.advanceTimersByTimeAsync(0);
        expect(loads).toBe(1);
        await vi.advanceTimersByTimeAsync(BROADCAST_RETRY_MS);
        expect(loads, 'the shop has a retry control; it does not poll').toBe(1);
    });

    it('unresolved+unreachable does not retry, because the waiting socket is the heal', async () => {
        vi.useFakeTimers();
        window.history.replaceState(null, '', `${stallPath(ADDR)}?view=broadcast`);
        let loads = 0;
        boot(document.createElement('div'), async () => {
            loads += 1;
            return {
                view: {
                    route: { kind: 'unresolved' as const, address: ADDR },
                    fetch: { kind: 'unreachable' as const, triedAtMs: 0, hosts },
                    overlay: { kind: 'idle' as const },
                    address: ADDR,
                    tokens: new Map(),
                    broadcast: {
                        preset: 'corner' as const,
                        mode: 'rail' as const,
                        transparent: false,
                        cards: 'listings' as const, side: 'right' as const, edge: 'bottom' as const
},
                },
                offers: [],
            };
        });
        await vi.advanceTimersByTimeAsync(0);
        expect(loads).toBe(1);
        await vi.advanceTimersByTimeAsync(BROADCAST_RETRY_MS);
        expect(loads, 'must not reload after 30 s').toBe(1);
    });
});

describe('the-rail-preset-starts-no-timer', () => {
    /**
     * `preset=rail` never opens (C1: mode is ignored). The carousel timer
     * is for `preset=corner` with at least two listings. This describe
     * also pins that the corner timer actually advances — otherwise the
     * rail assertion is true of a tree that starts no timer at all.
     */
    afterEach(() => {
        vi.useRealTimers();
    });

    it('preset=rail with two listings never leaves rest', async () => {
        vi.useFakeTimers();
        window.history.replaceState(
            null,
            '',
            `${stallPath(PK)}?view=broadcast&preset=rail`,
        );
        const root = document.createElement('div');
        boot(root, async () => overlayState({ broadcast: BROADCAST_RAIL }));
        await vi.advanceTimersByTimeAsync(0);
        const overlay = root.querySelector('[data-role="broadcast"]');
        expect(overlay).not.toBeNull();
        expect(overlay!.getAttribute('data-preset')).toBe('rail');
        expect(overlay!.getAttribute('data-state')).toBe('rest');
        await vi.advanceTimersByTimeAsync(
            BROADCAST_FIXED_MS + BROADCAST_RAIL_REST_MS + BROADCAST_RAIL_LIVE_MS,
        );
        expect(
            root.querySelector('[data-role="broadcast"]')?.getAttribute('data-state'),
            'the rail preset does not run the rest/live cycle',
        ).toBe('rest');
        expect(root.querySelector('.bc-ext')).toBeNull();
    });

    it('the-carousel-waits-for-the-run-then-five-seconds', async () => {
        // A card whose name is cut runs it through first (600 px at the
        // stream's 60 px/s is 10 s, with a 1.5 s hold at each end), then
        // stays BROADCAST_AFTER_RUN_MS more; the fixed 8 s does not advance it.
        setMarqueeMeasure(() => 600);
        vi.useFakeTimers();
        window.history.replaceState(null, '', `${stallPath(PK)}?view=broadcast&preset=corner&mode=fixed`);
        const root = document.createElement('div');
        boot(root, async () => overlayState());
        await vi.advanceTimersByTimeAsync(0);
        expect(root.querySelector('.bc-nm')?.hasAttribute('data-marquee'), 'the name runs').toBe(true);
        await vi.advanceTimersByTimeAsync(BROADCAST_FIXED_MS);
        expect(root.querySelector('.bc-ext')?.classList.contains('in'), 'not advanced at the fixed dwell').toBe(false);
        const run = 1_500 + 10_000 + 1_500;
        await vi.advanceTimersByTimeAsync(run + BROADCAST_AFTER_RUN_MS - BROADCAST_FIXED_MS - 1);
        expect(root.querySelector('.bc-ext')?.classList.contains('in'), 'not yet').toBe(false);
        await vi.advanceTimersByTimeAsync(1);
        expect(root.querySelector('.bc-ext')?.classList.contains('in'), 'advanced after the run and the wait').toBe(true);
        resetMarqueesForTests();
    });

    it('a-card-with-nothing-running-keeps-the-fixed-dwell', async () => {
        setMarqueeMeasure(() => 0);
        vi.useFakeTimers();
        window.history.replaceState(null, '', `${stallPath(PK)}?view=broadcast&preset=corner&mode=fixed`);
        const root = document.createElement('div');
        boot(root, async () => overlayState());
        await vi.advanceTimersByTimeAsync(0);
        expect(root.querySelector('.bc-nm')?.hasAttribute('data-marquee')).toBe(false);
        await vi.advanceTimersByTimeAsync(BROADCAST_FIXED_MS - 1);
        expect(root.querySelector('.bc-ext')?.classList.contains('in')).toBe(false);
        await vi.advanceTimersByTimeAsync(1);
        expect(root.querySelector('.bc-ext')?.classList.contains('in')).toBe(true);
        resetMarqueesForTests();
    });

    it('preset=corner mode=fixed advances the cursor and fades the card, not the price', async () => {
        vi.useFakeTimers();
        window.history.replaceState(
            null,
            '',
            `${stallPath(PK)}?view=broadcast&preset=corner&mode=fixed`,
        );
        const root = document.createElement('div');
        boot(root, async () => overlayState());
        await vi.advanceTimersByTimeAsync(0);
        expect(root.querySelector('[data-role="broadcast"]')).not.toBeNull();
        await vi.advanceTimersByTimeAsync(BROADCAST_FIXED_MS - 1);
        expect(root.querySelector('.bc-ext')?.classList.contains('in')).toBe(false);
        await vi.advanceTimersByTimeAsync(1);
        expect(root.querySelector('.bc-ext')?.classList.contains('in')).toBe(true);
        expect(root.querySelector('[data-role="price"]')?.classList.contains('pulse')).toBe(
            false,
        );
    });
});

/* The `?pay=` landing: what a scanned code opens, and what it says when it cannot. */

const QUOTED = 'cd'.repeat(32);
const QUOTED_TWIN = `${QUOTED.slice(0, 20)}${'ef'.repeat(22)}`;

/**
 * A quoted token as a seller's own wallet mints one today: ALP, with the
 * minter's key in genesis. Two things follow, and both are the point — the
 * stall's attribution is decided from metadata this page already holds, and
 * these tests make no genesis request at all.
 */
function quotedMeta(tokenId: string, name: string) {
    return {
        tokenId,
        name,
        ticker: name.slice(0, 4).toUpperCase(),
        decimals: 0,
        tokenType: { protocol: 'ALP', type: 'ALP_TOKEN_TYPE_STANDARD' },
        authPubkey: PK,
    };
}

function quotedStall(over: Partial<AppState['view']> = {}): AppState {
    return {
        view: {
            route: { kind: 'pubkey', pubkeyHex: PK, address: ADDR },
            fetch: { kind: 'empty' },
            overlay: { kind: 'idle' },
            address: ADDR,
            stallName: 'Riverside Goods',
            tokens: new Map([[QUOTED, quotedMeta(QUOTED, 'Roasted Beans')]]),
            prices: new Map([[QUOTED, { code: 'usd', exponent: 2, amount: 500n }]]),
            ...over,
        },
        offers: [],
        pubkeyHex: PK,
    };
}

describe('a-pay-hint-opens-the-sheet-for-exactly-one-item', () => {
    /**
     * The parameter names an item by a prefix of its token id, resolved
     * against this stall's own records — never a chain lookup. Exactly one
     * match opens the sheet; anything else opens nothing.
     */
    it('opens the pay sheet for the one item the prefix names', async () => {
        const root = document.createElement('div');
        boot(root, async () => quotedStall({ payHint: QUOTED.slice(0, 12) }));
        await flush();
        expect(root.querySelector('[data-role="pay"]')).not.toBeNull();
        expect(root.querySelector('[data-role="pay-hint-note"]')).toBeNull();
    });
});

describe('an-ambiguous-or-unknown-pay-hint-is-the-ordinary-stall', () => {
    it('opens nothing when two items share the prefix', async () => {
        const root = document.createElement('div');
        boot(root, async () =>
            quotedStall({
                payHint: QUOTED.slice(0, 12),
                tokens: new Map([
                    [QUOTED, quotedMeta(QUOTED, 'Roasted Beans')],
                    [QUOTED_TWIN, quotedMeta(QUOTED_TWIN, 'Green Tea')],
                ]),
                prices: new Map([
                    [QUOTED, { code: 'usd', exponent: 2, amount: 500n }],
                    [QUOTED_TWIN, { code: 'usd', exponent: 2, amount: 900n }],
                ]),
            }),
        );
        await flush();
        expect(root.querySelector('[data-role="pay"]')).toBeNull();
        expect(root.querySelector('[data-role="pay-hint-note"]')?.textContent).toBe(
            PAY_HINT_UNKNOWN,
        );
    });

    it('says so when the stall quotes nothing of that name', async () => {
        const root = document.createElement('div');
        boot(root, async () => quotedStall({ payHint: 'ab'.repeat(6) }));
        await flush();
        expect(root.querySelector('[data-role="pay"]')).toBeNull();
        expect(root.querySelector('[data-role="pay-hint-note"]')?.textContent).toBe(
            PAY_HINT_UNKNOWN,
        );
    });
});

describe('a-pay-hint-is-consumed-once-per-load', () => {
    /**
     * The seller's "check now" is a refresh of the same page load, and it
     * must not reopen a sheet the buyer closed. The other half of that — a
     * reload, which is a NEW load and reads the URL afresh — is
     * `a-closed-pay-sheet-is-not-reopened-by-a-reload`: closing takes the
     * param off, so only a reload before a close reopens the sheet.
     */
    it('does not reopen the sheet on a refresh of the same load', async () => {
        const root = document.createElement('div');
        boot(root, async () => quotedStall({ payHint: QUOTED.slice(0, 12) }));
        await flush();
        expect(root.querySelector('[data-role="pay"]')).not.toBeNull();
        (root.querySelector('[data-role="pay-close"]') as HTMLButtonElement).click();
        expect(root.querySelector('[data-role="pay"]')).toBeNull();

        window.dispatchEvent(new PopStateEvent('popstate'));
        await flush();
        expect(root.querySelector('[data-role="pay"]')).toBeNull();
        expect(root.querySelector('[data-role="pay-hint-note"]')).toBeNull();
    });
});

describe('a-closed-pay-sheet-is-not-reopened-by-a-reload', () => {
    /**
     * A `?pay=` link opens the sheet on load, and the param used to stay in
     * the URL after the buyer closed it — so anything that re-runs the
     * document put the sheet back under them: Back, a wallet hand-off that
     * navigated this tab, and above all a desktop browser discarding a
     * backgrounded tab, which is how the owner met it (2026-09-19, Neo, the
     * fittings stall). Closing drops the param, so a reload after a close
     * stays closed. A reload *before* a close still reopens it: that is what
     * a scanned link should do, and the param is still there to do it.
     */
    it('drops the pay param when the buyer closes the sheet', async () => {
        window.history.replaceState(
            null,
            '',
            `${stallPath(ADDR)}?pay=${QUOTED.slice(0, 12)}`,
        );
        const root = document.createElement('div');
        boot(root, async () => quotedStall({ payHint: QUOTED.slice(0, 12) }));
        await flush();
        expect(root.querySelector('[data-role="pay"]')).not.toBeNull();
        expect(new URL(window.location.href).searchParams.get('pay')).not.toBeNull();

        (root.querySelector('[data-role="pay-close"]') as HTMLButtonElement).click();
        expect(root.querySelector('[data-role="pay"]')).toBeNull();
        // The one thing a reload reads. The path is untouched.
        expect(new URL(window.location.href).searchParams.get('pay')).toBeNull();
        expect(window.location.pathname).toBe(stallPath(ADDR));
    });
});

describe('a-pay-hint-is-applied-from-the-loaded-state-not-a-live-read', () => {
    /**
     * `loadCurrent` answers one state with the prices already in it, so there
     * is no race to wait for and no second apply to hook. The hint resolves
     * against the state the load returned, and against nothing that arrives
     * afterwards.
     */
    it('resolves against the state the load answered with', async () => {
        const root = document.createElement('div');
        // A stall whose load carried no prices at all: the hint is judged on
        // that answer, not deferred until something else lands.
        boot(root, async () =>
            quotedStall({ payHint: QUOTED.slice(0, 12), prices: new Map() }),
        );
        await flush();
        expect(root.querySelector('[data-role="pay"]')).toBeNull();
        expect(root.querySelector('[data-role="pay-hint-note"]')?.textContent).toBe(
            PAY_HINT_UNKNOWN,
        );
    });
});

describe('a-pay-hint-on-an-unreachable-stall-says-so', () => {
    /**
     * "No such item" and "this page could not read the records" are two
     * different claims, and only the first one is about the seller. Collapsing
     * them is §4's empty-versus-unreachable mistake on a new surface.
     *
     * The three fetch kinds used to be the whole of it — the offer book
     * failing was taken as the records failing, because the load threw the
     * records away on those screens. They are read now, so the sentence
     * belongs to the walk that actually failed and the screens below carry it
     * alongside a failed book rather than because of one.
     */
    it('says it could not read, on every screen whose walk failed', async () => {
        for (const view of [
            { fetch: { kind: 'unreachable' as const, triedAtMs: 1, hosts: [] }, prices: new Map() },
            { fetch: { kind: 'unreadable' as const, triedAtMs: 1, returned: 2 }, prices: new Map() },
            {
                fetch: {
                    kind: 'plugin-missing' as const,
                    triedAtMs: 1,
                    hosts: [],
                },
                prices: new Map(),
            },
        ]) {
            const root = document.createElement('div');
            boot(root, async () =>
                quotedStall({
                    payHint: QUOTED.slice(0, 12),
                    descriptionsFailed: true,
                    ...view,
                }),
            );
            await flush();
            expect(root.querySelector('[data-role="pay-hint-note"]')?.textContent).toBe(
                PAY_HINT_UNREAD,
            );
        }
    });

    it('says the same on a route that never resolved', async () => {
        const root = document.createElement('div');
        boot(root, async () => ({
            view: {
                route: { kind: 'unresolvable' as const, address: ADDR },
                overlay: { kind: 'idle' as const },
                address: ADDR,
                tokens: new Map(),
                payHint: QUOTED.slice(0, 12),
            },
            offers: [],
        }));
        await flush();
        expect(root.querySelector('[data-role="pay-hint-note"]')?.textContent).toBe(
            PAY_HINT_UNREAD,
        );
    });
});

describe('a-pay-hint-on-a-truncated-walk-says-so', () => {
    /**
     * A descriptions walk that hit its cap says nothing about whether the
     * quote exists — our own ceiling reported as the seller's inventory is the
     * claim §5 refuses everywhere else. A walk that threw is the same claim
     * with a different cause, and the reader is owed the same sentence: the
     * two are the only ways this page can hold less than the seller wrote.
     */
    it('never calls a quote unknown after a walk that stopped early', async () => {
        for (const walk of [{ descriptionsTruncated: true }, { descriptionsFailed: true }]) {
            const root = document.createElement('div');
            boot(root, async () => quotedStall({ payHint: 'ab'.repeat(6), ...walk }));
            await flush();
            expect(root.querySelector('[data-role="pay-hint-note"]')?.textContent).toBe(
                PAY_HINT_UNREAD,
            );
        }
    });
});

describe('unread-means-the-walk-failed-not-the-book', () => {
    /**
     * The offer index and the seller's own records are two different reads of
     * two different indexes: the quotes need only the address history, which
     * every chronik node carries, and the agora plugin refusing to answer says
     * nothing about them. A book that failed over a walk that succeeded is a
     * complete read of the records, so the link named an item this stall does
     * not quote — which is a sentence about the stall, and true.
     */
    it('calls a hint unknown when only the book failed', async () => {
        const root = document.createElement('div');
        boot(root, async () =>
            quotedStall({
                payHint: 'ab'.repeat(6),
                fetch: { kind: 'plugin-missing', triedAtMs: 1, hosts: [] },
            }),
        );
        await flush();
        expect(root.querySelector('[data-role="pay-hint-note"]')?.textContent).toBe(
            PAY_HINT_UNKNOWN,
        );
    });
});

describe('a-hint-whose-genesis-we-could-not-read-is-not-unknown', () => {
    /**
     * The record is there and the prefix names it; what is missing is the
     * token's genesis, so `quotedItems` refuses the row (it could be an NFT,
     * and a quote per whole token means nothing about one). "This stall does
     * not quote that item" would be a claim about the seller made out of our
     * own missing read.
     */
    it('says it could not read when the quote is on the view but not paintable', async () => {
        const root = document.createElement('div');
        boot(root, async () =>
            quotedStall({ payHint: QUOTED.slice(0, 12), tokens: new Map() }),
        );
        await flush();
        expect(root.querySelector('[data-role="pay"]')).toBeNull();
        expect(root.querySelector('[data-role="pay-hint-note"]')?.textContent).toBe(
            PAY_HINT_UNREAD,
        );
    });
});

/*
 * The failure screens, which are now waiting for two walks the book's own
 * failure says nothing about.
 */

const FAILED_HOSTS = [
    { host: 'chronik-native1.fabien.cash', result: 'plugin-missing' as const },
];

function noRecords(over: Partial<DescriptionLookup> = {}): DescriptionLookup {
    return {
        descriptions: new Map(),
        shelves: new Map(),
        prices: new Map(),
        quoteTimes: new Map(),
        decided: new Set(),
        unreadable: new Set(),
        genesis: new Map(),
        truncated: false,
        failed: false,
        ...over,
    };
}

function settingsNaming(name: string): ManifestLookup {
    return {
        manifest: {
            name,
            theme: DEFAULT_THEME,
            extras: new Map(),
            height: 800_000,
            isFinal: true,
            txid: 'ab'.repeat(32),
        },
        truncated: false,
        unreadable: false,
        unaddressed: false,
        refusedNewer: false,
    };
}

/** What `loadCurrent` answers with when the book failed: the two walks, unawaited. */
function bookFailed(
    facts: {
        manifest: Promise<ManifestLookup | undefined>;
        descriptions: Promise<DescriptionLookup | undefined>;
    },
    over: Partial<AppState['view']> = {},
): AppState {
    return {
        view: {
            route: { kind: 'pubkey', pubkeyHex: PK, address: ADDR },
            fetch: { kind: 'plugin-missing', triedAtMs: 0, hosts: FAILED_HOSTS },
            overlay: { kind: 'idle' },
            address: ADDR,
            tokens: new Map(),
            ...over,
        },
        offers: [],
        pubkeyHex: PK,
        pendingFacts: {
            stall: { address: ADDR, hash: 'aa'.repeat(20) },
            pubkeyHex: PK,
            ...facts,
        },
    };
}

describe('a-pay-hint-resolves-when-only-the-book-failed', () => {
    /**
     * A scanned code lands on whatever screen the stall is in, and the quote
     * it names was never the offer index's to give. The records arrive after
     * this screen paints, so the link is answered from them and not from the
     * empty state the failure returned — judging it early is how a stall's own
     * item gets called unknown.
     */
    it('opens the sheet once the walk that carries the quote has answered', async () => {
        const root = document.createElement('div');
        // The genesis facts are already on the view here: what this pins is
        // the moment the hint is judged, and `a-plugin-failure-still-paints-
        // the-quotes` covers the read that fetches them.
        boot(root, async () =>
            bookFailed(
                {
                    manifest: Promise.resolve(undefined),
                    descriptions: Promise.resolve(
                        noRecords({
                            prices: new Map([
                                [QUOTED, { code: 'usd', exponent: 2, amount: 500n }],
                            ]),
                        }),
                    ),
                },
                {
                    payHint: QUOTED.slice(0, 12),
                    tokens: new Map([[QUOTED, quotedMeta(QUOTED, 'Roasted Beans')]]),
                },
            ),
        );
        await flush();
        expect(root.querySelector('[data-role="pay"]')).not.toBeNull();
        expect(root.querySelector('[data-role="pay-hint-note"]')).toBeNull();
    });
});

describe('the-failure-screen-paints-before-the-facts-land', () => {
    /**
     * Awaiting the two walks here would put ten timeouts across three hosts in
     * front of a screen whose whole job is to say quickly that we failed. So
     * the screen paints from the route alone and the answers are applied when
     * they arrive — the same shape a live re-read has.
     */
    it('paints the failure first and the name the walk read afterwards', async () => {
        let answer: (lookup: ManifestLookup) => void = () => {};
        const manifest = new Promise<ManifestLookup>((resolve) => {
            answer = resolve;
        });
        const root = document.createElement('div');
        boot(root, async () =>
            bookFailed({ manifest, descriptions: Promise.resolve(noRecords()) }),
        );
        await flush();
        // `bookFailed` is a `plugin-missing` fetch — a node that answered
        // without the offer plugin — which now says so in its own words rather
        // than borrowing the unreachable screen's. What this test is about is
        // unchanged: the failure paints before the walks land.
        expect(root.textContent).toContain(PLUGIN_MISSING_BODY);
        expect(root.textContent).not.toContain('Riverside Goods');

        answer(settingsNaming('Riverside Goods'));
        await flush();
        expect(root.textContent).toContain('Riverside Goods');
        expect(root.textContent, 'the failure is still what happened').toContain(
            PLUGIN_MISSING_BODY,
        );
    });
});

describe('a-superseded-facts-answer-is-dropped', () => {
    /**
     * The walks outlive the page that started them. An answer for a stall the
     * visitor has already left is the same stale paint `stale-refresh-does-not-paint`
     * refuses, arriving down a slower road.
     */
    it('never paints a walk that answered for a page already left', async () => {
        let answer: (lookup: ManifestLookup) => void = () => {};
        const manifest = new Promise<ManifestLookup>((resolve) => {
            answer = resolve;
        });
        let loads = 0;
        const root = document.createElement('div');
        boot(root, async () => {
            loads += 1;
            return loads === 1
                ? bookFailed({ manifest, descriptions: Promise.resolve(noRecords()) })
                : stallNamed('Second Stall');
        });
        await flush();
        window.dispatchEvent(new PopStateEvent('popstate'));
        await flush();
        expect(root.textContent).toContain('Second Stall');

        answer(settingsNaming('First Stall'));
        await flush();
        expect(root.textContent).toContain('Second Stall');
        expect(root.textContent).not.toContain('First Stall');
    });
});

/*
 * The Shop panel's two rails: which side a stall opens on, and what keeps a
 * reader there.
 *
 * The choice is `boot`'s own closure state, applied at every paint the way the
 * currency is. It is not on the view the load answers with: `refresh()`
 * rebuilds that object from `loadCurrent()`, so a reader who pressed Retry
 * while reading the quotes would land back on the listings.
 */

const railPressed = (root: HTMLElement): string | undefined =>
    root
        .querySelector('[data-role="shop-tabs"] [aria-pressed="true"]')
        ?.getAttribute('data-role') ?? undefined;

const railTab = (root: HTMLElement, side: 'listings' | 'quotes') =>
    root.querySelector<HTMLButtonElement>(`[data-role="shop-tab-${side}"]`);

const QUOTED_OFFER: StallOffer = {
    outpoint: { txid: 'ab'.repeat(32), outIdx: 0 },
    tokenId: QUOTED,
    atoms: 12n,
    variant: 'PARTIAL',
    askedSats: 120_000n,
    askedAtoms: 1n,
};

const listedQuotedStall = (over: Partial<AppState['view']> = {}): AppState =>
    quotedStall({ fetch: { kind: 'offers', offers: [QUOTED_OFFER] }, ...over });

describe('the-shop-opens-on-the-tab-that-has-content', () => {
    it('opens the quotes when nothing is listed and something is quoted', async () => {
        const root = document.createElement('div');
        boot(root, async () => quotedStall());
        await flush();
        expect(railPressed(root)).toBe('shop-tab-quotes');
        expect(root.querySelector('[data-role="pay-row"]')).not.toBeNull();
    });

    it('opens the listings when the shop has any', async () => {
        const root = document.createElement('div');
        boot(root, async () => listedQuotedStall());
        await flush();
        expect(railPressed(root)).toBe('shop-tab-listings');
    });

    it('opens the listings on an empty stall that quotes nothing', async () => {
        const root = document.createElement('div');
        boot(root, async () => quotedStall({ prices: new Map() }));
        await flush();
        expect(railPressed(root)).toBe('shop-tab-listings');
    });

    it('opens the listings when the book failed, whatever the records hold', async () => {
        // "Lists nothing" is a fact about the seller and this screen has none:
        // the book failed, so the shop is unknown rather than empty.
        const root = document.createElement('div');
        boot(root, async () =>
            quotedStall({ fetch: { kind: 'unreachable', triedAtMs: 1, hosts: [] } }),
        );
        await flush();
        expect(railPressed(root)).toBe('shop-tab-listings');
        expect(root.textContent).toContain(UNREACHABLE_BODY);
    });
});

describe('the-opening-tab-is-decided-once-and-sticks', () => {
    /**
     * `refresh()` paints the opening screen before the index is asked, and a
     * live book lands after it. A default computed at paint time would say
     * listings, flip to quotes when the load landed, and flip back on the next
     * message — three screens under one reader.
     */
    it('does not decide again for a stall already open', async () => {
        let listed = false;
        const root = document.createElement('div');
        boot(root, async () => (listed ? listedQuotedStall() : quotedStall()));
        await flush();
        expect(railPressed(root)).toBe('shop-tab-quotes');

        // The same stall, read again, now with a listing on it. The rule would
        // say listings; the decision was already made.
        listed = true;
        window.dispatchEvent(new PopStateEvent('popstate'));
        await flush();
        expect(railPressed(root)).toBe('shop-tab-quotes');
    });

    it('decides again for a different stall', async () => {
        const other = '02'.padEnd(66, 'b');
        let first = true;
        const root = document.createElement('div');
        boot(root, async () => {
            if (first) {
                first = false;
                return quotedStall();
            }
            return {
                ...listedQuotedStall(),
                pubkeyHex: other,
                view: {
                    ...listedQuotedStall().view,
                    route: { kind: 'pubkey' as const, pubkeyHex: other, address: ADDR },
                },
            };
        });
        await flush();
        expect(railPressed(root)).toBe('shop-tab-quotes');
        window.dispatchEvent(new PopStateEvent('popstate'));
        await flush();
        expect(railPressed(root)).toBe('shop-tab-listings');
    });
});

describe('the-opening-tab-is-not-decided-over-a-walk-that-threw', () => {
    /**
     * The critic's fifth pass (2026-09-24): over an empty book the opening
     * side rests on the records, and a walk that threw left a floor that may
     * hold none of the seller's quotes — "listings" decided off it stuck for
     * the visit, and a stall that quotes and lists nothing opened on its
     * empty side for good. The next load decides again; a tab the reader
     * pressed is theirs and settles it.
     */
    it('decides again on the next load', async () => {
        let failed = true;
        const root = document.createElement('div');
        boot(root, async () =>
            failed ? quotedStall({ prices: new Map(), descriptionsFailed: true }) : quotedStall(),
        );
        await flush();
        expect(railPressed(root), 'the floor quotes nothing').toBe('shop-tab-listings');

        failed = false;
        window.dispatchEvent(new PopStateEvent('popstate'));
        await flush();
        expect(railPressed(root), 'a read that finished decides').toBe('shop-tab-quotes');
    });

    it('keeps a side the reader pressed', async () => {
        let failed = true;
        const root = document.createElement('div');
        boot(root, async () =>
            failed ? quotedStall({ prices: new Map(), descriptionsFailed: true }) : quotedStall(),
        );
        await flush();
        railTab(root, 'listings')!.click();
        failed = false;
        window.dispatchEvent(new PopStateEvent('popstate'));
        await flush();
        expect(railPressed(root)).toBe('shop-tab-listings');
    });
});

describe('a-retry-on-the-quotes-tab-comes-back-to-the-quotes-tab', () => {
    /**
     * A walk that threw is the one quotes outcome with a way forward, so it
     * carries the same Retry the book's failures do — and that control runs the
     * whole load again. The side the reader is on is not part of what is
     * rebuilt.
     */
    it('re-reads the stall and leaves the reader where they were', async () => {
        let loads = 0;
        const root = document.createElement('div');
        boot(root, async () => {
            loads += 1;
            return listedQuotedStall({ descriptionsFailed: true });
        });
        await flush();
        railTab(root, 'quotes')!.click();
        expect(railPressed(root)).toBe('shop-tab-quotes');

        (root.querySelector('[data-role="retry"]') as HTMLButtonElement).click();
        await flush();
        expect(loads, 'the retry re-read the stall').toBe(2);
        expect(railPressed(root)).toBe('shop-tab-quotes');
        expect(root.querySelector('[data-role="pay-row"]')).not.toBeNull();
    });
});

describe('a-pay-hint-opens-the-quotes-tab', () => {
    /**
     * A scanned code names an item on the quote rail, so it lands on that rail
     * — including when it opened nothing, because the note about it is a note
     * about that side.
     */
    it('lands behind the sheet the link opened', async () => {
        const root = document.createElement('div');
        boot(root, async () => listedQuotedStall({ payHint: QUOTED.slice(0, 12) }));
        await flush();
        expect(root.querySelector('[data-role="pay"]')).not.toBeNull();
        (root.querySelector('[data-role="pay-close"]') as HTMLButtonElement).click();
        expect(railPressed(root)).toBe('shop-tab-quotes');
    });

    it('lands there even when the link named nothing this stall quotes', async () => {
        const root = document.createElement('div');
        boot(root, async () => listedQuotedStall({ payHint: 'ab'.repeat(6) }));
        await flush();
        expect(railPressed(root)).toBe('shop-tab-quotes');
        expect(root.querySelector('[data-role="pay-hint-note"]')?.textContent).toBe(
            PAY_HINT_UNKNOWN,
        );
    });
});

describe('a-pay-hint-does-not-replace-an-open-sheet', () => {
    /**
     * On a failure screen the records land after the paint, and the `?pay=`
     * link is answered when they do. A seller who opened the describe sheet
     * in that window has a half-written record in the DOM and nowhere else,
     * and CLAUDE §4's rule is that every paint nobody asked for waits while a
     * sheet is open. This road went straight to `paint()` and swapped the
     * overlay underneath, which is exactly the erasure that rule names.
     */
    it('leaves a describe sheet standing when the facts land with a match', async () => {
        let answer: (lookup: DescriptionLookup) => void = () => {};
        const descriptions = new Promise<DescriptionLookup>((resolve) => {
            answer = resolve;
        });
        const root = document.createElement('div');
        boot(root, async () =>
            bookFailed(
                { manifest: Promise.resolve(undefined), descriptions },
                {
                    overlay: { kind: 'describe' },
                    tokens: new Map([[QUOTED, quotedMeta(QUOTED, 'Roasted Beans')]]),
                    payHint: QUOTED.slice(0, 12),
                },
            ),
        );
        await flush();
        expect(root.querySelector('[data-role="publish-close"]')).not.toBeNull();
        expect(root.querySelector('[data-role="pay"]')).toBeNull();

        answer(
            noRecords({
                prices: new Map([[QUOTED, { code: 'usd', exponent: 2, amount: 500n }]]),
            }),
        );
        await flush();
        expect(root.querySelector('[data-role="pay"]'), 'the sheet was swapped').toBeNull();
        expect(root.querySelector('[data-role="publish-close"]')).not.toBeNull();
    });
});

const FIRMA_ID = '0387947fd575db4fb19a3e322f635dec37fd192b5941625b66bc4b2c3008cbf0';

describe('a-pay-hint-naming-a-withheld-token-says-so', () => {
    /**
     * A link naming a token this page does not carry is neither "no such
     * quote" nor "could not read the records": the record is there, read,
     * and withheld by this page's own rule. Said as such, and no sheet opens.
     */
    it('answers withheld, and opens nothing', async () => {
        const root = document.createElement('div');
        boot(root, async () =>
            quotedStall({
                payHint: FIRMA_ID.slice(0, 12),
                tokens: new Map([[FIRMA_ID, quotedMeta(FIRMA_ID, 'Firma')]]),
                prices: new Map([[FIRMA_ID, { code: 'usd', exponent: 2, amount: 500n }]]),
            }),
        );
        await flush();
        expect(root.querySelector('[data-role="pay-hint-note"]')?.textContent).toBe(
            PAY_HINT_WITHHELD,
        );
        expect(root.querySelector('[data-role="pay"]')).toBeNull();
    });
});

describe('a-withheld-quote-does-not-open-the-quotes-rail', () => {
    /**
     * The opening side is decided from what will be painted. A stall whose
     * only quote is withheld has nothing on that rail to open on.
     */
    it('opens the listings side', async () => {
        const root = document.createElement('div');
        boot(root, async () =>
            quotedStall({
                fetch: { kind: 'empty' },
                tokens: new Map([[FIRMA_ID, quotedMeta(FIRMA_ID, 'Firma')]]),
                prices: new Map([[FIRMA_ID, { code: 'usd', exponent: 2, amount: 500n }]]),
            }),
        );
        await flush();
        const pressed = root.querySelector('[data-role="shop-tabs"] [aria-pressed="true"]');
        // The book is empty, so the label's zero is honest — it is the side
        // that is open which this test is about.
        expect(pressed?.textContent).toContain(SHOP_TAB_LISTINGS);
    });
});

/*
 * The seller invites (the tagline and announcement prompts on an empty or
 * quiet stall) paint only on a navigation that began at the door's paste
 * submit. A shared link, the real-stall control and a pinned open carry no
 * stamp: a buyer holding a link to a sold-out shop must not read "write a
 * tagline" as meant for them.
 */
describe('a-shared-link-does-not-show-the-seller-prompts', () => {
    const invites = (root: HTMLElement) =>
        root.querySelectorAll('[data-role="edit-tagline"], [data-role="announcement-invite"]').length;
    const loader = () => async (): Promise<AppState> =>
        location.pathname === '/' ? homeState() : stallNamed('Quiet Stall');

    afterEach(() => {
        localStorage.clear();
        window.history.replaceState(null, '', '/');
    });

    it('a cold shared link paints no invite', async () => {
        window.history.replaceState(null, '', stallPath(ADDR));
        const root = document.createElement('div');
        boot(root, loader());
        await flush();
        expect(root.textContent).toContain('Quiet Stall');
        expect(invites(root)).toBe(0);
    });

    it('the real-stall control and a pinned open paint no invite', async () => {
        window.history.replaceState({ door: true }, '', '/');
        const root = document.createElement('div');
        boot(root, loader());
        await flush();
        (root.querySelector('[data-role="open-demo"]') as HTMLButtonElement).click();
        await flush();
        expect(root.textContent).toContain('Quiet Stall');
        expect(invites(root)).toBe(0);

        // The pins are read from storage at paint time, never from a loader.
        localStorage.setItem('stall.pins', JSON.stringify([ADDR]));
        window.history.replaceState({ door: true }, '', '/');
        const again = document.createElement('div');
        boot(again, loader());
        await flush();
        (again.querySelector('[data-role="pinned-open"]') as HTMLButtonElement).click();
        await flush();
        expect(again.textContent).toContain('Quiet Stall');
        expect(invites(again)).toBe(0);
    });

    it('the paste submit stamps the navigation and the invites paint', async () => {
        window.history.replaceState({ door: true }, '', '/');
        const root = document.createElement('div');
        boot(root, loader());
        await flush();
        const input = root.querySelector('.paste-in') as HTMLInputElement;
        const form = root.querySelector('form.paste') as HTMLFormElement;
        input.value = ADDR;
        form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
        await flush();
        expect(root.textContent).toContain('Quiet Stall');
        expect((history.state as { pasted?: boolean } | null)?.pasted).toBe(true);
        expect(invites(root)).toBeGreaterThan(0);
    });
});

/*
 * The door repaints — the fiat answer landing, a pin toggle — and a paste
 * box rebuilt empty under whoever is typing an address was the door's own
 * way of refusing one. The draft rides module state and the field carries a
 * focus key, so a repaint puts both back.
 */
describe('a-repaint-does-not-empty-the-paste-box', () => {
    it('keeps the typed address across a repaint of the door', async () => {
        window.history.replaceState({ door: true }, '', '/');
        const root = document.createElement('div');
        boot(root, async () => homeState());
        await flush();
        const input = root.querySelector('.paste-in') as HTMLInputElement;
        input.value = 'ecash:qq';
        input.dispatchEvent(new Event('input', { bubbles: true }));
        // A navigation event repaints the door from a fresh load.
        window.dispatchEvent(new PopStateEvent('popstate'));
        await flush();
        const again = root.querySelector('.paste-in') as HTMLInputElement;
        expect(again).not.toBe(input);
        expect(again.value).toBe('ecash:qq');
        expect(again.getAttribute('data-focus-key')).toBe('seller-input');
    });
});

/**
 * The glance is the one figure on this origin that a third party supplies, and
 * for nine days it was read once per document load and never again: the two
 * reads that refreshed it — the currency picker and the seller's currency hint
 * — were both removed on 2026-09-03 by one commit about which currency wins.
 * So `fetchXecPrice`'s "absent, never stale" was true for one second of a
 * tab's life, and a stall left open painted a rate from hours earlier under a
 * line that promises never to.
 *
 * What it is asked for now is what the pay rail already did: a feed is asked
 * when a figure on screen needs the number, and never on a page that shows
 * none.
 */
describe('the glance is asked for when it is on screen, and kept fresh while it is', () => {
    const USD_RATE = 20_000_000n; // 0.00002 USD per XEC, scaled by RATE_SCALE

    /**
     * Every `boot` adds its own `visibilitychange` listener to the one
     * `document` this file shares. The file's teardown (`running`) takes it
     * off, but after this `afterEach`, whose `setVisibility('visible')` is a
     * wake every app still booted answers — so each root is closed back to
     * an idle overlay first, which is what takes its glance off screen.
     */
    const roots: HTMLElement[] = [];

    beforeEach(() => {
        glanceFeed.mockClear();
        glanceFeed.mockResolvedValue(undefined);
        window.history.replaceState(null, '', stallPath(PK));
    });

    afterEach(() => {
        for (const root of roots) {
            root.querySelector<HTMLButtonElement>('[data-role="item-back"]')?.click();
        }
        roots.length = 0;
        vi.useRealTimers();
        setVisibility('visible');
    });

    function setVisibility(state: 'visible' | 'hidden'): void {
        Object.defineProperty(document, 'visibilityState', {
            value: state,
            configurable: true,
        });
        document.dispatchEvent(new Event('visibilitychange'));
    }

    async function openStall(): Promise<HTMLElement> {
        const root = document.createElement('div');
        boot(root, async () => overlayState({ broadcast: undefined }));
        roots.push(root);
        await vi.advanceTimersByTimeAsync(0);
        return root;
    }

    /** The three presses that put the glance on screen: row, face, fold. */
    async function openTheFold(root: HTMLElement): Promise<void> {
        root.querySelector<HTMLButtonElement>('.item-head')?.click();
        await vi.advanceTimersByTimeAsync(0);
        const fold = root.querySelector<HTMLDetailsElement>('[data-role="item-how"]');
        expect(fold, 'the face mounts its fold').not.toBeNull();
        fold!.open = true;
        fold!.dispatchEvent(new Event('toggle'));
        await vi.advanceTimersByTimeAsync(0);
    }

    it('a-stall-that-shows-no-glance-asks-no-price-feed', async () => {
        vi.useFakeTimers();
        const root = await openStall();
        expect(glanceFeed, 'nothing is asked for a painted shop').not.toHaveBeenCalled();

        // The face alone is not the glance: the line lives under a fold that
        // opens closed.
        root.querySelector<HTMLButtonElement>('.item-head')?.click();
        await vi.advanceTimersByTimeAsync(0);
        expect(glanceFeed, 'nor for a face whose fold is shut').not.toHaveBeenCalled();

        const fold = root.querySelector<HTMLDetailsElement>('[data-role="item-how"]')!;
        fold.open = true;
        fold.dispatchEvent(new Event('toggle'));
        await vi.advanceTimersByTimeAsync(0);
        expect(glanceFeed, 'the fold that shows it is what asks').toHaveBeenCalledTimes(1);
    });

    it('a-glance-older-than-five-minutes-is-read-again', async () => {
        vi.useFakeTimers();
        const root = await openStall();
        await openTheFold(root);
        expect(glanceFeed).toHaveBeenCalledTimes(1);

        await vi.advanceTimersByTimeAsync(FIAT_GLANCE_MAX_AGE_MS - 1);
        expect(glanceFeed, 'not before the window is up').toHaveBeenCalledTimes(1);
        await vi.advanceTimersByTimeAsync(1);
        expect(glanceFeed, 'read again once it is').toHaveBeenCalledTimes(2);
    });

    it('a-wake-re-reads-the-glance', async () => {
        vi.useFakeTimers();
        const root = await openStall();
        await openTheFold(root);
        expect(glanceFeed).toHaveBeenCalledTimes(1);

        setVisibility('hidden');
        await vi.advanceTimersByTimeAsync(FIAT_GLANCE_MAX_AGE_MS * 3);
        expect(glanceFeed, 'a hidden tab asks nothing, however long').toHaveBeenCalledTimes(1);

        setVisibility('visible');
        await vi.advanceTimersByTimeAsync(0);
        expect(glanceFeed, 'a tab coming back asks for what it is missing').toHaveBeenCalledTimes(2);
    });

    it('a-failed-re-read-clears-the-glance-rather-than-freezing-it', async () => {
        vi.useFakeTimers();
        glanceFeed.mockResolvedValue(USD_RATE);
        const root = await openStall();
        await openTheFold(root);
        expect(
            root.querySelector('[data-role="fiat"]'),
            'the answer paints the line',
        ).not.toBeNull();

        // The feed goes down. The held rate is not kept: a figure nobody can
        // check is worse than no figure, which is what `fetchXecPrice` says
        // and what this could not honour while it was read once.
        glanceFeed.mockResolvedValue(undefined);
        await vi.advanceTimersByTimeAsync(FIAT_GLANCE_MAX_AGE_MS);
        expect(glanceFeed).toHaveBeenCalledTimes(2);
        expect(
            root.querySelector('[data-role="fiat"]'),
            'and the line goes with it',
        ).toBeNull();
    });
});

describe('cards-all-takes-turns-at-the-wrap-on-the-corner-card', () => {
    /**
     * `cards=all` (owner, 2026-09-21): one rail per card, the turn at the
     * wrap — the shop window's `nextCard` on the stream. The rail is
     * explicit state written onto the view at paint time, so the card and
     * the cursor cannot mean two different rows; and a token on both rails
     * is two cards.
     */
    afterEach(() => {
        vi.useRealTimers();
    });

    const fungible = (tokenId: string, name: string) =>
        [tokenId, { tokenId, name, ticker: name.slice(0, 3).toUpperCase(), decimals: 0, tokenType: { protocol: 'SLP', type: 'SLP_TOKEN_TYPE_FUNGIBLE' } }] as const;

    it('shows the listings through, turns to the quotes, and turns back', async () => {
        vi.useFakeTimers();
        window.history.replaceState(null, '', `${stallPath(PK)}?view=broadcast&preset=corner&mode=fixed&cards=all`);
        const root = document.createElement('div');
        boot(root, async () =>
            overlayState({
                tokens: new Map([fungible(TOKEN_A, 'Roasted Beans'), fungible(TOKEN_B, 'Green Tea')]),
                prices: new Map([[TOKEN_A, { code: 'usd', exponent: 2, amount: 500n }]]),
                broadcast: { ...BROADCAST_CORNER_FIXED, cards: 'all' as const },
            }),
        );
        await vi.advanceTimersByTimeAsync(0);
        const kind = (): string =>
            root.querySelector('[data-role="price"]') !== null
                ? 'listing'
                : root.querySelector('[data-role="seller-price"]') !== null
                  ? 'quote'
                  : 'none';
        expect(kind()).toBe('listing');
        await vi.advanceTimersByTimeAsync(BROADCAST_FIXED_MS);
        expect(kind(), 'the second listing').toBe('listing');
        await vi.advanceTimersByTimeAsync(BROADCAST_FIXED_MS);
        expect(kind(), 'the wrap turns the rail').toBe('quote');
        expect(root.querySelector('[data-role="price"]'), 'never both figures on one card').toBeNull();
        await vi.advanceTimersByTimeAsync(BROADCAST_FIXED_MS);
        expect(kind(), 'one quote shown through, back to the listings').toBe('listing');
    });

    it('with nothing quoted, all stays on the listings and never turns', async () => {
        vi.useFakeTimers();
        window.history.replaceState(null, '', `${stallPath(PK)}?view=broadcast&preset=corner&mode=fixed&cards=all`);
        const root = document.createElement('div');
        boot(root, async () =>
            overlayState({ broadcast: { ...BROADCAST_CORNER_FIXED, cards: 'all' as const } }),
        );
        await vi.advanceTimersByTimeAsync(0);
        for (let i = 0; i < 4; i += 1) {
            await vi.advanceTimersByTimeAsync(BROADCAST_FIXED_MS);
            expect(root.querySelector('[data-role="price"]')).not.toBeNull();
            expect(root.querySelector('[data-role="seller-price"]')).toBeNull();
        }
    });
});

describe('a-reduce-toggle-mid-pass-does-not-freeze-the-ticker', () => {
    /**
     * The hold `livePaint` takes while a pass runs is released by the
     * ribbon's own iteration event — and a reduce toggle mid-pass CANCELS
     * the animation, which fires no iteration ever again. Without a
     * listener on the media query the app believed a pass was in flight for
     * the source's life and an idle stall's overlay froze on one frame (the
     * critic's P1, 2026-09-22). The preference is one list read at boot and
     * on `change`; the change repaints the ticker at once, still and
     * paging, or moving again with the pager gone.
     */
    afterEach(() => {
        vi.useRealTimers();
    });

    const T = (n: number): string => n.toString(16).padStart(2, '0').repeat(32);
    const fungible = (tokenId: string, name: string) =>
        [tokenId, { tokenId, name, ticker: name.slice(0, 3).toUpperCase(), decimals: 0, tokenType: { protocol: 'SLP', type: 'SLP_TOKEN_TYPE_FUNGIBLE' } }] as const;
    const names = (root: HTMLElement): string[] =>
        [...root.querySelectorAll('.tk-it .tk-n')].map((n) => n.textContent ?? '');

    it('a change to reduce stills the ribbon and pages it; a change back frees it', async () => {
        vi.useFakeTimers();
        const realMatch = window.matchMedia;
        let reduce = false;
        let onChange: ((event: { matches: boolean }) => void) | undefined;
        window.matchMedia = ((query: string) =>
            ({
                get matches() {
                    return query.includes('reduce') && reduce;
                },
                media: query,
                addEventListener(_type: string, fn: (event: { matches: boolean }) => void) {
                    onChange = fn;
                },
                removeEventListener() {},
            }) as unknown as MediaQueryList) as typeof window.matchMedia;
        try {
            window.history.replaceState(null, '', `${stallPath(PK)}?view=broadcast&preset=ticker`);
            const root = document.createElement('div');
            const tenOffers = Array.from({ length: 10 }, (_, i) => offerAt(T(i + 1), BigInt(100_000 + i * 100), i));
            boot(root, async () =>
                overlayState(
                    {
                        tokens: new Map(Array.from({ length: 10 }, (_, i) => fungible(T(i + 1), `Item ${i + 1}`))),
                        broadcast: { preset: 'ticker' as const, mode: 'fixed' as const, transparent: false, cards: 'listings' as const, side: 'right' as const, edge: 'bottom' as const },
                    },
                    tenOffers,
                ),
            );
            await vi.advanceTimersByTimeAsync(0);
            expect(onChange, 'the app listens to the media query').toBeDefined();
            expect(root.querySelector('.tk-run')?.classList.contains('still')).toBe(false);
            expect(names(root)).toHaveLength(8);

            reduce = true;
            onChange!({ matches: true });
            expect(root.querySelector('.tk-run')?.classList.contains('still'), 'repainted still at once').toBe(true);
            expect(names(root)).toEqual(['Item 1']);
            await vi.advanceTimersByTimeAsync(BROADCAST_FIXED_MS);
            expect(names(root), 'and paging, with no wrap event to wait for').toEqual(['Item 2']);

            reduce = false;
            onChange!({ matches: false });
            expect(root.querySelector('.tk-run')?.classList.contains('still'), 'moving again').toBe(false);
            const shown = names(root).length;
            await vi.advanceTimersByTimeAsync(BROADCAST_FIXED_MS * 2);
            expect(names(root), 'the pager is gone; only the wrap advances a moving ribbon').toHaveLength(shown);
        } finally {
            window.matchMedia = realMatch;
        }
    });
});

describe('the-ticker-pages-at-the-wrap-and-turns-the-rail-there', () => {
    /**
     * The ribbon's own iteration event is the scheduler's input: a pass
     * runs through, the next page of items rides the next pass, and under
     * `cards=all` the other rail comes once this one has been shown through.
     * Under reduced motion there is no animation to end, so a timer at the
     * fixed carousel's dwell pages the still ribbon instead.
     */
    afterEach(() => {
        vi.useRealTimers();
    });

    const T = (n: number): string => n.toString(16).padStart(2, '0').repeat(32);
    const fungible = (tokenId: string, name: string) =>
        [tokenId, { tokenId, name, ticker: name.slice(0, 3).toUpperCase(), decimals: 0, tokenType: { protocol: 'SLP', type: 'SLP_TOKEN_TYPE_FUNGIBLE' } }] as const;
    const tenOffers = Array.from({ length: 10 }, (_, i) => offerAt(T(i + 1), BigInt(100_000 + i * 100), i));
    const tickerState = (cards: 'listings' | 'all') =>
        overlayState(
            {
                tokens: new Map(Array.from({ length: 10 }, (_, i) => fungible(T(i + 1), `Item ${i + 1}`))),
                prices: new Map([[T(1), { code: 'usd', exponent: 2, amount: 500n }]]),
                broadcast: { preset: 'ticker' as const, mode: 'fixed' as const, transparent: false, cards, side: 'right' as const, edge: 'bottom' as const },
            },
            tenOffers,
        );
    const wrap = (): void => {
        const event = new Event('animationiteration', { bubbles: true });
        Object.defineProperty(event, 'animationName', { value: 'tk-run' });
        document.dispatchEvent(event);
    };
    const names = (root: HTMLElement): string[] =>
        [...root.querySelectorAll('.tk-it .tk-n')].map((n) => n.textContent ?? '');

    it('an iteration of the ribbon advances the page; the last page turns the rail; a foreign keyframe does nothing', async () => {
        vi.useFakeTimers();
        window.history.replaceState(null, '', `${stallPath(PK)}?view=broadcast&preset=ticker&cards=all`);
        const root = document.createElement('div');
        boot(root, async () => tickerState('all'));
        await vi.advanceTimersByTimeAsync(0);
        expect(names(root)).toHaveLength(8);
        expect(root.querySelector('.tk-run')?.classList.contains('still')).toBe(false);
        const other = new Event('animationiteration', { bubbles: true });
        Object.defineProperty(other, 'animationName', { value: 'bc-pulse' });
        document.dispatchEvent(other);
        expect(names(root), 'the pulse is not the ribbon').toHaveLength(8);
        wrap();
        expect(names(root)).toEqual(['Item 9', 'Item 10']);
        wrap();
        expect(root.querySelector('[data-role="ticker-rail"]')?.textContent).toBe(BROADCAST_TICKER_QUOTES_LINE);
        expect(root.querySelectorAll('[data-role="seller-price"]')).toHaveLength(1);
        expect(root.querySelector('[data-role="price"]')).toBeNull();
        wrap();
        expect(names(root), 'the quotes shown through, back to the first listings page').toHaveLength(8);
        expect(root.querySelector('[data-role="ticker-rail"]')?.textContent).toBe(BROADCAST_TICKER_LISTINGS);
        expect(root.querySelectorAll('button, a, input')).toHaveLength(0);
    });

    it('under reduced motion the ribbon is still and pages one item at a time on the fixed dwell', async () => {
        vi.useFakeTimers();
        const realMatch = window.matchMedia;
        window.matchMedia = ((query: string) =>
            ({ matches: query.includes('reduce'), media: query, addEventListener() {}, removeEventListener() {} }) as unknown as MediaQueryList) as typeof window.matchMedia;
        try {
            window.history.replaceState(null, '', `${stallPath(PK)}?view=broadcast&preset=ticker`);
            const root = document.createElement('div');
            boot(root, async () => tickerState('listings'));
            await vi.advanceTimersByTimeAsync(0);
            expect(root.querySelector('.tk-run')?.classList.contains('still')).toBe(true);
            expect(names(root)).toEqual(['Item 1']);
            await vi.advanceTimersByTimeAsync(BROADCAST_FIXED_MS - 1);
            expect(names(root)).toEqual(['Item 1']);
            await vi.advanceTimersByTimeAsync(1);
            expect(names(root)).toEqual(['Item 2']);
            wrap();
            expect(names(root), 'no ribbon is running, so no iteration can arrive; the page stands').toEqual(['Item 2']);
        } finally {
            window.matchMedia = realMatch;
        }
    });
});

/*
 * The `?item=` landing (D-2026-11-22-03): a link that names a LISTING by a
 * prefix of its token id and opens that token's listing face. Every
 * decoration's "Buy it" and Wearing link used `?pay=`, which resolves
 * against quotes alone, and a decoration is sold as an Agora listing: on
 * the live fittings stall each one landed on "does not quote".
 */

const itemFace = (root: HTMLElement) => root.querySelector('[data-role="item-face"]');
const itemNote = (root: HTMLElement) =>
    root.querySelector('[data-role="item-hint-note"]')?.textContent ?? undefined;

describe('an-item-hint-opens-the-listing-face-for-exactly-one-listing', () => {
    it('opens the listing face of the one listing the prefix names', async () => {
        const root = document.createElement('div');
        boot(root, async () => listedQuotedStall({ prices: new Map(), itemHint: QUOTED.slice(0, 12) }));
        await flush();
        expect(itemFace(root)).not.toBeNull();
        expect(root.querySelector('[data-role="item-back"]')?.textContent).toBe(ITEM_BACK_LISTINGS);
        // The covenant's own figure, on the listing face: this is the
        // listing, not a quote.
        expect(itemFace(root)!.querySelector('[data-role="price"]')).not.toBeNull();
        expect(itemFace(root)!.querySelector('[data-role="seller-price"]')).toBeNull();
        expect(itemNote(root)).toBeUndefined();
        expect(root.querySelector('[data-role="pay-hint-note"]')).toBeNull();
    });

    it('opens the listing face, never the quote, of a token that is both', async () => {
        const root = document.createElement('div');
        boot(root, async () => listedQuotedStall({ itemHint: QUOTED.slice(0, 12) }));
        await flush();
        expect(itemFace(root)).not.toBeNull();
        expect(root.querySelector('[data-role="item-back"]')?.textContent).toBe(ITEM_BACK_LISTINGS);
        expect(root.querySelector('[data-role="pay"]')).toBeNull();
    });

    it('opens it from the whole token id a Stall link writes, and from a twelve-hex prefix', async () => {
        for (const itemHint of [QUOTED, QUOTED.slice(0, 12)]) {
            const root = document.createElement('div');
            boot(root, async () => listedQuotedStall({ prices: new Map(), itemHint }));
            await flush();
            expect(itemFace(root), itemHint).not.toBeNull();
        }
    });
});

describe('a-wall-listing-code-opens-the-listing-face-on-a-phone', () => {
    /**
     * The shop window's listing code (D-2026-11-22-05, -06): the code's own
     * link, taken as a scan would take it: the page's location is set to the
     * link (the address path, no window params) and the query goes through
     * the parse, then the app boots on it. The loader is a stub that hands
     * the parsed hint to the view, so `withUrlParams` and the address route's
     * own resolve are held by the cases near `?item=` above and in
     * app.live.test.ts, not here. The code's text is not in the DOM (`qrSvg`
     * draws a path), so the composer the card calls is the source;
     * `a-window-code-opens-the-road-its-own-rail-has` holds the card to it.
     */
    const scanned = (tokenId: string) => {
        const link = new URL(windowItemLink(tokenId, 'listing', ADDR) ?? 'about:blank');
        window.history.replaceState(null, '', `${link.pathname}${link.search}`);
        return { link, itemHint: parseItemParam(link.search) };
    };

    it('reads as the address route and opens the face of the listing it names', async () => {
        const { link, itemHint } = scanned(QUOTED);
        expect(sellerFromPath(link.pathname)).toBe(stallPath(ADDR).slice('/s/'.length));
        expect(itemHint).toBe(QUOTED.slice(0, 28));
        const root = document.createElement('div');
        boot(root, async () => listedQuotedStall({ prices: new Map(), itemHint }));
        await flush();
        expect(itemFace(root)).not.toBeNull();
        expect(root.querySelector('[data-role="item-back"]')?.textContent).toBe(ITEM_BACK_LISTINGS);
        expect(itemNote(root)).toBeUndefined();
    });

    it('opens the face for a listing whose 12-hex prefix another listing shares, because 28 hex is not shared', async () => {
        expect(QUOTED_TWIN.slice(0, 12)).toBe(QUOTED.slice(0, 12));
        const { itemHint } = scanned(QUOTED);
        const root = document.createElement('div');
        boot(root, async () =>
            quotedStall({
                fetch: {
                    kind: 'offers',
                    offers: [
                        QUOTED_OFFER,
                        { ...QUOTED_OFFER, outpoint: { txid: 'ac'.repeat(32), outIdx: 0 }, tokenId: QUOTED_TWIN },
                    ],
                },
                prices: new Map(),
                itemHint,
            }),
        );
        await flush();
        expect(itemFace(root)).not.toBeNull();
        expect(itemNote(root)).toBeUndefined();
    });

    it('never opens a planted token that only shares a short prefix, once the listing is gone', async () => {
        const { itemHint } = scanned(QUOTED);
        const root = document.createElement('div');
        boot(root, async () =>
            quotedStall({
                fetch: {
                    kind: 'offers',
                    offers: [{ ...QUOTED_OFFER, outpoint: { txid: 'ac'.repeat(32), outIdx: 0 }, tokenId: QUOTED_TWIN }],
                },
                prices: new Map(),
                itemHint,
            }),
        );
        await flush();
        expect(itemFace(root)).toBeNull();
        expect(itemNote(root)).toBe(ITEM_HINT_UNKNOWN);
    });
});

describe('an-item-hint-that-opens-nothing-says-its-own-sentence', () => {
    /**
     * Never `?pay=`'s words: "does not quote" is a sentence about the quote
     * rail, and it was false of every listing it was printed over.
     */
    it('says the stall is not listing it, over a book this page read whole', async () => {
        for (const fetch of [
            { kind: 'offers' as const, offers: [QUOTED_OFFER] },
            { kind: 'empty' as const },
        ]) {
            const root = document.createElement('div');
            boot(root, async () => quotedStall({ fetch, itemHint: 'ab'.repeat(6) }));
            await flush();
            expect(itemFace(root), fetch.kind).toBeNull();
            expect(itemNote(root), fetch.kind).toBe(ITEM_HINT_UNKNOWN);
            expect(root.querySelector('[data-role="pay-hint-note"]'), fetch.kind).toBeNull();
            expect(root.textContent, fetch.kind).not.toContain(PAY_HINT_UNKNOWN);
        }
    });

    it('opens nothing when two listings share the prefix, and says so rather than "not listing"', async () => {
        const root = document.createElement('div');
        boot(root, async () =>
            quotedStall({
                fetch: {
                    kind: 'offers',
                    offers: [
                        QUOTED_OFFER,
                        { ...QUOTED_OFFER, outpoint: { txid: 'ac'.repeat(32), outIdx: 0 }, tokenId: QUOTED_TWIN },
                    ],
                },
                prices: new Map(),
                itemHint: QUOTED.slice(0, 12),
            }),
        );
        await flush();
        expect(itemFace(root)).toBeNull();
        expect(itemNote(root)).toBe(ITEM_HINT_SEVERAL);
    });

    it('lands on the listings rail, even on an empty stall that would open on its quotes', async () => {
        const root = document.createElement('div');
        // `quotedStall()` alone opens on the quotes (nothing listed, one
        // quote); the note is about a listing, so it is said on that side.
        boot(root, async () => quotedStall({ itemHint: 'ab'.repeat(6) }));
        await flush();
        expect(railPressed(root)).toBe('shop-tab-listings');
        expect(itemNote(root)).toBe(ITEM_HINT_UNKNOWN);
    });
});

describe('an-item-hint-over-a-book-this-page-did-not-read-says-so', () => {
    /**
     * "Not listing" is a claim about the seller and is said only over a book
     * this page read whole. A book that failed, one that knows it dropped
     * rows (the row it could not read may be this one), and a route that
     * never resolved (no pubkey, so no book was asked) are our gap.
     */
    it('says it could not read the listings when the book failed', async () => {
        for (const fetch of [
            { kind: 'unreachable' as const, triedAtMs: 1, hosts: [] },
            { kind: 'unreadable' as const, triedAtMs: 1, returned: 2 },
            { kind: 'plugin-missing' as const, triedAtMs: 1, hosts: [] },
        ]) {
            const root = document.createElement('div');
            boot(root, async () => quotedStall({ fetch, itemHint: QUOTED.slice(0, 12) }));
            await flush();
            expect(itemNote(root), fetch.kind).toBe(ITEM_HINT_UNREAD);
            expect(itemFace(root), fetch.kind).toBeNull();
        }
    });

    it('answers at once on a failure screen, without waiting for the records walk', async () => {
        // The walk never answers: the book is all this link is about.
        const root = document.createElement('div');
        boot(root, async () =>
            bookFailed(
                { manifest: new Promise(() => {}), descriptions: new Promise(() => {}) },
                { itemHint: QUOTED.slice(0, 12) },
            ),
        );
        await flush();
        expect(itemNote(root)).toBe(ITEM_HINT_UNREAD);
    });

    it('says it could not read all of them when the book dropped rows, and opens a listing it did read', async () => {
        const dropped = { kind: 'offers' as const, offers: [QUOTED_OFFER], dropped: 1 };
        const miss = document.createElement('div');
        boot(miss, async () => quotedStall({ fetch: dropped, prices: new Map(), itemHint: 'ab'.repeat(6) }));
        await flush();
        // The page did read the listings, just not all of them.
        expect(itemNote(miss)).toBe(ITEM_HINT_PARTIAL);

        const hit = document.createElement('div');
        boot(hit, async () => quotedStall({ fetch: dropped, prices: new Map(), itemHint: QUOTED.slice(0, 12) }));
        await flush();
        expect(itemFace(hit)).not.toBeNull();
        expect(itemNote(hit)).toBeUndefined();
    });

    it('says the same on a route that never resolved, and on one whose walk stopped early', async () => {
        // `unresolvable` (never spent: the first-stall screen) and
        // `unresolved` (our page cap: `paintStoppedLooking`) both lack a key.
        for (const route of [
            { kind: 'unresolvable' as const, address: ADDR },
            { kind: 'unresolved' as const, address: ADDR },
        ]) {
            const root = document.createElement('div');
            boot(root, async () => ({
                view: {
                    route,
                    overlay: { kind: 'idle' as const },
                    address: ADDR,
                    tokens: new Map(),
                    itemHint: QUOTED.slice(0, 12),
                },
                offers: [],
            }));
            await flush();
            expect(itemNote(root), route.kind).toBe(ITEM_HINT_UNREAD);
        }
    });
});

describe('an-item-link-says-nothing-while-the-stall-is-opening', () => {
    /**
     * The opening frame is painted before anything is read. An address route
     * opens as `unresolved`, which is also the route of a walk that stopped
     * early — so "could not read" would be said on every opening frame of an
     * address link unless `opening` is asked first.
     */
    it('paints no note on the opening frame, for a pubkey link and for an address link', async () => {
        for (const path of [stallPath(PK), stallPath(ADDR)]) {
            window.history.replaceState(null, '', `${path}?item=${QUOTED}`);
            const root = document.createElement('div');
            boot(root, () => new Promise<AppState>(() => {}));
            await flush();
            expect(root.textContent, path).toContain(OPENING_BODY);
            expect(itemNote(root), path).toBeUndefined();
        }
    });
});

describe('a-retry-after-an-unread-item-link-answers-it', () => {
    /**
     * A failure screen offers one control, Retry, and an unread answer used
     * to use the link up: the book came back with the listing in it and no
     * face opened (the critic's T7). Only a read book, or the face, uses it
     * up now; nothing was opened, so nothing the reader closed comes back.
     */
    it('opens the face once Retry reads the book', async () => {
        let loads = 0;
        const root = document.createElement('div');
        boot(root, async () => {
            loads += 1;
            return loads === 1
                ? listedQuotedStall({
                      prices: new Map(),
                      fetch: { kind: 'unreachable', triedAtMs: 1, hosts: [] },
                      itemHint: QUOTED,
                  })
                : listedQuotedStall({ prices: new Map(), itemHint: QUOTED });
        });
        await flush();
        expect(itemNote(root)).toBe(ITEM_HINT_UNREAD);
        (root.querySelector('[data-role="retry"]') as HTMLButtonElement).click();
        await flush();
        expect(loads).toBe(2);
        expect(itemFace(root)).not.toBeNull();
        expect(itemNote(root)).toBeUndefined();
    });

    it('opens it once a waiting address resolves, which is a full load', async () => {
        let loads = 0;
        const root = document.createElement('div');
        boot(root, async () => {
            loads += 1;
            return loads === 1
                ? {
                      view: {
                          route: { kind: 'unresolvable' as const, address: ADDR },
                          overlay: { kind: 'idle' as const },
                          address: ADDR,
                          tokens: new Map(),
                          itemHint: QUOTED,
                      },
                      offers: [],
                  }
                : listedQuotedStall({ prices: new Map(), itemHint: QUOTED });
        });
        await flush();
        expect(itemNote(root)).toBe(ITEM_HINT_UNREAD);
        // `tryResolve` answers a resolve with `refresh()`; a popstate is the
        // same full load from outside.
        window.dispatchEvent(new PopStateEvent('popstate'));
        await flush();
        expect(itemFace(root)).not.toBeNull();
    });

    it('stays used up after a load that read the book, so a Retry does not reopen', async () => {
        let loads = 0;
        const root = document.createElement('div');
        boot(root, async () => {
            loads += 1;
            // First the book holds nothing of that name; the second load
            // holds it. A read book used the link: the second load opens
            // nothing, and the note follows the book that is on screen.
            return loads === 1
                ? quotedStall({ prices: new Map(), itemHint: QUOTED })
                : listedQuotedStall({ prices: new Map(), itemHint: QUOTED });
        });
        await flush();
        expect(itemNote(root)).toBe(ITEM_HINT_UNKNOWN);
        window.dispatchEvent(new PopStateEvent('popstate'));
        await flush();
        expect(itemFace(root)).toBeNull();
        expect(itemNote(root), 'the listing is on the shelf now').toBeUndefined();
    });
});

describe('an-item-note-is-silent-while-a-face-is-up', () => {
    it('hides the note under a face the reader opened, and the link goes with that face', async () => {
        window.history.replaceState(null, '', `${stallPath(ADDR)}?item=${'ab'.repeat(32)}`);
        const root = document.createElement('div');
        boot(root, async () => listedQuotedStall({ prices: new Map(), itemHint: 'ab'.repeat(32) }));
        await flush();
        expect(itemNote(root)).toBe(ITEM_HINT_UNKNOWN);
        (root.querySelector('.item-head') as HTMLButtonElement).click();
        expect(itemFace(root)).not.toBeNull();
        expect(itemNote(root)).toBeUndefined();
        (root.querySelector('[data-role="item-back"]') as HTMLButtonElement).click();
        // Leaving any face takes the link off: it was answered.
        expect(itemNote(root)).toBeUndefined();
        expect(new URL(window.location.href).searchParams.get('item')).toBeNull();
    });
});

describe('an-item-hint-naming-a-withheld-token-says-so', () => {
    it('answers withheld, and opens no face', async () => {
        const root = document.createElement('div');
        boot(root, async () =>
            quotedStall({
                fetch: { kind: 'offers', offers: [{ ...QUOTED_OFFER, tokenId: FIRMA_ID }] },
                tokens: new Map([[FIRMA_ID, quotedMeta(FIRMA_ID, 'Firma')]]),
                prices: new Map(),
                itemHint: FIRMA_ID.slice(0, 12),
            }),
        );
        await flush();
        expect(itemNote(root)).toBe(ITEM_HINT_WITHHELD);
        expect(itemFace(root)).toBeNull();
    });
});

describe('an-item-hint-is-consumed-once-per-load', () => {
    it('does not reopen the face on a refresh of the same load', async () => {
        const root = document.createElement('div');
        boot(root, async () => listedQuotedStall({ prices: new Map(), itemHint: QUOTED.slice(0, 12) }));
        await flush();
        expect(itemFace(root)).not.toBeNull();
        (root.querySelector('[data-role="item-back"]') as HTMLButtonElement).click();
        expect(itemFace(root)).toBeNull();

        window.dispatchEvent(new PopStateEvent('popstate'));
        await flush();
        expect(itemFace(root)).toBeNull();
        expect(itemNote(root)).toBeUndefined();
    });
});

describe('a-closed-item-face-is-not-reopened-by-a-reload', () => {
    /**
     * `?pay=`'s rule on the listing face: a close takes the parameter off, so
     * Back, a tab discard or a wallet hand-off that re-runs the document does
     * not put the face back. `replaceState` with `history.state` passed back,
     * the path and every other parameter kept.
     */
    it('drops the item param when the reader leaves by the back control', async () => {
        const hint = 'ab'.repeat(32);
        window.history.replaceState({ pasted: true }, '', `${stallPath(ADDR)}?m=${hint}&item=${QUOTED.slice(0, 12)}`);
        const root = document.createElement('div');
        boot(root, async () => listedQuotedStall({ prices: new Map(), itemHint: QUOTED.slice(0, 12) }));
        await flush();
        expect(itemFace(root)).not.toBeNull();
        expect(new URL(window.location.href).searchParams.get('item')).not.toBeNull();

        (root.querySelector('[data-role="item-back"]') as HTMLButtonElement).click();
        const url = new URL(window.location.href);
        expect(url.searchParams.get('item')).toBeNull();
        expect(url.searchParams.get('m')).toBe(hint);
        expect(url.pathname).toBe(stallPath(ADDR));
        expect(window.history.state).toEqual({ pasted: true });
    });

    it('drops it when the reader crosses from the listing face to the quote face', async () => {
        window.history.replaceState(null, '', `${stallPath(ADDR)}?item=${QUOTED.slice(0, 12)}`);
        const root = document.createElement('div');
        boot(root, async () => listedQuotedStall({ itemHint: QUOTED.slice(0, 12) }));
        await flush();
        (root.querySelector('[data-role="pay-pointer"]') as HTMLButtonElement).click();
        expect(root.querySelector('[data-role="item-back"]')?.textContent).not.toBe(ITEM_BACK_LISTINGS);
        expect(new URL(window.location.href).searchParams.get('item')).toBeNull();
    });
});

describe('a-closed-pay-sheet-takes-an-ignored-item-param-with-it', () => {
    /**
     * With both parameters well formed the money road wins and `?item=` is
     * never carried (`withUrlParams`; held through the real loader in
     * `app.live.test.ts`). Left behind after the pay sheet's close, it would
     * open a listing face on the next load the buyer never asked for.
     */
    it('drops both on the pay sheet’s close', async () => {
        window.history.replaceState(
            null,
            '',
            `${stallPath(ADDR)}?pay=${QUOTED.slice(0, 12)}&item=${QUOTED.slice(0, 12)}`,
        );
        const root = document.createElement('div');
        boot(root, async () => listedQuotedStall({ payHint: QUOTED.slice(0, 12) }));
        await flush();
        expect(root.querySelector('[data-role="pay"]')).not.toBeNull();
        expect(itemFace(root)).toBeNull();
        (root.querySelector('[data-role="pay-close"]') as HTMLButtonElement).click();
        const url = new URL(window.location.href);
        expect(url.searchParams.get('pay')).toBeNull();
        expect(url.searchParams.get('item')).toBeNull();
    });
});
