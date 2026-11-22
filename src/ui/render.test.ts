// @vitest-environment happy-dom
import { encodeCashAddress } from 'ecashaddrjs';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { brandOnSignProblems, sealPlacementProblems } from '../../scripts/look-seals.mjs';
import { guardSheets } from '../../scripts/served-sheets.mjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetDoorTyping } from './doorTyping';
import { ICON_HERO_SIZE, ICON_HOST, iconUrl } from '../domain/icons';
import {
    BANNED_THEME_PROPS,
    DEFAULT_THEME,
    DEFAULT_THEME_ID,
    NEO_CITY_THEME_ID,
    RURAL_THEME_ID,
    SHIPPED_THEMES,
    decodeTheme,
    themeVars,
    type DecodedTheme,
} from '../domain/theme';

import { qrMatrix } from '../domain/qr';
import type { GenesisAttribution } from '../domain/genesis';
import type {
    BroadcastParams,
    FetchStatus,
    Outpoint,
    PosterFormat,
    StallEvent,
    StallOffer,
    StallView,
    TokenMeta,
} from '../domain/state';
import type { TokenPrice } from '../domain/description';
import { MAX_ACTIVITY_PAGES, MAX_STALL_EVENTS } from '../domain/state';
import { EXPLORER_TX_URL } from '../domain/explorer';
import { OBS_GUIDE_TITLE } from './obsGuide';
import {
    COPY_LINK,
    COPY_LINK_FALLBACK,
    DASHED_PRICE,
    HANDOFF_FINE_PRINT,
    HANDOFF_MAY_PRESELECT,
    HANDOFF_PRICE_IS_NOT_THE_ROW,
    HOME_LEDE,
    HOME_STREAM_LINK,
    DEMO_STALL_ADDRESS,
    SHARE_LEDE,
    STUDIO_DEFAULT_HINT,
    HOME_PASTE_INVALID,
    HOME_SELLER,
    HOME_DEMO_SOON,
    HOME_PASTE_SUBMIT,
    HOME_TITLE,
    LINK_COPIED,
    LINK_UNREADABLE_TITLE,
    MIN_PURCHASE,
    OPEN_ANOTHER_STALL,
    OPEN_BY_DEFAULT,
    PUBLISH_MUST_SIGN,
    PUBLISH_NAME_TOO_LONG,
    PUBLISH_UNAVAILABLE,
    PUBLISH_SAME_LOOK,
    PUBLISH_AFTER_SIGNING,
    PUBLISH_CLOSE,
    UNRESOLVED_TITLE,
    UNRESOLVED_BODY,
    OPEN_IN_CASHTAB,
    OPENING_BY_DEFAULT,
    OPENING_BODY,
    PRICE_FROM,
    SETTINGS_UNREADABLE,
    THEME_UNKNOWN,
    THIS_STALLS_STOCK,
    TOKEN_DECIMALS,
    TOKEN_ID as TOKEN_ID_LABEL,
    TOKEN_TICKER,
    TOKEN_TYPE,
    UNBUYABLE_BADGE,
    UNBUYABLE_LINE_UNCOUNTED,
    TRY_AGAIN,
    UNREACHABLE_BODY,
    UNREADABLE_BODY,
    tokenRate,
    tokenRateBound,
} from './copy';
import {
    MAX_DESCRIPTION_BYTES,
    MAX_PRICED_DESCRIPTION_BYTES,
    MAX_PRICED_SHELVED_DESCRIPTION_BYTES,
    MAX_SURCHARGE_DESCRIPTION_BYTES,
    MAX_SURCHARGE_SHELVED_DESCRIPTION_BYTES,
    MAX_TOLERANCE_DESCRIPTION_BYTES,
    MAX_TOLERANCE_SHELVED_DESCRIPTION_BYTES,
    encodeDescriptionHex,
    encodeRemovalHex,
} from '../domain/description';
import { OP_RETURN_BUDGET, encodeManifestHex } from '../domain/manifest';
import { FIAT_CURRENCIES, QUOTE_UNITS, scaleRate, withSymbol } from '../domain/fiat';
import * as copy from './copy';
import { SHIPPED_ATTACHMENTS, wornAttachments, type ShippedAttachment } from '../domain/attachments';
import { LIST_IN_CASHTAB_LINK, PUBLISH_OPEN_CASHTAB, PUBLISH_OPEN_PAY, DESC_LEDE, DESC_TOO_LONG, DESC_REMOVE, DESC_REMOVE_PAY, descBytesLeft, summaryLine, SUMMARY_WORDS, SUMMARY_NOTHING, TOKEN_DESCRIPTION_LABEL, NFT_GROUPS_TRUNCATED, SECTION_UNSORTED_WHY, itemsForSale } from './copy';
import { SHARE_QR_TOO_LONG, TOKEN_LINK_WARNING, listingsAtThisStall, lowestOfListings, TAB_SHOP, ACTIVITY_NOT_WATCHING, ACTIVITY_GAPS, ACTIVITY_QUIET, EVENT_BOOK, EVENT_OTHER, EVENT_BOOK_CONSUMED, EVENT_BOOK_APPEARED, EVENT_BOOK_BOTH, activityCapped } from './copy';
import { ADDR_COPIED_MS,
    PAY_RATE_MAX_AGE_MS,
    PAY_RECOMPOSE_GRACE_MS,
    PAY_OPEN_GUARD_MS,
    priceTier,
    CARD_FIGURE_CEILINGS,
    ROW_BREAK_CHARS,
    STRIP_BREAK_CHARS,
    ROW_REFLOW_LISTING_CHARS,
    ROW_REFLOW_QUOTE_CHARS,
    cardFigureTier,
    recheckPaySheet,
    renderStall,
    resetIconsForTests,
    stallBaseUrl,
    tokenName,
    tokenTicker,
    overlayMounts,
    describableTokenIds,
    holdsLivePaint,
    itemHintAnswer,
    qrSvg,
    quoteFigure,
    PAY_PILL_CHARS,
    PAY_APART_PILL_CHARS,
    PAY_QR_NARROWEST_PX,
    type PayShown,
} from './render';
import {
    MARQUEE_HOLD_MS,
    MARQUEE_MAX_RUN_MS,
    ROW_MARQUEE,
    ROW_SPEED_PX_PER_S,
    STREAM_MARQUEE,
    STREAM_SPEED_PX_PER_S,
    applyMarquees,
    lastMarqueeRunAheadMs,
    marqueeRunMs,
    resetMarqueesForTests,
    setMarqueeClock,
    setMarqueeMeasure,
} from './marquee';
import { satsForQuote, satsWithSurcharge } from '../domain/fiat';
import { DUST_SATS, formatXec,
    formatXecUngrouped,
} from '../domain/money';
import {
    cashtabPayUrl,
    cashtabPublishUrl,
    payBip21,
    payECashPayUrl,
    payECashPublishUrl,
    publishBip21,
} from '../domain/cashtab';
import { shortTokenId, TOKEN_NAME_MAX_CHARS } from '../domain/text';
import { broadcastCards, broadcastFigure, broadcastRail, broadcastTurns } from './broadcast';
import { encodeMultiPaymentMemoHex, encodePaymentMemoHex } from '../domain/payment';
import { selectionSats as selectionSatsOf } from '../domain/selection';
import { itemLandingUrl, payLandingUrl, stallPath } from '../domain/route';
import { EMBED_HEIGHT, EMBED_WIDTH, embedImagePath, embedSnippet } from '../domain/embed';
import {
    lastDrawnPosterSpec,
    SQUARE_SIZE,
    STREAM_CARD_WIDTH,
    STORY_SIZE,
} from './posterImage';
import { BROADCAST_BRAND, BROADCAST_CAPTION } from './copy';

const PK =
    '03aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa';
// hash160 of the dummy key 02·aa×32 — nobody's, and decodable.
const ADDR = 'ecash:qpjqjm0lasd3k54dmuczp20sr05tsykrlyc3j7hv09';
const TOKEN_ID = 'cd'.repeat(32);
const OUTPOINT: Outpoint = { txid: 'ab'.repeat(32), outIdx: 0 };

const BEANS: TokenMeta = {
    tokenId: TOKEN_ID,
    name: 'Roasted Beans',
    ticker: 'BEAN',
    decimals: 0,
    tokenType: { protocol: 'SLP', type: 'SLP_TOKEN_TYPE_FUNGIBLE' },
};

const OFFER: StallOffer = {
    outpoint: OUTPOINT,
    tokenId: TOKEN_ID,
    atoms: 12n,
    variant: 'PARTIAL',
    askedSats: 1200n * 100n,
    askedAtoms: 1n,
    priceNanoSatsPerAtom: 1200n * 100n * 1_000_000_000n,
};

function handlers() {
    return {
        onOpenShopWindow: vi.fn(),
        onOpenStream: vi.fn(),
        onOpenEmbed: vi.fn(),
        onOpenItem: vi.fn(),
    onItemHow: vi.fn(),
        onRetry: vi.fn(),
        onCloseSheet: vi.fn(),
        onOpenStall: vi.fn(),
        onGoHome: vi.fn(),
        onToggleDefault: vi.fn(),
        onPreviewLook: vi.fn(),
        onOpenPublish: vi.fn(),
        onOpenDescribe: vi.fn(),
        onClosePublish: vi.fn(),
        onOpenPoster: vi.fn(),
        onClosePoster: vi.fn(),
        onChoosePosterFormat: vi.fn(),
        onChoosePosterItem: vi.fn(),
        onSwitchPanel: vi.fn(),
        onTogglePin: vi.fn(),
        onChangeSort: vi.fn(),
        onChangeFilter: vi.fn(),
        onOpenPay: vi.fn(),
        onSwitchShopTab: vi.fn(),
        onZoomIcon: vi.fn(),
    };
}

function paint(view: StallView) {
    const root = document.createElement('div');
    const h = handlers();
    renderStall(root, view, h);
    return { root, h };
}

function idlePubkey(over: Partial<StallView> = {}): StallView {
    return {
        route: { kind: 'pubkey', pubkeyHex: PK, address: ADDR },
        overlay: { kind: 'idle' },
        tokens: new Map(),
        address: ADDR,
        ...over,
    };
}

/*
 * The name sheet's two pickers, read and pressed as a *person* would — the
 * pressed segment, the pressed chip. Six tests used to query
 * `select[name="theme"]` and set `.value`, which pinned the element rather
 * than the rule and went red the day the design became a segmented control.
 * What the rules actually say is: the pressed look is the
 * painted look, changing it hides the same-look note, a place holds at most
 * one decoration, and the record carries what is pressed.
 */
function pressedLook(root: HTMLElement): number | undefined {
    const on = root.querySelector('[data-role="theme-picker"] [aria-pressed="true"]');
    const id = on?.getAttribute('data-theme-id');
    return id === null || id === undefined ? undefined : Number(id);
}

function pickLook(root: HTMLElement, themeId: number): void {
    const button = root.querySelector<HTMLButtonElement>(`[data-role="look-${themeId}"]`);
    expect(button, `no segment for look ${themeId}`).not.toBeNull();
    button!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
}

/** The chips of one place, by the bit each one publishes. */
function decorChips(root: HTMLElement, slot: string): HTMLButtonElement[] {
    return [
        ...root.querySelectorAll<HTMLButtonElement>(
            `[data-role="decor-${slot}"] .dec [data-bit]`,
        ),
    ];
}

function pressedDecor(root: HTMLElement, slot: string): number[] {
    return decorChips(root, slot)
        .filter((chip) => chip.getAttribute('aria-pressed') === 'true')
        .map((chip) => Number(chip.getAttribute('data-bit')));
}

function pressDecor(root: HTMLElement, slot: string, bit: number): void {
    const chip = root.querySelector<HTMLButtonElement>(`[data-role="decor-${slot}-${bit}"]`);
    expect(chip, `no chip for ${slot} bit ${bit}`).not.toBeNull();
    chip!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
}

/** Direct-child notes from `settingsNotes`. Handoff fine print sits inside a row. */
function settingsFineCopy(root: HTMLElement): string[] {
    return [...root.querySelectorAll('.stall-body > p.fine')].map(
        (node) => node.textContent ?? '',
    );
}

describe('empty vs unreachable', () => {
    it('empty has "This stall is empty" and no unreachable copy', () => {
        const { root, h } = paint(
            idlePubkey({
                fetch: { kind: 'empty' },
                stallName: "Nato's Corner",
            }),
        );
        const text = root.textContent ?? '';
        expect(text).toContain(EMPTY_TITLE);
        expect(text).toContain(LIST_FIRST_LABEL);
        expect(text).not.toContain(UNREACHABLE_BODY);
        expect(root.querySelector('button.buy')).toBeNull();
        expect(h.onRetry).not.toHaveBeenCalled();
        // The retry control is shared with the failure screens and is not what
        // separates them: an empty stall carries it so a genuine sell-out can
        // clear, now that a live empty answer is no longer applied. What must
        // never appear here is the claim that no index answered, and the box
        // naming the hosts we failed to reach.
        expect(root.querySelector('[data-role="retry"]')).not.toBeNull();
        expect(root.querySelector('.hosts')).toBeNull();
    });

    it('unreachable has "We can\'t read prices" and must not contain "This stall is empty"', () => {
        const { root } = paint(
            idlePubkey({
                fetch: {
                    kind: 'unreachable',
                    triedAtMs: 0,
                    hosts: [{ host: 'chronik-native1.fabien.cash', result: 'timeout' }],
                },
            }),
        );
        const text = root.textContent ?? '';
        expect(text).toContain(UNREACHABLE_BODY);
        expect(text).not.toContain(EMPTY_TITLE);
        expect(text).toContain('chronik-native1.fabien.cash');
        expect(text).toContain(TRY_AGAIN);
        expect(root.querySelector('button.buy')).toBeNull();
    });

    /*
     * Amended with the load path: the failure screen used to be handed a
     * session-cached name and token list, and painted the remembered shop as
     * placeholder rows behind the message. It is handed neither now — a shop
     * an earlier visit saw may have closed since — so the name is a settings
     * record this load walked to, and there are no item names at all.
     */
    it('unreachable keeps the name this load read, and names no item it did not', () => {
        const { root, h } = paint(
            idlePubkey({
                fetch: {
                    kind: 'unreachable',
                    triedAtMs: Date.UTC(2026, 0, 1, 17, 42, 6),
                    hosts: [{ host: 'chronik-native2.fabien.cash', result: 'timeout' }],
                },
                stallName: "Nato's Corner",
                tokens: new Map([[TOKEN_ID, BEANS]]),
            }),
        );
        const text = root.textContent ?? '';
        expect(text).toContain(UNREACHABLE_BODY);
        expect(text).not.toContain(EMPTY_TITLE);
        expect(text).toContain("Nato's Corner");
        expect(text, 'no listing was read, so no listing is named').not.toContain(
            'Roasted Beans',
        );
        expect(text).not.toContain(DASHED_PRICE);
        expect(root.querySelector('.stall button.buy')).toBeNull();
        expect(text).not.toContain(OPEN_IN_CASHTAB);
        const retry = [...root.querySelectorAll('button')].find(
            (node) => node.textContent === TRY_AGAIN,
        ) as HTMLButtonElement;
        retry.click();
        expect(h.onRetry).toHaveBeenCalledTimes(1);
        expect(h.onOpenItem).not.toHaveBeenCalled();
    });
});

describe('plugin-missing-is-not-empty', () => {
    /**
     * The rule this name carries is unchanged: a node without the offer plugin
     * is our failure and never a stall with nothing in it. What it may not
     * borrow any more is `UNREACHABLE_BODY` — that node answered, and saying
     * no index did was our own situation described as the network's.
     */
    it('says our own failure, and never that the stall is empty', () => {
        const { root } = paint(
            idlePubkey({
                fetch: {
                    kind: 'plugin-missing',
                    triedAtMs: 1,
                    hosts: [
                        {
                            host: 'chronik.e.cash',
                            result: 'plugin-missing',
                        },
                    ],
                },
            }),
        );
        const text = root.textContent ?? '';
        expect(text).toContain(copy.PLUGIN_MISSING_BODY);
        expect(text).not.toContain(EMPTY_TITLE);
        expect(text).toContain('plugin-missing');
        expect(root.querySelector('button.buy')).toBeNull();
    });
});

describe('a-hosts-box-draws-no-conclusion-about-what-answered', () => {
    /**
     * The box printed one error's verdict onto every host, so a
     * `plugin-missing` read reported three nodes without the plugin when the
     * failover had stopped at the first that answered. `hostAttempts` now
     * answers an empty list for everything but the exhaustion error, and the
     * box says a sentence instead.
     *
     * The FIRST wording of that sentence said "one of the nodes answered
     * with this", which contradicted `UNREACHABLE_BODY` — "No index
     * answered" — two paragraphs above it on the screen they share, and was
     * simply false on every path that reaches an empty list without a node
     * answering at all: a chronik 4xx, a decode failure, anything
     * `resolveSeller` throws. Nothing asserted any of it, so the refuted
     * claim could have been reinstated with the suite green (critic,
     * 2026-09-20).
     */
    const failureText = (kind: 'unreachable' | 'plugin-missing'): string =>
        paint(
            idlePubkey({
                fetch: { kind, triedAtMs: 1, hosts: [] },
            }),
        ).root.textContent ?? '';

    it('says the mechanism on both failure screens and claims no answer', () => {
        for (const kind of ['unreachable', 'plugin-missing'] as const) {
            const text = failureText(kind);
            expect(text, kind).toContain(copy.HOSTS_NOT_ATTRIBUTED);
            /*
             * The PROPERTY, not a blacklist of one dead literal — a
             * reviewer's point, and a fair one: the first version pinned
             * the absence of the previous wording's exact phrase, which
             * "a node replied with this" walks straight through.
             *
             * What may never appear is the CLAIM. The sentence prints on
             * the screen headlined "No index answered", and it prints on
             * paths where nothing answered at all, so any form of
             * "answered" in it is the collapse this box exists to avoid.
             */
            expect(
                /answer/i.test(copy.HOSTS_NOT_ATTRIBUTED),
                'the sentence may not turn on whether a node answered',
            ).toBe(false);
        }
        // And the two screens still say their own different thing, which is
        // what the sentence must not step on.
        expect(failureText('unreachable')).toContain(copy.UNREACHABLE_BODY);
        expect(failureText('plugin-missing')).toContain(copy.PLUGIN_MISSING_BODY);
    });

    it('prints observed rows instead when every host really was asked', () => {
        const text =
            paint(
                idlePubkey({
                    fetch: {
                        kind: 'unreachable',
                        triedAtMs: 1,
                        hosts: [{ host: 'chronik.e.cash', result: 'error' }],
                    },
                }),
            ).root.textContent ?? '';
        expect(text).toContain('chronik.e.cash');
        expect(text, 'a named row needs no sentence about attribution').not.toContain(
            copy.HOSTS_NOT_ATTRIBUTED,
        );
    });
});

describe('invalid is not empty', () => {
    it('says the link is unreadable and shows the raw param', () => {
        const raw = 'not-a-seller';
        const { root } = paint({
            route: { kind: 'invalid', raw },
            overlay: { kind: 'idle' },
            tokens: new Map(),
        });
        const text = root.textContent ?? '';
        expect(text).toContain(LINK_UNREADABLE_TITLE);
        expect(text).toContain(raw);
        expect(text).not.toContain(EMPTY_TITLE);
        expect(text).not.toContain(UNREACHABLE_BODY);
        expect(root.querySelector('button.buy')).toBeNull();
    });
});

describe('unresolvable', () => {
    it('is the first-stall checklist for the seller who pasted it', () => {
        const { root } = paint({
            route: { kind: 'unresolvable', address: ADDR },
            overlay: { kind: 'idle' },
            tokens: new Map(),
            pasted: true,
        });
        const text = root.textContent ?? '';
        expect(text).toContain(copy.FIRST_STALL_HEADER);
        expect(text).toContain(ADDR);
        // Listing is now a link, not a sentence to read and act on separately.
        expect(root.querySelector('[data-role="list-in-cashtab"]')).not.toBeNull();
        expect(text).not.toContain(EMPTY_TITLE);
        expect(text).not.toContain(UNREACHABLE_BODY);
        expect(root.querySelector('button.buy')).toBeNull();
    });
});

describe('unresolved-without-fetch-is-not-no-index-answered', () => {
    /**
     * `resolveSeller` returns `unresolved` when the address walk hits
     * `MAX_HISTORY_PAGES`, and `loadCurrent` then paints that route with **no
     * fetch** — it never asked agora anything. The index answered every page we
     * requested; we stopped requesting. Sending that to the unreachable screen
     * printed "No index answered", which is our own cap reported as the
     * network's failure.
     *
     * Reachable exactly when a stall is doing well: takes pay the maker as
     * ordinary outputs, not as spends, so the one transaction that reveals the
     * key sinks below the cap while the shop fills with sales.
     */
    it('says we stopped reading, and blames no host for it', () => {
        const { root } = paint({
            route: { kind: 'unresolved', address: ADDR },
            overlay: { kind: 'idle' },
            address: ADDR,
            tokens: new Map(),
        });
        const text = root.textContent ?? '';
        expect(text).toContain(UNRESOLVED_TITLE);
        expect(text).toContain(UNRESOLVED_BODY);
        expect(text, 'the index answered').not.toContain(UNREACHABLE_BODY);
        expect(text, 'this is not a seller who never spent').not.toContain(
            copy.FIRST_STALL_HEADER,
        );
        expect(text, 'and not a seller with nothing for sale').not.toContain(
            EMPTY_TITLE,
        );
        // Nothing failed to answer, so there is no host to list.
        expect(root.querySelector('.hosts')).toBeNull();
        // A new spend from this address lands on page 0, so asking again works.
        expect(root.querySelector('[data-role="retry"]')).not.toBeNull();
        expect(text).toContain(ADDR);
    });
});

describe('unresolved address is unreachable not unresolvable', () => {
    it('paints our failure, not never-spent', () => {
        const { root } = paint({
            route: { kind: 'unresolved', address: ADDR },
            fetch: {
                kind: 'unreachable',
                triedAtMs: 1,
                hosts: [{ host: 'chronik-native1.fabien.cash', result: 'timeout' }],
            },
            overlay: { kind: 'idle' },
            address: ADDR,
            tokens: new Map(),
        });
        const text = root.textContent ?? '';
        expect(text).toContain(UNREACHABLE_BODY);
        expect(text).not.toContain(copy.FIRST_STALL_HEADER);
        expect(text).not.toContain(EMPTY_TITLE);
        expect(text).toContain(ADDR);
        expect(text).toContain(TRY_AGAIN);
    });
});

describe('asked-amount-not-covered', () => {
    it('theme vars never set banned properties; price and buy live in the stall', () => {
        const { root, h } = paint(
            idlePubkey({
                fetch: { kind: 'offers', offers: [OFFER] },
                stallName: "Nato's Corner",
                tokens: new Map([[TOKEN_ID, BEANS]]),
            }),
        );
        const stall = root.querySelector('.stall') as HTMLElement | null;
        expect(stall).not.toBeNull();
        for (const banned of BANNED_THEME_PROPS) {
            expect(stall!.style.getPropertyValue(banned)).toBe('');
            expect(stall!.style.cssText).not.toContain(banned);
        }
        const price = stall!.querySelector('[data-role="price"], .item-x');
        const row = stall!.querySelector('button.item-head');
        expect(price).not.toBeNull();
        expect(price!.textContent).toBe('1,200');
        expect(row).not.toBeNull();
        expect(stall!.contains(price!)).toBe(true);
        expect(stall!.contains(row!)).toBe(true);
        expect((row as HTMLButtonElement).disabled).toBe(false);

        (row as HTMLButtonElement).click();
        expect(h.onOpenItem).toHaveBeenCalledWith(TOKEN_ID, 'listings');
    });

    it('lets an expanded row span the grid so the neighbour keeps its price', () => {
        // A different token: two offers of one token are one card now, and
        // this test is about a card's expansion beside another card.
        const neighbour: StallOffer = {
            ...OFFER,
            tokenId: OTHER_TOKEN,
            outpoint: { txid: OUTPOINT.txid, outIdx: 1 },
        };
        const view = idlePubkey({
            fetch: { kind: 'offers', offers: [OFFER, neighbour] },
            overlay: { kind: 'item', tokenId: TOKEN_ID, rail: 'listings' },
            tokens: new Map([
                [TOKEN_ID, BEANS],
                [OTHER_TOKEN, { ...TEA, tokenType: BEANS.tokenType }],
            ]),
            recordTheme: decodeTheme(RURAL_THEME_ID),
        });
        const { root } = paint(view);
        const stall = root.querySelector('.stall') as HTMLElement;
        // The face replaces the rows outright: no card shares a grid with it,
        // so there is no neighbour for an opened item to crush.
        expect(stall.querySelectorAll('.item')).toHaveLength(0);
        const prices = stall.querySelectorAll('[data-role="price"]');
        expect(prices).toHaveLength(1);
        expect(prices[0]?.textContent).toBe('1,200');
        // Closed, both cards are back, each with its own figure.
        const closed = paint({ ...view, overlay: { kind: 'idle' } }).root;
        expect(closed.querySelectorAll('.item')).toHaveLength(2);
        const both = closed.querySelectorAll('[data-role="price"]');
        expect(both).toHaveLength(2);
        expect(both[0]?.textContent).toBe('1,200');
        expect(both[1]?.textContent).toBe('1,200');
        // Whether the span actually keeps it on screen is a browser fact this
        // runner cannot see: happy-dom does not lay out. What is asserted here
        // is that the neighbour and its price are still rendered at all.
    });
});

describe('handoff-does-not-claim-this-maker-is-selected', () => {
    /**
     * The sheet used to precede a signature on this origin. It now precedes
     * Cashtab's order book, which preselects the cheapest offer the viewer can
     * afford and never labels which maker a row belongs to. A sheet that reads
     * like a checkout would be promising an outcome Stall cannot deliver.
     */
    it('sends the buyer to the token page, says another seller may be preselected, and names the price to look for', () => {
        const { root, h } = paint(
            idlePubkey({
                fetch: { kind: 'offers', offers: [OFFER] },
                overlay: { kind: 'item', tokenId: TOKEN_ID, rail: 'listings' },
                stallName: "Nato's Corner",
                tokens: new Map([[TOKEN_ID, BEANS]]),
            }),
        );
        const text = root.textContent ?? '';
        expect(text).toContain('1,200 XEC');
        expect(text).toContain(MIN_PURCHASE);
        expect(text).toContain(THIS_STALLS_STOCK);
        expect(text).toContain('1 BEAN');
        expect(text).toContain('12 left');
        expect(text).toContain(HANDOFF_MAY_PRESELECT);
        expect(text).toContain(HANDOFF_PRICE_IS_NOT_THE_ROW);
        expect(text).not.toContain('priced at 1,200');
        expect(text).toContain(HANDOFF_FINE_PRINT);

        // This origin builds nothing, so it has no fee of its own to quote.
        expect(text).not.toContain('Network fee');

        const detail = root.querySelector('[data-role="item-face"]') as HTMLElement;
        expect(detail).not.toBeNull();
        expect(detail.textContent).toContain(HANDOFF_MAY_PRESELECT);
        expect(detail.textContent).toContain(HANDOFF_PRICE_IS_NOT_THE_ROW);

        const cta = detail.querySelector('a.buy') as HTMLAnchorElement;
        expect(cta).not.toBeNull();
        expect(cta.textContent).toBe(OPEN_IN_CASHTAB);
        // No action=BUY: that deep link picks a maker for the buyer.
        expect(cta.href).toBe(`https://cashtab.com/#/token/${TOKEN_ID}`);
        expect(cta.href).not.toContain('action=');
        expect(cta.href).not.toContain('quantity=');
        expect(cta.rel).toContain('noopener');

        // Both disclosure lines sit with the link, in the expander, not a sheet.
        expect(root.querySelector('.sheet')).toBeNull();
        const back = root.querySelector('[data-role="item-back"]') as HTMLButtonElement;
        back.click();
        expect(h.onCloseSheet).toHaveBeenCalledTimes(1);
        expect(h.onOpenItem).not.toHaveBeenCalled();
    });
});

describe('home is not an unreadable link', () => {
    it('paints a landing with no identity at the apex', () => {
        const { root } = paint({
            route: { kind: 'home' },
            overlay: { kind: 'idle' },
            tokens: new Map(),
        });
        const text = root.textContent ?? '';
        expect(text).toContain(HOME_LEDE);
        // The two intro paragraphs became three chips and one trust line
        // (Stall Design, direction D) — the same facts, scannable.
        expect(text).toContain(copy.HOME_KICKER);
        for (const chip of copy.HOME_CHIPS) {
            expect(text).toContain(chip);
        }
        expect(text).toContain(HOME_PASTE_SUBMIT);
        expect(text).not.toContain(LINK_UNREADABLE_TITLE);
        expect(root.querySelector('[data-role="copy-link"]')).toBeNull();
        expect(document.title).toBe(HOME_TITLE);
    });

    it('invalid paste does not call onOpenStall', () => {
        const { root, h } = paint({
            route: { kind: 'home' },
            overlay: { kind: 'idle' },
            tokens: new Map(),
        });
        const input = root.querySelector('.paste-in') as HTMLInputElement;
        const form = root.querySelector('form.paste') as HTMLFormElement;
        input.value = 'not-a-seller';
        form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
        expect(h.onOpenStall).not.toHaveBeenCalled();
        expect(root.textContent).toContain(HOME_PASTE_INVALID);
    });

    it('valid paste calls onOpenStall with the trimmed address', () => {
        const { root, h } = paint({
            route: { kind: 'home' },
            overlay: { kind: 'idle' },
            tokens: new Map(),
        });
        const input = root.querySelector('.paste-in') as HTMLInputElement;
        const form = root.querySelector('form.paste') as HTMLFormElement;
        input.value = `  ${ADDR}  `;
        form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
        expect(h.onOpenStall).toHaveBeenCalledTimes(1);
        expect(h.onOpenStall).toHaveBeenCalledWith(ADDR, true);
        expect(root.textContent).not.toContain(HOME_PASTE_INVALID);
    });
});

describe('opening-is-not-empty-or-unreachable', () => {
    it('says the stall is being opened, not empty and not down', () => {
        const { root } = paint(
            idlePubkey({
                fetch: { kind: 'opening' },
                stallName: "Nato's Corner",
            }),
        );
        const text = root.textContent ?? '';
        expect(text).toContain(OPENING_BODY);
        expect(text).toContain("Nato's Corner");
        expect(text).not.toContain(EMPTY_TITLE);
        expect(text).not.toContain(UNREACHABLE_BODY);
        expect(text).not.toContain(TRY_AGAIN);
        expect(root.querySelector('button.buy')).toBeNull();
    });

    it('unresolved opening is not never-spent and not unreachable', () => {
        const { root } = paint({
            route: { kind: 'unresolved', address: ADDR },
            fetch: { kind: 'opening' },
            overlay: { kind: 'idle' },
            address: ADDR,
            tokens: new Map(),
        });
        const text = root.textContent ?? '';
        expect(text).toContain(OPENING_BODY);
        expect(text).toContain(ADDR);
        expect(text).not.toContain(copy.FIRST_STALL_HEADER);
        expect(text).not.toContain(UNREACHABLE_BODY);
        expect(text).not.toContain(EMPTY_TITLE);
    });

    it('unnamed pubkey opening puts the address in the header, not the site name', () => {
        const { root } = paint(idlePubkey({ fetch: { kind: 'opening' } }));
        expect(root.querySelector('.stall-name')?.textContent).toBe(ADDR);
        expect(document.title).toBe(ADDR);
        expect(document.title).not.toBe(HOME_TITLE);
        expect(root.textContent).toContain(OPENING_BODY);
    });
});

describe('document-title-follows-identity', () => {
    it('uses the stall name when it has one, and a kind title otherwise', () => {
        paint(
            idlePubkey({
                fetch: { kind: 'empty' },
                stallName: "Nato's Corner",
            }),
        );
        expect(document.title).toBe("Nato's Corner");

        paint({
            route: { kind: 'home' },
            overlay: { kind: 'idle' },
            tokens: new Map(),
        });
        expect(document.title).toBe(HOME_TITLE);

        paint({
            route: { kind: 'invalid', raw: 'nope' },
            overlay: { kind: 'idle' },
            tokens: new Map(),
        });
        expect(document.title).toBe(LINK_UNREADABLE_TITLE);
    });

    /**
     * The case every stall on chain is in today: a name comes from a manifest,
     * and nothing can publish one yet. Falling back to the site name here gives
     * every seller the apex's title, which is what an unfurled link shows.
     */
    it('names the stall by its address when no manifest has named it', () => {
        const offers = paint(idlePubkey({ fetch: { kind: 'offers', offers: [OFFER] } }));
        expect(document.title).toBe(ADDR);
        expect(document.title).not.toBe(HOME_TITLE);
        expect(offers.root.querySelector('.stall-name')?.textContent).toBe(ADDR);

        paint(idlePubkey({ fetch: { kind: 'empty' } }));
        expect(document.title).toBe(ADDR);
        expect(document.title).not.toBe(HOME_TITLE);

        paint(idlePubkey({ fetch: { kind: 'opening' } }));
        expect(document.title).toBe(ADDR);
        expect(document.title).not.toBe(HOME_TITLE);
    });
});

describe('empty-unnamed-is-still-this-seller', () => {
    it('puts the address in the header when no manifest has named the stall', () => {
        const { root } = paint(idlePubkey({ fetch: { kind: 'empty' } }));
        const name = root.querySelector('.stall-name') as HTMLElement | null;
        expect(name).not.toBeNull();
        expect(name!.textContent).toBe(ADDR);
        expect(root.textContent).toContain(EMPTY_TITLE);
        expect(root.textContent).toContain(LIST_FIRST_LABEL);
        // The share block moved behind the Studio tab with the rest of the
        // seller tools; the storefront stays pure for a visitor.
        expect(root.querySelector('[data-role="copy-link"]')).toBeNull();
        expect(document.title).toBe(ADDR);
        expect(document.title).not.toBe(HOME_TITLE);
    });
});

describe('unreachable-without-a-manifest-name', () => {
    /*
     * Amended with the load path (was `cached-unreachable-without-manifest-name`):
     * a failure screen is no longer handed the token metadata an earlier visit
     * cached, so there are no remembered item names to paint. What is asserted
     * is what survives — the stall is titled by its own route, and nothing on
     * the screen claims to know its stock.
     */
    it('keeps the address in the header and claims no stock', () => {
        const { root } = paint(
            idlePubkey({
                fetch: {
                    kind: 'unreachable',
                    triedAtMs: 1,
                    hosts: [{ host: 'chronik-native2.fabien.cash', result: 'timeout' }],
                },
                tokens: new Map([[TOKEN_ID, BEANS]]),
            }),
        );
        const name = root.querySelector('.stall-name') as HTMLElement | null;
        expect(name).not.toBeNull();
        expect(name!.textContent).toBe(ADDR);
        expect(root.textContent).not.toContain('Roasted Beans');
        expect(root.textContent).not.toContain(DASHED_PRICE);
        expect(root.textContent).toContain(UNREACHABLE_BODY);
        expect(root.querySelector('.stall button.buy')).toBeNull();
        expect(root.textContent).not.toContain(OPEN_IN_CASHTAB);
        expect(document.title).toBe(ADDR);
        expect(document.title).not.toBe(HOME_TITLE);
    });
});

describe('copy-link', () => {
    it('is behind the studio tab, not on the storefront or the apex', () => {
        const home = paint({
            route: { kind: 'home' },
            overlay: { kind: 'idle' },
            tokens: new Map(),
        }).root;
        expect(home.querySelector('[data-role="copy-link"]')).toBeNull();

        // The shop tab is pure storefront (owner's call, 2026-08-30).
        const shop = paint(
            idlePubkey({
                fetch: { kind: 'empty' },
                stallName: "Nato's Corner",
            }),
        ).root;
        expect(shop.querySelector('[data-role="copy-link"]')).toBeNull();

        const studio = paint(
            idlePubkey({
                fetch: { kind: 'empty' },
                stallName: "Nato's Corner",
                panel: 'studio',
            }),
        ).root;
        expect(studio.querySelector('[data-role="copy-link"]')).not.toBeNull();
        expect(studio.textContent).toContain(COPY_LINK);
    });

    /**
     * The copy action sits above the code on every screen that paints the
     * control: the studio, and the waiting-screen footers (`stallFooter`
     * defaults `share` to true off the pubkey route — the unresolved screen,
     * and opening/unreachable reached from it; `unresolvable` opts out). The
     * 240px QR used to come first and push the field below the fold, which
     * made the most-used action the least reachable — and nothing would have
     * gone red if the order regressed, so this is the pin.
     */
    it('the-copy-action-precedes-the-code-on-every-screen-that-shares', () => {
        const screens = [
            paint(idlePubkey({ fetch: { kind: 'empty' }, panel: 'studio' })).root,
            paint({
                route: { kind: 'unresolved', address: ADDR },
                overlay: { kind: 'idle' },
                address: ADDR,
                tokens: new Map(),
            }).root,
        ];
        for (const root of screens) {
            const share = root.querySelector('[data-role="copy-link"]')!;
            expect(share, 'the screen paints the share control').not.toBeNull();
            const field = share.querySelector('.share-url')!;
            const qr = share.querySelector('svg.share-qr')!;
            expect(field).not.toBeNull();
            expect(qr).not.toBeNull();
            expect(
                field.compareDocumentPosition(qr) &
                    Node.DOCUMENT_POSITION_FOLLOWING,
                'the field comes before the code',
            ).toBeTruthy();
        }
    });

    it('falls back to a selectable field when clipboard is missing', () => {
        const original = navigator.clipboard;
        Object.defineProperty(navigator, 'clipboard', {
            configurable: true,
            value: undefined,
        });
        try {
            const { root } = paint(
                idlePubkey({
                    fetch: { kind: 'empty' },
                    panel: 'studio',
                }),
            );
            const btn = root.querySelector('.share button.mini') as HTMLButtonElement;
            btn.click();
            expect(root.textContent).toContain(COPY_LINK_FALLBACK);
            expect(root.textContent).not.toContain(LINK_COPIED);
        } finally {
            Object.defineProperty(navigator, 'clipboard', {
                configurable: true,
                value: original,
            });
        }
    });
});

describe('the-share-card-carries-an-embed-snippet', () => {
    /**
     * The cheapest widget: one line of HTML, a picture that opens the stall,
     * on the Share card beside the link. The picture is the painted look's
     * card at this origin, the link is the bare stall URL, the name is
     * attribute-escaped, and the field is readonly with a copy control.
     */
    it('paints a readonly field holding one anchor around the look’s card, name escaped', () => {
        const { root } = paint(
            idlePubkey({
                fetch: { kind: 'empty' },
                panel: 'studio',
                stallName: 'Riverside & "Co" <x>',
                // The code lives on its own sheet since round 16.
                overlay: { kind: 'embed' },
            }),
        );
        const card = root.querySelector('[data-role="embed-sheet"]') as HTMLElement;
        const field = card.querySelector('[data-role="embed-code"]') as HTMLTextAreaElement;
        expect(field).not.toBeNull();
        expect(field.readOnly).toBe(true);
        expect(field.value).toBe(
            `<a href="${stallBaseUrl()}"><img src="${location.origin}/og/stall-modern.png" alt="Riverside &amp; &quot;Co&quot; &lt;x&gt; on Stall" width="600" height="315"></a>`,
        );
        expect(card.querySelector('[data-role="embed-copy"]')).not.toBeNull();
        expect(card.textContent).toContain(copy.SHARE_EMBED_LEDE);
        // The lede says the picture does not change: a still is not a shop.
        expect(copy.SHARE_EMBED_LEDE).toContain('does not change');
    });
});

describe('the-studio-is-three-cards-and-a-preference', () => {
    /**
     * Name & look, Items & prices, Share — then the browser preference with
     * no heading, because it is this browser's and not the stall's. The
     * body's direct children are exactly those, in that order: a containment
     * fence, proved red by planting a paragraph between two cards.
     */
    it('paints the three cards and the preference, and nothing else in the body', () => {
        const { root } = paint(
            idlePubkey({ fetch: { kind: 'empty' }, panel: 'studio' }),
        );
        const body = root.querySelector('main.studio') as HTMLElement;
        const kinds = [...body.children].map(
            (child) => child.getAttribute('data-role') ?? child.className,
        );
        expect(kinds).toEqual([
            'fine studio-lede',
            'studio-card-name',
            'studio-card-items',
            'studio-card-share',
            'pref studio-browser',
        ]);
        const name = body.querySelector('[data-role="studio-card-name"]')!;
        expect(name.querySelector('.scard-t')?.textContent).toBe(copy.STUDIO_CARD_NAME);
        expect(name.querySelector('[data-role="studio-open-publish"]')?.textContent).toBe(copy.STUDIO_CHANGE);
        expect(name.querySelector('[data-role="studio-look-row"]')?.textContent).toContain('Modern');
        const share = body.querySelector('[data-role="studio-card-share"]')!;
        expect(share.querySelector('.scard-t')?.textContent).toBe(copy.STUDIO_CARD_SHARE);
        expect(share.querySelector('[data-role="copy-link"]')).not.toBeNull();
        // Four doors in one dress (round 16), each opening its own sheet; the
        // recipe and the embed code left the card with them.
        const doors = [...share.querySelectorAll('[data-role="studio-tools"] > button.tool')];
        expect(doors.map((door) => door.getAttribute('data-role'))).toEqual([
            'open-poster',
            'studio-open-window',
            'studio-open-stream',
            'studio-open-embed',
        ]);
        expect(doors.map((door) => door.querySelector('.tool-t')?.textContent)).toEqual([
            copy.POSTER_OPEN,
            copy.WINDOW_OPEN,
            OBS_GUIDE_TITLE,
            copy.STUDIO_TOOL_EMBED,
        ]);
        expect(share.querySelector('[data-role="obs-guide"]')).toBeNull();
        expect(share.querySelector('[data-role="embed-code"]')).toBeNull();
        const pref = body.querySelector('.studio-browser')!;
        expect(pref.querySelector('[data-role="studio-default-stall"]')).not.toBeNull();
        expect(pref.textContent).toContain(STUDIO_DEFAULT_HINT);
        // A studio head never answers a shop-category query.
        for (const head of root.querySelectorAll('.section-head')) {
            expect(head.getAttribute('data-role')).toBeNull();
        }
    });
});

describe('a-studio-item-names-its-ticker-and-short-id', () => {
    /*
     * The owner, 2026-09-25: a list of names alone cannot tell apart two
     * tokens that share a name or a ticker. Under the name, one line: the
     * screened ticker and a glance at the id — the id alone with no ticker,
     * and no line at all where the name already fell back to the id.
     */
    const TWIN_A = 'a1'.repeat(30) + 'aaaa';
    const TWIN_B = 'b2'.repeat(30) + 'bbbb';
    const PLAIN = 'c3'.repeat(32);
    const NFT = 'd4'.repeat(32);
    const BARE = 'e5'.repeat(32);
    const twin = (tokenId: string): TokenMeta => ({ tokenId, name: 'Honey', ticker: 'HNY', decimals: 0 });
    const tokens = new Map<string, TokenMeta>([
        [TWIN_A, twin(TWIN_A)],
        [TWIN_B, twin(TWIN_B)],
        [PLAIN, { tokenId: PLAIN, name: 'Candle', ticker: '', decimals: 0 }],
        [NFT, {
            tokenId: NFT,
            name: 'Card no. 7',
            ticker: 'CARD',
            decimals: 0,
            tokenType: { protocol: 'SLP', type: 'SLP_TOKEN_TYPE_NFT1_CHILD' },
        }],
    ]);
    const rowOf = (root: HTMLElement, id: string) =>
        root.querySelector(`[data-role="studio-item"][data-token-id="${id}"]`) as HTMLElement;
    const idLine = (root: HTMLElement, id: string) =>
        rowOf(root, id).querySelector('[data-role="studio-item-id"]');

    it('tells two tokens of one name and one ticker apart by their short ids', () => {
        const { root } = paint(
            idlePubkey({
                fetch: { kind: 'empty' },
                descriptions: new Map([TWIN_A, TWIN_B, PLAIN, NFT, BARE].map((id) => [id, 'Words'])),
                tokens,
                panel: 'studio',
            }),
        );
        const a = idLine(root, TWIN_A);
        const b = idLine(root, TWIN_B);
        expect(a?.textContent).toBe(`HNY · ${shortTokenId(TWIN_A)}`);
        expect(b?.textContent).toBe(`HNY · ${shortTokenId(TWIN_B)}`);
        expect(a?.textContent).not.toBe(b?.textContent);
        expect(a?.classList.contains('tid')).toBe(true);
        // The short id is its own span, never translated; the full id is a
        // citation in its title, not a destination.
        const hex = a?.querySelector('[translate="no"]');
        expect(hex?.textContent).toBe(shortTokenId(TWIN_A));
        expect(a?.getAttribute('title')).toBe(TWIN_A);
        expect(a?.querySelector('a, button')).toBeNull();
        // It sits under the name, inside the row's words.
        expect(a?.previousElementSibling?.classList.contains('nm')).toBe(true);
        // NFTs count too.
        expect(idLine(root, NFT)?.textContent).toBe(`CARD · ${shortTokenId(NFT)}`);
    });

    it('shows the short id alone for a token with no ticker', () => {
        const { root } = paint(
            idlePubkey({ fetch: { kind: 'empty' }, descriptions: new Map([[PLAIN, 'Words']]), tokens, panel: 'studio' }),
        );
        expect(idLine(root, PLAIN)?.textContent).toBe(shortTokenId(PLAIN));
    });

    it('prints no id line for a token whose genesis this page never read', () => {
        const { root } = paint(
            idlePubkey({ fetch: { kind: 'empty' }, descriptions: new Map([[BARE, 'Words']]), tokens, panel: 'studio' }),
        );
        expect(rowOf(root, BARE).querySelector('.nm')?.textContent).toBe(BARE);
        expect(idLine(root, BARE)).toBeNull();
    });

    it('never paints a ticker the screen refuses', () => {
        const hostile = new Map(tokens);
        hostile.set(PLAIN, { tokenId: PLAIN, name: 'Candle', ticker: 'X\u202eY', decimals: 0 });
        const { root } = paint(
            idlePubkey({ fetch: { kind: 'empty' }, descriptions: new Map([[PLAIN, 'Words']]), tokens: hostile, panel: 'studio' }),
        );
        expect(idLine(root, PLAIN)?.textContent).toBe(shortTokenId(PLAIN));
    });
});

describe('the-describe-picker-labels-carry-ticker-and-short-id', () => {
    const TWIN_A = 'a1'.repeat(30) + 'aaaa';
    const TWIN_B = 'b2'.repeat(30) + 'bbbb';
    const PLAIN = 'c3'.repeat(32);
    const BARE = 'e5'.repeat(32);
    it('labels each option short id · Name (TICKER), keeps the full id as the value', () => {
        const { root } = paint(
            idlePubkey({
                fetch: { kind: 'empty' },
                overlay: { kind: 'describe' },
                descriptions: new Map([TWIN_A, TWIN_B, PLAIN, BARE].map((id) => [id, 'Words'])),
                tokens: new Map<string, TokenMeta>([
                    [TWIN_A, { tokenId: TWIN_A, name: 'Honey', ticker: 'HNY', decimals: 0 }],
                    [TWIN_B, { tokenId: TWIN_B, name: 'Honey', ticker: 'HNY', decimals: 0 }],
                    [PLAIN, { tokenId: PLAIN, name: 'Candle', ticker: '', decimals: 0 }],
                ]),
            }),
        );
        const picker = root.querySelector('[data-role="describe-token"]') as HTMLSelectElement;
        const label = (id: string) => [...picker.options].find((o) => o.value === id)?.textContent;
        expect(label(TWIN_A)).toBe(`\u2066${shortTokenId(TWIN_A)}\u2069 · Honey (HNY)`);
        expect(label(TWIN_B)).toBe(`\u2066${shortTokenId(TWIN_B)}\u2069 · Honey (HNY)`);
        expect(label(PLAIN)).toBe(`\u2066${shortTokenId(PLAIN)}\u2069 · Candle`);
        // A name that fell back to the id keeps its current label.
        expect(label(BARE)).toBe(BARE);
        expect([...picker.options].map((o) => o.value).sort()).toEqual([BARE, PLAIN, TWIN_A, TWIN_B].sort());
    });

    it('the-picker-label-keeps-the-short-id-under-a-long-name', () => {
        // A closed <select> cuts its label at the right edge; the short id
        // leads, isolated, so a 64-code-point name and ticker — or a name
        // carrying a fake `abcdef…wxyz` of its own — cannot push it out of
        // view or stand in its place.
        const long = 'W'.repeat(40) + ' a7a7a7…01b2 ' + 'W'.repeat(11);
        const { root } = paint(
            idlePubkey({
                fetch: { kind: 'empty' },
                overlay: { kind: 'describe' },
                descriptions: new Map([[TWIN_A, 'Words']]),
                tokens: new Map<string, TokenMeta>([
                    [TWIN_A, { tokenId: TWIN_A, name: long, ticker: 'T'.repeat(64), decimals: 0 }],
                ]),
            }),
        );
        const picker = root.querySelector('[data-role="describe-token"]') as HTMLSelectElement;
        const text = [...picker.options].find((o) => o.value === TWIN_A)!.textContent!;
        expect(text.startsWith(`\u2066${shortTokenId(TWIN_A)}\u2069 · `)).toBe(true);
    });
});

describe('the-items-card-lists-the-describe-pickers-set', () => {
    const QUOTED_TOKEN = '33'.repeat(32);
    /**
     * Listed ∪ described ∪ quoted — the describe sheet's own set, never a
     * holdings read — one row each with Describe and Set a price, both into
     * the describe sheet on that token. A withheld token keeps its row and
     * loses only the price control, with the sheet's own refusal beside it.
     * No count is printed anywhere on the card.
     */
    it('paints one row per token with the two controls, and the refusal on a withheld one', () => {
        const h = handlers();
        const root = document.createElement('div');
        renderStall(
            root,
            idlePubkey({
                fetch: { kind: 'offers', offers: [OFFER, { ...OFFER, tokenId: FIRMA_ID, outpoint: { txid: OUTPOINT.txid, outIdx: 7 } }] },
                descriptions: new Map([[OTHER_TOKEN, 'Loose leaf']]),
                prices: new Map([[QUOTED_TOKEN, { code: 'usd', exponent: 2, amount: 500n }]]),
                tokens: new Map([[TOKEN_ID, BEANS], [OTHER_TOKEN, TEA], [FIRMA_ID, FIRMA_META]]),
                panel: 'studio',
            }),
            h,
        );
        const card = root.querySelector('[data-role="studio-card-items"]') as HTMLElement;
        const rows = [...card.querySelectorAll('[data-role="studio-item"]')];
        expect(rows.map((row) => row.getAttribute('data-token-id'))).toEqual([
            TOKEN_ID,
            FIRMA_ID,
            OTHER_TOKEN,
            QUOTED_TOKEN,
        ]);
        (rows[0]!.querySelector('[data-role="studio-item-describe"]') as HTMLButtonElement).click();
        expect(h.onOpenDescribe).toHaveBeenLastCalledWith(TOKEN_ID);
        (rows[2]!.querySelector('[data-role="studio-item-describe"]') as HTMLButtonElement).click();
        expect(h.onOpenDescribe).toHaveBeenLastCalledWith(OTHER_TOKEN);
        // One control per row: words, shelf and price are one record on one sheet.
        for (const row of rows) {
            expect(row.querySelectorAll('button')).toHaveLength(1);
            expect(row.querySelector('button')?.textContent).toBe(copy.STUDIO_DESCRIBE_ROW);
        }
        expect(rows[1]!.querySelector('[data-role="studio-item-withheld"]')?.textContent).toBe(copy.DESC_QUOTE_WITHHELD);
        expect(rows[1]!.querySelector('[data-role="studio-item-describe"]')).not.toBeNull();
        // Its record stays editable; its artwork stays off the page: initials.
        expect(rows[1]!.querySelector('img'), 'a withheld token paints no artwork').toBeNull();
        expect(rows[1]!.querySelector('.item-ic')?.textContent?.length ?? 0).toBeGreaterThan(0);
        expect(card.querySelector('.scard-h')?.textContent).not.toMatch(/\d/);
    });

    it('keeps every row inside one bounded, scrollable box', () => {
        /*
         * Round 11, the owner's ask: one row per token appended straight into
         * the card gave a seller with thirty tokens a Studio thirty rows long,
         * with the Share card and the browser preference below a scroll
         * nobody finishes. The rows live in a box with a ceiling now.
         *
         * The ceiling is read from the shipped block rather than measured,
         * for the reason the 44px floor test gives: happy-dom lays nothing
         * out, and the probe measures only the screens it fixtures.
         */
        const { root } = paint(
            idlePubkey({
                fetch: { kind: 'offers', offers: [OFFER] },
                descriptions: new Map([[OTHER_TOKEN, 'Loose leaf']]),
                tokens: new Map([[TOKEN_ID, BEANS], [OTHER_TOKEN, TEA]]),
                panel: 'studio',
            }),
        );
        const card = root.querySelector('[data-role="studio-card-items"]') as HTMLElement;
        const box = card.querySelector('[data-role="studio-items-scroll"]');
        expect(box, 'the rows have a box of their own').not.toBeNull();
        const rows = [...card.querySelectorAll('[data-role="studio-item"]')];
        expect(rows.length).toBeGreaterThan(1);
        for (const row of rows) {
            expect(row.parentElement, 'every row sits inside that box').toBe(box);
        }
        // And the hint stays OUT of the scroller: it is about the list, not
        // one more thing to scroll past.
        expect(card.querySelector('[data-role="studio-items-hint"]')?.parentElement).toBe(card);
        const css = readFileSync(join(UI_DIR, 'stall.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
        const block = /\n\.trows\s*\{([^}]*)\}/.exec(css)?.[1] ?? '';
        expect(block, 'the box declares a ceiling').toMatch(/max-height:\s*\d+px/);
        expect(block, 'and scrolls past it').toMatch(/overflow-y:\s*auto/);
        expect(block, 'and a flick does not carry into the page').toMatch(/overscroll-behavior:\s*contain/);
    });

    it('a failed book still lists what the records name, and prints no count', () => {
        const { root } = paint(
            idlePubkey({
                fetch: { kind: 'unreachable', triedAtMs: 0, hosts: [] },
                descriptions: new Map([[OTHER_TOKEN, 'Loose leaf']]),
                tokens: new Map([[OTHER_TOKEN, TEA]]),
                panel: 'studio',
            }),
        );
        const card = root.querySelector('[data-role="studio-card-items"]') as HTMLElement;
        expect([...card.querySelectorAll('[data-role="studio-item"]')]).toHaveLength(1);
        // The row's short token id is hex and names no count; everything
        // else on the card carries no digit.
        // First, that the line holds exactly the ticker and the short id and
        // nothing else, so stripping it cannot hide a count.
        const idLines = [...card.querySelectorAll('[data-role="studio-item-id"]')];
        expect(idLines.map((line) => line.textContent)).toEqual([
            TEA.ticker !== undefined && TEA.ticker !== '' && TEA.ticker !== TEA.name
                ? `${TEA.ticker} · ${shortTokenId(OTHER_TOKEN)}`
                : shortTokenId(OTHER_TOKEN),
        ]);
        const counted = card.cloneNode(true) as HTMLElement;
        counted.querySelectorAll('[data-role="studio-item-id"]').forEach((line) => line.remove());
        expect(counted.textContent).not.toMatch(/\d/);
        expect(card.querySelector('[data-role="studio-items-hint"]')?.textContent).toContain(copy.STUDIO_ITEMS_HINT);
    });

    it('says how a minted-but-unlisted token gets in: describe it and paste its id', () => {
        const { root } = paint(idlePubkey({ fetch: { kind: 'empty' }, panel: 'studio' }));
        const card = root.querySelector('[data-role="studio-card-items"]') as HTMLElement;
        expect(card.textContent).toContain(copy.STUDIO_NO_ITEMS);
        expect(card.textContent).not.toContain('below');
    });
});

describe('list-price-says-what-it-buys', () => {
    /**
     * Measured on a live stall: an offer of 1024 atoms with a minimum of 55
     * asks 1,045.01 XEC for that minimum, while the whole 1024 costs
     * 19,456.01 XEC. Printing the first figure beside "1024 left" claims the
     * second.
     */
    it('says "from" when the price buys less than the stock, and not when it buys the lot', () => {
        const partOfStock = paint(
            idlePubkey({
                fetch: { kind: 'offers', offers: [OFFER] },
                tokens: new Map([[TOKEN_ID, BEANS]]),
            }),
        ).root;
        const partRow = partOfStock.querySelector('.item-p') as HTMLElement;
        expect(partRow.textContent).toContain(PRICE_FROM);
        expect(
            (partOfStock.querySelector('[data-role="price"]') as HTMLElement).textContent,
        ).toBe('1,200');

        const wholeLot: StallOffer = { ...OFFER, askedAtoms: OFFER.atoms };
        const allOfStock = paint(
            idlePubkey({
                fetch: { kind: 'offers', offers: [wholeLot] },
                tokens: new Map([[TOKEN_ID, BEANS]]),
            }),
        ).root;
        expect(
            (allOfStock.querySelector('.item-p') as HTMLElement).textContent,
        ).not.toContain(PRICE_FROM);
    });
});

describe('unreadable-offers-are-not-empty', () => {
    it('blames us, not the seller, and offers a retry', () => {
        const { root, h } = paint(
            idlePubkey({
                fetch: { kind: 'unreadable', triedAtMs: Date.now(), returned: 3 },
                stallName: "Nato's Corner",
            }),
        );
        const text = root.textContent ?? '';
        expect(text).toContain(UNREADABLE_BODY);
        expect(text).not.toContain(EMPTY_TITLE);
        // Nothing timed out, so the "no index answered" copy would be a
        // second untruth on top of the first.
        expect(text).not.toContain(UNREACHABLE_BODY);

        const retry = [...root.querySelectorAll('button')].find(
            (node) => node.textContent === TRY_AGAIN,
        ) as HTMLButtonElement;
        expect(retry).not.toBeNull();
        retry.click();
        expect(h.onRetry).toHaveBeenCalledTimes(1);
    });

    it('names an unnamed unreadable stall by its address, not the site name', () => {
        const { root } = paint(
            idlePubkey({
                fetch: { kind: 'unreadable', triedAtMs: Date.now(), returned: 3 },
            }),
        );
        expect(root.querySelector('.stall-name')?.textContent).toBe(ADDR);
        expect(document.title).toBe(ADDR);
        expect(document.title).not.toBe(HOME_TITLE);
        expect(root.textContent).toContain(UNREADABLE_BODY);
        expect(root.textContent).not.toContain(EMPTY_TITLE);
    });
});

describe('min-exceeds-remaining-is-not-buyable', () => {
    /**
     * The remainder of a partial fill can fall below the covenant's own
     * minimum. No quantity then satisfies the script, so the price we hold is
     * for a take that cannot happen. The row stays — hiding it would turn
     * "listed but unspendable" into "not listed" — but it must not carry a
     * price or a link to a page that will not show it either.
     */
    it('shows the row without a price and offers no way out to Cashtab', () => {
        const stranded: StallOffer = {
            ...OFFER,
            atoms: 3n,
            askedAtoms: 10n,
            minAcceptedAtoms: 10n,
        };
        const { root } = paint(
            idlePubkey({
                fetch: { kind: 'offers', offers: [stranded] },
                overlay: { kind: 'item', tokenId: TOKEN_ID, rail: 'listings' },
                tokens: new Map([[TOKEN_ID, BEANS]]),
            }),
        );
        const text = root.textContent ?? '';
        expect(text).toContain('Roasted Beans');
        expect(text).toContain(UNBUYABLE_BADGE);
        expect(text).not.toContain(EMPTY_TITLE);

        // No price for an impossible take, no "from", and no stand-in for a
        // figure (the owner, 2026-09-24): the face's figure cell says the
        // label and nothing else.
        expect(root.querySelector('[data-role="price"]')).toBeNull();
        expect(text).not.toContain(PRICE_FROM);
        expect(text).not.toContain(DASHED_PRICE);
        expect(root.querySelector('.face-x')?.textContent).toBe(UNBUYABLE_BADGE);

        // Cashtab drops this offer too, so a link there is a dead end.
        expect(root.querySelector('[data-role="item-face"] a.buy')).toBeNull();
        expect(text).toContain('only the seller can cancel it');
    });

    it('says so on the row with the label alone', () => {
        const stranded: StallOffer = { ...OFFER, atoms: 3n, askedAtoms: 10n, minAcceptedAtoms: 10n };
        const { root } = paint(
            idlePubkey({
                fetch: { kind: 'offers', offers: [stranded] },
                tokens: new Map([[TOKEN_ID, BEANS]]),
            }),
        );
        expect(root.querySelector('.item-head .item-p')?.textContent).toBe(UNBUYABLE_BADGE);
        expect(root.querySelector('.item-head [data-role="unbuyable"]')?.textContent).toBe(UNBUYABLE_BADGE);
        expect(root.querySelector('[data-role="price"]')).toBeNull();
        expect(root.textContent).not.toContain(DASHED_PRICE);
    });

    /**
     * The face's sentence counts the minimum take and the stock — and at
     * unknown decimals `formatAtoms` prints atoms verbatim, which is a wrong
     * number rather than a missing one (§8, `knownDecimals`). Uncounted, it
     * says the fact without the figures.
     */
    it('prints no count it cannot read when the genesis decimals never arrived', () => {
        const stranded: StallOffer = { ...OFFER, atoms: 3n, askedAtoms: 10n, minAcceptedAtoms: 10n };
        const { root } = paint(
            idlePubkey({
                fetch: { kind: 'offers', offers: [stranded] },
                overlay: { kind: 'item', tokenId: TOKEN_ID, rail: 'listings' },
                tokens: new Map(),
            }),
        );
        const ctx = [...root.querySelectorAll('.ctx')].map((n) => n.textContent ?? '');
        expect(ctx).toContain(UNBUYABLE_LINE_UNCOUNTED);
        expect(ctx.join(' ')).not.toMatch(/less than 10/);
        expect(root.querySelector('.face-x [data-role="unbuyable"]')?.textContent).toBe(UNBUYABLE_BADGE);
    });
});

describe('look-for-is-not-the-min-take', () => {
    it('does not tell the buyer to hunt the minimum take on Cashtab’s book', () => {
        const { root } = paint(
            idlePubkey({
                fetch: { kind: 'offers', offers: [OFFER] },
                overlay: { kind: 'item', tokenId: TOKEN_ID, rail: 'listings' },
                tokens: new Map([[TOKEN_ID, BEANS]]),
            }),
        );
        const text = root.textContent ?? '';
        expect(text).toContain(HANDOFF_PRICE_IS_NOT_THE_ROW);
        expect(text).toContain('1,200 XEC');
        expect(text).not.toContain('priced at 1,200');
        expect(text).not.toContain('the one priced at');
        const cta = root.querySelector('[data-role="item-face"] a.buy') as HTMLAnchorElement;
        expect(cta.href).not.toContain('action=');
        expect(cta.href).not.toContain('quantity=');
    });
});

describe('token identity on the row and sheet', () => {
    it('shows the genesis ticker next to the name when both exist', () => {
        const { root } = paint(
            idlePubkey({
                fetch: { kind: 'offers', offers: [OFFER] },
                overlay: { kind: 'item', tokenId: TOKEN_ID, rail: 'listings' },
                tokens: new Map([[TOKEN_ID, BEANS]]),
            }),
        );
        expect(root.textContent).toContain('Roasted Beans');
        expect(root.textContent).toContain('BEAN');
        expect(root.querySelector('[data-role="item-face"]')?.textContent).toContain('BEAN');
        expect(root.textContent).toContain(TOKEN_TICKER);
    });

    it('uses the ticker as the name when genesis has no name', () => {
        const tickerOnly: TokenMeta = {
            tokenId: TOKEN_ID,
            name: '',
            ticker: 'BEAN',
            decimals: 0,
        };
        const { root } = paint(
            idlePubkey({
                fetch: { kind: 'offers', offers: [OFFER] },
                overlay: { kind: 'item', tokenId: TOKEN_ID, rail: 'listings' },
                tokens: new Map([[TOKEN_ID, tickerOnly]]),
            }),
        );
        expect(root.querySelector('.face-nm')?.textContent).toBe('BEAN');
        expect(root.textContent).not.toContain(TOKEN_TICKER);
    });

    it('falls back to the token id when genesis meta is missing', () => {
        const { root } = paint(
            idlePubkey({
                fetch: { kind: 'offers', offers: [OFFER] },
            }),
        );
        expect(root.querySelector('.item-n')?.textContent).toBe(TOKEN_ID);
    });
});

/** Min-take 55 atoms / 1,045.01 XEC; remaining lot 1024 at the floor-div rate. */
const PARTIAL_LOT: StallOffer = {
    ...OFFER,
    askedSats: 104_501n,
    askedAtoms: 55n,
    atoms: 1024n,
    minAcceptedAtoms: 55n,
    priceNanoSatsPerAtom: 1_900_000_976_562n,
};

describe('rate-is-not-the-asked-price', () => {
    /**
     * The asked amount is what the covenant takes (the min take). The rate
     * is an annotation of the remaining lot, floor-divided, and labelled
     * so it cannot be read as a second price.
     */
    it('keeps the asked sats as the price and puts a labelled rate under it', () => {
        const oneDec: TokenMeta = { ...BEANS, decimals: 1 };
        const { root } = paint(
            idlePubkey({
                fetch: { kind: 'offers', offers: [PARTIAL_LOT] },
                tokens: new Map([[TOKEN_ID, oneDec]]),
                overlay: { kind: 'item', tokenId: TOKEN_ID, rail: 'listings' },
            }),
        );
        expect(
            (root.querySelector('[data-role="price"]') as HTMLElement).textContent,
        ).toBe('1,045.01');
        expect(root.querySelector('[data-role="price"]')?.textContent).not.toContain(
            '≈',
        );
        const rate = root.querySelector('[data-role="rate"]') as HTMLElement;
        expect(rate).not.toBeNull();
        expect(rate.textContent).toBe(tokenRate('190'));
        expect(rate.textContent).toContain('XEC/token');
        expect(rate.textContent).toContain('≈');
        expect(rate.textContent).not.toBe(tokenRate('1,045.01'));
        // The rate must not replace or share the price node.
        expect(root.querySelector('[data-role="price"]')?.contains(rate)).toBe(false);
    });
});

describe('unknown-decimals-is-not-a-rate', () => {
    /**
     * `decimalsOf` defaults to 0 when genesis did not load. A rate computed
     * with that 0 is off by 10^decimals. A dash is the honest answer.
     */
    it('shows a dash when token metadata is missing, not a number as if decimals were 0', () => {
        const { root } = paint(
            idlePubkey({
                fetch: { kind: 'offers', offers: [PARTIAL_LOT] },
                overlay: { kind: 'item', tokenId: TOKEN_ID, rail: 'listings' },
            }),
        );
        const rate = root.querySelector('[data-role="rate"]') as HTMLElement;
        expect(rate).not.toBeNull();
        expect(rate.textContent).toBe(DASHED_PRICE);
        expect(rate.textContent).not.toContain('XEC/token');
        expect(rate.textContent).not.toContain('0.019');
        expect(rate.textContent).not.toContain('190.0000976562');
        expect(rate.textContent).not.toContain(tokenRate('19'));
        // The asked price does not depend on decimals and still prints.
        expect(
            (root.querySelector('[data-role="price"]') as HTMLElement).textContent,
        ).toBe('1,045.01');
        // A missing genesis must not mint a decimals=0 token fact.
        const detail = root.querySelector('[data-role="item-face"]') as HTMLElement;
        expect(detail.textContent).not.toContain(TOKEN_DECIMALS);
        expect(detail.textContent).not.toContain(TOKEN_TYPE);
    });

    it('still prints a rate when genesis decimals are known to be 0', () => {
        const zeroDec: TokenMeta = { ...BEANS, decimals: 0 };
        const { root } = paint(
            idlePubkey({
                fetch: { kind: 'offers', offers: [PARTIAL_LOT] },
                tokens: new Map([[TOKEN_ID, zeroDec]]),
                overlay: { kind: 'item', tokenId: TOKEN_ID, rail: 'listings' },
            }),
        );
        const rate = root.querySelector('[data-role="rate"]')?.textContent;
        expect(rate).toBe(tokenRate('19'));
        expect(rate).not.toBe(tokenRate('1,045.01'));
        expect(rate).not.toBe(DASHED_PRICE);
    });
});

describe('tiny-rate-is-not-free', () => {
    /**
     * A positive rate under the 4-decimal quantum is a bound, not a
     * figure. Wrapping it in `≈` would claim a rounded value we do not
     * have; printing `0` would read as free.
     */
    it('paints a bound without ≈ and does not touch the asked price', () => {
        const tiny: StallOffer = {
            ...OFFER,
            priceNanoSatsPerAtom: 1_000_000n,
        };
        const { root } = paint(
            idlePubkey({
                fetch: { kind: 'offers', offers: [tiny] },
                tokens: new Map([[TOKEN_ID, BEANS]]),
                overlay: { kind: 'item', tokenId: TOKEN_ID, rail: 'listings' },
            }),
        );
        const rate = root.querySelector('[data-role="rate"]') as HTMLElement;
        expect(rate.textContent).toBe(tokenRateBound('< 0.0001'));
        expect(rate.textContent).not.toContain('≈');
        expect(rate.textContent).not.toBe('0');
        expect(rate.textContent).not.toBe(tokenRate('0'));
        expect(
            (root.querySelector('[data-role="price"]') as HTMLElement).textContent,
        ).toBe('1,200');
    });
});

describe('unbuyable-has-no-rate', () => {
    it('keeps the badge and does not invent a rate for a take that cannot happen', () => {
        const stranded: StallOffer = {
            ...OFFER,
            atoms: 3n,
            askedAtoms: 10n,
            minAcceptedAtoms: 10n,
            priceNanoSatsPerAtom: 1_900_000_976_562n,
        };
        const { root } = paint(
            idlePubkey({
                fetch: { kind: 'offers', offers: [stranded] },
                overlay: { kind: 'item', tokenId: TOKEN_ID, rail: 'listings' },
                tokens: new Map([[TOKEN_ID, BEANS]]),
            }),
        );
        expect(root.textContent).toContain(UNBUYABLE_BADGE);
        expect(root.querySelector('[data-role="rate"]')).toBeNull();
        expect(root.querySelector('[data-role="price"]')).toBeNull();
        expect(root.textContent).not.toContain(tokenRate('1,200'));
        expect(root.textContent).not.toContain('XEC/token');
        expect(root.querySelector('[data-role="item-face"] a.buy')).toBeNull();
    });
});

describe('cashtab-link-is-not-inside-the-row-button', () => {
    /**
     * A nested `<a>` inside `button.item` receives the button's click too.
     * The expander puts the link in a sibling panel so it can open Cashtab
     * without toggling the row.
     */
    it('keeps the Cashtab link outside the row button, so a click does not toggle', () => {
        const { root, h } = paint(
            idlePubkey({
                fetch: { kind: 'offers', offers: [OFFER] },
                overlay: { kind: 'item', tokenId: TOKEN_ID, rail: 'listings' },
                tokens: new Map([[TOKEN_ID, BEANS]]),
            }),
        );
        const link = root.querySelector('a.buy') as HTMLAnchorElement;
        const back = root.querySelector('[data-role="item-back"]') as HTMLButtonElement;
        expect(link).not.toBeNull();
        expect(back).not.toBeNull();
        expect(back.contains(link)).toBe(false);
        expect(link.closest('button')).toBeNull();

        // A live `_blank` link: happy-dom follows it from its own Window
        // instance, which a `window.open` stub never sees, so its default
        // is cancelled or the click asks cashtab.com for the page
        // (`no-test-reaches-the-network`).
        link.addEventListener('click', (e) => e.preventDefault(), { once: true });
        link.click();
        expect(h.onOpenItem).not.toHaveBeenCalled();
        expect(h.onCloseSheet).not.toHaveBeenCalled();
    });
});

describe('token-facts-on-the-expander', () => {
    it('lists ticker, decimals, token id, and token type in the open panel', () => {
        const { root } = paint(
            idlePubkey({
                fetch: { kind: 'offers', offers: [OFFER] },
                overlay: { kind: 'item', tokenId: TOKEN_ID, rail: 'listings' },
                tokens: new Map([[TOKEN_ID, BEANS]]),
            }),
        );
        const detail = root.querySelector('[data-role="item-face"]') as HTMLElement;
        expect(detail.textContent).toContain(TOKEN_TICKER);
        expect(detail.textContent).toContain('BEAN');
        expect(detail.textContent).toContain(TOKEN_ID_LABEL);
        expect(detail.textContent).toContain(TOKEN_ID);
        expect(detail.textContent).toContain(TOKEN_TYPE);
        expect(detail.textContent).toContain('SLP V1 (fungible)');
        const decimalsRow = [...detail.querySelectorAll('dl.row')].find(
            (row) => row.querySelector('dt')?.textContent === TOKEN_DECIMALS,
        );
        expect(decimalsRow?.querySelector('dd')?.textContent).toBe('0');
    });

    it('omits type when chronik did not name one, and keeps the full token id', () => {
        const noType: TokenMeta = {
            tokenId: TOKEN_ID,
            name: 'Roasted Beans',
            ticker: 'BEAN',
            decimals: 2,
        };
        const { root } = paint(
            idlePubkey({
                fetch: { kind: 'offers', offers: [OFFER] },
                overlay: { kind: 'item', tokenId: TOKEN_ID, rail: 'listings' },
                tokens: new Map([[TOKEN_ID, noType]]),
            }),
        );
        const detail = root.querySelector('[data-role="item-face"]') as HTMLElement;
        expect(detail.textContent).not.toContain(TOKEN_TYPE);
        expect(detail.textContent).toContain(TOKEN_ID);
        expect(detail.textContent).not.toContain(TOKEN_ID.slice(0, 10) + '…');
        const decimalsRow = [...detail.querySelectorAll('dl.row')].find(
            (row) => row.querySelector('dt')?.textContent === TOKEN_DECIMALS,
        );
        expect(decimalsRow?.querySelector('dd')?.textContent).toBe('2');
    });
});

describe('open-another-stall', () => {
    it('returns to the apex from a stall and is absent on the home paste', () => {
        const home = paint({
            route: { kind: 'home' },
            overlay: { kind: 'idle' },
            tokens: new Map(),
        });
        expect(home.root.querySelector('[data-role="open-another"]')).toBeNull();

        const { root, h } = paint(idlePubkey({ fetch: { kind: 'empty' } }));
        const back = root.querySelector('[data-role="open-another"]') as HTMLButtonElement;
        expect(back).not.toBeNull();
        expect(back.textContent).toBe(OPEN_ANOTHER_STALL);
        back.click();
        expect(h.onGoHome).toHaveBeenCalledTimes(1);
    });
});

describe('unknown-theme-id-is-not-silent-default', () => {
    /**
     * The record named an id we do not ship. The look is the shipped
     * default; saying nothing would read as a look the seller chose.
     * Empty is a separate call site — an offers-only check would miss it.
     */
    it('paints the default look and says so on the offers screen', () => {
        const { root } = paint(
            idlePubkey({
                fetch: { kind: 'offers', offers: [OFFER] },
                tokens: new Map([[TOKEN_ID, BEANS]]),
                recordTheme: decodeTheme(0xfe),
            }),
        );
        const stall = root.querySelector('.stall') as HTMLElement;
        expect(stall).not.toBeNull();
        expect(stall.style.getPropertyValue('--s-bg')).toBe(
            themeVars(DEFAULT_THEME)['--s-bg'],
        );
        expect(THEME_UNKNOWN.length).toBeGreaterThan(0);
        expect(settingsFineCopy(root)).toEqual([THEME_UNKNOWN]);
        expect(root.textContent).toContain('Roasted Beans');
        expect(root.textContent).not.toContain(EMPTY_TITLE);
    });

    it('paints the default look and says so on the empty screen', () => {
        const { root } = paint(
            idlePubkey({
                fetch: { kind: 'empty' },
                stallName: "Nato's Corner",
                recordTheme: decodeTheme(0xfe),
            }),
        );
        const stall = root.querySelector('.stall') as HTMLElement;
        expect(stall).not.toBeNull();
        expect(stall.style.getPropertyValue('--s-bg')).toBe(
            themeVars(DEFAULT_THEME)['--s-bg'],
        );
        expect(settingsFineCopy(root)).toEqual([THEME_UNKNOWN]);
        expect(root.textContent).toContain(EMPTY_TITLE);
    });
});

describe('theme-unknown-is-not-settings-unreadable', () => {
    /**
     * A well-formed record naming an unshipped id is not a record we
     * could not read. The missing row is ours.
     */
    it('does not claim an unshipped id could not be read', () => {
        expect(THEME_UNKNOWN).not.toBe(SETTINGS_UNREADABLE);
        const { root } = paint(
            idlePubkey({
                fetch: { kind: 'empty' },
                recordTheme: decodeTheme(0xfe),
            }),
        );
        const text = root.textContent ?? '';
        expect(text).toContain(THEME_UNKNOWN);
        expect(text).not.toContain(SETTINGS_UNREADABLE);
        expect(settingsFineCopy(root)).not.toContain(SETTINGS_UNREADABLE);
    });
});

describe('shipped-theme-id-says-nothing', () => {
    it('does not announce the default look when the id is one we ship', () => {
        const offers = paint(
            idlePubkey({
                fetch: { kind: 'offers', offers: [OFFER] },
                tokens: new Map([[TOKEN_ID, BEANS]]),
                recordTheme: decodeTheme(DEFAULT_THEME_ID),
            }),
        ).root;
        expect(settingsFineCopy(offers)).toEqual([]);
        expect(offers.textContent).not.toContain(THEME_UNKNOWN);

        const empty = paint(
            idlePubkey({
                fetch: { kind: 'empty' },
                recordTheme: decodeTheme(DEFAULT_THEME_ID),
            }),
        ).root;
        expect(settingsFineCopy(empty)).toEqual([]);
        expect(empty.textContent).not.toContain(THEME_UNKNOWN);
    });

    /**
     * The other half of the guard: no manifest is not an unknown id.
     * `!view.theme?.known` would print THEME_UNKNOWN on every stall
     * that never published, and a shipped-id fixture would stay green.
     */
    it('does not announce a look the seller never named', () => {
        const { root } = paint(idlePubkey({ fetch: { kind: 'empty' } }));
        expect(settingsFineCopy(root)).toEqual([]);
        expect(root.textContent).not.toContain(THEME_UNKNOWN);
        expect(root.textContent).toContain(EMPTY_TITLE);
    });
});

describe('default-stall-control-says-which-way-it-goes', () => {
    /**
     * The control is the only way back to the door once the bare domain opens a
     * stall. A label that reads the same in both states would leave a visitor
     * who wants stall.cash with no way to ask for it.
     */
    function control(root: HTMLElement): HTMLButtonElement | null {
        return root.querySelector('[data-role="default-stall"]');
    }

    function studioControl(root: HTMLElement): HTMLButtonElement | null {
        return root.querySelector('[data-role="studio-default-stall"]');
    }

    it('offers to make this the default in the studio, and says so once it is', () => {
        // The storefront footer dropped it with the rest of the seller
        // tools (owner's call, 2026-08-30): the studio is its home.
        const shop = paint(idlePubkey({ fetch: { kind: 'empty' } })).root;
        expect(control(shop)).toBeNull();

        const off = paint(
            idlePubkey({ fetch: { kind: 'empty' }, panel: 'studio' }),
        ).root;
        expect(studioControl(off)?.textContent).toBe(OPEN_BY_DEFAULT);
        expect(studioControl(off)?.getAttribute('aria-pressed')).toBe('false');

        const on = paint(
            idlePubkey({
                fetch: { kind: 'empty' },
                panel: 'studio',
                isDefaultStall: true,
            }),
        ).root;
        expect(studioControl(on)?.textContent).toBe(OPENING_BY_DEFAULT);
        expect(studioControl(on)?.getAttribute('aria-pressed')).toBe('true');
        expect(OPEN_BY_DEFAULT).not.toBe(OPENING_BY_DEFAULT);
    });

    it('hands back the route token this stall answers to', () => {
        const { root, h } = paint(
            idlePubkey({ fetch: { kind: 'empty' }, panel: 'studio' }),
        );
        studioControl(root)?.click();
        expect(h.onToggleDefault).toHaveBeenCalledWith(ADDR);
    });

    it('is reachable from an unreachable stall too', () => {
        // Wanting this stall back tomorrow does not depend on an index
        // answering today — the tabs still paint, so the studio still opens.
        const { root } = paint(
            idlePubkey({
                fetch: { kind: 'unreachable', triedAtMs: 0, hosts: [] },
                panel: 'studio',
            }),
        );
        expect(studioControl(root)).not.toBeNull();
    });

    it('is not offered for a link that is not a stall', () => {
        // An unreadable link has a footer, so this can regress: routing that
        // screen through the stall footer would offer to make an unparseable
        // string the default. The apex is not the case to assert — it paints no
        // footer at all, so an assertion there could never fail.
        const { root } = paint({
            route: { kind: 'invalid', raw: 'not-an-address' },
            overlay: { kind: 'idle' },
            tokens: new Map(),
        });
        expect(root.querySelector('.stall-foot')).not.toBeNull();
        expect(control(root)).toBeNull();
    });
});

const UI_DIR = dirname(fileURLToPath(import.meta.url));

// The default look's sparse voice — the empty screen's title since the
// generic copy retired (each look speaks its own, from theme.sparse).
const EMPTY_TITLE = DEFAULT_THEME.sparse.emptyTitle;
const LIST_FIRST_LABEL = 'List your first item';

/* every-theme-var-reaches-the-stylesheet moved to theme-sheets.test.ts,
   widened to all four sheets by the 2026-08-30 review. */
const OTHER_TOKEN = '11'.repeat(32);
const TEA: TokenMeta = {
    tokenId: OTHER_TOKEN,
    name: 'Green Tea',
    ticker: 'TEA',
    decimals: 0,
};

function offersView(
    offers: StallOffer[] = [OFFER],
    tokens: Map<string, TokenMeta> = new Map([[TOKEN_ID, BEANS]]),
    over: Partial<StallView> = {},
): StallView {
    return idlePubkey({
        fetch: { kind: 'offers', offers },
        tokens,
        ...over,
    });
}

function probeImages(): { images: HTMLImageElement[]; restore: () => void } {
    const images: HTMLImageElement[] = [];
    const Original = window.Image;
    function ProbedImage(width?: number, height?: number): HTMLImageElement {
        const img = new Original(width, height);
        images.push(img);
        return img;
    }
    vi.stubGlobal('Image', ProbedImage);
    return {
        images,
        restore: () => {
            vi.unstubAllGlobals();
        },
    };
}

describe('token icon', () => {
    beforeEach(() => {
        resetIconsForTests();
    });

    it('pending-icon-keeps-the-letters', () => {
        const { root } = paint(offersView());
        const cell = root.querySelector('.item-ic') as HTMLElement;
        expect(cell).not.toBeNull();
        expect(cell.querySelector('img')).toBeNull();
        expect(cell.textContent).toBe('RB');
        // The letters in their own span, beside the tile's inert mark
        // (step 8f1, `lookHooks.ts`) — and nothing else.
        expect([...cell.childNodes].map((n) => (n as Element).className)).toEqual(['look-mark mark-tile', 'ic-initials']);
        expect(cell.querySelector('.ic-initials')?.textContent).toBe('RB');
    });

    it('failed-icon-keeps-the-letters', () => {
        const { images, restore } = probeImages();
        try {
            const view = offersView();
            paint(view);
            expect(images).toHaveLength(1);
            images[0]!.dispatchEvent(new Event('error'));
            images[0]!.dispatchEvent(new Event('load'));
            const { root } = paint(view);
            const cell = root.querySelector('.item-ic') as HTMLElement;
            expect(cell.querySelector('img')).toBeNull();
            expect(cell.textContent).toBe('RB');
            paint(view);
            expect(images).toHaveLength(1);
        } finally {
            restore();
        }
    });

    it('loaded-icon-replaces-letters-not-covers-them', () => {
        const { images, restore } = probeImages();
        try {
            const view = offersView();
            const pending = paint(view);
            expect(pending.root.querySelector('.item-ic')?.textContent).toBe('RB');
            expect(pending.root.querySelector('.item-ic img')).toBeNull();
            images[0]!.dispatchEvent(new Event('load'));
            const { root } = paint(view);
            const cell = root.querySelector('.item-ic') as HTMLElement;
            const img = cell.querySelector('img');
            expect(img).not.toBeNull();
            expect(img!.parentElement).toBe(cell);
            expect(cell.textContent).toBe('');
            // The picture took the letters' place and nothing else's: the
            // tile's mark stays (step 8f1).
            expect(cell.childNodes).toHaveLength(2);
            expect((cell.childNodes[0] as Element).getAttribute('data-look-mark')).toBe('tile');
            expect(cell.childNodes[1]).toBe(img);
        } finally {
            restore();
        }
    });

    it('icon-src-is-set-once-per-token-and-size', () => {
        const { images, restore } = probeImages();
        try {
            const two: StallOffer[] = [
                OFFER,
                { ...OFFER, outpoint: { txid: OUTPOINT.txid, outIdx: 1 } },
            ];
            // Grouped, one token is one card — and the open detail's hero
            // is its own variant now: 128 for the 44px row cell, 256 for
            // the 120–140px hero, each fetched exactly once. A shared 64
            // was the old contract, and it painted every hero soft.
            // The rows fetch 128 and the face's hero 256: one paint of each.
            const rows = offersView(two, undefined, {});
            const view = offersView(two, undefined, {
                overlay: { kind: 'item', tokenId: TOKEN_ID, rail: 'listings' },
            });
            paint(rows);
            paint(view);
            expect(images).toHaveLength(2);
            expect(images[0]!.getAttribute('src')).toBe(iconUrl(TOKEN_ID));
            expect(images[1]!.getAttribute('src')).toBe(iconUrl(TOKEN_ID, ICON_HERO_SIZE));
            expect(images[0]!.referrerPolicy).toBe('no-referrer');
            images[0]!.dispatchEvent(new Event('load'));
            images[1]!.dispatchEvent(new Event('load'));
            const againRows = paint(rows);
            const again = paint(view);
            paint(view);
            // Three more paints, no new Image: each is a clone of the one loaded.
            expect(images).toHaveLength(2);
            const row = againRows.root.querySelector('.item-ic:not(.item-ic-lg) img');
            const hero = again.root.querySelector('.item-ic-lg img');
            expect(row).not.toBeNull();
            expect(hero).not.toBeNull();
            expect(row).not.toBe(images[0]);
            expect(hero).not.toBe(images[1]);
            expect(row!.getAttribute('src')).toBe(iconUrl(TOKEN_ID));
            expect(hero!.getAttribute('src')).toBe(iconUrl(TOKEN_ID, ICON_HERO_SIZE));
            expect(row!.getAttribute('data-token-id')).toBe(TOKEN_ID);
            expect(hero!.getAttribute('data-token-id')).toBe(TOKEN_ID);
        } finally {
            restore();
        }
    });

    it('loaded-image-belongs-to-one-token', () => {
        const { images, restore } = probeImages();
        try {
            const other: StallOffer = {
                ...OFFER,
                tokenId: OTHER_TOKEN,
                outpoint: { ...OUTPOINT, outIdx: 1 },
            };
            const view = offersView([OFFER, other], new Map([
                [TOKEN_ID, BEANS],
                [OTHER_TOKEN, TEA],
            ]));
            paint(view);
            expect(images).toHaveLength(2);
            const beans = images.find(
                (img) => img.getAttribute('src') === iconUrl(TOKEN_ID),
            );
            expect(beans).toBeDefined();
            beans!.dispatchEvent(new Event('load'));
            const { root } = paint(view);
            const cells = [...root.querySelectorAll('.item-ic')];
            expect(cells).toHaveLength(2);
            // Found by token, not by position: rows are ordered by token id
            // now, and this test is about which cell the image belongs to.
            const withImg = cells.filter((c) => c.querySelector('img') !== null);
            expect(withImg, 'exactly one token loaded').toHaveLength(1);
            const loaded = withImg[0]!;
            expect(loaded.querySelector('img')?.getAttribute('data-token-id')).toBe(
                TOKEN_ID,
            );
            expect(loaded.querySelector('img')?.getAttribute('src')).toBe(
                iconUrl(TOKEN_ID),
            );
            expect(loaded.textContent).toBe('');
            const lettered = cells.find((c) => c !== loaded)!;
            expect(lettered.querySelector('img')).toBeNull();
            expect(lettered.textContent).toBe('GT');
        } finally {
            restore();
        }
    });

    it('icon-is-child-of-the-clipping-cell', () => {
        const { images, restore } = probeImages();
        try {
            const view = offersView();
            paint(view);
            images[0]!.dispatchEvent(new Event('load'));
            const { root } = paint(view);
            const cell = root.querySelector('.item-ic') as HTMLElement;
            const img = cell.querySelector('img') as HTMLImageElement | null;
            expect(cell.classList.contains('item-ic')).toBe(true);
            expect(img).not.toBeNull();
            expect(img!.parentElement).toBe(cell);
            expect(cell.contains(img!)).toBe(true);
            expect(img!.closest('.item-ic')).toBe(cell);
            const src = readFileSync(join(UI_DIR, 'render.ts'), 'utf8');
            expect(src).not.toMatch(/\binnerHTML\b/);
            expect(src).not.toMatch(/\binsertAdjacentHTML\b/);
        } finally {
            restore();
        }
    });

    it('item-ic-clips-its-image', () => {
        const css = readFileSync(join(UI_DIR, 'stall.css'), 'utf8').replace(
            /\/\*[\s\S]*?\*\//g,
            '',
        );
        const cell = css.match(/\.item-ic\s*\{([^}]+)\}/);
        expect(cell).not.toBeNull();
        expect(cell![1]).toMatch(/overflow:\s*hidden\s*;/);
        const img = css.match(/\.item-ic\s+img\s*\{([^}]+)\}/);
        expect(img).not.toBeNull();
        expect(img![1]).toMatch(/width:\s*100%/);
        expect(img![1]).toMatch(/height:\s*100%/);
        expect(img![1]).toMatch(/object-fit:\s*cover/);
        for (const banned of BANNED_THEME_PROPS) {
            expect(img![1].toLowerCase()).not.toContain(banned);
        }
        // happy-dom does not lay out. Whether a 64px bitmap actually stays
        // inside the 38px cell is a browser fact this runner cannot see.
    });

    it('genesis-url-is-not-an-image-source', () => {
        const trap: TokenMeta = {
            ...BEANS,
            name: 'https://evil.example/icon.png',
            ticker: 'https://minter.example/a.png',
        };
        const { images, restore } = probeImages();
        try {
            paint(
                idlePubkey({
                    fetch: { kind: 'offers', offers: [OFFER] },
                    tokens: new Map([[TOKEN_ID, trap]]),
                }),
            );
            expect(images).toHaveLength(1);
            expect(images[0]!.getAttribute('src')).toBe(iconUrl(TOKEN_ID));
            expect(images[0]!.getAttribute('src')).toContain(ICON_HOST);
            expect(images[0]!.getAttribute('src')).not.toContain('evil.example');
            expect(images[0]!.getAttribute('src')).not.toContain('minter.example');

            const junk: StallOffer = { ...OFFER, tokenId: 'not-a-token' };
            const { root } = paint(
                idlePubkey({
                    fetch: { kind: 'offers', offers: [junk] },
                    tokens: new Map([['not-a-token', trap]]),
                }),
            );
            expect(images).toHaveLength(1);
            expect(root.querySelector('.item-ic img')).toBeNull();
            // Scoped to token-icon cells: the only other <img> is the brand
            // mark, a same-origin fingerprinted asset, never a genesis url.
            for (const img of root.querySelectorAll('.item-ic img')) {
                expect(img.getAttribute('src')).not.toContain('evil.example');
                expect(img.getAttribute('src')).toContain(ICON_HOST);
            }

            const src = readFileSync(join(UI_DIR, 'render.ts'), 'utf8');
            expect(src).toMatch(/from ['"]\.\.\/domain\/icons['"]/);
            expect(src).toMatch(/\biconUrl\s*\(/);
            expect(src).not.toMatch(/\/icon\//);
        } finally {
            restore();
        }
    });

    it('load-replaces-letters-on-the-painted-cell', () => {
        const { images, restore } = probeImages();
        try {
            const { root } = paint(offersView());
            const cell = root.querySelector('.item-ic') as HTMLElement;
            expect(cell.textContent).toBe('RB');
            const mark = cell.querySelector('[data-look-mark]');
            expect(mark).not.toBeNull();
            expect(root.isConnected).toBe(false);
            images[0]!.dispatchEvent(new Event('load'));
            const img = cell.querySelector('img');
            expect(img).not.toBeNull();
            expect(img!.parentElement).toBe(cell);
            expect(cell.textContent).toBe('');
            // The letters' span went and the tile's mark stayed first (step
            // 8f1): the picture replaces the letters alone.
            expect(cell.querySelector('.ic-initials')).toBeNull();
            expect([...cell.childNodes]).toEqual([mark, img]);
        } finally {
            restore();
        }
    });
});

describe('initials-are-the-whole-fallback', () => {
    // The icon cache is module state: without this, a token another test
    // already loaded paints an image here and the assertion reads ''.
    beforeEach(() => {
        resetIconsForTests();
    });

    /**
     * Every row is letters until an icon loads, and letters for good if the
     * icon service is unreachable, so what `initials()` produces from a token
     * with no name is the shop's real floor - not a detail.
     *
     * `tokenName` falls back name, then ticker, then the token id, so an
     * unnamed token shows two hex characters. That is recorded here rather
     * than hidden: it is the weakest point of the two-stage design.
     */
    function cellText(view: StallView): string {
        const { root } = paint(view);
        return root.querySelector('.item-ic')?.textContent ?? '';
    }

    it('uses two words when the genesis name has them', () => {
        expect(
            cellText(
                idlePubkey({
                    fetch: { kind: 'offers', offers: [OFFER] },
                    tokens: new Map([[TOKEN_ID, BEANS]]),
                }),
            ),
        ).toBe('RB');
    });

    it('falls to the ticker when the name is empty', () => {
        expect(
            cellText(
                idlePubkey({
                    fetch: { kind: 'offers', offers: [OFFER] },
                    tokens: new Map([[TOKEN_ID, { ...BEANS, name: '' }]]),
                }),
            ),
        ).toBe(BEANS.ticker.slice(0, 2).toUpperCase());
    });

    it('shows two characters of the token id when genesis is unknown', () => {
        // Not a good glyph. Pinned so that improving it is a deliberate change
        // and not a surprise, and so the cost of the icon fallback is visible.
        expect(
            cellText(
                idlePubkey({ fetch: { kind: 'offers', offers: [OFFER] }, tokens: new Map() }),
            ),
        ).toBe(TOKEN_ID.slice(0, 2).toUpperCase());
    });
});

describe('publish-sheet', () => {
    function open(over: Partial<StallView> = {}) {
        return paint(
            idlePubkey({
                fetch: { kind: 'empty' },
                overlay: { kind: 'publish-name' },
                ...over,
            }),
        );
    }
    const links = (root: HTMLElement) => ({
        web: root.querySelector('[data-role="publish-cashtab"]') as HTMLAnchorElement | null,
        pay: root.querySelector('[data-role="publish-pay"]') as HTMLAnchorElement | null,
        hex: root.querySelector('[data-role="publish-hex"]'),
        err: root.querySelector('[data-role="publish-invalid"]') as HTMLElement | null,
    });

    it('the shop tab is pure storefront: publish lives behind the studio', () => {
        // The seller's tools moved behind the Studio tab (owner's call,
        // 2026-08-30) — a visitor's storefront carries no publish control.
        const { root } = paint(idlePubkey({ fetch: { kind: 'empty' } }));
        expect(root.querySelector('[data-role="open-publish"]')).toBeNull();
        const studio = paint(idlePubkey({ fetch: { kind: 'empty' }, panel: 'studio' }));
        expect(
            studio.root.querySelector('[data-role="studio-open-publish"]'),
        ).not.toBeNull();
    });

    /**
     * A stall with no settings is painted in the shipped default, which is also
     * the first row of the picker. Leaving the selection to the browser was
     * right by accident and read as nothing being chosen, so a seller published
     * the look they already had and saw an unchanged stall — the single most
     * likely reading of "I published and the theme did not render".
     */
    it('picker-shows-the-look-already-on-screen', () => {
        // Rewritten 2026-09-04 against the behaviour rather than the element:
        // the picker is a segmented control now, and "the pressed one is the
        // painted one" is the rule — whether it is a `<select>`, three buttons
        // or whatever a later design brings.
        const { root } = open();
        expect(pressedLook(root), 'the pressed segment is the painted look').toBe(
            DEFAULT_THEME_ID,
        );
        const note = root.querySelector('[data-role="publish-same-look"]') as HTMLElement;
        expect(note.hidden, 'default look is the painted one, so say so').toBe(false);
        expect(note.textContent).toBe(PUBLISH_SAME_LOOK);
    });

    it('picker-follows-a-published-theme-and-drops-the-note-on-a-change', () => {
        const { root } = open({ recordTheme: decodeTheme(NEO_CITY_THEME_ID) });
        expect(pressedLook(root)).toBe(NEO_CITY_THEME_ID);
        const note = root.querySelector('[data-role="publish-same-look"]') as HTMLElement;
        expect(note.hidden).toBe(false);

        pickLook(root, RURAL_THEME_ID);
        expect(pressedLook(root), 'the choice is the pressed one').toBe(RURAL_THEME_ID);
        expect(note.hidden, 'a different look is a real change').toBe(true);
    });

    /**
     * The socket watches the stall address now, so a record published from that
     * wallet does re-read on its own. Three things can each stop it, none of
     * them visible from here: the wrong wallet signs a record that will never be
     * this stall's, a host without avalanche pre-consensus turns seconds into
     * next block, and a socket that is down delivers nothing.
     *
     * So the pin is the **negative** — no unconditional arrival, no timing — plus
     * the control that asks outright. Pinning the sentence instead would make
     * this test approve whatever copy happened to be written.
     */
    it('publish-does-not-promise-a-record-will-arrive', () => {
        const { root, h } = open();
        const text = root.textContent ?? '';
        expect(text).toContain(PUBLISH_AFTER_SIGNING);

        const said = PUBLISH_AFTER_SIGNING.toLowerCase();
        for (const promise of [
            'will appear',
            'will show',
            'lands automatically',
            'automatically',
            'a few seconds',
            'within seconds',
        ]) {
            expect(said, `promises arrival: "${promise}"`).not.toContain(promise);
        }
        // And it does name the condition, so the absence above is a rewrite
        // rather than a deletion.
        expect(said, 'says nothing about what has to hold').toContain('connection');

        // And no control here asks outright any more (owner, 2026-09-17): the
        // socket delivers the stall's own record in seconds, and the button's
        // name read as "show me my shop" — which is what its refresh did.
        expect(root.querySelector('[data-role="publish-check"]')).toBeNull();
        expect(h.onRetry).not.toHaveBeenCalled();
    });

    it('does not offer it when there is no address to publish from', () => {
        // A route that never resolved has nothing to sign with, so a link here
        // would be one that cannot work.
        const { root } = paint({
            route: { kind: 'unresolvable', address: ADDR },
            overlay: { kind: 'idle' },
            tokens: new Map(),
        });
        expect(root.querySelector('[data-role="open-publish"]')).toBeNull();
    });

    /**
     * The fixture above is a state `loadCurrent` never builds: `addressOf` sets
     * `view.address` for `unresolvable` and `unresolved` alike, so the app
     * always had one here. Keying the control off the address therefore offered
     * it on a screen that mounts no sheet — a button that did nothing at all.
     * This is the shape the app actually produces.
     */
    it('does-not-offer-a-button-that-opens-nothing', () => {
        for (const route of [
            { kind: 'unresolvable', address: ADDR },
            { kind: 'unresolved', address: ADDR },
        ] as const) {
            const { root } = paint({
                route,
                overlay: { kind: 'idle' },
                address: ADDR,
                tokens: new Map(),
            });
            expect(
                root.querySelector('[data-role="open-publish"]'),
                `${route.kind} mounts no publish sheet, so it must offer no control`,
            ).toBeNull();
        }
    });

    it('paints no sheet on a route that never resolved', () => {
        // The guard inside the sheet is defence, not a screen: a route with no
        // address is painted by paintUnresolvable, which offers no control and
        // no sheet. Asserting the guard's copy here would test a state the app
        // cannot reach.
        const { root } = paint({
            route: { kind: 'unresolvable', address: ADDR },
            overlay: { kind: 'publish-name' },
            tokens: new Map(),
        });
        expect(root.querySelector('[data-role="publish"]')).toBeNull();
        expect(root.textContent).not.toContain(PUBLISH_UNAVAILABLE);
    });

    it('builds both bridges under their opposite encoding rules', () => {
        const { root } = open();
        const nameInput = root.querySelector('input[name="stall-name"]') as HTMLInputElement;
        nameInput.value = 'Nato';
        nameInput.dispatchEvent(new Event('input'));
        const { web, pay } = links(root);
        // Cashtab web takes the BIP21 raw in the fragment; pay.e.cash encodes it.
        expect(web?.href).toContain(`#/send?bip21=${ADDR}?amount=5.46&op_return_raw=`);
        expect(pay?.href).toContain('pay.e.cash/?bip21=');
        expect(pay?.href).toContain(encodeURIComponent(`${ADDR}?amount=5.46`));
        expect(web?.href).not.toContain('%3A');
    });

    it('shows the bytes, because the wallet shows nothing else', () => {
        const { root } = open();
        const nameInput = root.querySelector('input[name="stall-name"]') as HTMLInputElement;
        nameInput.value = 'Nato';
        nameInput.dispatchEvent(new Event('input'));
        const { hex } = links(root);
        // 04 STL1, 04 "Nato", 01 <id>
        expect(hex?.textContent).toBe('0453544c31044e61746f0101');
        expect(root.textContent).toContain(PUBLISH_MUST_SIGN);
    });

    it('refuses a name that is too many bytes, and offers no link', () => {
        const { root } = open();
        const nameInput = root.querySelector('input[name="stall-name"]') as HTMLInputElement;
        // 17 three-byte characters is 51 bytes, while its JS length is 17.
        nameInput.value = 'ế'.repeat(17);
        nameInput.dispatchEvent(new Event('input'));
        const { web, pay, err } = links(root);
        expect(err?.hidden).toBe(false);
        expect(err?.textContent).toBe(PUBLISH_NAME_TOO_LONG);
        expect(web?.hasAttribute('href')).toBe(false);
        expect(pay?.getAttribute('aria-disabled')).toBe('true');
    });
});

describe('apex directs the seller to their own address', () => {
    it('names the receive address, not a public key they cannot see', () => {
        const { root } = paint({ route: { kind: 'home' }, overlay: { kind: 'idle' }, tokens: new Map() });
        expect(root.textContent).toContain(HOME_SELLER);
        // A seller can copy their address out of Cashtab; the pubkey is shown
        // nowhere, so the seller line must not send them looking for one.
        expect(HOME_SELLER.toLowerCase()).toContain('address');
        expect(HOME_SELLER.toLowerCase()).not.toContain('public key');
    });
});

describe('unresolvable-is-not-a-shareable-shop', () => {
    it('drops copy-link, offers a retry and a real link to list', () => {
        const { root, h } = paint({
            route: { kind: 'unresolvable', address: ADDR },
            overlay: { kind: 'idle' },
            address: ADDR,
            tokens: new Map(),
            pasted: true,
        });
        // A never-spent address is not a shop, so its link is not offered.
        expect(root.querySelector('[data-role="copy-link"]')).toBeNull();
        // But a listing is a new spend that resolves it, so retry is the way on.
        expect(root.querySelector('[data-role="retry"]')).not.toBeNull();
        // And listing is a link, not a sentence.
        const link = root.querySelector('[data-role="list-in-cashtab"]') as HTMLAnchorElement;
        expect(link).not.toBeNull();
        expect(link.getAttribute('href')).toContain('cashtab.com');
        expect(root.textContent).not.toContain(UNREACHABLE_BODY);
        // Retry re-reads the address.
        expect(h.onRetry).not.toHaveBeenCalled();
        (root.querySelector('[data-role="retry"]') as HTMLElement).click();
        expect(h.onRetry).toHaveBeenCalledTimes(1);
    });
});

describe('resolved-stall-shows-the-share-link-as-the-prize', () => {
    const cases: Array<[string, StallView['fetch']]> = [
        ['offers', { kind: 'offers', offers: [OFFER] }],
        ['empty', { kind: 'empty' }],
    ];
    for (const [label, fetch] of cases) {
        it(`says what the link is for and draws its QR (${label})`, () => {
            const { root } = paint(
                idlePubkey({
                    fetch,
                    tokens: new Map([[TOKEN_ID, BEANS]]),
                    panel: 'studio',
                }),
            );
            const share = root.querySelector('[data-role="copy-link"]') as HTMLElement;
            expect(share).not.toBeNull();
            expect(share.textContent).toContain(SHARE_LEDE);
            const qr = share.querySelector('svg.qr.share-qr');
            expect(qr).not.toBeNull();
            // A real QR is one path of modules, not an empty box.
            expect((qr!.querySelector('path')?.getAttribute('d')?.length ?? 0)).toBeGreaterThan(100);
        });
    }
});

describe('publish-sheet-carries-a-scannable-bip21', () => {
    it('draws the QR for a valid record and hides it for an invalid name', () => {
        const view = idlePubkey({
            fetch: { kind: 'empty' },
            overlay: { kind: 'publish-name' },
            stallName: 'Shop',
        });
        const { root } = paint(view);
        const qrBox = root.querySelector('[data-role="publish-qr"]') as HTMLElement;
        expect(qrBox).not.toBeNull();
        expect(qrBox.hidden).toBe(false);
        expect(qrBox.querySelector('svg.qr')).not.toBeNull();

        const input = root.querySelector('input[name="stall-name"]') as HTMLInputElement;
        input.value = '';
        input.dispatchEvent(new Event('input'));
        expect(qrBox.hidden).toBe(true);
    });
});

describe('expanded-card-shows-a-large-token-image', () => {
    it('puts a large icon cell at the top of the opened detail', () => {
        resetIconsForTests();
        const { root } = paint(
            idlePubkey({
                fetch: { kind: 'offers', offers: [OFFER] },
                tokens: new Map([[TOKEN_ID, BEANS]]),
                overlay: { kind: 'item', tokenId: TOKEN_ID, rail: 'listings' },
            }),
        );
        const face = root.querySelector('[data-role="item-face"]') as HTMLElement;
        expect(face).not.toBeNull();
        const big = face.querySelector('.item-ic.item-ic-lg') as HTMLElement;
        expect(big).not.toBeNull();
        // The hero still leads the card's head row — through its control since
        // 2026-09-18, which is what opens the picture at full size.
        const lead = face.querySelector('.face-h')?.firstElementChild as HTMLElement;
        expect(lead.getAttribute('data-role')).toBe('face-icon');
        expect(lead.firstElementChild).toBe(big);
        // No icon has loaded, so it holds the initials, never an empty square.
        expect(big.textContent?.length ?? 0).toBeGreaterThan(0);
    });
});

describe('apex signposts a demo without becoming a shop', () => {
    it('shows a coming-soon placeholder, not a fetched stall', () => {
        const h = handlers();
        const root = document.createElement('div');
        renderStall(root, { route: { kind: 'home' }, overlay: { kind: 'idle' }, tokens: new Map() }, h);
        const demo = root.querySelector('[data-role="demo-soon"]');
        expect(demo).not.toBeNull();
        expect(demo!.textContent).toContain(HOME_DEMO_SOON);
        // A real route now, not a "coming soon". Still a link: the apex never
        // fetches, so it cannot promise what that shop has in it.
        const open = demo!.querySelector('[data-role="open-demo"]') as HTMLAnchorElement;
        expect(open).not.toBeNull();
        open.click();
        expect(h.onOpenStall).toHaveBeenCalledWith(DEMO_STALL_ADDRESS);
        // The copy promises the page, never the inventory: this stall's last
        // offer can sell, and Stall cannot tell that it did.
        expect(demo!.textContent).not.toMatch(/coming soon/i);
        expect(demo!.textContent).not.toMatch(/\bdemo\b(?!\.)/i);
        // The door never paints a shop: no offer rows, no copy-link, no price.
        expect(root.querySelector('[data-role="price"]')).toBeNull();
        expect(root.querySelector('[data-role="copy-link"]')).toBeNull();
        // The deck's rows are the only `.item`s a door may carry: fixture, inert.
        for (const item of root.querySelectorAll('.item')) {
            expect(item.closest('[data-role="door-deck"]'), 'an item outside the deck').not.toBeNull();
        }
    });
});

describe('unresolvable narrates the journey forward', () => {
    it('tells a new seller this is the first step, not a dead end', () => {
        const { root } = paint({
            route: { kind: 'unresolvable', address: ADDR },
            overlay: { kind: 'idle' },
            address: ADDR,
            tokens: new Map(),
            pasted: true,
        });
        // The forward half is the checklist: the next two steps say what opens here.
        expect(root.textContent).toContain(copy.FIRST_STALL_STEPS[1].status);
        expect(root.textContent).toContain(copy.FIRST_STALL_STEPS[2].status);
    });
});

describe('the-sellers-sign-carries-no-brand-mark', () => {
    /**
     * The sign is the seller's (round 9, owner 2026-09-15: "bỏ khỏi bảng").
     * A platform mark beside a seller's name made Stall the co-author of the
     * shop, was the one element no look or decoration could dress (the same
     * button blue on Rural's wood, among Neo's neon, on Modern's paper), and
     * read as a credential next to the name — the wax seal's problem in
     * miniature. The brand keeps the door, the stream plate, the share card
     * and the sparse-shop motif; the sign leads with the seller's headings.
     */
    it('a stall sign has no mark and leads with the headings; the door keeps its mark', () => {
        const stall = paint(
            idlePubkey({
                fetch: { kind: 'offers', offers: [OFFER] },
                tokens: new Map([[TOKEN_ID, BEANS]]),
                recordTheme: decodeTheme(NEO_CITY_THEME_ID),
                stallName: 'Riverside Goods',
            }),
        ).root;
        const sign = stall.querySelector('.stall-head .stall-sign') as HTMLElement;
        expect(sign).not.toBeNull();
        expect(sign.querySelector('img.stall-mark'), 'no platform mark on the seller\'s sign').toBeNull();
        expect(sign.firstElementChild?.classList.contains('stall-headings'), 'the headings lead the sign').toBe(true);

        const door = paint({ route: { kind: 'home' }, overlay: { kind: 'idle' }, tokens: new Map() }).root;
        const brand = door.querySelector('.door-brand') as HTMLElement;
        const mark = brand.querySelector('img.stall-mark') as HTMLImageElement;
        expect(mark, 'the door keeps the brand').not.toBeNull();
        expect(mark.getAttribute('src'), 'the logo asset is wired').toBeTruthy();
        expect(mark.alt, 'decorative: the wordmark beside it announces identity').toBe('');
        expect(brand.firstElementChild).toBe(mark);
    });

    /**
     * The DOM half above is one road; a sheet is the other. Widened by the
     * static scan of step 8g6 (`scripts/look-seals.mjs`): no served sheet —
     * a private look's included — paints one of Stall's brand marks
     * (`BRAND_FILES`, read by their bytes) in a rule on the page's or the
     * wall's sign, and a look's own seal, pinned by hash in `LOOK_SEALS`,
     * paints only under its own look and only on the sign
     * (`the-seal-paints-only-under-its-own-look`). **Stated limit**: the
     * scan knows those files by their bytes; it cannot judge any other
     * picture a look's sheet paints on the sign, which stays the private
     * review's and step 9's release diff's.
     */
    it('no served sheet paints a brand mark on the sign, nor a seal off its own look', async () => {
        const sheets = await guardSheets();
        expect(brandOnSignProblems(sheets)).toEqual([]);
        expect(sealPlacementProblems(sheets).problems).toEqual([]);
        const planted = sheets.map((sheet) =>
            sheet.path === 'src/ui/theme-modern.css'
                ? { ...sheet, css: `${sheet.css}\n.t-modern .stall-sign::before { background-image: url(./logo-mark.png); }\n` }
                : sheet,
        );
        expect(planted.some((sheet) => sheet.css.includes('logo-mark.png')), 'the shipped sheet is in the list').toBe(true);
        expect(brandOnSignProblems(planted)).toEqual([
            "src/ui/theme-modern.css: url(./logo-mark.png) paints Stall's brand mark on the seller's sign (.t-modern .stall-sign::before)",
        ]);
    });
});

describe('theme ornament is data, not per-theme code', () => {
    function ornOf(theme: ReturnType<typeof decodeTheme>): HTMLElement | null {
        const { root } = paint(
            idlePubkey({
                fetch: { kind: 'offers', offers: [OFFER] },
                tokens: new Map([[TOKEN_ID, BEANS]]),
                recordTheme: theme,
            }),
        );
        return root.querySelector('.stall .orn') as HTMLElement | null;
    }

    it('Neo city ships a ticker strip and Rural a plate, above the sign', () => {
        const neo = ornOf(decodeTheme(NEO_CITY_THEME_ID));
        expect(neo, 'Neo city ships an ornament').not.toBeNull();
        expect(neo!.classList.contains('orn-ticker')).toBe(true);
        expect(neo!.textContent).toBe('// stall.cash');

        const rural = ornOf(decodeTheme(RURAL_THEME_ID));
        expect(rural, 'Rural ships an ornament').not.toBeNull();
        expect(rural!.classList.contains('orn-plate')).toBe(true);
        expect(rural!.textContent).toBe('Market stall');
    });

    it('Modern and an unknown id ship none — the strip simply does not appear', () => {
        expect(ornOf(decodeTheme(DEFAULT_THEME_ID))).toBeNull();
        expect(ornOf(decodeTheme(0xfe))).toBeNull();
    });

    it('sits at the very top of the stall, before the header', () => {
        const { root } = paint(
            idlePubkey({
                fetch: { kind: 'offers', offers: [OFFER] },
                tokens: new Map([[TOKEN_ID, BEANS]]),
                recordTheme: decodeTheme(NEO_CITY_THEME_ID),
            }),
        );
        const stall = root.querySelector('.stall') as HTMLElement;
        expect(stall.firstElementChild?.classList.contains('orn')).toBe(true);
    });
});

describe('publish sheet is a sheet, not a row in the shop', () => {
    /**
     * The seller opened this deliberately, so it sits over the stall rather
     * than pushing the offers down. It carries the dialog roles a screen reader
     * needs, and the scrim closes it — a modal with only one way out is a trap
     * on a phone. A click inside the sheet must not close it.
     */
    it('mounts a scrim over the stall and closes only on the scrim', () => {
        const { root, h } = paint(
            idlePubkey({
                fetch: { kind: 'offers', offers: [OFFER] },
                tokens: new Map([[TOKEN_ID, BEANS]]),
                overlay: { kind: 'publish-name' },
            }),
        );
        const scrim = root.querySelector('[data-role="sheet-scrim"]') as HTMLElement | null;
        expect(scrim, 'the sheet is carried by a scrim').not.toBeNull();
        const sheet = scrim!.querySelector('[data-role="publish"]') as HTMLElement | null;
        expect(sheet, 'the sheet sits inside the scrim').not.toBeNull();
        expect(sheet!.classList.contains('sheet')).toBe(true);
        expect(sheet!.getAttribute('role')).toBe('dialog');
        expect(sheet!.getAttribute('aria-modal')).toBe('true');
        // Over the stall, not inside the body flow that holds the offer rows.
        expect(scrim!.parentElement?.classList.contains('stall')).toBe(true);
        expect(root.querySelector('.stall-body')?.contains(scrim!)).toBe(false);

        sheet!.dispatchEvent(new Event('click', { bubbles: true }));
        expect(h.onClosePublish, 'a click inside the sheet keeps it open').not.toHaveBeenCalled();
        scrim!.dispatchEvent(new Event('click', { bubbles: true }));
        expect(h.onClosePublish).toHaveBeenCalledTimes(1);
    });
});

describe('unscannable-link-drops-the-qr-not-the-page', () => {
    /**
     * `qrMatrix` threw above ~2,300 characters, and `renderStall` empties the
     * root before it paints — so a forwarded link with a long query string blew
     * up mid-paint and left a permanently white page. Every repaint threw
     * again, so the retry control could not rescue it. Reproduced: a 2,603
     * character search string, `root.childElementCount === 0`.
     *
     * Since 2026-09-07 the junk never reaches the link at all: `shareUrl()`
     * keeps only a well-formed `?m=`, so the share link is short whatever the
     * address bar carries, and the code always paints. The `fitsQr` guard and
     * `SHARE_QR_TOO_LONG` stay as insurance behind it (`fitsQr` is pinned in
     * `qr.test.ts`); this test now asserts the prevention one layer up.
     */
    const longSearch = `?m=${'a'.repeat(2600)}`;

    function paintWithSearch(search: string) {
        const before = window.location.href;
        window.history.replaceState({}, '', `/s/x${search}`);
        try {
            // The share block lives behind the studio tab now.
            return paint(idlePubkey({ fetch: { kind: 'empty' }, panel: 'studio' }));
        } finally {
            window.history.replaceState({}, '', before);
        }
    }

    it('still paints the stall, and a junk query never reaches the link', () => {
        const { root } = paintWithSearch(longSearch);
        expect(root.childElementCount, 'the page is not blank').toBeGreaterThan(0);
        expect(root.querySelector('.stall')).not.toBeNull();
        const share = root.querySelector('[data-role="copy-link"]');
        expect(share, 'the copy control survives').not.toBeNull();
        const field = share!.querySelector('.share-url') as HTMLInputElement;
        expect(field.value, 'a malformed hint is dropped, not carried').toBe(
            `${window.location.origin}/s/x`,
        );
        expect(share!.querySelector('svg.qr'), 'the code paints').not.toBeNull();
        expect(root.querySelector('[data-role="qr-too-long"]')).toBeNull();
        // The insurance behind it still exists and still says its sentence.
        expect(SHARE_QR_TOO_LONG.length).toBeGreaterThan(0);
    });

    it('a normal link still gets its code', () => {
        const { root } = paintWithSearch('');
        const share = root.querySelector('[data-role="copy-link"]');
        expect(share!.querySelector('svg.qr')).not.toBeNull();
        expect(root.querySelector('[data-role="qr-too-long"]')).toBeNull();
    });
});

describe('an-item-link-is-answered-from-the-view-as-it-stands', () => {
    /**
     * `itemHintAnswer` is the one reading of an `?item=` link: the app opens
     * the face from it once, every paint takes the note from it
     * (D-2026-11-22-04). Held here on the states no screen paints today too
     * — the opening frame — so the answer stays right if one ever does.
     */
    const FIRMA = '0387947fd575db4fb19a3e322f635dec37fd192b5941625b66bc4b2c3008cbf0';
    const TWIN = `${TOKEN_ID.slice(0, 20)}${'ef'.repeat(22)}`;
    const second = (tokenId: string, txid: string): StallOffer => ({
        ...OFFER,
        outpoint: { txid, outIdx: 0 },
        tokenId,
    });

    it('opens the one listed token, counting two offers of it as one', () => {
        const gift = second(TOKEN_ID, 'ee'.repeat(32));
        expect(
            itemHintAnswer(idlePubkey({ itemHint: TOKEN_ID, fetch: { kind: 'offers', offers: [OFFER, gift] } })),
        ).toEqual({ open: TOKEN_ID });
    });

    it('says one of five things when it opens nothing, each about what was read', () => {
        const at = (over: Partial<StallView>) =>
            itemHintAnswer(idlePubkey({ itemHint: TOKEN_ID.slice(0, 12), ...over }));
        expect(
            at({ fetch: { kind: 'offers', offers: [OFFER, second(TWIN, 'ee'.repeat(32))] } }),
            'two tokens share the prefix',
        ).toEqual({ note: 'several' });
        expect(at({ fetch: { kind: 'empty' } })).toEqual({ note: 'unknown' });
        expect(at({ fetch: { kind: 'offers', offers: [second('aa'.repeat(32), 'ee'.repeat(32))] } })).toEqual({
            note: 'unknown',
        });
        expect(
            at({ fetch: { kind: 'offers', offers: [second('aa'.repeat(32), 'ee'.repeat(32))], dropped: 2 } }),
        ).toEqual({ note: 'partial' });
        expect(at({ fetch: { kind: 'unreachable', triedAtMs: 1, hosts: [] } })).toEqual({ note: 'unread' });
        expect(
            itemHintAnswer(
                idlePubkey({ itemHint: FIRMA.slice(0, 12), fetch: { kind: 'offers', offers: [second(FIRMA, 'ee'.repeat(32))] } }),
            ),
        ).toEqual({ note: 'withheld' });
        expect(
            itemHintAnswer({ route: { kind: 'unresolvable', address: ADDR }, overlay: { kind: 'idle' }, tokens: new Map(), itemHint: TOKEN_ID }),
        ).toEqual({ note: 'unread' });
    });

    it('says nothing with no link, under a face, while opening, and off a stall', () => {
        expect(itemHintAnswer(idlePubkey({ fetch: { kind: 'empty' } }))).toBeUndefined();
        expect(
            itemHintAnswer(
                idlePubkey({ itemHint: TOKEN_ID, fetch: { kind: 'empty' }, overlay: { kind: 'item', tokenId: TOKEN_ID, rail: 'listings' } }),
            ),
            'a face a live sell-out hid',
        ).toBeUndefined();
        expect(itemHintAnswer(idlePubkey({ itemHint: TOKEN_ID, fetch: { kind: 'opening' } }))).toBeUndefined();
        // An address link opens as `unresolved` before anything is read: not
        // "could not read" until a read has failed.
        expect(
            itemHintAnswer({
                route: { kind: 'unresolved', address: ADDR },
                fetch: { kind: 'opening' },
                overlay: { kind: 'idle' },
                tokens: new Map(),
                itemHint: TOKEN_ID,
            }),
        ).toBeUndefined();
        expect(
            itemHintAnswer({ route: { kind: 'home' }, overlay: { kind: 'idle' }, tokens: new Map(), itemHint: TOKEN_ID }),
        ).toBeUndefined();
    });
});

describe('a-shared-link-carries-only-the-params-this-app-honours', () => {
    /**
     * `shareUrl()` passed `location.search` through whole, so a seller who
     * opened their stall from its own `?view=broadcast` link copied, scanned
     * and **printed** a code that opened the stream overlay — a screen with
     * no control on it — and a few kilobytes of junk query took the poster
     * away with no sentence. A share link is a claim about where the stall
     * lives: only the `?m=` hint this app honours rides on it, gated the way
     * `loadManifest` gates it, and the code is the link.
     */
    const HINT = 'ab'.repeat(32);

    function shareWith(search: string) {
        const before = window.location.href;
        window.history.replaceState({}, '', `/s/x${search}`);
        try {
            const { root } = paint(idlePubkey({ fetch: { kind: 'empty' }, panel: 'studio' }));
            const share = root.querySelector('[data-role="copy-link"]')!;
            const field = share.querySelector('.share-url') as HTMLInputElement;
            const qr = share.querySelector('svg.qr path') as SVGPathElement | null;
            return { value: field.value, qrPath: qr?.getAttribute('d') ?? null };
        } finally {
            window.history.replaceState({}, '', before);
        }
    }

    it('drops the broadcast options and anything else, and keeps a well-formed hint', () => {
        const origin = window.location.origin;
        const junk = shareWith('?view=broadcast&preset=rail&cards=quotes&junk=1&pay=abcdef123456');
        expect(junk.value).toBe(`${origin}/s/x`);
        // An `?item=` landing is a link to one listing's face, not where the
        // stall lives: a seller who opened their stall from one shares the
        // stall.
        const item = shareWith('?item=abcdef123456');
        expect(item.value).toBe(`${origin}/s/x`);
        const both = shareWith(`?item=abcdef123456&m=${HINT}`);
        expect(both.value).toBe(`${origin}/s/x?m=${HINT}`);
        const hinted = shareWith(`?view=broadcast&m=${HINT}&junk=1`);
        expect(hinted.value).toBe(`${origin}/s/x?m=${HINT}`);
        const malformed = shareWith(`?m=${HINT.slice(0, 63)}`);
        expect(malformed.value, 'a hint that is not a txid is not a hint').toBe(`${origin}/s/x`);
    });

    it('the code is the link, and stays scannable under a long junk query', () => {
        const hinted = shareWith(`?m=${HINT}&junk=${'z'.repeat(2600)}`);
        expect(hinted.value).toBe(`${window.location.origin}/s/x?m=${HINT}`);
        expect(hinted.qrPath, 'the code paints').not.toBeNull();
        expect(hinted.qrPath).toBe(qrPathOf(hinted.value));
    });
});

describe('screens have an outline and a main landmark', () => {
    /**
     * The whole site was `div`s: no heading anywhere, so a screen-reader user
     * had nothing to navigate by and the page had no outline. `stall.css`
     * selects on class, so this is purely additive.
     */
    it('gives each screen one h1 and one main, and never an empty heading', () => {
        for (const view of [
            { route: { kind: 'home' }, overlay: { kind: 'idle' }, tokens: new Map() } as StallView,
            idlePubkey({ fetch: { kind: 'offers', offers: [OFFER] }, tokens: new Map([[TOKEN_ID, BEANS]]) }),
            idlePubkey({ fetch: { kind: 'empty' } }),
        ]) {
            const { root } = paint(view);
            expect(root.querySelectorAll('h1')).toHaveLength(1);
            expect(root.querySelectorAll('main')).toHaveLength(1);
            for (const h of root.querySelectorAll('h1, h2')) {
                expect(h.textContent, 'a heading with no text is worse than none').not.toBe('');
            }
        }
    });
});

describe('phone-keyboard-cannot-invalidate-a-pasted-address', () => {
    /**
     * cashaddr is case-strict: `Ecash:qq…` fails validation for an address that
     * is correct. A phone keyboard capitalises the first character, so without
     * this a seller typing their own address is told it is not an eCash
     * address. Not fixed by lowercasing in the parser — mixed case is a real
     * cashaddr signal.
     */
    it('turns off autocapitalize and autocorrect on the paste field', () => {
        const { root } = paint({
            route: { kind: 'home' },
            overlay: { kind: 'idle' },
            tokens: new Map(),
        });
        const input = root.querySelector('.paste-in') as HTMLInputElement;
        expect(input.getAttribute('autocapitalize')).toBe('none');
        expect(input.getAttribute('autocorrect')).toBe('off');
    });
});

describe('controls that look like buttons are not underlined', () => {
    /**
     * `.buy` and `.mini` are worn by both `<button>` and `<a>`. An anchor is
     * inline by default, so `width: 100%` was ignored and the padding overflowed
     * the line box wherever the parent was not flex — which is `listInCashtab`,
     * on the first screen a new seller sees. Since round 8 the box is `flex`
     * (a block-level box too — the glyph sits beside the words); what the
     * rule refuses is the inline default.
     */
    it('gives .buy a block box and no underline', () => {
        const css = readFileSync(join(UI_DIR, 'stall.css'), 'utf8').replace(
            /\/\*[\s\S]*?\*\//g,
            '',
        );
        const buy = css.match(/\.buy\s*\{([^}]+)\}/);
        expect(buy).not.toBeNull();
        expect(buy![1]).toMatch(/display:\s*(block|flex)/);
        expect(buy![1]).toMatch(/text-decoration:\s*none/);
        const mini = css.match(/\.mini\s*\{([^}]+)\}/);
        expect(mini![1]).toMatch(/text-decoration:\s*none/);
    });
});

describe('initials-survive-an-astral-name', () => {
    it('does not split a surrogate pair into a lone half', () => {
        const { root, restore } = (() => {
            const p = probeImages();
            const painted = paint(
                idlePubkey({
                    fetch: { kind: 'offers', offers: [OFFER] },
                    tokens: new Map([[TOKEN_ID, { ...BEANS, name: '𝒮𝒽𝑜𝓅' }]]),
                }),
            );
            return { root: painted.root, restore: p.restore };
        })();
        try {
            const cell = root.querySelector('.item-ic') as HTMLElement;
            const text = cell.textContent ?? '';
            for (const unit of text) {
                const code = unit.charCodeAt(0);
                expect(code >= 0xd800 && code <= 0xdfff && unit.length === 1).toBe(false);
            }
            expect([...text]).toHaveLength(2);
        } finally {
            restore();
        }
    });
});

describe('grouped-price-is-an-asked-amount-of-this-stall', () => {
    /**
     * One token, one card (owner, 2026-08-29). The card's figure must be an
     * `askedSats` the covenant encodes — the cheapest buyable of this stall's
     * own listings, never the market's (§10: the index silently drops offers,
     * so "lowest on Agora" is unprovable) and never a computed number. The
     * count label is its own words, because "from" already means minimum-take.
     */
    it('shows one card per token, priced at the cheapest ask', () => {
        const dear: StallOffer = {
            ...OFFER,
            outpoint: { ...OUTPOINT, outIdx: 3 },
            askedSats: 900n * 100n,
            priceNanoSatsPerAtom: 900n * 100n * 1_000_000_000n,
        };
        const cheap: StallOffer = {
            ...OFFER,
            outpoint: { ...OUTPOINT, outIdx: 4 },
            askedSats: 300n * 100n,
            priceNanoSatsPerAtom: 300n * 100n * 1_000_000_000n,
        };
        const other: StallOffer = {
            ...OFFER,
            tokenId: OTHER_TOKEN,
            outpoint: { ...OUTPOINT, outIdx: 5 },
        };
        // Interleaved on the way in, exactly as an unsorted index answers.
        // Both fungible on purpose: this is a test about ordering, and two
        // different categories would divide them into sections instead.
        const { root } = paint(
            offersView(
                [dear, other, cheap],
                new Map([
                    [TOKEN_ID, BEANS],
                    [OTHER_TOKEN, { ...TEA, tokenType: BEANS.tokenType }],
                ]),
            ),
        );
        // One card per token now (owner, 2026-08-29): the two Beans offers
        // are one card whose figure is the cheapest ask — an actual
        // `askedSats`, never computed — with a count label that is not a
        // second "from".
        const names = [...root.querySelectorAll('.item-n')].map((n) => n.textContent);
        expect(names, 'two tokens, two cards').toEqual(['Green Tea', 'Roasted Beans']);
        const prices = [...root.querySelectorAll('[data-role="price"]')].map(
            (p) => p.textContent,
        );
        expect(prices[1], 'the grouped card shows the cheapest ask').toBe('300');
        // The rows carry no glance lines; "lowest of N" is the face's.
        expect(root.querySelector('.item-lots')).toBeNull();
        const face = paint(
            offersView(
                [dear, other, cheap],
                new Map([
                    [TOKEN_ID, BEANS],
                    [OTHER_TOKEN, { ...TEA, tokenType: BEANS.tokenType }],
                ]),
                { overlay: { kind: 'item', tokenId: TOKEN_ID, rail: 'listings' } },
            ),
        ).root;
        expect(face.querySelector('.item-lots')?.textContent).toBe(lowestOfListings(2));
    });

    it('lists every offer of the token in the detail, cheapest first', () => {
        const dear: StallOffer = {
            ...OFFER,
            outpoint: { ...OUTPOINT, outIdx: 3 },
            askedSats: 900n * 100n,
            priceNanoSatsPerAtom: 900n * 100n * 1_000_000_000n,
        };
        const cheap: StallOffer = {
            ...OFFER,
            outpoint: { ...OUTPOINT, outIdx: 4 },
            askedSats: 300n * 100n,
            priceNanoSatsPerAtom: 300n * 100n * 1_000_000_000n,
        };
        const { root } = paint(
            offersView([dear, cheap], undefined, {
                overlay: { kind: 'item', tokenId: TOKEN_ID, rail: 'listings' },
            }),
        );
        const block = root.querySelector('[data-role="listings"]');
        expect(block, 'the detail carries the listings block').not.toBeNull();
        expect(block!.textContent).toContain(listingsAtThisStall(2));
        const figures = [...block!.querySelectorAll('[data-role="price"]')].map(
            (n) => n.textContent,
        );
        // Each figure is that offer's own asked amount, cheapest first, and
        // each wears the price role so the layout guard protects it too.
        expect(figures).toEqual(['300 XEC', '900 XEC']);
        // The card's stock line is the sum of real UTXO remainders.
        expect(root.querySelector('[data-role="item-stock"]')?.textContent).toContain('24 left');
    });
});

describe('repaint-keeps-the-focused-control', () => {
    /**
     * Every handler in `app.ts` ends in a repaint and `renderStall` replaces the
     * whole tree, so pressing Enter on an offer put focus back on `<body>`: a
     * keyboard user had to tab from the top of the page to reach the disclosure
     * they had just opened, and a live agora message did the same thing
     * mid-interaction. Focus survives by a stable key per control.
     */
    it('returns focus to the same offer row across a repaint', () => {
        const root = document.createElement('div');
        document.body.append(root);
        try {
            const view = offersView([OFFER]);
            renderStall(root, view, handlers());
            const row = root.querySelector('button.item-head') as HTMLButtonElement;
            row.focus();
            expect(document.activeElement).toBe(row);
            const key = row.getAttribute('data-focus-key');
            expect(key).toBe(`offer:${OUTPOINT.txid}:${OUTPOINT.outIdx}`);

            renderStall(root, view, handlers());
            const after = root.querySelector('button.item-head') as HTMLButtonElement;
            expect(after, 'a fresh element, same identity').not.toBe(row);
            expect(document.activeElement, 'focus followed the key').toBe(after);
        } finally {
            root.remove();
        }
    });

    it('lands on neutral ground when the control it was on is gone', () => {
        const root = document.createElement('div');
        document.body.append(root);
        try {
            renderStall(root, offersView([OFFER]), handlers());
            (root.querySelector('button.item-head') as HTMLButtonElement).focus();
            // The offer sold: its outpoint is spent, so the row is not "the same
            // row that moved" and must not hand focus to whatever replaced it.
            // But `<body>` is not the answer either — that resets a screen
            // reader to the top of the page. The container is neutral ground.
            renderStall(root, idlePubkey({ fetch: { kind: 'empty' } }), handlers());
            expect(root.querySelector('button.item-head')).toBeNull();
            expect((document.activeElement as HTMLElement).closest('.item-head')).toBeNull();
            expect(document.activeElement, 'the shop, not the page').toBe(
                root.querySelector('.stall'),
            );
        } finally {
            root.remove();
        }
    });

    it('hands focus back to the opener when the sheet closes', () => {
        /**
         * The WAI-ARIA dialog contract: focus returns to the control that
         * opened the dialog. The sheet's own controls vanish with it, so
         * without the opener snapshot every close dropped a keyboard
         * visitor at `<body>` — and the openers already carry focus keys.
         */
        const root = document.createElement('div');
        document.body.append(root);
        try {
            const idle = offersView([OFFER]);
            renderStall(root, idle, handlers());
            const opener = root.querySelector('[data-focus-key="tab-studio"]') as HTMLElement;
            opener.focus();

            renderStall(root, offersView([OFFER], undefined, { overlay: { kind: 'publish-name' } }), handlers());
            // Focus is wherever the sheet put it; what matters is that the
            // opener's key was snapshot on the idle→open edge.
            renderStall(root, idle, handlers());
            expect(
                document.activeElement?.getAttribute('data-focus-key'),
                'the control that opened the sheet has it back',
            ).toBe('tab-studio');
        } finally {
            root.remove();
        }
    });
});

describe('a-book-move-is-spoken-not-only-pulsed', () => {
    /**
     * The page's premise is a live socket, and every visible signal of a move
     * — the outline pulse, the feed row — is silent to a screen reader. One
     * polite region on `<body>`, beside the root and not inside it, because
     * an aria-live node rebuilt by the very paint it announces is one a
     * reader never hears.
     */
    it('announces into a persistent region outside the replaced tree', () => {
        const root = document.createElement('div');
        document.body.append(root);
        try {
            renderStall(
                root,
                offersView([OFFER], undefined, { justChanged: new Set([OFFER.tokenId]) }),
                handlers(),
            );
            const region = document.getElementById('sr-live');
            expect(region).not.toBeNull();
            expect(region!.closest('.frame'), 'outside the replaced tree').toBeNull();
            expect(region!.getAttribute('role')).toBe('status');
            expect(region!.textContent).toBe(EVENT_BOOK);

            // The same message twice still reads as a change to the region,
            // or the second move of a busy stall is never announced.
            renderStall(
                root,
                offersView([OFFER], undefined, { justChanged: new Set([OFFER.tokenId]) }),
                handlers(),
            );
            expect(region!.textContent).not.toBe(EVENT_BOOK);
            expect(region!.textContent!.trimEnd()).toBe(EVENT_BOOK);

            // A quiet paint says nothing new.
            renderStall(root, offersView([OFFER]), handlers());
            expect(region!.textContent!.trimEnd()).toBe(EVENT_BOOK);
        } finally {
            root.remove();
        }
    });
});

describe('sheet-closes-on-escape', () => {
    /**
     * `aria-modal="true"` was a claim the markup did not honour: there was no
     * way out but the scrim and the close button, and focus never entered the
     * sheet at all.
     */
    it('takes focus on open and closes on Escape', () => {
        const root = document.createElement('div');
        document.body.append(root);
        try {
            const h = handlers();
            renderStall(
                root,
                idlePubkey({
                    fetch: { kind: 'offers', offers: [OFFER] },
                    tokens: new Map([[TOKEN_ID, BEANS]]),
                    overlay: { kind: 'publish-name' },
                }),
                h,
            );
            const sheet = root.querySelector('[data-role="publish"]') as HTMLElement;
            expect(sheet.tabIndex, 'focusable without joining the tab order').toBe(-1);
            sheet.focus();
            expect(document.activeElement).toBe(sheet);

            sheet.dispatchEvent(
                new KeyboardEvent('keydown', { key: 'a', bubbles: true }),
            );
            expect(h.onClosePublish, 'only Escape closes it').not.toHaveBeenCalled();
            sheet.dispatchEvent(
                new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
            );
            expect(h.onClosePublish).toHaveBeenCalledTimes(1);
        } finally {
            root.remove();
        }
    });
});

describe('the-way-out-is-at-both-ends-of-the-sheet', () => {
    /**
     * The sheet is 92vh on a phone — the scrim is a sliver and Escape needs a
     * keyboard — and it holds two whole record editors, so a close only at the
     * foot meant scrolling everything to leave. The head carries a close the
     * seller can always reach; the foot keeps the quiet one beside the
     * ask-outright control, after both editors, because the refresh it offers
     * re-reads both records alike.
     */
    it('closes from the header without scrolling, and from the foot after the editors', () => {
        const h = handlers();
        const root = document.createElement('div');
        renderStall(
            root,
            idlePubkey({
                fetch: { kind: 'offers', offers: [OFFER] },
                tokens: new Map([[TOKEN_ID, BEANS]]),
                overlay: { kind: 'publish-name' },
            }),
            h,
        );
        const top = root.querySelector(
            '.sheet-head [data-role="publish-close-top"]',
        ) as HTMLButtonElement;
        expect(top, 'the header holds a close').not.toBeNull();
        expect(top.getAttribute('aria-label')).toBe(PUBLISH_CLOSE);
        top.click();
        expect(h.onClosePublish).toHaveBeenCalledTimes(1);

        const bottom = root.querySelector(
            '.sheet-foot [data-role="publish-close"]',
        ) as HTMLButtonElement;
        expect(bottom, 'the foot keeps its close').not.toBeNull();
        bottom.click();
        expect(h.onClosePublish).toHaveBeenCalledTimes(2);

        // The close is the whole foot now: the ask-outright control that stood
        // beside it was removed on 2026-09-17 (see `sheetFoot`).
        expect(
            root.querySelectorAll('.sheet-foot button'),
            'the foot is one control',
        ).toHaveLength(1);
        const describe = root.querySelector('[data-role="describe"]');
        if (describe !== null) {
            expect(
                describe.compareDocumentPosition(bottom) &
                    Node.DOCUMENT_POSITION_FOLLOWING,
                'the foot trails the description editor',
            ).toBeTruthy();
        }
    });
});

describe('danger-is-reserved-for-what-is-wrong', () => {
    /**
     * The two handoff sentences are the most load-bearing text on the buyer's
     * path, and they are an explanation. Painting them in the danger colour on
     * every expanded card spent the one colour that should mean something has
     * gone wrong. `.ctx` keeps the validation errors and the unbuyable line.
     */
    it('paints the handoff lines as notes, not errors', () => {
        const { root } = paint(
            idlePubkey({
                fetch: { kind: 'offers', offers: [OFFER] },
                overlay: { kind: 'item', tokenId: TOKEN_ID, rail: 'listings' },
                tokens: new Map([[TOKEN_ID, BEANS]]),
            }),
        );
        const panel = root.querySelector('[data-role="item-face"]') as HTMLElement;
        const notes = [...panel.querySelectorAll('.note')].map((n) => n.textContent);
        expect(notes).toContain(HANDOFF_MAY_PRESELECT);
        expect(notes).toContain(HANDOFF_PRICE_IS_NOT_THE_ROW);
        // The buyable card has nothing wrong with it, so nothing is red.
        expect(panel.querySelector('.ctx')).toBeNull();
    });
});

/**
 * Resolve a `font-size` declaration to px, or **refuse the block loudly**.
 *
 * The first version matched `/([\d.]+)px/` and `continue`d when the regex
 * found nothing — so converting the type scale to `rem` would have turned the
 * two guards below into no-ops that stay green while guarding nothing. A
 * guard that cannot read a value must fail the suite, never skip the block.
 *
 * `px` is exact. `rem` resolves against the browser default of 16, which is
 * safe because the stylesheet never sets a font-size on `html` (asserted
 * below). Anything else — `em`, `clamp()`, `var()` — depends on context this
 * static scan does not have, so it is refused: use px or rem in blocks these
 * guards read.
 */
function fontSizePx(block: string): number | undefined {
    const decl = block.match(/font-size:\s*([^;}]+)/);
    if (decl === null) {
        return undefined;
    }
    const value = decl[1]!.trim();
    if (value === 'inherit') {
        return undefined;
    }
    // A theme-supplied size resolves through the shipped table: the guard
    // takes the smallest value any look gives the var, so a floor holds for
    // every theme at once rather than being skipped as unreadable.
    const themed = value.match(/^var\((--s-[a-z-]+)\)$/);
    if (themed !== null) {
        let min = Infinity;
        for (const t of SHIPPED_THEMES) {
            const emitted = themeVars(decodeTheme(t.id))[themed[1]!];
            const px = emitted?.match(/^([\d.]+)px$/);
            if (px == null) {
                throw new Error(
                    `${themed[1]} is used as a font-size and "${emitted}" is not a px value this guard can read`,
                );
            }
            min = Math.min(min, Number(px[1]));
        }
        return min;
    }
    const sized = value.match(/^([\d.]+)(px|rem)$/);
    if (sized === null) {
        throw new Error(
            `font-size "${value}" cannot be statically resolved — use px, rem or a --s-* var in guarded blocks`,
        );
    }
    const n = Number(sized[1]);
    return sized[2] === 'px' ? n : n * 16;
}

describe('muted-text-is-not-microscopic', () => {
    /**
     * `--s-muted` carries real content, not decoration: the rate, the stock,
     * the address, and the hosts box that says what we tried and why we failed.
     * Its floor is `MIN_CONTRAST` (3), which is the WCAG threshold for
     * interface components rather than for body text — correct for
     * `--s-accent`, which is a button background, and thin for a sentence.
     *
     * This does not make the palette compliant; 4.5:1 is the AA floor for text
     * at any size below 24px, and the shipped `muted` values sit at 4.33
     * (Modern) and 3.63 (Rural). What it does is stop the weakest colour on the
     * page from also being the smallest type. Raising the floor itself would
     * replace two shipped palettes with ink — see `legibleOn`, which swaps
     * rather than darkens — and that is a look change, not a fix.
     */
    it('sets no muted role below 11px', () => {
        const css = readFileSync(join(UI_DIR, 'stall.css'), 'utf8').replace(
            /\/\*[\s\S]*?\*\//g,
            '',
        );
        // The rem fallback in `fontSizePx` rests on the root staying at the
        // browser default. A `font-size` on html would quietly re-scale it.
        expect(css).not.toMatch(/html[^{]*\{[^}]*font-size/);

        const offenders: string[] = [];
        for (const block of css.split('}')) {
            if (!block.includes('color: var(--s-muted)')) {
                continue;
            }
            const px = fontSizePx(block);
            if (px !== undefined && px < 11) {
                const selector = block.split('{')[0]!.trim().replace(/\s+/g, ' ');
                offenders.push(`${selector} at ${px}px`);
            }
        }
        expect(offenders, 'muted is the weakest colour; it may not also be the smallest type').toEqual([]);
    });
});

describe('ios-does-not-zoom-a-focused-field', () => {
    /**
     * iOS Safari zooms the page when a field with type below 16px takes focus,
     * and does not zoom back out. On the apex that lands a seller inside a
     * pinched page on the one screen the door exists to serve. The `<select>`
     * for the look counts: it wears `.paste-in` too.
     */
    it('gives every field at least 16px', () => {
        const css = readFileSync(join(UI_DIR, 'stall.css'), 'utf8').replace(
            /\/\*[\s\S]*?\*\//g,
            '',
        );
        const { root } = paint({
            route: { kind: 'home' },
            overlay: { kind: 'idle' },
            tokens: new Map(),
        });
        const fields = [...root.querySelectorAll('input, select, textarea')];
        expect(fields.length, 'the door has a field to check').toBeGreaterThan(0);

        const tooSmall: string[] = [];
        for (const block of css.split('}')) {
            const selector = block.split('{')[0]!.trim().replace(/\s+/g, ' ');
            if (!/\.paste-in|\.share-url/.test(selector)) {
                continue;
            }
            const px = fontSizePx(block);
            if (px !== undefined && px < 16) {
                tooSmall.push(`${selector} at ${px}px`);
            }
        }
        expect(tooSmall, 'a field below 16px makes iOS zoom and stay zoomed').toEqual([]);
        // The classes the rule is written against are the ones actually worn.
        for (const f of fields) {
            expect(
                f.classList.contains('paste-in') || f.classList.contains('share-url'),
                `${f.tagName} wears no sized field class`,
            ).toBe(true);
        }
    });
});

describe('fiat-is-beside-the-price-never-inside-it', () => {
    /**
     * §8: the price node holds the number the covenant encodes. The fiat figure
     * is the same shape as the labelled rate that already sits beside it — a
     * rounded figure for a glance, in its own node — and it is absent whenever
     * the feed did not answer, because a stale rate renders a two-dollar item
     * at two cents and nobody would find out.
     */
    const withRate = (over = {}) =>
        idlePubkey({
            fetch: { kind: 'offers', offers: [OFFER] },
            tokens: new Map([[TOKEN_ID, BEANS]]),
            fiatCode: 'usd',
            fiatRate: scaleRate(0.00003),
            ...over,
        });

    it('paints a fiat line that is not the price node', () => {
        const { root } = paint(withRate({ overlay: { kind: 'item', tokenId: TOKEN_ID, rail: 'listings' } }));
        const fiat = root.querySelector('[data-role="fiat"]') as HTMLElement;
        expect(fiat).not.toBeNull();
        expect(fiat.textContent).toBe('$0.04');

        const price = root.querySelector('[data-role="price"]') as HTMLElement;
        // The asked amount is untouched, and does not contain the fiat figure.
        expect(price.textContent).toBe('1,200');
        expect(price.contains(fiat)).toBe(false);
        expect(price).not.toBe(fiat);
        const rate = root.querySelector('[data-role="rate"]') as HTMLElement;
        expect(rate.contains(fiat)).toBe(false);
    });

    it('paints nothing at all when the rate did not load', () => {
        for (const over of [
            { fiatRate: undefined },
            { fiatCode: undefined },
            { fiatCode: 'xyz' },
        ]) {
            const { root } = paint(withRate(over));
            expect(
                root.querySelector('[data-role="fiat"]'),
                JSON.stringify(over),
            ).toBeNull();
            // The stall still paints, and the asked amount is still there.
            expect(root.querySelector('[data-role="price"]')?.textContent).toBe('1,200');
        }
    });

    it('says nothing on an offer no covenant will sell', () => {
        const { root } = paint(
            withRate({
                fetch: {
                    kind: 'offers',
                    offers: [{ ...OFFER, askedAtoms: 999n, minAcceptedAtoms: 999n }],
                },
            }),
        );
        // No asked price is shown for an unbuyable remainder, so there is no
        // figure for a fiat line to be a conversion of.
        expect(root.querySelector('[data-role="fiat"]')).toBeNull();
    });
});

describe('genesis-link-arms-before-it-leaves', () => {
    /**
     * The minter wrote this field, it is permanent on chain, and nobody checked
     * it. So it does not arrive as a link: it arrives as inert text, touching
     * it says who wrote it and turns it live, and following it asks once more
     * and names the host. Two deliberate acts, and no second "Open…" button on
     * a card that already has one.
     */
    const withUrl = (url: string | undefined) =>
        idlePubkey({
            fetch: { kind: 'offers', offers: [OFFER] },
            overlay: { kind: 'item', tokenId: TOKEN_ID, rail: 'listings' },
            tokens: new Map([[TOKEN_ID, { ...BEANS, url }]]),
        });

    it('starts inert, arms on touch, and confirms before leaving', () => {
        const { root } = paint(withUrl('https://example.com/beans'));
        const block = root.querySelector('[data-role="token-link"]') as HTMLElement;
        expect(block).not.toBeNull();

        const link = block.querySelector('[data-role="token-link-url"]') as HTMLElement;
        // The whole destination is read from the start, so what is read is what
        // is followed — the raw genesis string is never displayed. It is read
        // and not held: whether the node carries one is
        // `a-genesis-link-holds-no-destination-until-it-is-armed`.
        expect(link.textContent).toBe('https://example.com/beans');

        const warning = block.querySelector('[data-role="token-link-warning"]') as HTMLElement;
        expect(warning.hidden, 'nothing is said until it is touched').toBe(true);
        expect(link.classList.contains('token-link-live'), 'inert first').toBe(false);
        // No button anywhere in the block: the link is the control.
        expect(block.querySelector('button')).toBeNull();

        link.dispatchEvent(new Event('click', { bubbles: true, cancelable: true }));
        expect(warning.hidden, 'the first touch explains').toBe(false);
        expect(warning.textContent).toBe(TOKEN_LINK_WARNING);
        expect(link.classList.contains('token-link-live'), 'and arms it').toBe(true);
        expect(
            root.querySelector('[data-role="leave-confirm"]'),
            'arming is not leaving',
        ).toBeNull();

        link.dispatchEvent(new Event('click', { bubbles: true, cancelable: true }));
        const confirm = root.querySelector('[data-role="leave-confirm"]') as HTMLElement;
        expect(confirm, 'the second touch asks').not.toBeNull();
        const go = confirm.querySelector('[data-role="leave-confirm-go"]') as HTMLAnchorElement;
        expect(go.getAttribute('href')).toBe('https://example.com/beans');
        expect(go.rel).toContain('noopener');

        (confirm.querySelector('[data-role="leave-confirm-cancel"]') as HTMLButtonElement).click();
        expect(
            root.querySelector('[data-role="leave-confirm"]'),
            'the reader can stay',
        ).toBeNull();
    });

    it('calls it a link, never an address', () => {
        // Every other address on this page is an eCash address; calling this one
        // an address invites a reader to take it for the seller's wallet.
        expect(TOKEN_LINK_WARNING).toContain('This link was written');
        expect(TOKEN_LINK_WARNING).not.toContain('address');
    });

    it('paints no link at all for a scheme that would run code', () => {
        for (const raw of [
            'javascript:alert(1)',
            '  JaVaScRiPt:alert(1)',
            'data:text/html,<script>alert(1)</script>',
            '/relative',
            'not a url',
            undefined,
        ]) {
            const { root } = paint(withUrl(raw));
            expect(root.querySelector('[data-role="token-link"]'), String(raw)).toBeNull();
            for (const a of root.querySelectorAll('a')) {
                expect(a.getAttribute('href') ?? '').not.toContain('javascript:');
            }
        }
    });
});

/*
 * The inline node's `click` listener calls `preventDefault()` on every click,
 * armed or not, so the `href` it used to carry served no path this page ever
 * designed — the exit is the `go` anchor in the confirmation. What it did
 * serve was middle-click, "open in new tab", "copy link address" and a drag
 * to the address bar: four roads to a minter-written URL that reach no
 * `click` listener, with no warning and no host named. So the node holds no
 * destination at all until the reader has confirmed, and stays a focusable,
 * announced control by `tabindex` and `role` instead of by an `href`.
 *
 * No `auxclick` or `contextmenu` assertion here: neither mounts the
 * confirmation on the hole either, so both would be green against the defect
 * this pins. What is load-bearing is that no `[href]` exists in the block
 * before the confirmation mounts.
 */
describe('a-genesis-link-holds-no-destination-until-it-is-armed', () => {
    const IN_GENESIS = 'https://example.com/beans';

    const withUrl = () =>
        idlePubkey({
            fetch: { kind: 'offers', offers: [OFFER] },
            overlay: { kind: 'item', tokenId: TOKEN_ID, rail: 'listings' },
            tokens: new Map([[TOKEN_ID, { ...BEANS, url: IN_GENESIS }]]),
        });

    const blockOf = (root: HTMLElement): HTMLElement =>
        root.querySelector('[data-role="token-link"]') as HTMLElement;
    const controlOf = (root: HTMLElement): HTMLElement =>
        blockOf(root).querySelector('[data-role="token-link-url"]') as HTMLElement;
    const press = (node: HTMLElement): void => {
        node.dispatchEvent(new Event('click', { bubbles: true, cancelable: true }));
    };

    it('carries no href before the first touch, and none once armed', () => {
        const { root } = paint(withUrl());
        const block = blockOf(root);
        const control = controlOf(root);
        expect(control.tagName).toBe('A');
        // Focusable and announced without a destination.
        expect(control.getAttribute('tabindex')).toBe('0');
        expect(control.getAttribute('role')).toBe('link');
        expect(block.querySelectorAll('[href]'), 'inert text, not a destination').toHaveLength(0);

        press(control);
        expect(control.classList.contains('token-link-live'), 'armed').toBe(true);
        expect(
            block.querySelectorAll('[href]'),
            'armed is still not addressed: the confirmation has not been asked for',
        ).toHaveLength(0);
    });

    it('puts the one destination in the confirmation and nowhere else', () => {
        const { root } = paint(withUrl());
        const control = controlOf(root);
        press(control);
        press(control);

        const hrefs = [...blockOf(root).querySelectorAll('[href]')];
        expect(hrefs, 'exactly one destination in the whole block').toHaveLength(1);
        const go = hrefs[0] as HTMLAnchorElement;
        expect(go.closest('[data-role="leave-confirm"]')).not.toBeNull();
        expect(go.getAttribute('data-role')).toBe('leave-confirm-go');
        expect(go.getAttribute('href')).toBe(IN_GENESIS);
        expect(go.target, 'a stranger’s page never replaces the stall').toBe('_blank');
        expect(go.rel).toContain('noopener');
        expect(go.rel).toContain('noreferrer');
    });

    it('arms from the keyboard the way a press does', () => {
        for (const key of ['Enter', ' ']) {
            const { root } = paint(withUrl());
            document.body.append(root);
            const control = controlOf(root);
            control.focus();
            expect(document.activeElement, `${key}: an href-less anchor still takes focus`).toBe(
                control,
            );

            const stroke = (): void => {
                control.dispatchEvent(
                    new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }),
                );
            };
            stroke();
            expect(control.classList.contains('token-link-live'), `${key} arms it`).toBe(true);
            expect(
                (blockOf(root).querySelector('[data-role="token-link-warning"]') as HTMLElement)
                    .hidden,
                `${key}: the first stroke explains`,
            ).toBe(false);
            expect(
                root.querySelector('[data-role="leave-confirm"]'),
                `${key}: arming is not leaving`,
            ).toBeNull();

            stroke();
            expect(
                root.querySelector('[data-role="leave-confirm"]'),
                `${key}: the second stroke asks`,
            ).not.toBeNull();
            root.remove();
        }
    });
});

describe('picker-previews-the-look-without-publishing-it', () => {
    /**
     * Choosing a look repaints the seller's own stall in it immediately. It is
     * a preview and nothing else: no record is signed here, so a reload brings
     * back whatever the chain says. The note beside the control has always been
     * about exactly that gap, and it still flips when the choice differs from
     * what was published.
     */
    function openSheet(theme = decodeTheme(DEFAULT_THEME_ID)) {
        const { root } = paint(
            idlePubkey({
                fetch: { kind: 'offers', offers: [OFFER] },
                tokens: new Map([[TOKEN_ID, BEANS]]),
                overlay: { kind: 'publish-name' },
                stallName: 'Riverside Goods',
                recordTheme: theme,
            }),
        );
        // Rewritten 2026-09-04 against the behaviour: the look is chosen by
        // pressing a segment, and what is asserted is the paint it causes.
        return { root, stall: root.querySelector('.stall') as HTMLElement };
    }

    it('repaints the live stall in the chosen look, strip and all', () => {
        const { root, stall } = openSheet();
        // Against the table, not a literal: D1 froze the mapping, not the
        // pixels, so this test asserts "painted in Modern", whatever Modern is.
        const modern = DEFAULT_THEME.bg;
        expect(stall.style.getPropertyValue('--s-bg')).toBe(
            `rgb(${modern.r}, ${modern.g}, ${modern.b})`,
        );
        expect(stall.querySelector('.orn'), 'Modern ships no strip').toBeNull();

        pickLook(root, NEO_CITY_THEME_ID);

        const neo = decodeTheme(NEO_CITY_THEME_ID);
        expect(stall.style.getPropertyValue('--s-bg')).toBe(
            `rgb(${neo.bg.r}, ${neo.bg.g}, ${neo.bg.b})`,
        );
        // The strip is part of the look: without this, choosing Neo left a
        // white shop and choosing Modern left Neo's ticker running above one.
        const strip = stall.querySelector('.orn') as HTMLElement;
        expect(strip).not.toBeNull();
        expect(strip.classList.contains('orn-ticker')).toBe(true);

        pickLook(root, DEFAULT_THEME_ID);
        expect(stall.querySelectorAll('.orn'), 'never two strips').toHaveLength(0);
        expect(stall.style.getPropertyValue('--s-bg')).toBe(
            `rgb(${modern.r}, ${modern.g}, ${modern.b})`,
        );
    });

    it('still says when publishing would not change anything', () => {
        const { root } = openSheet();
        const note = root.querySelector('[data-role="publish-same-look"]') as HTMLElement;
        expect(note.hidden, 'the painted look is the selected one').toBe(false);
        pickLook(root, RURAL_THEME_ID);
        expect(note.hidden, 'a previewed look is a real change to publish').toBe(true);
    });
});

describe('hidden-beats-a-class-that-sets-display', () => {
    /**
     * The UA rule is `[hidden] { display: none }`, which any author rule
     * outranks. Three classes here set `display` and are toggled with
     * `.hidden`, so without an explicit rule the settings QR stayed on screen
     * for a record that was not ready to sign, and the reveal button sat beside
     * the confirmation it had just opened. happy-dom does not cascade, so this
     * reads the stylesheet.
     */
    it('declares the override, and every display-setting class needs it', () => {
        const css = readFileSync(join(UI_DIR, 'stall.css'), 'utf8').replace(
            /\/\*[\s\S]*?\*\//g,
            '',
        );
        const rule = css.match(/\[hidden\]\s*\{([^}]+)\}/);
        expect(rule, 'no [hidden] rule at all').not.toBeNull();
        expect(rule![1]).toMatch(/display:\s*none\s*!important/);

        // The classes the code actually toggles. If one of these stops setting
        // `display` the rule is merely redundant; if a new one appears, it is
        // already covered — this asserts the pairing is understood, not lucky.
        for (const cls of ['mini', 'publish-qr']) {
            const block = css.match(new RegExp(`\\.${cls}\\s*\\{([^}]+)\\}`));
            expect(block, `.${cls} missing`).not.toBeNull();
            expect(
                /display:/.test(block![1]),
                `.${cls} sets display, so it depends on the [hidden] rule above`,
            ).toBe(true);
        }
    });
});

describe('sections-name-our-failure-instead-of-hiding-it', () => {
    const fungible = { protocol: 'SLP', type: 'SLP_TOKEN_TYPE_FUNGIBLE' };
    const nftChild = { protocol: 'SLP', type: 'SLP_TOKEN_TYPE_NFT1_CHILD' };
    const NFT_ID = 'ee'.repeat(32);
    const GROUP_ID = 'aa'.repeat(32);

    const nftOffer = { ...OFFER, tokenId: NFT_ID, outpoint: { ...OUTPOINT, outIdx: 7 } };

    it('divides tokens, NFTs and the ones we could not read', () => {
        const { root } = paint(
            offersView(
                [OFFER, nftOffer, { ...OFFER, tokenId: OTHER_TOKEN, outpoint: { ...OUTPOINT, outIdx: 8 } }],
                new Map([
                    [TOKEN_ID, { ...BEANS, tokenType: fungible }],
                    [NFT_ID, { ...BEANS, tokenId: NFT_ID, name: 'Pixel #1', tokenType: nftChild }],
                    // No tokenType: the read failed, which is ours.
                    [OTHER_TOKEN, { ...TEA, tokenType: undefined }],
                ]),
            ),
        );
        expect(root.querySelector('[data-role="section-etoken"]')).not.toBeNull();
        expect(root.querySelector('[data-role="section-nft"]')).not.toBeNull();
        const unsorted = root.querySelector('[data-role="section-unsorted"]') as HTMLElement;
        expect(unsorted, 'a bucket for what we could not read').not.toBeNull();
        // It must say the failure is ours, not describe the seller's stock.
        expect(unsorted.textContent).toContain(SECTION_UNSORTED_WHY);
        // Every row is still painted exactly once.
        expect(root.querySelectorAll('.item')).toHaveLength(3);
    });

    it('draws no heading at all when there is only one section', () => {
        const { root } = paint(
            offersView([OFFER], new Map([[TOKEN_ID, { ...BEANS, tokenType: fungible }]])),
        );
        expect(root.querySelector('.section-head'), 'one kind is not a division').toBeNull();
        expect(root.querySelectorAll('.item')).toHaveLength(1);
    });

    it('heads a collection with a name and a count, and never a price', () => {
        const { root } = paint(
            offersView(
                [nftOffer],
                new Map([
                    [NFT_ID, { ...BEANS, tokenId: NFT_ID, name: 'Pixel #1', tokenType: nftChild }],
                    [GROUP_ID, { ...BEANS, tokenId: GROUP_ID, name: 'Pixel Set' }],
                ]),
                { nftGroups: new Map([[NFT_ID, GROUP_ID]]) },
            ),
        );
        const head = root.querySelector('[data-role="collection"]') as HTMLElement;
        expect(head).not.toBeNull();
        expect(head.textContent).toContain('Pixel Set');
        // The count is the other half of what a heading may say: how many rows
        // follow. Without it a collection is a label with no information.
        expect(head.querySelector('.collection-count')?.textContent).toBe(
            itemsForSale(1),
        );
        // A heading priced at its cheapest member would name a number no
        // covenant encodes, so it carries none.
        expect(head.querySelector('[data-role="price"]')).toBeNull();
        expect(head.textContent).not.toMatch(/\d+,?\d*\s*(XEC|\$)/);
    });

    it('says so when the group lookup stopped short', () => {
        const { root } = paint(
            offersView(
                [nftOffer, OFFER],
                new Map([
                    [NFT_ID, { ...BEANS, tokenId: NFT_ID, tokenType: nftChild }],
                    [TOKEN_ID, { ...BEANS, tokenType: fungible }],
                ]),
                { nftGroupsTruncated: true },
            ),
        );
        const nft = root.querySelector('[data-role="section-nft"]') as HTMLElement;
        expect(nft.textContent).toContain(NFT_GROUPS_TRUNCATED);
    });
});

describe('a-token-with-no-description-shows-no-empty-slot', () => {
    /**
     * Absent means the seller wrote none **or** our walk did not reach it, and
     * only one of those is a fact about them. The card prints a description
     * when there is one and says nothing at all when there is not — printing
     * "none" while holding "we did not look" is §4's collapse.
     */
    const opened = (descriptions?: ReadonlyMap<string, string>) =>
        paint(
            idlePubkey({
                fetch: { kind: 'offers', offers: [OFFER] },
                overlay: { kind: 'item', tokenId: TOKEN_ID, rail: 'listings' },
                tokens: new Map([[TOKEN_ID, BEANS]]),
                ...(descriptions === undefined ? {} : { descriptions }),
            }),
        );

    it('paints the seller’s words, labelled as theirs', () => {
        const { root } = opened(new Map([[TOKEN_ID, 'Roasted the morning it ships.']]));
        const block = root.querySelector('[data-role="token-description"]') as HTMLElement;
        expect(block).not.toBeNull();
        expect(block.textContent).toContain('Roasted the morning it ships.');
        // Labelled, because a signature proves who wrote a sentence, not that
        // it is true — a description can name a price the covenant never asks.
        expect(block.textContent).toContain(TOKEN_DESCRIPTION_LABEL);
        // And it is not the price node, nor inside it.
        const price = root.querySelector('[data-role="price"]') as HTMLElement;
        expect(price.contains(block)).toBe(false);
        expect(price.textContent).toBe('1,200');
    });

    it('paints nothing when there is none, and nothing when we never looked', () => {
        for (const descriptions of [undefined, new Map<string, string>(), new Map([['other', 'x']])]) {
            const { root } = opened(descriptions);
            expect(
                root.querySelector('[data-role="token-description"]'),
                String(descriptions),
            ).toBeNull();
            // The card is otherwise intact.
            expect(root.querySelector('[data-role="item-face"]')).not.toBeNull();
        }
    });

    it('never turns the seller’s words into a link', () => {
        // Stall's product is a handoff to Cashtab; a seller-supplied clickable
        // URL beside it would be the best phish this origin could ship.
        const { root } = opened(new Map([[TOKEN_ID, 'See https://example.com for more']]));
        const block = root.querySelector('[data-role="token-description"]') as HTMLElement;
        expect(block.textContent).toContain('https://example.com');
        expect(block.querySelector('a'), 'text, never a link').toBeNull();
    });
});

describe('describing-a-token-is-its-own-transaction', () => {
    /**
     * A description is a separate record from the stall's settings, so
     * publishing one does not publish the other and describing three tokens
     * costs three fees. A seller who learns that after signing learns it the
     * expensive way, so the sheet says it before they do.
     *
     * It lives in the settings sheet rather than on every card: a control per
     * offer row would put a second publish button beside every buy control, for
     * every visitor, on a page that cannot know which of them is the seller.
     */
    const sheet = (over: Partial<StallView> = {}) =>
        paint(
            idlePubkey({
                fetch: { kind: 'offers', offers: [OFFER] },
                tokens: new Map([[TOKEN_ID, BEANS]]),
                overlay: { kind: 'describe' },
                stallName: 'Riverside Goods',
                ...over,
            }),
        );

    it('says the cost before anything is signed, and offers no card control', () => {
        const { root } = sheet();
        const block = root.querySelector('[data-role="describe"]') as HTMLElement;
        expect(block).not.toBeNull();
        expect(block.textContent).toContain(DESC_LEDE);
        // One entry point: nothing was added to the offer rows.
        expect(root.querySelector('.item [data-role="describe"]')).toBeNull();
    });

    it('builds a record from the token and the words, and counts bytes', () => {
        const { root } = sheet();
        const picker = root.querySelector('[data-role="describe-token"]') as HTMLSelectElement;
        const field = root.querySelector('[data-role="describe-text"]') as HTMLTextAreaElement;
        expect(picker.value).toBe(TOKEN_ID);

        field.value = 'Roasted weekly.';
        field.dispatchEvent(new Event('input'));
        const hex = root.querySelector('[data-role="describe-hex"]') as HTMLElement;
        expect(hex.hidden).toBe(false);
        expect(hex.textContent).toBe(encodeDescriptionHex(TOKEN_ID, 'Roasted weekly.'));
        const link = root.querySelector('[data-role="describe-cashtab"]') as HTMLAnchorElement;
        expect(link.hidden).toBe(false);
        expect(link.getAttribute('href')).toContain('op_return_raw');

        // Bytes, not characters: an accented character costs more than one.
        // The meter counts the whole record against the shared 222-byte
        // ceiling — one meter for the text and the shelf, because they share
        // one budget (P9): 38 bytes of lokad + id + 9 of text push.
        //
        // Amended 2026-09-04: the count moved onto the "Publishes:" line, so
        // the figure is asserted inside it rather than as the whole node —
        // one node saying the size, from the encoder's own arithmetic.
        const counter = root.querySelector('[data-role="describe-summary"]') as HTMLElement;
        field.value = 'Cà phê';
        field.dispatchEvent(new Event('input'));
        expect(counter.textContent).toContain(descBytesLeft(47, OP_RETURN_BUDGET));
        expect(counter.textContent).toBe(
            summaryLine([{ label: SUMMARY_WORDS }], 47, OP_RETURN_BUDGET),
        );
    });

    it('refuses what the record cannot hold, and hands over nothing', () => {
        const { root } = sheet();
        const field = root.querySelector('[data-role="describe-text"]') as HTMLTextAreaElement;
        const err = root.querySelector('[data-role="describe-invalid"]') as HTMLElement;
        const link = root.querySelector('[data-role="describe-cashtab"]') as HTMLAnchorElement;

        field.value = 'A'.repeat(MAX_DESCRIPTION_BYTES + 1);
        field.dispatchEvent(new Event('input'));
        expect(err.hidden).toBe(false);
        expect(err.textContent).toBe(DESC_TOO_LONG);
        expect(link.hidden, 'nothing to sign while it cannot be written').toBe(true);
    });

    it('offers removal only where there is something to remove', () => {
        // Amended 2026-09-04: removal is a mode of this sheet rather than a
        // second link under it, so the control is the way IN and the sign
        // buttons carry the record. The gate is unchanged.
        const none = sheet();
        expect(
            (none.root.querySelector('[data-role="describe-remove"]') as HTMLElement).hidden,
            'a removal over nothing costs a fee and changes nothing',
        ).toBe(true);

        const some = sheet({ descriptions: new Map([[TOKEN_ID, 'Existing words']]) });
        const remove = some.root.querySelector(
            '[data-role="describe-remove"]',
        ) as HTMLButtonElement;
        expect(remove.hidden).toBe(false);
        expect(remove.textContent).toBe(copy.DESC_REMOVE_OPEN);
        remove.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        const hex = some.root.querySelector('[data-role="describe-hex"]') as HTMLElement;
        expect(hex.textContent).toBe(encodeRemovalHex(TOKEN_ID, {}));
        // The existing words are loaded for editing rather than starting blank.
        const field = some.root.querySelector('[data-role="describe-text"]') as HTMLTextAreaElement;
        expect(field.value).toBe('Existing words');
    });
});

describe('the-record-a-seller-signs-stays-on-screen', () => {
    /**
     * Hex has no spaces, so it runs off the side of the sheet without an
     * explicit rule — on the one screen where a seller reads what they are
     * about to sign, because Cashtab shows an unknown LOKAD as raw hex.
     */
    it('wraps both records rather than letting them overflow', () => {
        const css = readFileSync(join(UI_DIR, 'stall.css'), 'utf8').replace(
            /\/\*[\s\S]*?\*\//g,
            '',
        );
        const rule = css.match(/\.publish-hex\s*\{([^}]+)\}/);
        expect(rule, 'no wrap rule for the signed record').not.toBeNull();
        expect(rule![1]).toMatch(/overflow-wrap:\s*anywhere/);

        // Amended 2026-09-04: one sheet became two, so each record's hex is
        // reached through its own overlay kind. The rule under test is
        // unchanged — both nodes still wear `.publish-hex`.
        const sheets = [
            ['publish-hex', { kind: 'publish-name' } as const],
            ['describe-hex', { kind: 'describe' } as const],
        ] as const;
        for (const [role, overlay] of sheets) {
            const { root } = paint(
                idlePubkey({
                    fetch: { kind: 'offers', offers: [OFFER] },
                    tokens: new Map([[TOKEN_ID, BEANS]]),
                    overlay,
                    stallName: 'Riverside Goods',
                }),
            );
            const node = root.querySelector(`[data-role="${role}"]`) as HTMLElement;
            expect(node, role).not.toBeNull();
            expect(node.classList.contains('publish-hex'), `${role} wears the rule`).toBe(true);
        }
    });
});

describe('cashtab-handoffs-say-which-act-they-are', () => {
    /**
     * Four controls hand off to Cashtab and they do four different things: a
     * buyer going to look at a market, a seller signing settings, a seller
     * signing a description, a seller listing for the first time. Labelled the
     * same they read as one control, and a reader stops reading them.
     *
     * The wording avoids two English fixed phrases on purpose. "Check in" is
     * registering an arrival, and "sign in" is logging in — on a product whose
     * own promise is that there is nothing to sign up for.
     */
    it('names the buyer’s handoff for looking, never for buying', () => {
        const { root } = paint(
            idlePubkey({
                fetch: { kind: 'offers', offers: [OFFER] },
                overlay: { kind: 'item', tokenId: TOKEN_ID, rail: 'listings' },
                tokens: new Map([[TOKEN_ID, BEANS]]),
            }),
        );
        const cta = root.querySelector('a.buy[href*="cashtab.com"]') as HTMLAnchorElement;
        expect(cta.textContent).toBe(OPEN_IN_CASHTAB);
        // Cashtab's token page cannot be pointed at one maker, so the label
        // must not promise a purchase from this seller.
        expect(cta.textContent).not.toMatch(/\bbuy\b/i);
        expect(cta.textContent).not.toMatch(/check in/i);
    });

    it('names the seller’s handoffs for signing, and not for logging in', () => {
        // Amended 2026-09-04: the two records live on two sheets now, so each
        // primary handoff is reached through its own overlay kind. The rule is
        // unchanged — both say "Sign with", neither says "sign in".
        const sheets = [
            ['publish', { kind: 'publish-name' } as const],
            ['describe', { kind: 'describe' } as const],
        ] as const;
        for (const [prefix, overlay] of sheets) {
            const { root } = paint(
                idlePubkey({
                    fetch: { kind: 'offers', offers: [OFFER] },
                    tokens: new Map([[TOKEN_ID, BEANS]]),
                    overlay,
                    stallName: 'Riverside Goods',
                }),
            );
            const node = root.querySelector(
                `[data-role="${prefix}-cashtab"]`,
            ) as HTMLElement;
            expect(node, prefix).not.toBeNull();
            expect(node.textContent, prefix).toBe(PUBLISH_OPEN_CASHTAB);
            expect(node.textContent, `${prefix} must not read as log in`).not.toMatch(
                /sign in\b/i,
            );
            const other = root.querySelector(`[data-role="${prefix}-pay"]`) as HTMLElement;
            expect(other.textContent, prefix).toBe(PUBLISH_OPEN_PAY);
        }
    });

    it('gives each act its own words', () => {
        // Every wallet-bound label is distinct, so no two controls read as
        // the same one. The removal's pay link once wore PUBLISH_OPEN_PAY
        // verbatim — two identical pills signing two different records.
        const labels = [
            OPEN_IN_CASHTAB,
            PUBLISH_OPEN_CASHTAB,
            PUBLISH_OPEN_PAY,
            LIST_IN_CASHTAB_LINK,
            DESC_REMOVE,
            DESC_REMOVE_PAY,
        ];
        expect(new Set(labels).size).toBe(labels.length);
    });

    it('the-removal-road-names-the-removal', () => {
        // Amended 2026-09-04: the same two controls now sign both records, one
        // mode at a time — so instead of two pills a few lines apart, the rule
        // is that each mode renames them. A control that kept "Sign with
        // Cashtab" while aimed at a removal would be the same defect wearing
        // the other hat.
        const { root } = paint(
            idlePubkey({
                fetch: { kind: 'offers', offers: [OFFER] },
                overlay: { kind: 'describe' },
                tokens: new Map([[TOKEN_ID, BEANS]]),
                descriptions: new Map([[TOKEN_ID, 'Existing words']]),
            }),
        );
        const write = root.querySelector('[data-role="describe-cashtab"]')!;
        const writePay = root.querySelector('[data-role="describe-pay"]')!;
        expect(write.textContent).toBe(PUBLISH_OPEN_CASHTAB);
        expect(writePay.textContent).toBe(PUBLISH_OPEN_PAY);

        root.querySelector<HTMLButtonElement>('[data-role="describe-remove"]')!
            .dispatchEvent(new MouseEvent('click', { bubbles: true }));
        expect(write.textContent).toBe(DESC_REMOVE);
        expect(writePay.textContent).toBe(DESC_REMOVE_PAY);
        expect(writePay.textContent).not.toBe(PUBLISH_OPEN_PAY);
        // Danger is reserved for what it is: this one takes words off a page.
        expect(write.classList.contains('danger')).toBe(true);
    });
});

describe('a script address is told the true thing', () => {
    it('does not borrow the unreadable-link copy', () => {
        // Derived, not typed: an address written by hand had a bad checksum and
        // was not a script address at all, in a test named for one. hash160 of
        // a repeating byte is obviously nobody's script.
        const address = encodeCashAddress('ecash', 'p2sh', '11'.repeat(20));
        const { root } = paint({
            route: { kind: 'invalid', raw: address, why: 'script-address' },
            overlay: { kind: 'idle' },
            tokens: new Map(),
        });
        const text = root.textContent ?? '';
        expect(text).toContain(copy.SCRIPT_ADDRESS_TITLE);
        expect(text).toContain(copy.SCRIPT_ADDRESS_BODY);
        expect(text).not.toContain(copy.LINK_UNREADABLE_TITLE);
        // The tab strip and an unfurled link show this, and it said the wrong
        // thing while the screen said the right one — found in a browser, not
        // by this suite, which was reading `root.textContent` alone.
        expect(document.title).toBe(copy.SCRIPT_ADDRESS_TITLE);
        // The never-sent screen's promise is a loop for an address like this.
        expect(text).not.toContain(copy.FIRST_STALL_SUB);
    });

    it('leaves an ordinary unreadable link exactly as it was', () => {
        const { root } = paint({
            route: { kind: 'invalid', raw: 'nope' },
            overlay: { kind: 'idle' },
            tokens: new Map(),
        });
        const text = root.textContent ?? '';
        expect(text).toContain(copy.LINK_UNREADABLE_TITLE);
        expect(text).not.toContain(copy.SCRIPT_ADDRESS_TITLE);
        expect(document.title).toBe(copy.LINK_UNREADABLE_TITLE);
    });
});

describe('a-description-field-refuses-the-key-not-the-record', () => {
    function describeSheet() {
        const { root } = paint(
            idlePubkey({
                fetch: { kind: 'offers', offers: [OFFER] },
                overlay: { kind: 'describe' },
                tokens: new Map([[TOKEN_ID, BEANS]]),
                descriptions: new Map([[TOKEN_ID, 'Existing words']]),
            }),
        );
        return root;
    }

    it('does not let Enter put a line break in the field', () => {
        const root = describeSheet();
        const field = root.querySelector<HTMLTextAreaElement>('[data-role="describe-text"]')!;
        const event = new KeyboardEvent('keydown', {
            key: 'Enter',
            bubbles: true,
            cancelable: true,
        });
        field.dispatchEvent(event);
        expect(event.defaultPrevented).toBe(true);
    });

    it('names the line break when one arrives by paste', () => {
        const root = describeSheet();
        const field = root.querySelector<HTMLTextAreaElement>('[data-role="describe-text"]')!;
        field.value = 'one\ntwo';
        field.dispatchEvent(new Event('input', { bubbles: true }));
        const err = root.querySelector('[data-role="describe-invalid"]')!;
        expect(err.textContent).toBe(copy.DESC_ONE_LINE);
        // Not the copy about hiding a sentence: pressing Enter is not that.
        expect(err.textContent).not.toBe(copy.DESC_REFUSED);
    });
});

describe('removal-is-signable-from-a-phone', () => {
    /**
     * A removal is a transaction like any other, so it gets the same roads to
     * a wallet as writing does — it had only the Cashtab web link once, which
     * stranded a seller who publishes from a phone: they could add words and
     * never take them back.
     *
     * Amended 2026-09-04: those roads are now the sheet's own two controls and
     * its own QR, in removal mode, rather than a second set below the first.
     */
    const open = (over: Partial<StallView> = {}) =>
        paint(
            idlePubkey({
                fetch: { kind: 'offers', offers: [OFFER] },
                overlay: { kind: 'describe' },
                tokens: new Map([[TOKEN_ID, BEANS]]),
                ...over,
            }),
        );

    it('offers the same three ways to a wallet as publishing does', () => {
        const { root } = open({ descriptions: new Map([[TOKEN_ID, 'Existing words']]) });
        root.querySelector<HTMLButtonElement>('[data-role="describe-remove"]')!
            .dispatchEvent(new MouseEvent('click', { bubbles: true }));
        const web = root.querySelector<HTMLAnchorElement>('[data-role="describe-cashtab"]')!;
        const pay = root.querySelector<HTMLAnchorElement>('[data-role="describe-pay"]')!;
        const qr = root.querySelector<HTMLElement>('[data-role="describe-qr"]')!;
        expect(web.hidden).toBe(false);
        expect(web.href).toContain('op_return_raw');
        expect(pay.hidden).toBe(false);
        expect(pay.href).toContain('op_return_raw');
        expect(qr.hidden).toBe(false);
        expect(qr.querySelector('svg')).not.toBeNull();
        // All three carry the removal record, not the one in the fields.
        const removal = encodeRemovalHex(TOKEN_ID, {})!;
        expect(pay.href).toContain(encodeURIComponent(removal));
        expect(root.querySelector('[data-role="describe-hex"]')!.textContent).toBe(removal);
    });

    it('offers none of them when there is nothing to remove', () => {
        const { root } = open();
        expect(
            root.querySelector<HTMLElement>('[data-role="describe-remove"]')!.hidden,
            'no way into a mode that would sign nothing',
        ).toBe(true);
    });

    it('keeps-this-item-comes-back', () => {
        // The way out of the mode, and the form it hands back: enabled fields
        // with the seller's own words still in them.
        const { root } = open({ descriptions: new Map([[TOKEN_ID, 'Existing words']]) });
        const toggle = root.querySelector<HTMLButtonElement>('[data-role="describe-remove"]')!;
        toggle.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        expect(toggle.textContent).toBe(copy.DESC_KEEP);
        const field = root.querySelector<HTMLTextAreaElement>('[data-role="describe-text"]')!;
        expect(field.disabled, 'the form on screen is the record being signed').toBe(true);
        expect(
            root.querySelector<HTMLInputElement>('[data-role="describe-shelf"]')!.disabled,
        ).toBe(true);
        expect(
            root.querySelector<HTMLInputElement>('[data-role="describe-price"]')!.disabled,
        ).toBe(true);
        const warn = root.querySelector<HTMLElement>('[data-role="describe-remove-warn"]')!;
        expect(warn.hidden).toBe(false);
        expect(warn.textContent).toBe(copy.DESC_REMOVE_LEDE);

        toggle.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        expect(toggle.textContent).toBe(copy.DESC_REMOVE_OPEN);
        expect(field.disabled).toBe(false);
        expect(field.value).toBe('Existing words');
        expect(warn.hidden).toBe(true);
        expect(root.querySelector('[data-role="describe-hex"]')!.textContent).toBe(
            encodeDescriptionHex(TOKEN_ID, 'Existing words'),
        );
    });
});

describe('aria-modal-is-a-promise-about-the-keyboard', () => {
    it('sends Tab from the last control back to the first', () => {
        const { root } = paint(
            idlePubkey({
                fetch: { kind: 'offers', offers: [OFFER] },
                overlay: { kind: 'publish-name' },
                tokens: new Map([[TOKEN_ID, BEANS]]),
            }),
        );
        document.body.append(root);
        const sheet = root.querySelector<HTMLElement>('[data-role="publish"]')!;
        const focusable = [
            ...sheet.querySelectorAll<HTMLElement>(
                'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
            ),
        ].filter((n) => !n.hidden);
        expect(focusable.length).toBeGreaterThan(1);
        const last = focusable[focusable.length - 1]!;
        last.focus();
        const forward = new KeyboardEvent('keydown', {
            key: 'Tab',
            bubbles: true,
            cancelable: true,
        });
        last.dispatchEvent(forward);
        expect(forward.defaultPrevented).toBe(true);
        expect(document.activeElement).toBe(focusable[0]);
        root.remove();
    });

    it('sends Shift+Tab from the panel itself to the last control', () => {
        const { root } = paint(
            idlePubkey({
                fetch: { kind: 'offers', offers: [OFFER] },
                overlay: { kind: 'publish-name' },
                tokens: new Map([[TOKEN_ID, BEANS]]),
            }),
        );
        document.body.append(root);
        const sheet = root.querySelector<HTMLElement>('[data-role="publish"]')!;
        sheet.focus();
        const back = new KeyboardEvent('keydown', {
            key: 'Tab',
            shiftKey: true,
            bubbles: true,
            cancelable: true,
        });
        sheet.dispatchEvent(back);
        expect(back.defaultPrevented).toBe(true);
        expect(sheet.contains(document.activeElement)).toBe(true);
        root.remove();
    });
});

describe('seven-of-ten-shown-is-not-seven-listed', () => {
    it('says how many listings this page refused', () => {
        const { root } = paint(
            idlePubkey({
                fetch: { kind: 'offers', offers: [OFFER], dropped: 3 },
                tokens: new Map([[TOKEN_ID, BEANS]]),
            }),
        );
        expect(root.textContent).toContain(copy.droppedOffers(3));
    });

    it('says nothing when every listing was read', () => {
        const { root } = paint(
            idlePubkey({
                fetch: { kind: 'offers', offers: [OFFER] },
                tokens: new Map([[TOKEN_ID, BEANS]]),
            }),
        );
        expect(root.textContent).not.toContain('could not be read here');
    });
});

describe('unknown-decimals-is-not-a-stock-count', () => {
    /**
     * `decimalsOf` defaults to 0 and `formatAtoms` at 0 prints atoms verbatim,
     * so a token whose genesis never landed would read "1000000000 left" for
     * one token — not a missing number, a wrong one. Every count on the face
     * — the card's stock line and the fold's two rows — is omitted until the
     * decimals are known; the asked figure, which needs none, still prints.
     */
    const bigLot: StallOffer = { ...OFFER, atoms: 1_000_000_000n, askedAtoms: 1_000_000_000n };
    const face = (tokens: Map<string, TokenMeta>) =>
        paint(
            idlePubkey({
                fetch: { kind: 'offers', offers: [bigLot] },
                overlay: { kind: 'item', tokenId: TOKEN_ID, rail: 'listings' },
                tokens,
            }),
        ).root;

    it('omits every count rather than printing atoms as whole tokens', () => {
        const root = face(new Map());
        expect(root.querySelector('[data-role="item-face"]')).not.toBeNull();
        expect(root.textContent).not.toContain('1000000000');
        expect(root.textContent).not.toContain('1,000,000,000');
        expect(root.querySelector('[data-role="item-stock"]')).toBeNull();
        expect(root.textContent).not.toContain(THIS_STALLS_STOCK);
        expect(root.textContent).not.toContain(MIN_PURCHASE);
        expect(root.querySelector('[data-role="price"]')?.textContent).toBe('1,200');
    });

    it('still counts stock when genesis decimals are known', () => {
        const root = face(new Map([[TOKEN_ID, { ...BEANS, decimals: 9 }]]));
        expect(root.querySelector('[data-role="item-stock"]')?.textContent).toContain('1 left');
        expect(root.textContent).toContain(THIS_STALLS_STOCK);
        expect(root.textContent).toContain(MIN_PURCHASE);
    });
});

describe('choosing-a-look-shows-the-look', () => {
    /**
     * The sheet-peek choreography is retired (owner, 2026-08-30): the shell
     * has tabs, so the way to review a look is to walk to the Shop tab —
     * which means the preview must live in view state and survive every
     * repaint, instead of being a DOM patch a tab switch throws away.
     */
    function openSheet() {
        const { root, h } = paint(
            idlePubkey({
                fetch: { kind: 'offers', offers: [OFFER] },
                overlay: { kind: 'publish-name' },
                tokens: new Map([[TOKEN_ID, BEANS]]),
            }),
        );
        // Rewritten 2026-09-04: the look is pressed, not selected. Every
        // assertion below is about the paint and the report, which is what
        // the rules are — the control's tag name never was.
        const scrim = root.querySelector<HTMLElement>('[data-role="sheet-scrim"]')!;
        return { root, h, scrim };
    }

    it('applies the chosen look to the stall behind, without any peek', () => {
        const { root, scrim } = openSheet();
        const stall = root.querySelector<HTMLElement>('.stall')!;
        const before = stall.style.getPropertyValue('--s-bg');
        pickLook(root, NEO_CITY_THEME_ID);
        expect(stall.style.getPropertyValue('--s-bg')).not.toBe(before);
        expect(stall.classList.contains('t-neo')).toBe(true);
        expect(scrim.classList.contains('peek')).toBe(false);
    });

    it('reports the try-on so every later paint keeps it', () => {
        const { root, h } = openSheet();
        pickLook(root, NEO_CITY_THEME_ID);
        expect(h.onPreviewLook).toHaveBeenCalledWith({
            themeId: NEO_CITY_THEME_ID,
            attachmentFlags: 0,
        });
    });

    it('picking the record\'s own look back is how a preview ends', () => {
        const { root, h } = openSheet();
        pickLook(root, NEO_CITY_THEME_ID);
        pickLook(root, DEFAULT_THEME_ID);
        expect(h.onPreviewLook).toHaveBeenLastCalledWith(undefined);
    });

    it('a remembered preview outranks the record on a fresh paint', () => {
        // The tab switch: a whole new paint with the record's own theme in
        // the view — the preview must still win, rows shown without the
        // entitlement (looking is free; only a record needs the token).
        const { root } = paint(
            idlePubkey({
                fetch: { kind: 'offers', offers: [OFFER] },
                tokens: new Map([[TOKEN_ID, BEANS]]),
                previewLook: { themeId: NEO_CITY_THEME_ID, attachmentFlags: 0b10 },
            }),
        );
        const stall = root.querySelector<HTMLElement>('.stall')!;
        expect(stall.classList.contains('t-neo')).toBe(true);
        expect(stall.classList.contains('att-rainfall')).toBe(true);
    });

    it('a preview equal to the record is no preview at all', () => {
        const { root } = paint(
            idlePubkey({
                fetch: { kind: 'offers', offers: [OFFER] },
                tokens: new Map([[TOKEN_ID, BEANS]]),
                previewLook: { themeId: DEFAULT_THEME_ID, attachmentFlags: 0 },
            }),
        );
        const stall = root.querySelector<HTMLElement>('.stall')!;
        expect(stall.classList.contains('t-modern')).toBe(true);
    });

    it('a click on the scrim closes the sheet', () => {
        const { root, h, scrim } = openSheet();
        pickLook(root, NEO_CITY_THEME_ID);
        scrim.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        expect(h.onClosePublish).toHaveBeenCalled();
    });
});

describe('a-decoration-is-chosen-where-the-look-is', () => {
    function sheet(over = {}) {
        const { root } = paint(
            idlePubkey({
                fetch: { kind: 'offers', offers: [OFFER] },
                overlay: { kind: 'publish-name' },
                tokens: new Map([[TOKEN_ID, BEANS]]),
                recordTheme: decodeTheme(RURAL_THEME_ID),
                ...over,
            }),
        );
        return root;
    }

    it('groups the chips per place, one place per slot the look ships', () => {
        // Rewritten 2026-09-04: the control is a run of chips per place, not a
        // select per place. The rule the old test held — one
        // control per slot, never one per row — is now "one group per slot,
        // every row of that slot a chip inside it".
        const root = sheet();
        // Rural after the live audit: the hanging sign folded into the
        // base, so crest is gone — five places.
        const slots = ['yard', 'mood', 'trim', 'fringe', 'badge'];
        for (const slot of slots) {
            expect(
                root.querySelector(`[data-role="decor-${slot}"]`),
                `rural offers the ${slot} slot`,
            ).not.toBeNull();
        }
        expect(root.querySelectorAll('.decor .dec').length).toBe(slots.length);
        // Every shipped row of this look is offered — held or not, minted or
        // not. Looking is free (§6/§7); holding decides what paints.
        const rural = SHIPPED_ATTACHMENTS.filter((r) => r.themeId === RURAL_THEME_ID);
        expect(root.querySelectorAll('.decor .dec [data-bit]').length).toBe(rural.length);
    });

    it('opens the look picker on every look, not just the second one', () => {
        for (const id of [DEFAULT_THEME_ID, NEO_CITY_THEME_ID, RURAL_THEME_ID]) {
            const root = sheet({ recordTheme: decodeTheme(id) });
            expect(pressedLook(root), `painted ${id}`).toBe(id);
        }
    });

    it('opens on what the record already set', () => {
        const root = sheet({ recordFlags: 1 });
        expect(pressedDecor(root, 'yard')).toEqual([0]);
    });

    it('holds one decoration per place, and lets the place go bare again', () => {
        // Exclusive within a place: two bits in one slot are unrepresentable
        // here, which is a better answer than resolving them quietly after
        // the record is signed. Pressing the pressed one takes it off.
        const root = sheet({ stallName: 'Riverside' });
        pressDecor(root, 'yard', 0);
        expect(pressedDecor(root, 'yard')).toEqual([0]);
        pressDecor(root, 'yard', 0);
        expect(pressedDecor(root, 'yard'), 'a place can go bare again').toEqual([]);
    });

    /*
     * Round 12 (owner: a tick list beside the look, kept inside the sheet).
     * The four facts a seller needs are on the ROW now, not spread across a
     * chip, one sentence under all the chips and a link at the foot of a
     * fold. `decor-state-<slot>-<bit>` is that sentence, per row.
     */
    const stateOf = (root: HTMLElement, slot: string, bit: number) =>
        root.querySelector(`[data-role="decor-state-${slot}-${bit}"]`)?.textContent;
    const buyOf = (root: HTMLElement, slot: string, bit: number) =>
        root.querySelector(`[data-role="decor-buy-${slot}-${bit}"]`);

    it('says on the row that this stall does not hold it, and offers the way to get one', () => {
        // An empty set is "holds none of them", which is a fact about the
        // stall — the read answered.
        const root = sheet({ recordFlags: 1, heldTokens: new Set<string>() });
        expect(stateOf(root, 'yard', 0)).toBe(copy.DECOR_ROW_NOT_HELD);
        const beetle = SHIPPED_ATTACHMENTS.find(
            (r) => r.themeId === RURAL_THEME_ID && r.bit === 0,
        )!;
        // The listing's own face on the fittings stall (`?item=`), never
        // `?pay=`: a decoration is sold as an Agora listing and `?pay=`
        // resolves against quotes alone, so it landed on "does not quote"
        // (2026-11-22). The whole token id, never a prefix a planted
        // listing could share (D-2026-11-22-04). Pinned by literal, not by
        // the symbol under test.
        const href = buyOf(root, 'yard', 0)?.getAttribute('href');
        expect(href).toBe(`${stallPath(copy.FITTINGS_STALL!)}?item=${beetle.tokenId!}`);
        expect(href).toBe(itemLandingUrl(stallPath(copy.FITTINGS_STALL!), beetle.tokenId!));
        expect(href).not.toContain('pay=');
        expect(buyOf(root, 'yard', 0)?.getAttribute('target')).toBe('_blank');
    });

    it('says the holdings read did not answer, rather than that the stall holds nothing', () => {
        /*
         * Round 11, kept on the row in round 12. `heldTokens` absent used to
         * fall through to "you are looking at it, not wearing it" — our own
         * unanswered question filed as a fact about the seller, the §4
         * collapse on the one screen where a seller decides whether to buy.
         */
        const root = sheet({ recordFlags: 1 });
        expect(stateOf(root, 'yard', 0)).toBe(copy.DECOR_ROW_UNKNOWN);
        expect(stateOf(root, 'yard', 0)).not.toBe(copy.DECOR_ROW_NOT_HELD);
        // Unknown is not held: the way to buy one stays offered.
        expect(buyOf(root, 'yard', 0)).not.toBeNull();
    });

    it('says the stall holds it, and stops selling it', () => {
        const held = SHIPPED_ATTACHMENTS.find((r) => r.themeId === RURAL_THEME_ID && r.bit === 0);
        const root = sheet({
            recordFlags: 1,
            heldTokens: new Set([held!.tokenId!]),
        });
        expect(stateOf(root, 'yard', 0)).toBe(copy.DECOR_ROW_HELD);
        expect(buyOf(root, 'yard', 0), 'nothing to buy on a row already held').toBeNull();
    });

    it('says a row nothing can hold is not on sale, and offers no way to buy it', () => {
        // Modern bit 3 is the catalogue's one unminted row.
        const root = sheet({ recordTheme: decodeTheme(DEFAULT_THEME_ID) });
        const unminted = SHIPPED_ATTACHMENTS.find((r) => r.tokenId === undefined);
        if (unminted === undefined) {
            // Every row is minted today; the shape still has to hold, so this
            // says so out loud rather than passing silently.
            expect(SHIPPED_ATTACHMENTS.every((r) => r.tokenId !== undefined)).toBe(true);
            return;
        }
        expect(stateOf(root, unminted.slot, unminted.bit)).toBe(copy.DECOR_ROW_UNMINTED);
        expect(buyOf(root, unminted.slot, unminted.bit)).toBeNull();
    });

    it('opens on the look being tried on, not the one on the record', () => {
        /*
         * Round 11. The sheet read the record for both the picker and the
         * chips, so after Change → try another look → Close → Shop → Studio →
         * Change it showed the record's look over a stall painted in the
         * try-on, the "Publishes:" line named the look that was not on
         * screen, and the next chip press reverted the try-on without saying
         * so. A summary describing one record beside a shop painted as
         * another is that line's one job failing.
         */
        const { root } = paint(
            idlePubkey({
                fetch: { kind: 'offers', offers: [OFFER] },
                tokens: new Map([[TOKEN_ID, BEANS]]),
                recordTheme: decodeTheme(DEFAULT_THEME_ID),
                previewLook: { themeId: NEO_CITY_THEME_ID, attachmentFlags: 0b10 },
                stallName: 'Riverside Goods',
                panel: 'studio',
                overlay: { kind: 'publish-name' },
            }),
        );
        expect(root.querySelector('.stall')?.className).toContain('t-neo');
        const pressed = [...root.querySelectorAll('[data-role^="look-"]')]
            .filter((b) => b.getAttribute('aria-pressed') === 'true')
            .map((b) => b.getAttribute('data-theme-id'));
        expect(pressed, 'the picker shows the look on screen').toEqual([String(NEO_CITY_THEME_ID)]);
        const chip = root.querySelector('[data-role="decor-fringe-1"]');
        expect(chip?.getAttribute('aria-pressed'), 'and the chip that is being worn').toBe('true');
        expect(root.querySelector('[data-role="publish-summary"]')?.textContent).toContain('Neo city');
    });

    it('keeps a tried-on yard row through the walk to the Shop tab', () => {
        /*
         * Round 11. `applyTheme` took the preview's worn set and
         * `placeAttachmentNodes` took the record's, so a `root` row survived
         * a repaint and a `node` row vanished — the beetle, the grid horizon
         * and the bunting, which are three of the five objects in the
         * catalogue. The loop it broke is the one `activePreview` is for:
         * press a chip, close the sheet, walk to the Shop tab and look at
         * the candidate storefront at full size.
         */
        const { root } = paint(
            idlePubkey({
                fetch: { kind: 'offers', offers: [OFFER] },
                tokens: new Map([[TOKEN_ID, BEANS]]),
                recordTheme: decodeTheme(RURAL_THEME_ID),
                previewLook: { themeId: RURAL_THEME_ID, attachmentFlags: 0b1 },
            }),
        );
        expect(root.querySelector('.stall')?.className).toContain('t-rural');
        expect(root.querySelector('.att-beetle'), 'the yard row is on the repainted stall').not.toBeNull();
        // A root row was never the broken half, and must not become one.
        const { root: sunburst } = paint(
            idlePubkey({
                fetch: { kind: 'offers', offers: [OFFER] },
                tokens: new Map([[TOKEN_ID, BEANS]]),
                recordTheme: decodeTheme(RURAL_THEME_ID),
                previewLook: { themeId: RURAL_THEME_ID, attachmentFlags: 0b1000 },
            }),
        );
        expect(sunburst.querySelector('.stall')?.className).toContain('att-sunburst');
    });

    it('brings the tried-on looks own closing motif, not the records', () => {
        /*
         * Round 13, measured on the owner's own live stall (2026-09-17, both
         * Modern and Neo): a Rural stall trying another look on kept Rural's
         * PLANKS motif markup under the other look's stylesheet. The planks
         * and the carvings have rules only under `.t-rural`, so all that
         * survived was the one child carrying its own colours — the Stall
         * hexagon — hanging off the motif's top-left corner with nothing
         * around it, reading as a stray platform logo on the seller's shop.
         *
         * The motif's children are chosen by `theme.sparse.kind`, so the
         * markup has to follow the look being painted, exactly as the class
         * and the worn rows already do. Two stalls, both sparse (the motif
         * needs two rows or fewer).
         */
        const sparse = (themeId: number, previewId: number) =>
            paint(
                idlePubkey({
                    fetch: { kind: 'offers', offers: [OFFER] },
                    tokens: new Map([[TOKEN_ID, BEANS]]),
                    recordTheme: decodeTheme(themeId),
                    previewLook: { themeId: previewId, attachmentFlags: 0 },
                }),
            ).root;
        const onModern = sparse(RURAL_THEME_ID, DEFAULT_THEME_ID);
        expect(onModern.querySelector('.stall')?.className).toContain('t-modern');
        expect(
            onModern.querySelector('.sparse-motif')?.className,
            'the motif is the tried-on looks own',
        ).toContain('sm-kind-lightwell');
        expect(
            onModern.querySelector('.sparse-motif .stall-mark'),
            'so no plank-only brand mark is left stranded',
        ).toBeNull();
        // The other direction: Rural tried on over Modern brings the planks
        // and their mark, which belong to it.
        const onRural = sparse(DEFAULT_THEME_ID, RURAL_THEME_ID);
        expect(onRural.querySelector('.sparse-motif')?.className).toContain('sm-kind-planks');
        expect(onRural.querySelector('.sparse-motif .stall-mark')).not.toBeNull();
    });

    it('previews the choice on the stall behind', () => {
        const root = sheet({ stallName: 'Riverside' });
        document.body.append(root);
        pressDecor(root, 'yard', 0);
        expect(root.querySelector('.att-beetle')).not.toBeNull();
        root.remove();
    });

    it('puts the choice in the record the seller signs', () => {
        // A record needs a name: `encodeManifestHex` refuses an empty one.
        const root = sheet({ stallName: 'Riverside' });
        const hexBefore = root.querySelector('[data-role="publish-hex"]')!.textContent ?? '';
        pressDecor(root, 'yard', 0);
        const hexAfter = root.querySelector('[data-role="publish-hex"]')!.textContent ?? '';
        expect(hexAfter).not.toBe(hexBefore);
        // Tag byte then two payload bytes, appended after the three required
        // pushes: `03 01 01 00`.
        expect(hexAfter.endsWith('03010100')).toBe(true);
    });

    it('drops the flags when the look changes, rather than re-aiming them', () => {
        const root = sheet({ recordFlags: 1 });
        document.body.append(root);
        pickLook(root, NEO_CITY_THEME_ID);
        // Neo has no mood row; bit 0 there is a different row, so carrying
        // the flag over would wear something never chosen. (The yard slot
        // stopped being the discriminator when Neo grew a Grid horizon.)
        expect(root.querySelector('[data-role="decor-mood"]')).toBeNull();
        expect(pressedDecor(root, 'crest'), 'nothing carries across a look').toEqual([]);
        expect(pressedDecor(root, 'yard')).toEqual([]);
        root.remove();
    });

    it('sells each row from the row itself, at the shop\u2019s own address', () => {
        /*
         * The shop has existed since 2026-09-17. Until round 12 the one road
         * to it was a single "See the decorations" link at the foot of a
         * closed fold, under every chip at once — so a seller who wanted the
         * bunting had to find the fold, find the link, find the shop and then
         * find the row. Each row carries its own now, aimed at its own token.
         *
         * The address is pinned through the rendered href rather than by
         * reading the constant back: what matters is where a seller is sent,
         * and a typo is only a defect once it reaches an anchor.
         *
         * `?item=`, the listing's face, since 2026-11-22: this line pinned
         * `?pay=` for two months, and on the live fittings stall that link
         * opened "This link named an item this stall does not quote" for
         * every decoration, because decorations are sold as listings and
         * `?pay=` resolves against quotes alone (D-2026-11-22-03). The whole
         * token id (D-2026-11-22-04): the book is where strangers plant.
         */
        const root = sheet({ heldTokens: new Set<string>() });
        const bunting = SHIPPED_ATTACHMENTS.find(
            (r) => r.themeId === RURAL_THEME_ID && r.label === 'Bunting',
        )!;
        const buy = root.querySelector(
            `[data-role="decor-buy-${bunting.slot}-${bunting.bit}"]`,
        ) as HTMLAnchorElement | null;
        expect(buy, 'the row that is not held carries its own way to buy').not.toBeNull();
        expect(buy!.textContent).toBe(copy.DECOR_ROW_BUY);
        expect(buy!.getAttribute('href')).toBe(
            `/s/qpngxvfhtjuvehjm7la7m6xlwrw7230tzsl4d3vj8r?item=${bunting.tokenId!}`,
        );
        expect(buy!.getAttribute('rel')).toBe('noopener noreferrer');
    });
});

describe('a-closed-name-sheet-comes-back-with-what-was-typed', () => {
    /*
     * Round 12 (owner approved). The three fields lived in the DOM and
     * nowhere else, so closing the sheet destroyed them — which is exactly
     * why the sheet had to cover the stall, and why the owner's own 2026-08-30
     * ruling (walk to the Shop tab to review a look) could not be taken up: a
     * seller who walked lost the record they were composing.
     *
     * Module state, like `doorDraft`, and never storage: §2 lets
     * `localStorage` hold display preferences, and half a permanent record is
     * not one.
     */
    const sheetView = (over: Partial<StallView> = {}) =>
        idlePubkey({
            fetch: { kind: 'offers', offers: [OFFER] },
            tokens: new Map([[TOKEN_ID, BEANS]]),
            stallName: 'Riverside Goods',
            panel: 'studio',
            overlay: { kind: 'publish-name' },
            ...over,
        });
    const typeInto = (root: HTMLElement, role: string, value: string) => {
        const field = root.querySelector(`[data-role="${role}"]`) as HTMLInputElement;
        field.value = value;
        field.dispatchEvent(new Event('input', { bubbles: true }));
    };

    it('holds the name, the tagline and the announcement across a close and a walk', () => {
        const root = document.createElement('div');
        renderStall(root, sheetView(), handlers());
        typeInto(root, 'publish-name', 'Riverside Roastery');
        typeInto(root, 'publish-tagline', 'Small-batch, roasted to order');
        typeInto(root, 'publish-announcement', 'Closed Sunday');
        // Closed, and away to the shop to look at the stall.
        renderStall(root, sheetView({ overlay: { kind: 'idle' }, panel: 'shop' }), handlers());
        expect(root.querySelector('[data-role="publish-name"]')).toBeNull();
        // Back to the sheet: everything is where it was left.
        renderStall(root, sheetView(), handlers());
        expect((root.querySelector('[data-role="publish-name"]') as HTMLInputElement).value).toBe(
            'Riverside Roastery',
        );
        expect((root.querySelector('[data-role="publish-tagline"]') as HTMLInputElement).value).toBe(
            'Small-batch, roasted to order',
        );
        expect(
            (root.querySelector('[data-role="publish-announcement"]') as HTMLInputElement).value,
        ).toBe('Closed Sunday');
    });

    it('does not follow the reader to another stall', () => {
        const root = document.createElement('div');
        renderStall(root, sheetView(), handlers());
        typeInto(root, 'publish-name', 'Riverside Roastery');
        // A different stall, the same screen: its own record, not this draft.
        renderStall(
            root,
            sheetView({ address: 'ecash:qq' + 'b'.repeat(40), stallName: 'Another Stall' }),
            handlers(),
        );
        expect((root.querySelector('[data-role="publish-name"]') as HTMLInputElement).value).toBe(
            'Another Stall',
        );
    });

    it('retires when the record it was written against changes', () => {
        /*
         * Which is what a landed publish looks like from here: the settings
         * walk answers, the name on the view becomes the one just signed, and
         * keeping the draft would paint stale text over a record the chain
         * has already accepted.
         */
        const root = document.createElement('div');
        renderStall(root, sheetView(), handlers());
        typeInto(root, 'publish-name', 'Riverside Roastery');
        renderStall(root, sheetView({ stallName: 'Riverside Roastery' }), handlers());
        expect((root.querySelector('[data-role="publish-name"]') as HTMLInputElement).value).toBe(
            'Riverside Roastery',
        );
        // And a record that changed to something else wins outright.
        renderStall(root, sheetView({ stallName: 'Riverside Goods' }), handlers());
        expect((root.querySelector('[data-role="publish-name"]') as HTMLInputElement).value).toBe(
            'Riverside Goods',
        );
    });
});

describe('a-worn-decoration-says-where-it-came-from', () => {
    /*
     * Round 12. The credit line has named what a stall wears since the
     * catalogue shipped, and its docblock promised a road to the shop "once
     * the fittings stall exists". It has existed since 2026-09-17. This is
     * the one surface where a stranger sees a decoration in situ, so it is
     * where the want is made — and until now it was inert text.
     */
    it('the wearing separator never lets a line start with the dot', () => {
        // A no-break space before the dot keeps it with the name before it.
        expect(copy.WEARING_SEP.startsWith('\u00a0')).toBe(true);
        expect(copy.WEARING_SEP).not.toMatch(/^ /);
        expect(copy.wearing(['a', 'b'])).toBe('Wearing: a\u00a0\u00b7 b');
    });

    it('links each worn row to its own page in the shop, in a new tab', () => {
        const { root } = paint(
            idlePubkey({
                fetch: { kind: 'offers', offers: [OFFER] },
                tokens: new Map([[TOKEN_ID, BEANS]]),
                recordTheme: decodeTheme(RURAL_THEME_ID),
                worn: wornAttachments(RURAL_THEME_ID, 0b1),
            }),
        );
        const line = root.querySelector('[data-role="wearing"]')!;
        expect(line.textContent).toContain(copy.WEARING_LEAD);
        const links = [...line.querySelectorAll('[data-role="wearing-link"]')];
        expect(links, 'the worn row is a link').toHaveLength(1);
        const beetle = SHIPPED_ATTACHMENTS.find(
            (r) => r.themeId === RURAL_THEME_ID && r.bit === 0,
        )!;
        expect(links[0]!.textContent).toBe(beetle.label);
        // Its own listing in the shop (`?item=`, the listing face) — not the
        // shop's front door, and not `?pay=`, which resolves against quotes
        // alone and answered "does not quote" for every decoration.
        expect(links[0]!.getAttribute('href')).toBe(
            `${stallPath(copy.FITTINGS_STALL!)}?item=${beetle.tokenId!}`,
        );
        expect(links[0]!.getAttribute('href')).not.toContain('pay=');
        expect(links[0]!.getAttribute('target')).toBe('_blank');
        expect(links[0]!.getAttribute('rel')).toBe('noopener noreferrer');
    });

    it('leaves a row with no token as plain words', () => {
        // Nothing to open: an unminted row is previewable and unbuyable, and
        // a link to a page that cannot sell it is a control that does not do
        // what it says.
        const { root } = paint(
            idlePubkey({
                fetch: { kind: 'offers', offers: [OFFER] },
                tokens: new Map([[TOKEN_ID, BEANS]]),
                recordTheme: decodeTheme(DEFAULT_THEME_ID),
                worn: [{ ...SHIPPED_ATTACHMENTS[0]!, tokenId: undefined, label: 'Unminted row' }],
            }),
        );
        const line = root.querySelector('[data-role="wearing"]')!;
        expect(line.textContent).toContain('Unminted row');
        expect(line.querySelector('[data-role="wearing-link"]')).toBeNull();
    });
});

describe('a-worn-decoration-reaches-the-stall', () => {
    it('puts a root row on the stall and builds the yard under the sign', () => {
        const { root } = paint(
            idlePubkey({
                fetch: { kind: 'offers', offers: [OFFER] },
                tokens: new Map([[TOKEN_ID, BEANS]]),
                recordTheme: decodeTheme(RURAL_THEME_ID),
                worn: wornAttachments(RURAL_THEME_ID, 1),
            }),
        );
        const strip = root.querySelector('.att-beetle')!;
        expect(strip).not.toBeNull();
        expect(strip.querySelector('.att-beetle-bug')).not.toBeNull();
        // A stage, not the footer's doormat: the first billboard pass found
        // the beetle below the fold on every screen.
        expect(strip.previousElementSibling?.classList.contains('stall-head')).toBe(true);
    });

    it('moves the palette for a mood, through the contrast floor', () => {
        const { root } = paint(
            idlePubkey({
                fetch: { kind: 'offers', offers: [OFFER] },
                tokens: new Map([[TOKEN_ID, BEANS]]),
                recordTheme: decodeTheme(DEFAULT_THEME_ID),
                worn: wornAttachments(DEFAULT_THEME_ID, 1),
            }),
        );
        const stall = root.querySelector<HTMLElement>('.stall')!;
        expect(stall.style.getPropertyValue('--s-bg')).toBe('rgb(18, 21, 26)');
        // A mood paints no node, and After hours carries no class of its own
        // — the look's stylesheet class is applyTheme's, not the mood's. A
        // mood MAY name one since D11 (`a-mood-class-reaches-the-stall-root`);
        // no shipped mood does.
        expect(stall.className).toBe('stall t-modern');
    });
});

/**
 * Every shipped mood, dressed in a harness class (D11, step 5c). No shipped
 * mood carries a class — the capability ships before the look that needs it
 * (Ink wash's 拓本) — so the proof is a row the tests make: the catalogue's
 * own mood with a class added, which is exactly what a mood with a class is.
 */
const MOODS_WITH_A_CLASS: readonly ShippedAttachment[] = SHIPPED_ATTACHMENTS.filter((row) => row.slot === 'mood').map(
    (row) => ({ ...row, cls: `att-harness-${row.bit}-${row.themeId}` }),
);

describe('a-mood-class-reaches-the-stall-root', () => {
    /**
     * The positive control, before the strip (the step-5 critic's item 7):
     * `attachmentClasses` emitted `root` rows alone, so a mood's class
     * reached nothing and a test that it never reached the overlay would
     * have passed over a class that reached nowhere at all. So first: on the
     * stall, the seller's try-on and the wall, the class IS on the root,
     * beside the look's own class, and the palette moved with it.
     */
    it('puts the class on the stall root, beside the look, with the palette', () => {
        expect(MOODS_WITH_A_CLASS.length).toBeGreaterThan(0);
        for (const mood of MOODS_WITH_A_CLASS) {
            const theme = decodeTheme(mood.themeId);
            const { root } = paint(
                idlePubkey({ fetch: { kind: 'offers', offers: [OFFER] }, tokens: new Map([[TOKEN_ID, BEANS]]), recordTheme: theme, worn: [mood] }),
            );
            const stall = root.querySelector<HTMLElement>('.stall')!;
            expect([...stall.classList], mood.label).toEqual(['stall', theme.sheetClass, mood.cls]);
            expect(stall.style.getPropertyValue('--s-bg'), mood.label).toBe(
                `rgb(${mood.palette!.bg!.r}, ${mood.palette!.bg!.g}, ${mood.palette!.bg!.b})`,
            );
        }
    });

    it("and on a try-on, which reads the catalogue's own row", () => {
        // A try-on names bits, and `wornAttachments` reads the shipped
        // catalogue — so the harness class goes on the catalogue's own row for
        // the length of this case, and comes off again whatever happens.
        const row = SHIPPED_ATTACHMENTS.find((a) => a.slot === 'mood' && a.themeId === DEFAULT_THEME_ID)!;
        const mutable = row as { cls?: string };
        expect(mutable.cls).toBeUndefined();
        mutable.cls = 'att-harness-try-on';
        try {
            const { root } = paint(
                idlePubkey({
                    fetch: { kind: 'offers', offers: [OFFER] },
                    tokens: new Map([[TOKEN_ID, BEANS]]),
                    recordTheme: decodeTheme(NEO_CITY_THEME_ID),
                    previewLook: { themeId: DEFAULT_THEME_ID, attachmentFlags: 1 << row.bit },
                }),
            );
            const stall = root.querySelector<HTMLElement>('.stall')!;
            expect([...stall.classList]).toEqual(['stall', 't-modern', 'att-harness-try-on']);
        } finally {
            delete mutable.cls;
        }
    });

    it('and on the shop window, which wears whatever the seller chose', () => {
        for (const mood of MOODS_WITH_A_CLASS) {
            const { root } = paint(
                idlePubkey({
                    fetch: { kind: 'offers', offers: [OFFER] },
                    tokens: new Map([[TOKEN_ID, BEANS]]),
                    recordTheme: decodeTheme(mood.themeId),
                    worn: [mood],
                    window: { show: 'listings', mode: 'cycle', payCode: true, turn: 'none', touch: false },
                }),
            );
            const stall = root.querySelector<HTMLElement>('.stall.shop-window')!;
            expect(stall, mood.label).not.toBeNull();
            expect(stall.classList.contains(mood.cls!), mood.label).toBe(true);
        }
    });
});

describe('a-mood-class-never-reaches-the-overlay', () => {
    /**
     * The broadcast branch wears the moods (their palette reaches the
     * plates), and since D11 a mood may carry a class — which a look's
     * sheet would then paint on a stream nobody can close, over plates the
     * probe measures bare. The branch strips every `att-` class after it
     * dresses the root. Proved red by deleting that strip (the class reaches
     * the overlay on every screen below); the positive control above is what
     * makes the red mean something.
     */
    /*
     * Three screens under one preset, and why that is enough: the strip runs
     * once, on the root, before the branch paints anything of its own, so no
     * preset, card mode or screen can reach it by another road — the offers,
     * empty and opening screens cover a card, no card and the waiting frame.
     */
    it('strips the class and keeps the palette, on the offers, empty and opening screens', () => {
        for (const mood of MOODS_WITH_A_CLASS) {
            const theme = decodeTheme(mood.themeId);
            const fetches: FetchStatus[] = [{ kind: 'offers', offers: [OFFER] }, { kind: 'empty' }, { kind: 'opening' }];
            for (const fetch of fetches) {
                const { root } = paint(
                    idlePubkey({ broadcast: BROADCAST, fetch, tokens: new Map([[TOKEN_ID, BEANS]]), recordTheme: theme, worn: [mood] }),
                );
                const stall = root.querySelector<HTMLElement>('.stall.broadcast')!;
                expect(stall, `${mood.label} / ${fetch.kind}`).not.toBeNull();
                expect([...stall.classList].filter((c) => c.startsWith('att-')), `${mood.label} / ${fetch.kind}`).toEqual([]);
                expect(stall.classList.contains(theme.sheetClass)).toBe(true);
                expect(root.querySelector(`.${mood.cls}`)).toBeNull();
                expect(stall.style.getPropertyValue('--s-bg'), `${mood.label}: the palette still reaches the overlay`).toBe(
                    `rgb(${mood.palette!.bg!.r}, ${mood.palette!.bg!.g}, ${mood.palette!.bg!.b})`,
                );
            }
        }
    });

    it('and so does every other worn row, as before', () => {
        const all = wornAttachments(NEO_CITY_THEME_ID, 0xffff);
        expect(all.some((row) => row.paint === 'root')).toBe(true);
        const { root } = paint(
            idlePubkey({ broadcast: BROADCAST, fetch: { kind: 'offers', offers: [OFFER] }, recordTheme: decodeTheme(NEO_CITY_THEME_ID), worn: all }),
        );
        const stall = root.querySelector<HTMLElement>('.stall.broadcast')!;
        expect([...stall.classList].filter((c) => c.startsWith('att-'))).toEqual([]);
    });
});

describe('the-fittings-shop-reads-as-three-runs', () => {
    /**
     * The whole path, through the shipped catalogue rather than an injected
     * one: six real token ids, filed by id into the Decorations section, and
     * grouped by the look each fits. This is the one page where those run
     * headings are the only dividers — a single section prints no section
     * heading — so if they are missing the shop is six rows in txid order.
     */
    const rows = SHIPPED_ATTACHMENTS.filter((r) => r.tokenId !== undefined);

    it('files every catalogue token under Decorations, by id', () => {
        expect(rows.length, 'no token is minted yet').toBeGreaterThan(0);
        const { root } = paint(
            idlePubkey({
                fetch: {
                    kind: 'offers',
                    offers: rows.map((r, i) => ({ ...OFFER, tokenId: r.tokenId!, outpoint: { txid: OUTPOINT.txid, outIdx: i } })),
                },
                tokens: new Map(
                    rows.map((r) => [
                        r.tokenId!,
                        { ...BEANS, tokenId: r.tokenId!, name: r.label },
                    ]),
                ),
            }),
        );
        // One section, so no section heading — the runs carry the page.
        expect(root.querySelector('[data-role="section-decor"]')).toBeNull();
        const runs = [...root.querySelectorAll('[data-role="decor-run"] .collection-name')].map(
            (n) => n.textContent,
        );
        expect(runs).toEqual([
            copy.decorFor('Modern'),
            copy.decorFor('Neo city'),
            copy.decorFor('Rural'),
        ]);
    });

    it('keeps a seller’s own stock above a decoration they resell', () => {
        const { root } = paint(
            idlePubkey({
                fetch: {
                    kind: 'offers',
                    offers: [
                        { ...OFFER, tokenId: rows[0]!.tokenId!, outpoint: { txid: OUTPOINT.txid, outIdx: 1 } },
                        OFFER,
                    ],
                },
                tokens: new Map<string, TokenMeta>([
                    [TOKEN_ID, BEANS],
                    [rows[0]!.tokenId!, { ...BEANS, tokenId: rows[0]!.tokenId!, name: rows[0]!.label }],
                ]),
            }),
        );
        const heads = [...root.querySelectorAll('.section-head')].map((n) =>
            n.getAttribute('data-role'),
        );
        expect(heads).toEqual(['section-etoken', 'section-decor']);
    });
});


describe('the-shell-and-its-tabs', () => {
    it('tabs on a resolved stall: our word leads, the name rides subordinate', () => {
        const h = handlers();
        const root = document.createElement('div');
        renderStall(
            root,
            offersView([OFFER], undefined, { stallName: 'Riverside Goods' }),
            h,
        );
        const bar = root.querySelector('nav.tabs');
        expect(bar).not.toBeNull();
        // Navigation semantics, not the tab pattern: `aria-current` on the
        // active panel's button, and no `tablist`/`tab` roles — the half of
        // that pattern this bar once claimed promised arrow-key behaviour
        // that was never implemented.
        expect(bar?.getAttribute('role')).toBeNull();
        const shop = root.querySelector('[data-role="tab-shop"]') as HTMLElement;
        expect(shop.getAttribute('role')).toBeNull();
        expect(shop.getAttribute('aria-current')).toBe('page');
        expect(shop.querySelector('.tab-label')?.textContent).toBe(TAB_SHOP);
        // The name is subordinate, never the label itself — and never the
        // address: only a manifest name rides the bar.
        expect(shop.querySelector('.tab-name')?.textContent).toBe('\u00b7 Riverside Goods');
        const studio = root.querySelector('[data-role="tab-studio"]') as HTMLButtonElement;
        studio.click();
        expect(h.onSwitchPanel).toHaveBeenCalledWith('studio');
    });

    it('an unnamed stall shows our word alone — the address never rides the bar', () => {
        const { root } = paint(offersView([OFFER], undefined, { stallName: undefined }));
        const shop = root.querySelector('[data-role="tab-shop"]') as HTMLElement;
        expect(shop.querySelector('.tab-name')).toBeNull();
        expect(shop.textContent).toBe(TAB_SHOP);
    });

    it('no tabs off the stall: the door and an unreadable link carry none', () => {
        const { root } = paint({
            route: { kind: 'home' },
            overlay: { kind: 'idle' },
            tokens: new Map(),
        });
        expect(root.querySelector('nav.tabs')).toBeNull();
    });

    it('the studio is a launcher that opens the same modal sheet', () => {
        const h = handlers();
        const root = document.createElement('div');
        renderStall(root, offersView([OFFER], undefined, { panel: 'studio' }), h);
        // One panel in the DOM at a time: no offer cards behind the studio.
        expect(root.querySelector('.item')).toBeNull();
        const open = root.querySelector(
            '[data-role="studio-open-publish"]',
        ) as HTMLButtonElement;
        expect(open).not.toBeNull();
        open.click();
        expect(h.onOpenPublish).toHaveBeenCalled();
        // And with the overlay set, the same modal sheet mounts over the panel.
        const withSheet = paint(
            offersView([OFFER], undefined, {
                panel: 'studio',
                overlay: { kind: 'publish-name' },
            }),
        );
        expect(withSheet.root.querySelector('[data-role="sheet-scrim"]')).not.toBeNull();
    });
});

describe('an-unwatched-stall-does-not-show-an-empty-feed', () => {
    it('says "not watching" on a screen with no socket, never an empty list', () => {
        const { root } = paint(
            offersView([], undefined, {
                panel: 'activity',
                fetch: {
                    kind: 'unreachable',
                    triedAtMs: 1_756_400_000_000,
                    hosts: [],
                },
            }),
        );
        expect(root.textContent).toContain(ACTIVITY_NOT_WATCHING);
        expect(root.querySelector('[data-role="events"]')).toBeNull();
    });

    it('says its gaps out loud, and its quiet honestly', () => {
        const noisy = paint(
            offersView([OFFER], undefined, {
                panel: 'activity',
                activityGaps: 1,
                events: [
                    { txid: 'ab'.repeat(32), kind: 'book', seenAtMs: 1_756_400_000_000 },
                    { txid: 'cd'.repeat(32), kind: 'other', seenAtMs: 1_756_399_000_000 },
                ],
            }),
        );
        expect(noisy.root.textContent).toContain(ACTIVITY_GAPS);
        const kinds = [...noisy.root.querySelectorAll('.event-kind')].map(
            (n) => n.textContent,
        );
        expect(kinds).toEqual([EVENT_BOOK, EVENT_OTHER]);
        // No row ever says "sold": a cancel and a full take are one shape.
        expect(noisy.root.textContent).not.toContain('sold');

        const quiet = paint(offersView([OFFER], undefined, { panel: 'activity' }));
        expect(quiet.root.textContent).toContain(ACTIVITY_QUIET);
        expect(quiet.root.textContent).not.toContain(ACTIVITY_GAPS);
    });

    /**
     * A clock time alone claims the stamp is from today. A tab left open
     * outlives midnight, so a row from another day names that day, and a row
     * from today stays a bare time — the short form is the common case.
     */
    it('a-feed-row-from-another-day-names-its-day', () => {
        const today = new Date();
        today.setHours(12, 0, 0, 0);
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);
        const { root } = paint(
            offersView([OFFER], undefined, {
                panel: 'activity',
                events: [
                    { txid: 'ab'.repeat(32), kind: 'book', seenAtMs: today.getTime() },
                    { txid: 'cd'.repeat(32), kind: 'other', seenAtMs: yesterday.getTime() },
                ],
            }),
        );
        const times = [...root.querySelectorAll('.event-time')].map(
            (n) => n.textContent,
        );
        expect(times[0]).toBe('12:00:00');
        expect(times[1]).toMatch(/^[A-Z][a-z]{2} \d{1,2}, 12:00:00$/);
    });

    /**
     * A full ring has dropped its oldest rows in silence, and the lede's
     * "what this page has seen arrive" would then overclaim. The line
     * appears only when the ring is at its cap.
     */
    it('a-full-ring-says-older-rows-rolled-off', () => {
        const capped = paint(
            offersView([OFFER], undefined, {
                panel: 'activity',
                events: Array.from({ length: MAX_STALL_EVENTS }, (_, i) => ({
                    txid: i.toString(16).padStart(2, '0').repeat(32),
                    kind: 'other' as const,
                    seenAtMs: 1_756_400_000_000 - i * 1000,
                })),
            }),
        );
        expect(capped.root.textContent).toContain(activityCapped(MAX_STALL_EVENTS));
        // The feed is a real list now: an <ol> with one <li> per arrival.
        const list = capped.root.querySelector('ol[data-role="events"]');
        expect(list).not.toBeNull();
        expect(list!.querySelectorAll('li.event').length).toBe(MAX_STALL_EVENTS);

        const few = paint(
            offersView([OFFER], undefined, {
                panel: 'activity',
                events: [
                    { txid: 'ab'.repeat(32), kind: 'book', seenAtMs: 1_756_400_000_000 },
                ],
            }),
        );
        expect(few.root.textContent).not.toContain(
            activityCapped(MAX_STALL_EVENTS),
        );
    });
});

describe('a-book-row-says-consumed-or-appeared-never-sold', () => {
    it('labels the shapes the entries proved, and stays generic without one', () => {
        const { root } = paint(
            offersView([OFFER], undefined, {
                panel: 'activity',
                events: [
                    { txid: 'a1'.repeat(32), kind: 'book', seenAtMs: 1, book: 'consumed' },
                    { txid: 'a2'.repeat(32), kind: 'book', seenAtMs: 2, book: 'appeared' },
                    { txid: 'a3'.repeat(32), kind: 'book', seenAtMs: 3, book: 'both' },
                    { txid: 'a4'.repeat(32), kind: 'book', seenAtMs: 4 },
                ],
            }),
        );
        const kinds = [...root.querySelectorAll('.event-kind')].map((n) => n.textContent);
        expect(kinds).toEqual([
            EVENT_BOOK_CONSUMED,
            EVENT_BOOK_APPEARED,
            EVENT_BOOK_BOTH,
            EVENT_BOOK,
        ]);
        expect(root.textContent!.toLowerCase()).not.toContain('sold');
    });

    it('pulses exactly the cards the view names, one-shot state included', () => {
        const { root } = paint(
            offersView([OFFER], undefined, { justChanged: new Set([TOKEN_ID]) }),
        );
        expect(root.querySelector('.item.just-changed')).not.toBeNull();
        const without = paint(offersView([OFFER]));
        expect(without.root.querySelector('.item.just-changed')).toBeNull();
    });
});

describe('the-browser-chrome-joins-the-look', () => {
    it('theme-color follows the painted background, mood included', () => {
        const meta = document.createElement('meta');
        meta.setAttribute('name', 'theme-color');
        document.head.append(meta);
        try {
            paint(offersView([OFFER], undefined, { recordTheme: decodeTheme(NEO_CITY_THEME_ID) }));
            const neo = decodeTheme(NEO_CITY_THEME_ID).bg;
            expect(meta.getAttribute('content')).toBe(
                `rgb(${neo.r}, ${neo.g}, ${neo.b})`,
            );
            paint(offersView([OFFER]));
            const modern = DEFAULT_THEME.bg;
            expect(meta.getAttribute('content')).toBe(
                `rgb(${modern.r}, ${modern.g}, ${modern.b})`,
            );
        } finally {
            meta.remove();
        }
    });
});

describe('the-door-remembers-what-this-browser-pinned', () => {
    function homeView(pins: string[]): StallView {
        return {
            route: { kind: 'home' },
            overlay: { kind: 'idle' },
            tokens: new Map(),
            pinnedStalls: pins,
        };
    }

    it('paints each pin as a link that opens the full route token', () => {
        const h = handlers();
        const root = document.createElement('div');
        renderStall(root, homeView([ADDR, PK]), h);
        const wrap = root.querySelector('[data-role="pinned-stalls"]');
        expect(wrap).not.toBeNull();
        const opens = [...root.querySelectorAll('[data-role="pinned-open"]')];
        expect(opens).toHaveLength(2);
        // Glance length on screen; the click carries the untouched token.
        const addr = opens[0]!.querySelector('.pinned-addr')!;
        expect(addr.textContent).toContain('…');
        expect(addr.textContent!.length).toBeLessThan(20);
        // No name stored with the pin: said so, never invented.
        expect(opens[0]!.querySelector('.pinned-name')!.textContent).toBe(copy.PINNED_NO_NAME);
        (opens[0] as HTMLButtonElement).click();
        expect(h.onOpenStall).toHaveBeenCalledWith(ADDR);
        const unpins = [...root.querySelectorAll('[data-role="pinned-unpin"]')];
        (unpins[1] as HTMLButtonElement).click();
        expect(h.onTogglePin).toHaveBeenCalledWith(PK);
    });

    it('an unpinned door keeps the card, with the gesture demo and no rows', () => {
        // Since 2026-09-20 the empty card teaches the gesture instead of
        // vanishing (`the-pinned-card-teaches-the-gesture-when-nothing-is-pinned`).
        const { root } = paint(homeView([]));
        const card = root.querySelector('[data-role="pinned-stalls"]');
        expect(card).not.toBeNull();
        expect(card!.querySelector('[data-role="pinned-empty"]')).not.toBeNull();
        expect(card!.querySelector('[data-role="pinned-open"]')).toBeNull();
    });

    /**
     * The name is a snapshot the pin was made with (`saved.ts`), painted over
     * the short token and named on the unpin control — never fetched: the
     * door asks nothing of the chain, and the lede says the name may be old.
     */
    it('a-pin-carries-the-name-it-was-pinned-with', () => {
        const { root } = paint({ ...homeView([ADDR, PK]), pinnedNames: new Map([[ADDR, 'Riverside Goods']]) });
        const opens = [...root.querySelectorAll('[data-role="pinned-open"]')];
        expect(opens[0]!.querySelector('.pinned-name')!.textContent).toBe('Riverside Goods');
        expect(opens[0]!.querySelector('.pinned-addr')!.textContent).toContain('…');
        expect(opens[1]!.querySelector('.pinned-name')!.textContent).toBe(copy.PINNED_NO_NAME);
        const unpins = [...root.querySelectorAll('[data-role="pinned-unpin"]')];
        expect(unpins[0]!.getAttribute('aria-label')).toBe(copy.unpinLabel('Riverside Goods'));
        expect(root.textContent).toContain(copy.PINNED_LEDE);
    });
});

describe('the-sign-pin-says-which-way-it-goes', () => {
    /**
     * One icon at the name's corner replaced the studio's text button
     * (owner's call, 2026-08-30). The words moved into the label — a
     * screen reader still hears which way the toggle goes.
     */
    it('offers the pin on the storefront sign and reports state', () => {
        const h = handlers();
        const root = document.createElement('div');
        renderStall(root, offersView([OFFER]), h);
        const pin = root.querySelector('[data-role="pin-stall"]') as HTMLButtonElement;
        expect(pin, 'the pin sits on the shop sign').not.toBeNull();
        expect(pin.getAttribute('aria-pressed')).toBe('false');
        expect(pin.getAttribute('aria-label')).toBe(copy.PIN_TO_DOOR);
        expect(pin.querySelector('svg'), 'icon, not words').not.toBeNull();
        pin.click();
        expect(h.onTogglePin).toHaveBeenCalledWith(ADDR);

        const pinned = paint(offersView([OFFER], undefined, { isPinnedStall: true }));
        const on = pinned.root.querySelector('[data-role="pin-stall"]') as HTMLButtonElement;
        expect(on.getAttribute('aria-pressed')).toBe('true');
        expect(on.classList.contains('pinned')).toBe(true);
        // The studio's text pin is gone — one control, one place.
        const studio = paint(offersView([OFFER], undefined, { panel: 'studio' }));
        expect(studio.root.querySelector('[data-role="studio-pin"]')).toBeNull();
        expect(
            studio.root.querySelector('[data-role="pin-stall"]'),
            'the sign carries it on every panel',
        ).not.toBeNull();
    });

    it('a-full-door-refuses-with-a-named-reason-not-a-dead-control', () => {
        const h = handlers();
        const root = document.createElement('div');
        renderStall(root, offersView([OFFER], undefined, { pinnedDoorFull: true }), h);
        const pin = root.querySelector('[data-role="pin-stall"]') as HTMLButtonElement;
        expect(pin.disabled).toBe(true);
        expect(pin.getAttribute('aria-label')).toBe(copy.PIN_DOOR_FULL);
        expect(pin.title).toBe(copy.PIN_DOOR_FULL);
        pin.click();
        expect(h.onTogglePin).not.toHaveBeenCalled();
        // A stall already pinned is never the one refused: its control is the
        // unpin, full door or not.
        const pinned = paint(
            offersView([OFFER], undefined, {
                pinnedDoorFull: true,
                isPinnedStall: true,
            }),
        );
        const on = pinned.root.querySelector('[data-role="pin-stall"]') as HTMLButtonElement;
        expect(on.disabled).toBe(false);
        expect(on.getAttribute('aria-pressed')).toBe('true');
    });
});

/**
 * The poster is overlay state now, the same shape as publish: a click names
 * the handler, and the sheet appears on the paint that follows. Render-only
 * tests drive that loop themselves.
 */
function drivePoster(root: HTMLElement, view: StallView, h: ReturnType<typeof handlers>): void {
    let current = view;
    const paintNow = (): void => {
        renderStall(root, current, h);
    };
    h.onOpenPoster.mockImplementation(() => {
        current = { ...current, overlay: { kind: 'poster', format: 'print' } };
        paintNow();
    });
    h.onClosePoster.mockImplementation(() => {
        current = { ...current, overlay: { kind: 'idle' } };
        paintNow();
    });
    h.onChoosePosterFormat.mockImplementation((format: PosterFormat) => {
        const kept = current.overlay.kind === 'poster' ? current.overlay.tokenId : undefined;
        current = { ...current, overlay: { kind: 'poster', format, tokenId: kept } };
        paintNow();
    });
    h.onChoosePosterItem.mockImplementation((tokenId: string) => {
        current = { ...current, overlay: { kind: 'poster', format: 'tag', tokenId } };
        paintNow();
    });
    paintNow();
}

describe('the-poster-is-the-share-link-made-printable', () => {
    it('opens from the studio with the name, the QR and the untouched link', () => {
        const h = handlers();
        const root = document.createElement('div');
        document.body.append(root);
        window.history.pushState({}, '', `/s/${ADDR}`);
        try {
            drivePoster(
                root,
                offersView([OFFER], undefined, {
                    panel: 'studio',
                    stallName: 'Riverside Goods',
                    tagline: 'Fresh weekly',
                }),
                h,
            );
            const open = root.querySelector('[data-role="open-poster"]') as HTMLButtonElement;
            expect(open).not.toBeNull();
            open.click();
            const sheet = root.querySelector('[data-role="poster"]') as HTMLElement;
            expect(sheet).not.toBeNull();
            expect(sheet.querySelector('.poster-name')?.textContent).toBe('Riverside Goods');
            expect(sheet.querySelector('.poster-tagline')?.textContent).toBe('Fresh weekly');
            expect(sheet.querySelector('svg.poster-qr')).not.toBeNull();
            // The link on the page is the link itself, never a shortened one:
            // a poster outlives this browser, so the words must carry it whole.
            expect(sheet.querySelector('.poster-url')?.textContent).toContain('/s/');

            const printed = vi.fn();
            (window as { print: () => void }).print = printed;
            (sheet.querySelector('[data-role="poster-print"]') as HTMLButtonElement).click();
            expect(printed).toHaveBeenCalled();
            (sheet.querySelector('[data-role="poster-close"]') as HTMLButtonElement).click();
            expect(root.querySelector('[data-role="poster"]')).toBeNull();
        } finally {
            root.remove();
        }
    });

    it('printing is a dialog the seller opened, never a repaint', () => {
        // Opening names onOpenPoster, never a panel switch or the publish
        // sheet. The paint that follows is the one the seller asked for.
        const h = handlers();
        const root = document.createElement('div');
        document.body.append(root);
        try {
            drivePoster(root, offersView([OFFER], undefined, { panel: 'studio' }), h);
            (root.querySelector('[data-role="open-poster"]') as HTMLButtonElement).click();
            expect(root.querySelector('[data-role="poster"]')).not.toBeNull();
            expect(h.onOpenPoster).toHaveBeenCalled();
            expect(h.onSwitchPanel).not.toHaveBeenCalled();
            expect(h.onOpenPublish).not.toHaveBeenCalled();
        } finally {
            root.remove();
        }
    });
});

describe('big-shop-tools', () => {
    /** Seven distinct tokens: the threshold where the tools appear. */
    const idOf = (i: number): string => (0x20 + i).toString(16).repeat(32);
    const NAMES = ['Mango', 'Apple', 'Cherry', 'Banana', 'Fig', 'Elder', 'Date'];
    // Prices deliberately not in alphabetical order.
    const SATS = [700n, 300n, 500n, 100n, 600n, 200n, 400n].map((n) => n * 100n);

    function lot(i: number, over: Partial<StallOffer> = {}): StallOffer {
        return {
            outpoint: { txid: 'ef'.repeat(32), outIdx: i },
            tokenId: idOf(i),
            atoms: 5n,
            variant: 'PARTIAL',
            askedSats: SATS[i]!,
            askedAtoms: 1n,
            priceNanoSatsPerAtom: SATS[i]! * 1_000_000_000n,
            ...over,
        };
    }

    function bigShop(over: Partial<StallView> = {}): StallView {
        const offers = NAMES.map((_, i) => lot(i));
        const tokens = new Map(
            NAMES.map((name, i) => [
                idOf(i),
                { tokenId: idOf(i), name, ticker: '', decimals: 0 } as TokenMeta,
            ]),
        );
        return offersView(offers, tokens, over);
    }

    function cardNames(root: HTMLElement): string[] {
        return [...root.querySelectorAll('.item-n')].map((n) => n.textContent ?? '');
    }

    it('a small shop stays a stall: no tools below the threshold', () => {
        const { root } = paint(offersView([OFFER]));
        expect(root.querySelector('[data-role="shop-tools"]')).toBeNull();
    });

    it('a big shop gets the find box and the sort, and reports typing', () => {
        const h = handlers();
        const root = document.createElement('div');
        renderStall(root, bigShop(), h);
        expect(root.querySelector('[data-role="shop-tools"]')).not.toBeNull();
        const find = root.querySelector('[data-role="shop-filter"]') as HTMLInputElement;
        find.value = 'app';
        find.dispatchEvent(new Event('input', { bubbles: true }));
        expect(h.onChangeFilter).toHaveBeenCalledWith('app');
        const sort = root.querySelector('[data-role="shop-sort"]') as HTMLSelectElement;
        sort.value = 'price-asc';
        sort.dispatchEvent(new Event('change', { bubbles: true }));
        expect(h.onChangeSort).toHaveBeenCalledWith('price-asc');
    });

    /*
     * The strip is one row, so it is two controls and nothing else: a label
     * node stacked over the select is what made it three lines and 123px tall
     * at 390px. A fence over the children rather than a height assertion —
     * happy-dom lays nothing out, and the width this buys is the probe's to
     * measure. The select's name moves to `aria-label`, the find box's own
     * pattern, and every option is a phrase that names an ordering, because
     * the chosen one is all a sighted reader sees.
     */
    it('the-listings-strip-is-two-fields-on-one-row', () => {
        const { root } = paint(bigShop());
        const strip = root.querySelector('[data-role="shop-tools"]') as HTMLElement;
        expect([...strip.children].map((n) => n.className)).toEqual([
            'shop-find-box',
            'paste-in shop-sort',
        ]);
        expect(strip.querySelector('label')).toBeNull();
        // The lens is the field's own mark: drawn, decorative, and inside the
        // box with the field, so nothing stands between the two controls.
        const lens = strip.querySelector('.shop-find-ic') as SVGElement;
        expect(lens.getAttribute('aria-hidden')).toBe('true');
        expect(lens.parentElement).toBe(strip.firstElementChild);
        // Neither field carries a visible label, so each says its own name:
        // the find box's spoken name opens with the words its placeholder
        // shows, or the two readers are naming one control differently.
        const find = strip.querySelector('[data-role="shop-filter"]') as HTMLInputElement;
        expect(find.placeholder).toBe(copy.SHOP_FILTER_HINT);
        expect(find.getAttribute('aria-label')).toBe(copy.SHOP_FILTER_LABEL);
        expect(copy.SHOP_FILTER_LABEL.startsWith(copy.SHOP_FILTER_HINT)).toBe(true);
        const sort = strip.querySelector('[data-role="shop-sort"]') as HTMLSelectElement;
        expect(sort.getAttribute('aria-label')).toBe(copy.SHOP_SORT_LABEL);
        expect([...sort.options].map((o) => o.textContent)).toEqual([
            copy.SHOP_SORT_CURATED,
            copy.SHOP_SORT_PRICE_ASC,
            copy.SHOP_SORT_PRICE_DESC,
            copy.SHOP_SORT_NAME,
        ]);
        for (const option of sort.options) {
            expect(option.textContent!.length).toBeLessThanOrEqual(17);
        }
    });

    it('the filter narrows the shelves and never the tab count', () => {
        const { root } = paint(bigShop({ shopFilter: 'apple' }));
        expect(cardNames(root)).toEqual(['Apple']);
        // The tab label keeps counting everything listed (the sign's own
        // count line left in round 8 — the label carries the number): the
        // filter is a way of looking, not a claim about the stall.
        expect(railTab(root, 'listings')!.textContent).toBe(copy.shopTabLabel(copy.SHOP_TAB_LISTINGS, 7));
    });

    it('an emptied shelf blames the filter, never the stall', () => {
        const { root } = paint(bigShop({ shopFilter: 'zzz' }));
        expect(cardNames(root)).toEqual([]);
        expect(root.textContent).toContain(copy.SHOP_FILTER_NONE);
        expect(root.textContent).not.toContain(EMPTY_TITLE);
    });

    it('price sorts order cards by the figure each card shows', () => {
        const asc = paint(bigShop({ shopSort: 'price-asc' }));
        expect(cardNames(asc.root)).toEqual([
            'Banana', 'Elder', 'Apple', 'Date', 'Cherry', 'Fig', 'Mango',
        ]);
        const desc = paint(bigShop({ shopSort: 'price-desc' }));
        expect(cardNames(desc.root)).toEqual([
            'Mango', 'Fig', 'Cherry', 'Date', 'Apple', 'Elder', 'Banana',
        ]);
        const name = paint(bigShop({ shopSort: 'name' }));
        expect(cardNames(name.root)).toEqual([
            'Apple', 'Banana', 'Cherry', 'Date', 'Elder', 'Fig', 'Mango',
        ]);
    });

    it('a-dashed-card-never-wins-cheapest', () => {
        // Banana is the cheapest card, but all its rows are unbuyable: its
        // figure is a dash, and a dash must not outrank a price that can be
        // paid — in either direction.
        const offers = NAMES.map((_, i) =>
            i === 3 ? lot(i, { minAcceptedAtoms: 50n }) : lot(i),
        );
        const tokens = new Map(
            NAMES.map((name, i) => [
                idOf(i),
                { tokenId: idOf(i), name, ticker: '', decimals: 0 } as TokenMeta,
            ]),
        );
        const asc = paint(offersView(offers, tokens, { shopSort: 'price-asc' }));
        expect(cardNames(asc.root).at(-1)).toBe('Banana');
        const desc = paint(offersView(offers, tokens, { shopSort: 'price-desc' }));
        expect(cardNames(desc.root).at(-1)).toBe('Banana');
    });

    it('an explicit sort is one flat run; the curated default keeps sections', () => {
        const sorted = paint(bigShop({ shopSort: 'price-asc' }));
        expect(sorted.root.querySelector('.section-head')).toBeNull();
        const curated = paint(bigShop());
        expect(cardNames(curated.root)).toHaveLength(7);
    });
});

function cssMediaBlock(css: string, query: string): string {
    const start = css.indexOf(query);
    expect(start, query).toBeGreaterThan(-1);
    const open = css.indexOf('{', start);
    let depth = 0;
    for (let i = open; i < css.length; i += 1) {
        const ch = css[i];
        if (ch === '{') {
            depth += 1;
        } else if (ch === '}') {
            depth -= 1;
            if (depth === 0) {
                return css.slice(open + 1, i);
            }
        }
    }
    throw new Error(`unclosed ${query}`);
}

describe('the-print-poster-stays-black-on-white', () => {
    it('keeps .poster-page ground and ink as literals, never theme tokens', () => {
        const css = readFileSync(join(UI_DIR, 'stall.css'), 'utf8').replace(
            /\/\*[\s\S]*?\*\//g,
            '',
        );
        const page = css.match(/\.poster-page\s*\{([^}]+)\}/);
        expect(page, '.poster-page rule').not.toBeNull();
        const body = page![1]!;
        expect(body).toMatch(/background:\s*#ffffff/);
        expect(body).toMatch(/color:\s*#000000/);
        expect(body).not.toMatch(/--s-surface/);
        expect(body).not.toMatch(/--s-text/);

        const print = cssMediaBlock(css, '@media print');
        expect(print).toMatch(/\.poster-chooser[\s\S]*?display:\s*none/);
        expect(print).toMatch(/\.poster-png[\s\S]*?display:\s*none/);
        const printPageRules = [...print.matchAll(/\.poster-page[^{]*\{([^}]+)\}/g)];
        expect(printPageRules.length, 'print rules for .poster-page').toBeGreaterThan(0);
        for (const [, rule] of printPageRules) {
            expect(rule).not.toMatch(/--s-surface/);
            expect(rule).not.toMatch(/--s-text/);
        }
    });
});

describe('the-print-page-is-rule-brand-name-tagline-qr-caption-url', () => {
    /**
     * The printed sheet is exactly this subtree in exactly this order — the
     * print stylesheet shows `.poster-page` and hides everything else, so the
     * node order *is* the page. The accent rule and the brand line lead: a
     * sheet on a wall says what it is before it says whose it is.
     */
    it('paints the accent rule and the brand line above the name', () => {
        const h = handlers();
        const root = document.createElement('div');
        document.body.append(root);
        window.history.pushState({}, '', `/s/${ADDR}`);
        try {
            drivePoster(
                root,
                offersView([OFFER], undefined, {
                    panel: 'studio',
                    stallName: 'Riverside Goods',
                    tagline: 'Fresh weekly',
                }),
                h,
            );
            (root.querySelector('[data-role="open-poster"]') as HTMLButtonElement).click();
            const page = root.querySelector('.poster-page') as HTMLElement;
            expect(page).not.toBeNull();
            expect([...page.children].map((n) => n.getAttribute('class'))).toEqual([
                'poster-rule',
                'poster-brand',
                'poster-name',
                'poster-tagline',
                'qr poster-qr',
                'poster-scan',
                'poster-url',
            ]);
            expect(page.querySelector('.poster-brand')?.textContent).toBe(BROADCAST_BRAND);
            // The rule is a node now, so the page's own border is not the look.
            const css = readFileSync(join(UI_DIR, 'stall.css'), 'utf8').replace(
                /\/\*[\s\S]*?\*\//g,
                '',
            );
            const ruleBody = css.match(/\.poster-rule\s*\{([^}]+)\}/);
            expect(ruleBody, '.poster-rule rule').not.toBeNull();
            expect(ruleBody![1]!).toMatch(/background:\s*var\(--s-accent\)/);
        } finally {
            root.remove();
        }
    });
});

describe('the-stream-card-is-the-rest-state', () => {
    it('is a 2× rest sticker: brand, name, QR, caption — no price, no card, no URL', () => {
        const h = handlers();
        const root = document.createElement('div');
        document.body.append(root);
        window.history.pushState({}, '', `/s/${ADDR}`);
        try {
            drivePoster(
                root,
                offersView([OFFER], undefined, {
                    panel: 'studio',
                    stallName: 'Riverside Goods',
                    tagline: 'Fresh weekly',
                }),
                h,
            );
            const open = root.querySelector('[data-role="open-poster"]') as HTMLButtonElement;
            expect(open.querySelector('.tool-t')?.textContent).toBe('Poster & images');
            open.click();
            const sheet = root.querySelector('[data-role="poster"]') as HTMLElement;
            expect(sheet.querySelector('[role="dialog"]')?.getAttribute('aria-label')).toBe(
                'Poster & images',
            );
            const strip = sheet.querySelector('[data-role="poster-formats"]');
            expect(strip, 'format chooser').not.toBeNull();
            (root.querySelector('[data-role="poster-format-stream"]') as HTMLButtonElement).click();

            const canvas = root.querySelector(
                '[data-role="poster-png"] canvas',
            ) as HTMLCanvasElement;
            expect(canvas).not.toBeNull();
            expect(canvas.width).toBe(STREAM_CARD_WIDTH);

            const css = readFileSync(join(UI_DIR, 'broadcast.css'), 'utf8').replace(
                /\/\*[\s\S]*?\*\//g,
                '',
            );
            const rules = [...css.matchAll(/([^{}]+)\{([^}]*)\}/g)];
            const plate = rules.find(([, sel]) => sel!.trim() === '.stall.broadcast .bc');
            const widthPx = Number(/width:\s*(\d+)px/.exec(plate?.[2] ?? '')?.[1]);
            expect(STREAM_CARD_WIDTH).toBe(widthPx * 2);

            const spec = lastDrawnPosterSpec();
            expect(spec, 'drawPoster was handed a stream spec').toBeDefined();
            /*
             * The whole key set, so a field cannot reach the sticker without
             * somebody widening this list on purpose. Widened once, in the
             * poster port: a border and a ground are not a price, and each of
             * these is dress the card already wore in CSS.
             *   bg          the sheet formats' ground; the card ignores it
             *   accent2     the second rule under the head, when the look has one
             *   border      the plate's 1px edge, a colour or absent
             *   radius      the plate's corners, in pixels, off --s-radius
             *   nameCase    --s-sign-case, applied before the name is wrapped
             *   nameWeight  the poster name's weight, 800 or Rural's 700
             *   qrSide      the QR's reserved square, floored at a third
             */
            const allowed = [
                'kind',
                'width',
                'height',
                'qrSide',
                'bg',
                'surface',
                'text',
                'muted',
                'accent',
                'accent2',
                'border',
                'radius',
                'font',
                'name',
                'nameCase',
                'nameWeight',
                'matrix',
                'nameLines',
                'brand',
                'caption',
            ];
            expect(Object.keys(spec!).sort()).toEqual([...allowed].sort());
            expect(spec!.url).toBeUndefined();
            expect(spec!.tagline).toBeUndefined();
            expect(spec!.brand).toBe(BROADCAST_BRAND);
            expect(spec!.caption).toBe(BROADCAST_CAPTION);
            const texts = (value: unknown): string[] => {
                if (typeof value === 'string') {
                    return [value];
                }
                if (Array.isArray(value)) {
                    return value.flatMap(texts);
                }
                if (value !== null && typeof value === 'object') {
                    return Object.values(value).flatMap(texts);
                }
                return [];
            };
            for (const t of texts(spec)) {
                expect(t).not.toMatch(/\bXEC\b/);
                expect(t).not.toContain(PRICE_FROM);
            }
        } finally {
            root.remove();
        }
    });
});

describe('every-png-format-carries-the-qr-and-the-scan-line', () => {
    it('offers Square, Story and Stream card, each with a canvas, Save PNG, a QR matrix and a scan caption', () => {
        const h = handlers();
        const root = document.createElement('div');
        document.body.append(root);
        window.history.pushState({}, '', `/s/${ADDR}`);
        try {
            drivePoster(
                root,
                offersView([OFFER], undefined, {
                    panel: 'studio',
                    stallName: 'Riverside Goods',
                    tagline: 'Fresh weekly',
                }),
                h,
            );
            (root.querySelector('[data-role="open-poster"]') as HTMLButtonElement).click();
            const formatsOf = (): string[] =>
                [...root.querySelectorAll('[data-role="poster-formats"] .fmt')].map(
                    (b) => b.getAttribute('data-role')!.replace('poster-format-', ''),
                );
            expect(formatsOf()).toEqual(['print', 'square', 'story', 'stream']);
            for (const kind of ['square', 'story', 'stream'] as const) {
                (root.querySelector(`[data-role="poster-format-${kind}"]`) as HTMLButtonElement).click();
                const png = root.querySelector('[data-role="poster-png"]') as HTMLElement;
                const canvas = png.querySelector('canvas') as HTMLCanvasElement;
                expect(canvas, kind).not.toBeNull();
                expect(png.querySelector('[data-role="poster-save"]')?.textContent, kind).toBe(
                    'Save PNG',
                );
                const spec = lastDrawnPosterSpec();
                expect(spec, kind).toBeDefined();
                expect(spec!.kind, kind).toBe(kind);
                expect(canvas.width, kind).toBe(spec!.width);
                expect(canvas.height, kind).toBe(spec!.height);
                expect(spec!.matrix.length, kind).toBeGreaterThan(0);
                expect(spec!.caption, kind).toMatch(/scan/i);
                if (kind === 'square') {
                    expect(canvas.width).toBe(SQUARE_SIZE.width);
                    expect(canvas.height).toBe(SQUARE_SIZE.height);
                } else if (kind === 'story') {
                    expect(canvas.width).toBe(STORY_SIZE.width);
                    expect(canvas.height).toBe(STORY_SIZE.height);
                } else {
                    expect(canvas.width).toBe(STREAM_CARD_WIDTH);
                }
            }
        } finally {
            root.remove();
        }
    });
});

describe('a-poster-button-needs-an-address', () => {
    /**
     * The launcher used to gate only on `fitsQr`. The sheet itself also
     * requires an address, so a pubkey view with none would set overlay to
     * poster and paint no scrim — `livePaint` then waits forever. Same
     * address predicate as the publish launcher's `canPublish`.
     */
    it('does not paint the launcher when the view has no address', () => {
        const root = document.createElement('div');
        document.body.append(root);
        window.history.pushState({}, '', `/s/${ADDR}`);
        try {
            renderStall(
                root,
                offersView([OFFER], undefined, {
                    panel: 'studio',
                    address: undefined,
                }),
                handlers(),
            );
            expect(root.querySelector('[data-role="open-poster"]')).toBeNull();
        } finally {
            root.remove();
        }
    });

    it('paints the launcher when the view has an address', () => {
        const root = document.createElement('div');
        document.body.append(root);
        window.history.pushState({}, '', `/s/${ADDR}`);
        try {
            renderStall(
                root,
                offersView([OFFER], undefined, { panel: 'studio' }),
                handlers(),
            );
            expect(root.querySelector('[data-role="open-poster"]')).not.toBeNull();
        } finally {
            root.remove();
        }
    });
});

describe('the-poster-is-painted-from-the-overlay-state', () => {
    it('a view with overlay poster story paints the sheet on Story with no click', () => {
        const h = handlers();
        const root = document.createElement('div');
        document.body.append(root);
        window.history.pushState({}, '', `/s/${ADDR}`);
        try {
            renderStall(
                root,
                offersView([OFFER], undefined, {
                    panel: 'studio',
                    stallName: 'Riverside Goods',
                    tagline: 'Fresh weekly',
                    overlay: { kind: 'poster', format: 'story' },
                }),
                h,
            );
            const sheet = root.querySelector('[data-role="poster"]') as HTMLElement;
            expect(sheet, 'the sheet mounts from the view, not from a click').not.toBeNull();
            expect(
                sheet.querySelector('[data-role="poster-format-story"]')?.getAttribute('aria-pressed'),
            ).toBe('true');
            expect(sheet.querySelector('[role="dialog"]')?.getAttribute('data-format')).toBe(
                'story',
            );
            expect(sheet.querySelector('[data-role="poster-png"] canvas')).not.toBeNull();
            expect(h.onOpenPoster).not.toHaveBeenCalled();
        } finally {
            root.remove();
        }
    });
});

describe('the-printed-poster-outweighs-the-hidden-app', () => {
    /**
     * The print stylesheet hides `#app *` and shows the poster subtree — and
     * a show rule without the id loses that specificity contest, which
     * printed a blank page (measured under emulated print media, not
     * deduced). happy-dom does not cascade, so this reads the stylesheet:
     * the hide rule and the id-bearing show rule must travel together.
     */
    it('keeps the id on the show rule that must outrank the hide rule', () => {
        const css = readFileSync(join(UI_DIR, 'stall.css'), 'utf8');
        const print = css.match(/@media print\s*\{([\s\S]+?)\n\}/);
        expect(print, 'no @media print block at all').not.toBeNull();
        const block = print![1]!;
        expect(block).toContain('#app *');
        expect(block).toMatch(/#app \.poster-page,\s*[^{]*#app \.poster-page \*/);
    });
});

describe('an-announcement-is-the-sellers-words-led-first', () => {
    it('paints the notice above the shelves, labelled as theirs', () => {
        const { root } = paint(
            offersView([OFFER], undefined, { announcement: 'Back on the 10th' }),
        );
        const notice = root.querySelector('[data-role="announcement"]') as HTMLElement;
        expect(notice).not.toBeNull();
        expect(notice.querySelector('.notice-text')?.textContent).toBe('Back on the 10th');
        // Whose words these are, said on the chip — and never a status word:
        // the wire carries a sentence, not an away-flag.
        expect(notice.querySelector('.notice-chip')?.textContent).toBe(
            copy.ANNOUNCEMENT_CHIP,
        );
        // Before the first card: the notice is what "back Monday" exists for.
        const body = root.querySelector('.stall-body')!;
        expect(body.firstElementChild).toBe(notice);
    });

    it('paints it on the empty shop too, where it is most of the answer', () => {
        const { root } = paint(
            idlePubkey({ fetch: { kind: 'empty' }, announcement: 'Away until Monday' }),
        );
        expect(
            root.querySelector('[data-role="announcement"] .notice-text')?.textContent,
        ).toBe('Away until Monday');
    });

    it('paints nothing without one — no empty frame, no empty chip', () => {
        const { root } = paint(offersView([OFFER]));
        expect(root.querySelector('[data-role="announcement"]')).toBeNull();
    });
});

describe('a-shelf-is-the-sellers-own-heading', () => {
    const TEA_ID = OTHER_TOKEN;
    const twoTokens = () =>
        offersView(
            [OFFER, { ...OFFER, outpoint: { txid: 'ef'.repeat(32), outIdx: 9 }, tokenId: TEA_ID }],
            new Map([
                [TOKEN_ID, BEANS],
                [TEA_ID, TEA],
            ]),
            { shelves: new Map([[TOKEN_ID, 'Morning roast']]) },
        );

    it('groups shelved tokens under the heading and keeps the rest on ours', () => {
        const { root } = paint(twoTokens());
        const shelf = root.querySelector('[data-role="shelf"]') as HTMLElement;
        expect(shelf).not.toBeNull();
        expect(shelf.querySelector('.collection-name')?.textContent).toBe('Morning roast');
        expect(shelf.querySelector('.collection-count')?.textContent).toBe(
            itemsForSale(1),
        );
        // The shelved card sits in the run right after its heading; the
        // unshelved token still paints, outside it.
        const names = [...root.querySelectorAll('.item-n')].map((n) => n.textContent);
        expect(names[0]).toBe('Roasted Beans');
        expect(names).toContain('Green Tea');
        // A heading carries a count and no price (§8).
        expect(shelf.querySelector('[data-role="price"]')).toBeNull();
    });

    it('an explicit sort flattens shelves exactly as it flattens sections', () => {
        const view = twoTokens();
        // Big-shop threshold does not apply here; force the sort directly.
        const { root } = paint({ ...view, shopSort: 'price-asc' });
        // Below the tools threshold the sort stays curated, shelves stand.
        expect(root.querySelector('[data-role="shelf"]')).not.toBeNull();
    });
});

describe('the-editor-shares-one-meter-between-text-and-shelf', () => {
    const sheet = (over: Partial<StallView> = {}) =>
        paint(
            idlePubkey({
                fetch: { kind: 'offers', offers: [OFFER] },
                tokens: new Map([[TOKEN_ID, BEANS]]),
                overlay: { kind: 'describe' },
                stallName: 'Riverside Goods',
                ...over,
            }),
        );

    it('publishes a shelf beside the words, and a shelf alone', () => {
        const { root } = sheet();
        const field = root.querySelector('[data-role="describe-text"]') as HTMLTextAreaElement;
        const shelfField = root.querySelector('[data-role="describe-shelf"]') as HTMLInputElement;
        const hex = root.querySelector('[data-role="describe-hex"]') as HTMLElement;

        field.value = 'Roasted weekly.';
        shelfField.value = 'Coffee';
        shelfField.dispatchEvent(new Event('input'));
        expect(hex.hidden).toBe(false);
        expect(hex.textContent).toBe(
            encodeDescriptionHex(TOKEN_ID, 'Roasted weekly.', { shelf: 'Coffee' }),
        );

        // A shelf with no words is a record too — the tombstone shape plus
        // the tag — so the links stay live rather than demanding a sentence.
        field.value = '';
        field.dispatchEvent(new Event('input'));
        expect(hex.hidden).toBe(false);
        expect(hex.textContent).toBe(
            encodeDescriptionHex(TOKEN_ID, '', { shelf: 'Coffee' }),
        );
    });

    it('one meter, and the budget refusal names the shared record', () => {
        const { root } = sheet();
        const field = root.querySelector('[data-role="describe-text"]') as HTMLTextAreaElement;
        const shelfField = root.querySelector('[data-role="describe-shelf"]') as HTMLInputElement;
        // Amended 2026-09-04: one node, `describe-summary`, says the size —
        // the count moved onto the "Publishes:" line beside the fields it is
        // counting. The rule (one meter, one shared budget) is unchanged.
        const counter = root.querySelector('[data-role="describe-summary"]') as HTMLElement;
        const err = root.querySelector('[data-role="describe-invalid"]') as HTMLElement;

        field.value = 'D'.repeat(MAX_DESCRIPTION_BYTES);
        shelfField.value = 'K';
        shelfField.dispatchEvent(new Event('input'));
        // 180 bytes of text and any shelf overflow one record: the meter
        // reads over 222 and the error names the shared budget, not the text.
        expect(counter.textContent).toContain(`of ${OP_RETURN_BUDGET} bytes`);
        expect(err.hidden).toBe(false);
        expect(err.textContent).toBe(copy.DESC_OVER_BUDGET);

        // An illegible shelf is its own refusal, named as the shelf's.
        field.value = 'Fine words.';
        shelfField.value = 'S​helf';
        shelfField.dispatchEvent(new Event('input'));
        expect(err.hidden).toBe(false);
        expect(err.textContent).toBe(copy.DESC_SHELF_REFUSED);
    });

    it('prefills the shelf per token and offers removal over a bare shelf', () => {
        const { root } = sheet({ shelves: new Map([[TOKEN_ID, 'Coffee']]) });
        const shelfField = root.querySelector('[data-role="describe-shelf"]') as HTMLInputElement;
        expect(shelfField.value).toBe('Coffee');
        // A shelf with no words is still something to remove: one removal
        // record erases the whole document for this token.
        const remove = root.querySelector('[data-role="describe-remove"]') as HTMLElement;
        expect(remove.hidden).toBe(false);
    });
});

describe('the-publish-sheet-carries-the-announcement', () => {
    it('encodes the typed sentence into the record and prefills from the view', () => {
        const { root } = paint(
            offersView([OFFER], undefined, {
                overlay: { kind: 'publish-name' },
                stallName: 'Riverside Goods',
                announcement: 'Back on the 10th',
            }),
        );
        const input = root.querySelector('[data-role="publish-announcement"]') as HTMLInputElement;
        expect(input.value).toBe('Back on the 10th');
        const hex = root.querySelector('[data-role="publish-hex"]') as HTMLElement;
        expect(hex.textContent).toBe(
            encodeManifestHex('Riverside Goods', DEFAULT_THEME_ID, 0, {
                announcement: 'Back on the 10th',
            }),
        );
        // And the refusal is named as the announcement's, not the tagline's.
        input.value = 'A'.repeat(65);
        input.dispatchEvent(new Event('input'));
        const err = root.querySelector('[data-role="publish-invalid"]') as HTMLElement;
        expect(err.hidden).toBe(false);
        expect(err.textContent).toBe(copy.PUBLISH_ANNOUNCEMENT_INVALID);
    });
});

describe('a-long-price-steps-down-before-it-moves-rows', () => {
    /**
     * The cut points are the contract between render and the tier rules in
     * the theme sheets: the probe's name-floor rule holds them true against
     * real layout, and this pins them against a casual re-tune. `from`
     * rides the figure's line, so it counts (as two characters), and the
     * ceilings are the look's own — Rural's tag chrome seats one fewer.
     */
    const MODERN = decodeTheme(DEFAULT_THEME_ID).tierCeilings;
    const RURAL = decodeTheme(RURAL_THEME_ID).tierCeilings;

    it('walks the ladder in order and only concedes the row at the end', () => {
        expect(priceTier('1,200', false, MODERN)).toBe(0);
        // The everyday partial: from + four figures stays at design size.
        expect(priceTier('1,200', true, MODERN)).toBe(0);
        expect(priceTier('1,000.01', false, MODERN)).toBe(1);
        expect(priceTier('99,999.99', false, MODERN)).toBe(1);
        expect(priceTier('99,999.99', true, MODERN)).toBe(2);
        // The measured live defect: one letter of name per line.
        expect(priceTier('100,000,000', false, MODERN)).toBe(2);
        expect(priceTier('100,000,000', true, MODERN)).toBe(3);
        expect(priceTier('999,999,999,999.99', false, MODERN)).toBe(3);
    });

    it('rural tiers the everyday partial its chrome cannot seat', () => {
        // Measured in the gallery at 390px: `from 1,200` at Rural's design
        // size left the name column 59px; one tier down it breathes.
        expect(priceTier('1,200', true, RURAL)).toBe(1);
        expect(priceTier('1,200', false, RURAL)).toBe(0);
    });
});

describe('a-card-figure-steps-down-and-breaks-only-after-a-comma', () => {
    /**
     * The item face's figure and the XEC a pay sheet's wallet signs step down
     * their own ladder (2026-10-13, the 8g1 critic's P2-3): one table for
     * every look, measured at 360px on Neo's mono, the widest face. Pinned
     * by value — a test reading the symbol would stay green at any cut —
     * with the owner's line at 14: nothing of 14 characters or fewer moves.
     */
    it('pins the cuts by value and keeps every figure of 14 characters or fewer at design size', () => {
        expect(CARD_FIGURE_CEILINGS).toEqual([14, 17, 21]);
        expect(cardFigureTier('12,345,678,901')).toBe(0);
        expect(cardFigureTier('$999,999,999.99')).toBe(1);
        expect(cardFigureTier('SAR999,999,999.99')).toBe(1);
        expect(cardFigureTier('123,456,789,012.34')).toBe(2);
        expect(cardFigureTier('20,999,061,032,863.85')).toBe(2);
        expect(cardFigureTier('368,934,881,474,191,032.3')).toBe(3);
        expect(cardFigureTier('184,467,440,737,095,516.15 XEC')).toBe(3);
    });

    const face = (offers: StallOffer[], over: Partial<StallView> = {}) =>
        paint(
            idlePubkey({
                fetch: { kind: 'offers', offers },
                tokens: new Map([[TOKEN_ID, BEANS]]),
                overlay: { kind: 'item', tokenId: TOKEN_ID, rail: 'listings' },
                ...over,
            }),
        ).root;

    it('paints a short face figure exactly as it always did: one text node and no tier', () => {
        const root = face([OFFER]);
        const figure = root.querySelector('.face-x [data-role="price"]')!;
        expect(figure.textContent).toBe('1,200');
        expect([...figure.childNodes].map((n) => n.nodeType)).toEqual([Node.TEXT_NODE]);
        expect(figure.closest('.face-x')?.hasAttribute('data-price-tier')).toBe(false);
    });

    it('breaks the longest asked amount only after its commas, the last group whole', () => {
        const root = face([{ ...OFFER, askedSats: 2n ** 64n - 1n }]);
        const figure = root.querySelector('.face-x [data-role="price"]')!;
        expect(figure.textContent).toBe('184,467,440,737,095,516.15');
        expect(figure.closest('.face-x')?.getAttribute('data-price-tier')).toBe('3');
        const wbrs = [...figure.querySelectorAll('wbr')];
        expect(wbrs).toHaveLength(5);
        // Every break follows a comma, and nothing else breaks a group.
        for (const wbr of wbrs) {
            expect(wbr.previousSibling?.textContent?.endsWith(',')).toBe(true);
        }
        expect(figure.querySelector('.fig-end')?.textContent).toBe('516.15');
        // `from` and the unit are the row's, outside the money node.
        expect(figure.nextElementSibling?.textContent).toBe(copy.XEC);
    });

    it('steps a quote down without breaking it, and keeps a trailing unit with its last group', () => {
        const quoted = (price: TokenPrice) =>
            paint(
                payView({
                    prices: new Map([[TOKEN_ID, price]]),
                    genesis: new Map([[TOKEN_ID, 'attributed']]),
                    overlay: { kind: 'item', tokenId: TOKEN_ID, rail: 'quotes' },
                }),
            ).root.querySelector('.face-x [data-role="seller-price"]')!;
        const sar = quoted({ code: 'sar', exponent: 2, amount: 99_999_999_999n });
        expect(sar.textContent).toBe('SAR999,999,999.99');
        expect(sar.closest('.face-x')?.getAttribute('data-price-tier')).toBe('1');
        expect(sar.querySelectorAll('wbr')).toHaveLength(0);
        const xec = quoted({ code: 'xec', exponent: 2, amount: 2n ** 64n - 1n });
        expect(xec.textContent).toBe('184,467,440,737,095,516.15 XEC');
        expect(xec.closest('.face-x')?.getAttribute('data-price-tier')).toBe('3');
        expect(xec.querySelector('.fig-end')?.textContent).toBe('516.15 XEC');
    });

    it('gives a long Pay several line its own row and breaks the total only after a comma', () => {
        const amount = 2n ** 64n - 1n;
        const root = paint(
            payView({
                tokens: new Map([
                    [TOKEN_ID, BEANS],
                    [TOKEN_UNLISTED, PAY_TEA],
                ]),
                prices: new Map([
                    [TOKEN_ID, { code: 'xec', exponent: 2, amount }],
                    [TOKEN_UNLISTED, { code: 'xec', exponent: 2, amount }],
                ]),
                overlay: { kind: 'pay-several' },
                selectionOpen: true,
                selection: new Map([
                    [TOKEN_ID, 1n],
                    [TOKEN_UNLISTED, 1n],
                ]),
            }),
        ).root.querySelector('[data-role="pay-several"]')!;
        const price = root.querySelector('[data-role="price"]')!;
        expect(price.textContent).toBe('368,934,881,474,191,032.3');
        expect(price.closest('.pay-x')?.getAttribute('data-price-tier')).toBe('3');
        const lines = [...root.querySelectorAll('.pay-line')];
        expect(lines).toHaveLength(2);
        for (const line of lines) {
            expect(line.getAttribute('data-price-tier')).toBe('3');
            expect(line.querySelector('.pay-line-x')?.textContent).toBe('184,467,440,737,095,516.15 XEC');
            expect(line.querySelector('.pay-line-x .fig-end')?.textContent).toBe('516.15 XEC');
        }
        const total = root.querySelector('[data-role="pay-total"]')!;
        expect(total.textContent).toBe(copy.paySeveralTotal('368,934,881,474,191,032.30 XEC'));
        expect(total.querySelectorAll('wbr')).toHaveLength(5);
    });

    it('leaves a short Pay several line, its total and its figure as they were', () => {
        const root = paint(
            payView({
                overlay: { kind: 'pay-several' },
                selectionOpen: true,
                selection: new Map([[TOKEN_ID, 2n]]),
                payRate: PAY_RATE,
            }),
        ).root.querySelector('[data-role="pay-several"]')!;
        expect(root.querySelector('.pay-x')?.hasAttribute('data-price-tier')).toBe(false);
        expect(root.querySelector('.pay-line')?.hasAttribute('data-price-tier')).toBe(false);
        expect(root.querySelectorAll('wbr')).toHaveLength(0);
    });

    /**
     * One name to a screen reader (round 2, the critic's P3-1): each `<wbr>`
     * splits the figure's text, and Chrome's tree held a broken figure as six
     * pieces. A broken figure is one `role="img"` named by the whole figure,
     * its pieces `aria-hidden` under it, and the money node still holds the
     * figure in one element with `textContent` the figure exactly.
     * Verified in Chrome with CDP `Accessibility.getPartialAXTree` (one
     * image node named by the whole figure, no piece of it as text);
     * happy-dom builds no tree, so this pins the markup that tree is read from.
     */
    it('names a broken figure once for a screen reader, its digits still in one element', () => {
        const root = face([{ ...OFFER, askedSats: 2n ** 64n - 1n }]);
        const brokenFigures = [
            root.querySelector<HTMLElement>('.face-x [data-role="price"]')!,
            root.querySelector<HTMLElement>('.row.big dd')!,
        ];
        expect(brokenFigures[1]!.closest('.row.big')?.getAttribute('data-price-tier')).toBe('3');
        for (const figure of brokenFigures) {
            const said = [...figure.querySelectorAll('.fig-say')];
            expect(said).toHaveLength(1);
            expect(said[0]!.getAttribute('role')).toBe('img');
            expect(said[0]!.getAttribute('aria-label')).toBe(figure.textContent);
            expect(figure.querySelectorAll('wbr').length).toBeGreaterThan(0);
            // Every piece of the figure's text is hidden under the one name.
            const walker = document.createTreeWalker(figure, NodeFilter.SHOW_TEXT);
            for (let text = walker.nextNode(); text !== null; text = walker.nextNode()) {
                expect(text.parentElement?.closest('[aria-hidden="true"]')?.parentElement).toBe(said[0]);
            }
        }
        // A short figure is its text and nothing else: no name of its own.
        const plain = face([OFFER]).querySelector('.face-x [data-role="price"]')!;
        expect(plain.querySelector('.fig-say, [aria-hidden]')).toBeNull();
        // The total's sentence stays readable around the one named figure.
        const total = paint(
            payView({
                tokens: new Map([
                    [TOKEN_ID, BEANS],
                    [TOKEN_UNLISTED, PAY_TEA],
                ]),
                prices: new Map([
                    [TOKEN_ID, { code: 'xec', exponent: 2, amount: 2n ** 64n - 1n }],
                    [TOKEN_UNLISTED, { code: 'xec', exponent: 2, amount: 2n ** 64n - 1n }],
                ]),
                overlay: { kind: 'pay-several' },
                selectionOpen: true,
                selection: new Map([
                    [TOKEN_ID, 1n],
                    [TOKEN_UNLISTED, 1n],
                ]),
            }),
        ).root.querySelector('[data-role="pay-total"]')!;
        expect(total.querySelector('.fig-say')?.getAttribute('aria-label')).toBe('368,934,881,474,191,032.30 XEC');
        expect(total.firstChild?.nodeType).toBe(Node.TEXT_NODE);
        expect(total.firstChild?.parentElement?.closest('[aria-hidden]')).toBeNull();
    });

    /**
     * The face's "You pay" figure on the same ladder (round 2, the critic's
     * P2-1): its row carries the figure's tier, the floor steps its size, and
     * past the last ceiling it breaks after a comma. 14 characters or fewer
     * carry no tier.
     */
    it('puts the face\'s You pay figure on every step of the ladder', () => {
        for (const [sats, tier] of [
            [99_999_999_999n, null],
            [9_999_999_999_999n, '1'],
            [9_999_999_999_999_999n, '2'],
            [2n ** 64n - 1n, '3'],
        ] as const) {
            const row = face([{ ...OFFER, askedSats: sats }]).querySelector<HTMLElement>('.row.big')!;
            const figure = formatXec(sats);
            expect(row.querySelector('dd')?.textContent).toBe(copy.payAmount(figure));
            expect(row.getAttribute('data-price-tier'), figure).toBe(tier);
            expect(row.querySelectorAll('wbr').length > 0, figure).toBe(tier === '3');
        }
    });

    /**
     * The floor ladder in stall.css sizes every step for both figures, under
     * the phone block like the rows' floor, and the last rung re-flows the row
     * at every width. Read statically (happy-dom lays nothing out); the
     * probe's `a-card-figure-stands-inside-its-row` is the real judge.
     */
    it('sizes every step of both figures in stall.css, and re-flows the last rung at every width', () => {
        const css = readFileSync(join(UI_DIR, 'stall.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
        const phone = css.match(/@media \(max-width: 679\.98px\) \{\s*\.face-x:where\(\[data-price-tier='1'\]\)[\s\S]*?\n\}/)?.[0] ?? '';
        for (const [tier, px] of [['1', 26], ['2', 21], ['3', 18]] as const) {
            for (const figure of ['.face-x', '.pay-x']) {
                const inner = figure === '.face-x' ? '.x' : '.pay-x-n';
                expect(phone, `${figure} tier ${tier}`).toContain(`${figure}:where([data-price-tier='${tier}']) ${inner}`);
            }
            expect(phone).toMatch(new RegExp(`data-price-tier='${tier}'\\]\\) \\.pay-x-n \\{\\s*font-size: ${px}px`));
        }
        expect(css).toMatch(/\.face-x:where\(\[data-price-tier='3'\]\),\s*\.pay-x:where\(\[data-price-tier='3'\]\) \{\s*display: block;/);
        expect(css).toMatch(/\.fig-end \{\s*white-space: nowrap;/);
        // "You pay": each step under the phone block and capped at the look's
        // own size, so the floor never grows a look's smaller figure.
        const paid = css.match(/@media \(max-width: 679\.98px\) \{\s*\.row\.big:where\(\[data-price-tier='1'\]\)[\s\S]*?\n\}/)?.[0] ?? '';
        for (const [tier, px] of [['1', 20], ['2', 17], ['3', 15]] as const) {
            expect(paid, `You pay tier ${tier}`).toMatch(
                new RegExp(`\\.row\\.big:where\\(\\[data-price-tier='${tier}'\\]\\) dd \\{\\s*font-size: min\\(${px}px, var\\(--s-paid-size\\)\\);`),
            );
        }
    });
});

describe('the-head-wears-the-tier-the-figure-earned', () => {
    // Its own token: a second offer of BEANS would fold into one grouped
    // card speaking for the cheapest ask, and the long figure would vanish.
    const LONG_ID = '99'.repeat(32);
    const LONG_META: TokenMeta = {
        tokenId: LONG_ID,
        name: 'Harvest Ledger',
        ticker: 'HRVT',
        decimals: 0,
        tokenType: { protocol: 'SLP', type: 'SLP_TOKEN_TYPE_FUNGIBLE' },
    };
    const longOffer = (over: Partial<StallOffer>): StallOffer => ({
        ...OFFER,
        tokenId: LONG_ID,
        // 10^10 sats = 100,000,000 XEC — the live screenshot's figure.
        askedSats: 10_000_000_000n,
        ...over,
    });

    it('stamps data-price-tier on the head, and only when earned', () => {
        const { root } = paint(
            idlePubkey({
                tokens: new Map([
                    [TOKEN_ID, BEANS],
                    [LONG_ID, LONG_META],
                ]),
                fetch: {
                    kind: 'offers',
                    offers: [
                        OFFER,
                        longOffer({ outpoint: { txid: 'ab'.repeat(32), outIdx: 1 } }),
                    ],
                },
            }),
        );
        const plain = root.querySelector(`[data-focus-key="offer:${'ab'.repeat(32)}:0"]`)!;
        const long = root.querySelector(`[data-focus-key="offer:${'ab'.repeat(32)}:1"]`)!;
        // "1,200" with from: everyday, no attribute at all.
        expect(plain.hasAttribute('data-price-tier')).toBe(false);
        // "100,000,000" with from: past every legible size — its own row.
        expect(long.getAttribute('data-price-tier')).toBe('3');
    });

    it('a whole-lot ask of the same figure steps down instead', () => {
        const { root } = paint(
            idlePubkey({
                tokens: new Map([[LONG_ID, LONG_META]]),
                fetch: {
                    kind: 'offers',
                    // askedAtoms == atoms: no `from`, two characters shorter.
                    offers: [longOffer({ askedAtoms: 12n })],
                },
            }),
        );
        const head = root.querySelector('.item-head')!;
        expect(head.getAttribute('data-price-tier')).toBe('2');
    });
});

describe('a-long-row-figure-keeps-its-leading-digits', () => {
    /**
     * A row's figure on the rows' last rung past 14 characters (round 2, the
     * critic's P2-6): it grew to the left out of a nowrap, end-aligned cell
     * and cut its most significant digits ("…,467,440,737,095,516.15", the
     * `184` gone) — at 360 on every look, at 390 on Neo and Rural, and an
     * eight-byte XEC quote row at 390 on every look. Now the tag re-flows as
     * text (`fig-wraps`, a block, so whatever cannot fit loses its tail) and
     * the figure breaks after a comma like the face's. Nothing of 14
     * characters or fewer changes on any tier. happy-dom lays nothing out:
     * the probe's narrow and phone passes measure `row-longest-figure` and
     * `quote-row-longest-figure`.
     */
    const LONG_ID = '99'.repeat(32);
    const LONG_META: TokenMeta = {
        tokenId: LONG_ID,
        name: 'Harvest Ledger',
        ticker: 'HRVT',
        decimals: 0,
        tokenType: { protocol: 'SLP', type: 'SLP_TOKEN_TYPE_FUNGIBLE' },
    };
    const rowOf = (askedSats: bigint) =>
        paint(
            idlePubkey({
                tokens: new Map([[LONG_ID, LONG_META]]),
                fetch: { kind: 'offers', offers: [{ ...OFFER, tokenId: LONG_ID, askedSats }] },
            }),
        ).root.querySelector<HTMLElement>('.item-head')!;

    it('breaks an eight-byte asked amount after its commas on its own row', () => {
        const head = rowOf(2n ** 64n - 1n);
        expect(head.getAttribute('data-price-tier')).toBe('3');
        const amount = head.querySelector('.item-a')!;
        expect(amount.classList.contains('fig-wraps')).toBe(true);
        const figure = amount.querySelector('[data-role="price"]')!;
        expect(figure.textContent).toBe('184,467,440,737,095,516.15');
        const wbrs = [...figure.querySelectorAll('wbr')];
        expect(wbrs).toHaveLength(5);
        for (const wbr of wbrs) {
            expect(wbr.previousSibling?.textContent?.endsWith(',')).toBe(true);
        }
        expect(figure.querySelector('.fig-end')?.textContent).toBe('516.15');
    });

    it('leaves a figure of 14 characters or fewer one text node, even on the last rung', () => {
        // "100,000,000" with from: the live defect's figure, tier 3, 11 characters.
        const head = rowOf(10_000_000_000n);
        expect(head.getAttribute('data-price-tier')).toBe('3');
        expect(head.querySelector('.item-a')?.classList.contains('fig-wraps')).toBe(false);
        const figure = head.querySelector('[data-role="price"]')!;
        expect([...figure.childNodes].map((n) => n.nodeType)).toEqual([Node.TEXT_NODE]);
    });

    it('breaks an eight-byte XEC quote on a quote row the same way', () => {
        const head = paint(payView({ prices: new Map([[TOKEN_ID, { code: 'xec', exponent: 2, amount: 2n ** 64n - 1n }]]) })).root.querySelector<HTMLElement>(
            '.item-head-q',
        )!;
        expect(head.getAttribute('data-price-tier')).toBe('3');
        expect(head.querySelector('.item-a')?.classList.contains('fig-wraps')).toBe(true);
        const figure = head.querySelector('[data-role="seller-price"]')!;
        expect(figure.textContent).toBe('184,467,440,737,095,516.15 XEC');
        expect(figure.querySelector('.fig-end')?.textContent).toBe('516.15 XEC');
        expect(figure.querySelector('.fig-say')?.getAttribute('aria-label')).toBe(figure.textContent);
    });

    it('re-flows the last rung as text in stall.css, at every width', () => {
        const css = readFileSync(join(UI_DIR, 'stall.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
        expect(css).toMatch(/\.item-head\[data-price-tier='3'\] \.item-a\.fig-wraps \{\s*display: block;/);
        expect(css).toMatch(/\.item-head\[data-price-tier='3'\] \.item-a\.fig-wraps \.item-x \{\s*white-space: normal;/);
    });
});

describe('an-ordinary-quote-row-keeps-its-desk-row', () => {
    /**
     * The re-flow's cut (round 3, the critic's P1-1): round 2 re-flowed a row
     * past 14 characters counted with the unit, and a 1,000,000.00 XEC quote
     * (16, about $20–30) left its name's line for a row of its own at 680 and
     * 1280 — 98 → 158px on Modern — and read as "image" to a screen reader.
     * The cut is where a row first failed on main: 17 characters for a
     * listing, 18 for a quote, counted as the row prints the figure; the
     * comma break and its `role="img"` start at 21. Pinned by value.
     */
    it('pins the cuts by value', () => {
        expect([ROW_REFLOW_LISTING_CHARS, ROW_REFLOW_QUOTE_CHARS, ROW_BREAK_CHARS]).toEqual([17, 18, 21]);
    });

    const LONG_ID = '99'.repeat(32);
    const LONG_META: TokenMeta = {
        tokenId: LONG_ID,
        name: 'Harvest Ledger',
        ticker: 'HRVT',
        decimals: 0,
        tokenType: { protocol: 'SLP', type: 'SLP_TOKEN_TYPE_FUNGIBLE' },
    };
    const listingAmount = (askedSats: bigint) =>
        paint(
            idlePubkey({
                tokens: new Map([[LONG_ID, LONG_META]]),
                fetch: { kind: 'offers', offers: [{ ...OFFER, tokenId: LONG_ID, askedSats }] },
            }),
        ).root.querySelector<HTMLElement>('.item-head .item-a')!;
    const quoteAmount = (amount: bigint) =>
        paint(payView({ prices: new Map([[TOKEN_ID, { code: 'xec', exponent: 2, amount }]]) })).root.querySelector<HTMLElement>(
            '.item-head-q .item-a',
        )!;
    const dress = (a: HTMLElement) => ({
        figure: a.querySelector('.item-x')?.textContent,
        wraps: a.classList.contains('fig-wraps'),
        breaks: a.querySelectorAll('wbr').length > 0,
        named: a.querySelector('.fig-say') !== null,
    });

    it('leaves a 1,000,000.00 XEC quote and a 15- or 16-character listing as they always were', () => {
        expect(dress(quoteAmount(100_000_000n))).toEqual({ figure: '1,000,000.00 XEC', wraps: false, breaks: false, named: false });
        expect(dress(quoteAmount(1_000_000_000n))).toEqual({ figure: '10,000,000.00 XEC', wraps: false, breaks: false, named: false });
        expect(dress(listingAmount(100_000_000_050n))).toEqual({ figure: '1,000,000,000.5', wraps: false, breaks: false, named: false });
        expect(dress(listingAmount(1_000_000_000_050n))).toEqual({ figure: '10,000,000,000.5', wraps: false, breaks: false, named: false });
        // One text node: the figure is the node's only child.
        expect([...quoteAmount(100_000_000n).querySelector('.item-x')!.childNodes].map((n) => n.nodeType)).toEqual([Node.TEXT_NODE]);
    });

    it('re-flows a row at its cut without a break, and breaks it after a comma from 21', () => {
        expect(dress(quoteAmount(10_000_000_000n))).toEqual({ figure: '100,000,000.00 XEC', wraps: true, breaks: false, named: false });
        expect(dress(listingAmount(9_999_999_999_999n))).toEqual({ figure: '99,999,999,999.99', wraps: true, breaks: false, named: false });
        expect(dress(listingAmount(2_099_906_103_286_385n))).toEqual({ figure: '20,999,061,032,863.85', wraps: true, breaks: true, named: true });
    });

    it('gives a re-flowed row its own row at a desk, leaving a quote row in selection mode to its own rule', () => {
        const css = readFileSync(join(UI_DIR, 'stall.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
        expect(css).toMatch(/\.item-head:not\(\.item-head-q\):has\(> \.item-p > \.item-a\.fig-wraps\) \{\s*grid-template-areas: 'ic name name caret' 'price price price price';/);
        expect(css).toMatch(/\.item-head-q:not\(\.sel-in\):has\(> \.item-p > \.item-a\.fig-wraps\) \{\s*grid-template-areas: 'ic name name pay' 'price price price price';/);
    });
});

describe('the-selection-strip-loses-a-long-totals-tail-never-its-head', () => {
    /**
     * The strip's total and a chosen row's line (round 3, the critic's P2-2,
     * pre-existing): an eight-byte XEC quote chosen once ran the total off the
     * strip's left edge at 360, its leading digits gone, and the line under
     * the stepper on Neo. Both break after a comma — from 18 characters
     * since round 4 (`STRIP_BREAK_CHARS`, the critic's P3-4: a total of 18 to
     * 21 characters left ` XEC` alone on its line at 360) — the last group
     * and the unit kept together (`.fig-end`), the total's block aligns
     * `safe flex-end`, and a shorter total or line is the one text node it
     * was. The probe's narrow and phone passes measure
     * `pay-several-strip-18`, `pay-several-strip-21` and
     * `pay-several-strip-long-figure`.
     */
    const strip = (amount: bigint) =>
        paint(
            payView({
                prices: new Map([[TOKEN_ID, { code: 'xec', exponent: 2, amount }]]),
                selectionOpen: true,
                selection: new Map([[TOKEN_ID, 1n]]),
            }),
        ).root;

    it('breaks an eight-byte total and line after their commas, each figure one name', () => {
        const root = strip(2n ** 64n - 1n);
        const total = root.querySelector('[data-role="selection-total"]')!;
        expect(total.textContent).toBe('184,467,440,737,095,516.15 XEC');
        expect(total.querySelectorAll('wbr')).toHaveLength(5);
        expect(total.querySelector('.fig-say')?.getAttribute('aria-label')).toBe('184,467,440,737,095,516.15 XEC');
        const line = root.querySelector('[data-role="selection-figure"]')!;
        expect(line.textContent).toBe(copy.selectionLine('1', '184,467,440,737,095,516.15 XEC', '184,467,440,737,095,516.15 XEC'));
        expect(line.querySelectorAll('.fig-say')).toHaveLength(2);
        expect(line.firstChild?.textContent).toBe('1 \u00d7 ');
    });

    it('keeps the last group with its unit from 18 characters, and breaks nothing under it', () => {
        expect(STRIP_BREAK_CHARS).toBe(18);
        for (const [amount, figure, breaks] of [
            [1_000_000_000n, '10,000,000.00 XEC', false],
            [10_000_000_000n, '100,000,000.00 XEC', true],
            [1_000_000_000_000n, '10,000,000,000.00 XEC', true],
        ] as const) {
            const total = strip(amount).querySelector('[data-role="selection-total"]')!;
            expect(total.textContent).toBe(figure);
            expect(total.querySelector('.fig-end')?.textContent ?? null, figure).toBe(breaks ? `${figure.split(',').at(-1)}` : null);
            const line = strip(amount).querySelector('[data-role="selection-figure"]')!;
            expect(line.querySelectorAll('.fig-say').length, figure).toBe(breaks ? 2 : 0);
        }
    });

    it('leaves an ordinary total and line one text node', () => {
        const root = strip(100_000_000n);
        for (const role of ['selection-total', 'selection-figure']) {
            const node = root.querySelector(`[data-role="${role}"]`)!;
            expect([...node.childNodes].map((n) => n.nodeType), role).toEqual([Node.TEXT_NODE]);
        }
    });

    it('aligns the total safe, so an overflow loses the tail', () => {
        const css = readFileSync(join(UI_DIR, 'stall.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
        expect(css).toMatch(/\.sel-totalblk \{[^}]*align-items: safe flex-end;/);
    });
});

describe('rural-tags-take-a-row-of-their-own-below-390', () => {
    /**
     * D-2026-10-13-04, the owner's option (b): Rural's tier-1 and tier-2 tags
     * take a row of their own below 390px. Keyed on the look's own row
     * (`narrowTag`), written on the stall's root (`data-narrow-tag`) and read
     * by stall.css under `max-width: 389.98px`; never a look sheet's media
     * condition. Modern's and Neo's rows, and the door, carry nothing. The
     * probe's narrow pass measures the four shop screens on every look.
     */
    const rootOf = (id: number) => paint(offersView([OFFER], new Map([[TOKEN_ID, BEANS]]), { recordTheme: decodeTheme(id) })).root.querySelector('.stall')!;

    it('marks Rural’s root and no other look’s', () => {
        expect(decodeTheme(RURAL_THEME_ID).narrowTag).toBe('own-row');
        expect(rootOf(RURAL_THEME_ID).getAttribute('data-narrow-tag')).toBe('own-row');
        for (const id of [DEFAULT_THEME_ID, NEO_CITY_THEME_ID]) {
            expect(decodeTheme(id).narrowTag).toBeUndefined();
            expect(rootOf(id).hasAttribute('data-narrow-tag')).toBe(false);
        }
    });

    it('reads it in the base sheet under the narrow phone’s condition, for listing and quote rows at tiers 1 and 2', () => {
        const css = readFileSync(join(UI_DIR, 'stall.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
        const block = css.match(/@media \(max-width: 389\.98px\) \{\s*\.stall\[data-narrow-tag='own-row'\][\s\S]*?\n\}/)?.[0] ?? '';
        expect(block).toContain(".stall[data-narrow-tag='own-row'] .item-head:not(.item-head-q):is([data-price-tier='1'], [data-price-tier='2'])");
        expect(block).toContain(".stall[data-narrow-tag='own-row'] .item-head-q:not(.sel-in):is([data-price-tier='1'], [data-price-tier='2'])");
        expect(block).toContain(".stall[data-narrow-tag='own-row'] .item-head-q.sel-in:is([data-price-tier='1'], [data-price-tier='2'])");
        for (const sheet of ['theme-modern.css', 'theme-neo.css', 'theme-rural.css']) {
            expect(readFileSync(join(UI_DIR, sheet), 'utf8'), sheet).not.toContain('389.98');
        }
    });
});

describe('a-full-door-scrolls-its-pins-not-the-page', () => {
    /**
     * Twelve pins is the cap and over half a phone screen of rows: the
     * panel owns the scrolling (owner's call, 2026-08-30). happy-dom does
     * not lay out, so this reads the stylesheet — the door probe measures
     * the real thing at the full twelve.
     */
    it('bounds the pinned list and lets it scroll its own rows', () => {
        const css = readFileSync(join(UI_DIR, 'stall.css'), 'utf8').replace(
            /\/\*[\s\S]*?\*\//g,
            '',
        );
        const rule = css.match(/\.door \.pinned-list\s*\{([^}]+)\}/);
        expect(rule, 'the door styles its pinned list').not.toBeNull();
        expect(rule![1]).toMatch(/max-height:\s*\d+px/);
        expect(rule![1]).toMatch(/overflow-y:\s*auto/);
    });
});

const BROADCAST: BroadcastParams = {
    preset: 'corner',
    mode: 'rail',
    transparent: false,
    cards: 'listings', side: 'right', edge: 'bottom',
};

function broadcastView(over: Partial<StallView> = {}): StallView {
    return idlePubkey({
        fetch: { kind: 'offers', offers: [OFFER] },
        tokens: new Map([[TOKEN_ID, BEANS]]),
        broadcast: BROADCAST,
        broadcastState: 'live',
        ...over,
    });
}

function qrPathOf(text: string): string {
    const matrix = qrMatrix(text);
    const quiet = 4;
    let d = '';
    for (let r = 0; r < matrix.length; r += 1) {
        for (let c = 0; c < matrix.length; c += 1) {
            if (matrix[r]![c]) {
                d += `M${c + quiet} ${r + quiet}h1v1h-1z`;
            }
        }
    }
    return d;
}

function shopQrHref(identity: string): string {
    return `${location.origin}${stallPath(identity)}`;
}

function assertNoShopChrome(root: HTMLElement): void {
    expect(root.querySelector('.tabs'), 'no tab bar').toBeNull();
    expect(root.querySelector('.orn'), 'no ornament strip').toBeNull();
    expect(root.querySelector('[data-role="sheet-scrim"]'), 'no sheet scrim').toBeNull();
    expect(root.querySelector('.stall-foot'), 'no footer').toBeNull();
    expect(root.querySelector('[data-role="publish"]'), 'no publish mount').toBeNull();
}

describe('a-broadcast-url-never-paints-the-shop-chrome', () => {
    /**
     * The overlay is a second render path on the same route. Tabs, the
     * ornament, the publish sheet and the footer are shop chrome: a
     * streamer who pointed OBS at this URL must never capture them, on
     * the opening frame or after the book lands.
     */
    const hosts = [{ host: 'chronik-native1.fabien.cash', result: 'timeout' as const }];

    const screens: { name: string; view: StallView }[] = [
        {
            name: 'opening',
            view: idlePubkey({ broadcast: BROADCAST, fetch: { kind: 'opening' } }),
        },
        {
            name: 'unresolvable',
            view: {
                route: { kind: 'unresolvable', address: ADDR },
                overlay: { kind: 'idle' },
                tokens: new Map(),
                address: ADDR,
                broadcast: BROADCAST,
            },
        },
        {
            name: 'unresolved',
            view: {
                route: { kind: 'unresolved', address: ADDR },
                overlay: { kind: 'idle' },
                tokens: new Map(),
                address: ADDR,
                broadcast: BROADCAST,
            },
        },
        { name: 'pubkey/offers', view: broadcastView() },
        {
            name: 'pubkey/empty',
            view: idlePubkey({ broadcast: BROADCAST, fetch: { kind: 'empty' } }),
        },
        {
            name: 'pubkey/unreadable',
            view: idlePubkey({
                broadcast: BROADCAST,
                fetch: { kind: 'unreadable', triedAtMs: 0, returned: 1 },
            }),
        },
        {
            name: 'pubkey/unreachable',
            view: idlePubkey({
                broadcast: BROADCAST,
                fetch: { kind: 'unreachable', triedAtMs: 0, hosts },
            }),
        },
        {
            name: 'pubkey/plugin-missing',
            view: idlePubkey({
                broadcast: BROADCAST,
                fetch: {
                    kind: 'plugin-missing',
                    triedAtMs: 0,
                    hosts: [{ host: 'chronik-native1.fabien.cash', result: 'plugin-missing' }],
                },
            }),
        },
    ];

    it.each(screens)('$name has no shop chrome', ({ view }) => {
        const { root } = paint(view);
        expect(root.querySelector('.stall')?.classList.contains('broadcast')).toBe(true);
        expect(root.querySelector('[data-role="broadcast"]')).not.toBeNull();
        assertNoShopChrome(root);
    });

    it('a publish overlay still does not mount', () => {
        const { root } = paint(broadcastView({ overlay: { kind: 'publish-name' } }));
        assertNoShopChrome(root);
    });

    it('Neo ships no ornament strip on the overlay', () => {
        const { root } = paint(
            broadcastView({ recordTheme: decodeTheme(NEO_CITY_THEME_ID) }),
        );
        expect(root.querySelector('.orn')).toBeNull();
        expect(root.querySelector('.stall')?.classList.contains('t-neo')).toBe(true);
    });

    it('a transparent overlay clears the inline html colour and the meta', () => {
        const meta = document.createElement('meta');
        meta.setAttribute('name', 'theme-color');
        document.head.append(meta);
        try {
            const painted = paint(
                broadcastView({
                    broadcast: { ...BROADCAST, transparent: true },
                }),
            );
            const html = document.documentElement;
            expect(html.classList.contains('bc-clear')).toBe(true);
            expect(html.style.backgroundColor, 'inline colour cannot beat the sheet').toBe(
                '',
            );
            expect(meta.getAttribute('content')).toBe('');
            expect(painted.root.querySelector('.stall')?.classList.contains('bc-clear')).toBe(
                true,
            );

            paint(offersView([OFFER]));
            expect(html.classList.contains('bc-clear')).toBe(false);
            expect(html.style.backgroundColor).not.toBe('');
            expect(meta.getAttribute('content')).not.toBe('');
        } finally {
            meta.remove();
            document.documentElement.classList.remove('bc-clear');
            document.documentElement.style.backgroundColor = '';
        }
    });
});

describe('a-broadcast-url-with-an-unreadable-seller-still-says-so', () => {
    /**
     * A streamer who typed a wrong seller needs to read that in the OBS
     * preview. There is no stall to overlay, so `invalid` keeps its
     * ordinary screen.
     */
    it('paints the unreadable screen, not the overlay', () => {
        const { root } = paint({
            route: { kind: 'invalid', raw: 'not-a-seller' },
            overlay: { kind: 'idle' },
            tokens: new Map(),
            broadcast: BROADCAST,
        });
        expect(root.querySelector('[data-role="broadcast"]')).toBeNull();
        expect(root.querySelector('.stall')?.classList.contains('broadcast')).toBe(
            false,
        );
        expect(root.textContent).toContain(LINK_UNREADABLE_TITLE);
        expect(root.textContent).toContain('not-a-seller');
    });

    it('a script address still says it cannot be a stall', () => {
        const { root } = paint({
            route: { kind: 'invalid', raw: 'ecash:p...', why: 'script-address' },
            overlay: { kind: 'idle' },
            tokens: new Map(),
            broadcast: BROADCAST,
        });
        expect(root.querySelector('[data-role="broadcast"]')).toBeNull();
        expect(root.textContent).toContain(copy.SCRIPT_ADDRESS_TITLE);
    });
});

const BROADCAST_NO_CONTROLS =
    'button, a, input, select, textarea, summary, details, label, [tabindex], [contenteditable], [role="button"]';

describe('a-broadcast-carries-no-controls', () => {
    /**
     * The overlay is watched, never used. A button, a link or a field is
     * a control a viewer cannot click, and the QR is the only path off
     * the frame — to the shop, never back into the overlay.
     */
    it('scans the quote card, which is the other rail on the same plate', () => {
        const { root } = paint(quoteCardView());
        expect(root.querySelector('[data-role="seller-price"]'), 'the card is there').not.toBeNull();
        expect(root.querySelectorAll(BROADCAST_NO_CONTROLS)).toHaveLength(0);
    });

    it('has no interactive element, and the QR is the shop without a query', () => {
        const before = window.location.href;
        window.history.replaceState(
            {},
            '',
            `${stallPath(ADDR)}?view=broadcast&bg=transparent`,
        );
        try {
            const { root } = paint(
                broadcastView({
                    broadcast: { ...BROADCAST, transparent: true },
                }),
            );
            expect(root.querySelectorAll(BROADCAST_NO_CONTROLS)).toHaveLength(0);
            expect(root.querySelector('[data-role="retry"]')).toBeNull();
            const qr = root.querySelector('svg.qr');
            expect(qr, 'the code is a qr node').not.toBeNull();
            expect(qr!.getAttribute('data-role')).toBe('qr');
            const shop = shopQrHref(ADDR);
            expect(shop).not.toContain('?');
            expect(qr!.querySelector('path')?.getAttribute('d')).toBe(qrPathOf(shop));
            const overlayUrl = `${location.origin}${location.pathname}${location.search}`;
            expect(overlayUrl).toContain('view=broadcast');
            expect(qr!.querySelector('path')?.getAttribute('d')).not.toBe(
                qrPathOf(overlayUrl),
            );
        } finally {
            window.history.replaceState({}, '', before);
        }
    });

    it('a pubkey-route overlay still QRs the address shop with no query', () => {
        const before = window.location.href;
        window.history.replaceState({}, '', `${stallPath(PK)}?view=broadcast`);
        try {
            const { root } = paint(broadcastView());
            expect(root.querySelectorAll(BROADCAST_NO_CONTROLS)).toHaveLength(0);
            expect(location.pathname).toBe(stallPath(PK));
            const shop = shopQrHref(ADDR);
            expect(shop).not.toContain('?');
            expect(shop).not.toContain(PK);
            const qr = root.querySelector('svg.qr');
            expect(qr, 'the code is a qr node').not.toBeNull();
            expect(qr!.querySelector('path')?.getAttribute('d')).toBe(qrPathOf(shop));
        } finally {
            window.history.replaceState({}, '', before);
        }
    });

    it('the broadcast module never reaches the parser', () => {
        const src = readFileSync(join(UI_DIR, 'broadcast.ts'), 'utf8');
        expect(src).not.toMatch(/\binnerHTML\b/);
        expect(src).not.toMatch(/\binsertAdjacentHTML\b/);
        expect(src).not.toMatch(/\bcssText\b/);
        expect(src).not.toMatch(/url\s*\(/);
    });
});

describe('a-broadcast-shows-the-shops-first-card', () => {
    /**
     * The card is the shop's own first card: shelves first, then the
     * same section order `paintOffers` walks. Token-id order alone would
     * show Tea here.
     */
    const teaOffer: StallOffer = {
        ...OFFER,
        outpoint: { txid: 'ef'.repeat(32), outIdx: 9 },
        tokenId: OTHER_TOKEN,
    };
    const two = (
        over: Partial<StallView> = {},
    ): StallView =>
        idlePubkey({
            fetch: { kind: 'offers', offers: [OFFER, teaOffer] },
            tokens: new Map([
                [TOKEN_ID, BEANS],
                [OTHER_TOKEN, TEA],
            ]),
            shelves: new Map([[TOKEN_ID, 'Morning roast']]),
            ...over,
        });

    it('the overlay names the same first card the shop does', () => {
        const shop = paint(two());
        const shopFirst = shop.root.querySelector('.item-n')?.textContent;
        expect(shopFirst).toBe('Roasted Beans');

        const { root } = paint(two({ broadcast: BROADCAST, broadcastState: 'live' }));
        expect(root.querySelector('.bc-nm')?.textContent).toBe(shopFirst);
        expect(root.querySelector('.bc-more')?.textContent).toBe(copy.broadcastMore(1));
    });
});

describe('broadcast-stock-is-omitted-without-decimals', () => {
    /**
     * `decimalsOf` defaults to 0 and `formatAtoms` at 0 prints atoms
     * verbatim. A token whose genesis has not landed must not say
     * "12 left" for one token. Same footgun as
     * `unknown-decimals-is-not-a-stock-count`.
     */
    it('prints no stock count when genesis decimals did not load', () => {
        const { root } = paint(
            idlePubkey({
                broadcast: BROADCAST,
                broadcastState: 'live',
                fetch: { kind: 'offers', offers: [OFFER] },
                tokens: new Map(),
            }),
        );
        expect(root.querySelector('[data-role="broadcast"]'), 'the overlay is up').not.toBeNull();
        expect(root.querySelector('.bc-item'), 'the card is shown').not.toBeNull();
        expect(root.textContent ?? '').not.toMatch(/\d[\d,]* left/);
        expect(root.querySelector('.bc-tk')?.textContent ?? '').not.toContain('left');
    });
});

describe('a-partial-on-the-overlay-still-says-from', () => {
    it('keeps PRICE_FROM when the take is smaller than the lot', () => {
        const { root } = paint(broadcastView());
        const from = root.querySelector('.bc-from');
        expect(from, 'a partial still says from').not.toBeNull();
        expect(from!.textContent).toBe(PRICE_FROM);
        expect(root.querySelector('[data-role="price"]')?.textContent).toBe('1,200');
    });
});

describe('a-full-lot-on-the-overlay-does-not-say-from', () => {
    it('omits PRICE_FROM when the take is the whole lot', () => {
        const full: StallOffer = { ...OFFER, askedAtoms: OFFER.atoms };
        const { root } = paint(
            broadcastView({ fetch: { kind: 'offers', offers: [full] } }),
        );
        expect(root.querySelector('.bc-from')).toBeNull();
        expect(root.textContent).not.toContain(PRICE_FROM);
        expect(root.querySelector('[data-role="price"]')?.textContent).toBe('1,200');
    });
});

describe('the-stream-skips-an-unbuyable-listing', () => {
    /**
     * The owner, 2026-09-24: the stream's carousel skips a listing nobody can
     * take, on the corner card and in the ticker, as the wall's Cycle does. A
     * card stands 8 s and a viewer can only scan it; an unbuyable card had no
     * figure and no road. `streamListings` is the one derivation, so the
     * cards, the rail and the turn all read the same list — and a listings
     * rail of only unbuyable ones is an empty rail (`broadcastRail`).
     */
    const STRANDED = 'ef'.repeat(32);
    const stranded: StallOffer = {
        ...OFFER,
        outpoint: { txid: 'fe'.repeat(32), outIdx: 3 },
        tokenId: STRANDED,
        atoms: 3n,
        askedAtoms: 10n,
        minAcceptedAtoms: 10n,
    };
    const tokens = new Map<string, TokenMeta>([
        [TOKEN_ID, BEANS],
        [STRANDED, { ...BEANS, tokenId: STRANDED, name: 'Stranded Pears', ticker: 'PEAR' }],
    ]);

    it('never puts an unbuyable listing on the card, at any cursor', () => {
        for (const cursor of [0, 1, 2]) {
            const { root } = paint(
                broadcastView({ fetch: { kind: 'offers', offers: [stranded, OFFER] }, tokens, broadcastCursor: cursor }),
            );
            expect(root.querySelector('.bc-nm')?.textContent, `cursor ${cursor}`).toBe('Roasted Beans');
            expect(root.textContent).not.toContain(UNBUYABLE_BADGE);
            expect(root.querySelector('[data-role="price"]')?.textContent).toBe('1,200');
        }
        expect(broadcastCards(broadcastView({ fetch: { kind: 'offers', offers: [stranded, OFFER] }, tokens })).map((c) => c.tokenId)).toEqual([
            TOKEN_ID,
        ]);
    });

    it('never runs an unbuyable listing on the ticker', () => {
        const { root } = paint(
            broadcastView({
                fetch: { kind: 'offers', offers: [stranded, OFFER] },
                tokens,
                broadcast: { preset: 'ticker', mode: 'fixed', transparent: false, cards: 'listings', side: 'right', edge: 'bottom' },
            }),
        );
        const names = [...root.querySelectorAll('.tk-it .tk-n')].map((n) => n.textContent);
        expect(names).toEqual(['Roasted Beans']);
        expect(root.textContent).not.toContain(UNBUYABLE_BADGE);
    });

    it('treats a listings rail of only unbuyable listings as empty', () => {
        // Alone on the listings rail: no card, no label, no price role — the
        // head carries the stall and the plate its code.
        const { root } = paint(broadcastView({ fetch: { kind: 'offers', offers: [stranded] }, tokens }));
        expect(root.querySelector('.bc-ext')).toBeNull();
        expect(root.querySelector('[data-role="price"]')).toBeNull();
        expect(root.textContent).not.toContain(UNBUYABLE_BADGE);
        expect(root.querySelector('[data-role="qr"]')).not.toBeNull();
        // Under `cards=all` with a quote, the stream is on the quotes and
        // does not turn back onto the empty rail.
        const all = broadcastView({
            fetch: { kind: 'offers', offers: [stranded] },
            tokens,
            prices: new Map([[TOKEN_ID, { code: 'xec', exponent: 2, amount: 500_000n }]]),
            broadcast: { ...BROADCAST, mode: 'fixed', cards: 'all' },
            broadcastRail: 'listings',
        });
        expect(broadcastRail(all)).toBe('quotes');
        expect(broadcastTurns(all)).toBe(false);
        expect(broadcastCards(all).map((c) => c.kind)).toEqual(['quote']);
    });

    /**
     * The critic's third and fourth passes (2026-09-24): with every listing
     * unbuyable the ticker painted an empty ribbon under "Listings" and the
     * corner card a head with nothing under it — a source that looked dead.
     * An overlay with no card over a book that has offers says why, about
     * the listings and never the stall ("nothing to buy" claimed a stall
     * whose quotes it did not carry), and "nothing listed yet" would be
     * false: they are listed. The same for a `cards=quotes` stream with no
     * payable quote — which falls back to the listings, and now labels them
     * so — and for a book of only tokens this page does not carry.
     */
    const tickerOf = (over: Partial<StallView>, cards: 'listings' | 'quotes' | 'all' = 'listings') =>
        paint(
            broadcastView({
                ...over,
                broadcast: { preset: 'ticker', mode: 'fixed', transparent: false, cards, side: 'right', edge: 'bottom' },
            } as Partial<StallView>),
        ).root;

    it('says no listing can be bought where a ribbon or a card of only unbuyable listings would stand', () => {
        const ticker = tickerOf({ fetch: { kind: 'offers', offers: [stranded] }, tokens });
        expect(ticker.querySelector('.tk-run'), 'no ribbon').toBeNull();
        expect(ticker.querySelector('.tk-clip .tk-empty')?.textContent).toBe(copy.BROADCAST_NO_LISTING_BUYABLE);
        expect(ticker.querySelector('[data-role="ticker-rail"]')?.textContent).toBe(copy.BROADCAST_TICKER_LISTINGS);
        expect(ticker.textContent).not.toContain(copy.BROADCAST_EMPTY);
        const card = paint(broadcastView({ fetch: { kind: 'offers', offers: [stranded] }, tokens })).root;
        expect(card.querySelector('.bc-empty')?.textContent).toBe(copy.BROADCAST_NO_LISTING_BUYABLE);
        // Not on a stall that has something to show, nor on the quotes rail.
        const buyable = paint(broadcastView({ fetch: { kind: 'offers', offers: [stranded, OFFER] }, tokens })).root;
        expect(buyable.textContent).not.toContain(copy.BROADCAST_NO_LISTING_BUYABLE);
        const quotes = paint(
            broadcastView({
                fetch: { kind: 'offers', offers: [stranded] },
                tokens,
                prices: new Map([[TOKEN_ID, { code: 'xec', exponent: 2, amount: 500_000n }]]),
                broadcast: { ...BROADCAST, mode: 'fixed', cards: 'all' },
            }),
        ).root;
        expect(quotes.textContent).not.toContain(copy.BROADCAST_NO_LISTING_BUYABLE);
    });

    it('says so on a quotes stream with no payable quote, under the listings label it falls back to', () => {
        // One quote, under the dust floor: not payable, so no quote card.
        const ticker = tickerOf(
            {
                fetch: { kind: 'offers', offers: [stranded] },
                tokens,
                prices: new Map([[TOKEN_ID, { code: 'xec', exponent: 2, amount: 100n }]]),
            },
            'quotes',
        );
        expect(ticker.querySelector('.tk-run'), 'no ribbon').toBeNull();
        expect(ticker.querySelector('.tk-clip .tk-empty')?.textContent).toBe(copy.BROADCAST_NO_LISTING_BUYABLE);
        expect(ticker.querySelector('[data-role="ticker-rail"]')?.textContent, 'the label names what is shown').toBe(
            copy.BROADCAST_TICKER_LISTINGS,
        );
        // And with a buyable listing, the fallback's items ride under the
        // listings label, not the quotes line.
        const fallback = tickerOf({ fetch: { kind: 'offers', offers: [stranded, OFFER] }, tokens }, 'quotes');
        expect(fallback.querySelectorAll('.tk-it').length).toBe(1);
        expect(fallback.querySelector('[data-role="ticker-rail"]')?.textContent).toBe(copy.BROADCAST_TICKER_LISTINGS);
    });

    it('says the withheld sentence over a book that mixes withheld and unbuyable listings', () => {
        // The critic's fifth pass (2026-09-24): a withheld listing may be
        // buyable, so "no listing can be bought" is a claim about goods this
        // page never read. Any withheld offer takes the withheld sentence.
        const withheld = { ...OFFER, tokenId: FIRMA_ID, outpoint: { txid: OUTPOINT.txid, outIdx: 7 } };
        const mixed = new Map([...tokens, [FIRMA_ID, FIRMA_META]]);
        const ticker = tickerOf({ fetch: { kind: 'offers', offers: [stranded, withheld] }, tokens: mixed });
        expect(ticker.querySelector('.tk-run')).toBeNull();
        expect(ticker.querySelector('.tk-clip .tk-empty')?.textContent).toBe(copy.BROADCAST_NO_LISTING_CARRIED);
        const card = paint(broadcastView({ fetch: { kind: 'offers', offers: [stranded, withheld] }, tokens: mixed })).root;
        expect(card.querySelector('.bc-empty')?.textContent).toBe(copy.BROADCAST_NO_LISTING_CARRIED);
        expect(card.textContent).not.toContain(copy.BROADCAST_NO_LISTING_BUYABLE);
    });

    it('says nothing listed here is shown over a book of only tokens this page does not carry', () => {
        const withheld = { ...OFFER, tokenId: FIRMA_ID, outpoint: { txid: OUTPOINT.txid, outIdx: 7 } };
        const firmaTokens = new Map([[FIRMA_ID, FIRMA_META]]);
        const ticker = tickerOf({ fetch: { kind: 'offers', offers: [withheld] }, tokens: firmaTokens });
        expect(ticker.querySelector('.tk-run')).toBeNull();
        expect(ticker.querySelector('.tk-clip .tk-empty')?.textContent).toBe(copy.BROADCAST_NO_LISTING_CARRIED);
        expect(ticker.textContent).not.toContain('FIRMA');
        const card = paint(broadcastView({ fetch: { kind: 'offers', offers: [withheld] }, tokens: firmaTokens })).root;
        expect(card.querySelector('.bc-empty')?.textContent).toBe(copy.BROADCAST_NO_LISTING_CARRIED);
    });
});

describe('a-broadcast-never-prints-our-failure', () => {
    /**
     * Our failure is never the seller's shop, in the one place a viewer
     * cannot click retry. Empty is the seller's fact and may speak;
     * unreachable is ours and must not.
     */
    function assertSilentFailure(root: HTMLElement): void {
        const text = root.textContent ?? '';
        expect(text).not.toContain(UNREACHABLE_BODY);
        expect(text).not.toContain(UNREADABLE_BODY);
        expect(text).not.toContain(TRY_AGAIN);
        expect(text).not.toContain(OPENING_BODY);
        expect(text).not.toContain(SETTINGS_UNREADABLE);
        expect(root.querySelector('.hosts')).toBeNull();
        expect(root.querySelector('[data-role="broadcast"]')).not.toBeNull();
    }

    it('the unreachable copy is absent on unreachable, and the empty line is only on empty', () => {
        const unreachable = paint(
            idlePubkey({
                broadcast: BROADCAST,
                fetch: {
                    kind: 'unreachable',
                    triedAtMs: 0,
                    hosts: [{ host: 'chronik-native1.fabien.cash', result: 'timeout' }],
                },
            }),
        );
        assertSilentFailure(unreachable.root);
        expect(unreachable.root.textContent).not.toContain(copy.BROADCAST_EMPTY);

        const empty = paint(idlePubkey({ broadcast: BROADCAST, fetch: { kind: 'empty' } }));
        expect(empty.root.textContent).toContain(copy.BROADCAST_EMPTY);
        expect(empty.root.textContent).not.toContain(UNREACHABLE_BODY);
        expect(empty.root.querySelector('.hosts')).toBeNull();
        expect(empty.root.textContent).not.toContain(TRY_AGAIN);

        const plugin = paint(
            idlePubkey({
                broadcast: BROADCAST,
                fetch: {
                    kind: 'plugin-missing',
                    triedAtMs: 0,
                    hosts: [{ host: 'chronik-native1.fabien.cash', result: 'plugin-missing' }],
                },
            }),
        );
        assertSilentFailure(plugin.root);
        expect(plugin.root.textContent).not.toContain(copy.BROADCAST_EMPTY);

        const unreadable = paint(
            idlePubkey({
                broadcast: BROADCAST,
                fetch: { kind: 'unreadable', triedAtMs: 0, returned: 3 },
            }),
        );
        assertSilentFailure(unreadable.root);
        expect(unreadable.root.textContent).not.toContain(copy.BROADCAST_EMPTY);
    });
});

describe('a-carousel-step-is-not-a-price-change', () => {
    /**
     * Two motions, two meanings. A carousel step fades the card in.
     * A price pulse fires only when the shown asked amount moved.
     */
    it('a step fades the card and does not pulse the price', () => {
        const { root } = paint(broadcastView({ broadcastStepped: true }));
        expect(root.querySelector('.bc-ext')?.classList.contains('in')).toBe(true);
        expect(root.querySelector('[data-role="price"]')?.classList.contains('pulse')).toBe(
            false,
        );
    });

    it('a price move pulses the figure and does not fade the card', () => {
        const { root } = paint(broadcastView({ broadcastPulse: true }));
        expect(root.querySelector('[data-role="price"]')?.classList.contains('pulse')).toBe(
            true,
        );
        expect(root.querySelector('.bc-ext')?.classList.contains('in')).toBe(false);
    });
});

describe('a-resting-card-mounts-no-price', () => {
    /**
     * Rail mode shows the name alone for three seconds of every eight.
     * Mounting the card and hiding it with `display: none` left a
     * `[data-role="price"]` with no box — the shape the covered-amount
     * rule exists to refuse. Rest does not mount `.bc-ext` at all, as the
     * rail preset already does.
     */
    it('mounts no card and no price on rest, and still mounts both when live', () => {
        const rest = paint(broadcastView({ broadcastState: 'rest' })).root;
        expect(rest.querySelector('[data-role="broadcast"]')?.getAttribute('data-state')).toBe(
            'rest',
        );
        expect(rest.querySelector('.bc-ext'), 'rest mounts no card').toBeNull();
        expect(rest.querySelector('[data-role="price"]'), 'rest mounts no price').toBeNull();

        const live = paint(broadcastView({ broadcastState: 'live' })).root;
        expect(live.querySelector('.bc-ext'), 'live still mounts the card').not.toBeNull();
        expect(
            live.querySelector('[data-role="price"]'),
            'live still mounts the price',
        ).not.toBeNull();
    });

    // The quote card is the same slot wearing the other rail's figure, so the
    // rule is the same one: a resting overlay mounts no money at all.
    it('mounts no quote figure on rest either', () => {
        const rest = paint(quoteCardView({ broadcastState: 'rest' })).root;
        expect(rest.querySelector('.bc-ext'), 'rest mounts no card').toBeNull();
        expect(
            rest.querySelector('[data-role="seller-price"]'),
            'rest mounts no quote',
        ).toBeNull();

        const live = paint(quoteCardView()).root;
        expect(
            live.querySelector('[data-role="seller-price"]'),
            'live still mounts the quote',
        ).not.toBeNull();
    });
});

/** A USD quote on the listed token, and the overlay switched to the quotes. */
const USD_QUOTE = { code: 'usd', exponent: 2, amount: 500n } as const;

function quoteCardView(over: Partial<StallView> = {}): StallView {
    return broadcastView({
        broadcast: { ...BROADCAST, mode: 'fixed', cards: 'quotes', side: 'right', edge: 'bottom' },
        prices: new Map([[TOKEN_ID, USD_QUOTE]]),
        ...over,
    });
}

describe('a-quote-card-carries-the-landing-link-not-a-wallet-uri', () => {
    /**
     * The code on a quote card opens **this page at that item**, never a
     * wallet. A raw BIP21 would drop whoever scanned it into a wallet holding
     * an amount and a hex memo nobody explained to them; the landing link
     * opens the page that explains it, with the Pay control on it, and carries
     * no amount to go stale.
     *
     * Read from a location that carries the broadcast params, because the base
     * is origin + pathname with the **search dropped**: the share link keeps
     * the search, and keeping it here would encode `…&cards=quotes?pay=…` —
     * a code that opens the overlay it was scanned from.
     */
    it('encodes this page at the item, with no ecash: and no amount', () => {
        const before = window.location.href;
        window.history.replaceState(
            {},
            '',
            `${stallPath(ADDR)}?view=broadcast&cards=quotes&mode=fixed`,
        );
        try {
            const { root } = paint(quoteCardView());
            const landing = payLandingUrl(stallBaseUrl(), TOKEN_ID);
            expect(landing).toBeDefined();
            expect(landing!.startsWith(`${location.origin}${stallPath(ADDR)}?pay=`)).toBe(
                true,
            );
            expect(landing).not.toContain('ecash:');
            expect(landing).not.toContain('amount=');
            expect(landing).not.toContain('view=broadcast');
            expect(landing).not.toContain('cards=quotes');

            const qr = root.querySelector('svg.qr');
            expect(qr, 'the card still carries one code').not.toBeNull();
            expect(qr!.getAttribute('data-role')).toBe('qr');
            expect(qr!.querySelector('path')?.getAttribute('d')).toBe(qrPathOf(landing!));
            // One code, not two: the landing link replaces the stall link
            // while the card is up.
            expect(root.querySelectorAll('svg.qr')).toHaveLength(1);
            expect(qr!.querySelector('path')?.getAttribute('d')).not.toBe(
                qrPathOf(shopQrHref(ADDR)),
            );
        } finally {
            window.history.replaceState({}, '', before);
        }
    });

    it('a listings card still QRs the stall itself', () => {
        const { root } = paint(broadcastView());
        const qr = root.querySelector('svg.qr');
        expect(qr!.querySelector('path')?.getAttribute('d')).toBe(
            qrPathOf(shopQrHref(ADDR)),
        );
    });
});

describe('a-quote-card-mounts-no-price-node', () => {
    /**
     * `[data-role="price"]` is the covenant's own asked amount everywhere but
     * the pay sheet, and a quote is not that money. One card, one kind: the
     * figure sits under `seller-price`, in the seller's own unit, and nothing
     * on the card is the Agora figure.
     */
    it('paints the quote under seller-price and no price node at all', () => {
        const { root } = paint(quoteCardView());
        const card = root.querySelector('.bc-ext') as HTMLElement;
        expect(card, 'the card is up').not.toBeNull();
        expect(root.querySelector('[data-role="price"]')).toBeNull();
        const figure = root.querySelector('[data-role="seller-price"]');
        expect(figure?.textContent).toBe('$5.00');
        expect(card.textContent).toContain(copy.SELLER_QUOTE_CHIP);
        expect(card.textContent).toContain(copy.BROADCAST_QUOTE_LINE);
        expect(root.querySelector('.bc-nm')?.textContent).toBe(BEANS.name);
        // The covenant's figure is on the same book and must not ride along.
        expect(card.textContent).not.toContain('1,200');
        expect(card.textContent).not.toContain(PRICE_FROM);
    });

    it('an xec quote is the seller’s own unit, ungrouped by no rate', () => {
        const { root } = paint(
            quoteCardView({
                prices: new Map([[TOKEN_ID, { code: 'xec', exponent: 2, amount: 500_000n }]]),
            }),
        );
        expect(root.querySelector('[data-role="seller-price"]')?.textContent).toBe(
            `5,000.00 ${copy.XEC}`,
        );
    });
});

describe('a-quote-card-never-carries-a-rate', () => {
    /**
     * No rate, no converted figure, no "as of": a permanent record read
     * through a live feed would print a different price every hour under a
     * number nobody signed, and a stream has nobody to press refresh. The page
     * the code opens does the conversion, at the moment of the scan.
     */
    it('shows no rate, no fiat glance and no derived XEC, even holding a rate', () => {
        const { root } = paint(
            quoteCardView({ fiatCode: 'usd', fiatRate: scaleRate(0.00002) }),
        );
        const card = root.querySelector('.bc-ext') as HTMLElement;
        expect(root.querySelector('[data-role="rate"]')).toBeNull();
        expect(root.querySelector('[data-role="fiat"]')).toBeNull();
        expect(card.textContent).not.toContain('≈');
        expect(card.textContent).not.toMatch(/as of/i);
        expect(card.textContent).not.toContain(copy.XEC);
        expect(card.textContent).toBe(
            `${BEANS.name}${copy.SELLER_QUOTE_CHIP}$5.00${copy.BROADCAST_QUOTE_LINE}`,
        );
    });
});

describe('an-nft-never-gets-a-quote-card', () => {
    /**
     * A quote is per whole token and an NFT is one of one, so the pay set is
     * `isPriceable` and affirmative: metadata that never arrived answers
     * `unsorted`, and a card built from that would print a figure about a row
     * this page could not read.
     */
    it('drops an NFT quote and falls back to the listing card', () => {
        const nft: TokenMeta = {
            tokenId: OTHER_TOKEN,
            name: 'Pixel #1',
            ticker: 'PIX',
            decimals: 0,
            tokenType: { protocol: 'SLP', type: 'SLP_TOKEN_TYPE_NFT1_CHILD' },
        };
        const { root } = paint(
            quoteCardView({
                tokens: new Map([
                    [TOKEN_ID, BEANS],
                    [OTHER_TOKEN, nft],
                ]),
                prices: new Map([[OTHER_TOKEN, USD_QUOTE]]),
            }),
        );
        expect(root.querySelector('[data-role="seller-price"]')).toBeNull();
        expect(root.querySelector('[data-role="price"]')).not.toBeNull();
    });

    it('drops a quote whose genesis never arrived', () => {
        const { root } = paint(
            quoteCardView({
                tokens: new Map([[TOKEN_ID, BEANS]]),
                prices: new Map([[OTHER_TOKEN, USD_QUOTE]]),
            }),
        );
        expect(root.querySelector('[data-role="seller-price"]')).toBeNull();
    });
});

describe('a-sub-dust-xec-quote-is-not-a-card', () => {
    /**
     * Under `DUST_SATS` the network will not relay the output, so the code on
     * that card opens a page that can compose nothing. An XEC quote is decided
     * here — no rate is involved — while a USD one cannot be, so it is shown
     * and the landing page says what it finds.
     */
    it('drops an xec quote under the floor and keeps one at it', () => {
        const under = paint(
            quoteCardView({
                prices: new Map([[TOKEN_ID, { code: 'xec', exponent: 2, amount: 500n }]]),
            }),
        ).root;
        expect(satsForQuote({ code: 'xec', exponent: 2, amount: 500n }, 1n, undefined)).toBe(
            500n,
        );
        expect(under.querySelector('[data-role="seller-price"]')).toBeNull();
        expect(under.querySelector('[data-role="price"]'), 'the listings stand in').not.toBeNull();

        const at = paint(
            quoteCardView({
                prices: new Map([[TOKEN_ID, { code: 'xec', exponent: 2, amount: 546n }]]),
            }),
        ).root;
        expect(at.querySelector('[data-role="seller-price"]')?.textContent).toBe(
            `5.46 ${copy.XEC}`,
        );
    });
});

describe('an-empty-quote-set-shows-the-listings', () => {
    /**
     * `cards=quotes` over a stall with nothing this page can quote is the shop
     * it already was — the head plate unchanged and not one word about it. A
     * failure printed on a stream reads as the seller's own shop being down,
     * and this is not even our failure.
     */
    it('paints the listing card and prints nothing about the switch', () => {
        const { root } = paint(quoteCardView({ prices: new Map() }));
        expect(root.querySelector('[data-role="price"]')).not.toBeNull();
        expect(root.querySelector('[data-role="seller-price"]')).toBeNull();
        expect(root.querySelector('.bc-nm')?.textContent).toBe(BEANS.name);
        expect(root.textContent).not.toMatch(/quote/i);
    });

    it('an unpriced stall with no listings is still the empty screen', () => {
        const { root } = paint(
            quoteCardView({ fetch: { kind: 'empty' }, prices: new Map() }),
        );
        expect(root.querySelector('.bc-ext')).toBeNull();
        expect(root.textContent).toContain(copy.BROADCAST_EMPTY);
    });

    // A quote needs no covenant: a stall with nothing listed and one quote is
    // the price-tag case this rail exists for, and the overlay follows the pay
    // surface rather than hiding it behind a listing. The book's own empty
    // line goes away with the card up — "nothing listed yet" over something a
    // viewer can pay for reads as a contradiction.
    it('paints a quote card over a stall with nothing listed', () => {
        const { root } = paint(quoteCardView({ fetch: { kind: 'empty' } }));
        expect(root.querySelector('[data-role="seller-price"]')?.textContent).toBe('$5.00');
        expect(root.textContent).not.toContain(copy.BROADCAST_EMPTY);
    });

    /**
     * The critic's fifth pass (2026-09-24): in `mode=rail` the card rests
     * unmounted, and the empty line was gated on the MOUNTED card — so a
     * stall with nothing listed and one payable quote said "nothing listed
     * yet" at every rest, alternating with the quote card it contradicts.
     * The list decides (`broadcastCards`), not the mount.
     */
    it('says nothing about an empty book at rest when a quote card is what the rail shows', () => {
        const rail = { ...BROADCAST, mode: 'rail' as const, cards: 'quotes' as const };
        for (const broadcastState of ['rest', 'live'] as const) {
            const { root } = paint(quoteCardView({ fetch: { kind: 'empty' }, broadcast: rail, broadcastState }));
            expect(root.textContent, broadcastState).not.toContain(copy.BROADCAST_EMPTY);
            expect(root.querySelector('.bc-empty'), broadcastState).toBeNull();
        }
        // …and says it at rest where the list is empty.
        const none = paint(
            quoteCardView({ fetch: { kind: 'empty' }, prices: new Map(), broadcast: rail, broadcastState: 'rest' }),
        ).root;
        expect(none.querySelector('.bc-empty')?.textContent).toBe(copy.BROADCAST_EMPTY);
    });
});

describe('a-long-figure-on-the-overlay-steps-down-before-it-spills', () => {
    /**
     * Overlay plate is 216px of content (252 − 2×18). The figure is 39px
     * tabular bold in the look's `--s-font`, and `from` + `XEC` ride the
     * same nowrap row at 22px. Cut points were measured in Chrome at
     * 1920×1080 against that row, not guessed; Neo's mono is the widest.
     * `from` still counts as two characters (`priceTier`'s shape); the
     * overlay's own ceilings absorb that `from` is 22px here, not the
     * shop's 10.5px tag. `100,000,000` with `from` is past every look.
     */
    const MODERN = decodeTheme(DEFAULT_THEME_ID).overlayTierCeilings;
    const NEO = decodeTheme(NEO_CITY_THEME_ID).overlayTierCeilings;
    const RURAL = decodeTheme(RURAL_THEME_ID).overlayTierCeilings;
    const longOffer = (over: Partial<StallOffer> = {}): StallOffer => ({
        ...OFFER,
        askedSats: 10_000_000_000n,
        ...over,
    });

    it('walks the overlay ladder per look, and from 100,000,000 is tier 3 on every look', () => {
        // Everyday partial: 39px + from + XEC is 222px on Modern/Neo, 216px
        // on the plate — one step down. Rural's serif still seats it.
        expect(priceTier('1,200', true, MODERN)).toBe(1);
        expect(priceTier('1,200', true, NEO)).toBe(1);
        expect(priceTier('1,200', true, RURAL)).toBe(0);
        expect(priceTier('1,200', false, MODERN)).toBe(0);
        expect(priceTier('1,200', false, NEO)).toBe(0);
        expect(priceTier('1,200', false, RURAL)).toBe(0);
        expect(priceTier('100,000,000', true, MODERN)).toBe(3);
        expect(priceTier('100,000,000', true, NEO)).toBe(3);
        expect(priceTier('100,000,000', true, RURAL)).toBe(3);
        expect(priceTier('100,000,000', false, RURAL)).toBe(2);
    });

    it('stamps data-tier on the price row, and only when earned', () => {
        // Everyday 1,200 with from: Modern/Neo earn a step; Rural does not.
        const everyday = (theme: ReturnType<typeof decodeTheme>) =>
            paint(
                broadcastView({
                    recordTheme: theme,
                    broadcastState: 'live',
                }),
            ).root.querySelector('.bc-p');
        expect(everyday(decodeTheme(DEFAULT_THEME_ID))?.getAttribute('data-tier')).toBe('1');
        expect(everyday(decodeTheme(NEO_CITY_THEME_ID))?.getAttribute('data-tier')).toBe('1');
        expect(everyday(decodeTheme(RURAL_THEME_ID))?.hasAttribute('data-tier')).toBe(false);

        const wholeLot = paint(
            broadcastView({
                broadcastState: 'live',
                fetch: { kind: 'offers', offers: [{ ...OFFER, askedAtoms: OFFER.atoms }] },
            }),
        ).root.querySelector('.bc-p');
        expect(wholeLot?.hasAttribute('data-tier')).toBe(false);

        for (const id of [DEFAULT_THEME_ID, NEO_CITY_THEME_ID, RURAL_THEME_ID]) {
            const { root } = paint(
                broadcastView({
                    recordTheme: decodeTheme(id),
                    broadcastState: 'live',
                    fetch: { kind: 'offers', offers: [longOffer()] },
                }),
            );
            expect(
                root.querySelector('.bc-p')?.getAttribute('data-tier'),
                `look ${id} stamps tier 3 on from 100,000,000`,
            ).toBe('3');
        }

        const noFromLong = paint(
            broadcastView({
                recordTheme: decodeTheme(RURAL_THEME_ID),
                broadcastState: 'live',
                fetch: { kind: 'offers', offers: [longOffer({ askedAtoms: OFFER.atoms })] },
            }),
        ).root.querySelector('.bc-p');
        expect(noFromLong?.getAttribute('data-tier')).toBe('2');
    });

    it('broadcast.css sizes the three steps and the figure at tier 3 does not wrap', () => {
        const css = readFileSync(join(UI_DIR, 'broadcast.css'), 'utf8').replace(
            /\/\*[\s\S]*?\*\//g,
            '',
        );
        const rules = [...css.matchAll(/([^{}]+)\{([^}]*)\}/g)];
        const sized = (tier: string, px: string): boolean =>
            rules.some(
                ([, selector, body]) =>
                    selector!.includes(`[data-tier='${tier}']`) &&
                    selector!.includes("[data-role='price']") &&
                    body!.includes(`font-size: ${px}`),
            );
        expect(sized('1', '31px'), 'tier 1 is 31px').toBe(true);
        expect(sized('2', '24px'), 'tier 2 is 24px').toBe(true);
        expect(sized('3', '24px'), 'tier 3 is 24px').toBe(true);
        const figureNowrap = rules.some(
            ([, selector, body]) =>
                selector!.includes("[data-tier='3']") &&
                selector!.includes("[data-role='price']") &&
                /white-space:\s*nowrap/.test(body!),
        );
        expect(figureNowrap, 'the figure at tier 3 keeps nowrap').toBe(true);
        const rowWraps = rules.some(
            ([, selector, body]) =>
                selector!.includes("[data-tier='3']") &&
                selector!.includes('.bc-p') &&
                /flex-wrap:\s*wrap/.test(body!),
        );
        expect(rowWraps, 'tier 3 splits from+XEC onto their own line').toBe(true);
    });
});

describe('a-look-is-painted-from-its-row', () => {
    /**
     * The look a paint wears is the object on the view, never a second table
     * keyed by its id: the sheet class, both price ladders and the name a
     * screen reads back all ride the row. So a look whose id no table ships,
     * handed in as an object, is painted as itself — the seam a harness hands
     * a look through — and an id with no row still decodes to the default's
     * row whole, so nothing a production path produces moves.
     *
     * The ladders are tight enough that every site tiers `1,200` / `$5.00`
     * differently from Modern: the listing head, the quote head, and both
     * cards on the stream overlay.
     */
    const ROW: DecodedTheme = {
        ...decodeTheme(DEFAULT_THEME_ID),
        id: 0xfd,
        known: true,
        sheetClass: 't-x',
        label: 'Test look',
        tierCeilings: [2, 3, 4],
        overlayTierCeilings: [2, 3, 4],
    };
    const UNKNOWN = decodeTheme(0xfe);
    const quoteCards = { ...BROADCAST, cards: 'quotes', side: 'right', edge: 'bottom' } as const;
    const studioLook = (theme: DecodedTheme): string | null | undefined =>
        paint(idlePubkey({ fetch: { kind: 'empty' }, panel: 'studio', recordTheme: theme }))
            .root.querySelector('[data-role="studio-look-row"]')
            ?.children[1]?.textContent;
    const summary = (theme: DecodedTheme): string | null | undefined =>
        paint(
            quoteView({ recordTheme: theme, panel: 'studio', overlay: { kind: 'publish-name' } }),
        ).root.querySelector('[data-role="publish-summary"]')?.textContent;

    it('paints its own class, its own ladders and its own name', () => {
        const shop = paint(offersView([OFFER], undefined, { recordTheme: ROW })).root;
        const stall = shop.querySelector('.stall')!;
        expect(stall.classList.contains('t-x')).toBe(true);
        expect([...stall.classList].filter((c) => c.startsWith('t-'))).toEqual(['t-x']);
        // `from 1,200` is seven characters: past this row's last ceiling.
        expect(shop.querySelector('.item-head')?.getAttribute('data-price-tier')).toBe('3');
        const quote = paint(payView({ recordTheme: ROW })).root;
        expect(
            quote.querySelector('[data-role="pay-row"] .item-head')?.getAttribute('data-price-tier'),
        ).toBe('3');
        const card = paint(broadcastView({ recordTheme: ROW })).root;
        expect(card.querySelector('.stall')?.classList.contains('t-x')).toBe(true);
        expect(card.querySelector('.bc-p')?.getAttribute('data-tier')).toBe('3');
        const quoteCard = paint(
            quoteView({ recordTheme: ROW, broadcast: quoteCards, broadcastState: 'live' }),
        ).root;
        expect(quoteCard.querySelector('.bc-q-item .bc-p')?.getAttribute('data-tier')).toBe('3');
        expect(studioLook(ROW)).toBe('Test look');
        expect(summary(ROW)).toContain('Test look');
    });

    it('an id with no row still paints Modern, and names its number', () => {
        const shop = paint(offersView([OFFER], undefined, { recordTheme: UNKNOWN })).root;
        expect([...shop.querySelector('.stall')!.classList].filter((c) => c.startsWith('t-'))).toEqual([
            't-modern',
        ]);
        expect(shop.querySelector('.item-head')?.hasAttribute('data-price-tier')).toBe(false);
        expect(
            paint(payView({ recordTheme: UNKNOWN }))
                .root.querySelector('[data-role="pay-row"] .item-head')
                ?.getAttribute('data-price-tier'),
        ).toBe('1');
        expect(
            paint(broadcastView({ recordTheme: UNKNOWN })).root.querySelector('.bc-p')?.getAttribute('data-tier'),
        ).toBe('1');
        expect(
            paint(quoteView({ recordTheme: UNKNOWN, broadcast: quoteCards, broadcastState: 'live' }))
                .root.querySelector('.bc-q-item .bc-p')
                ?.hasAttribute('data-tier'),
        ).toBe(false);
        // The default's label would name a look the seller never chose: the
        // record's own number stands, on both screens that read a look back.
        expect(studioLook(UNKNOWN)).toBe('254');
        expect(summary(UNKNOWN)).toContain('254');
        expect(summary(UNKNOWN)).not.toContain('Modern');
    });
});

describe('the-door-and-the-studio-link-to-the-stream-guide', () => {
    it('the door carries one plain link to /stream, named for what it opens', () => {
        const { root } = paint({ route: { kind: 'home' }, overlay: { kind: 'idle' }, tokens: new Map() });
        const link = root.querySelector('[data-role="door-stream-link"]');
        expect(link?.tagName).toBe('A');
        expect(link?.getAttribute('href')).toBe('/stream');
        expect(link?.textContent).toBe(HOME_STREAM_LINK);
        // Two roads to the same page since round 16: the site bar's short word
        // and the tile's full name, which is the one that carries the role.
        // Neither is a control on the door's paste path.
        expect(link?.closest('[data-role="door-tile"]')).not.toBeNull();
        expect(root.querySelectorAll('a[href="/stream"]')).toHaveLength(2);
    });
});

describe('the-visitor-has-no-currency-control-and-the-glance-is-usd', () => {
    /**
     * One currency above the table (CLAUDE §8). `FIAT_CURRENCIES` is untouched
     * — six assertions rest on it and the `symbolAfter` rule has to survive a
     * re-widening — but nothing paints a picker, so a visitor cannot put the
     * glance into a currency the seller's own figure was never written in.
     *
     * The handler is still passed in here on purpose: "not painted" has to mean
     * the footer declines to paint it, not that the test forgot to wire it.
     */
    it('paints no picker even when a change handler is supplied', () => {
        const root = document.createElement('div');
        renderStall(root, offersView([OFFER], new Map([[TOKEN_ID, BEANS]]), {
            fiatCode: 'usd',
            fiatRate: scaleRate(0.00003),
            overlay: { kind: 'item', tokenId: TOKEN_ID, rail: 'listings' },
        }), { ...handlers(), onChangeFiat: vi.fn() });
        expect(root.querySelector('[data-role="fiat-picker"]')).toBeNull();
        expect(root.textContent).not.toContain('Show prices in');
        // The glance itself stays: it is the covenant's own asked amount,
        // converted for a look, and it is not the seller's figure.
        expect(root.querySelector('[data-role="fiat"]')?.textContent).toBe('$0.04');
    });

    it('paints no picker on the waiting screens either', () => {
        for (const route of [
            { kind: 'unresolvable' as const, address: ADDR },
            { kind: 'unresolved' as const, address: ADDR },
            { kind: 'home' as const },
        ]) {
            const root = document.createElement('div');
            renderStall(
                root,
                { route, overlay: { kind: 'idle' }, tokens: new Map() },
                { ...handlers(), onChangeFiat: vi.fn() },
            );
            expect(root.querySelector('[data-role="fiat-picker"]'), route.kind).toBeNull();
        }
    });
});

describe('an-agora-row-never-carries-the-sellers-quote', () => {
    /**
     * Two rails, two figures, and never both on one row. An Agora row's price
     * is what its covenant asks; the seller's quote is a different number for
     * a different transaction, and a row carrying both would be two prices for
     * one thing with nothing on screen saying which one binds.
     *
     * The quote now paints — in its own section, under its own role — so these
     * assertions are scoped to the surfaces that must never carry it: the
     * offer row, the disclosure the row opens, the empty screen's own message,
     * the Activity panel and the stream overlay. The section below them is a
     * different surface and has its own tests.
     */
    const PRICE = { code: 'usd', exponent: 2, amount: 1250n } as const;
    const priced = (over: Partial<StallView> = {}) =>
        offersView([OFFER], new Map([[TOKEN_ID, BEANS]]), {
            prices: new Map([[TOKEN_ID, PRICE]]),
            descriptions: new Map([[TOKEN_ID, 'Roasted weekly.']]),
            ...over,
        });

    it('keeps the quote off the offer row and off the disclosure it opens', () => {
        const shop = paint(priced()).root;
        const row = shop.querySelector('.item') as HTMLElement;
        expect(row.querySelector('[data-role="seller-price"]')).toBeNull();
        expect(row.textContent).not.toContain('12.50');

        const opened = paint(priced({ overlay: { kind: 'item', tokenId: TOKEN_ID, rail: 'listings' } })).root;
        const detail = opened.querySelector('[data-role="item-face"]') as HTMLElement;
        expect(detail).not.toBeNull();
        expect(detail.querySelector('[data-role="seller-price"]')).toBeNull();
        expect(detail.textContent).not.toContain('12.50');
    });

    it('keeps it out of the empty screen’s message and off the Activity panel', () => {
        const empty = paint(priced({ fetch: { kind: 'empty' } })).root;
        const message = empty.querySelector('.sparse-empty') as HTMLElement;
        expect(message).not.toBeNull();
        expect(message.querySelector('[data-role="seller-price"]')).toBeNull();
        expect(message.textContent).not.toContain('12.50');

        const activity = paint(priced({ panel: 'activity' })).root;
        expect(activity.querySelector('[data-role="seller-price"]')).toBeNull();
        expect(activity.textContent).not.toContain('12.50');
    });

    // The overlay's own default: `cards=listings` is what a link with no
    // switch parses to, and a listings card carries the covenant's figure
    // alone however many quotes the stall has published.
    it('shows none on the broadcast overlay', () => {
        const { root } = paint(
            priced({
                broadcast: {
                    preset: 'corner',
                    mode: 'fixed',
                    transparent: false,
                    cards: 'listings', side: 'right', edge: 'bottom',
                },
            }),
        );
        expect(root.querySelector('[data-role="seller-price"]')).toBeNull();
        expect(root.textContent).not.toContain('12.50');
    });

    it('leaves the covenant’s own asked amount exactly where it was', () => {
        const { root } = paint(priced());
        const row = root.querySelector('.item') as HTMLElement;
        expect(row.querySelector('[data-role="price"]')?.textContent).toBe('1,200');
    });
});

describe('an-emptied-price-field-takes-the-quote-off-and-says-so', () => {
    /**
     * The road off the Quotes rail: over a published, editable quote, an
     * emptied price field publishes the words without a figure. The encoder
     * already did that; nothing on the sheet said so, and the owner concluded
     * a quoted item could not be removed (2026-09-07). One `fine` line, only
     * while the field is empty and the record still has words — the bare
     * tombstone has its own lede, and removal mode restates the price.
     */
    const sheet = (over: Partial<StallView> = {}) =>
        paint(
            idlePubkey({
                fetch: { kind: 'offers', offers: [OFFER] },
                tokens: new Map([[TOKEN_ID, BEANS]]),
                overlay: { kind: 'describe' },
                stallName: 'Riverside Goods',
                prices: new Map([[TOKEN_ID, { code: 'usd', exponent: 2, amount: 1250n }]]),
                ...over,
            }),
        );
    const line = (root: HTMLElement) =>
        root.querySelector('[data-role="describe-price-cleared"]') as HTMLElement;
    const clear = (root: HTMLElement, value = '') => {
        const amount = root.querySelector('[data-role="describe-price"]') as HTMLInputElement;
        amount.value = value;
        amount.dispatchEvent(new Event('input'));
    };

    it('says so over a quote with words, and the record carries no price', () => {
        const { root } = sheet({ descriptions: new Map([[TOKEN_ID, 'Roasted weekly.']]) });
        expect(line(root).hidden, 'silent while the published figure stands').toBe(true);
        clear(root);
        expect(line(root).hidden).toBe(false);
        expect(line(root).textContent).toBe(copy.DESC_PRICE_CLEARED);
        expect(root.querySelector('[data-role="describe-hex"]')?.textContent).toBe(
            encodeDescriptionHex(TOKEN_ID, 'Roasted weekly.'),
        );
        expect(copy.SUMMARY_QUOTE.length).toBeGreaterThan(0);
        expect(root.querySelector('[data-role="describe-summary"]')?.textContent).not.toContain(
            copy.SUMMARY_QUOTE,
        );
        clear(root, '9.99');
        expect(line(root).hidden, 'a retyped figure is a quote again').toBe(true);
    });

    it('yields to the clear-everything lede when nothing else is left', () => {
        const { root } = sheet();
        clear(root);
        expect(line(root).hidden).toBe(true);
        expect(root.textContent).toContain(copy.DESC_CLEAR_ALL_LEDE);
    });

    it('is silent in removal mode, which restates the price', () => {
        const { root } = sheet({ descriptions: new Map([[TOKEN_ID, 'Roasted weekly.']]) });
        (root.querySelector('[data-role="describe-remove"]') as HTMLButtonElement).click();
        expect(line(root).hidden).toBe(true);
        expect(root.textContent).toContain(copy.DESC_REMOVE_LEDE);
    });
});

describe('the-editor-shows-the-sellers-price-back-under-its-own-role', () => {
    /**
     * Its own role, never `fiat`. The fiat node is a conversion of the
     * covenant's asked amount; this is a figure the seller wrote and signed,
     * and nothing converts it (CLAUDE §8). Two different things must not share
     * a selector, least of all one the probe measures for contrast.
     */
    const sheet = (over: Partial<StallView> = {}) =>
        paint(
            idlePubkey({
                fetch: { kind: 'offers', offers: [OFFER] },
                tokens: new Map([[TOKEN_ID, BEANS]]),
                overlay: { kind: 'describe' },
                stallName: 'Riverside Goods',
                ...over,
            }),
        );

    it('reads a published price back into the field and the line', () => {
        const { root } = sheet({
            prices: new Map([[TOKEN_ID, { code: 'usd', exponent: 2, amount: 1250n }]]),
        });
        const amount = root.querySelector('[data-role="describe-price"]') as HTMLInputElement;
        expect(amount.value).toBe('12.50');
        // The control is a list since 2026-09-19: what it shows is the unit
        // the record carries, which is the same claim the pressed segment
        // used to make.
        expect(
            (root.querySelector('[data-role="describe-unit"]') as HTMLSelectElement).value,
            'the list shows the published unit',
        ).toBe('usd');
        // Scoped to the sheet: the same role now paints on the pay surface
        // behind it, and a query from the root would read that row's figure.
        const back = root.querySelector(
            '[data-role="describe"] [data-role="seller-price"]',
        ) as HTMLElement;
        expect(back.hidden).toBe(false);
        expect(back.textContent).toBe(copy.sellerPrice('12.50', 'USD'));
        // Never the fiat node, which is the converted glance beside a covenant.
        expect(back.getAttribute('data-role')).not.toBe('fiat');
    });

    it('says nothing at all when the seller has published no price', () => {
        const { root } = sheet();
        const amount = root.querySelector('[data-role="describe-price"]') as HTMLInputElement;
        expect(amount.value).toBe('');
        expect(
            (
                root.querySelector(
                    '[data-role="describe"] [data-role="seller-price"]',
                ) as HTMLElement
            ).hidden,
        ).toBe(true);
    });

    it('only-a-fungible-token-can-be-priced', () => {
        // An NFT gets no field at all, and one line saying why — rather than a
        // field that silently refuses, or a record about a token whose kind
        // this page never read.
        const NFT: TokenMeta = {
            ...BEANS,
            tokenType: { protocol: 'SLP', type: 'SLP_TOKEN_TYPE_NFT1_CHILD' },
        };
        const { root } = sheet({ tokens: new Map([[TOKEN_ID, NFT]]) });
        expect(
            (root.querySelector('[data-role="describe-price-field"]') as HTMLElement).hidden,
        ).toBe(true);
        const why = root.querySelector('[data-role="describe-price-why"]') as HTMLElement;
        expect(why.hidden).toBe(false);
        expect(why.textContent).toBe(copy.DESC_PRICE_NOT_PRICEABLE);
        // And the record it would sign carries no price field.
        const field = root.querySelector('[data-role="describe-text"]') as HTMLTextAreaElement;
        field.value = 'Roasted weekly.';
        field.dispatchEvent(new Event('input'));
        const hex = root.querySelector('[data-role="describe-hex"]') as HTMLElement;
        expect(hex.textContent).toBe(encodeDescriptionHex(TOKEN_ID, 'Roasted weekly.'));
    });
});

describe('the-editor-writes-the-units-its-own-table-pins', () => {
    const sheet = (over: Partial<StallView> = {}) =>
        paint(
            idlePubkey({
                fetch: { kind: 'offers', offers: [OFFER] },
                tokens: new Map([[TOKEN_ID, BEANS]]),
                overlay: { kind: 'describe' },
                stallName: 'Riverside Goods',
                ...over,
            }),
        );

    /*
     * Amended 2026-09-19: the unit is a list again, because there are more
     * than two of them. Choosing one is what a seller does; the assertions
     * below are unchanged by the change of control.
     */
    const pickUnit = (root: HTMLElement, code: string) => {
        const unit = root.querySelector('[data-role="describe-unit"]') as HTMLSelectElement;
        unit.value = code;
        unit.dispatchEvent(new Event('change', { bubbles: true }));
        return unit;
    };
    const typePrice = (root: HTMLElement, figure: string, code = 'usd') => {
        const amount = root.querySelector('[data-role="describe-price"]') as HTMLInputElement;
        pickUnit(root, code);
        amount.value = figure;
        amount.dispatchEvent(new Event('input'));
        return root.querySelector('[data-role="describe-hex"]') as HTMLElement;
    };

    /**
     * Widened 2026-09-19 from "usd and xec and nothing else" (owner): the
     * unit is the seller's to choose per quote, and they are the one who
     * knows what their customers think in. What did NOT widen is where the
     * exponent comes from — `QUOTE_UNITS` is the editor's own frozen table,
     * never the display table, so a cosmetic release can never re-interpret
     * a record somebody already signed.
     */
    it('offers its own table in its own order, and opens on usd', () => {
        const { root } = sheet();
        const units = [
            ...root.querySelectorAll('[data-role="describe-price-code"] [data-code]'),
        ];
        // The chain's own unit first, the one every rate feed prices second.
        expect(units.map((u) => u.getAttribute('data-code'))).toEqual(
            QUOTE_UNITS.map((u) => u.code),
        );
        expect(units[0]!.getAttribute('data-code')).toBe('xec');
        expect(units[1]!.getAttribute('data-code')).toBe('usd');
        // Every option names the code that goes into the record; a glyph
        // alone is a sign several of these share.
        for (const option of units) {
            expect(option.textContent).toContain(
                (option.getAttribute('data-code') ?? '').toUpperCase(),
            );
        }
        // The order moved; the DEFAULT did not. A seller who types a figure
        // without touching this control signs what they signed before.
        const control = root.querySelector('[data-role="describe-unit"]') as HTMLSelectElement;
        expect(control.value, 'opens on USD, which is not the first option').toBe('usd');

        // A typed USD figure carries no tolerance byte until a preset is
        // pressed (2026-09-07; it carried 2% by default for three days). The
        // rule this test guards has not moved — two units, two decimal
        // places, and nothing else.
        const hex = typePrice(root, '12.50');
        expect(hex.textContent).toBe(
            encodeDescriptionHex(TOKEN_ID, '', {
                price: { code: 'usd', exponent: 2, amount: 1250n },
            }),
        );
        // `xec` is the chain's own unit and takes the same two decimals, so a
        // stream QR can carry a figure that never goes stale — and no margin,
        // because no rate is involved in one.
        const inXec = typePrice(root, '450.00', 'xec');
        expect(inXec.textContent).toBe(
            encodeDescriptionHex(TOKEN_ID, '', {
                price: { code: 'xec', exponent: 2, amount: 45_000n },
            }),
        );
    });

    /**
     * Every unit on the list writes at the exponent the editor's OWN table
     * pins, and the record decodes back to it. A currency whose sub-unit is
     * not in daily use takes whole figures, and typing a fraction into one
     * is refused rather than rounded into a permanent record.
     */
    it('writes each unit at the exponent its own table pins', () => {
        const { root } = sheet();
        for (const unit of QUOTE_UNITS) {
            const whole = typePrice(root, '7', unit.code);
            expect(whole.textContent, unit.code).toBe(
                encodeDescriptionHex(TOKEN_ID, '', {
                    price: {
                        code: unit.code,
                        exponent: unit.exponent,
                        amount: 7n * 10n ** BigInt(unit.exponent),
                    },
                }),
            );
            if (unit.exponent === 0) {
                // A sub-unit this currency does not use is not silently
                // dropped or rounded — the field refuses it.
                const frac = typePrice(root, '7.50', unit.code);
                expect(frac.hidden, unit.code).toBe(true);
            }
        }
    });

    it('refuses a figure the record cannot hold, and hands over nothing', () => {
        const { root } = sheet();
        const err = root.querySelector('[data-role="describe-invalid"]') as HTMLElement;
        const link = root.querySelector('[data-role="describe-cashtab"]') as HTMLAnchorElement;
        for (const bad of ['0', '0.001', '-1', 'free', '1,200']) {
            const hex = typePrice(root, bad);
            expect(hex.hidden, bad).toBe(true);
            expect(err.hidden, bad).toBe(false);
            expect(err.textContent, bad).toBe(copy.DESC_PRICE_REFUSED);
            expect(link.hidden, bad).toBe(true);
        }
    });

    it('names the price when the shared record overflows', () => {
        const { root } = sheet();
        const field = root.querySelector('[data-role="describe-text"]') as HTMLTextAreaElement;
        const err = root.querySelector('[data-role="describe-invalid"]') as HTMLElement;
        field.value = 'D'.repeat(MAX_PRICED_DESCRIPTION_BYTES + 1);
        field.dispatchEvent(new Event('input'));
        typePrice(root, '12.50');
        expect(err.hidden).toBe(false);
        // A typed figure alone carries no margin, so the ladder names the
        // priced pair; pressing a preset moves it to the pair that includes
        // the byte. Both pairs are stated, not implied.
        expect(err.textContent).toBe(copy.DESC_OVER_BUDGET_PRICED);
        (root.querySelector('[data-role="describe-tolerance-2"]') as HTMLButtonElement).click();
        expect(err.textContent).toBe(copy.DESC_OVER_BUDGET_TOLERANCE);
        expect(copy.DESC_OVER_BUDGET_PRICED).toContain(
            String(MAX_PRICED_DESCRIPTION_BYTES),
        );
        expect(copy.DESC_OVER_BUDGET_PRICED).toContain(
            String(MAX_PRICED_SHELVED_DESCRIPTION_BYTES),
        );
        expect(copy.DESC_OVER_BUDGET_TOLERANCE).toContain(
            String(MAX_TOLERANCE_DESCRIPTION_BYTES),
        );
        expect(copy.DESC_OVER_BUDGET_TOLERANCE).toContain(
            String(MAX_TOLERANCE_SHELVED_DESCRIPTION_BYTES),
        );
        // And one meter still, counting the price into the same record.
        const counter = root.querySelector('[data-role="describe-summary"]') as HTMLElement;
        expect(counter.textContent).toContain(`of ${OP_RETURN_BUDGET} bytes`);
    });
});

describe('editing-words-does-not-drop-the-price', () => {
    /**
     * One record is the whole truth about one token, so every publish restates
     * every field. A sheet that loaded the words and not the figure would take
     * a seller's price off the chain the next time they fixed a typo.
     */
    const PRICE = { code: 'usd', exponent: 2, amount: 1250n } as const;
    const sheet = () =>
        paint(
            idlePubkey({
                fetch: { kind: 'offers', offers: [OFFER] },
                tokens: new Map([[TOKEN_ID, BEANS]]),
                overlay: { kind: 'describe' },
                stallName: 'Riverside Goods',
                descriptions: new Map([[TOKEN_ID, 'Old words']]),
                shelves: new Map([[TOKEN_ID, 'Coffee']]),
                prices: new Map([[TOKEN_ID, PRICE]]),
            }),
        );

    it('carries the price and the shelf through a change of words', () => {
        const { root } = sheet();
        const field = root.querySelector('[data-role="describe-text"]') as HTMLTextAreaElement;
        field.value = 'New words';
        field.dispatchEvent(new Event('input'));
        const hex = root.querySelector('[data-role="describe-hex"]') as HTMLElement;
        expect(hex.textContent).toBe(
            encodeDescriptionHex(TOKEN_ID, 'New words', { shelf: 'Coffee', price: PRICE }),
        );
    });

    it('the-remove-control-signs-the-bare-tombstone', () => {
        // Since 2026-09-07 the remove control takes the whole item off: the
        // words, the shelf and the price in one record, the bare tombstone.
        // It restated the shelf and the price before, and a seller who pressed
        // it to take an item off the rail saw the price stand. The words-only
        // record the encoder still writes is reached through the field.
        const { root } = sheet();
        const toggle = root.querySelector('[data-role="describe-remove"]') as HTMLButtonElement;
        expect(toggle.hidden).toBe(false);
        toggle.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        const removal = encodeRemovalHex(TOKEN_ID, {});
        expect(removal).toBeDefined();
        expect(removal).not.toBe(encodeRemovalHex(TOKEN_ID, { shelf: 'Coffee', price: PRICE }));
        expect(root.querySelector('[data-role="describe-hex"]')!.textContent).toBe(removal);
        const pay = root.querySelector('[data-role="describe-pay"]') as HTMLAnchorElement;
        expect(pay.getAttribute('href')).toContain(encodeURIComponent(removal!));
        expect(root.textContent).toContain(copy.DESC_REMOVE_LEDE);
    });

    it('offers removal over a price alone', () => {
        // A record with only a figure in it is still something to remove, so
        // the gate counts prices the way it counts words and shelves.
        const { root } = paint(
            idlePubkey({
                fetch: { kind: 'offers', offers: [OFFER] },
                tokens: new Map([[TOKEN_ID, BEANS]]),
                overlay: { kind: 'describe' },
                stallName: 'Riverside Goods',
                prices: new Map([[TOKEN_ID, PRICE]]),
            }),
        );
        expect(
            (root.querySelector('[data-role="describe-remove"]') as HTMLElement).hidden,
        ).toBe(false);
    });
});

describe('clearing-every-field-removes-everything', () => {
    /**
     * One record is the whole truth, so a shelf or a price comes off the chain
     * by publishing without it. But with every field empty the sheet used to
     * call that "nothing asked" and disable the control, while the remove road
     * restated the published shelf and price — so a token with no words and a
     * shelf had no road to a bare record at all. Every field empty over a
     * published record is a request: the bare tombstone, and a line that says
     * what it takes away.
     */
    const PRICE = { code: 'usd', exponent: 2, amount: 1250n } as const;
    const clearAll = (root: HTMLElement) => {
        for (const role of ['describe-text', 'describe-shelf', 'describe-price']) {
            const f = root.querySelector(`[data-role="${role}"]`) as HTMLInputElement;
            f.value = '';
            f.dispatchEvent(new Event('input'));
        }
    };

    it('publishes the bare tombstone when words, shelf and price are all cleared', () => {
        const { root } = paint(
            idlePubkey({
                fetch: { kind: 'offers', offers: [OFFER] },
                tokens: new Map([[TOKEN_ID, BEANS]]),
                overlay: { kind: 'describe' },
                stallName: 'Riverside Goods',
                descriptions: new Map([[TOKEN_ID, 'Old words']]),
                shelves: new Map([[TOKEN_ID, 'Coffee']]),
                prices: new Map([[TOKEN_ID, PRICE]]),
            }),
        );
        clearAll(root);
        const hex = root.querySelector('[data-role="describe-hex"]') as HTMLElement;
        expect(hex.hidden).toBe(false);
        expect(hex.textContent).toBe(encodeRemovalHex(TOKEN_ID, {}));
        const lede = root.querySelector('[data-role="describe-clear-lede"]') as HTMLElement;
        expect(lede.hidden).toBe(false);
        expect(lede.textContent).toBe(copy.DESC_CLEAR_ALL_LEDE);
    });

    it('no-words-shelved-can-drop-its-shelf', () => {
        const { root } = paint(
            idlePubkey({
                fetch: { kind: 'offers', offers: [OFFER] },
                tokens: new Map([[TOKEN_ID, BEANS]]),
                overlay: { kind: 'describe' },
                stallName: 'Riverside Goods',
                shelves: new Map([[TOKEN_ID, 'Coffee']]),
            }),
        );
        clearAll(root);
        const hex = root.querySelector('[data-role="describe-hex"]') as HTMLElement;
        expect(hex.textContent).toBe(encodeRemovalHex(TOKEN_ID, {}));
    });

    it('still asks nothing when nothing is published and every field is empty', () => {
        const { root } = paint(
            idlePubkey({
                fetch: { kind: 'offers', offers: [OFFER] },
                tokens: new Map([[TOKEN_ID, BEANS]]),
                overlay: { kind: 'describe' },
                stallName: 'Riverside Goods',
            }),
        );
        clearAll(root);
        expect((root.querySelector('[data-role="describe-hex"]') as HTMLElement).hidden).toBe(true);
        expect(
            (root.querySelector('[data-role="describe-hex-fold"]') as HTMLElement).hidden,
            'the fold hides with the record it holds',
        ).toBe(true);
        expect(
            (root.querySelector('[data-role="describe-clear-lede"]') as HTMLElement).hidden,
        ).toBe(true);
        // And the line says so in words rather than printing a size for a
        // record nobody asked for.
        expect(
            (root.querySelector('[data-role="describe-summary"]') as HTMLElement).textContent,
        ).toBe(SUMMARY_NOTHING);
    });
});

describe('a-price-in-a-unit-this-editor-cannot-write-is-void-and-silent', () => {
    /**
     * Void on screen, never on the wire. The editor writes `QUOTE_UNITS` and
     * paints exactly those; a record carrying anything else is read, shown
     * nowhere and mentioned nowhere. What it is **not** is forgotten: a
     * publish from this sheet restates every field, so an unwritable code is
     * carried forward untouched until the seller types a figure of their own
     * over it. A field this app no longer edits is never dropped — the same
     * rule the STL1 fiat hint gets.
     *
     * The example used to be `eur`, which the table now carries (2026-09-19).
     * A code outside the shipped table is what this rule was always about:
     * another app's unit, or one this one has not learned.
     */
    const OTHER = { code: 'zzz', exponent: 2, amount: 900n } as const;
    const sheet = () =>
        paint(
            idlePubkey({
                fetch: { kind: 'offers', offers: [OFFER] },
                tokens: new Map([[TOKEN_ID, BEANS]]),
                overlay: { kind: 'describe' },
                stallName: 'Riverside Goods',
                prices: new Map([[TOKEN_ID, OTHER]]),
            }),
        );

    it('paints nothing about it and raises no error', () => {
        const { root } = sheet();
        const amount = root.querySelector('[data-role="describe-price"]') as HTMLInputElement;
        expect(amount.value, 'no figure this editor could write').toBe('');
        expect((root.querySelector('[data-role="seller-price"]') as HTMLElement).hidden).toBe(
            true,
        );
        expect(root.textContent).not.toContain('9.00');
        expect(root.textContent).not.toContain('ZZZ');
        const err = root.querySelector('[data-role="describe-invalid"]') as HTMLElement;
        expect(err.hidden, 'an unwritable code is not an error').toBe(true);
    });

    it('carries it forward rather than erasing it on the next publish', () => {
        const { root } = sheet();
        const field = root.querySelector('[data-role="describe-text"]') as HTMLTextAreaElement;
        field.value = 'New words';
        field.dispatchEvent(new Event('input'));
        const hex = root.querySelector('[data-role="describe-hex"]') as HTMLElement;
        expect(hex.textContent).toBe(
            encodeDescriptionHex(TOKEN_ID, 'New words', { price: OTHER }),
        );
    });

    it('carries it forward when our own genesis read is what hid the field', () => {
        // `isPriceable` says no when the metadata never arrived, which is our
        // gap and not a fact about the token. Dropping the figure there would
        // destroy a record because one unrelated read failed.
        const { root } = paint(
            idlePubkey({
                fetch: { kind: 'offers', offers: [OFFER] },
                tokens: new Map(),
                overlay: { kind: 'describe' },
                stallName: 'Riverside Goods',
                prices: new Map([[TOKEN_ID, { code: 'usd', exponent: 2, amount: 1250n }]]),
            }),
        );
        expect(
            (root.querySelector('[data-role="describe-price-field"]') as HTMLElement).hidden,
            'no field, because we could not read the kind',
        ).toBe(true);
        const field = root.querySelector('[data-role="describe-text"]') as HTMLTextAreaElement;
        field.value = 'New words';
        field.dispatchEvent(new Event('input'));
        expect(
            (root.querySelector('[data-role="describe-hex"]') as HTMLElement).textContent,
        ).toBe(
            encodeDescriptionHex(TOKEN_ID, 'New words', {
                price: { code: 'usd', exponent: 2, amount: 1250n },
            }),
        );
    });

    it('a figure the seller types wins over the carried one', () => {
        const { root } = sheet();
        const amount = root.querySelector('[data-role="describe-price"]') as HTMLInputElement;
        amount.value = '12.50';
        amount.dispatchEvent(new Event('input'));
        const hex = root.querySelector('[data-role="describe-hex"]') as HTMLElement;
        expect(hex.textContent).toBe(
            encodeDescriptionHex(TOKEN_ID, '', {
                price: { code: 'usd', exponent: 2, amount: 1250n },
            }),
        );
    });
});

describe('republish-carries-an-existing-fiat-hint-forward', () => {
    /**
     * STL1 tag `0x04` is read and unhonoured (CLAUDE §8), so the publish sheet
     * no longer offers a control for it. Dropping the field from the record
     * would be a different thing entirely: a republish is one transaction that
     * restates the whole document, and a field this app stopped editing must
     * not be erased by an unrelated change to the stall's name.
     */
    const sheet = (over: Partial<StallView> = {}) =>
        paint(
            idlePubkey({
                fetch: { kind: 'empty' },
                overlay: { kind: 'publish-name' },
                stallName: 'Riverside Goods',
                ...over,
            }),
        );

    it('offers no control and still writes the hint the record carries', () => {
        const { root } = sheet({ fiatHint: 'vnd' });
        expect(root.querySelector('[data-role="publish-fiat"]')).toBeNull();
        expect(root.textContent).not.toContain('Suggest a display currency');
        const hex = root.querySelector('[data-role="publish-hex"]') as HTMLElement;
        expect(hex.textContent).toBe(
            encodeManifestHex('Riverside Goods', DEFAULT_THEME_ID, 0, { fiatHint: 'vnd' }),
        );
    });

    it('writes no hint into a record that never had one', () => {
        const { root } = sheet();
        const hex = root.querySelector('[data-role="publish-hex"]') as HTMLElement;
        expect(hex.textContent).toBe(
            encodeManifestHex('Riverside Goods', DEFAULT_THEME_ID, 0),
        );
    });
});

describe('the activity panel’s two lists and the row detail', () => {
    const TXID_A = 'ab'.repeat(32);
    const TXID_B = 'cd'.repeat(32);
    const TXID_C = 'ef'.repeat(32);
    const AT = 1_756_400_000_000;

    const activity = (over: Partial<StallView> = {}) =>
        offersView([OFFER], undefined, { panel: 'activity', ...over });

    it('a-receipt-does-not-call-an-unknown-finality-a-mempool-transaction', () => {
        /**
         * Three states, and the third is about this page, not about the
         * chain. `isFinal` absent is one node's silence and a missing block
         * is not a mempool sighting — printing "in the mempool" from either
         * would be a claim nothing checked, which is the §4 collapse wearing
         * a money word.
         */
        const { root } = paint(
            activity({
                events: [
                    {
                        txid: TXID_A,
                        kind: 'other',
                        seenAtMs: AT,
                        status: { kind: 'finalized', avalanche: true },
                    },
                    {
                        txid: TXID_B,
                        kind: 'other',
                        seenAtMs: AT - 1000,
                        status: { kind: 'finalized', avalanche: false },
                    },
                    {
                        txid: TXID_C,
                        kind: 'other',
                        seenAtMs: AT - 2000,
                        status: { kind: 'in-block', height: 800_123 },
                    },
                    // chronik's `TX_CONFIRMED` frame names no height, so the
                    // state it proves has none and the line says the weaker
                    // thing rather than inventing a number.
                    {
                        txid: '02'.repeat(32),
                        kind: 'other',
                        seenAtMs: AT - 2500,
                        status: { kind: 'in-block' },
                    },
                    { txid: '01'.repeat(32), kind: 'other', seenAtMs: AT - 3000 },
                ],
            }),
        );
        const states = [...root.querySelectorAll('[data-role="event-status"]')].map(
            (n) => n.textContent,
        );
        expect(states).toEqual([
            copy.EVENT_STATUS_FINALIZED_AVALANCHE,
            copy.EVENT_STATUS_FINALIZED,
            copy.eventStatusInBlock(800_123),
            copy.EVENT_STATUS_IN_BLOCK,
            copy.EVENT_STATUS_UNKNOWN,
        ]);
        const text = (root.textContent ?? '').toLowerCase();
        expect(text, 'a state we do not know is not a mempool sighting').not.toContain(
            'mempool',
        );
    });

    it('a-walked-row-does-not-claim-this-page-saw-it-arrive', () => {
        /**
         * "Watching since" promises a page clock, and a walked row was never
         * watched — it was read out of the address's history long after it
         * happened. So a walked row prints the chain's own clock, labelled as
         * such, and a row with neither clock prints no time at all rather
         * than borrowing `Date.now()`.
         */
        const { root } = paint(
            activity({
                events: [{ txid: TXID_A, kind: 'other', seenAtMs: AT }],
                history: {
                    rows: [
                        { txid: TXID_B, kind: 'other', chainTimeS: Math.floor(AT / 1000) },
                        { txid: TXID_C, kind: 'other' },
                    ],
                    pagesRead: 1,
                },
            }),
        );
        const watching = root.querySelector('[data-role="activity-watching"]')!;
        const history = root.querySelector('[data-role="activity-history"]')!;
        expect(watching.querySelectorAll('li.event')).toHaveLength(1);
        expect(history.querySelectorAll('li.event')).toHaveLength(2);

        const labels = [...history.querySelectorAll('[data-role="event-time-label"]')].map(
            (n) => n.textContent,
        );
        expect(labels, 'the chain’s clock, named as the chain’s').toEqual([
            copy.EVENT_TIME_CHAIN_LABEL,
        ]);
        expect(
            [...watching.querySelectorAll('[data-role="event-time-label"]')].map(
                (n) => n.textContent,
            ),
        ).toEqual([copy.EVENT_TIME_PAGE_LABEL]);

        // The undated row has no glance time and no detail time: an undated
        // row is honest, a row dated from this page's clock is not.
        const rows = [...history.querySelectorAll('li.event')];
        expect(rows[1]!.querySelector('.event-time')).toBeNull();
    });

    it('the-activity-panel-is-one-strip-over-two-sections', () => {
        /**
         * Two sections in the DOM — two lists, two clocks, two caps, each its
         * own `<ol>` and its own closers — and one strip on screen: no heading
         * on either, the live line leads, the walk's lede says the clock
         * changes, and the end of the history is still its own sentence.
         */
        const { root } = paint(
            activity({
                watchedSinceMs: AT,
                events: [{ txid: TXID_A, kind: 'other', seenAtMs: AT }],
                history: {
                    rows: [{ txid: TXID_B, kind: 'other', chainTimeS: Math.floor(AT / 1000) }],
                    pagesRead: 1,
                    done: true,
                },
            }),
        );
        const panel = root.querySelector('main') as HTMLElement;
        expect(panel.querySelector('.section-title'), 'no heading on the strip').toBeNull();
        const watching = panel.querySelector('[data-role="activity-watching"]')!;
        const history = panel.querySelector('[data-role="activity-history"]')!;
        expect(watching.querySelector('ol.events')).not.toBeNull();
        expect(history.querySelector('ol.events')).not.toBeNull();
        // The rows lead: no "watching since" line, and the walk's lede is
        // under the panel's one fold, not between the lists.
        expect(root.querySelector('.activity-lede')).toBeNull();
        expect(root.textContent).not.toContain('Watching since');
        const about = panel.querySelector('details[data-role="activity-about"]') as HTMLDetailsElement;
        expect(about.open).toBe(false);
        expect(about.textContent).toContain(copy.ACTIVITY_HISTORY_LEDE);
        expect(history.textContent).not.toContain(copy.ACTIVITY_HISTORY_LEDE);
        expect(history.textContent).toContain(copy.ACTIVITY_HISTORY_END);
        expect(history.textContent).not.toContain(copy.activityHistoryCapped(1).slice(0, 12));
    });

    it('activity-rows-carry-no-control-outside-the-detail', () => {
        const { root } = paint(
            activity({
                events: [
                    { txid: TXID_A, kind: 'book', seenAtMs: AT, book: 'consumed' },
                    { txid: TXID_B, kind: 'other', seenAtMs: AT - 1, sats: 5_460n },
                ],
            }),
        );
        const rows = [...root.querySelectorAll('li.event')];
        expect(rows).toHaveLength(2);
        for (const row of rows) {
            const fold = row.querySelector('[data-role="event-detail"]');
            expect(fold, 'every row is a disclosure').not.toBeNull();
            const body = row.querySelector('[data-role="event-body"]')!;
            for (const control of row.querySelectorAll('button, a, input, select')) {
                expect(
                    body.contains(control),
                    `${control.tagName} outside the detail body`,
                ).toBe(true);
            }
            // The glance line is data. A row that grew a control the visitor
            // did not ask for is a row that can be clicked by accident.
            expect(row.querySelector('summary')!.querySelector('button, a')).toBeNull();
        }
    });

    it('a-receipt-opens-the-explorer-with-a-gated-txid', () => {
        const { root } = paint(
            activity({
                events: [
                    { txid: TXID_A, kind: 'other', seenAtMs: AT },
                    // Not a txid: the flood stand-in, which names no
                    // transaction and must not become an href.
                    { txid: 'unknown', kind: 'other', seenAtMs: AT - 1 },
                ],
            }),
        );
        const rows = [...root.querySelectorAll('li.event')];
        const link = rows[0]!.querySelector<HTMLAnchorElement>(
            '[data-role="event-explorer"]',
        )!;
        expect(link).not.toBeNull();
        expect(link.getAttribute('href')).toBe(EXPLORER_TX_URL(TXID_A));
        expect(link.target).toBe('_blank');
        expect(link.rel).toBe('noopener noreferrer');
        expect(rows[1]!.querySelector('[data-role="event-explorer"]')).toBeNull();
        // Said once, under the panel's fold: public, not a ledger, the same
        // rows for everyone.
        const head = root.querySelector('[data-role="studio-activity-note"]');
        expect(head?.textContent).toBe(copy.STUDIO_ACTIVITY_NOTE);
        expect(head?.closest('details')?.getAttribute('data-role')).toBe('activity-about');
        expect(copy.STUDIO_ACTIVITY_NOTE).toMatch(/every visitor|same rows/);
        expect(copy.STUDIO_ACTIVITY_NOTE).toContain('not a ledger');
        // And nothing repeats it: the words appear once above the rows.
        expect(root.textContent!.split('not a ledger').length - 1).toBe(1);
    });

    it('a-receipt-never-says-sold', () => {
        const { root } = paint(
            activity({
                events: [
                    { txid: TXID_A, kind: 'book', seenAtMs: AT, book: 'consumed' },
                    { txid: TXID_B, kind: 'book', seenAtMs: AT - 1, book: 'both' },
                    { txid: TXID_C, kind: 'other', seenAtMs: AT - 2, sats: 100_000n },
                ],
            }),
        );
        expect((root.textContent ?? '').toLowerCase()).not.toContain('sold');
        // The amount is what was received, under its own role, and never
        // dressed as a sale: a payment to this address is money arriving,
        // not proof that anything was bought.
        const amounts = [...root.querySelectorAll('[data-role="receipt-amount"]')].map(
            (n) => n.textContent,
        );
        expect(amounts).toEqual([copy.eventReceived('1,000')]);
    });

    it('a-receipt-with-no-amount-omits-the-row-rather-than-showing-zero', () => {
        const { root } = paint(
            activity({
                events: [{ txid: TXID_A, kind: 'other', seenAtMs: AT }],
            }),
        );
        expect(root.querySelector('[data-role="receipt-amount"]')).toBeNull();
        expect(root.textContent).not.toContain(copy.EVENT_AMOUNT_LABEL);
    });

    it('labels a record another wallet signed as another wallet’s', () => {
        const { root } = paint(
            activity({
                history: {
                    rows: [
                        { txid: TXID_A, kind: 'settings', recordAuthority: 'stalls' },
                        { txid: TXID_B, kind: 'settings', recordAuthority: 'unsigned' },
                        { txid: TXID_C, kind: 'description', recordAuthority: 'unsigned' },
                    ],
                    pagesRead: 1,
                },
            }),
        );
        const kinds = [...root.querySelectorAll('.event-kind')].map((n) => n.textContent);
        expect(kinds).toEqual([
            copy.EVENT_SETTINGS,
            copy.EVENT_SETTINGS_STRANGER,
            copy.EVENT_DESCRIPTION_STRANGER,
        ]);
    });

    it('history-says-its-own-state: reading, ended, capped, failed', () => {
        const more = paint(
            activity({ history: { rows: [], pagesRead: 1 } }),
        );
        expect(
            more.root.querySelector('[data-role="history-more"]'),
            'a page to read is a control, never an automatic walk',
        ).not.toBeNull();

        const loading = paint(
            activity({ history: { rows: [], pagesRead: 1, loading: true } }),
        );
        expect(loading.root.textContent).toContain(copy.ACTIVITY_HISTORY_LOADING);
        expect(
            loading.root.querySelector<HTMLButtonElement>('[data-role="history-more"]')
                ?.disabled,
            'one page in flight',
        ).toBe(true);

        const done = paint(
            activity({ history: { rows: [], pagesRead: 2, done: true } }),
        );
        expect(done.root.textContent).toContain(copy.ACTIVITY_HISTORY_END);
        expect(done.root.querySelector('[data-role="history-more"]')).toBeNull();

        const capped = paint(
            activity({
                history: { rows: [], pagesRead: MAX_ACTIVITY_PAGES, capped: true },
            }),
        );
        expect(capped.root.textContent).toContain(
            copy.activityHistoryCapped(MAX_ACTIVITY_PAGES),
        );
        expect(capped.root.querySelector('[data-role="history-more"]')).toBeNull();

        const failed = paint(
            activity({
                history: {
                    rows: [{ txid: TXID_A, kind: 'other', chainTimeS: 1_756_400_000 }],
                    pagesRead: 1,
                    failed: true,
                },
            }),
        );
        expect(failed.root.textContent).toContain(copy.ACTIVITY_HISTORY_FAILED);
        expect(
            failed.root.querySelector('[data-role="history-retry"]'),
            'a failed page is a retry, not a dead end',
        ).not.toBeNull();
        expect(
            failed.root.querySelectorAll('li.event'),
            'and what was already read stays on screen',
        ).toHaveLength(1);
    });

    it('the-paging-trigger-is-a-plain-handler-the-observer-only-calls', () => {
        const root = document.createElement('div');
        const h = { ...handlers(), onReadHistoryPage: vi.fn() };
        renderStall(root, activity({ history: { rows: [], pagesRead: 0 } }), h);
        expect(root.querySelector('[data-role="history-sentinel"]')).not.toBeNull();
        (
            root.querySelector('[data-role="history-more"]') as HTMLButtonElement
        ).click();
        expect(h.onReadHistoryPage).toHaveBeenCalledTimes(1);
    });

    it('a-live-update-keeps-the-readers-place-in-history', async () => {
        /**
         * `renderStall` starts with `replaceChildren()`, so a stranger's dust
         * used to throw the reader back to the top of a list they were
         * halfway down. The offset is remembered per stall and restored once
         * the new tree is connected.
         */
        const root = document.createElement('div');
        document.body.append(root);
        const view = activity({
            events: [{ txid: TXID_A, kind: 'other', seenAtMs: AT }],
            history: {
                rows: Array.from({ length: 30 }, (_, i) => ({
                    txid: i.toString(16).padStart(2, '0').repeat(32),
                    kind: 'other' as const,
                    chainTimeS: 1_756_400_000 - i,
                })),
                pagesRead: 1,
            },
        });
        renderStall(root, view, handlers());
        const scroller = root.querySelector<HTMLElement>('.stall-scroll')!;
        scroller.scrollTop = 420;
        scroller.dispatchEvent(new Event('scroll'));

        renderStall(root, view, handlers());
        await Promise.resolve();
        expect(root.querySelector<HTMLElement>('.stall-scroll')!.scrollTop).toBe(420);
        root.remove();
    });
});

describe('two-sheets-two-records', () => {
    /**
     * `STL1` is the stall's own document — one transaction, one fee — and
     * `STLD` is one token's, one transaction per token. The single sheet that
     * carried both read as one publish control covering both, and a seller
     * found that out a fee at a time.
     */
    it('the-studio-launches-two-records-not-one', () => {
        const h = handlers();
        const root = document.createElement('div');
        renderStall(root, offersView([OFFER], undefined, { panel: 'studio' }), h);

        const nameCard = root.querySelector('[data-role="studio-card-name"]') as HTMLElement;
        const itemsCard = root.querySelector('[data-role="studio-card-items"]') as HTMLElement;
        const name = nameCard.querySelector(
            '[data-role="studio-open-publish"]',
        ) as HTMLButtonElement;
        const words = itemsCard.querySelector(
            '[data-role="studio-open-describe"]',
        ) as HTMLButtonElement;
        expect(name, 'the stall record keeps its launcher').not.toBeNull();
        expect(words, 'the token record gets its own').not.toBeNull();
        expect(name.textContent).toBe(copy.STUDIO_CHANGE);
        expect(words.textContent).toBe(copy.DESC_TITLE);

        name.click();
        expect(h.onOpenPublish).toHaveBeenCalledTimes(1);
        words.click();
        expect(h.onOpenDescribe).toHaveBeenCalledTimes(1);

        // The hint under the first no longer claims the second: it said
        // "name, look, decorations and token descriptions" while descriptions
        // were on the same sheet, and that is a fee-per-token promise.
    });

    it('each launcher opens its own sheet and only its own', () => {
        const named = paint(
            offersView([OFFER], undefined, { overlay: { kind: 'publish-name' } }),
        );
        expect(named.root.querySelector('[data-role="publish"]')).not.toBeNull();
        expect(named.root.querySelector('[data-role="describe"]')).toBeNull();

        const words = paint(
            offersView([OFFER], undefined, { overlay: { kind: 'describe' } }),
        );
        expect(words.root.querySelector('[data-role="describe"]')).not.toBeNull();
        expect(words.root.querySelector('[data-role="publish"]')).toBeNull();
        // Both are the same kind of thing: a dialog inside a scrim.
        for (const { root } of [named, words]) {
            const scrim = root.querySelector('[data-role="sheet-scrim"]') as HTMLElement;
            expect(scrim).not.toBeNull();
            const sheet = scrim.firstElementChild as HTMLElement;
            expect(sheet.classList.contains('sheet')).toBe(true);
            expect(sheet.getAttribute('aria-modal')).toBe('true');
        }
    });

    it('a-name-sheet-has-no-removal-road', () => {
        // STL1 has no tombstone: a stall cannot unset its record, so a
        // "Remove the words…" control on this sheet would be a control that
        // cannot do what it says. Removal lives on the token
        // record, which does have one.
        const { root } = paint(
            offersView([OFFER], undefined, {
                overlay: { kind: 'publish-name' },
                stallName: 'Riverside Goods',
                tagline: 'Fresh from the river bend',
            }),
        );
        const sheet = root.querySelector('[data-role="publish"]') as HTMLElement;
        expect(sheet.querySelector('[data-role="describe-remove"]')).toBeNull();
        expect(sheet.textContent).not.toContain(copy.DESC_REMOVE_OPEN);
        expect(sheet.textContent).not.toContain(copy.DESC_REMOVE);
    });

    it('a-describe-launcher-preselects-its-token', () => {
        // The id is a preselection, never a promise: the picker's set is what
        // the stall lists, and an id outside it simply does not select.
        const other = '77'.repeat(32);
        const view = offersView(
            [OFFER, { ...OFFER, outpoint: { txid: 'bc'.repeat(32), outIdx: 1 }, tokenId: other }],
            undefined,
            {
                overlay: { kind: 'describe', tokenId: other },
                tokens: new Map([
                    [TOKEN_ID, BEANS],
                    [other, { ...BEANS, tokenId: other, name: 'Green Tea' }],
                ]),
            },
        );
        const { root } = paint(view);
        const picker = root.querySelector('[data-role="describe-token"]') as HTMLSelectElement;
        expect(picker.value).toBe(other);

        const stray = paint(
            offersView([OFFER], undefined, {
                overlay: { kind: 'describe', tokenId: 'ff'.repeat(32) },
                tokens: new Map([[TOKEN_ID, BEANS]]),
            }),
        );
        expect(
            (stray.root.querySelector('[data-role="describe-token"]') as HTMLSelectElement).value,
            'an id this stall does not list selects nothing of its own',
        ).toBe(TOKEN_ID);
    });

    /**
     * One predicate, two callers. `renderStall` mounts a sheet only for a
     * resolved stall with an address; `livePaint` holds an unsolicited paint
     * back while a sheet is open. Two lists of overlay kinds kept in step by
     * hand is how an overlay that mounts nothing stops a stall updating with
     * nothing on screen to say why.
     */
    it('an-overlay-that-cannot-mount-does-not-stop-the-live-paint', () => {
        const kinds = [
            { kind: 'publish-name' } as const,
            { kind: 'describe' } as const,
            { kind: 'pay', tokenId: TOKEN_ID } as const,
            { kind: 'poster', format: 'print' } as const,
        ];
        for (const overlay of kinds) {
            const mountable = offersView([OFFER], undefined, { overlay });
            expect(overlayMounts(mountable), `${overlay.kind} mounts`).toBe(true);
            expect(holdsLivePaint(mountable), `${overlay.kind} holds the paint`).toBe(true);
            expect(
                paint(mountable).root.querySelector('.sheet-scrim'),
                `${overlay.kind} is on screen`,
            ).not.toBeNull();

            // No address: `paintUnresolvable` and a bare pubkey route both
            // reach this, and neither can sign anything.
            const homeless = offersView([OFFER], undefined, { overlay, address: undefined });
            expect(overlayMounts(homeless), `${overlay.kind} without an address`).toBe(false);
            expect(
                paint(homeless).root.querySelector('.sheet-scrim'),
                `${overlay.kind} without an address mounts nothing`,
            ).toBeNull();

            // The stream overlay returns before any sheet mounts.
            const streamed = offersView([OFFER], undefined, { overlay, broadcast: BROADCAST });
            expect(overlayMounts(streamed), `${overlay.kind} on a broadcast`).toBe(false);
            expect(
                paint(streamed).root.querySelector('.sheet-scrim'),
                `${overlay.kind} on a broadcast mounts nothing`,
            ).toBeNull();
        }

        // And the kinds that were never sheets are never waited on.
        for (const overlay of [
            { kind: 'idle' } as const,
            { kind: 'item', tokenId: TOKEN_ID, rail: 'listings' } as const,
        ]) {
            expect(holdsLivePaint(offersView([OFFER], undefined, { overlay }))).toBe(false);
        }
    });
});

describe('the-summary-says-what-the-record-carries', () => {
    /**
     * One count, from the encoder. A meter doing its own arithmetic is a
     * second opinion about a permanent record, and the opinion on screen
     * would be the one nobody signed.
     */
    it('names every field the encoder was handed, and its own byte count', () => {
        const { root } = paint(
            offersView([OFFER], undefined, {
                overlay: { kind: 'publish-name' },
                stallName: 'Riverside Goods',
                tagline: 'Fresh from the river bend',
                announcement: 'Back on the 10th',
                fiatHint: 'vnd',
                recordTheme: decodeTheme(RURAL_THEME_ID),
                recordFlags: 0b1,
            }),
        );
        const hex = encodeManifestHex('Riverside Goods', RURAL_THEME_ID, 0b1, {
            tagline: 'Fresh from the river bend',
            announcement: 'Back on the 10th',
            fiatHint: 'vnd',
        })!;
        expect(hex).toBeDefined();
        expect(root.querySelector('[data-role="publish-hex"]')!.textContent).toBe(hex);

        const rural = SHIPPED_THEMES.find((row) => row.id === RURAL_THEME_ID)!;
        const worn = wornAttachments(RURAL_THEME_ID, 0b1);
        const line = root.querySelector('[data-role="publish-summary"]') as HTMLElement;
        expect(line.hidden).toBe(false);
        expect(line.textContent).toBe(
            summaryLine(
                [
                    { label: copy.SUMMARY_NAME, value: 'Riverside Goods' },
                    { label: copy.SUMMARY_LOOK, value: rural.label },
                    { label: copy.SUMMARY_TAGLINE },
                    { label: copy.SUMMARY_ANNOUNCEMENT },
                    { label: copy.SUMMARY_FIAT_HINT, value: 'VND' },
                    { label: copy.SUMMARY_DECOR, value: worn.map((r) => r.label).join(' + ') },
                ],
                hex.length / 2,
                OP_RETURN_BUDGET,
            ),
        );
        // The size is the record's own length, never a second count.
        expect(line.textContent).toContain(descBytesLeft(hex.length / 2, OP_RETURN_BUDGET));
    });

    it('the-meter-counts-the-removal-record-too', () => {
        /*
         * The rule is CLAUDE §5's: the size is the record the same call
         * produced. The edit branch was pinned; neither the removal nor the
         * clear-everything branch was, and the removal branch counted a
         * shelf push and a price push that `encodeRemovalHex(tokenId)` does
         * not write — 62 bytes printed over a 40-byte record (measured
         * 2026-09-20). Asserted against `describe-hex`'s own length in every
         * branch, so the two cannot drift apart again whatever the record
         * grows into.
         */
        const bytesAndLine = (root: HTMLElement): { size: number; said: string } => {
            const hex = root.querySelector('[data-role="describe-hex"]') as HTMLElement;
            const line = root.querySelector('[data-role="describe-summary"]') as HTMLElement;
            return { size: hex.textContent!.length / 2, said: line.textContent ?? '' };
        };
        const priced = { code: 'usd', exponent: 2, amount: 1250n } as const;
        const openOn = () =>
            paint(
                idlePubkey({
                    fetch: { kind: 'offers', offers: [OFFER] },
                    tokens: new Map([[TOKEN_ID, BEANS]]),
                    overlay: { kind: 'describe' },
                    descriptions: new Map([[TOKEN_ID, 'Old words']]),
                    shelves: new Map([[TOKEN_ID, 'Coffee']]),
                    prices: new Map([[TOKEN_ID, priced]]),
                }),
            ).root;

        // Removal mode: the bare tombstone.
        const removing = openOn();
        (
            removing.querySelector('[data-role="describe-remove"]') as HTMLButtonElement
        ).dispatchEvent(new MouseEvent('click', { bubbles: true }));
        const off = bytesAndLine(removing);
        expect(off.size, 'the record signed is the bare tombstone').toBe(
            encodeRemovalHex(TOKEN_ID, {})!.length / 2,
        );
        /*
         * The WHOLE line, not a substring. The first version of this test
         * asserted only that the byte count was in it, and a reviewer found
         * the rest of the line still naming a shelf and a price the 40-byte
         * record cannot carry — a drift this test was written to stop,
         * sitting green underneath it.
         */
        expect(off.said, 'names the removal and nothing the record does not carry').toBe(
            summaryLine(
                [{ label: copy.SUMMARY_REMOVAL, value: tokenName(new Map([[TOKEN_ID, BEANS]]), TOKEN_ID) }],
                off.size,
                OP_RETURN_BUDGET,
            ),
        );
        expect(off.said).not.toContain(copy.SUMMARY_SHELF);
        expect(off.said).not.toContain(copy.SUMMARY_QUOTE);

        // Clearing every field by hand signs the same record, and the sibling
        // branch already counted it right — pinned so it stays that way.
        const cleared = openOn();
        for (const role of ['describe-text', 'describe-shelf', 'describe-price'] as const) {
            const input = cleared.querySelector(`[data-role="${role}"]`) as
                | HTMLInputElement
                | HTMLTextAreaElement
                | null;
            if (input !== null) {
                input.value = '';
                input.dispatchEvent(new Event('input'));
            }
        }
        const blank = bytesAndLine(cleared);
        expect(blank.said).toContain(descBytesLeft(blank.size, OP_RETURN_BUDGET));
    });

    it('the-meter-and-the-encoder-count-the-same-record', () => {
        const { root } = paint(
            offersView([OFFER], undefined, {
                overlay: { kind: 'describe' },
                tokens: new Map([[TOKEN_ID, BEANS]]),
            }),
        );
        const field = root.querySelector('[data-role="describe-text"]') as HTMLTextAreaElement;
        const shelf = root.querySelector('[data-role="describe-shelf"]') as HTMLInputElement;
        field.value = 'Roasted weekly.';
        shelf.value = 'Coffee';
        shelf.dispatchEvent(new Event('input'));
        const hex = root.querySelector('[data-role="describe-hex"]') as HTMLElement;
        const line = root.querySelector('[data-role="describe-summary"]') as HTMLElement;
        expect(hex.hidden).toBe(false);
        // The figure the meter prints is the record the links carry, byte for
        // byte — the whole point of one source.
        expect(line.textContent).toContain(
            descBytesLeft(hex.textContent!.length / 2, OP_RETURN_BUDGET),
        );
        expect(line.textContent).toBe(
            summaryLine(
                [
                    { label: copy.SUMMARY_WORDS },
                    { label: copy.SUMMARY_SHELF, value: 'Coffee' },
                ],
                hex.textContent!.length / 2,
                OP_RETURN_BUDGET,
            ),
        );
    });

    it('names a carried field without painting a figure it cannot write', () => {
        // A price in a unit this editor does not write is carried forward
        // untouched and shown nowhere — but the record carries it, so the
        // line names the field. Silence about a field being signed is the
        // other half of the same honesty.
        const other = { code: 'zzz', exponent: 2, amount: 900n } as const;
        const { root } = paint(
            offersView([OFFER], undefined, {
                overlay: { kind: 'describe' },
                tokens: new Map([[TOKEN_ID, BEANS]]),
                prices: new Map([[TOKEN_ID, other]]),
            }),
        );
        const field = root.querySelector('[data-role="describe-text"]') as HTMLTextAreaElement;
        field.value = 'New words';
        field.dispatchEvent(new Event('input'));
        const line = root.querySelector('[data-role="describe-summary"]') as HTMLElement;
        expect(line.textContent).toContain(copy.SUMMARY_QUOTE);
        expect(line.textContent, 'no figure this sheet cannot change').not.toContain('9.00');
        expect(line.textContent).not.toContain('ZZZ');
    });

    it('says nothing to publish rather than a size for a record nobody asked for', () => {
        const { root } = paint(
            offersView([OFFER], undefined, {
                overlay: { kind: 'describe' },
                tokens: new Map([[TOKEN_ID, BEANS]]),
            }),
        );
        expect(
            (root.querySelector('[data-role="describe-summary"]') as HTMLElement).textContent,
        ).toBe(SUMMARY_NOTHING);
    });
});

describe('the-record-folds-and-the-phone-code-is-a-desk-fold', () => {
    const sheetCss = (): string =>
        readFileSync(join(UI_DIR, 'stall.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

    it('both sheets fold the hex, with the hex node inside the fold', () => {
        const sheets = [
            ['publish', { kind: 'publish-name' } as const],
            ['describe', { kind: 'describe' } as const],
        ] as const;
        for (const [prefix, overlay] of sheets) {
            const { root } = paint(
                offersView([OFFER], undefined, {
                    overlay,
                    stallName: 'Riverside Goods',
                    tokens: new Map([[TOKEN_ID, BEANS]]),
                    descriptions: new Map([[TOKEN_ID, 'Existing words']]),
                }),
            );
            const fold = root.querySelector(
                `[data-role="${prefix}-hex-fold"]`,
            ) as HTMLDetailsElement;
            expect(fold, prefix).not.toBeNull();
            expect(fold.tagName).toBe('DETAILS');
            expect(fold.querySelector('summary')!.textContent).toBe(copy.RECORD_BYTES_FOLD);
            // The probe opens every `<details>` before it measures, so the
            // protected hex is still guarded inside one.
            expect(fold.querySelector(`[data-role="${prefix}-hex"]`), prefix).not.toBeNull();
        }
    });

    it('the-phone-qr-is-a-desk-fold', () => {
        // A phone opens its own wallet by link; the code is for the other
        // device, so it is offered at desk width and folded even there.
        const { root } = paint(
            offersView([OFFER], undefined, {
                overlay: { kind: 'publish-name' },
                stallName: 'Riverside Goods',
            }),
        );
        const fold = root.querySelector('[data-role="publish-qr-fold"]') as HTMLDetailsElement;
        expect(fold).not.toBeNull();
        expect(fold.tagName).toBe('DETAILS');
        expect(fold.classList.contains('sheet-qr-fold')).toBe(true);
        expect(fold.querySelector('summary')!.textContent).toBe(copy.SCAN_WITH_PHONE_FOLD);
        expect(fold.querySelector('[data-role="publish-qr"] svg.qr')).not.toBeNull();

        // Painted only from 680px up. happy-dom lays nothing out, so the rule
        // is read from the sheet that carries it — the same way the hex wrap
        // rule is.
        const css = sheetCss();
        expect(
            /\.sheet-qr-fold\s*\{[^}]*display:\s*none/.test(css),
            'the phone-code fold is off below the desk width',
        ).toBe(true);
        const desk = css.split('@media (min-width: 680px)').slice(1).join('\n');
        expect(
            /\.sheet-qr-fold\s*\{[^}]*display:\s*block/.test(desk),
            'and back on at 680px',
        ).toBe(true);
    });
});

describe('a-shelf-suggests-the-shelves-that-exist', () => {
    /**
     * A free field with a datalist, never a closed select: the
     * heading is the seller's own words, and the ones they already used are a
     * suggestion rather than a vocabulary.
     */
    it('offers the stall’s own shelves without refusing a new one', () => {
        const other = '77'.repeat(32);
        const { root } = paint(
            offersView(
                [
                    OFFER,
                    { ...OFFER, outpoint: { txid: 'bc'.repeat(32), outIdx: 1 }, tokenId: other },
                ],
                undefined,
                {
                    overlay: { kind: 'describe' },
                    tokens: new Map([
                        [TOKEN_ID, BEANS],
                        [other, { ...BEANS, tokenId: other, name: 'Green Tea' }],
                    ]),
                    shelves: new Map([
                        [TOKEN_ID, 'Morning roast'],
                        [other, 'Leaf'],
                    ]),
                },
            ),
        );
        const field = root.querySelector('[data-role="describe-shelf"]') as HTMLInputElement;
        expect(field.tagName, 'a field, not a menu').toBe('INPUT');
        const list = root.querySelector('[data-role="describe-shelf-list"]') as HTMLElement;
        expect(list).not.toBeNull();
        expect(field.getAttribute('list')).toBe(list.id);
        expect(
            [...list.querySelectorAll('option')].map((o) => o.value),
            'every shelf this stall already uses, deduped and ordered',
        ).toEqual(['Leaf', 'Morning roast']);

        // A heading nobody has used yet still reaches the record.
        field.value = 'Brand new shelf';
        field.dispatchEvent(new Event('input'));
        expect(root.querySelector('[data-role="describe-hex"]')!.textContent).toBe(
            encodeDescriptionHex(TOKEN_ID, '', { shelf: 'Brand new shelf' }),
        );
    });
});

describe('a-payment-row-says-paid-and-never-sold', () => {
    /**
     * The chain proves money arrived. It proves nothing about delivery, and
     * the memo beside it is the payer's own words — so the row names the
     * payment, prints the claim as a claim, and reaches no verdict.
     */
    const PAID = {
        txid: 'ab'.repeat(32),
        kind: 'payment' as const,
        seenAtMs: 1_756_400_000_000,
        sats: 25_000_000n,
        payment: { kind: 'item' as const, tokenId: TOKEN_ID, quantity: 3n },
    };

    it('names the payment, the amount and who it went to', () => {
        const { root } = paint(
            offersView([OFFER], new Map([[TOKEN_ID, BEANS]]), {
                panel: 'activity',
                events: [PAID],
            }),
        );
        const kind = root.querySelector('.event-kind');
        expect(kind?.textContent).toBe(copy.eventPayment('250,000'));
        expect(kind?.textContent).toContain('to the seller');
        for (const word of ['sold', 'bought', 'Sold', 'Bought']) {
            expect(root.textContent, word).not.toContain(word);
        }
    });

    it('carries the claim and says it is one', () => {
        const { root } = paint(
            offersView([OFFER], new Map([[TOKEN_ID, BEANS]]), {
                panel: 'activity',
                events: [PAID],
            }),
        );
        const claim = root.querySelector('[data-role="payment-claim"]');
        expect(claim?.textContent).toBe(
            copy.paymentClaim('Roasted Beans', copy.paymentQuantity('3')),
        );
        expect(root.textContent).toContain(copy.EVENT_PAYMENT_CLAIM_LABEL);
        expect(root.textContent).toContain(copy.EVENT_PAYMENT_NOT_PROOF);
    });

    it('prints an unstated quantity as words and an unknown item as its id', () => {
        const { root } = paint(
            offersView([OFFER], new Map(), {
                panel: 'activity',
                events: [{ ...PAID, payment: { kind: 'item' as const, tokenId: TOKEN_ID } }],
            }),
        );
        const claim = root.querySelector('[data-role="payment-claim"]');
        expect(claim?.textContent).toBe(
            copy.paymentClaim(TOKEN_ID, copy.PAYMENT_QUANTITY_UNSTATED),
        );
    });

    /**
     * A memo naming several items (`STLP`'s second shape) is one line per
     * entry, and **each prints the four bytes the payer signed beside
     * whatever this page made of them**: the name is this page's reading of
     * a prefix and can change under the same row when the seller
     * republishes, while the label above says the payer wrote the line. A
     * prefix that names no quote here, or two, prints its hex alone — and
     * the row wears the empty tile, because it names no one token.
     */
    it('prints one line per item of a several-item claim, with the hex the payer wrote', () => {
        const other = '77'.repeat(32);
        const { root } = paint(
            offersView([OFFER], new Map([[TOKEN_ID, BEANS]]), {
                panel: 'activity',
                prices: new Map([[TOKEN_ID, QUOTE_USD]]),
                events: [
                    {
                        ...PAID,
                        payment: {
                            kind: 'items' as const,
                            items: [
                                { prefix: TOKEN_ID.slice(0, 8), quantity: 2n },
                                { prefix: other.slice(0, 8), quantity: 1n },
                            ],
                        },
                    },
                ],
            }),
        );
        const claims = [...root.querySelectorAll('[data-role="payment-claim"]')];
        expect(claims).toHaveLength(2);
        expect(claims[0]?.textContent).toBe(
            copy.paymentClaimNamedPart('Roasted Beans', TOKEN_ID.slice(0, 8), copy.paymentQuantity('2')),
        );
        expect(claims[1]?.textContent).toBe(
            copy.paymentClaimPart(other.slice(0, 8), copy.paymentQuantity('1')),
        );
        expect(root.textContent).toContain(copy.EVENT_PAYMENT_CLAIM_LABEL);
        expect(root.textContent).toContain(copy.EVENT_PAYMENT_NOT_PROOF);
        // No tile claims a token: the row names several.
        expect(root.querySelector('[data-role="event-icon"]')).toBeNull();
        expect(root.querySelector('.event-ic-empty')).not.toBeNull();
    });

    /**
     * **Two quotes matching the same four bytes name nothing.** Guessing one
     * would put a name nobody wrote under the label that says the payer wrote
     * it — and the branch that refuses is the whole reason a prefix may be
     * short, so it is tested rather than derived.
     */
    it('names nothing when the payer’s four bytes match two of this stall’s quotes', () => {
        const twin = `${TOKEN_ID.slice(0, 8)}${'ab'.repeat(28)}`;
        const { root } = paint(
            offersView([OFFER], new Map([[TOKEN_ID, BEANS], [twin, { ...BEANS, tokenId: twin, name: 'Twin' }]]), {
                panel: 'activity',
                prices: new Map<string, TokenPrice>([
                    [TOKEN_ID, QUOTE_USD],
                    [twin, { code: 'usd', exponent: 2, amount: 350n }],
                ]),
                events: [
                    {
                        ...PAID,
                        payment: {
                            kind: 'items' as const,
                            items: [
                                { prefix: TOKEN_ID.slice(0, 8), quantity: 2n },
                                { prefix: '99999999', quantity: 1n },
                            ],
                        },
                    },
                ],
            }),
        );
        const claims = [...root.querySelectorAll('[data-role="payment-claim"]')];
        expect(claims[0]?.textContent).toBe(
            copy.paymentClaimPart(TOKEN_ID.slice(0, 8), copy.paymentQuantity('2')),
        );
        expect(root.textContent).not.toContain('Roasted Beans');
        expect(root.textContent).not.toContain('Twin');
    });

    it('says only "to the seller" when no amount could be added up', () => {
        const { root } = paint(
            offersView([OFFER], new Map([[TOKEN_ID, BEANS]]), {
                panel: 'activity',
                events: [{ ...PAID, sats: undefined }],
            }),
        );
        expect(root.querySelector('.event-kind')?.textContent).toBe(copy.EVENT_PAYMENT);
    });
});

/* The direct-payment rail: the surface, the sheet and the landing hint. */

const QUOTE_USD = { code: 'usd', exponent: 2, amount: 500n } as const;
const TOKEN_UNLISTED = '11'.repeat(32);
const PAY_TEA: TokenMeta = {
    tokenId: TOKEN_UNLISTED,
    name: 'Green Tea',
    ticker: 'PAY_TEA',
    decimals: 0,
    tokenType: { protocol: 'SLP', type: 'SLP_TOKEN_TYPE_FUNGIBLE' },
};
/** 1 XEC = $0.00002, so $5.00 is 250,000 XEC — 25,000,000 satoshis. */
// Frozen *now*: the pay controls open a wallet only over a rate younger than
// `PAY_RATE_MAX_AGE_MS`, so a fixture stamped in the past presses into the
// valve instead of the wallet.
/**
 * The pay sheets' frozen rate. Stamped at every test, not at module load
 * (the critic, 2026-09-25, item 11): a stamp from the file's load ages under
 * a slow run, and past `PAY_RATE_MAX_AGE_MS` every sheet built from it paints
 * `PAY_QR_STALE` where the test meant a fresh code.
 */
const PAY_RATE: { rate: bigint; atMs: number } = { rate: scaleRate(0.00002)!, atMs: Date.now() };
beforeEach(() => {
    PAY_RATE.atMs = Date.now();
});

/**
 * A root in the document, as the app's is. A pay sheet's async tail answers
 * only while the sheet is on the page (`wrap.isConnected`, the critic,
 * 2026-09-25, item 7), so a test of a tail mounts its root; each is removed
 * after its test.
 */
/**
 * What a sheet handing itself back says it had on screen (`PayShown`;
 * CRITIC-CARRYOVER-6 item 1): every hand-back follows a change on screen,
 * so it carries a stamp. The two tests named for that item assert the
 * values through the real app.
 */
const HANDED_BACK = expect.objectContaining({ changedAtMs: expect.any(Number) });
const onPage: HTMLElement[] = [];
function mountedRoot(): HTMLElement {
    const root = document.createElement('div');
    document.body.append(root);
    onPage.push(root);
    return root;
}
afterEach(() => {
    for (const root of onPage.splice(0)) {
        root.remove();
    }
});

/**
 * The quote rail as a reader meets it: on the quotes side of the Shop panel.
 *
 * The side is set here rather than left to the app because `renderStall` paints
 * whichever one the view names, and the listings are the default — this helper
 * is for the tests whose subject is the rail itself.
 */
function payView(over: Partial<StallView> = {}): StallView {
    return offersView([OFFER], new Map([[TOKEN_ID, BEANS]]), {
        prices: new Map([[TOKEN_ID, QUOTE_USD]]),
        shopTab: 'quotes',
        ...over,
    });
}

describe('a-quote-figure-puts-a-trailing-sign-after-the-figure', () => {
    /**
     * `quoteFigure` prints the seller's figure on every quote surface — the
     * row, the face, the pay sheet, Pay several, the tag, the stream card, the
     * wall and the studio row — and it places the sign through `withSymbol`,
     * the one composer the converted glance uses too. It was a second copy of
     * that composer, and no test sent it down the trailing-sign branch: RUB's
     * `100.00 ₽` (the critic's re-review, P3-6) was pinned nowhere a buyer
     * reads it.
     */
    it('prints RUB, VND and NOK after the figure, and USD and XEC as before', () => {
        expect(quoteFigure({ code: 'rub', exponent: 2, amount: 10_000n })).toBe('100.00 ₽');
        expect(quoteFigure({ code: 'vnd', exponent: 0, amount: 25_000n })).toBe('25,000đ');
        expect(quoteFigure({ code: 'nok', exponent: 2, amount: 4_950n })).toBe('49.50 kr');
        expect(quoteFigure(QUOTE_USD)).toBe('$5.00');
        expect(quoteFigure({ code: 'usd', exponent: 2, amount: 123_456_789n })).toBe('$1,234,567.89');
        expect(quoteFigure({ code: 'xec', exponent: 2, amount: 500_000n })).toBe('5,000.00 XEC');
    });

    it('places every currency sign exactly as the glance does', () => {
        for (const currency of FIAT_CURRENCIES) {
            expect(quoteFigure({ code: currency.code, exponent: 2, amount: 123_456n }), currency.code).toBe(
                withSymbol(currency, '1,234.56'),
            );
        }
    });

    it('paints a RUB quote on the row as 100.00 ₽', () => {
        const { root } = paint(payView({ prices: new Map([[TOKEN_ID, { code: 'rub', exponent: 2, amount: 10_000n }]]) }));
        expect(root.querySelector('[data-role="pay-row"] [data-role="seller-price"]')?.textContent).toBe('100.00 ₽');
    });
});

describe('the-quotes-rail-paints-on-a-shop-and-on-an-empty-stall', () => {
    /**
     * A quote is not gated on a listing: a stall with nothing listed and three
     * quotes is exactly the price-tag use this rail exists for. So the rail is
     * a side of the panel on a working shop **and** on an empty one — and on a
     * stall that quoted nothing it is the one screen that says so, rather than
     * being absent.
     */
    it('paints the rows on a shop, with the rail label and the seller’s own unit', () => {
        const { root } = paint(payView());
        const section = root.querySelector('[data-role="pay-section"]') as HTMLElement;
        expect(section).not.toBeNull();
        expect(section.textContent).toContain(copy.PAY_SEC_TITLE);
        expect(section.textContent).toContain(copy.PAY_SEC_LEDE);
        const rows = [...section.querySelectorAll('[data-role="pay-row"]')];
        expect(rows).toHaveLength(1);
        expect(rows[0]!.textContent).toContain(copy.ROW_LABEL_PAY);
        expect(
            rows[0]!.querySelector('[data-role="seller-price"]')?.textContent,
        ).toBe('$5.00');
        // The seller's figure, and nothing computed beside it.
        expect(rows[0]!.querySelector('[data-role="fiat"]')).toBeNull();
        expect(rows[0]!.textContent).not.toContain('≈');
        expect(rows[0]!.textContent).not.toContain(PRICE_FROM);
        expect(
            (rows[0]!.querySelector('[data-role="pay-open"]') as HTMLElement).textContent,
        ).toBe(copy.PAY_OPEN);
    });

    it('paints on the empty stall too, and says so where nothing is quoted', () => {
        const empty = paint(payView({ fetch: { kind: 'empty' } })).root;
        expect(empty.querySelector('[data-role="pay-section"]')).not.toBeNull();

        // A stall that quoted nothing keeps the rail and the quiet sentence:
        // the tab exists either way, so an absent section would be a side of
        // the panel that paints nothing at all.
        // A finished walk always lands a map, empty or not — `prices`
        // undefined is the window before it answers, which says "still
        // reading" and never "nothing quoted".
        const bare = paint(offersView([OFFER], new Map([[TOKEN_ID, BEANS]]), {
            prices: new Map(),
            shopTab: 'quotes',
        })).root;
        expect(bare.querySelector('[data-role="pay-row"]')).toBeNull();
        expect(bare.querySelector('[data-role="quotes-none"]')?.textContent).toBe(
            copy.QUOTES_NONE,
        );
    });

    it('opens the sheet for the row that was pressed', () => {
        const { root, h } = paint(payView());
        (
            root.querySelector('[data-role="pay-open"]') as HTMLButtonElement
        ).dispatchEvent(new MouseEvent('click', { bubbles: true }));
        expect(h.onOpenPay).toHaveBeenCalledWith(TOKEN_ID);
    });

    it('prints an xec quote in the seller’s own unit, unconverted', () => {
        const { root } = paint(
            payView({
                prices: new Map([[TOKEN_ID, { code: 'xec', exponent: 2, amount: 500_000n }]]),
            }),
        );
        const figure = root.querySelector('[data-role="pay-row"] [data-role="seller-price"]');
        expect(figure?.textContent).toBe(`5,000.00 ${copy.XEC}`);
    });
});

describe('a-quoted-token-with-no-listing-is-not-silently-dropped', () => {
    /**
     * The pay set is every record the seller published, not the intersection
     * with what is listed on Agora. A sold-out listing used to take the quote
     * off the page with it, which is the whole point of a rail that does not
     * need a covenant.
     */
    it('paints a quoted token this stall does not list', () => {
        const { root } = paint(
            payView({
                tokens: new Map([
                    [TOKEN_ID, BEANS],
                    [TOKEN_UNLISTED, PAY_TEA],
                ]),
                prices: new Map([
                    [TOKEN_ID, QUOTE_USD],
                    [TOKEN_UNLISTED, { code: 'usd', exponent: 2, amount: 1_200n }],
                ]),
            }),
        );
        const rows = [...root.querySelectorAll('[data-role="pay-row"]')];
        expect(rows).toHaveLength(2);
        expect(rows.map((r) => r.textContent)).toEqual([
            expect.stringContaining('Roasted Beans'),
            expect.stringContaining('Green Tea'),
        ]);
    });

    it('refuses to quote a token that is not fungible', () => {
        const nft: TokenMeta = {
            tokenId: TOKEN_UNLISTED,
            name: 'Pixel #1',
            ticker: 'PX',
            decimals: 0,
            tokenType: { protocol: 'SLP', type: 'SLP_TOKEN_TYPE_NFT1_CHILD' },
        };
        const { root } = paint(
            payView({
                tokens: new Map([
                    [TOKEN_ID, BEANS],
                    [TOKEN_UNLISTED, nft],
                ]),
                prices: new Map([
                    [TOKEN_ID, QUOTE_USD],
                    [TOKEN_UNLISTED, { code: 'usd', exponent: 2, amount: 1_200n }],
                ]),
            }),
        );
        expect(root.querySelectorAll('[data-role="pay-row"]')).toHaveLength(1);
    });
});

describe('a-quoted-token-whose-meta-never-arrived-is-counted-not-painted', () => {
    /**
     * Metadata this page could not read is our gap, and a row built without it
     * could be an NFT — so it is not painted. Counted out loud, exactly like
     * the listings this page could not read: seven of ten shown, silently,
     * reads as seven quoted.
     */
    it('counts it in a line and paints no row for it', () => {
        const { root } = paint(
            payView({
                prices: new Map([
                    [TOKEN_ID, QUOTE_USD],
                    [TOKEN_UNLISTED, { code: 'usd', exponent: 2, amount: 1_200n }],
                ]),
            }),
        );
        expect(root.querySelectorAll('[data-role="pay-row"]')).toHaveLength(1);
        const note = root.querySelector('[data-role="pay-unreadable"]');
        expect(note?.textContent).toBe(copy.quotedUnreadable(1));
    });

    it('says nothing when every quoted token was read', () => {
        const { root } = paint(payView());
        expect(root.querySelector('[data-role="pay-unreadable"]')).toBeNull();
    });
});

/**
 * The pay controls are buttons: a destination lives in the sheet's closure and
 * reaches a wallet only through `window.open` at press time, so the URL a test
 * reads is the one the wallet was handed and nothing a stranger could copy.
 */
function pressForUrl(root: HTMLElement, role: string): string | undefined {
    const open = vi.spyOn(window, 'open').mockImplementation(() => null);
    try {
        const control = root.querySelector(`[data-role="${role}"]`) as HTMLElement | null;
        expect(control, `${role} is on screen`).not.toBeNull();
        control!.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
        const call = open.mock.calls[0];
        return call === undefined ? undefined : String(call[0]);
    } finally {
        open.mockRestore();
    }
}

describe('the-figure-on-screen-is-the-figure-in-the-link', () => {
    /**
     * On this sheet `[data-role="price"]` is the figure the payer signs — a
     * number this page derived, which is the one place §8's rule is inverted,
     * and stated. So it and the link are proved to come from one `bigint`
     * rather than from two calls that happen to agree today.
     */
    const sheet = (over: Partial<StallView> = {}) =>
        paint(payView({ overlay: { kind: 'pay', tokenId: TOKEN_ID }, payRate: PAY_RATE, ...over }));

    it('paints the same satoshis it composed the BIP21 from', () => {
        const { root } = sheet();
        const sats = satsForQuote(QUOTE_USD, 1n, PAY_RATE.rate)!;
        expect(sats).toBe(25_000_000n);
        const figure = root.querySelector('[data-role="pay"] [data-role="price"]');
        expect(figure?.textContent).toBe(formatXec(sats));
        const bip21 = payBip21(ADDR, sats, encodePaymentMemoHex(TOKEN_ID, 1n)!)!;
        expect(pressForUrl(root, 'pay-cashtab')).toBe(
            cashtabPayUrl(ADDR, sats, encodePaymentMemoHex(TOKEN_ID, 1n)!),
        );
        expect(pressForUrl(root, 'pay-wallet')).toBe(
            payECashPayUrl(ADDR, sats, encodePaymentMemoHex(TOKEN_ID, 1n)!),
        );
        expect(bip21).toContain('250000.00');
    });

    it('keeps the quote in its own role and paints no fiat node', () => {
        const { root } = sheet();
        const quote = root.querySelector('[data-role="pay"] [data-role="seller-price"]');
        expect(quote?.textContent).toBe(copy.payQuoteEquals('$5.00'));
        expect(root.querySelector('[data-role="pay"] [data-role="fiat"]')).toBeNull();
        const rate = root.querySelector('[data-role="pay"] [data-role="rate"]');
        expect(rate?.textContent).toContain('≈ at 1 XEC = $0.00002');
        expect(rate?.textContent).toContain('CoinGecko');
    });

    /**
     * The figure's own feed is what the line names. A quote in a unit the
     * second feed does not answer for was priced by the first alone, and
     * naming a feed that never priced it would be the louder, weaker claim.
     * The two feeds were still consulted and still judged each other in USD
     * — that is `judgeQuoteRates`, and the valve is where it speaks.
     */
    it('names one feed for a quote the second feed does not price', () => {
        const { root } = sheet({
            prices: new Map([[TOKEN_ID, { code: 'eur', exponent: 2, amount: 500n }]]),
            payRate: { ...PAY_RATE, check: 'agree' },
        });
        const rate = root.querySelector('[data-role="pay"] [data-role="rate"]');
        expect(rate?.textContent).toContain(copy.RATE_SOURCE_PRIMARY);
        expect(rate?.textContent).not.toContain(copy.RATE_SOURCE_CHECK);
    });

    it('names both feeds for a usd quote they agreed on', () => {
        const { root } = sheet({ payRate: { ...PAY_RATE, check: 'agree' } });
        const rate = root.querySelector('[data-role="pay"] [data-role="rate"]');
        expect(rate?.textContent).toContain(copy.RATE_SOURCE_CHECK);
    });

    it('drops the rate entirely for an xec quote', () => {
        const { root } = sheet({
            prices: new Map([[TOKEN_ID, { code: 'xec', exponent: 2, amount: 500_000n }]]),
        });
        expect(root.querySelector('[data-role="pay"] [data-role="rate"]')).toBeNull();
        expect(root.querySelector('[data-role="pay-refresh"]')).toBeNull();
        expect(
            root.querySelector('[data-role="pay"] [data-role="price"]')?.textContent,
        ).toBe('5,000');
        expect(root.textContent).toContain(copy.PAY_XEC_QUOTE_NOTE);
    });

    it('composes nothing at all with no rate, and says why', () => {
        const { root } = sheet({ payRate: undefined });
        expect(root.querySelector('[data-role="pay-cashtab"]')).toBeNull();
        expect(root.querySelector('[data-role="pay-wallet"]')).toBeNull();
        expect(root.querySelector('[data-role="pay-qr"]')).toBeNull();
        expect(root.textContent).toContain(copy.PAY_NO_RATE_WHY);
        // The refresh control is the only way forward, and it is there.
        expect(root.querySelector('[data-role="pay-refresh"]')).not.toBeNull();
    });

    it('carries the fine print the rail is bound by', () => {
        const { root } = sheet();
        for (const line of [
            copy.PAY_NOTE_DIRECT,
            copy.PAY_FINE_MEMO,
            copy.PAY_FINE_SOME_WALLETS,
            copy.PAY_FINE_DELIVERY,
            copy.PAY_TOLERANCE_NONE,
        ]) {
            expect(root.textContent, line).toContain(line);
        }
        for (const word of ['Buy', 'bought', 'sold']) {
            expect(
                root.querySelector('[data-role="pay"]')?.textContent,
                word,
            ).not.toContain(word);
        }
    });

    it('states the seller’s tolerance where they published one', () => {
        const stated = sheet({
            prices: new Map([[TOKEN_ID, { ...QUOTE_USD, tolerancePct: 5 }]]),
        }).root;
        expect(stated.textContent).toContain(copy.payTolerance(5));
        const wide = sheet({
            prices: new Map([[TOKEN_ID, { ...QUOTE_USD, tolerancePct: 60 }]]),
        }).root;
        expect(wide.textContent).toContain(copy.PAY_TOLERANCE_WIDE);
    });

    /**
     * The ladder changes the figure's dress and never its digits (2026-10-13):
     * past the last ceiling the figure carries a soft break after each comma,
     * and the node's text — what a reader reads, and what is checked against
     * the link — is still the one bigint, exactly.
     */
    it('keeps one bigint when the figure is long enough to break after its commas', () => {
        const amount = 2n ** 64n - 1n;
        const { root } = sheet({ prices: new Map([[TOKEN_ID, { code: 'xec', exponent: 2, amount }]]) });
        const sats = satsForQuote({ code: 'xec', exponent: 2, amount }, 1n, undefined)!;
        const figure = root.querySelector('[data-role="pay"] [data-role="price"]')!;
        expect(figure.textContent).toBe(formatXec(sats));
        expect(figure.textContent).toBe('184,467,440,737,095,516.15');
        expect(figure.closest('.pay-x')?.getAttribute('data-price-tier')).toBe('3');
        expect(figure.querySelectorAll('wbr')).toHaveLength(5);
        expect(pressForUrl(root, 'pay-cashtab')).toBe(cashtabPayUrl(ADDR, sats, encodePaymentMemoHex(TOKEN_ID, 1n)!));
        expect(pressForUrl(root, 'pay-cashtab')).toContain('amount=184467440737095516.15');
    });

    it('multiplies by the quantity the buyer typed, in the figure and the link', () => {
        const { root } = sheet();
        const edit = root.querySelector('[data-role="pay-quantity-edit"]') as HTMLElement;
        edit.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        const field = root.querySelector('[data-role="pay-quantity"]') as HTMLInputElement;
        field.value = '3';
        field.dispatchEvent(new Event('input'));
        const sats = satsForQuote(QUOTE_USD, 3n, PAY_RATE.rate)!;
        expect(
            root.querySelector('[data-role="pay"] [data-role="price"]')?.textContent,
        ).toBe(formatXec(sats));
        expect(pressForUrl(root, 'pay-cashtab')).toBe(
            cashtabPayUrl(ADDR, sats, encodePaymentMemoHex(TOKEN_ID, 3n)!),
        );
    });
});

describe('a-sub-dust-quote-has-no-pay-link', () => {
    /**
     * Below the dust floor the network refuses the output, so a link composed
     * from it fails inside the wallet after the buyer has read the page and
     * pressed Pay. The sheet composes nothing and says which way out there is.
     */
    it('paints one line instead of a link or a code', () => {
        const { root } = paint(
            payView({
                overlay: { kind: 'pay', tokenId: TOKEN_ID },
                payRate: PAY_RATE,
                // One cent at this rate is 33,334 sats — well over dust — so
                // the quote itself has to be tiny: 1 XEC is 100 satoshis.
                prices: new Map([[TOKEN_ID, { code: 'xec', exponent: 2, amount: 100n }]]),
            }),
        );
        expect(root.textContent).toContain(copy.PAY_SUB_DUST);
        expect(root.querySelector('[data-role="pay-cashtab"]')).toBeNull();
        expect(root.querySelector('[data-role="pay-qr"]')).toBeNull();
    });
});

describe('a-pay-press-asks-the-record-before-and-after-the-valve', () => {
    /**
     * The critic's final merge, item 11, at the sheet: the press asks the
     * app's records (`onPayRecords`) before anything opens, and again after
     * the valve's refetch — a record that moved during that ask is priced by
     * the app in its new unit, so nothing is composed from the answer here;
     * the sheet is handed back (`onPayRecordMoved`) to be painted again from
     * the record as it stands.
     */
    const stale = { rate: scaleRate(0.00002)!, atMs: Date.now() - 300_000 };
    const records = (price: typeof QUOTE_USD | { code: string; exponent: number; amount: bigint }) => ({
        prices: new Map([[TOKEN_ID, price]]),
        known: true,
        complete: true,
        decided: new Set<string>(),
    });

    it('a record that moved before the press opens nothing and composes nothing', () => {
        const root = document.createElement('div');
        const h = {
            ...handlers(),
            onPayRate: vi.fn(async () => ({ rate: scaleRate(0.00001)!, atMs: Date.now() })),
            onPayRecords: () => records({ ...QUOTE_USD, amount: 700n }),
            onPayRecordMoved: vi.fn(),
        };
        renderStall(root, payView({ overlay: { kind: 'pay', tokenId: TOKEN_ID }, payRate: { ...stale, atMs: Date.now() } }), h);
        const open = vi.spyOn(window, 'open').mockImplementation(() => null);
        (root.querySelector('[data-role="pay-cashtab"]') as HTMLElement).dispatchEvent(
            new MouseEvent('click', { bubbles: true, cancelable: true }),
        );
        expect(open).not.toHaveBeenCalled();
        expect(h.onPayRecordMoved, 'a Pay press did it').toHaveBeenCalledWith(TOKEN_ID, true, HANDED_BACK);
        expect(h.onPayRate, 'no valve runs over a record that moved').not.toHaveBeenCalled();
        open.mockRestore();
    });

    it('a record that moved during the valve’s ask composes nothing from the answer', async () => {
        const root = mountedRoot();
        let moved = false;
        const h = {
            ...handlers(),
            onPayRate: vi.fn(async () => {
                moved = true;
                return { rate: scaleRate(0.00001)!, atMs: Date.now() };
            }),
            onPayRecords: () => records(moved ? { ...QUOTE_USD, amount: 700n } : QUOTE_USD),
            onPayRecordMoved: vi.fn(),
        };
        renderStall(root, payView({ overlay: { kind: 'pay', tokenId: TOKEN_ID }, payRate: stale }), h);
        const figure = root.querySelector('[data-role="pay"] [data-role="price"]')?.textContent;
        const open = vi.spyOn(window, 'open').mockImplementation(() => null);
        (root.querySelector('[data-role="pay-cashtab"]') as HTMLElement).dispatchEvent(
            new MouseEvent('click', { bubbles: true, cancelable: true }),
        );
        await new Promise((resolve) => setTimeout(resolve, 0));
        expect(h.onPayRate).toHaveBeenCalledTimes(1);
        expect(h.onPayRecordMoved, 'a Pay press did it').toHaveBeenCalledWith(TOKEN_ID, true, HANDED_BACK);
        expect(open).not.toHaveBeenCalled();
        // The sheet is recomposed in place from the record as it stands, at
        // the rate it already held — never at the answer the ask brought
        // back, which was read against the figure the press measured.
        expect(figure).toBe(formatXec(satsForQuote(QUOTE_USD, 1n, stale.rate)!));
        expect(
            root.querySelector('[data-role="pay"] [data-role="price"]')?.textContent,
            'the answer was not composed',
        ).toBe(formatXec(satsForQuote({ ...QUOTE_USD, amount: 700n }, 1n, stale.rate)!));
        expect(root.querySelector('[data-role="pay-valve"]')?.textContent ?? '').not.toBe(copy.PAY_RATE_MOVED);
        open.mockRestore();
    });

    it('a sheet painted after a move says so, restates the figure, and a gone quote says no wallet was opened', () => {
        const { root } = paint(payView({ overlay: { kind: 'pay', tokenId: TOKEN_ID }, payRate: { ...stale, atMs: Date.now() }, payRecordMoved: [TOKEN_ID] }));
        const figure = root.querySelector('[data-role="pay"] [data-role="price"]')?.textContent ?? '';
        expect(root.querySelector('[data-role="pay-valve"]')?.textContent).toBe(copy.PAY_QUOTE_CHANGED);
        expect(root.querySelector('[data-role="pay-cashtab"]')?.textContent).toBe(copy.payFigure(figure));
        const gone = paint(payView({ overlay: { kind: 'pay', tokenId: TOKEN_ID }, prices: new Map(), payRecordMoved: [TOKEN_ID] }));
        expect(gone.root.querySelector('[data-role="pay"]')?.textContent).toContain(copy.PAY_QUOTE_GONE);
        const unknown = paint(payView({ overlay: { kind: 'pay', tokenId: TOKEN_ID }, prices: new Map() }));
        expect(unknown.root.querySelector('[data-role="pay"]')?.textContent, 'a link that named nothing is not a quote that left').toContain(copy.PAY_HINT_UNKNOWN);
    });
});

describe('a-moved-quote-is-said-in-the-owners-words', () => {
    /**
     * The owner's wording (2026-09-25), and the critic's item 3: a record the
     * press found gone says so, and a record still there in a form this page
     * does not paint as a quote is our gap, never "no longer on the stall".
     * "Pay several" names the items whose records moved, and a choice the
     * paint emptied says no wallet was opened.
     */
    const OTHER = '78'.repeat(32);
    const tokens = new Map([
        [TOKEN_ID, BEANS],
        [OTHER, { ...BEANS, tokenId: OTHER, name: 'Green Tea' }],
    ]);

    it('says the owner’s sentences on the single sheet, and tells a unit this page does not paint from a quote taken off', () => {
        expect(copy.PAY_QUOTE_CHANGED).toBe('This quote changed while this sheet was open \u2014 check the figure and press Pay again');
        expect(copy.PAY_QUOTE_GONE).toBe('This quote is no longer on the stall \u2014 no wallet was opened');
        expect(copy.PAY_QUOTE_UNSHOWN).toBe('This page can no longer show this quote \u2014 no wallet was opened');
        const unshown = paint(
            payView({ overlay: { kind: 'pay', tokenId: TOKEN_ID }, prices: new Map([[TOKEN_ID, { ...QUOTE_USD, code: 'zzz' }]]), payRecordMoved: [TOKEN_ID] }),
        ).root.querySelector('[data-role="pay"]')?.textContent;
        expect(unshown).toContain(copy.PAY_QUOTE_UNSHOWN);
        expect(unshown, 'the record is there: never said to be gone').not.toContain(copy.PAY_QUOTE_GONE);
        const gone = paint(payView({ overlay: { kind: 'pay', tokenId: TOKEN_ID }, prices: new Map(), payRecordMoved: [TOKEN_ID] })).root.querySelector('[data-role="pay"]')?.textContent;
        expect(gone).toContain(copy.PAY_QUOTE_GONE);
        expect(gone).not.toContain(copy.PAY_QUOTE_UNSHOWN);
    });

    it('names the items that changed on Pay several, and a choice the paint emptied says no wallet was opened', () => {
        expect(copy.payItemsChanged('Roasted Beans')).toBe(
            'Roasted Beans changed while this sheet was open \u2014 check the total and press Pay again',
        );
        const several = (over: Partial<StallView>) =>
            paint(
                payView({
                    tokens,
                    prices: new Map([
                        [TOKEN_ID, { code: 'xec', exponent: 2, amount: 500_000n }],
                        [OTHER, { code: 'xec', exponent: 2, amount: 700_000n }],
                    ]),
                    overlay: { kind: 'pay-several' },
                    selectionOpen: true,
                    selection: new Map([[TOKEN_ID, 1n], [OTHER, 1n]]),
                    ...over,
                }),
            ).root;
        const one = several({ payRecordMoved: [OTHER] });
        expect(one.querySelector('[data-role="pay-several"] [data-role="pay-valve"]')?.textContent).toBe(copy.payItemsChanged('Green Tea'));
        const two = several({ payRecordMoved: [TOKEN_ID, OTHER] });
        expect(two.querySelector('[data-role="pay-several"] [data-role="pay-valve"]')?.textContent).toBe(
            copy.payItemsChanged('Roasted Beans and Green Tea'),
        );
        expect(copy.itemNames(['A', 'B', 'C'])).toBe('A, B and C');
        expect(several({}).querySelector('[data-role="pay-several"] [data-role="pay-valve"]')?.textContent).toBe('');
        const emptied = several({ selection: new Map(), payRecordMoved: [TOKEN_ID] });
        expect(emptied.querySelector('[data-role="pay-several"]')?.textContent).toContain(copy.PAY_SEVERAL_GONE);
        expect(emptied.querySelector('[data-role="pay-several"]')?.textContent).not.toContain(copy.SELECTION_EMPTY);
        const pruned = several({ selection: new Map() });
        expect(pruned.querySelector('[data-role="pay-several"]')?.textContent, 'no press, no claim about one').toContain(copy.SELECTION_EMPTY);
    });

    it('says the owner’s second round of sentences verbatim (CRITIC-CARRYOVER-2, item 2)', () => {
        expect(copy.PAY_SEVERAL_GONE).toBe('None of the items you chose is still quoted as it was \u2014 no wallet was opened');
        expect(copy.selectionDroppedItems('Roasted Beans', 1)).toBe(
            'Roasted Beans changed or left the stall, so it was taken out of your list',
        );
        expect(copy.selectionDroppedItems('Roasted Beans and Green Tea', 2)).toBe(
            'Roasted Beans and Green Tea changed or left the stall, so they were taken out of your list',
        );
        // The first clause of the owner's CHANGED sentences, for a paint no
        // press asked for — the window's wording.
        expect(copy.PAY_QUOTE_CHANGED_UNPRESSED).toBe('This quote changed while this sheet was open \u2014 check the figure');
        expect(copy.PAY_QUOTE_CHANGED.startsWith(copy.PAY_QUOTE_CHANGED_UNPRESSED)).toBe(true);
        expect(copy.payItemsChangedUnpressed('Roasted Beans')).toBe('Roasted Beans changed while this sheet was open \u2014 check the total');
        expect(copy.payItemsChanged('Roasted Beans').startsWith(copy.payItemsChangedUnpressed('Roasted Beans'))).toBe(true);
    });

    it('says the third round of sentences verbatim (CRITIC-CARRYOVER-3, item 2)', () => {
        // In place nobody pressed: the first clause alone, on both sheets.
        expect(copy.PAY_QUOTE_CHANGED_UNPRESSED).toBe('This quote changed while this sheet was open \u2014 check the figure');
        // The window's words for Pay several when an item taken out is the
        // whole of the change; after an absorbed press, the owner's pressed
        // shape (`payItemsChanged`).
        expect(copy.selectionDroppedCheck('Roasted Beans', 1)).toBe(
            'Roasted Beans changed or left the stall, so it was taken out of your list \u2014 check the total',
        );
        expect(copy.selectionDroppedCheck('Roasted Beans and Green Tea', 2)).toBe(
            'Roasted Beans and Green Tea changed or left the stall, so they were taken out of your list \u2014 check the total',
        );
        expect(copy.selectionDroppedCheckPressed('Roasted Beans', 1)).toBe(
            'Roasted Beans changed or left the stall, so it was taken out of your list \u2014 check the total and press Pay again',
        );
    });

    it('says a choice is gone only when it is really empty, never over an item this page could not read', () => {
        // The critic, 2026-09-25, item 2: a chosen item this page holds a
        // record for and never read the genesis of is not a row, and "none
        // of the items you chose is still quoted" over it would call our gap
        // the seller's change.
        const view = payView({
            tokens: new Map([[TOKEN_ID, BEANS]]),
            prices: new Map([[OTHER, { code: 'xec', exponent: 2, amount: 700_000n }]]),
            overlay: { kind: 'pay-several' },
            selectionOpen: true,
            selection: new Map([[OTHER, 1n]]),
            payRecordMoved: [TOKEN_ID],
        });
        const text = paint(view).root.querySelector('[data-role="pay-several"]')?.textContent ?? '';
        expect(text).not.toContain(copy.PAY_SEVERAL_GONE);
        expect(text).toContain(copy.selectionUnread(1));
    });

    it('names on the valve only the moved items still chosen, and asks for no second press after no press (items 6 and 7)', () => {
        const several = (over: Partial<StallView>) =>
            paint(
                payView({
                    tokens,
                    prices: new Map([[OTHER, { code: 'xec', exponent: 2, amount: 700_000n }]]),
                    overlay: { kind: 'pay-several' },
                    selectionOpen: true,
                    selection: new Map([[OTHER, 1n]]),
                    ...over,
                }),
            ).root.querySelector('[data-role="pay-several"] [data-role="pay-valve"]')?.textContent;
        // Roasted Beans moved and left the choice: the dropped line names it.
        expect(several({ payRecordMoved: [TOKEN_ID, OTHER] })).toBe(copy.payItemsChanged('Green Tea'));
        expect(several({ payRecordMoved: [TOKEN_ID] }) ?? '', 'nothing moved is still chosen').toBe('');
        // The total it left is still a recomposed figure, and restated.
        const left = paint(
            payView({
                tokens,
                prices: new Map([[OTHER, { code: 'xec', exponent: 2, amount: 700_000n }]]),
                overlay: { kind: 'pay-several' },
                selectionOpen: true,
                selection: new Map([[OTHER, 1n]]),
                payRecordMoved: [TOKEN_ID],
            }),
        ).root;
        expect(left.querySelector('[data-role="pay-several"] [data-role="pay-cashtab"]')?.textContent).toBe(copy.payFigure('7,000'));
        expect(several({ payRecordMoved: [OTHER], payRecordMovedUnpressed: true })).toBe(copy.payItemsChangedUnpressed('Green Tea'));
        const single = paint(
            payView({ overlay: { kind: 'pay', tokenId: TOKEN_ID }, payRate: PAY_RATE, payRecordMoved: [TOKEN_ID], payRecordMovedUnpressed: true }),
        ).root;
        expect(single.querySelector('[data-role="pay-valve"]')?.textContent).toBe(copy.PAY_QUOTE_CHANGED_UNPRESSED);
    });
});

describe('a-sheet-over-a-moved-record-shows-the-new-figure', () => {
    /**
     * The owner, 2026-09-25 (CRITIC-CARRYOVER-2, item 1), at the sheet; the
     * app's half is in app.live.test.ts. A re-read that moves what the buyer
     * pays under an open sheet (`recheckPaySheet`, per root) recomposes the
     * SAME sheet node from the record as it stands: the figure,
     * `seller-price`, the surcharge, the rate row, both links, the code and
     * the restated figure, the buyer's quantity kept — one bigint for all of
     * them — and the line says so; every press inside the grace
     * (`PAY_RECOMPOSE_GRACE_MS`) is absorbed and hands the sheet back — a
     * double tap included (CRITIC-CARRYOVER-4 item 1) — and a press after it
     * opens. A record gone says `PAY_QUOTE_GONE`, one in a unit this page
     * does not paint `PAY_QUOTE_UNSHOWN`, once each, with no figure, code or
     * Pay. A record back to what the sheet was opened on is a change of its
     * own (`a-return-to-the-opened-record-is-a-change-with-its-own-grace`).
     */
    const OTHER = '7e'.repeat(32);
    afterEach(() => {
        vi.useRealTimers();
    });
    const records = (prices: ReadonlyMap<string, TokenPrice>) => ({
        prices,
        known: true,
        complete: true,
        decided: new Set<string>(),
    });
    const pathOf = (node: Element | null | undefined): string | null | undefined =>
        node?.querySelector('[data-role="pay-qr"] path')?.getAttribute('d');
    const codeFor = (sats: bigint, memo: string | undefined): string | null =>
        qrSvg(payBip21(ADDR, sats, memo)!, '').querySelector('path')!.getAttribute('d');
    const occurrences = (text: string, needle: string): number => text.split(needle).length - 1;

    const units = [
        {
            unit: 'XEC',
            before: { code: 'xec', exponent: 2, amount: 500_000n } as TokenPrice,
            // A new figure and a surcharge: the figure, the quote as written
            // and the surcharge line all move.
            after: { code: 'xec', exponent: 2, amount: 900_000n, surchargePct: 5 } as TokenPrice,
            rate: undefined,
        },
        {
            unit: 'USD',
            before: { code: 'usd', exponent: 2, amount: 500n } as TokenPrice,
            after: { code: 'usd', exponent: 2, amount: 700n, surchargePct: 5 } as TokenPrice,
            rate: PAY_RATE,
        },
    ] as const;

    for (const u of units) {
        it(`the single sheet, ${u.unit}: recomposed in place, quantity kept, every press inside the grace absorbed`, () => {
            vi.useFakeTimers({ toFake: ['performance'] });
            let now = records(new Map([[TOKEN_ID, u.before]]));
            const root = document.createElement('div');
            const h = { ...handlers(), onPayRecords: () => now, onPayRecordMoved: vi.fn() };
            renderStall(
                root,
                payView({
                    prices: new Map([[TOKEN_ID, u.before]]),
                    overlay: { kind: 'pay', tokenId: TOKEN_ID },
                    payQuantity: 2n,
                    ...(u.rate === undefined ? {} : { payRate: { ...u.rate } }),
                }),
                h,
            );
            const sheet = root.querySelector('[data-role="pay"]')!;
            const memo = encodePaymentMemoHex(TOKEN_ID, 2n)!;
            const was = satsWithSurcharge(satsForQuote(u.before, 2n, u.rate?.rate), u.before.surchargePct)!;
            expect(sheet.querySelector('[data-role="price"]')?.textContent).toBe(formatXec(was));

            // Another root paints between the sheet and the re-read: the
            // check is per root, so it does not unhook this sheet.
            renderStall(document.createElement('div'), payView(), handlers());
            now = records(new Map([[TOKEN_ID, u.after]]));
            recheckPaySheet(root);

            const sats = satsWithSurcharge(satsForQuote(u.after, 2n, u.rate?.rate), u.after.surchargePct)!;
            expect(sats, 'the record moved what the buyer pays').not.toBe(was);
            expect(root.querySelector('[data-role="pay"]'), 'not rebuilt under the buyer').toBe(sheet);
            expect(sheet.querySelector('[data-role="price"]')?.textContent, 'the new figure, for two').toBe(formatXec(sats));
            expect(sheet.querySelector('[data-role="seller-price"]')?.textContent).toBe(
                copy.payQuoteAsWritten(quoteFigure(u.after)),
            );
            expect(sheet.querySelector('[data-role="pay-surcharge"]')?.textContent).toContain('5%');
            expect(sheet.querySelector('[data-role="pay-surcharge"]')?.hasAttribute('hidden')).toBe(false);
            if (u.rate === undefined) {
                expect(sheet.querySelector('[data-role="rate"]'), 'an XEC sheet mounts no rate row').toBeNull();
            } else {
                expect(sheet.querySelector('[data-role="rate"]')?.textContent).toContain('1 XEC = $0.00002');
            }
            expect(sheet.querySelector('[data-role="pay-valve"]')?.textContent).toBe(copy.PAY_QUOTE_CHANGED_UNPRESSED);
            expect(sheet.querySelector('[data-role="pay-cashtab"]')?.textContent, 'the restated figure').toBe(
                copy.payFigure(formatXec(sats)),
            );
            expect(pathOf(sheet), 'the code is the new figure').toBe(codeFor(sats, memo));
            expect(h.onPayRecordMoved, 'the re-read repaints nothing').not.toHaveBeenCalled();

            expect(pressForUrl(root, 'pay-cashtab'), 'the next press is absorbed').toBeUndefined();
            expect(h.onPayRecordMoved, 'a Pay press did it').toHaveBeenCalledWith(TOKEN_ID, true, HANDED_BACK);
            expect(sheet.querySelector('[data-role="pay-valve"]')?.textContent, 'and the line asks for it again').toBe(
                copy.PAY_QUOTE_CHANGED,
            );
            // The mock hands nothing back, so the same sheet takes the next
            // press: inside the grace it is absorbed too (a double tap);
            // past it, the link is the figure.
            expect(pressForUrl(root, 'pay-cashtab'), 'a second tap inside the grace').toBeUndefined();
            expect(h.onPayRecordMoved).toHaveBeenCalledTimes(2);
            vi.advanceTimersByTime(PAY_RECOMPOSE_GRACE_MS + 1);
            expect(pressForUrl(root, 'pay-cashtab')).toBe(cashtabPayUrl(ADDR, sats, memo));
            expect(pressForUrl(root, 'pay-wallet')).toBe(payECashPayUrl(ADDR, sats, memo));
        });

        it(`Pay several, ${u.unit}: recomposed in place, the line names the item, every press inside the grace absorbed`, () => {
            vi.useFakeTimers({ toFake: ['performance'] });
            const tokens = new Map([[TOKEN_ID, BEANS], [OTHER, { ...BEANS, tokenId: OTHER, name: 'Green Tea' }]]);
            const choice = new Map([[TOKEN_ID, 2n], [OTHER, 1n]]);
            let now = records(new Map([[TOKEN_ID, u.before], [OTHER, u.before]]));
            const root = document.createElement('div');
            const h = { ...handlers(), onPayRecords: () => now, onPayRecordMoved: vi.fn() };
            renderStall(
                root,
                payView({
                    tokens,
                    prices: new Map([[TOKEN_ID, u.before], [OTHER, u.before]]),
                    overlay: { kind: 'pay-several' },
                    selectionOpen: true,
                    selection: choice,
                    ...(u.rate === undefined ? {} : { payRate: { ...u.rate } }),
                }),
                h,
            );
            const sheet = root.querySelector('[data-role="pay-several"]')!;
            const memo = encodeMultiPaymentMemoHex([...choice].map(([tokenId, quantity]) => ({ tokenId, quantity })));
            const memoHex = typeof memo === 'string' ? memo : memo !== undefined && 'hex' in memo ? memo.hex : undefined;
            const was = selectionSatsOf(choice, new Map([[TOKEN_ID, u.before], [OTHER, u.before]]), u.rate?.rate)!;
            expect(sheet.querySelector('[data-role="price"]')?.textContent).toBe(formatXec(was));

            now = records(new Map([[TOKEN_ID, u.after], [OTHER, u.before]]));
            recheckPaySheet(root);

            const sats = selectionSatsOf(choice, new Map([[TOKEN_ID, u.after], [OTHER, u.before]]), u.rate?.rate)!;
            expect(root.querySelector('[data-role="pay-several"]'), 'not rebuilt under the buyer').toBe(sheet);
            expect(sheet.querySelector('[data-role="price"]')?.textContent).toBe(formatXec(sats));
            expect(sheet.querySelector('[data-role="pay-lines"]')?.textContent, 'the line is the new quote').toContain(
                quoteFigure({ ...u.after, amount: u.after.amount * 2n }),
            );
            expect(sheet.querySelector('[data-role="pay-valve"]')?.textContent).toBe(copy.payItemsChangedUnpressed('Roasted Beans'));
            expect(sheet.querySelector('[data-role="pay-cashtab"]')?.textContent).toBe(copy.payFigure(formatXec(sats)));
            expect(pathOf(sheet), 'the code is the new total').toBe(codeFor(sats, memoHex));

            expect(pressForUrl(root, 'pay-cashtab'), 'the next press is absorbed').toBeUndefined();
            expect(h.onPayRecordMoved, 'a Pay press did it').toHaveBeenCalledWith(undefined, true, HANDED_BACK);
            expect(sheet.querySelector('[data-role="pay-valve"]')?.textContent, 'and the line asks for it again').toBe(
                copy.payItemsChanged('Roasted Beans'),
            );
            expect(pressForUrl(root, 'pay-cashtab'), 'a second tap inside the grace').toBeUndefined();
            vi.advanceTimersByTime(PAY_RECOMPOSE_GRACE_MS + 1);
            expect(pressForUrl(root, 'pay-cashtab')).toBe(cashtabPayUrl(ADDR, sats, memoHex));
        });
    }

    it('a record gone or in a unit this page does not paint: once, and no figure, code or Pay', () => {
        const xec = { code: 'xec', exponent: 2, amount: 500_000n } as TokenPrice;
        for (const c of [
            { name: 'gone', now: new Map<string, TokenPrice>(), line: copy.PAY_QUOTE_GONE },
            { name: 'unshown', now: new Map([[TOKEN_ID, { ...xec, code: 'zzz' }]]), line: copy.PAY_QUOTE_UNSHOWN },
        ]) {
            let now = records(new Map([[TOKEN_ID, xec]]));
            const root = document.createElement('div');
            const h = { ...handlers(), onPayRecords: () => now, onPayRecordMoved: vi.fn() };
            renderStall(root, payView({ prices: new Map([[TOKEN_ID, xec]]), overlay: { kind: 'pay', tokenId: TOKEN_ID } }), h);
            const sheet = root.querySelector('[data-role="pay"]') as HTMLElement;
            now = records(c.now);
            recheckPaySheet(root);
            expect(root.querySelector('[data-role="pay"]'), c.name).toBe(sheet);
            expect(sheet.querySelector('[data-role="pay-lost"]')?.textContent, c.name).toBe(c.line);
            expect(occurrences(sheet.textContent ?? '', c.line), `${c.name}: said once`).toBe(1);
            expect(sheet.querySelector('[data-role="pay-cashtab"]'), `${c.name}: no Pay`).toBeNull();
            expect(sheet.querySelector('[data-role="pay-wallet"]'), `${c.name}: no Pay`).toBeNull();
            expect(sheet.querySelector('[data-role="pay-qr"]'), `${c.name}: no code`).toBeNull();
            expect(sheet.querySelector('[data-role="price"]')?.closest('[hidden]'), `${c.name}: no figure`).not.toBeNull();
            if (c.name === 'unshown') {
                expect(sheet.textContent, 'the record is there: never said to be gone').not.toContain(copy.PAY_QUOTE_GONE);
            }
        }
        // The rebuilt sheet says it once too (the window, 2026-09-25).
        for (const [over, line] of [
            [{ prices: new Map(), payRecordMoved: [TOKEN_ID] }, copy.PAY_QUOTE_GONE],
            [{ prices: new Map([[TOKEN_ID, { ...xec, code: 'zzz' }]]), payRecordMoved: [TOKEN_ID] }, copy.PAY_QUOTE_UNSHOWN],
        ] as const) {
            const text = paint(payView({ overlay: { kind: 'pay', tokenId: TOKEN_ID }, ...over })).root.querySelector('[data-role="pay"]')?.textContent ?? '';
            expect(occurrences(text, line), line).toBe(1);
        }
    });

    it('Pay several: every chosen item gone says the owner’s sentence once, names who left, and composes nothing', () => {
        const xec = { code: 'xec', exponent: 2, amount: 500_000n } as TokenPrice;
        const tokens = new Map([[TOKEN_ID, BEANS], [OTHER, { ...BEANS, tokenId: OTHER, name: 'Green Tea' }]]);
        let now = records(new Map([[TOKEN_ID, xec], [OTHER, xec]]));
        const root = document.createElement('div');
        const h = { ...handlers(), onPayRecords: () => now, onPayRecordMoved: vi.fn() };
        renderStall(
            root,
            payView({
                tokens,
                prices: new Map([[TOKEN_ID, xec], [OTHER, xec]]),
                overlay: { kind: 'pay-several' },
                selectionOpen: true,
                selection: new Map([[TOKEN_ID, 1n], [OTHER, 1n]]),
            }),
            h,
        );
        const sheet = root.querySelector('[data-role="pay-several"]') as HTMLElement;
        // One leaves: it is named on the dropped line, never on the valve,
        // and — the whole of what the re-read did to the total — the line
        // asks the buyer to check it (CRITIC-CARRYOVER-3 item 2).
        now = records(new Map([[OTHER, xec]]));
        recheckPaySheet(root);
        expect(sheet.querySelector('[data-role="pay-several-dropped"]')?.textContent).toBe(
            copy.selectionDroppedCheck('Roasted Beans', 1),
        );
        expect(sheet.querySelector('[data-role="pay-valve"]')?.textContent ?? '', 'a moved item that left is not named twice').toBe('');
        expect(sheet.querySelector('[data-role="price"]')?.textContent).toBe(formatXec(satsForQuote(xec, 1n, undefined)!));
        expect(sheet.querySelector('[data-role="pay-cashtab"]')?.textContent, 'the new total is restated').toBe(
            copy.payFigure(formatXec(satsForQuote(xec, 1n, undefined)!)),
        );
        // Both leave.
        now = records(new Map());
        recheckPaySheet(root);
        expect(root.querySelector('[data-role="pay-several"]')).toBe(sheet);
        expect(sheet.querySelector('[data-role="pay-lost"]')?.textContent).toBe(copy.PAY_SEVERAL_GONE);
        expect(occurrences(sheet.textContent ?? '', copy.PAY_SEVERAL_GONE), 'said once').toBe(1);
        expect(sheet.querySelector('[data-role="pay-several-dropped"]')?.textContent).toBe(
            copy.selectionDroppedItems('Roasted Beans and Green Tea', 2),
        );
        expect(sheet.querySelector('[data-role="pay-cashtab"]')).toBeNull();
        expect(sheet.querySelector('[data-role="pay-qr"]')).toBeNull();
    });
});

describe('a-removed-item-never-comes-back-into-pay-several', () => {
    /**
     * The critic, CRITIC-CARRYOVER-4 item 3, at the sheet (the app's half —
     * the kept rank that makes the removal stay decided — is in
     * app.live.test.ts under the same name). A choice of Roasted Beans at
     * 5,000 and Green Tea at 3,000; a walk read to the end decides Roasted
     * Beans' removal; then a walk that stops at our page cap before that
     * removal answers with Roasted Beans absent and undecided — our gap.
     * The sheet had SEEN it leave, and put it back at the figure it was
     * opened on: 8,000 on the reset road (Green Tea unchanged), 8,500 on the
     * recompose road (Green Tea moved to 3,500), the memo naming Roasted
     * Beans and the dropped line gone.
     */
    const OTHER = '7d'.repeat(32);
    const beans = { code: 'xec', exponent: 2, amount: 500_000n } as TokenPrice;
    const tea = { code: 'xec', exponent: 2, amount: 300_000n } as TokenPrice;
    const teaMoved = { ...tea, amount: 350_000n };
    type Now = { prices: Map<string, TokenPrice>; known: boolean; complete: boolean; decided: Set<string> };
    const T = Date.UTC(2026, 8, 25, 12);
    afterEach(() => {
        vi.useRealTimers();
    });

    for (const road of ['reset', 'recompose'] as const) {
        it(`${road}: a capped read that never reached the removal leaves the item out`, () => {
            vi.useFakeTimers({ toFake: ['Date', 'performance'] });
            vi.setSystemTime(T);
            const tokens = new Map([[TOKEN_ID, BEANS], [OTHER, { ...BEANS, tokenId: OTHER, name: 'Green Tea' }]]);
            let now: Now = { prices: new Map([[TOKEN_ID, beans], [OTHER, tea]]), known: true, complete: true, decided: new Set() };
            const root = document.createElement('div');
            const h = { ...handlers(), onPayRecords: () => now, onPayRecordMoved: vi.fn() };
            renderStall(
                root,
                payView({
                    tokens,
                    prices: new Map([[TOKEN_ID, beans], [OTHER, tea]]),
                    overlay: { kind: 'pay-several' },
                    selectionOpen: true,
                    selection: new Map([[TOKEN_ID, 1n], [OTHER, 1n]]),
                }),
                h,
            );
            const sheet = root.querySelector('[data-role="pay-several"]')!;
            const figure = () => sheet.querySelector('[data-role="price"]')?.textContent;
            const dropped = () => sheet.querySelector('[data-role="pay-several-dropped"]')?.textContent ?? '';
            expect(figure()).toBe('8,000');

            // A walk read to the end decides the removal.
            now = { prices: new Map([[OTHER, tea]]), known: true, complete: true, decided: new Set([TOKEN_ID, OTHER]) };
            recheckPaySheet(root);
            expect(figure()).toBe('3,000');
            expect(dropped()).toContain('Roasted Beans');

            // The next walk stops at our cap before the removal: absent, undecided.
            const teaNow = road === 'reset' ? tea : teaMoved;
            now = {
                prices: new Map([[OTHER, teaNow]]),
                known: true,
                complete: false,
                decided: new Set(road === 'reset' ? [] : [OTHER]),
            };
            recheckPaySheet(root);
            const sats = satsForQuote(teaNow, 1n, undefined)!;
            expect(figure(), 'the removed item is not composed again').toBe(formatXec(sats));
            expect(sheet.querySelector('[data-role="pay-lines"]')?.textContent ?? '').not.toContain('Roasted Beans');
            expect(dropped(), 'and it is still said to be out').toContain('Roasted Beans');

            vi.advanceTimersByTime(60_000);
            vi.setSystemTime(T + 60_000);
            expect(pressForUrl(root, 'pay-cashtab'), 'the press pays what stayed, and its memo names it alone').toBe(
                cashtabPayUrl(ADDR, sats, encodePaymentMemoHex(OTHER, 1n)!),
            );
        });
    }
});

describe('a-press-inside-the-grace-is-absorbed-and-one-after-it-opens', () => {
    /**
     * The owner, 2026-09-25 (CRITIC-CARRYOVER-3 item 2), at the sheet; the
     * app's half — the absorbed press saying so — is in app.live.test.ts.
     * The press after an in-place recompose was absorbed however long after
     * it came: a buyer who read the new figure and its line and pressed a
     * minute later got a dead press. Only a press within
     * `PAY_RECOMPOSE_GRACE_MS` of the change is absorbed, timed by the
     * press's own `event.timeStamp` against the change's `performance.now()`
     * stamp — the page's monotonic clock (CRITIC-CARRYOVER-4 item 6), faked
     * here; a press after it opens the new figure. The in-place line asks
     * for no press: its first clause.
     */
    const OTHER = '7d'.repeat(32);
    const xec = { code: 'xec', exponent: 2, amount: 500_000n } as TokenPrice;
    const moved = { ...xec, amount: 900_000n };
    const again = { ...xec, amount: 700_000n };
    const records = (prices: ReadonlyMap<string, TokenPrice>) => ({
        prices,
        known: true,
        complete: true,
        decided: new Set<string>(),
    });
    afterEach(() => {
        vi.useRealTimers();
    });

    it('pins the grace by value', () => {
        expect(PAY_RECOMPOSE_GRACE_MS).toBe(1500);
    });

    for (const kind of ['pay', 'pay-several'] as const) {
        it(`${kind}: a press at the grace's last millisecond is absorbed, and one past it opens the new figure`, () => {
            vi.useFakeTimers({ toFake: ['performance'] });
            const tokens = new Map([[TOKEN_ID, BEANS], [OTHER, { ...BEANS, tokenId: OTHER, name: 'Green Tea' }]]);
            let now = records(new Map([[TOKEN_ID, xec], [OTHER, xec]]));
            const root = document.createElement('div');
            const h = { ...handlers(), onPayRecords: () => now, onPayRecordMoved: vi.fn() };
            renderStall(
                root,
                payView({
                    tokens,
                    prices: new Map([[TOKEN_ID, xec], [OTHER, xec]]),
                    overlay: kind === 'pay' ? { kind: 'pay', tokenId: TOKEN_ID } : { kind: 'pay-several' },
                    selectionOpen: true,
                    selection: new Map([[TOKEN_ID, 1n]]),
                }),
                h,
            );
            const sheet = root.querySelector(`[data-role="${kind}"]`)!;
            const memo = encodePaymentMemoHex(TOKEN_ID, 1n)!;
            const line = kind === 'pay' ? copy.PAY_QUOTE_CHANGED_UNPRESSED : copy.payItemsChangedUnpressed('Roasted Beans');

            now = records(new Map([[TOKEN_ID, moved], [OTHER, xec]]));
            recheckPaySheet(root);
            expect(sheet.querySelector('[data-role="pay-valve"]')?.textContent, 'in place, no press was made').toBe(line);
            vi.advanceTimersByTime(PAY_RECOMPOSE_GRACE_MS);
            expect(pressForUrl(root, 'pay-cashtab'), 'inside the grace: absorbed').toBeUndefined();
            expect(h.onPayRecordMoved, 'handed back to be said again').toHaveBeenCalledTimes(1);

            // Another re-read under the same sheet; the buyer presses after
            // the grace, over the figure and its line.
            vi.advanceTimersByTime(60_000);
            now = records(new Map([[TOKEN_ID, again], [OTHER, xec]]));
            recheckPaySheet(root);
            const sats = satsForQuote(again, 1n, undefined)!;
            expect(sheet.querySelector('[data-role="price"]')?.textContent).toBe(formatXec(sats));
            vi.advanceTimersByTime(PAY_RECOMPOSE_GRACE_MS + 1);
            expect(pressForUrl(root, 'pay-cashtab'), 'after the grace: the new figure opens').toBe(cashtabPayUrl(ADDR, sats, memo));
            expect(h.onPayRecordMoved, 'nothing handed back').toHaveBeenCalledTimes(1);
        });
    }

    it('a press is timed by its own event, not by when the handler ran', () => {
        // A click queued behind a long task: pressed inside the grace, its
        // handler runs after it. The press's own `timeStamp` decides.
        vi.useFakeTimers({ toFake: ['performance'] });
        let now = records(new Map([[TOKEN_ID, xec]]));
        const root = document.createElement('div');
        const h = { ...handlers(), onPayRecords: () => now, onPayRecordMoved: vi.fn() };
        renderStall(root, payView({ prices: new Map([[TOKEN_ID, xec]]), overlay: { kind: 'pay', tokenId: TOKEN_ID } }), h);
        now = records(new Map([[TOKEN_ID, moved]]));
        recheckPaySheet(root);
        vi.advanceTimersByTime(200);
        const press = new MouseEvent('click', { bubbles: true, cancelable: true });
        vi.advanceTimersByTime(5_000);
        const open = vi.spyOn(window, 'open').mockImplementation(() => null);
        root.querySelector('[data-role="pay-cashtab"]')!.dispatchEvent(press);
        expect(open, 'pressed 200 ms after the change: absorbed').not.toHaveBeenCalled();
        open.mockRestore();
    });
});

describe('a-double-tap-that-opens-the-sheet-opens-no-wallet', () => {
    /**
     * The owner, 2026-09-25 (CRITIC-CARRYOVER-6 item 2), at the sheet; the
     * app's half — every road that opens a sheet stamping its first paint —
     * is in app.live.test.ts under the same name. A Pay press within
     * `PAY_OPEN_GUARD_MS` of the sheet's first paint (`payOpenedAt`) is the
     * second tap of the double tap that opened it and is ignored SILENTLY:
     * no wallet, no record asked, nothing handed back, no line, nothing
     * spoken. A press past it opens the figure on screen. The clock is
     * faked (`toFake: ['performance']`).
     */
    afterEach(() => {
        vi.useRealTimers();
    });
    const xec = { code: 'xec', exponent: 2, amount: 500_000n } as TokenPrice;

    it('pins the guard by value', () => {
        expect(PAY_OPEN_GUARD_MS).toBe(500);
    });

    for (const kind of ['pay', 'pay-several'] as const) {
        it(`${kind}: a press at the guard's last millisecond is ignored silently, and one past it opens`, () => {
            vi.useFakeTimers({ toFake: ['performance'] });
            const root = document.createElement('div');
            const h = {
                ...handlers(),
                onPayRecords: vi.fn(() => ({
                    prices: new Map([[TOKEN_ID, xec]]),
                    known: true,
                    complete: true,
                    decided: new Set<string>(),
                })),
                onPayRecordMoved: vi.fn(),
                onPayFigureChanged: vi.fn(),
                onPayWalletOpened: vi.fn(),
            };
            renderStall(
                root,
                payView({
                    prices: new Map([[TOKEN_ID, xec]]),
                    overlay: kind === 'pay' ? { kind: 'pay', tokenId: TOKEN_ID } : { kind: 'pay-several' },
                    selectionOpen: true,
                    selection: new Map([[TOKEN_ID, 1n]]),
                    payOpenedAt: performance.now(),
                }),
                h,
            );
            const sheet = root.querySelector(`[data-role="${kind}"]`)!;
            const valve = sheet.querySelector('[data-role="pay-valve"]') as HTMLElement;
            const said = document.getElementById('sr-live')?.textContent ?? '';
            vi.advanceTimersByTime(PAY_OPEN_GUARD_MS);
            expect(pressForUrl(root, 'pay-cashtab'), 'the guard’s last millisecond: no wallet').toBeUndefined();
            expect(h.onPayRecords, 'nothing asked').not.toHaveBeenCalled();
            expect(h.onPayRecordMoved, 'nothing handed back').not.toHaveBeenCalled();
            expect(h.onPayFigureChanged).not.toHaveBeenCalled();
            expect(h.onPayWalletOpened).not.toHaveBeenCalled();
            expect(valve.hidden, 'no line').toBe(true);
            expect(document.getElementById('sr-live')?.textContent ?? '', 'nothing spoken').toBe(said);
            expect(root.querySelector(`[data-role="${kind}"]`), 'the same sheet').toBe(sheet);

            vi.advanceTimersByTime(1);
            const sats = satsForQuote(xec, 1n, undefined)!;
            expect(pressForUrl(root, 'pay-cashtab'), 'past it: the figure on screen').toBe(
                // One item on Pay several writes the single memo shape.
                cashtabPayUrl(ADDR, sats, encodePaymentMemoHex(TOKEN_ID, 1n)!),
            );
            expect(sheet.querySelector('[data-role="price"]')?.textContent).toBe(formatXec(sats));
        });
    }
});

describe('a-double-tap-over-a-valve-or-refresh-answer-opens-nothing', () => {
    /**
     * CRITIC-CARRYOVER-5 item 1, and the owner's standing rule: every Pay
     * press within `PAY_RECOMPOSE_GRACE_MS` of any change of the figure on
     * screen opens nothing, a double tap included, and a rate answer that
     * moves the figure is such a change — the valve's answer and the
     * refresh control's alike. Both tails ended in `refresh()` with no
     * stamp, so the second tap of a double tap over an aged rate opened the
     * figure the valve had painted 150 ms earlier. The answer's figure now
     * stamps a sheet-local grace (`rateChangedAtMs`), and a press inside it
     * is absorbed IN PLACE: nothing is handed to the app, the valve's line
     * stands and is spoken again, and the buyer's quantity stays. A press
     * after the grace opens the figure on screen. The clock is held
     * (`toFake: ['performance']`): the grace is a stamp on
     * `performance.now()` against the press's own `event.timeStamp`, which
     * happy-dom takes from the same clock.
     */
    const aged = { rate: scaleRate(0.00002)!, atMs: Date.now() - PAY_RATE_MAX_AGE_MS - 10_000 };
    const answer = scaleRate(0.000025)!;
    const records = {
        prices: new Map([[TOKEN_ID, QUOTE_USD as TokenPrice]]),
        known: true,
        complete: true,
        decided: new Set<string>(),
    };
    afterEach(() => {
        vi.useRealTimers();
    });

    for (const kind of ['pay', 'pay-several'] as const) {
        for (const road of ['valve', 'refresh'] as const) {
            it(`${kind}, the ${road}’s answer: a second tap inside the grace is absorbed in place, and a press after it opens the figure on screen`, async () => {
                vi.useFakeTimers({ toFake: ['performance'] });
                const root = mountedRoot();
                const count = kind === 'pay' ? 3n : 1n;
                const h = {
                    ...handlers(),
                    onPayRecords: () => records,
                    onPayRecordMoved: vi.fn(),
                    onPayFigureChanged: vi.fn(),
                    onPayRate: vi.fn(async () => ({ rate: answer, atMs: Date.now() })),
                };
                renderStall(
                    root,
                    payView({
                        overlay: kind === 'pay' ? { kind: 'pay', tokenId: TOKEN_ID } : { kind: 'pay-several' },
                        selectionOpen: true,
                        selection: new Map([[TOKEN_ID, count]]),
                        payQuantity: count,
                        payRate: road === 'valve' ? aged : { rate: aged.rate, atMs: Date.now() },
                    }),
                    h,
                );
                const sheet = root.querySelector(`[data-role="${kind}"]`)!;
                const figure = (): string | undefined => sheet.querySelector('[data-role="price"]')?.textContent ?? undefined;
                const valve = (): string | undefined => sheet.querySelector('[data-role="pay-valve"]')?.textContent ?? undefined;
                const was = satsForQuote(QUOTE_USD, count, aged.rate)!;
                const now = satsForQuote(QUOTE_USD, count, answer)!;
                expect(now, 'the answer moves the figure').not.toBe(was);
                expect(figure()).toBe(formatXec(was));

                if (road === 'valve') {
                    expect(pressForUrl(root, 'pay-cashtab'), 'tap 1 over an aged rate: the valve asks').toBeUndefined();
                } else {
                    (sheet.querySelector('[data-role="pay-refresh"]') as HTMLElement).click();
                }
                await new Promise((resolve) => setTimeout(resolve, 0));
                expect(h.onPayRate).toHaveBeenCalledTimes(1);
                expect(figure(), 'the answer is on screen').toBe(formatXec(now));
                const line = road === 'valve' ? copy.PAY_RATE_MOVED : copy.PAY_RATE_REFRESHED;
                expect(valve()).toBe(line);

                vi.advanceTimersByTime(150);
                expect(pressForUrl(root, 'pay-cashtab'), 'tap 2, 150 ms after the new figure: absorbed').toBeUndefined();
                vi.advanceTimersByTime(PAY_RECOMPOSE_GRACE_MS - 150);
                expect(pressForUrl(root, 'pay-cashtab'), 'at the grace’s last millisecond: absorbed').toBeUndefined();
                expect(h.onPayRecordMoved, 'absorbed in place: nothing handed back').not.toHaveBeenCalled();
                expect(h.onPayFigureChanged, 'the record did not move').not.toHaveBeenCalled();
                expect(h.onPayRate, 'no second ask').toHaveBeenCalledTimes(1);
                expect(valve(), 'the valve’s line stands').toBe(line);
                expect(document.getElementById('sr-live')?.textContent?.trim(), 'and is spoken again').toBe(line);
                expect(figure(), 'the figure stands').toBe(formatXec(now));
                if (kind === 'pay') {
                    expect((sheet.querySelector('[data-role="pay-quantity"]') as HTMLInputElement).value, 'the quantity stays').toBe('3');
                }

                vi.advanceTimersByTime(1);
                const memo = encodePaymentMemoHex(TOKEN_ID, count)!;
                expect(pressForUrl(root, 'pay-cashtab'), 'after the grace: the figure on screen opens').toBe(
                    cashtabPayUrl(ADDR, now, memo),
                );
            });
        }
    }

    it('an answer that leaves the figure where it was starts no grace', async () => {
        vi.useFakeTimers({ toFake: ['performance'] });
        const root = mountedRoot();
        const h = {
            ...handlers(),
            onPayRecords: () => records,
            onPayRecordMoved: vi.fn(),
            onPayRate: vi.fn(async () => ({ rate: aged.rate, atMs: Date.now() })),
        };
        renderStall(root, payView({ overlay: { kind: 'pay', tokenId: TOKEN_ID }, payRate: { ...aged, atMs: Date.now() } }), h);
        (root.querySelector('[data-role="pay-refresh"]') as HTMLElement).click();
        await new Promise((resolve) => setTimeout(resolve, 0));
        vi.advanceTimersByTime(100);
        const sats = satsForQuote(QUOTE_USD, 1n, aged.rate)!;
        expect(pressForUrl(root, 'pay-cashtab'), 'the figure did not change: the press opens it').toBe(
            cashtabPayUrl(ADDR, sats, encodePaymentMemoHex(TOKEN_ID, 1n)!),
        );
    });
});

describe('a-rate-answer-after-a-change-in-place-says-its-own-line', () => {
    /**
     * CRITIC-CARRYOVER-6 item 4, at the sheet (the critic's N2); the app's
     * half — the line riding the paint that replaces the sheet — is in
     * app.live.test.ts under the same name. After a change in place
     * ("This quote changed … — check the figure"), a later valve answer
     * that moved the figure was still said in that stale record line, and a
     * press inside its grace re-spoke it: two Pay presses absorbed and no
     * line asking for another. The newer of the two lines stands now: a
     * rate answer after a change says its own line, a change after an
     * answer says the record's, and an absorbed press repeats whichever
     * stands — in place (the rate's grace) or on its way back to the app
     * (the record's), when the rate's line rides the hand-back.
     */
    const aged = { rate: scaleRate(0.00002)!, atMs: Date.now() - PAY_RATE_MAX_AGE_MS - 10_000 };
    const answer = scaleRate(0.000025)!;
    const at = (amount: bigint) => ({
        prices: new Map([[TOKEN_ID, { ...QUOTE_USD, amount } as TokenPrice]]),
        known: true,
        complete: true,
        decided: new Set<string>(),
    });
    afterEach(() => {
        vi.useRealTimers();
    });
    const setUp = (kind: 'pay' | 'pay-several', road: 'valve' | 'refresh') => {
        vi.useFakeTimers({ toFake: ['performance'] });
        const root = mountedRoot();
        let now = at(500n);
        const h = {
            ...handlers(),
            onPayRecords: () => now,
            onPayRecordMoved: vi.fn(),
            onPayFigureChanged: vi.fn(),
            onPayRate: vi.fn(async () => ({ rate: answer, atMs: Date.now() })),
        };
        renderStall(
            root,
            payView({
                overlay: kind === 'pay' ? { kind: 'pay', tokenId: TOKEN_ID } : { kind: 'pay-several' },
                selectionOpen: true,
                selection: new Map([[TOKEN_ID, 1n]]),
                payRate: road === 'valve' ? aged : { rate: aged.rate, atMs: Date.now() },
            }),
            h,
        );
        const sheet = root.querySelector(`[data-role="${kind}"]`)!;
        return {
            root,
            h,
            sheet,
            move: (amount: bigint) => {
                now = at(amount);
                recheckPaySheet(root);
            },
            line: (): string | undefined => sheet.querySelector('[data-role="pay-valve"]')?.textContent ?? undefined,
            spoken: (): string | undefined => document.getElementById('sr-live')?.textContent?.trim(),
            ask: async (): Promise<void> => {
                if (road === 'valve') {
                    expect(pressForUrl(root, 'pay-cashtab'), 'the valve asks').toBeUndefined();
                } else {
                    (sheet.querySelector('[data-role="pay-refresh"]') as HTMLElement).click();
                }
                await new Promise((resolve) => setTimeout(resolve, 0));
            },
            recordLine: kind === 'pay' ? copy.PAY_QUOTE_CHANGED_UNPRESSED : copy.payItemsChangedUnpressed('Roasted Beans'),
            pressedRecordLine: kind === 'pay' ? copy.PAY_QUOTE_CHANGED : copy.payItemsChanged('Roasted Beans'),
            rateLine: road === 'valve' ? copy.PAY_RATE_MOVED : copy.PAY_RATE_REFRESHED,
            outcome: road === 'valve' ? 'moved' : 'refreshed',
        };
    };

    for (const kind of ['pay', 'pay-several'] as const) {
        for (const road of ['valve', 'refresh'] as const) {
            it(`${kind}, the ${road}: after a change in place its own line stands, a press in its grace repeats it, and a change after it says the record's`, async () => {
                const s = setUp(kind, road);
                s.move(600n);
                expect(s.line(), 'the change in place').toBe(s.recordLine);
                vi.advanceTimersByTime(5_000);
                await s.ask();
                expect(s.line(), 'the answer moved the figure: its own line, not the stale one').toBe(s.rateLine);

                vi.advanceTimersByTime(150);
                expect(pressForUrl(s.root, 'pay-cashtab'), 'a press inside its grace').toBeUndefined();
                expect(s.line()).toBe(s.rateLine);
                expect(s.spoken(), 'repeats the line that stands').toBe(s.rateLine);
                expect(s.h.onPayRecordMoved, 'absorbed in place').not.toHaveBeenCalled();

                // A change after the answer: the record's line is the newer.
                vi.advanceTimersByTime(5_000);
                s.move(700n);
                expect(s.line()).toBe(s.recordLine);
                vi.advanceTimersByTime(150);
                expect(pressForUrl(s.root, 'pay-cashtab'), 'inside the record grace').toBeUndefined();
                expect(s.line(), 'the owner’s whole sentence after an absorbed Pay press').toBe(s.pressedRecordLine);
                expect(s.spoken()).toBe(s.pressedRecordLine);
                expect(s.h.onPayRecordMoved, 'handed back with no valve line riding it').toHaveBeenCalledWith(
                    kind === 'pay' ? TOKEN_ID : undefined,
                    true,
                    expect.not.objectContaining({ outcome: expect.anything() }),
                );
            });
        }
        // Only the refresh control can answer inside a record's grace: a
        // valve press there is itself absorbed, and a change during the
        // valve's ask hands the sheet back before any answer is taken.
        it(`${kind}, the refresh: a press in the record's grace, after an answer newer than the change, repeats the answer's line and hands it back`, async () => {
            const s = setUp(kind, 'refresh');
            s.move(600n);
            vi.advanceTimersByTime(50);
            await s.ask();
            expect(s.line(), 'the answer is newer than the change').toBe(s.rateLine);
            vi.advanceTimersByTime(700);
            expect(pressForUrl(s.root, 'pay-cashtab'), 'inside the record grace').toBeUndefined();
            expect(s.line(), 'the line that stood stands').toBe(s.rateLine);
            expect(s.spoken(), 'and is repeated').toBe(s.rateLine);
            expect(s.h.onPayRecordMoved).toHaveBeenCalledWith(
                kind === 'pay' ? TOKEN_ID : undefined,
                true,
                expect.objectContaining({ outcome: s.outcome }),
            );
        });
    }
});

describe('a-recompose-that-changes-nothing-does-not-cancel-a-rate-answer', () => {
    /**
     * CRITIC-CARRYOVER-5 item 6, the critic's sequence V3. `composedAt` was
     * bumped at the top of `recompose`, before the check that finds nothing
     * changed on screen. On Pay several, Roasted Beans has already left the
     * choice (it moved to XEC; the choice was made in USD). While the
     * valve's ask — or the refresh control's — is out, Roasted Beans is
     * re-priced again: a re-read that moves only an item already out of the
     * choice changes nothing on screen, starts no grace and says nothing.
     * But the bump told the ask's tail its answer was stale: the answer was
     * thrown away, the sheet handed back as if a Pay press had found the
     * records moved, and the app painted the fresh rate's figure with no
     * grace and without the valve's line. Only a recompose that changed
     * something bumps it now, and the answer is taken, with its line.
     */
    const OTHER = '7c'.repeat(32);
    const tokens = new Map([
        [TOKEN_ID, BEANS],
        [OTHER, { ...BEANS, tokenId: OTHER, name: 'Green Tea' }],
    ]);
    const usd = (amount: bigint) => ({ code: 'usd', exponent: 2, amount }) as TokenPrice;
    const xec = (amount: bigint) => ({ code: 'xec', exponent: 2, amount }) as TokenPrice;
    const records = (prices: ReadonlyMap<string, TokenPrice>) => ({
        prices,
        known: true,
        complete: true,
        decided: new Set<string>(),
    });
    const held = scaleRate(0.00002)!;
    const answer = scaleRate(0.000025)!;
    afterEach(() => {
        vi.useRealTimers();
    });

    for (const road of ['valve', 'refresh'] as const) {
        it(`the ${road}’s answer is taken over an out-of-choice re-price, with its line`, async () => {
            vi.useFakeTimers({ toFake: ['performance'] });
            let now = records(new Map([[TOKEN_ID, usd(500n)], [OTHER, usd(300n)]]));
            let reply: (value: { rate: bigint; atMs: number }) => void = () => undefined;
            const root = mountedRoot();
            const h = {
                ...handlers(),
                onPayRecords: () => now,
                onPayRecordMoved: vi.fn(),
                onPayFigureChanged: vi.fn(),
                onPayRate: vi.fn(
                    () =>
                        new Promise<{ rate: bigint; atMs: number }>((resolve) => {
                            reply = resolve;
                        }),
                ),
            };
            renderStall(
                root,
                payView({
                    tokens,
                    prices: now.prices,
                    overlay: { kind: 'pay-several' },
                    selectionOpen: true,
                    selection: new Map([[TOKEN_ID, 1n], [OTHER, 1n]]),
                    payRate: { rate: held, atMs: road === 'valve' ? Date.now() - PAY_RATE_MAX_AGE_MS - 10_000 : Date.now() },
                }),
                h,
            );
            const sheet = root.querySelector('[data-role="pay-several"]')!;
            // Roasted Beans moves to XEC: out of the choice, chosen in USD.
            now = records(new Map([[TOKEN_ID, xec(900_000n)], [OTHER, usd(300n)]]));
            recheckPaySheet(root);
            expect(sheet.querySelector('[data-role="pay-several-dropped"]')?.textContent ?? '').toContain('Roasted Beans');
            vi.advanceTimersByTime(10_000);
            if (road === 'valve') {
                expect(pressForUrl(root, 'pay-cashtab'), 'an aged rate: the valve asks').toBeUndefined();
            } else {
                (sheet.querySelector('[data-role="pay-refresh"]') as HTMLElement).click();
            }
            expect(h.onPayRate).toHaveBeenCalledTimes(1);
            // Roasted Beans, already out, is re-priced while the ask is out.
            now = records(new Map([[TOKEN_ID, xec(950_000n)], [OTHER, usd(300n)]]));
            recheckPaySheet(root);
            const changes = h.onPayFigureChanged.mock.calls.length;
            reply({ rate: answer, atMs: Date.now() });
            await new Promise((resolve) => setTimeout(resolve, 0));
            expect(h.onPayRecordMoved, 'nothing handed back').not.toHaveBeenCalled();
            expect(h.onPayFigureChanged.mock.calls.length, 'no record change was stamped').toBe(changes);
            const sats = satsForQuote(usd(300n), 1n, answer)!;
            expect(sheet.querySelector('[data-role="price"]')?.textContent, 'the answer is composed').toBe(formatXec(sats));
            expect(sheet.querySelector('[data-role="pay-valve"]')?.textContent, 'with its line').toBe(
                road === 'valve' ? copy.PAY_RATE_MOVED : copy.PAY_RATE_REFRESHED,
            );
            vi.advanceTimersByTime(PAY_RECOMPOSE_GRACE_MS + 1);
            expect(pressForUrl(root, 'pay-cashtab'), 'and after the grace it opens').toBe(
                cashtabPayUrl(ADDR, sats, encodePaymentMemoHex(OTHER, 1n)!),
            );
        });
    }
});

describe('a-rate-answer-that-hides-the-focused-control-keeps-focus-in-the-sheet', () => {
    /**
     * CRITIC-CARRYOVER-5 item 7. A change in place kept focus in the dialog
     * (`speakRecompose`), but the rate tails did not go through it: a
     * refresh the feed did not answer hides the rate row with the refresh
     * control in it, and a valve answer with no rate hides the Pay controls
     * — and focus stayed on a hidden control, which a browser drops onto the
     * page behind the dialog. Both tails keep focus in the sheet now
     * (`keepFocusIn`): on the line that says what happened, else the head.
     * Measured in happy-dom, which leaves focus on the hidden control rather
     * than moving it — so "not under a hidden ancestor" is what fails.
     */
    const records = {
        prices: new Map([[TOKEN_ID, QUOTE_USD as TokenPrice]]),
        known: true,
        complete: true,
        decided: new Set<string>(),
    };
    const fresh = { rate: scaleRate(0.00002)!, atMs: Date.now() };
    const aged = { rate: fresh.rate, atMs: Date.now() - PAY_RATE_MAX_AGE_MS - 10_000 };

    for (const kind of ['pay', 'pay-several'] as const) {
        // A refresh the feed did not answer no longer hides its control
        // (CRITIC-CARRYOVER-7 item 3): that road is
        // `a-sheet-with-no-rate-offers-a-way-to-ask-again`'s.
        for (const road of ['a valve answer with no rate'] as const) {
            it(`${kind}, ${road}: focus moves to the valve's line, inside the sheet`, async () => {
                const root = mountedRoot();
                const h = {
                    ...handlers(),
                    onPayRecords: () => records,
                    onPayRecordMoved: vi.fn(),
                    onPayRate: vi.fn(async () => ({ why: 'no-answer' as const })),
                };
                renderStall(
                    root,
                    payView({
                        overlay: kind === 'pay' ? { kind: 'pay', tokenId: TOKEN_ID } : { kind: 'pay-several' },
                        selectionOpen: true,
                        selection: new Map([[TOKEN_ID, 1n]]),
                        payRate: road === 'a valve answer with no rate' ? aged : fresh,
                    }),
                    h,
                );
                const sheet = root.querySelector(`[data-role="${kind}"]`) as HTMLElement;
                const control = sheet.querySelector(
                    road === 'a valve answer with no rate' ? '[data-role="pay-cashtab"]' : '[data-role="pay-refresh"]',
                ) as HTMLElement;
                // The sheet takes focus on open (a microtask); the buyer
                // then moves it to the control.
                await Promise.resolve();
                control.focus();
                expect(document.activeElement, 'focus starts on the control').toBe(control);
                const open = vi.spyOn(window, 'open').mockImplementation(() => null);
                control.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
                await new Promise((resolve) => setTimeout(resolve, 0));
                expect(open, 'nothing opened').not.toHaveBeenCalled();
                open.mockRestore();
                expect(h.onPayRate).toHaveBeenCalledTimes(1);
                expect(control.closest('[hidden]'), 'the answer hid the control').not.toBeNull();
                const active = document.activeElement as HTMLElement | null;
                expect(active !== null && sheet.contains(active), 'focus is inside the sheet').toBe(true);
                expect(active?.closest('[hidden]') ?? null, 'and on nothing hidden').toBeNull();
                const valve = sheet.querySelector('[data-role="pay-valve"]');
                // No Pay on the sheet: the first clause, and no "press again"
                // (`the-valve-asks-for-the-pay-press-only-where-pay-stands`).
                expect(valve?.textContent).toBe(copy.PAY_RATE_UNAVAILABLE_NO_PAY);
                expect(active, 'on the line that says what happened').toBe(valve);
            });
        }
    }

    it('focus a rate answer did not take away stays where it was', async () => {
        const root = mountedRoot();
        const h = {
            ...handlers(),
            onPayRecords: () => records,
            onPayRate: vi.fn(async () => ({ rate: scaleRate(0.000025)!, atMs: Date.now() })),
        };
        renderStall(root, payView({ overlay: { kind: 'pay', tokenId: TOKEN_ID }, payRate: fresh }), h);
        const refresh = root.querySelector('[data-role="pay-refresh"]') as HTMLElement;
        await Promise.resolve();
        refresh.focus();
        refresh.click();
        await new Promise((resolve) => setTimeout(resolve, 0));
        expect(document.activeElement).toBe(refresh);
    });
});

describe('a-sheet-with-no-rate-offers-a-way-to-ask-again', () => {
    /**
     * CRITIC-CARRYOVER-7 item 3, the window's decision by recommendation.
     * `PAY_NO_RATE_WHY` says "no link and no code until a price arrives", and
     * `PAY_RATE_IMPLAUSIBLE_WHY` "until a plausible price arrives" — but a
     * read with no rate (the open's ask, the valve's, the refresh control's)
     * hid the rate row, and the refresh control with it: nothing on the
     * sheet would ever fetch the price the sentence promised. The row now
     * stays while there is no rate and no ask out, its label empty, so the
     * way on is on the sheet and the sentence is true; pressing it asks
     * once. With a control to press, the valve's line asks for that press.
     */
    const records = {
        prices: new Map([[TOKEN_ID, QUOTE_USD as TokenPrice]]),
        known: true,
        complete: true,
        decided: new Set<string>(),
    };
    const fresh = { rate: scaleRate(0.00002)!, atMs: Date.now() };
    const aged = { rate: fresh.rate, atMs: Date.now() - PAY_RATE_MAX_AGE_MS - 10_000 };
    const answer = scaleRate(0.000025)!;

    for (const kind of ['pay', 'pay-several'] as const) {
        for (const road of ['open', 'valve', 'refresh'] as const) {
            for (const why of ['no-answer', 'implausible'] as const) {
                it(`${kind}, the ${road}’s read, ${why}: the refresh control stays, and pressing it asks once`, async () => {
                    const root = mountedRoot();
                    const answers: Array<{ why: typeof why } | { rate: bigint; atMs: number }> = [
                        ...(road === 'open' ? [] : [{ why }]),
                        { rate: answer, atMs: Date.now() },
                    ];
                    const h = {
                        ...handlers(),
                        onPayRecords: () => records,
                        onPayRecordMoved: vi.fn(),
                        onPayRate: vi.fn(async () => answers.shift()),
                    };
                    renderStall(
                        root,
                        payView({
                            overlay: kind === 'pay' ? { kind: 'pay', tokenId: TOKEN_ID } : { kind: 'pay-several' },
                            selectionOpen: true,
                            selection: new Map([[TOKEN_ID, 1n]]),
                            // The open's ask that got no rate is the app's:
                            // the sheet is painted with no rate and its reason.
                            ...(road === 'open'
                                ? { payRateWhy: why }
                                : { payRate: road === 'valve' ? aged : fresh }),
                        }),
                        h,
                    );
                    const sheet = root.querySelector(`[data-role="${kind}"]`) as HTMLElement;
                    const visible = (role: string): boolean => {
                        const node = sheet.querySelector(`[data-role="${role}"]`);
                        return node !== null && node.closest('[hidden]') === null;
                    };
                    if (road !== 'open') {
                        const control = sheet.querySelector(
                            road === 'valve' ? '[data-role="pay-cashtab"]' : '[data-role="pay-refresh"]',
                        ) as HTMLElement;
                        // The sheet takes focus on open (a microtask); the
                        // buyer then moves it to the control.
                        await Promise.resolve();
                        control.focus();
                        const open = vi.spyOn(window, 'open').mockImplementation(() => null);
                        control.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
                        await new Promise((resolve) => setTimeout(resolve, 0));
                        expect(open, 'nothing opened').not.toHaveBeenCalled();
                        open.mockRestore();
                        expect(h.onPayRate).toHaveBeenCalledTimes(1);
                        if (road === 'refresh') {
                            // Hidden while its own ask was out, focus kept in
                            // the dialog meanwhile and given back with the
                            // answer (`a-refresh-ask-out-says-asking-and-cannot-ask-twice`).
                            expect(document.activeElement, 'the control is back, and focus on it').toBe(control);
                        }
                    }

                    expect(visible('pay-cashtab') || visible('pay-wallet'), 'no figure, so no Pay').toBe(false);
                    expect(sheet.textContent, 'the sentence that promises a price').toContain(copy.PAY_RATE_WHY_TEXT[why]);
                    expect(visible('pay-refresh'), 'and the way to ask for one').toBe(true);
                    const valve = sheet.querySelector('[data-role="pay-valve"]') as HTMLElement;
                    if (road === 'open') {
                        expect(valve.closest('[hidden]'), 'no press was made: no valve line').not.toBeNull();
                    } else {
                        // No Pay on the sheet: no "press again" — the refresh
                        // control names itself (CRITIC-CARRYOVER-8 item 4).
                        expect(valve.textContent, 'the first clause, asking for no Pay press').toBe(
                            why === 'no-answer' ? copy.PAY_RATE_UNAVAILABLE_NO_PAY : copy.PAY_RATE_IMPLAUSIBLE_NO_PAY,
                        );
                    }

                    const asked = h.onPayRate.mock.calls.length;
                    (sheet.querySelector('[data-role="pay-refresh"]') as HTMLElement).click();
                    await new Promise((resolve) => setTimeout(resolve, 0));
                    expect(h.onPayRate.mock.calls.length - asked, 'one press, one ask').toBe(1);
                    expect(sheet.querySelector('[data-role="price"]')?.textContent, 'the price arrived').toBe(
                        formatXec(satsForQuote(QUOTE_USD, 1n, answer)!),
                    );
                    expect(visible('pay-cashtab'), 'and Pay with it').toBe(true);
                });
            }
        }
    }

    it('while an ask is out, no second control asks again', () => {
        const root = mountedRoot();
        renderStall(root, payView({ overlay: { kind: 'pay', tokenId: TOKEN_ID }, payRateAsking: true }), {
            ...handlers(),
            onPayRecords: () => records,
        });
        const sheet = root.querySelector('[data-role="pay"]') as HTMLElement;
        expect(sheet.textContent).toContain(copy.PAY_RATE_ASKING);
        expect(sheet.querySelector('[data-role="pay-refresh"]')?.closest('[hidden]')).not.toBeNull();
    });

    it('a staged sheet with nothing to press says a line that asks for none', () => {
        // Staged from the view (an ask out, beside a valve outcome): no Pay,
        // and the refresh control hidden while the ask is out.
        const root = mountedRoot();
        renderStall(
            root,
            payView({ overlay: { kind: 'pay', tokenId: TOKEN_ID }, payRateAsking: true, payRateOutcome: 'unavailable' }),
            { ...handlers(), onPayRecords: () => records },
        );
        expect(root.querySelector('[data-role="pay-refresh"]')?.closest('[hidden]')).not.toBeNull();
        expect(root.querySelector('[data-role="pay-valve"]')?.textContent).toBe(copy.PAY_RATE_UNAVAILABLE_NO_PAY);
    });

    it('where a Pay control stands, the line that asks for the press is kept', () => {
        const root = mountedRoot();
        renderStall(
            root,
            payView({
                overlay: { kind: 'pay', tokenId: TOKEN_ID },
                payRate: fresh,
                payRateOutcome: 'unavailable',
            }),
            { ...handlers(), onPayRecords: () => records },
        );
        expect(root.querySelector('[data-role="pay-cashtab"]')?.closest('[hidden]')).toBeNull();
        expect(root.querySelector('[data-role="pay-valve"]')?.textContent).toBe(copy.PAY_RATE_UNAVAILABLE);
    });
});

describe('the-valve-asks-for-the-pay-press-only-where-pay-stands', () => {
    /**
     * CRITIC-CARRYOVER-8 item 4, the window's copy call. After the valve's
     * refetch got no answer — or a refused one — Pay is gone with the
     * figure, and the controls left are "Get a fresh price", Edit and Close;
     * the line read "No fresh price \u2014 press again", and "again" names the
     * Pay press the buyer cannot repeat. Wherever Pay is not on the sheet,
     * the line says its first clause alone; where Pay stands, it keeps its
     * ask. Both sheets.
     */
    const records = {
        prices: new Map([[TOKEN_ID, QUOTE_USD as TokenPrice]]),
        known: true,
        complete: true,
        decided: new Set<string>(),
    };
    const aged = { rate: scaleRate(0.00002)!, atMs: Date.now() - PAY_RATE_MAX_AGE_MS - 10_000 };

    for (const kind of ['pay', 'pay-several'] as const) {
        for (const why of ['no-answer', 'implausible'] as const) {
            it(`${kind}, the valve's refetch ${why === 'no-answer' ? 'unanswered' : 'refused'}: no Pay, so no "press again"`, async () => {
                const root = mountedRoot();
                const h = {
                    ...handlers(),
                    onPayRecords: () => records,
                    onPayRecordMoved: vi.fn(),
                    onPayRate: vi.fn(async () => ({ why })),
                };
                renderStall(
                    root,
                    payView({
                        overlay: kind === 'pay' ? { kind: 'pay', tokenId: TOKEN_ID } : { kind: 'pay-several' },
                        selectionOpen: true,
                        selection: new Map([[TOKEN_ID, 1n]]),
                        payRate: aged,
                    }),
                    h,
                );
                expect(pressForUrl(root, 'pay-cashtab'), 'over an aged rate: the valve asks').toBeUndefined();
                await new Promise((resolve) => setTimeout(resolve, 0));
                const sheet = root.querySelector(`[data-role="${kind}"]`) as HTMLElement;
                const shown = [...sheet.querySelectorAll('button')].filter((b) => b.closest('[hidden]') === null);
                expect(shown.some((b) => b.getAttribute('data-role') === 'pay-cashtab'), 'no Pay on the sheet').toBe(false);
                expect(shown.some((b) => b.getAttribute('data-role') === 'pay-refresh'), 'the refresh control stays').toBe(
                    true,
                );
                const line = sheet.querySelector('[data-role="pay-valve"]')?.textContent ?? '';
                expect(line).toBe(why === 'no-answer' ? copy.PAY_RATE_UNAVAILABLE_NO_PAY : copy.PAY_RATE_IMPLAUSIBLE_NO_PAY);
                expect(line).not.toMatch(/again/i);
                expect(copy.PAY_VALVE_TEXT[why === 'no-answer' ? 'unavailable' : 'implausible']).toBe(`${line} \u2014 press again`);
            });
        }

        it(`${kind}: where Pay stands, the line keeps its ask`, () => {
            const root = mountedRoot();
            renderStall(
                root,
                payView({
                    overlay: kind === 'pay' ? { kind: 'pay', tokenId: TOKEN_ID } : { kind: 'pay-several' },
                    selectionOpen: true,
                    selection: new Map([[TOKEN_ID, 1n]]),
                    payRate: { rate: aged.rate, atMs: Date.now() },
                    payRateOutcome: 'unavailable',
                }),
                { ...handlers(), onPayRecords: () => records },
            );
            expect(root.querySelector('[data-role="pay-cashtab"]')?.closest('[hidden]')).toBeNull();
            expect(root.querySelector('[data-role="pay-valve"]')?.textContent).toBe(copy.PAY_RATE_UNAVAILABLE);
        });

        /*
         * CRITIC-CARRYOVER-9 item 3 (the critic's `r9b`). An answer that takes
         * the figure under the dust floor composes no link, so Pay leaves with
         * it — and the line still read "Price updated — review and pay again"
         * or "Rate refreshed — press Pay again", naming a press the buyer
         * cannot make. Wherever Pay is not on the sheet, those two say their
         * first clause alone too. Three roads, both sheets: the valve's move past
         * the margin (6 → 4.80 XEC), the valve's answer inside it (5.50 → 5.45
         * XEC), and the refresh control's answer (a refresh is never a move).
         */
        const tiny = { code: 'usd', exponent: 8, amount: 12_000n } as TokenPrice;
        const edge = { code: 'usd', exponent: 8, amount: 11_000n } as TokenPrice;
        for (const [road, quote, answer, outcome] of [
            ['the valve, a move past the margin', tiny, scaleRate(0.000025)!, 'moved'],
            ['the valve, a move inside the margin', edge, scaleRate(0.0000202)!, 'refreshed'],
            ['the refresh control', tiny, scaleRate(0.000025)!, 'refreshed'],
        ] as const) {
            it(`${kind}, ${road}, lands under the dust floor: no Pay, so no "again"`, async () => {
                const root = mountedRoot();
                const prices = new Map([[TOKEN_ID, quote]]);
                const h = {
                    ...handlers(),
                    onPayRecords: () => ({ ...records, prices }),
                    onPayRecordMoved: vi.fn(),
                    onPayFigureChanged: vi.fn(),
                    onPayRate: vi.fn(async () => ({ rate: answer, atMs: Date.now() })),
                };
                const valve = road !== 'the refresh control';
                renderStall(
                    root,
                    payView({
                        prices,
                        overlay: kind === 'pay' ? { kind: 'pay', tokenId: TOKEN_ID } : { kind: 'pay-several' },
                        selectionOpen: true,
                        selection: new Map([[TOKEN_ID, 1n]]),
                        payRate: valve ? aged : { rate: aged.rate, atMs: Date.now() },
                    }),
                    h,
                );
                const sheet = root.querySelector(`[data-role="${kind}"]`) as HTMLElement;
                const before = satsForQuote(quote, 1n, aged.rate)!;
                expect(before >= DUST_SATS, 'the figure before stands above the floor').toBe(true);
                expect(sheet.querySelector('[data-role="price"]')?.textContent).toBe(formatXec(before));
                if (valve) {
                    expect(pressForUrl(root, 'pay-cashtab'), 'over an aged rate: the valve asks').toBeUndefined();
                } else {
                    (sheet.querySelector('[data-role="pay-refresh"]') as HTMLElement).click();
                }
                await new Promise((resolve) => setTimeout(resolve, 0));
                expect(h.onPayRate).toHaveBeenCalledTimes(1);
                const after = satsForQuote(quote, 1n, answer)!;
                expect(after < DUST_SATS, 'the answer takes it under the floor').toBe(true);
                expect(sheet.querySelector('[data-role="price"]')?.textContent).toBe(formatXec(after));
                const shown = [...sheet.querySelectorAll('button')].filter((b) => b.closest('[hidden]') === null);
                expect(shown.some((b) => b.getAttribute('data-role') === 'pay-cashtab'), 'no Pay on the sheet').toBe(false);
                expect(sheet.textContent, 'the line under the card says why').toContain(
                    kind === 'pay' ? copy.PAY_SUB_DUST : copy.PAY_SUB_DUST_SEVERAL,
                );
                const line = sheet.querySelector('[data-role="pay-valve"]')?.textContent ?? '';
                expect(line).toBe(outcome === 'moved' ? copy.PAY_RATE_MOVED_OPENED : copy.PAY_RATE_REFRESHED_OPENED);
                expect(line).toBe(copy.PAY_VALVE_TEXT_NO_PAY[outcome]);
                expect(line).not.toMatch(/again/i);
                expect(copy.PAY_VALVE_TEXT[outcome].startsWith(`${line} — `), 'the first clause').toBe(true);
            });
        }
    }
});

describe('a-double-tap-inside-the-grace-opens-nothing', () => {
    /**
     * CRITIC-CARRYOVER-4 item 1 (the owner's grace rule, read as a window).
     * The grace absorbed ONE press: the press cleared it, and the sheet the
     * app painted next started with none — so the second tap of a double
     * tap opened the new figure a few hundred milliseconds after it
     * appeared. Every Pay press inside the grace opens nothing now: on the
     * same sheet, and on the sheet the app paints next, which carries the
     * stamp (`payChangedAt`). The app's half is in app.live.test.ts.
     */
    const OTHER = '7b'.repeat(32);
    const xec = { code: 'xec', exponent: 2, amount: 500_000n } as TokenPrice;
    const moved = { ...xec, amount: 900_000n };
    const records = (prices: ReadonlyMap<string, TokenPrice>) => ({
        prices,
        known: true,
        complete: true,
        decided: new Set<string>(),
    });
    afterEach(() => {
        vi.useRealTimers();
    });

    for (const kind of ['pay', 'pay-several'] as const) {
        const overlay = kind === 'pay' ? ({ kind: 'pay', tokenId: TOKEN_ID } as const) : ({ kind: 'pay-several' } as const);
        const tokens = new Map([[TOKEN_ID, BEANS], [OTHER, { ...BEANS, tokenId: OTHER, name: 'Green Tea' }]]);

        it(`${kind}: two taps on the same sheet, then one after the grace`, () => {
            vi.useFakeTimers({ toFake: ['performance'] });
            let now = records(new Map([[TOKEN_ID, xec]]));
            const root = document.createElement('div');
            const h = { ...handlers(), onPayRecords: () => now, onPayRecordMoved: vi.fn(), onPayFigureChanged: vi.fn() };
            renderStall(
                root,
                payView({ tokens, prices: new Map([[TOKEN_ID, xec]]), overlay, selectionOpen: true, selection: new Map([[TOKEN_ID, 1n]]) }),
                h,
            );
            now = records(new Map([[TOKEN_ID, moved]]));
            recheckPaySheet(root);
            expect(h.onPayFigureChanged, 'the change is handed to the app with its stamp').toHaveBeenCalledWith(
                performance.now(),
                [TOKEN_ID],
            );
            vi.advanceTimersByTime(100);
            expect(pressForUrl(root, 'pay-cashtab'), 'the first tap').toBeUndefined();
            vi.advanceTimersByTime(150);
            expect(pressForUrl(root, 'pay-cashtab'), 'the second tap').toBeUndefined();
            expect(h.onPayRecordMoved).toHaveBeenCalledTimes(2);
            vi.advanceTimersByTime(PAY_RECOMPOSE_GRACE_MS);
            expect(pressForUrl(root, 'pay-cashtab'), 'after the grace').toContain('amount=9000.00');
        });

        it(`${kind}: the sheet the app paints next carries the grace`, () => {
            vi.useFakeTimers({ toFake: ['performance'] });
            vi.advanceTimersByTime(10_000);
            const changedAt = performance.now();
            vi.advanceTimersByTime(300);
            const h = { ...handlers(), onPayRecords: () => records(new Map([[TOKEN_ID, moved]])), onPayRecordMoved: vi.fn() };
            const root = document.createElement('div');
            renderStall(
                root,
                payView({
                    tokens,
                    prices: new Map([[TOKEN_ID, moved]]),
                    overlay,
                    selectionOpen: true,
                    selection: new Map([[TOKEN_ID, 1n]]),
                    payRecordMoved: [TOKEN_ID],
                    payChangedAt: changedAt,
                }),
                h,
            );
            expect(pressForUrl(root, 'pay-cashtab'), '300 ms after the change, on a fresh sheet').toBeUndefined();
            expect(h.onPayRecordMoved).toHaveBeenCalledWith(kind === 'pay' ? TOKEN_ID : undefined, true, HANDED_BACK);
            vi.advanceTimersByTime(PAY_RECOMPOSE_GRACE_MS);
            expect(pressForUrl(root, 'pay-cashtab'), 'after the grace').toContain('amount=9000.00');
            expect(root.querySelector('[data-role="pay-cashtab"]')?.textContent, 'still restated').toBe(copy.payFigure('9,000'));
        });
    }
});

describe('a-return-to-the-opened-record-is-a-change-with-its-own-grace', () => {
    /**
     * CRITIC-CARRYOVER-4 item 2. A re-read that brought the record back to
     * what the sheet was opened on cleared the line, the restated figure and
     * the absorb: a buyer reading 4,000 for ten seconds saw it flip back to
     * 5,000 under "Pay with Cashtab", and a press 100 ms after the flip
     * opened 5,000. A return is a change of the figure on screen like any
     * other: stamped, with its own grace, the in-place line kept and the
     * figure restated. The same for a record that left and came back.
     */
    const xec = { code: 'xec', exponent: 2, amount: 500_000n } as TokenPrice;
    const moved = { ...xec, amount: 400_000n };
    const records = (prices: ReadonlyMap<string, TokenPrice>) => ({
        prices,
        known: true,
        complete: true,
        decided: new Set<string>(),
    });
    afterEach(() => {
        vi.useRealTimers();
    });

    for (const kind of ['pay', 'pay-several'] as const) {
        for (const away of ['moved', 'gone'] as const) {
            it(`${kind}: back from ${away} to the record it was opened on`, () => {
                vi.useFakeTimers({ toFake: ['performance'] });
                let now = records(new Map([[TOKEN_ID, xec]]));
                const root = mountedRoot();
                const h = { ...handlers(), onPayRecords: () => now, onPayRecordMoved: vi.fn() };
                renderStall(
                    root,
                    payView({
                        prices: new Map([[TOKEN_ID, xec]]),
                        overlay: kind === 'pay' ? { kind: 'pay', tokenId: TOKEN_ID } : { kind: 'pay-several' },
                        selectionOpen: true,
                        selection: new Map([[TOKEN_ID, 1n]]),
                    }),
                    h,
                );
                const sheet = root.querySelector(`[data-role="${kind}"]`)!;
                now = records(away === 'moved' ? new Map([[TOKEN_ID, moved]]) : new Map());
                recheckPaySheet(root);
                vi.advanceTimersByTime(10_000);

                now = records(new Map([[TOKEN_ID, xec]]));
                recheckPaySheet(root);
                const line = kind === 'pay' ? copy.PAY_QUOTE_CHANGED_UNPRESSED : copy.payItemsChangedUnpressed('Roasted Beans');
                expect(sheet.querySelector('[data-role="price"]')?.textContent).toBe('5,000');
                expect(sheet.querySelector('[data-role="pay-valve"]')?.textContent, 'the in-place line stays').toBe(line);
                expect(sheet.querySelector('[data-role="pay-lost"]')).toBeNull();
                expect(sheet.querySelector('[data-role="pay-cashtab"]')?.textContent, 'the figure is restated').toBe(
                    copy.payFigure('5,000'),
                );
                expect((document.getElementById('sr-live')?.textContent ?? '').trim(), 'and spoken').toBe(line);

                vi.advanceTimersByTime(100);
                expect(pressForUrl(root, 'pay-cashtab'), '100 ms after the flip back').toBeUndefined();
                expect(h.onPayRecordMoved).toHaveBeenCalledWith(kind === 'pay' ? TOKEN_ID : undefined, true, HANDED_BACK);
                vi.advanceTimersByTime(PAY_RECOMPOSE_GRACE_MS);
                expect(pressForUrl(root, 'pay-cashtab'), 'after its grace').toContain('amount=5000.00');
                expect(sheet.querySelector('[data-role="pay-cashtab"]')?.textContent, 'never the plain control again').toBe(
                    copy.payFigure('5,000'),
                );
            });
        }
    }
});

describe('a-rate-answer-that-moves-the-figure-restarts-the-grace', () => {
    /**
     * CRITIC-CARRYOVER-4 item 6. The grace started at the recompose, not
     * when the figure first painted: after a unit move the sheet asks its
     * new unit's rate in place, and an answer landing after the grace put
     * the figure on screen with Pay under it — a press right away opened it.
     * The answer that moves the figure is a change of its own.
     */
    const usd = { code: 'usd', exponent: 2, amount: 500n } as TokenPrice;
    const eur = { code: 'eur', exponent: 2, amount: 500n } as TokenPrice;
    afterEach(() => {
        vi.useRealTimers();
    });

    it('the figure a late rate answer paints is absorbed for the grace, and opens after it', async () => {
        vi.useFakeTimers({ toFake: ['performance'] });
        let now = { prices: new Map([[TOKEN_ID, usd]]), known: true, complete: true, decided: new Set<string>() };
        let answer: (value: { rate: bigint; atMs: number }) => void = () => undefined;
        const h = {
            ...handlers(),
            onPayRecords: () => now,
            onPayRecordMoved: vi.fn(),
            onPayFigureChanged: vi.fn(),
            onPayRate: vi.fn(
                () =>
                    new Promise<{ rate: bigint; atMs: number }>((resolve) => {
                        answer = resolve;
                    }),
            ),
        };
        const root = mountedRoot();
        renderStall(
            root,
            payView({ prices: new Map([[TOKEN_ID, usd]]), overlay: { kind: 'pay', tokenId: TOKEN_ID }, payRate: { ...PAY_RATE } }),
            h,
        );
        now = { ...now, prices: new Map([[TOKEN_ID, eur]]) };
        recheckPaySheet(root);
        expect(h.onPayRate, 'the new unit is asked for in place').toHaveBeenCalledTimes(1);
        expect(root.querySelector('[data-role="pay-cashtab"]'), 'no figure, no Pay, while it is asked').toBeNull();

        vi.advanceTimersByTime(5_000);
        answer({ rate: scaleRate(0.00002)!, atMs: Date.now() });
        await Promise.resolve();
        await Promise.resolve();
        const sats = satsForQuote(eur, 1n, scaleRate(0.00002)!)!;
        expect(root.querySelector('[data-role="pay"] [data-role="price"]')?.textContent).toBe(formatXec(sats));
        expect(h.onPayFigureChanged, 'the figure it painted is a change').toHaveBeenLastCalledWith(performance.now(), [TOKEN_ID]);
        vi.advanceTimersByTime(100);
        expect(pressForUrl(root, 'pay-cashtab'), '100 ms after the figure appeared').toBeUndefined();
        vi.advanceTimersByTime(PAY_RECOMPOSE_GRACE_MS);
        expect(pressForUrl(root, 'pay-cashtab'), 'after its grace').toBe(
            cashtabPayUrl(ADDR, sats, encodePaymentMemoHex(TOKEN_ID, 1n)!),
        );
    });
});

describe('an-in-place-recompose-is-spoken-and-keeps-focus-in-the-sheet', () => {
    /**
     * The critic, CARRYOVER-3 items 6 and 7. A sheet recomposed in place is
     * rebuilt for nobody, so a screen reader heard nothing: the line that
     * now says what moved is spoken through the one live region
     * (`announce`, `#sr-live`). A recompose that hides the control the
     * buyer was on would drop focus out of the dialog: it lands on that
     * line. And a sheet whose record (or whole choice) left has one head on
     * both roads — `PAY_TITLE` over no second line — where the in-place
     * sheet kept the token's name over "wrote nothing" on the single sheet
     * and "0 items · one payment" over the stall's line on Pay several.
     */
    const OTHER = '7c'.repeat(32);
    const xec = { code: 'xec', exponent: 2, amount: 500_000n } as TokenPrice;
    const records = (prices: ReadonlyMap<string, TokenPrice>) => ({
        prices,
        known: true,
        complete: true,
        decided: new Set<string>(),
    });
    const spoken = (): string => (document.getElementById('sr-live')?.textContent ?? '').trim();
    const headOf = (sheet: Element) => ({
        title: sheet.querySelector('.sheet-head-t > .item-n')?.textContent,
        sub: sheet.querySelector('.sheet-head-t > .fine')?.textContent ?? '',
    });
    const sheetFor = (kind: 'pay' | 'pay-several', h: ReturnType<typeof handlers>) => {
        const root = mountedRoot();
        renderStall(
            root,
            payView({
                tokens: new Map([[TOKEN_ID, BEANS], [OTHER, { ...BEANS, tokenId: OTHER, name: 'Green Tea' }]]),
                prices: new Map([[TOKEN_ID, xec], [OTHER, xec]]),
                descriptions: new Map(),
                overlay: kind === 'pay' ? { kind: 'pay', tokenId: TOKEN_ID } : { kind: 'pay-several' },
                selectionOpen: true,
                selection: new Map([[TOKEN_ID, 1n], [OTHER, 1n]]),
                stallName: 'Fittings',
            }),
            h,
        );
        return { root, sheet: root.querySelector(`[data-role="${kind}"]`) as HTMLElement };
    };

    it('the single sheet: a new figure is spoken; a record gone is spoken, takes the focus off the hidden Pay, and wears the one lost head', () => {
        let now = records(new Map([[TOKEN_ID, xec], [OTHER, xec]]));
        const h = { ...handlers(), onPayRecords: () => now, onPayRecordMoved: vi.fn() };
        const { root, sheet } = sheetFor('pay', h);
        expect(headOf(sheet).title, 'the token names the head while it composes').toBe('Roasted Beans');

        now = records(new Map([[TOKEN_ID, { ...xec, amount: 900_000n }], [OTHER, xec]]));
        recheckPaySheet(root);
        expect(spoken()).toBe(copy.PAY_QUOTE_CHANGED_UNPRESSED);

        (sheet.querySelector('[data-role="pay-cashtab"]') as HTMLElement).focus();
        expect(document.activeElement?.getAttribute('data-role')).toBe('pay-cashtab');
        now = records(new Map([[OTHER, xec]]));
        recheckPaySheet(root);
        expect(spoken()).toBe(copy.PAY_QUOTE_GONE);
        expect(document.activeElement, 'focus stays in the dialog, on the line').toBe(sheet.querySelector('[data-role="pay-lost"]'));
        expect(headOf(sheet), 'one lost head').toEqual({ title: copy.PAY_TITLE, sub: '' });
        // The rebuilt lost sheet wears the same head.
        const rebuilt = paint(
            payView({ overlay: { kind: 'pay', tokenId: TOKEN_ID }, prices: new Map(), payRecordMoved: [TOKEN_ID] }),
        ).root.querySelector('[data-role="pay"]')!;
        expect(headOf(rebuilt)).toEqual({ title: copy.PAY_TITLE, sub: '' });

        // Back: the token names the head again, over its note.
        now = records(new Map([[TOKEN_ID, xec], [OTHER, xec]]));
        recheckPaySheet(root);
        expect(headOf(sheet)).toEqual({ title: 'Roasted Beans', sub: copy.QUOTE_NO_WORDS_LINE });
    });

    it('Pay several: a drop is spoken; every item gone is spoken, takes the focus off the hidden Pay, and wears the one lost head', () => {
        let now = records(new Map([[TOKEN_ID, xec], [OTHER, xec]]));
        const h = { ...handlers(), onPayRecords: () => now, onPayRecordMoved: vi.fn() };
        const { root, sheet } = sheetFor('pay-several', h);
        expect(headOf(sheet)).toEqual({ title: copy.paySeveralTitle(2), sub: copy.paySeveralSub('Fittings') });

        now = records(new Map([[OTHER, xec]]));
        recheckPaySheet(root);
        expect(spoken()).toBe(copy.selectionDroppedCheck('Roasted Beans', 1));

        (sheet.querySelector('[data-role="pay-cashtab"]') as HTMLElement).focus();
        now = records(new Map());
        recheckPaySheet(root);
        expect(spoken()).toBe(copy.PAY_SEVERAL_GONE);
        expect(document.activeElement, 'focus stays in the dialog, on the line').toBe(sheet.querySelector('[data-role="pay-lost"]'));
        expect(headOf(sheet), 'one lost head').toEqual({ title: copy.PAY_TITLE, sub: '' });
        expect(sheet.getAttribute('aria-label')).toBe(copy.PAY_TITLE);
        const rebuilt = paint(
            payView({ overlay: { kind: 'pay-several' }, selectionOpen: true, selection: new Map(), payRecordMoved: [TOKEN_ID] }),
        ).root.querySelector('[data-role="pay-several"]')!;
        expect(headOf(rebuilt)).toEqual({ title: copy.PAY_TITLE, sub: '' });
        expect(rebuilt.getAttribute('aria-label')).toBe(copy.PAY_TITLE);
    });

    it('a control that leaves the sheet — the rate row, on a move to XEC — hands focus to the line, never out of the dialog', () => {
        // CRITIC-CARRYOVER-4 item 5: the rate row is removed, not hidden,
        // and focus on its refresh control fell to the page behind.
        const usd = { code: 'usd', exponent: 2, amount: 500n } as TokenPrice;
        let now = records(new Map([[TOKEN_ID, usd]]));
        const h = { ...handlers(), onPayRecords: () => now, onPayRecordMoved: vi.fn(), onPayRate: vi.fn() };
        const root = mountedRoot();
        renderStall(
            root,
            payView({ prices: new Map([[TOKEN_ID, usd]]), overlay: { kind: 'pay', tokenId: TOKEN_ID }, payRate: { ...PAY_RATE } }),
            h,
        );
        const sheet = root.querySelector('[data-role="pay"]') as HTMLElement;
        (sheet.querySelector('[data-role="pay-refresh"]') as HTMLElement).focus();
        expect(document.activeElement?.getAttribute('data-role')).toBe('pay-refresh');
        now = records(new Map([[TOKEN_ID, xec]]));
        recheckPaySheet(root);
        expect(sheet.querySelector('[data-role="pay-refresh"]'), 'the rate row left').toBeNull();
        expect(document.activeElement, 'focus stays in the dialog, on the line').toBe(sheet.querySelector('[data-role="pay-valve"]'));
    });

    it('a line focus was on, taken off by a return, hands focus to the line that stands', () => {
        let now = records(new Map([[TOKEN_ID, xec], [OTHER, xec]]));
        const h = { ...handlers(), onPayRecords: () => now, onPayRecordMoved: vi.fn() };
        const { root, sheet } = sheetFor('pay', h);
        (sheet.querySelector('[data-role="pay-cashtab"]') as HTMLElement).focus();
        now = records(new Map([[OTHER, xec]]));
        recheckPaySheet(root);
        expect(document.activeElement, 'on the lost line').toBe(sheet.querySelector('[data-role="pay-lost"]'));
        now = records(new Map([[TOKEN_ID, xec], [OTHER, xec]]));
        recheckPaySheet(root);
        expect(sheet.querySelector('[data-role="pay-lost"]'), 'the lost line left').toBeNull();
        expect(document.activeElement, 'focus stays in the dialog, on the line that stands').toBe(
            sheet.querySelector('[data-role="pay-valve"]'),
        );
        expect(spoken()).toBe(copy.PAY_QUOTE_CHANGED_UNPRESSED);
    });

    for (const kind of ['pay', 'pay-several'] as const) {
        it(`${kind}: an absorbed press is spoken`, () => {
            let now = records(new Map([[TOKEN_ID, xec], [OTHER, xec]]));
            const h = { ...handlers(), onPayRecords: () => now, onPayRecordMoved: vi.fn() };
            const { root } = sheetFor(kind, h);
            now = records(new Map([[TOKEN_ID, { ...xec, amount: 900_000n }], [OTHER, xec]]));
            recheckPaySheet(root);
            expect(pressForUrl(root, 'pay-cashtab'), 'absorbed').toBeUndefined();
            expect(spoken()).toBe(kind === 'pay' ? copy.PAY_QUOTE_CHANGED : copy.payItemsChanged('Roasted Beans'));
        });
    }

    it('Pay several: a return speaks what returned, never an older sentence still standing', () => {
        // The critic's sequence: an item the app's prune took out before the
        // sheet opened stands on the dropped line; a chosen item moves and
        // comes back. What is spoken is the return.
        let now = records(new Map([[TOKEN_ID, xec]]));
        const h = { ...handlers(), onPayRecords: () => now, onPayRecordMoved: vi.fn() };
        const root = mountedRoot();
        renderStall(
            root,
            payView({
                tokens: new Map([[TOKEN_ID, BEANS], [OTHER, { ...BEANS, tokenId: OTHER, name: 'Green Tea' }]]),
                prices: new Map([[TOKEN_ID, xec]]),
                overlay: { kind: 'pay-several' },
                selectionOpen: true,
                selection: new Map([[TOKEN_ID, 1n]]),
                selectionDropped: [OTHER],
            }),
            h,
        );
        now = records(new Map([[TOKEN_ID, { ...xec, amount: 900_000n }]]));
        recheckPaySheet(root);
        now = records(new Map([[TOKEN_ID, xec]]));
        recheckPaySheet(root);
        expect(spoken()).toBe(copy.payItemsChangedUnpressed('Roasted Beans'));
        expect(spoken()).not.toContain('Green Tea');
    });
});

describe('the-press-again-line-shows-only-over-a-pay-press-that-was-absorbed', () => {
    /**
     * CRITIC-CARRYOVER-4 item 4; the owner kept "… — check the total and
     * press Pay again" (`selectionDroppedCheckPressed`, and the single
     * sheet's `PAY_QUOTE_CHANGED`) with three fixes. The line asks for the
     * press again only where a Pay control stands and a PAY press was
     * absorbed: never over a remainder under the dust floor, never after the
     * refresh control (which hands the sheet back with `pressed` false), and
     * no longer once a press has opened a wallet. The app's half — the
     * refresh control's tail and a wallet opened, across a repaint — is in
     * app.live.test.ts.
     */
    const OTHER = '7f'.repeat(32);
    const tokens = new Map([[TOKEN_ID, BEANS], [OTHER, { ...BEANS, tokenId: OTHER, name: 'Green Tea' }]]);
    const xec = (amount: bigint) => ({ code: 'xec', exponent: 2, amount }) as TokenPrice;
    const records = (prices: ReadonlyMap<string, TokenPrice>) => ({
        prices,
        known: true,
        complete: true,
        decided: new Set<string>(),
    });
    const droppedOf = (root: HTMLElement) =>
        root.querySelector('[data-role="pay-several"] [data-role="pay-several-dropped"]')?.textContent ?? '';
    const valveOf = (root: HTMLElement, kind: string) =>
        root.querySelector(`[data-role="${kind}"] [data-role="pay-valve"]`)?.textContent ?? '';
    afterEach(() => {
        vi.useRealTimers();
    });

    it('Pay several: over an absorbed Pay press, and back to "check the total" once a wallet opens', () => {
        vi.useFakeTimers({ toFake: ['performance'] });
        let now = records(new Map([[TOKEN_ID, xec(500_000n)], [OTHER, xec(300_000n)]]));
        const root = document.createElement('div');
        const h = { ...handlers(), onPayRecords: () => now, onPayRecordMoved: vi.fn(), onPayWalletOpened: vi.fn() };
        renderStall(
            root,
            payView({
                tokens,
                prices: now.prices,
                overlay: { kind: 'pay-several' },
                selectionOpen: true,
                selection: new Map([[TOKEN_ID, 1n], [OTHER, 1n]]),
            }),
            h,
        );
        now = records(new Map([[OTHER, xec(300_000n)]]));
        recheckPaySheet(root);
        expect(droppedOf(root), 'in place, no press').toBe(copy.selectionDroppedCheck('Roasted Beans', 1));
        expect(pressForUrl(root, 'pay-cashtab'), 'a Pay press inside the grace').toBeUndefined();
        expect(h.onPayRecordMoved).toHaveBeenCalledWith(undefined, true, HANDED_BACK);
        expect(droppedOf(root), 'the press-again line').toBe(copy.selectionDroppedCheckPressed('Roasted Beans', 1));
        vi.advanceTimersByTime(PAY_RECOMPOSE_GRACE_MS + 1);
        expect(pressForUrl(root, 'pay-cashtab')).toContain('amount=3000.00');
        expect(h.onPayWalletOpened).toHaveBeenCalledTimes(1);
        expect(droppedOf(root), 'a wallet opened: nothing to press again').toBe(copy.selectionDroppedCheck('Roasted Beans', 1));
    });

    it('the single sheet: over an absorbed Pay press, and back to its first clause once a wallet opens', () => {
        vi.useFakeTimers({ toFake: ['performance'] });
        let now = records(new Map([[TOKEN_ID, xec(500_000n)]]));
        const root = document.createElement('div');
        const h = { ...handlers(), onPayRecords: () => now, onPayRecordMoved: vi.fn(), onPayWalletOpened: vi.fn() };
        renderStall(root, payView({ prices: now.prices, overlay: { kind: 'pay', tokenId: TOKEN_ID } }), h);
        now = records(new Map([[TOKEN_ID, xec(900_000n)]]));
        recheckPaySheet(root);
        expect(pressForUrl(root, 'pay-cashtab')).toBeUndefined();
        expect(valveOf(root, 'pay')).toBe(copy.PAY_QUOTE_CHANGED);
        vi.advanceTimersByTime(PAY_RECOMPOSE_GRACE_MS + 1);
        expect(pressForUrl(root, 'pay-cashtab')).toContain('amount=9000.00');
        expect(valveOf(root, 'pay')).toBe(copy.PAY_QUOTE_CHANGED_UNPRESSED);
        expect(h.onPayWalletOpened).toHaveBeenCalledTimes(1);
    });

    it('never over a remainder under the dust floor, where no Pay control stands', () => {
        // The critic's sequence: the app painted the sheet again after a Pay
        // press found Roasted Beans gone, and what stayed is 3 XEC.
        const several = paint(
            payView({
                tokens,
                prices: new Map([[OTHER, xec(300n)]]),
                overlay: { kind: 'pay-several' },
                selectionOpen: true,
                selection: new Map([[OTHER, 1n]]),
                selectionDropped: [TOKEN_ID],
                payRecordMoved: [TOKEN_ID],
            }),
        ).root;
        expect(several.querySelector('[data-role="pay-cashtab"]'), 'no Pay control').toBeNull();
        expect(several.textContent).toContain(copy.PAY_SUB_DUST_SEVERAL);
        expect(droppedOf(several)).toBe(copy.selectionDroppedCheck('Roasted Beans', 1));
        const single = paint(
            payView({ prices: new Map([[TOKEN_ID, xec(300n)]]), overlay: { kind: 'pay', tokenId: TOKEN_ID }, payRecordMoved: [TOKEN_ID] }),
        ).root;
        expect(single.querySelector('[data-role="pay-cashtab"]'), 'no Pay control').toBeNull();
        expect(valveOf(single, 'pay')).toBe(copy.PAY_QUOTE_CHANGED_UNPRESSED);
    });

    it('Pay several: a re-read that only changes an item already out of the choice starts no grace and says nothing', () => {
        vi.useFakeTimers({ toFake: ['performance'] });
        const usd = { code: 'usd', exponent: 2, amount: 500n } as TokenPrice;
        let now = records(new Map([[TOKEN_ID, xec(500_000n)], [OTHER, xec(300_000n)]]));
        const root = mountedRoot();
        const h = { ...handlers(), onPayRecords: () => now, onPayRecordMoved: vi.fn(), onPayFigureChanged: vi.fn() };
        renderStall(
            root,
            payView({
                tokens,
                prices: now.prices,
                overlay: { kind: 'pay-several' },
                selectionOpen: true,
                selection: new Map([[TOKEN_ID, 1n], [OTHER, 1n]]),
            }),
            h,
        );
        // Roasted Beans moves to another unit: out of the choice, said.
        now = records(new Map([[TOKEN_ID, usd], [OTHER, xec(300_000n)]]));
        recheckPaySheet(root);
        expect(droppedOf(root)).toBe(copy.selectionDroppedCheck('Roasted Beans', 1));
        expect(h.onPayFigureChanged).toHaveBeenCalledTimes(1);
        vi.advanceTimersByTime(PAY_RECOMPOSE_GRACE_MS + 1);
        const said = document.getElementById('sr-live')?.textContent;
        // It is re-priced in that other unit: nothing on screen moves.
        now = records(new Map([[TOKEN_ID, { ...usd, amount: 600n }], [OTHER, xec(300_000n)]]));
        recheckPaySheet(root);
        expect(h.onPayFigureChanged, 'no change stamped').toHaveBeenCalledTimes(1);
        expect(document.getElementById('sr-live')?.textContent, 'nothing spoken').toBe(said);
        expect(pressForUrl(root, 'pay-cashtab'), 'the press is not dead: it opens').toContain('amount=3000.00');
        expect(h.onPayRecordMoved).not.toHaveBeenCalled();
    });

    for (const kind of ['pay', 'pay-several'] as const) {
        it(`${kind}: never after the refresh control`, () => {
            const usd = { code: 'usd', exponent: 2, amount: 500n } as TokenPrice;
            let now = records(new Map([[TOKEN_ID, usd], [OTHER, usd]]));
            const root = document.createElement('div');
            const h = { ...handlers(), onPayRecords: () => now, onPayRecordMoved: vi.fn(), onPayRate: vi.fn() };
            renderStall(
                root,
                payView({
                    tokens,
                    prices: now.prices,
                    overlay: kind === 'pay' ? { kind: 'pay', tokenId: TOKEN_ID } : { kind: 'pay-several' },
                    selectionOpen: true,
                    selection: new Map([[TOKEN_ID, 1n], [OTHER, 1n]]),
                    payRate: { ...PAY_RATE },
                }),
                h,
            );
            // The records move and nothing tells the sheet: the refresh
            // control's own record check finds it.
            now = records(kind === 'pay' ? new Map([[TOKEN_ID, { ...usd, amount: 700n }], [OTHER, usd]]) : new Map([[OTHER, usd]]));
            (root.querySelector('[data-role="pay-refresh"]') as HTMLElement).click();
            expect(h.onPayRecordMoved, 'no Pay press did it').toHaveBeenCalledWith(kind === 'pay' ? TOKEN_ID : undefined, false, HANDED_BACK);
            expect(h.onPayRate).not.toHaveBeenCalled();
            if (kind === 'pay') {
                expect(valveOf(root, 'pay')).toBe(copy.PAY_QUOTE_CHANGED_UNPRESSED);
            } else {
                expect(droppedOf(root)).toBe(copy.selectionDroppedCheck('Roasted Beans', 1));
            }
        });
    }
});

describe('a-recheck-that-changes-the-figure-and-returns-false-never-opens-the-old-link', () => {
    /**
     * CRITIC-CARRYOVER-4 item 7. Both press handlers read the link BEFORE
     * the record check: safe only while every road that changes the figure
     * inside `recheck()` also answers true or opens the grace. They read it
     * after now, so whatever the check leaves on screen is what a press
     * opens. No road today changes the figure without both, so the test
     * builds one: the press's record check lands a re-read that recomposes
     * the sheet (a nested check, as a re-read landing under the press
     * would) and then finds nothing more to move — answering false — with
     * the change stamped long before the press (the clock held back for the
     * nested check), so the grace is out of the way and the order alone
     * decides which link opens.
     */
    const OTHER = '79'.repeat(32);
    const xec = (amount: bigint) => ({ code: 'xec', exponent: 2, amount }) as TokenPrice;
    const records = (prices: ReadonlyMap<string, TokenPrice>) => ({
        prices,
        known: true,
        complete: true,
        decided: new Set<string>(),
    });

    for (const kind of ['pay', 'pay-several'] as const) {
        it(`${kind}: the press opens the figure the check left on screen`, () => {
            const before = new Map([[TOKEN_ID, xec(500_000n)]]);
            const after = new Map([[TOKEN_ID, xec(900_000n)]]);
            let now = records(before);
            let nested = false;
            let armed = false;
            let clock = 100_000;
            const spy = vi.spyOn(performance, 'now').mockImplementation(() => clock);
            const root = document.createElement('div');
            const h = {
                ...handlers(),
                onPayRecordMoved: vi.fn(),
                onPayRecords: () => {
                    if (armed && !nested) {
                        armed = false;
                        nested = true;
                        now = records(after);
                        const at = clock;
                        clock = 1_000;
                        recheckPaySheet(root);
                        clock = at;
                        nested = false;
                    }
                    return now;
                },
            };
            try {
                renderStall(
                    root,
                    payView({
                        tokens: new Map([[TOKEN_ID, BEANS], [OTHER, { ...BEANS, tokenId: OTHER, name: 'Green Tea' }]]),
                        prices: before,
                        overlay: kind === 'pay' ? { kind: 'pay', tokenId: TOKEN_ID } : { kind: 'pay-several' },
                        selectionOpen: true,
                        selection: new Map([[TOKEN_ID, 1n]]),
                    }),
                    h,
                );
                armed = true;
                const url = pressForUrl(root, 'pay-cashtab');
                expect(root.querySelector(`[data-role="${kind}"] [data-role="price"]`)?.textContent, 'the check moved the figure').toBe('9,000');
                expect(h.onPayRecordMoved, 'and answered false').not.toHaveBeenCalled();
                expect(url, 'the link the check left on screen').toContain('amount=9000.00');
            } finally {
                spy.mockRestore();
            }
        });
    }
});

describe('the-refresh-control-asks-the-record-before-and-after-its-ask', () => {
    /**
     * The critic, 2026-09-25, item 6: the refresh control's two record checks
     * had no test. Before its ask, a record that moved hands the sheet back
     * and asks no feed; after it, a record that moved during the ask hands
     * the sheet back and nothing is composed from the answer. On both sheets.
     */
    const OTHER = '7a'.repeat(32);
    const usd = { code: 'usd', exponent: 2, amount: 500n };
    const moved = { ...usd, amount: 700n };
    const records = (prices: Map<string, typeof usd>) => ({ prices, known: true, complete: true, decided: new Set<string>() });
    const sheets = [
        {
            name: 'the single sheet',
            view: () => payView({ overlay: { kind: 'pay', tokenId: TOKEN_ID }, prices: new Map([[TOKEN_ID, usd]]), payRate: { ...PAY_RATE } }),
            now: (m: boolean) => records(new Map([[TOKEN_ID, m ? moved : usd]])),
            at: (m: boolean, rate: bigint) => satsForQuote(m ? moved : usd, 1n, rate)!,
            handedBack: [TOKEN_ID, false, HANDED_BACK],
        },
        {
            name: 'Pay several',
            view: () =>
                payView({
                    tokens: new Map([[TOKEN_ID, BEANS], [OTHER, { ...BEANS, tokenId: OTHER, name: 'Green Tea' }]]),
                    prices: new Map([[TOKEN_ID, usd], [OTHER, usd]]),
                    overlay: { kind: 'pay-several' },
                    selectionOpen: true,
                    selection: new Map([[TOKEN_ID, 1n], [OTHER, 1n]]),
                    payRate: { ...PAY_RATE },
                }),
            now: (m: boolean) => records(new Map([[TOKEN_ID, m ? moved : usd], [OTHER, usd]])),
            at: (m: boolean, rate: bigint) => satsForQuote(m ? moved : usd, 1n, rate)! + satsForQuote(usd, 1n, rate)!,
            handedBack: [undefined, false, HANDED_BACK],
        },
    ] as const;

    for (const sheet of sheets) {
        it(`${sheet.name}: a record that moved before the press asks no feed`, () => {
            const root = mountedRoot();
            const h = { ...handlers(), onPayRate: vi.fn(async () => ({ rate: PAY_RATE.rate, atMs: Date.now() })), onPayRecords: () => sheet.now(true), onPayRecordMoved: vi.fn() };
            renderStall(root, sheet.view(), h);
            (root.querySelector('[data-role="pay-refresh"]') as HTMLElement).click();
            expect(h.onPayRate, 'no feed is asked over a record that moved').not.toHaveBeenCalled();
            expect(h.onPayRecordMoved).toHaveBeenCalledWith(...sheet.handedBack);
        });

        it(`${sheet.name}: a record that moved during the ask composes nothing from the answer`, async () => {
            const root = mountedRoot();
            let m = false;
            const h = {
                ...handlers(),
                onPayRate: vi.fn(async () => {
                    m = true;
                    return { rate: scaleRate(0.00001)!, atMs: Date.now() };
                }),
                onPayRecords: () => sheet.now(m),
                onPayRecordMoved: vi.fn(),
            };
            renderStall(root, sheet.view(), h);
            const figure = root.querySelector('[data-role="price"]')?.textContent;
            (root.querySelector('[data-role="pay-refresh"]') as HTMLElement).click();
            await new Promise((resolve) => setTimeout(resolve, 0));
            expect(h.onPayRate).toHaveBeenCalledTimes(1);
            expect(h.onPayRecordMoved).toHaveBeenCalledWith(...sheet.handedBack);
            // Recomposed in place from the moved record at the rate the sheet
            // held, never at the answer the ask brought back.
            expect(figure).toBe(formatXec(sheet.at(false, PAY_RATE.rate)));
            expect(root.querySelector('[data-role="price"]')?.textContent, 'the answer was not composed').toBe(
                formatXec(sheet.at(true, PAY_RATE.rate)),
            );
            expect(root.querySelector('[data-role="pay-valve"]')?.textContent ?? '').not.toBe(copy.PAY_RATE_REFRESHED);
        });
    }
});

describe('pay-several-asks-the-record-after-the-valve', () => {
    /**
     * The critic, 2026-09-25, item 6: Pay several's check after the valve's
     * refetch had no test. A chosen item's record that moved during the ask
     * opens nothing, composes nothing from the answer, and hands the sheet
     * back.
     */
    it('opens nothing and composes nothing when a chosen record moved during the ask', async () => {
        const OTHER = '7b'.repeat(32);
        const usd = { code: 'usd', exponent: 2, amount: 500n };
        let m = false;
        const root = mountedRoot();
        const h = {
            ...handlers(),
            onPayRate: vi.fn(async () => {
                m = true;
                return { rate: scaleRate(0.00001)!, atMs: Date.now() };
            }),
            onPayRecords: () => ({
                prices: new Map([[TOKEN_ID, m ? { ...usd, amount: 700n } : usd], [OTHER, usd]]),
                known: true,
                complete: true,
                decided: new Set<string>(),
            }),
            onPayRecordMoved: vi.fn(),
        };
        renderStall(
            root,
            payView({
                tokens: new Map([[TOKEN_ID, BEANS], [OTHER, { ...BEANS, tokenId: OTHER, name: 'Green Tea' }]]),
                prices: new Map([[TOKEN_ID, usd], [OTHER, usd]]),
                overlay: { kind: 'pay-several' },
                selectionOpen: true,
                selection: new Map([[TOKEN_ID, 1n], [OTHER, 1n]]),
                payRate: { rate: scaleRate(0.00002)!, atMs: Date.now() - 300_000 },
            }),
            h,
        );
        const figure = root.querySelector('[data-role="pay-several"] [data-role="price"]')?.textContent;
        const open = vi.spyOn(window, 'open').mockImplementation(() => null);
        (root.querySelector('[data-role="pay-cashtab"]') as HTMLElement).dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
        await new Promise((resolve) => setTimeout(resolve, 0));
        expect(h.onPayRate).toHaveBeenCalledTimes(1);
        expect(open, 'nothing opens').not.toHaveBeenCalled();
        open.mockRestore();
        expect(h.onPayRecordMoved, 'a Pay press did it').toHaveBeenCalledWith(undefined, true, HANDED_BACK);
        // Recomposed in place from the moved record at the rate the sheet
        // held (0.00002), never at the answer the ask brought back (0.00001).
        const held = scaleRate(0.00002)!;
        expect(figure).toBe(formatXec(satsForQuote(usd, 1n, held)! * 2n));
        expect(root.querySelector('[data-role="pay-several"] [data-role="price"]')?.textContent).toBe(
            formatXec(satsForQuote({ ...usd, amount: 700n }, 1n, held)! + satsForQuote(usd, 1n, held)!),
        );
        expect(root.querySelector('[data-role="pay-valve"]')?.textContent ?? '').not.toBe(copy.PAY_RATE_MOVED);
    });
});

describe('a-replaced-sheets-late-answer-marks-nothing', () => {
    /**
     * The critic, 2026-09-25, item 7: an ask whose sheet a repaint replaced
     * came back to a detached sheet and handed it back as moved — marking
     * the FRESH sheet on the same item — or recomposed it, clearing the
     * fresh sheet's code timer. A tail answers only while its sheet is on
     * the page (`wrap.isConnected`).
     */
    it('a valve and a refresh whose sheet was repainted mark and compose nothing', async () => {
        for (const control of ['pay-cashtab', 'pay-refresh'] as const) {
            const root = mountedRoot();
            let release!: () => void;
            const gate = new Promise<void>((resolve) => {
                release = resolve;
            });
            let m = false;
            const h = {
                ...handlers(),
                onPayRate: vi.fn(async () => {
                    await gate;
                    return { rate: scaleRate(0.00001)!, atMs: Date.now() };
                }),
                onPayRecords: () => ({
                    prices: new Map([[TOKEN_ID, m ? { ...QUOTE_USD, amount: 700n } : QUOTE_USD]]),
                    known: true,
                    complete: true,
                    decided: new Set<string>(),
                }),
                onPayRecordMoved: vi.fn(),
            };
            const view = payView({ overlay: { kind: 'pay', tokenId: TOKEN_ID }, payRate: { rate: scaleRate(0.00002)!, atMs: Date.now() - 300_000 } });
            renderStall(root, view, h);
            const first = root.querySelector('[data-role="pay"]')!;
            const open = vi.spyOn(window, 'open').mockImplementation(() => null);
            (root.querySelector(`[data-role="${control}"]`) as HTMLElement).dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
            // The sheet is repainted while the feeds are asked, and the
            // record moves: the fresh sheet is not the one that asked.
            renderStall(root, view, h);
            m = true;
            release();
            await new Promise((resolve) => setTimeout(resolve, 0));
            open.mockRestore();
            expect(first.isConnected).toBe(false);
            expect(h.onPayRecordMoved, `${control}: a detached tail hands nothing back`).not.toHaveBeenCalled();
            expect(first.querySelector('[data-role="pay-valve"]')?.textContent ?? '', `${control}: nor recomposes`).toBe('');
        }
    });
});

describe('a-refresh-ask-out-says-asking-and-cannot-ask-twice', () => {
    /**
     * CRITIC-CARRYOVER-8 item 3 (the critic's `r2`). The refresh control's own
     * ask was no ask at all: with no rate, a press on "Get a fresh price" left
     * the control on the sheet, a second press sent a second ask, and the
     * card went on saying CoinGecko did not answer while the feeds were being
     * asked. Now its ask counts as asking, on both sheets: the control is
     * hidden until the answer, a press that reaches it anyway sends nothing,
     * a card with no figure says the feeds are being asked, and focus stays
     * in the dialog. Over a figure the card keeps its figure — "the link and
     * the code appear when one arrives" would be false over a link — and the
     * control is hidden all the same.
     */
    const records = {
        prices: new Map([[TOKEN_ID, QUOTE_USD as TokenPrice]]),
        known: true,
        complete: true,
        decided: new Set<string>(),
    };
    const answer = scaleRate(0.000025)!;

    for (const kind of ['pay', 'pay-several'] as const) {
        for (const start of ['no rate', 'a rate'] as const) {
            it(`${kind}, over ${start}: one press, one ask, the control hidden and the card saying so until the answer`, async () => {
                const root = mountedRoot();
                let settle: (value: { rate: bigint; atMs: number }) => void = () => undefined;
                const h = {
                    ...handlers(),
                    onPayRecords: () => records,
                    onPayRecordMoved: vi.fn(),
                    onPayFigureChanged: vi.fn(),
                    onPayRate: vi.fn(
                        () =>
                            new Promise<{ rate: bigint; atMs: number }>((resolve) => {
                                settle = resolve;
                            }),
                    ),
                };
                renderStall(
                    root,
                    payView({
                        overlay: kind === 'pay' ? { kind: 'pay', tokenId: TOKEN_ID } : { kind: 'pay-several' },
                        selectionOpen: true,
                        selection: new Map([[TOKEN_ID, 1n]]),
                        ...(start === 'no rate' ? { payRateWhy: 'no-answer' as const } : { payRate: PAY_RATE }),
                    }),
                    h,
                );
                const sheet = root.querySelector(`[data-role="${kind}"]`) as HTMLElement;
                const control = sheet.querySelector('[data-role="pay-refresh"]') as HTMLElement;
                const figure = (): string => sheet.querySelector('[data-role="price"]')?.textContent ?? '';
                const before = figure();
                await Promise.resolve();
                control.focus();
                control.click();
                expect(h.onPayRate).toHaveBeenCalledTimes(1);
                expect(control.closest('[hidden]'), 'the control is hidden while its ask is out').not.toBeNull();
                expect(sheet.contains(document.activeElement), 'focus stays in the sheet').toBe(true);
                if (start === 'no rate') {
                    expect(sheet.textContent, 'the card says the feeds are being asked').toContain(copy.PAY_RATE_ASKING);
                    expect(sheet.textContent, 'never that they did not answer').not.toContain(copy.PAY_NO_RATE_WHY);
                } else {
                    expect(figure(), 'a figure on the card stays').toBe(before);
                    expect(sheet.textContent, 'no asking sentence over a figure and its link').not.toContain(
                        copy.PAY_RATE_ASKING,
                    );
                }
                // A press that reaches the hidden control sends nothing.
                control.click();
                control.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
                expect(h.onPayRate, 'one press, one ask').toHaveBeenCalledTimes(1);

                settle({ rate: answer, atMs: Date.now() });
                await new Promise((resolve) => setTimeout(resolve, 0));
                expect(figure(), 'the answer is on the card').toBe(formatXec(satsForQuote(QUOTE_USD, 1n, answer)!));
                expect(control.closest('[hidden]'), 'and the control is back').toBeNull();
                if (start === 'a rate') {
                    // Focus was parked on the head; the answer moved nothing
                    // a buyer must read, so it goes back to the control.
                    expect(document.activeElement, 'focus given back to the control').toBe(control);
                }
                expect(sheet.textContent).not.toContain(copy.PAY_RATE_ASKING);
                control.click();
                expect(h.onPayRate, 'a press after the answer asks again').toHaveBeenCalledTimes(2);
            });
        }
    }
});

describe('the-valves-own-ask-counts-as-asking', () => {
    /**
     * CRITIC-CARRYOVER-9 item 2 (the critic's `r9a`). A Pay press over an
     * aged rate refetches it — the valve — and that ask set nothing: the
     * refresh control stayed on the sheet, and Pay then "Get a fresh price",
     * or the other way round, sent two asks, each answer moving the figure
     * with a grace of its own. Now the valve's ask counts as asking, as the
     * refresh control's does: that control is hidden while any ask is out,
     * and a press on either control sends no second ask — one ask at a
     * time, whichever control made it. The press after the answer's grace
     * opens the figure on screen, one bigint with its link. The clock is
     * held (`toFake: ['performance']`).
     */
    const records = {
        prices: new Map([[TOKEN_ID, QUOTE_USD as TokenPrice]]),
        known: true,
        complete: true,
        decided: new Set<string>(),
    };
    const aged = { rate: scaleRate(0.00002)!, atMs: Date.now() - PAY_RATE_MAX_AGE_MS - 10_000 };
    const answer = scaleRate(0.000021)!;
    afterEach(() => {
        vi.useRealTimers();
    });

    for (const kind of ['pay', 'pay-several'] as const) {
        for (const order of ['Pay, then the refresh control', 'the refresh control, then Pay', 'Pay twice'] as const) {
            it(`${kind}, ${order}, over an aged rate: two presses, one ask, and the press after the answer opens the figure on screen`, async () => {
                vi.useFakeTimers({ toFake: ['performance'] });
                const root = mountedRoot();
                let settle: (value: { rate: bigint; atMs: number }) => void = () => undefined;
                const h = {
                    ...handlers(),
                    onPayRecords: () => records,
                    onPayRecordMoved: vi.fn(),
                    onPayFigureChanged: vi.fn(),
                    onPayWalletOpened: vi.fn(),
                    onPayRate: vi.fn(
                        () =>
                            new Promise<{ rate: bigint; atMs: number }>((resolve) => {
                                settle = resolve;
                            }),
                    ),
                };
                renderStall(
                    root,
                    payView({
                        overlay: kind === 'pay' ? { kind: 'pay', tokenId: TOKEN_ID } : { kind: 'pay-several' },
                        selectionOpen: true,
                        selection: new Map([[TOKEN_ID, 1n]]),
                        payRate: aged,
                    }),
                    h,
                );
                const sheet = root.querySelector(`[data-role="${kind}"]`) as HTMLElement;
                const pay = sheet.querySelector('[data-role="pay-cashtab"]') as HTMLElement;
                const refreshControl = sheet.querySelector('[data-role="pay-refresh"]') as HTMLElement;
                const press = (control: HTMLElement): void => {
                    control.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
                };
                const [first, second] =
                    order === 'Pay, then the refresh control'
                        ? [pay, refreshControl]
                        : order === 'the refresh control, then Pay'
                          ? [refreshControl, pay]
                          : [pay, pay];
                expect(refreshControl.closest('[hidden]'), 'the refresh control stands before any ask').toBeNull();
                const open = vi.spyOn(window, 'open').mockImplementation(() => null);
                press(first);
                expect(h.onPayRate).toHaveBeenCalledTimes(1);
                expect(refreshControl.closest('[hidden]'), 'the refresh control is hidden while an ask is out').not.toBeNull();
                press(second);
                expect(h.onPayRate, 'two presses, one ask').toHaveBeenCalledTimes(1);
                expect(open, 'nothing opened over the aged rate').not.toHaveBeenCalled();

                settle({ rate: answer, atMs: Date.now() });
                await new Promise((resolve) => setTimeout(resolve, 0));
                expect(h.onPayRate, 'and none after the answer').toHaveBeenCalledTimes(1);
                const sats = satsForQuote(QUOTE_USD, 1n, answer)!;
                expect(sheet.querySelector('[data-role="price"]')?.textContent, 'the answer is on the card').toBe(formatXec(sats));
                expect(refreshControl.closest('[hidden]'), 'the control is back with the answer').toBeNull();

                vi.advanceTimersByTime(PAY_RECOMPOSE_GRACE_MS + 1);
                press(pay);
                expect(open, 'after the grace, the press opens').toHaveBeenCalledTimes(1);
                expect(String(open.mock.calls[0]![0]), 'the figure on screen').toContain(
                    `amount=${formatXecUngrouped(sats)}`,
                );
                open.mockRestore();
                expect(h.onPayRecordMoved, 'all in place').not.toHaveBeenCalled();
            });
        }
    }
});

describe('one-ask-at-a-time-holds-across-a-hand-back', () => {
    /**
     * CRITIC-CARRYOVER-10 item 5 (the critic's `r10`); the app's half is in
     * app.live.test.ts under the same name. One ask at a time held per
     * sheet: a Pay press over an aged rate sent the valve's ask, the next
     * press found the seller's record moved and handed the sheet back, and
     * the sheet painted in its place showed the refresh control — a press on
     * it sent a second ask while the first was out. Now the hand-back says
     * the sheet's own ask is out (`PayShown.asking`), and a sheet painted
     * with the app's "asking" (`payRateAsking`) hides that control and sends
     * nothing from either press. The fake app here paints the sheet again as
     * the real one does: from the records as they stand, "asking" when the
     * hand-back said so.
     */
    const aged = { rate: scaleRate(0.00002)!, atMs: Date.now() - PAY_RATE_MAX_AGE_MS - 10_000 };
    const USD_600 = { code: 'usd', exponent: 2, amount: 600n } as TokenPrice;

    for (const kind of ['pay', 'pay-several'] as const) {
        it(`${kind}: the sheet painted after the hand-back sends no second ask while the valve's is out`, () => {
            const root = mountedRoot();
            const records = {
                prices: new Map([[TOKEN_ID, QUOTE_USD as TokenPrice]]),
                known: true,
                complete: true,
                decided: new Set<string>([TOKEN_ID]),
            };
            const view = payView({
                overlay: kind === 'pay' ? { kind: 'pay', tokenId: TOKEN_ID } : { kind: 'pay-several' },
                selectionOpen: true,
                selection: new Map([[TOKEN_ID, 1n]]),
                payRate: aged,
            });
            const onPayRecordMoved = vi.fn((_tokenId: string | undefined, _pressed: boolean, shown?: PayShown) => {
                renderStall(
                    root,
                    { ...view, prices: records.prices, payRateAsking: shown?.asking === true },
                    h,
                );
            });
            const h = {
                ...handlers(),
                onPayRecords: () => records,
                onPayRecordMoved,
                onPayFigureChanged: vi.fn(),
                onPayWalletOpened: vi.fn(),
                // The valve's ask stays out for the whole test.
                onPayRate: vi.fn(() => new Promise<undefined>(() => undefined)),
            };
            renderStall(root, view, h);
            const press = (role: string): void => {
                (root.querySelector(`[data-role="${kind}"] [data-role="${role}"]`) as HTMLElement).dispatchEvent(
                    new MouseEvent('click', { bubbles: true, cancelable: true }),
                );
            };
            const open = vi.spyOn(window, 'open').mockImplementation(() => null);
            press('pay-cashtab');
            expect(h.onPayRate, 'the valve asks').toHaveBeenCalledTimes(1);
            // The seller's record moves; the next press finds it and hands the sheet back.
            records.prices = new Map([[TOKEN_ID, USD_600]]);
            press('pay-cashtab');
            expect(onPayRecordMoved, 'handed back').toHaveBeenCalledTimes(1);
            expect(onPayRecordMoved.mock.calls[0]![2], 'saying its ask is out').toEqual(
                expect.objectContaining({ asking: true }),
            );
            const refreshControl = root.querySelector(`[data-role="${kind}"] [data-role="pay-refresh"]`) as HTMLElement;
            expect(refreshControl.closest('[hidden]'), 'the refresh control is hidden on the new sheet').not.toBeNull();
            press('pay-refresh');
            press('pay-cashtab');
            expect(h.onPayRate, 'one ask, whichever sheet is on screen').toHaveBeenCalledTimes(1);
            expect(open, 'nothing opened over the aged rate').not.toHaveBeenCalled();
            open.mockRestore();
        });
    }
});

describe('an-ask-that-rejects-clears-its-flag', () => {
    /**
     * CRITIC-CARRYOVER-10 item 6. The valve's and the refresh control's flags
     * came off after the `await`, so an `onPayRate` that rejected left the
     * sheet asking for good: the refresh control hidden, every Pay press
     * over the aged rate sending nothing, and nothing said. Now each flag
     * comes off in a `finally`, and a rejection is a feed that did not
     * answer: the sheet says so, the refresh control is back, and the next
     * press asks again. `readPayRate` does not reject today.
     */
    const aged = { rate: scaleRate(0.00002)!, atMs: Date.now() - PAY_RATE_MAX_AGE_MS - 10_000 };

    for (const kind of ['pay', 'pay-several'] as const) {
        for (const road of ['valve', 'refresh'] as const) {
            it(`${kind}, the ${road}: a rejected ask is no answer, and the next press asks again`, async () => {
                const root = mountedRoot();
                const records = {
                    prices: new Map([[TOKEN_ID, QUOTE_USD as TokenPrice]]),
                    known: true,
                    complete: true,
                    decided: new Set<string>([TOKEN_ID]),
                };
                const h = {
                    ...handlers(),
                    onPayRecords: () => records,
                    onPayRecordMoved: vi.fn(),
                    onPayFigureChanged: vi.fn(),
                    onPayWalletOpened: vi.fn(),
                    onPayRate: vi.fn(() => Promise.reject(new Error('the feed threw'))),
                };
                renderStall(
                    root,
                    payView({
                        overlay: kind === 'pay' ? { kind: 'pay', tokenId: TOKEN_ID } : { kind: 'pay-several' },
                        selectionOpen: true,
                        selection: new Map([[TOKEN_ID, 1n]]),
                        payRate: aged,
                    }),
                    h,
                );
                const sheet = root.querySelector(`[data-role="${kind}"]`) as HTMLElement;
                const control = sheet.querySelector(`[data-role="${road === 'valve' ? 'pay-cashtab' : 'pay-refresh'}"]`) as HTMLElement;
                const refreshControl = sheet.querySelector('[data-role="pay-refresh"]') as HTMLElement;
                const open = vi.spyOn(window, 'open').mockImplementation(() => null);
                control.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
                expect(h.onPayRate).toHaveBeenCalledTimes(1);
                await new Promise((resolve) => setTimeout(resolve, 0));
                expect(refreshControl.closest('[hidden]'), 'the refresh control is back').toBeNull();
                expect(sheet.textContent, 'no answer, said on the card').toContain(copy.PAY_RATE_WHY_TEXT['no-answer']);
                expect(sheet.querySelector('[data-role="pay-valve"]')?.textContent, 'and on the valve').toBe(
                    copy.PAY_RATE_UNAVAILABLE_NO_PAY,
                );
                expect(sheet.querySelector('[data-role="pay-cashtab"]'), 'no Pay without a figure').toBeNull();
                refreshControl.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
                expect(h.onPayRate, 'the next press asks again').toHaveBeenCalledTimes(2);
                await new Promise((resolve) => setTimeout(resolve, 0));
                expect(open, 'nothing opened').not.toHaveBeenCalled();
                open.mockRestore();
            });
        }
    }
});

describe('a-line-never-asks-for-a-press-after-a-wallet-opened', () => {
    /**
     * CRITIC-CARRYOVER-7 item 2. The press that opens a wallet cleared the
     * record line's ask (`pressedLine`) and left the valve's standing:
     * "Rate refreshed \u2014 press Pay again" or "Price updated \u2014 review
     * and pay again" went on asking after the wallet opened, and a buyer
     * asked for another press may pay twice. Now the valve's line falls
     * back to its first clause, as the record line does, and stays so until
     * a Pay press opens nothing: the refresh control is no Pay press, so its
     * answer after an open asks for none; an absorbed Pay press may ask
     * again. The flag rides a paint (`payWalletOpened`), and "Pay
     * several"'s hand-back (`PayShown.opened`), the one hand-back that
     * carries its line to a sheet that composes again. The clock is held
     * (`toFake: ['performance']`).
     */
    const aged = { rate: scaleRate(0.00002)!, atMs: Date.now() - PAY_RATE_MAX_AGE_MS - 10_000 };
    const answer = scaleRate(0.000025)!;
    const again = scaleRate(0.00003)!;
    const records = {
        prices: new Map([[TOKEN_ID, QUOTE_USD as TokenPrice]]),
        known: true,
        complete: true,
        decided: new Set<string>(),
    };
    afterEach(() => {
        vi.useRealTimers();
    });

    for (const kind of ['pay', 'pay-several'] as const) {
        for (const road of ['valve', 'refresh'] as const) {
            it(`${kind}, the ${road}’s line: the press that opens drops the ask, a refresh after it asks for none, and an absorbed Pay press asks again`, async () => {
                vi.useFakeTimers({ toFake: ['performance'] });
                const root = mountedRoot();
                const rates = [answer, again];
                const h = {
                    ...handlers(),
                    onPayRecords: () => records,
                    onPayRecordMoved: vi.fn(),
                    onPayFigureChanged: vi.fn(),
                    onPayWalletOpened: vi.fn(),
                    onPayRate: vi.fn(async () => ({ rate: rates.shift()!, atMs: Date.now() })),
                };
                renderStall(
                    root,
                    payView({
                        overlay: kind === 'pay' ? { kind: 'pay', tokenId: TOKEN_ID } : { kind: 'pay-several' },
                        selectionOpen: true,
                        selection: new Map([[TOKEN_ID, 1n]]),
                        payRate: road === 'valve' ? aged : { rate: aged.rate, atMs: Date.now() },
                    }),
                    h,
                );
                const sheet = root.querySelector(`[data-role="${kind}"]`)!;
                const valve = (): string | undefined => sheet.querySelector('[data-role="pay-valve"]')?.textContent ?? undefined;
                const refresh = (): void => (sheet.querySelector('[data-role="pay-refresh"]') as HTMLElement).click();
                if (road === 'valve') {
                    expect(pressForUrl(root, 'pay-cashtab'), 'over an aged rate: the valve asks').toBeUndefined();
                } else {
                    refresh();
                }
                await new Promise((resolve) => setTimeout(resolve, 0));
                const [asking, first] =
                    road === 'valve'
                        ? [copy.PAY_RATE_MOVED, copy.PAY_RATE_MOVED_OPENED]
                        : [copy.PAY_RATE_REFRESHED, copy.PAY_RATE_REFRESHED_OPENED];
                expect(valve(), 'before any wallet opened, the line asks').toBe(asking);
                expect(asking.startsWith(`${first} \u2014 `), 'the first clause').toBe(true);

                vi.advanceTimersByTime(PAY_RECOMPOSE_GRACE_MS + 1);
                expect(pressForUrl(root, 'pay-cashtab'), 'after the grace: a wallet opens').toBeDefined();
                expect(h.onPayWalletOpened).toHaveBeenCalledTimes(1);
                expect(valve(), 'the press that opened drops the ask').toBe(first);
                expect(valve()).not.toMatch(/again/i);

                // The refresh control is no Pay press: its answer after an
                // open asks for none, though it moved the figure.
                refresh();
                await new Promise((resolve) => setTimeout(resolve, 0));
                expect(h.onPayRate).toHaveBeenCalledTimes(2);
                expect(valve(), 'a refresh after the open asks for no press').toBe(copy.PAY_RATE_REFRESHED_OPENED);

                // A Pay press inside that answer's grace opens nothing: it
                // may ask again.
                vi.advanceTimersByTime(100);
                expect(pressForUrl(root, 'pay-cashtab'), 'inside the answer’s grace').toBeUndefined();
                expect(valve(), 'an absorbed Pay press asks again').toBe(copy.PAY_RATE_REFRESHED);
                expect(document.getElementById('sr-live')?.textContent?.trim()).toBe(copy.PAY_RATE_REFRESHED);

                vi.advanceTimersByTime(PAY_RECOMPOSE_GRACE_MS + 1);
                expect(pressForUrl(root, 'pay-cashtab'), 'after the grace: a wallet opens again').toBeDefined();
                expect(valve(), 'and the ask drops again').toBe(copy.PAY_RATE_REFRESHED_OPENED);
                expect(h.onPayRecordMoved, 'all in place').not.toHaveBeenCalled();
            });
        }

        it(`${kind}: a line painted after a wallet opened asks for no press`, () => {
            const root = mountedRoot();
            const view = payView({
                overlay: kind === 'pay' ? { kind: 'pay', tokenId: TOKEN_ID } : { kind: 'pay-several' },
                selectionOpen: true,
                selection: new Map([[TOKEN_ID, 1n]]),
                payRate: { rate: aged.rate, atMs: Date.now() },
                payRateOutcome: 'refreshed',
            });
            const valve = (at: HTMLElement): string | undefined =>
                at.querySelector(`[data-role="${kind}"] [data-role="pay-valve"]`)?.textContent ?? undefined;
            renderStall(root, view, { ...handlers(), onPayRecords: () => records });
            expect(valve(root), 'a carried line asks, before any open').toBe(copy.PAY_RATE_REFRESHED);
            const after = mountedRoot();
            renderStall(after, { ...view, payWalletOpened: true }, { ...handlers(), onPayRecords: () => records });
            expect(valve(after), 'painted after an open: no ask').toBe(copy.PAY_RATE_REFRESHED_OPENED);
        });
    }

    it('pay-several: a hand-back that carries the line carries the open with it', () => {
        // The one road a sheet hands itself back with the valve's line
        // standing and no Pay press: a refresh press finds a chosen item
        // taken out, and the items still chosen did not change.
        const TEA_USD = { code: 'usd', exponent: 2, amount: 300n } as TokenPrice;
        const both = { ...records, prices: new Map([[TOKEN_ID, QUOTE_USD as TokenPrice], [TOKEN_UNLISTED, TEA_USD]]) };
        let now: typeof records = both;
        const root = mountedRoot();
        const h = {
            ...handlers(),
            onPayRecords: () => now,
            onPayRecordMoved: vi.fn(),
            onPayFigureChanged: vi.fn(),
            onPayWalletOpened: vi.fn(),
        };
        renderStall(
            root,
            payView({
                overlay: { kind: 'pay-several' },
                tokens: new Map([
                    [TOKEN_ID, BEANS],
                    [TOKEN_UNLISTED, PAY_TEA],
                ]),
                prices: both.prices,
                selectionOpen: true,
                selection: new Map([
                    [TOKEN_ID, 1n],
                    [TOKEN_UNLISTED, 1n],
                ]),
                payRate: { rate: aged.rate, atMs: Date.now() },
                payRateOutcome: 'refreshed',
            }),
            h,
        );
        expect(pressForUrl(root, 'pay-cashtab'), 'a wallet opens').toBeDefined();
        now = records;
        (root.querySelector('[data-role="pay-several"] [data-role="pay-refresh"]') as HTMLElement).click();
        expect(h.onPayRecordMoved).toHaveBeenCalledTimes(1);
        expect(h.onPayRecordMoved).toHaveBeenCalledWith(
            undefined,
            false,
            expect.objectContaining({ outcome: 'refreshed', opened: true }),
        );
    });
});

describe('a-valve-answer-after-a-later-open-asks-for-no-press', () => {
    /**
     * CRITIC-CARRYOVER-10 item 1 (the critic's `r10c`); the app's half is in
     * app.live.test.ts under the same name. A Pay press over an aged rate
     * sends the valve's ask; the seller's record moves under the sheet while
     * it is out and the sheet is recomposed in place; a press after the
     * grace opens a wallet at the figure on screen; then the valve's answer
     * lands. Its tail found the figure recomposed and absorbed a press that
     * had come BEFORE the open: the line asked the buyer who had just
     * opened a wallet to "press Pay again", and the sheet was handed back as
     * a Pay press. Now that tail, after a later open, keeps the line as the
     * open left it and hands the sheet back as no Pay press would.
     *
     * On the single sheet the road is the seller's republish in XEC: the
     * sheet needs no rate then, so the press after the grace opens. "Pay
     * several" composes in one unit and holds its aged rate for the whole
     * ask, so a press can open there only if the wall clock steps back
     * (the rate's age is read on `Date.now()`): staged as that. The page's
     * monotonic clock is held (`toFake: ['performance']`).
     */
    const XEC_QUOTE = { code: 'xec', exponent: 2, amount: 1_000_000n } as TokenPrice;
    const USD_600 = { code: 'usd', exponent: 2, amount: 600n } as TokenPrice;
    const rate = scaleRate(0.00002)!;
    afterEach(() => {
        vi.useRealTimers();
    });

    for (const kind of ['pay', 'pay-several'] as const) {
        it(`${kind}: the valve's answer after a later open keeps the line's first clause and hands back no press`, async () => {
            vi.useFakeTimers({ toFake: ['performance'] });
            const root = mountedRoot();
            const records = {
                prices: new Map([[TOKEN_ID, QUOTE_USD as TokenPrice]]),
                known: true,
                complete: true,
                decided: new Set<string>([TOKEN_ID]),
            };
            let settle: (value: { rate: bigint; atMs: number }) => void = () => undefined;
            const h = {
                ...handlers(),
                onPayRecords: () => records,
                onPayRecordMoved: vi.fn(),
                onPayFigureChanged: vi.fn(),
                onPayWalletOpened: vi.fn(),
                onPayRate: vi.fn(
                    () =>
                        new Promise<{ rate: bigint; atMs: number }>((resolve) => {
                            settle = resolve;
                        }),
                ),
            };
            // Fresh on the single sheet's own road too: its valve is reached
            // the same way, over a rate read as aged at the press.
            const opened = Date.now();
            renderStall(
                root,
                payView({
                    overlay: kind === 'pay' ? { kind: 'pay', tokenId: TOKEN_ID } : { kind: 'pay-several' },
                    selectionOpen: true,
                    selection: new Map([[TOKEN_ID, 1n]]),
                    payRate: { rate, atMs: opened },
                }),
                h,
            );
            const sheet = root.querySelector(`[data-role="${kind}"]`) as HTMLElement;
            const valve = (): string => sheet.querySelector('[data-role="pay-valve"]')?.textContent ?? '';
            const figure = (): string => sheet.querySelector('[data-role="price"]')?.textContent ?? '';

            // The valve: a press over a rate the page reads as aged asks.
            const aged = vi.spyOn(Date, 'now').mockImplementation(() => opened + PAY_RATE_MAX_AGE_MS + 10_000);
            expect(pressForUrl(root, 'pay-cashtab'), 'over an aged rate: the valve asks').toBeUndefined();
            expect(h.onPayRate).toHaveBeenCalledTimes(1);
            if (kind === 'pay') {
                aged.mockRestore();
            }

            // The seller's record moves while the ask is out: recomposed in place.
            records.prices = new Map([[TOKEN_ID, kind === 'pay' ? XEC_QUOTE : USD_600]]);
            recheckPaySheet(root);
            const inPlace = kind === 'pay' ? copy.PAY_QUOTE_CHANGED_UNPRESSED : copy.payItemsChangedUnpressed('Roasted Beans');
            expect(valve(), 'in place: the first clause').toBe(inPlace);
            const shown = figure();
            expect(shown, 'the move is on the card').toBe(kind === 'pay' ? '10,000' : '300,000');

            // On "Pay several" the wall clock steps back: the rate reads fresh.
            if (kind === 'pay-several') {
                aged.mockRestore();
            }
            vi.advanceTimersByTime(PAY_RECOMPOSE_GRACE_MS + 1);
            const open = vi.spyOn(window, 'open').mockImplementation(() => null);
            (sheet.querySelector('[data-role="pay-cashtab"]') as HTMLElement).dispatchEvent(
                new MouseEvent('click', { bubbles: true, cancelable: true }),
            );
            expect(open, 'after the grace, a wallet opens').toHaveBeenCalledTimes(1);
            expect(String(open.mock.calls[0]![0]), 'at the figure on screen').toContain(
                `amount=${shown.replace(/,/g, '')}.00`,
            );
            expect(h.onPayWalletOpened).toHaveBeenCalledTimes(1);

            // The valve's answer lands after the open.
            settle({ rate: scaleRate(0.000021)!, atMs: Date.now() });
            await new Promise((resolve) => setTimeout(resolve, 0));
            expect(valve(), 'no "again" after a wallet opened').toBe(inPlace);
            expect(valve()).not.toMatch(/again/i);
            expect(h.onPayRecordMoved, 'handed back once').toHaveBeenCalledTimes(1);
            expect(h.onPayRecordMoved, 'as no Pay press').toHaveBeenCalledWith(
                kind === 'pay' ? TOKEN_ID : undefined,
                false,
                HANDED_BACK,
            );
            expect(figure(), 'the figure the wallet opened at still stands').toBe(shown);
            expect(open, 'and nothing else opened').toHaveBeenCalledTimes(1);
            open.mockRestore();
        });
    }
});

describe('a-lost-sheet-never-says-no-wallet-opened-after-one-did', () => {
    /**
     * CRITIC-CARRYOVER-8 item 2 (the critic's `r1`); the hand-back half is in
     * app.live.test.ts under the same name. A Pay press opens a wallet; the
     * seller then takes the item off the rail — they saw the payment on
     * Activity — or republishes it in a unit this page does not paint, and
     * the sheet goes lost in place. It said "\u2026 \u2014 no wallet was opened"
     * to a buyer who may just have paid. Once a wallet has opened, the lost
     * sheet says its first clause alone, on both sheets, in place and on the
     * sheet painted after a hand-back (`payWalletWasOpened`), whatever the
     * sheet absorbed since.
     */
    const records = (prices: Map<string, TokenPrice>) => ({
        prices,
        known: true,
        complete: true,
        decided: new Set([TOKEN_ID]),
    });
    const quoted = () => records(new Map([[TOKEN_ID, QUOTE_USD as TokenPrice]]));
    const moves = {
        gone: () => records(new Map()),
        unshown: () => records(new Map([[TOKEN_ID, { ...QUOTE_USD, code: 'zzz' } as TokenPrice]])),
    } as const;
    const firstClause = {
        pay: { gone: copy.PAY_QUOTE_GONE_OPENED, unshown: copy.PAY_QUOTE_UNSHOWN_OPENED },
        'pay-several': { gone: copy.PAY_SEVERAL_GONE_OPENED, unshown: copy.PAY_SEVERAL_GONE_OPENED },
    } as const;
    const whole = {
        pay: { gone: copy.PAY_QUOTE_GONE, unshown: copy.PAY_QUOTE_UNSHOWN },
        'pay-several': { gone: copy.PAY_SEVERAL_GONE, unshown: copy.PAY_SEVERAL_GONE },
    } as const;
    afterEach(() => {
        vi.useRealTimers();
    });

    it('each first clause is its sentence’s own, and none of them says no wallet was opened', () => {
        for (const [short, long] of [
            [copy.PAY_QUOTE_GONE_OPENED, copy.PAY_QUOTE_GONE],
            [copy.PAY_QUOTE_UNSHOWN_OPENED, copy.PAY_QUOTE_UNSHOWN],
            [copy.PAY_SEVERAL_GONE_OPENED, copy.PAY_SEVERAL_GONE],
        ] as const) {
            expect(long).toBe(`${short} \u2014 no wallet was opened`);
            expect(short).not.toMatch(/wallet/i);
        }
    });

    for (const kind of ['pay', 'pay-several'] as const) {
        const overlay = kind === 'pay' ? ({ kind: 'pay', tokenId: TOKEN_ID } as const) : ({ kind: 'pay-several' } as const);
        for (const move of ['gone', 'unshown'] as const) {
            it(`${kind}: a re-read ${move} in place after the press that opened says the first clause`, () => {
                let now = quoted();
                const root = mountedRoot();
                const h = {
                    ...handlers(),
                    onPayRecords: () => now,
                    onPayRecordMoved: vi.fn(),
                    onPayFigureChanged: vi.fn(),
                    onPayWalletOpened: vi.fn(),
                };
                renderStall(
                    root,
                    payView({ overlay, selectionOpen: true, selection: new Map([[TOKEN_ID, 1n]]), payRate: PAY_RATE }),
                    h,
                );
                expect(pressForUrl(root, 'pay-cashtab'), 'a wallet opened').toBeDefined();
                now = moves[move]();
                recheckPaySheet(root);
                const sheet = root.querySelector(`[data-role="${kind}"]`)!;
                expect(sheet.querySelector('[data-role="pay-lost"]')?.textContent).toBe(firstClause[kind][move]);
                expect(sheet.textContent).not.toContain('no wallet was opened');
                expect(document.getElementById('sr-live')?.textContent?.trim(), 'and that is what is spoken').toBe(
                    firstClause[kind][move],
                );
            });

            it(`${kind}: ${move}, with no wallet opened, still says so`, () => {
                let now = quoted();
                const root = mountedRoot();
                renderStall(
                    root,
                    payView({ overlay, selectionOpen: true, selection: new Map([[TOKEN_ID, 1n]]), payRate: PAY_RATE }),
                    { ...handlers(), onPayRecords: () => now, onPayRecordMoved: vi.fn(), onPayFigureChanged: vi.fn() },
                );
                now = moves[move]();
                recheckPaySheet(root);
                expect(root.querySelector('[data-role="pay-lost"]')?.textContent).toBe(whole[kind][move]);
            });

            it(`${kind}: ${move}, painted after a hand-back from a sheet that opened a wallet, says the first clause`, () => {
                const lostView = (opened: boolean): StallView =>
                    payView({
                        overlay,
                        prices: moves[move]().prices,
                        selectionOpen: true,
                        // The app's paint prunes the choice; the sheet it paints
                        // then holds nothing chosen.
                        selection: kind === 'pay' ? new Map([[TOKEN_ID, 1n]]) : new Map(),
                        payRecordMoved: [TOKEN_ID],
                        ...(opened ? { payWalletWasOpened: true as const } : {}),
                    });
                const after = mountedRoot();
                renderStall(after, lostView(true), handlers());
                expect(after.querySelector('[data-role="pay-lost"]')?.textContent).toBe(firstClause[kind][move]);
                const before = mountedRoot();
                renderStall(before, lostView(false), handlers());
                expect(before.querySelector('[data-role="pay-lost"]')?.textContent, 'no wallet opened').toBe(
                    whole[kind][move],
                );
            });
        }

        it(`${kind}: a Pay press absorbed after the open does not bring the claim back`, () => {
            vi.useFakeTimers({ toFake: ['performance'] });
            const moved = { ...QUOTE_USD, amount: 600n } as TokenPrice;
            let now = quoted();
            const root = mountedRoot();
            const h = {
                ...handlers(),
                onPayRecords: () => now,
                onPayRecordMoved: vi.fn(),
                onPayFigureChanged: vi.fn(),
                onPayWalletOpened: vi.fn(),
            };
            renderStall(
                root,
                payView({ overlay, selectionOpen: true, selection: new Map([[TOKEN_ID, 1n]]), payRate: PAY_RATE }),
                h,
            );
            expect(pressForUrl(root, 'pay-cashtab'), 'a wallet opened').toBeDefined();
            now = records(new Map([[TOKEN_ID, moved]]));
            recheckPaySheet(root);
            expect(pressForUrl(root, 'pay-cashtab'), 'inside the grace of the move: absorbed').toBeUndefined();
            expect(h.onPayRecordMoved, 'handed back').toHaveBeenCalledTimes(1);
            now = moves.gone();
            recheckPaySheet(root);
            expect(root.querySelector('[data-role="pay-lost"]')?.textContent).toBe(firstClause[kind].gone);
        });
    }
});

describe('a-margin-or-words-change-is-taken-in-place-and-the-press-opens', () => {
    /**
     * The owner (2026-09-25): "moved" is what the buyer pays changing — the
     * figure, the unit or the surcharge. A record that changed only its
     * tolerance or its words is taken in place at the press: no stop, no
     * second press, and the valve measures against the margin it states now.
     */
    const records = (price: { code: string; exponent: number; amount: bigint; tolerancePct?: number }, words?: string) => ({
        prices: new Map([[TOKEN_ID, price]]),
        ...(words === undefined ? {} : { descriptions: new Map([[TOKEN_ID, words]]) }),
        known: true,
        complete: true,
        decided: new Set<string>(),
    });
    const press = (root: HTMLElement) => {
        const open = vi.spyOn(window, 'open').mockImplementation(() => null);
        (root.querySelector('[data-role="pay-cashtab"]') as HTMLElement).dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
        return open;
    };

    it('a new margin and new words: the press opens at once, and the sheet shows both', () => {
        const root = document.createElement('div');
        const h = {
            ...handlers(),
            onPayRecords: () => records({ ...QUOTE_USD, tolerancePct: 7 }, 'Now with a lid'),
            onPayRecordMoved: vi.fn(),
        };
        renderStall(root, payView({ overlay: { kind: 'pay', tokenId: TOKEN_ID }, payRate: { ...PAY_RATE, atMs: Date.now() } }), h);
        const figure = root.querySelector('[data-role="pay"] [data-role="price"]')?.textContent;
        expect(root.querySelector('[data-role="pay-words"]')).toBeNull();
        const open = press(root);
        expect(open, 'no stop and no second press').toHaveBeenCalledTimes(1);
        open.mockRestore();
        expect(h.onPayRecordMoved).not.toHaveBeenCalled();
        expect(root.querySelector('[data-role="pay-valve"]')?.textContent ?? '').toBe('');
        expect(root.querySelector('[data-role="pay"] [data-role="price"]')?.textContent, 'the same figure').toBe(figure);
        expect(root.querySelector('[data-role="pay-words"]')?.textContent).toBe('Now with a lid');
        expect(root.querySelector('[data-role="pay"] .sheet-head')?.textContent).not.toContain(copy.QUOTE_NO_WORDS_LINE);
        expect(root.querySelector('[data-role="pay-tolerance"]')?.textContent).toBe(copy.payTolerance(7));
    });

    it('the same figure at another exponent is the same payment and opens at once', () => {
        const root = document.createElement('div');
        const h = { ...handlers(), onPayRecords: () => records({ code: 'usd', exponent: 3, amount: 5000n }), onPayRecordMoved: vi.fn() };
        renderStall(root, payView({ overlay: { kind: 'pay', tokenId: TOKEN_ID }, payRate: { ...PAY_RATE, atMs: Date.now() } }), h);
        const open = press(root);
        expect(open).toHaveBeenCalledTimes(1);
        open.mockRestore();
        expect(h.onPayRecordMoved).not.toHaveBeenCalled();
    });

    it('the valve measures a moved rate against the margin the record states at the press', async () => {
        // The painted record states no margin (the valve's default, 2%); the
        // record now states 10%, and the fresh rate moves the figure ~5%.
        const stale = { rate: scaleRate(0.00002)!, atMs: Date.now() - 300_000 };
        const valveAfter = async (now: ReturnType<typeof records>): Promise<string> => {
            const root = mountedRoot();
            const h = {
                ...handlers(),
                onPayRate: vi.fn(async () => ({ rate: scaleRate(0.000019)!, atMs: Date.now() })),
                onPayRecords: () => now,
                onPayRecordMoved: vi.fn(),
            };
            renderStall(root, payView({ overlay: { kind: 'pay', tokenId: TOKEN_ID }, payRate: stale }), h);
            const open = press(root);
            await new Promise((resolve) => setTimeout(resolve, 0));
            expect(open, 'a stale rate never opens on the first press').not.toHaveBeenCalled();
            open.mockRestore();
            expect(h.onPayRecordMoved).not.toHaveBeenCalled();
            return root.querySelector('[data-role="pay-valve"]')?.textContent ?? '';
        };
        expect(await valveAfter(records(QUOTE_USD))).toBe(copy.PAY_RATE_MOVED);
        expect(await valveAfter(records({ ...QUOTE_USD, tolerancePct: 10 }))).toBe(copy.PAY_RATE_REFRESHED);
    });

    it('Pay several: a chosen item’s new margin opens at once', () => {
        const OTHER = '79'.repeat(32);
        const root = document.createElement('div');
        const both = new Map<string, TokenPrice>([
            [TOKEN_ID, { code: 'xec', exponent: 2, amount: 500_000n }],
            [OTHER, { code: 'xec', exponent: 2, amount: 700_000n }],
        ]);
        const h = {
            ...handlers(),
            onPayRecords: () => ({
                prices: new Map([...both, [OTHER, { ...both.get(OTHER)!, tolerancePct: 4 }]]),
                known: true,
                complete: true,
                decided: new Set<string>(),
            }),
            onPayRecordMoved: vi.fn(),
        };
        renderStall(
            root,
            payView({
                tokens: new Map([[TOKEN_ID, BEANS], [OTHER, { ...BEANS, tokenId: OTHER, name: 'Green Tea' }]]),
                prices: both,
                overlay: { kind: 'pay-several' },
                selectionOpen: true,
                selection: new Map([[TOKEN_ID, 1n], [OTHER, 1n]]),
            }),
            h,
        );
        const open = press(root);
        expect(open).toHaveBeenCalledTimes(1);
        open.mockRestore();
        expect(h.onPayRecordMoved).not.toHaveBeenCalled();
    });
});

describe('a-stale-rate-is-refetched-on-pay-and-a-jump-needs-a-second-press', () => {
    /**
     * The press is where a stale rate is caught, and the press never opens a
     * wallet afterwards: WebKit blocks `window.open` past an awaited fetch and
     * returns `null` whether it blocked or not, so an auto-open would be a
     * silent no-op on every iPhone. A second press is always required.
     */
    const stale = { rate: scaleRate(0.00002)!, atMs: Date.now() - 300_000 };
    afterEach(() => {
        vi.useRealTimers();
    });

    it('refetches, repaints in place and asks for the press again', async () => {
        vi.useFakeTimers({ toFake: ['performance'] });
        const view = payView({
            overlay: { kind: 'pay', tokenId: TOKEN_ID },
            payRate: stale,
        });
        const root = mountedRoot();
        const h = {
            ...handlers(),
            onPayRate: vi.fn(async () => ({
                // A move well past the default valve: half the price per XEC
                // doubles the satoshis.
                rate: scaleRate(0.00001)!,
                atMs: Date.now(),
            })),
        };
        renderStall(root, view, h);
        // The buyer's own quantity, which must survive the refetch.
        (
            root.querySelector('[data-role="pay-quantity-edit"]') as HTMLElement
        ).dispatchEvent(new MouseEvent('click', { bubbles: true }));
        const field = root.querySelector('[data-role="pay-quantity"]') as HTMLInputElement;
        field.value = '3';
        field.dispatchEvent(new Event('input'));

        const open = vi.spyOn(window, 'open').mockImplementation(() => null);
        const control = root.querySelector('[data-role="pay-cashtab"]') as HTMLElement;
        control.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
        expect(open, 'the stale press opened nothing').not.toHaveBeenCalled();
        await new Promise((resolve) => setTimeout(resolve, 0));

        expect(h.onPayRate).toHaveBeenCalledTimes(1);
        expect(root.querySelector('[data-role="pay-valve"]')?.textContent).toBe(
            copy.PAY_RATE_MOVED,
        );
        expect(
            (root.querySelector('[data-role="pay-quantity"]') as HTMLInputElement).value,
            'the quantity is the buyer’s and survives the refetch',
        ).toBe('3');
        const fresh = satsForQuote(QUOTE_USD, 3n, scaleRate(0.00001)!)!;
        expect(
            root.querySelector('[data-role="pay"] [data-role="price"]')?.textContent,
        ).toBe(formatXec(fresh));
        expect(control.textContent, 'the control restates the figure it will open').toBe(
            copy.payFigure(formatXec(fresh)),
        );
        // The second press, on a rate that is now fresh, is the one that
        // opens — made after the grace the answer's new figure started (the
        // owner's standing rule, CRITIC-CARRYOVER-5 item 1; a press inside
        // it is `a-double-tap-over-a-valve-or-refresh-answer-opens-nothing`).
        vi.advanceTimersByTime(PAY_RECOMPOSE_GRACE_MS + 1);
        control.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
        expect(open).toHaveBeenCalledOnce();
        expect(String(open.mock.calls[0]![0])).toBe(
            cashtabPayUrl(ADDR, fresh, encodePaymentMemoHex(TOKEN_ID, 3n)!),
        );
        open.mockRestore();
    });

    it('says the rate merely refreshed when the figure did not move', async () => {
        const root = mountedRoot();
        const h = {
            ...handlers(),
            onPayRate: vi.fn(async () => ({ rate: stale.rate, atMs: Date.now() })),
        };
        renderStall(
            root,
            payView({ overlay: { kind: 'pay', tokenId: TOKEN_ID }, payRate: stale }),
            h,
        );
        (root.querySelector('[data-role="pay-cashtab"]') as HTMLElement).dispatchEvent(
            new MouseEvent('click', { bubbles: true, cancelable: true }),
        );
        await new Promise((resolve) => setTimeout(resolve, 0));
        expect(root.querySelector('[data-role="pay-valve"]')?.textContent).toBe(
            copy.PAY_RATE_REFRESHED,
        );
    });

    it('says so when no fresh price arrived', async () => {
        const root = mountedRoot();
        const h = { ...handlers(), onPayRate: vi.fn(async () => undefined) };
        renderStall(
            root,
            payView({ overlay: { kind: 'pay', tokenId: TOKEN_ID }, payRate: stale }),
            h,
        );
        (root.querySelector('[data-role="pay-cashtab"]') as HTMLAnchorElement).dispatchEvent(
            new MouseEvent('click', { bubbles: true, cancelable: true }),
        );
        await new Promise((resolve) => setTimeout(resolve, 0));
        // No figure, so no Pay; the refresh control stays
        // (`a-sheet-with-no-rate-offers-a-way-to-ask-again`) and names
        // itself: the line asks for no press (CRITIC-CARRYOVER-8 item 4).
        expect(root.querySelector('[data-role="pay-valve"]')?.textContent).toBe(copy.PAY_RATE_UNAVAILABLE_NO_PAY);
        expect(root.querySelector('[data-role="pay-cashtab"]')).toBeNull();
    });

    it('lets a fresh rate through untouched', () => {
        const root = document.createElement('div');
        const h = { ...handlers(), onPayRate: vi.fn(async () => undefined) };
        renderStall(
            root,
            payView({
                overlay: { kind: 'pay', tokenId: TOKEN_ID },
                payRate: { rate: scaleRate(0.00002)!, atMs: Date.now() },
            }),
            h,
        );
        const press = new MouseEvent('click', { bubbles: true, cancelable: true });
        // Stubbed: happy-dom's own `window.open` loads the page it is handed,
        // and this press opens one — a real request to cashtab.com from the
        // test run, surfacing as an unhandled parse error whenever it
        // answered before the file ended (carry-over round 7).
        const open = vi.spyOn(window, 'open').mockImplementation(() => null);
        try {
            (root.querySelector('[data-role="pay-cashtab"]') as HTMLAnchorElement).dispatchEvent(
                press,
            );
            expect(press.defaultPrevented).toBe(false);
            expect(h.onPayRate).not.toHaveBeenCalled();
            expect(open, 'the fresh rate opens at once').toHaveBeenCalledTimes(1);
        } finally {
            open.mockRestore();
        }
    });
});

describe('a-pay-codes-timer-is-kept-per-root', () => {
    /**
     * The critic, CARRYOVER-2 item 10. The code timer that takes a pay
     * sheet's code away when its rate ages was one module-wide slot: any
     * other root's paint cleared it, and any other root's sheet took it, so
     * the first sheet kept a code past its rate's lifetime. One slot per
     * root now (`payQrTimers`), beside the record check (`payRecordChecks`).
     */
    it('another root’s sheet and another root’s paint leave this sheet’s timer armed', () => {
        vi.useFakeTimers();
        try {
            const now = Date.now();
            const aging = { rate: PAY_RATE.rate, atMs: now - PAY_RATE_MAX_AGE_MS + 1_000 };
            const a = document.createElement('div');
            renderStall(a, payView({ overlay: { kind: 'pay', tokenId: TOKEN_ID }, payRate: aging }), handlers());
            expect(a.querySelector('[data-role="pay-qr"]'), 'the code is drawn').not.toBeNull();
            // Another root's sheet arms a timer of its own; a third root paints.
            const b = document.createElement('div');
            renderStall(b, payView({ overlay: { kind: 'pay', tokenId: TOKEN_ID }, payRate: { ...aging, atMs: now } }), handlers());
            renderStall(document.createElement('div'), payView(), handlers());
            vi.advanceTimersByTime(1_001);
            expect(a.querySelector('[data-role="pay-qr"]'), 'this sheet’s code aged out on time').toBeNull();
            expect(a.textContent).toContain(copy.PAY_QR_STALE);
            expect(b.querySelector('[data-role="pay-qr"]'), 'the other sheet’s rate is still young').not.toBeNull();
            // A paint of the same root still clears the timer it replaced.
            const c = document.createElement('div');
            renderStall(c, payView({ overlay: { kind: 'pay', tokenId: TOKEN_ID }, payRate: { ...aging, atMs: Date.now() - PAY_RATE_MAX_AGE_MS + 1_000 } }), handlers());
            const first = c.querySelector('[data-role="pay"]')!;
            renderStall(c, payView(), handlers());
            vi.advanceTimersByTime(1_001);
            expect(first.querySelector('[data-role="pay-qr"]'), 'a replaced sheet is not refreshed').not.toBeNull();
        } finally {
            vi.useRealTimers();
        }
    });
});

describe('a-pay-qr-never-carries-a-stale-amount', () => {
    /**
     * A phone can scan a code an hour after it was painted, and the amount in
     * it was derived from a rate that has moved since. The code has the rate's
     * own lifetime, and after that it is taken away rather than left scannable.
     */
    it('swaps the code for a line once the rate ages out', () => {
        vi.useFakeTimers();
        try {
            const root = document.createElement('div');
            renderStall(
                root,
                payView({
                    overlay: { kind: 'pay', tokenId: TOKEN_ID },
                    payRate: { rate: scaleRate(0.00002)!, atMs: Date.now() },
                }),
                handlers(),
            );
            expect(root.querySelector('[data-role="pay-qr"]')).not.toBeNull();
            vi.advanceTimersByTime(PAY_RATE_MAX_AGE_MS + 1_000);
            expect(root.querySelector('[data-role="pay-qr"]')).toBeNull();
            expect(root.textContent).toContain(copy.PAY_QR_STALE);
        } finally {
            vi.useRealTimers();
        }
    });

    it('never ages an xec quote, which has no rate in it', () => {
        vi.useFakeTimers();
        try {
            const root = document.createElement('div');
            renderStall(
                root,
                payView({
                    overlay: { kind: 'pay', tokenId: TOKEN_ID },
                    prices: new Map([
                        [TOKEN_ID, { code: 'xec', exponent: 2, amount: 500_000n }],
                    ]),
                }),
                handlers(),
            );
            vi.advanceTimersByTime(PAY_RATE_MAX_AGE_MS * 4);
            expect(root.querySelector('[data-role="pay-qr"]')).not.toBeNull();
            expect(root.textContent).not.toContain(copy.PAY_QR_STALE);
        } finally {
            vi.useRealTimers();
        }
    });

    it('opens the fold on a desk and leaves it closed on a phone', () => {
        const withWidth = (matches: boolean): HTMLElement => {
            vi.stubGlobal('matchMedia', () => ({ matches }));
            const root = document.createElement('div');
            renderStall(
                root,
                payView({
                    overlay: { kind: 'pay', tokenId: TOKEN_ID },
                    payRate: { rate: scaleRate(0.00002)!, atMs: Date.now() },
                }),
                handlers(),
            );
            vi.unstubAllGlobals();
            return root;
        };
        expect(
            (withWidth(true).querySelector('[data-role="pay-qr-fold"]') as HTMLDetailsElement)
                .open,
        ).toBe(true);
        expect(
            (withWidth(false).querySelector('[data-role="pay-qr-fold"]') as HTMLDetailsElement)
                .open,
        ).toBe(false);
        // No `matchMedia` at all is the closed state, never a throw.
        vi.stubGlobal('matchMedia', undefined);
        const root = document.createElement('div');
        renderStall(
            root,
            payView({
                overlay: { kind: 'pay', tokenId: TOKEN_ID },
                payRate: { rate: scaleRate(0.00002)!, atMs: Date.now() },
            }),
            handlers(),
        );
        vi.unstubAllGlobals();
        expect(
            (root.querySelector('[data-role="pay-qr-fold"]') as HTMLDetailsElement).open,
        ).toBe(false);
    });
});

describe('the-editor-writes-presets-only-and-reads-anything', () => {
    /**
     * The tolerance is written when the seller types a figure or presses a
     * preset over a carried one. An untouched carried price is restated
     * verbatim, byte or no byte — the encoder invents nothing.
     */
    const sheet = (over: Partial<StallView> = {}) =>
        paint(
            idlePubkey({
                fetch: { kind: 'offers', offers: [OFFER] },
                tokens: new Map([[TOKEN_ID, BEANS]]),
                overlay: { kind: 'describe' },
                stallName: 'Riverside Goods',
                ...over,
            }),
        );

    it('offers four presets, opens on none, and writes one only once it is pressed', () => {
        const { root } = sheet();
        const seg = root.querySelector('[data-role="describe-tolerance"]') as HTMLElement;
        expect(seg).not.toBeNull();
        const presets = [...seg.querySelectorAll('[data-pct]')].map((b) =>
            b.getAttribute('data-pct'),
        );
        expect(presets).toEqual(['1', '2', '5', '10']);
        // Nothing pressed by default (owner, 2026-09-07): the presets sit under
        // a closed fold, and a byte pressed there onto a permanent record was
        // a byte nobody chose.
        expect(seg.querySelector('[aria-pressed="true"]')).toBeNull();
        expect(root.textContent).toContain(copy.DESC_TOLERANCE_NONE);
        expect(root.textContent).toContain(copy.DESC_TWO_PRICES);

        const amount = root.querySelector('[data-role="describe-price"]') as HTMLInputElement;
        amount.value = '12.50';
        amount.dispatchEvent(new Event('input'));
        expect(root.querySelector('[data-role="describe-hex"]')?.textContent).toBe(
            encodeDescriptionHex(TOKEN_ID, '', {
                price: { code: 'usd', exponent: 2, amount: 1250n },
            }),
        );
        expect(root.querySelector('[data-role="describe-summary"]')?.textContent).not.toContain(
            copy.SUMMARY_TOLERANCE,
        );

        (seg.querySelector('[data-pct="2"]') as HTMLButtonElement).click();
        expect(seg.querySelector('[aria-pressed="true"]')?.getAttribute('data-pct')).toBe('2');
        expect(root.textContent).toContain(copy.DESC_TOLERANCE_HINT);
        expect(root.querySelector('[data-role="describe-hex"]')?.textContent).toBe(
            encodeDescriptionHex(TOKEN_ID, '', {
                price: { code: 'usd', exponent: 2, amount: 1250n, tolerancePct: 2 },
            }),
        );
        expect(root.querySelector('[data-role="describe-summary"]')?.textContent).toContain(
            copy.SUMMARY_TOLERANCE,
        );
    });

    it('hides the control under an xec quote and writes no byte there', () => {
        const { root } = sheet();
        const unit = root.querySelector('[data-role="describe-unit"]') as HTMLSelectElement;
        unit.value = 'xec';
        unit.dispatchEvent(new Event('change', { bubbles: true }));
        const amount = root.querySelector('[data-role="describe-price"]') as HTMLInputElement;
        amount.value = '450.00';
        amount.dispatchEvent(new Event('input'));
        expect(
            (root.querySelector('[data-role="describe-tolerance"]') as HTMLElement).hidden,
        ).toBe(true);
        expect(root.querySelector('[data-role="describe-hex"]')?.textContent).toBe(
            encodeDescriptionHex(TOKEN_ID, '', {
                price: { code: 'xec', exponent: 2, amount: 45_000n },
            }),
        );
    });

    it('reads a published value none of the presets can express, and keeps it', () => {
        const carried = { code: 'usd', exponent: 2, amount: 500n, tolerancePct: 15 } as const;
        const { root } = sheet({ prices: new Map([[TOKEN_ID, carried]]) });
        const seg = root.querySelector('[data-role="describe-tolerance"]') as HTMLElement;
        expect(seg.querySelector('[aria-pressed="true"]')).toBeNull();
        expect(
            [...seg.querySelectorAll('button')].every((b) => b.disabled),
            'a value this sheet cannot express takes no input',
        ).toBe(true);
        expect(root.textContent).toContain(copy.DESC_TOLERANCE_FIXED);
        // Untouched, the record is restated exactly as it stands.
        const field = root.querySelector('[data-role="describe-text"]') as HTMLTextAreaElement;
        field.value = 'New words';
        field.dispatchEvent(new Event('input'));
        expect(root.querySelector('[data-role="describe-hex"]')?.textContent).toBe(
            encodeDescriptionHex(TOKEN_ID, 'New words', { price: carried }),
        );
    });

    it('says none is stated over a carried price with no byte, and writes one on a press', () => {
        const carried = { code: 'usd', exponent: 2, amount: 500n } as const;
        const { root } = sheet({ prices: new Map([[TOKEN_ID, carried]]) });
        const seg = root.querySelector('[data-role="describe-tolerance"]') as HTMLElement;
        expect(seg.querySelector('[aria-pressed="true"]')).toBeNull();
        expect(root.textContent).toContain(copy.DESC_TOLERANCE_NONE);
        (seg.querySelector('[data-pct="5"]') as HTMLButtonElement).dispatchEvent(
            new MouseEvent('click', { bubbles: true }),
        );
        expect(root.querySelector('[data-role="describe-hex"]')?.textContent).toBe(
            encodeDescriptionHex(TOKEN_ID, '', {
                price: { ...carried, tolerancePct: 5 },
            }),
        );
    });
});

describe('a-typed-figure-carries-no-tolerance-until-one-is-pressed', () => {
    /**
     * A permanent record carries only what the seller chose. 2% was pressed
     * by default onto a new quote from under the closed "More" fold — a byte
     * nobody chose, which the seller met for the first time in a dispute. A
     * typed figure alone writes no `0x03`; the presets are the only road to
     * one, and the sheet says none is stated until then (owner, 2026-09-07).
     */
    it('writes no 0x03 for a typed figure, and one after a press', () => {
        const { root } = paint(
            idlePubkey({
                fetch: { kind: 'offers', offers: [OFFER] },
                tokens: new Map([[TOKEN_ID, BEANS]]),
                overlay: { kind: 'describe' },
            }),
        );
        const amount = root.querySelector('[data-role="describe-price"]') as HTMLInputElement;
        amount.value = '9.99';
        amount.dispatchEvent(new Event('input'));
        const hex = root.querySelector('[data-role="describe-hex"]') as HTMLElement;
        const summary = root.querySelector('[data-role="describe-summary"]') as HTMLElement;
        expect(hex.textContent).toBe(
            encodeDescriptionHex(TOKEN_ID, '', {
                price: { code: 'usd', exponent: 2, amount: 999n },
            }),
        );
        expect(summary.textContent).not.toContain(copy.SUMMARY_TOLERANCE);
        expect(root.textContent).toContain(copy.DESC_TOLERANCE_NONE);

        (root.querySelector('[data-role="describe-tolerance-5"]') as HTMLButtonElement).click();
        expect(hex.textContent).toBe(
            encodeDescriptionHex(TOKEN_ID, '', {
                price: { code: 'usd', exponent: 2, amount: 999n, tolerancePct: 5 },
            }),
        );
        expect(summary.textContent).toContain(copy.SUMMARY_TOLERANCE);
    });
});

describe('retyping-a-figure-keeps-a-carried-tolerance', () => {
    /**
     * Carry is keyed on the value being one of the presets, never on the unit:
     * a seller fixing a typo in their figure must not lose the margin they
     * published with it.
     */
    it('keeps a preset value through a retyped figure', () => {
        const carried = { code: 'usd', exponent: 2, amount: 500n, tolerancePct: 5 } as const;
        const { root } = paint(
            idlePubkey({
                fetch: { kind: 'offers', offers: [OFFER] },
                tokens: new Map([[TOKEN_ID, BEANS]]),
                overlay: { kind: 'describe' },
                stallName: 'Riverside Goods',
                prices: new Map([[TOKEN_ID, carried]]),
            }),
        );
        const seg = root.querySelector('[data-role="describe-tolerance"]') as HTMLElement;
        expect(seg.querySelector('[aria-pressed="true"]')?.getAttribute('data-pct')).toBe('5');
        const amount = root.querySelector('[data-role="describe-price"]') as HTMLInputElement;
        amount.value = '6.00';
        amount.dispatchEvent(new Event('input'));
        expect(root.querySelector('[data-role="describe-hex"]')?.textContent).toBe(
            encodeDescriptionHex(TOKEN_ID, '', {
                price: { code: 'usd', exponent: 2, amount: 600n, tolerancePct: 5 },
            }),
        );
    });
});

describe('a-landing-link-drops-the-search', () => {
    /**
     * `shareUrl()` keeps `location.search` so a printed `?m=` survives being
     * shared. A landing link must not: on a broadcast URL that would produce
     * `…&cards=quotes?pay=…`, a link into the stream overlay rather than to
     * the page with the note on it.
     */
    it('builds from origin and path only', () => {
        const path = stallPath(PK);
        for (const search of ['?view=broadcast&cards=quotes', `?m=${'ab'.repeat(32)}`, '']) {
            window.history.replaceState(null, '', `${path}${search}`);
            expect(stallBaseUrl(), search).toBe(`${location.origin}${path}`);
            expect(payLandingUrl(stallBaseUrl(), TOKEN_ID), search).toBe(
                `${location.origin}${path}?pay=${TOKEN_ID.slice(0, 12)}`,
            );
        }
        window.history.replaceState(null, '', `${path}?m=${'ab'.repeat(32)}`);
        const shared = paint(offersView([OFFER], undefined, { panel: 'studio' })).root;
        expect(
            (shared.querySelector('.share-url') as HTMLInputElement).value,
            'the share link still keeps it',
        ).toContain('?m=');
    });
});

describe('a-pay-hint-that-opened-nothing-says-which-kind-of-nothing', () => {
    /**
     * Two sentences, and only one of them is about the seller: a complete read
     * that holds no such quote, against this page failing to read the records
     * at all. Collapsing them is §4's empty-versus-unreachable mistake on a
     * new surface.
     */
    it('says "not quoted" over a shop that was read', () => {
        const { root } = paint(payView({ payHintNote: 'unknown' }));
        expect(root.textContent).toContain(copy.PAY_HINT_UNKNOWN);
        expect(root.textContent).not.toContain(copy.PAY_HINT_UNREAD);
    });

    it('says "could not read" on every screen that failed', () => {
        for (const view of [
            payView({
                payHintNote: 'unread',
                fetch: { kind: 'unreachable', triedAtMs: 1_756_400_000_000, hosts: [] },
            }),
            payView({ payHintNote: 'unread', fetch: { kind: 'unreadable', triedAtMs: 1, returned: 2 } }),
            {
                route: { kind: 'unresolvable' as const, address: ADDR },
                overlay: { kind: 'idle' as const },
                tokens: new Map(),
                payHintNote: 'unread' as const,
            },
        ]) {
            const { root } = paint(view);
            expect(root.textContent).toContain(copy.PAY_HINT_UNREAD);
            expect(root.textContent).not.toContain(copy.PAY_HINT_UNKNOWN);
        }
    });
});

/*
 * Whose token a quote is written on (R3), the item's name coming from the
 * seller's own words (R4), and genesis strings going through the same screen
 * as every other chain string (R5).
 */

const MINTER_KEY = `02${'cc'.repeat(32)}`;
/** An unterminated right-to-left override, the vector the decoders refuse. */
const BIDI = '\u202e';

function quoteView(over: Partial<StallView> = {}): StallView {
    return idlePubkey({
        fetch: { kind: 'offers', offers: [OFFER] },
        tokens: new Map([[TOKEN_ID, BEANS]]),
        prices: new Map([[TOKEN_ID, QUOTE_USD]]),
        stallName: 'Riverside Goods',
        ...over,
    });
}

function describeSheetOf(over: Partial<StallView> = {}) {
    return paint(quoteView({ overlay: { kind: 'describe' }, ...over }));
}

const describeField = (root: HTMLElement, role: string) =>
    root.querySelector<HTMLElement>(`[data-role="${role}"]`)!;

describe('a-quote-on-someone-elses-token-is-refused-at-write', () => {
    /**
     * A quote on a token this stall did not mint borrows that token's id, its
     * picture and whatever it stands for off-chain. The editor refuses to
     * write a new one; the wire is untouched and every quote a seller already
     * signed still paints.
     */
    it('takes the price field away and says why', () => {
        const { root } = describeSheetOf({
            genesis: new Map([[TOKEN_ID, 'not-attributed' as const]]),
        });
        expect(describeField(root, 'describe-price-field').hidden).toBe(true);
        const why = describeField(root, 'describe-price-why');
        expect(why.hidden).toBe(false);
        expect(why.textContent).toBe(copy.DESC_QUOTE_NOT_YOURS);
    });

    it('still writes the words, which borrow nothing from anyone', () => {
        const { root } = describeSheetOf({
            prices: undefined,
            genesis: new Map([[TOKEN_ID, 'not-attributed' as const]]),
        });
        const field = describeField(root, 'describe-text') as HTMLTextAreaElement;
        field.value = 'Roasted weekly.';
        field.dispatchEvent(new Event('input'));
        expect(describeField(root, 'describe-hex').textContent).toBe(
            encodeDescriptionHex(TOKEN_ID, 'Roasted weekly.'),
        );
    });

    it('a token this stall minted keeps its price field', () => {
        const { root } = describeSheetOf({
            genesis: new Map([[TOKEN_ID, 'attributed' as const]]),
        });
        expect(describeField(root, 'describe-price-field').hidden).toBe(false);
        expect(describeField(root, 'describe-price-why').hidden).toBe(true);
    });
});

describe('an-unknown-genesis-warns-and-writes', () => {
    /**
     * A genesis this page could not read is our own gap, not a fact about the
     * seller — so it warns and the field stays. Refusing on it would take the
     * quote control away from a seller whose walk merely stopped early.
     */
    it('keeps the field, warns, and writes the price', () => {
        const { root } = describeSheetOf({ prices: undefined, genesis: new Map() });
        expect(describeField(root, 'describe-price-field').hidden).toBe(false);
        const warn = describeField(root, 'describe-warn-unattributed');
        expect(warn.hidden).toBe(false);
        expect(warn.textContent).toBe(copy.DESC_QUOTE_UNATTRIBUTED);
        const amount = describeField(root, 'describe-price') as HTMLInputElement;
        amount.value = '5.00';
        amount.dispatchEvent(new Event('input'));
        const field = describeField(root, 'describe-text') as HTMLTextAreaElement;
        field.value = 'Roasted weekly.';
        field.dispatchEvent(new Event('input'));
        expect(describeField(root, 'describe-hex').textContent).toBe(
            encodeDescriptionHex(TOKEN_ID, 'Roasted weekly.', {
                price: { code: 'usd', exponent: 2, amount: 500n },
            }),
        );
    });

    it('says nothing of the kind once the genesis is attributed', () => {
        const { root } = describeSheetOf({
            genesis: new Map([[TOKEN_ID, 'attributed' as const]]),
        });
        expect(describeField(root, 'describe-warn-unattributed').hidden).toBe(true);
    });
});

describe('a-listed-token-warns-about-two-prices', () => {
    /**
     * One token, two rails: the covenant asks what it asks and this figure is
     * what the seller wrote. A warning, never a refusal — neither Agora group
     * is under the seller's sole control, so a reader-side rule would let a
     * stranger with one unit take a quote off its own stall.
     */
    it('warns when the quoted token is also listed here', () => {
        const { root } = describeSheetOf({
            genesis: new Map([[TOKEN_ID, 'attributed' as const]]),
        });
        const warn = describeField(root, 'describe-warn-listed');
        expect(warn.hidden).toBe(false);
        expect(warn.textContent).toBe(copy.DESC_QUOTE_LISTED_TOO);
    });

    it('says nothing about a quoted token this stall does not list', () => {
        const { root } = describeSheetOf({
            fetch: { kind: 'empty' },
            genesis: new Map([[TOKEN_ID, 'attributed' as const]]),
            descriptions: new Map([[TOKEN_ID, 'Roasted weekly.']]),
        });
        expect(describeField(root, 'describe-warn-listed').hidden).toBe(true);
    });
});

describe('a-quote-with-no-words-warns', () => {
    it('warns when a figure is written over an empty description', () => {
        const { root } = describeSheetOf({
            prices: undefined,
            genesis: new Map([[TOKEN_ID, 'attributed' as const]]),
        });
        const warn = describeField(root, 'describe-warn-no-words');
        expect(warn.hidden).toBe(true);
        const amount = describeField(root, 'describe-price') as HTMLInputElement;
        amount.value = '5.00';
        amount.dispatchEvent(new Event('input'));
        expect(warn.hidden).toBe(false);
        expect(warn.textContent).toBe(copy.DESC_QUOTE_NO_WORDS);
        const field = describeField(root, 'describe-text') as HTMLTextAreaElement;
        field.value = 'Roasted weekly.';
        field.dispatchEvent(new Event('input'));
        expect(warn.hidden).toBe(true);
    });
});

describe('an-unattributed-genesis-does-not-erase-its-quote-on-republish', () => {
    /**
     * A publish restates the whole document, so a sheet that dropped a field
     * it merely may not edit would destroy a permanent record as a side effect
     * of fixing a typo — the same rule that carries a foreign currency code
     * and a tolerance byte forward.
     */
    it('carries a published quote forward on a token now attributed elsewhere', () => {
        const published = { code: 'usd', exponent: 2, amount: 1250n } as const;
        const { root } = describeSheetOf({
            prices: new Map([[TOKEN_ID, published]]),
            genesis: new Map([[TOKEN_ID, 'not-attributed' as const]]),
        });
        const field = describeField(root, 'describe-text') as HTMLTextAreaElement;
        field.value = 'Roasted weekly.';
        field.dispatchEvent(new Event('input'));
        expect(describeField(root, 'describe-hex').textContent).toBe(
            encodeDescriptionHex(TOKEN_ID, 'Roasted weekly.', { price: published }),
        );
    });
});

describe('a-sold-out-tokens-record-is-still-editable', () => {
    /**
     * The picker's set was the shop's, so a listing that sold out took its own
     * record out of reach — words, shelf and quote alike, on a record that is
     * permanent and republishable.
     */
    it('offers a described and a quoted token with nothing listed', () => {
        const { root } = describeSheetOf({
            fetch: { kind: 'empty' },
            tokens: new Map([
                [TOKEN_ID, BEANS],
                [TOKEN_UNLISTED, PAY_TEA],
            ]),
            descriptions: new Map([[TOKEN_UNLISTED, 'Loose leaf.']]),
            prices: new Map([[TOKEN_ID, QUOTE_USD]]),
        });
        const picker = describeField(root, 'describe-token') as HTMLSelectElement;
        expect([...picker.options].map((o) => o.value).sort()).toEqual(
            [TOKEN_ID, TOKEN_UNLISTED].sort(),
        );
        expect(describeField(root, 'describe-no-tokens').hidden).toBe(true);
    });

    it('mounts the form and the paste field on a stall with nothing at all', () => {
        const { root } = describeSheetOf({
            fetch: { kind: 'empty' },
            tokens: new Map(),
            prices: undefined,
        });
        expect(root.querySelector('[data-role="describe-paste"]')).not.toBeNull();
        expect(describeField(root, 'describe-no-tokens').hidden).toBe(false);
        expect(describeField(root, 'describe-no-tokens').textContent).toBe(
            copy.DESC_NO_TOKENS,
        );
    });
});

describe('a-pasted-token-id-joins-the-picker', () => {
    const PASTED = 'ab'.repeat(32);
    const PASTED_META: TokenMeta = {
        tokenId: PASTED,
        name: 'Sticker pack',
        ticker: 'STK',
        decimals: 0,
        tokenType: { protocol: 'SLP', type: 'SLP_TOKEN_TYPE_FUNGIBLE' },
    };

    function withLookup(over: Partial<StallView> = {}) {
        const root = document.createElement('div');
        const h = {
            ...handlers(),
            onLookupToken: vi.fn(async () => ({
                meta: PASTED_META,
                attribution: 'attributed' as const,
            })),
        };
        renderStall(root, quoteView({ overlay: { kind: 'describe' }, ...over }), h);
        return { root, h };
    }

    const pasteAndAdd = async (root: HTMLElement, value: string) => {
        const paste = describeField(root, 'describe-paste') as HTMLInputElement;
        paste.value = value;
        paste.dispatchEvent(new Event('input'));
        (describeField(root, 'describe-paste-add') as HTMLButtonElement).dispatchEvent(
            new MouseEvent('click', { bubbles: true }),
        );
        await Promise.resolve();
        await Promise.resolve();
        await Promise.resolve();
    };

    it('asks for the token and adds it to the picker', async () => {
        const { root, h } = withLookup();
        await pasteAndAdd(root, PASTED);
        expect(h.onLookupToken).toHaveBeenCalledWith(PASTED);
        const picker = describeField(root, 'describe-token') as HTMLSelectElement;
        expect([...picker.options].map((o) => o.value)).toContain(PASTED);
        expect(picker.value).toBe(PASTED);
        expect([...picker.options].find((o) => o.value === PASTED)?.textContent).toBe(
            `\u2066${shortTokenId(PASTED)}\u2069 · Sticker pack (STK)`,
        );
    });

    it('never asks for anything that is not a token id', async () => {
        const { root, h } = withLookup();
        await pasteAndAdd(root, 'not-a-token-id');
        expect(h.onLookupToken).not.toHaveBeenCalledWith('not-a-token-id');
        expect(describeField(root, 'describe-paste-why').hidden).toBe(false);
        expect(describeField(root, 'describe-paste-why').textContent).toBe(
            copy.DESC_PASTE_INVALID,
        );
    });
});

describe('a-picker-option-takes-the-name-the-sheet-learned', () => {
    /**
     * An option is built when the sheet is, which is before `askAbout` has
     * answered — so a token whose genesis facts the load never read is
     * labelled with its own 64-character id. That label used to stand for the
     * life of the sheet: `addOption` refuses a value it already holds and
     * nothing else ever wrote the text, while the same answer painted the
     * provenance line two fields down. Measured on a live stall, 2026-09-23.
     */
    const DESCRIBED = 'cd'.repeat(32);
    const DESCRIBED_META: TokenMeta = {
        tokenId: DESCRIBED,
        name: 'Beeswax Wrap',
        ticker: 'BWX',
        decimals: 2,
        tokenType: { protocol: 'ALP', type: 'ALP_TOKEN_TYPE_STANDARD' },
    };

    it('relabels an option it built from a bare token id', async () => {
        const root = document.createElement('div');
        const h = {
            ...handlers(),
            onLookupToken: vi.fn(async () => ({
                meta: DESCRIBED_META,
                // The live case this came from: words on a token another
                // wallet minted, so the sheet learns a name it may not quote.
                attribution: 'not-attributed' as const,
            })),
        };
        renderStall(
            root,
            quoteView({
                overlay: { kind: 'describe' },
                fetch: { kind: 'empty' },
                tokens: new Map(),
                prices: undefined,
                descriptions: new Map([[DESCRIBED, 'One wrap, ten XEC']]),
            }),
            h,
        );
        const picker = describeField(root, 'describe-token') as HTMLSelectElement;
        const option = () => [...picker.options].find((o) => o.value === DESCRIBED);
        expect(option()?.textContent, 'with no meta the id is the honest label').toBe(
            DESCRIBED,
        );

        await Promise.resolve();
        await Promise.resolve();
        await Promise.resolve();

        expect(h.onLookupToken).toHaveBeenCalledWith(DESCRIBED);
        expect(option()?.textContent, 'the name the lookup answered with').toBe(
            `\u2066${shortTokenId(DESCRIBED)}\u2069 · Beeswax Wrap (BWX)`,
        );
        // The same answer's other half, which was never the broken one.
        expect(describeField(root, 'describe-price-why').textContent).toBe(
            copy.DESC_QUOTE_NOT_YOURS,
        );
    });
});

describe('a-pasted-token-id-does-not-clear-the-half-written-record', () => {
    /**
     * The sheet holds a half-written record in the DOM and nowhere else, so a
     * lookup answered by `paint()` would take it. The answer lands in the
     * sheet's own closure and the sheet refreshes itself in place.
     */
    it('lands the answer in place, with the half-written record still there', async () => {
        let answer: ((a: { attribution: 'not-attributed' }) => void) | undefined;
        const root = document.createElement('div');
        renderStall(root, quoteView({ overlay: { kind: 'describe' } }), {
            ...handlers(),
            onLookupToken: () =>
                new Promise((resolve) => {
                    answer = resolve;
                }),
        });
        const field = describeField(root, 'describe-text') as HTMLTextAreaElement;
        field.value = 'Half a sentence';
        field.dispatchEvent(new Event('input'));
        // The answer arrives after the seller has started typing.
        answer!({ attribution: 'not-attributed' });
        await Promise.resolve();
        await Promise.resolve();
        // It landed: the sheet refreshed itself and now refuses a new quote.
        expect(describeField(root, 'describe-price-field').hidden).toBe(true);
        expect(describeField(root, 'describe-price-why').textContent).toBe(
            copy.DESC_QUOTE_NOT_YOURS,
        );
        // And it took nothing with it.
        expect((describeField(root, 'describe-text') as HTMLTextAreaElement).value).toBe(
            'Half a sentence',
        );
        expect(describeField(root, 'describe-hex').textContent).toContain(
            encodeDescriptionHex(TOKEN_ID, 'Half a sentence')!.slice(0, 80),
        );
    });

    it('paints a pasted answer without touching the words either', async () => {
        const PASTED = 'ab'.repeat(32);
        const root = document.createElement('div');
        renderStall(root, quoteView({ overlay: { kind: 'describe' } }), {
            ...handlers(),
            onLookupToken: async () => ({ attribution: 'unknown' as const }),
        });
        const field = describeField(root, 'describe-text') as HTMLTextAreaElement;
        field.value = 'Half a sentence';
        field.dispatchEvent(new Event('input'));
        const paste = describeField(root, 'describe-paste') as HTMLInputElement;
        paste.value = PASTED;
        paste.dispatchEvent(new Event('input'));
        (describeField(root, 'describe-paste-add') as HTMLButtonElement).dispatchEvent(
            new MouseEvent('click', { bubbles: true }),
        );
        await Promise.resolve();
        await Promise.resolve();
        await Promise.resolve();
        // The read answered no genesis facts, so nothing joined the picker and
        // the record being written is untouched.
        expect(describeField(root, 'describe-paste-why').textContent).toBe(
            copy.DESC_PASTE_UNREAD,
        );
        expect((describeField(root, 'describe-text') as HTMLTextAreaElement).value).toBe(
            'Half a sentence',
        );
    });
});

describe('a-not-attributed-token-borrows-no-icon-and-says-so', () => {
    /**
     * The icon source is keyed on the token id, so a quote on somebody else's
     * token would paint their logo on this stall. Initials instead, and one
     * line under the row: the id and the off-chain product are borrowed too,
     * not only the picture.
     */
    it('paints initials and the line on the pay row', () => {
        const { root } = paint(
            quoteView({
                shopTab: 'quotes',
                genesis: new Map([[TOKEN_ID, 'not-attributed' as const]]),
            }),
        );
        const row = root.querySelector('[data-role="pay-row"]') as HTMLElement;
        const cell = row.querySelector('.item-ic') as HTMLElement;
        expect(cell.getAttribute('data-token-id')).toBeNull();
        expect(cell.querySelector('img')).toBeNull();
        expect(row.textContent).toContain(copy.QUOTE_NOT_MINTED_HERE);
    });

    it('says it in the pay sheet as well', () => {
        const { root } = paint(
            quoteView({
                overlay: { kind: 'pay', tokenId: TOKEN_ID },
                genesis: new Map([[TOKEN_ID, 'not-attributed' as const]]),
            }),
        );
        const sheet = root.querySelector('[data-role="pay"]') as HTMLElement;
        expect(sheet.textContent).toContain(copy.QUOTE_NOT_MINTED_HERE);
    });

    it('an unknown genesis keeps the icon and says nothing', () => {
        const { root } = paint(quoteView({ shopTab: 'quotes', genesis: new Map() }));
        const row = root.querySelector('[data-role="pay-row"]') as HTMLElement;
        expect(
            (row.querySelector('.item-ic') as HTMLElement).getAttribute('data-token-id'),
        ).toBe(TOKEN_ID);
        expect(row.textContent).not.toContain(copy.QUOTE_NOT_MINTED_HERE);
    });

    it('the Agora row keeps its icon whatever the genesis says', () => {
        const { root } = paint(
            quoteView({ genesis: new Map([[TOKEN_ID, 'not-attributed' as const]]) }),
        );
        const head = root.querySelector('.item-head') as HTMLElement;
        expect(
            (head.querySelector('.item-ic') as HTMLElement).getAttribute('data-token-id'),
        ).toBe(TOKEN_ID);
    });
});

/**
 * A record written exactly `days` ago on the chain's own clock.
 *
 * Floored to the second **before** the subtraction, so the elapsed time at
 * paint is that many days plus the millisecond remainder — never a hair under,
 * which would floor to a day fewer and make this depend on when it ran.
 */
const quotedDaysAgo = (days: number): number =>
    Math.floor(Date.now() / 1000) - days * 24 * 60 * 60;

const ageNode = (root: HTMLElement, within: string) =>
    root.querySelector<HTMLElement>(`[data-role="${within}"] [data-role="quote-age"]`);

describe('a-quote-says-how-old-its-record-is', () => {
    /**
     * A seller who sells out and forgets to publish the removal leaves Pay lit
     * for ever. Stock is not the answer — the item is off-chain and only the
     * seller knows it — but freshness is, and the walk that ranks the records
     * already holds the winner's own time.
     */
    it('paints the age on the pay row', () => {
        const { root } = paint(
            payView({ quoteTimes: new Map([[TOKEN_ID, quotedDaysAgo(3)]]) }),
        );
        expect(ageNode(root, 'pay-row')?.textContent).toBe(
            copy.quotedAgo({ unit: 'day', count: 3 }),
        );
    });

    it('says it in the pay sheet as well', () => {
        const { root } = paint(
            payView({
                overlay: { kind: 'pay', tokenId: TOKEN_ID },
                quoteTimes: new Map([[TOKEN_ID, quotedDaysAgo(95)]]),
            }),
        );
        expect(ageNode(root, 'pay')?.textContent).toBe(
            copy.quotedAgo({ unit: 'month', count: 3 }),
        );
    });
});

describe('a-record-with-no-time-prints-no-age', () => {
    /**
     * Not "just now", not the block height, not an em dash where a figure
     * goes. A record this page cannot date is a record it says nothing about —
     * the same rule the Activity walk's undated rows already keep.
     */
    it('mounts no age node at all when the walk carried no time', () => {
        // The control: with a time there is a node, so the absences below are
        // this rule and not a surface that paints no age at all.
        const dated = paint(
            payView({
                overlay: { kind: 'pay', tokenId: TOKEN_ID },
                quoteTimes: new Map([[TOKEN_ID, quotedDaysAgo(1)]]),
            }),
        ).root;
        expect(ageNode(dated, 'pay-row')).not.toBeNull();
        expect(ageNode(dated, 'pay')).not.toBeNull();

        for (const times of [
            undefined,
            new Map<string, number>(),
            // chronik's `0` means unknown. A reader that trusted it would
            // print a quote written in 1970.
            new Map([[TOKEN_ID, 0]]),
        ]) {
            const { root } = paint(
                payView({
                    overlay: { kind: 'pay', tokenId: TOKEN_ID },
                    quoteTimes: times,
                }),
            );
            expect(ageNode(root, 'pay-row')).toBeNull();
            expect(ageNode(root, 'pay')).toBeNull();
            expect(root.textContent).not.toContain('Quoted');
        }
    });
});

describe('an-age-is-not-a-claim-about-stock', () => {
    /**
     * The copy names the **record**, and nothing on the chain says whether the
     * item is still there. A sentence that let a reader hear "still available"
     * out of a date would be exactly the stock claim this rail refuses to make.
     */
    it('says when the seller wrote it and nothing about the item', () => {
        const line = copy.quotedAgo({ unit: 'day', count: 3 });
        expect(line.startsWith('Quoted ')).toBe(true);
        for (const claim of ['stock', 'available', 'left', 'still', 'in stock']) {
            expect(line.toLowerCase(), claim).not.toContain(claim);
        }
        const { root } = paint(
            payView({ quoteTimes: new Map([[TOKEN_ID, quotedDaysAgo(3)]]) }),
        );
        const row = root.querySelector('[data-role="pay-row"]') as HTMLElement;
        expect(row.textContent).toContain(line);
        expect(row.textContent).not.toContain(copy.THIS_STALLS_STOCK);
    });
});

describe('an-attributed-token-says-its-genesis-names-this-stall', () => {
    /**
     * The negative line and silence were the only two shapes, so absence meant
     * either "this stall minted it" or "this page could not tell". The
     * positive is what makes the three states three.
     */
    it('carries the chip on the pay row', () => {
        const { root } = paint(
            payView({ genesis: new Map([[TOKEN_ID, 'attributed' as const]]) }),
        );
        const row = root.querySelector('[data-role="pay-row"]') as HTMLElement;
        const chip = row.querySelector('[data-role="quote-minted"]');
        expect(chip).not.toBeNull();
        expect(chip!.textContent).toBe(copy.QUOTE_MINTED_CHIP);
        expect(row.textContent).not.toContain(copy.QUOTE_NOT_MINTED_HERE);
        // Two of the three sources behind `attributed` are the minter's own
        // claim and a mint output that paid this stall — neither proves who
        // signed the genesis, so the row may not say this stall minted it.
        for (const claim of ['minted here', 'minted by this stall']) {
            expect(row.textContent!.toLowerCase(), claim).not.toContain(claim);
        }
    });

    it('carries the line in the pay sheet', () => {
        const { root } = paint(
            payView({
                overlay: { kind: 'pay', tokenId: TOKEN_ID },
                genesis: new Map([[TOKEN_ID, 'attributed' as const]]),
            }),
        );
        const sheet = root.querySelector('[data-role="pay"]') as HTMLElement;
        const line = sheet.querySelector('[data-role="quote-minted"]');
        expect(line).not.toBeNull();
        for (const claim of ['minted here', 'minted by this stall']) {
            expect(sheet.textContent!.toLowerCase(), claim).not.toContain(claim);
        }
        expect(line!.textContent).toBe(copy.QUOTE_MINTED_HERE);
    });
});

describe('the-three-attribution-states-read-as-three', () => {
    /**
     * One view, three quoted tokens, three row shapes: minted here, minted by
     * somebody else, and a genesis this page never read. The third keeps its
     * icon and says nothing, which is only honest once the first says
     * something.
     */
    it('gives each state its own row', () => {
        const third = '22'.repeat(32);
        const { root } = paint(
            payView({
                tokens: new Map([
                    [TOKEN_ID, BEANS],
                    [TOKEN_UNLISTED, PAY_TEA],
                    [third, { ...BEANS, tokenId: third, name: 'Third Thing' }],
                ]),
                prices: new Map([
                    [TOKEN_ID, QUOTE_USD],
                    [TOKEN_UNLISTED, QUOTE_USD],
                    [third, QUOTE_USD],
                ]),
                genesis: new Map([
                    [TOKEN_ID, 'attributed' as const],
                    [TOKEN_UNLISTED, 'not-attributed' as const],
                    // `third` is absent: unknown, which is about this page.
                ]),
            }),
        );
        const rows = [...root.querySelectorAll<HTMLElement>('[data-role="pay-row"]')];
        expect(rows).toHaveLength(3);
        const shapeOf = (row: HTMLElement) => ({
            minted: row.querySelector('[data-role="quote-minted"]') !== null,
            borrowed: row.querySelector('[data-role="quote-not-minted"]') !== null,
            icon:
                (row.querySelector('.item-ic') as HTMLElement).getAttribute(
                    'data-token-id',
                ) !== null,
        });
        expect(shapeOf(rows[0]!)).toEqual({ minted: true, borrowed: false, icon: true });
        expect(shapeOf(rows[1]!)).toEqual({ minted: false, borrowed: true, icon: false });
        expect(shapeOf(rows[2]!)).toEqual({ minted: false, borrowed: false, icon: true });
    });
});

describe('a-mint-claim-is-not-a-claim-about-the-name', () => {
    /**
     * The rule proves who minted, never that the words are honest: a seller
     * who mints their own token and calls it `USDC` is `attributed`, and no
     * reader of a chain can say otherwise. So the copy names the minter and
     * carries no verdict on the name — and a token called `USDC` gets exactly
     * the sentence every other attributed token gets.
     */
    it('says who minted and vouches for nothing', () => {
        for (const line of [copy.QUOTE_MINTED_CHIP, copy.QUOTE_MINTED_HERE]) {
            for (const vouch of [
                'verified',
                'genuine',
                'official',
                'authentic',
                'real',
                'trusted',
                'safe',
            ]) {
                expect(line.toLowerCase(), vouch).not.toContain(vouch);
            }
        }
    });

    it('treats a token named after somebody else’s brand like any other', () => {
        // Not a crypto or fiat name: those are the withheld list's business
        // (CLAUDE §4) and never reach a row. The claim here is about the
        // attribution line, which vouches for nothing about any name.
        const impostor: TokenMeta = { ...BEANS, name: 'Nike', ticker: 'NIKE' };
        const { root } = paint(
            payView({
                tokens: new Map([[TOKEN_ID, impostor]]),
                genesis: new Map([[TOKEN_ID, 'attributed' as const]]),
            }),
        );
        const row = root.querySelector('[data-role="pay-row"]') as HTMLElement;
        const chip = row.querySelector('[data-role="quote-minted"]');
        expect(chip).not.toBeNull();
        expect(chip!.textContent).toBe(copy.QUOTE_MINTED_CHIP);
    });
});

describe('a-node-that-answered-is-not-a-network-that-did-not', () => {
    /**
     * `plugin-missing` is a protocol-level 404 from a chronik that replied and
     * has no `agora.py`. "No index answered" is our own situation described as
     * the network's — the §4 collapse, one screen over — and the `unresolved`
     * screen already earned its own sentence for exactly this error.
     */
    it('gives the plugin-missing screen its own sentence', () => {
        const { root } = paint(
            railView({
                shopTab: 'listings',
                fetch: { kind: 'plugin-missing', triedAtMs: 0, hosts: HOSTS_NO_PLUGIN },
            }),
        );
        expect(root.textContent).toContain(copy.PLUGIN_MISSING_BODY);
        expect(root.textContent).not.toContain(UNREACHABLE_BODY);
        // The hosts row already says which failure this was, and the retry is
        // still a way forward: neither moves.
        expect(root.querySelector('.hosts')?.textContent).toContain('plugin-missing');
        expect(root.querySelector('[data-role="retry"]')).not.toBeNull();
    });

    it('leaves a real unreachable saying exactly what it said', () => {
        const { root } = paint(
            railView({
                shopTab: 'listings',
                fetch: { kind: 'unreachable', triedAtMs: 0, hosts: HOSTS_TIMED_OUT },
            }),
        );
        expect(root.textContent).toContain(UNREACHABLE_BODY);
        expect(root.textContent).not.toContain(copy.PLUGIN_MISSING_BODY);
    });
});

describe('auth-pubkey-is-never-painted', () => {
    /**
     * It is the minter's own claim — unauthenticated bytes chosen by whoever
     * minted the token, and chronik's own fixture carries ASCII there. It is
     * read for one shape-gated comparison and reaches no screen.
     */
    it('appears on no surface that paints the token', () => {
        const claimed: TokenMeta = { ...BEANS, authPubkey: MINTER_KEY };
        for (const overlay of [
            { kind: 'idle' } as const,
            { kind: 'item', tokenId: TOKEN_ID, rail: 'listings' } as const,
            { kind: 'pay', tokenId: TOKEN_ID } as const,
            { kind: 'describe' } as const,
        ]) {
            const { root } = paint(
                quoteView({ overlay, tokens: new Map([[TOKEN_ID, claimed]]) }),
            );
            expect(root.textContent ?? '', overlay.kind).not.toContain(MINTER_KEY);
        }
    });
});

describe('a-quote-is-titled-by-its-token-and-the-words-follow', () => {
    /**
     * The token's name titles every quote surface; the seller's words follow
     * — one line on the row (the face and the sheet show them whole), never
     * cut mid-word. Owner's call, 2026-09-05: a sentence cut at forty
     * characters read "paid strai" where a name should be.
     */
    it('titles the pay row with the token name and puts the words under it, one line', () => {
        const { root } = paint(
            quoteView({
                shopTab: 'quotes',
                descriptions: new Map([[TOKEN_ID, 'Half kilo of beans, roasted on the day it ships']]),
            }),
        );
        const row = root.querySelector('[data-role="pay-row"]') as HTMLElement;
        expect(row.querySelector('.item-n')?.textContent).toBe('Roasted Beans');
        const words = row.querySelector('[data-role="quote-words"]') as HTMLElement;
        expect(words.textContent).toBe('Half kilo of beans, roasted on the day it ships');
        expect(words.classList.contains('pay-words-line'), 'one line, clipped by the sheet').toBe(true);
        expect(row.querySelector('[data-role="quote-token-name"]')).toBeNull();
    });

    it('titles the pay sheet head with the token name and paints the whole words below', () => {
        const words = 'Half kilo of beans, roasted on the day it ships';
        const { root } = paint(
            quoteView({
                overlay: { kind: 'pay', tokenId: TOKEN_ID },
                descriptions: new Map([[TOKEN_ID, words]]),
            }),
        );
        const sheet = root.querySelector('[data-role="pay"]') as HTMLElement;
        expect(sheet.querySelector('.sheet-head .item-n')?.textContent).toBe('Roasted Beans');
        expect(sheet.textContent).toContain(copy.PAY_WORDS_LABEL);
        expect(sheet.querySelector('[data-role="pay-words"]')?.textContent).toBe(words);
    });

    it('titles the quote face with the token name and shows the words whole', () => {
        const words = 'Support the work: one coffee, paid straight to my wallet. No token, no delivery.';
        const { root } = paint(
            quoteView({
                overlay: { kind: 'item', tokenId: TOKEN_ID, rail: 'quotes' },
                descriptions: new Map([[TOKEN_ID, words]]),
            }),
        );
        const face = root.querySelector('[data-role="item-face"]') as HTMLElement;
        expect(face.querySelector('.face-nm')?.textContent).toBe('Roasted Beans');
        expect(face.querySelector('[data-role="quote-words"]')?.textContent).toBe(words);
    });
});

describe('no-words-names-the-token-and-says-so', () => {
    it('falls back to the genesis name and says the seller wrote nothing', () => {
        const { root } = paint(quoteView({ shopTab: 'quotes' }));
        const row = root.querySelector('[data-role="pay-row"]') as HTMLElement;
        expect(row.querySelector('.item-n')?.textContent).toBe('Roasted Beans');
        expect(row.textContent).toContain(copy.QUOTE_NO_WORDS_LINE);
        expect(row.querySelector('[data-role="quote-token-name"]')).toBeNull();
    });
});

describe('the-stream-card-keeps-the-genesis-name', () => {
    /**
     * The genesis name titles the card. Until 2026-09-09 the words were kept
     * off the plate because its 216px cut them with an ellipsis no probe
     * rule could see; a cut line runs now (`marquee.ts`), and the owner
     * reversed PLAN § D rule 8's stream clause: the seller's words sit under
     * the chip that says whose they are, on the quote card alone.
     */
    it('titles a quote card with the token name, and carries the words under the chip', () => {
        const { root } = paint(
            quoteView({
                broadcast: {
                    preset: 'corner',
                    mode: 'fixed',
                    transparent: false,
                    cards: 'quotes', side: 'right', edge: 'bottom',
                },
                broadcastState: 'live',
                descriptions: new Map([[TOKEN_ID, 'Half kilo of beans']]),
            }),
        );
        const card = root.querySelector('.bc-q-item') as HTMLElement;
        expect(card.querySelector('.bc-nm')?.textContent).toBe('Roasted Beans');
        const words = card.querySelector('.bc-words') as HTMLElement;
        expect(words?.textContent).toBe('Half kilo of beans');
        expect(words.getAttribute('data-mq')).toBe('words');
        // Name, chip, words, figure, the line about what paying does.
        expect([...card.children].map((n) => n.className)).toEqual([
            'bc-nm',
            'bc-chip',
            'bc-words',
            'bc-p',
            'bc-l',
        ]);
        // No node the pulse could mistake for money.
        expect(words.getAttribute('data-role')).toBeNull();
    });

    it('a listing card carries no words', () => {
        const { root } = paint(
            offersView([OFFER], new Map([[TOKEN_ID, BEANS]]), {
                broadcast: { preset: 'corner', mode: 'fixed', transparent: false, cards: 'listings', side: 'right', edge: 'bottom' },
                broadcastState: 'live',
                descriptions: new Map([[TOKEN_ID, 'Half kilo of beans']]),
            }),
        );
        const card = root.querySelector('.bc-item') as HTMLElement;
        expect(card).not.toBeNull();
        expect(card.querySelector('.bc-words')).toBeNull();
        expect(card.textContent).not.toContain('Half kilo of beans');
        expect(card.querySelector('.bc-nm')?.getAttribute('data-mq')).toBe('name');
    });

    it('a cut stream line runs once, at the stream’s pace', () => {
        resetMarqueesForTests();
        setMarqueeMeasure(() => 300);
        const { root } = paint(
            quoteView({
                broadcast: { preset: 'corner', mode: 'fixed', transparent: false, cards: 'quotes', side: 'right', edge: 'bottom' },
                broadcastState: 'live',
                descriptions: new Map([[TOKEN_ID, 'A sentence long enough to be cut on the plate']]),
            }),
        );
        const words = root.querySelector('.bc-words') as HTMLElement;
        expect(words.hasAttribute('data-marquee')).toBe(true);
        const run = words.querySelector<HTMLElement>('.mq-run')!;
        // A pass is the travel plus the hold at its tail.
        expect(run.style.getPropertyValue('--mq-ms')).toBe(
            `${marqueeRunMs(300, 'words', STREAM_SPEED_PX_PER_S) + MARQUEE_HOLD_MS}ms`,
        );
        // Once, on the node itself: the count is per surface now, and the
        // stream's is the one inside `/stream`'s published rhythm.
        expect(run.style.getPropertyValue('--mq-runs')).toBe('1');
        expect(STREAM_MARQUEE.runs).toBe(1);
        // The sheet reads the count and resolves it at rest; no sheet loops.
        const css = readFileSync(join(UI_DIR, 'stall.css'), 'utf8');
        expect(css).toMatch(
            /\[data-marquee\] > \.mq-run \{[^}]*animation: mq-run [^;]*var\(--mq-runs\) both;/,
        );
        expect(css).toMatch(/\[data-mq\] > \.mq-run \{[^}]*--mq-runs: 1;/);
        expect(css).not.toMatch(/mq-run[^;]*infinite/);
        resetMarqueesForTests();
    });
});

describe('a-genesis-name-is-screened-like-every-other-chain-string', () => {
    /**
     * A genesis name is chain-supplied free text on the paint path, exactly
     * like a stall name or a description — and it never went through
     * `isLegibleText` at all. Name, then ticker, then the token id: `initials`
     * stays an icon treatment, because a two-letter title is wrong.
     */
    const hostile = (name: string, ticker: string): TokenMeta => ({
        ...BEANS,
        name,
        ticker,
    });

    const VECTORS = [
        `a${BIDI}b`,
        `x${'\u0300'.repeat(5)}`,
        'a\u200bb',
        '   ',
    ];

    it('falls back to the ticker, then to the token id', () => {
        for (const bad of VECTORS) {
            const toTicker = paint(
                quoteView({ tokens: new Map([[TOKEN_ID, hostile(bad, 'BEAN')]]) }),
            ).root;
            expect(toTicker.querySelector('.item-head .item-n')?.textContent, bad).toBe('BEAN');
            const toId = paint(
                quoteView({ tokens: new Map([[TOKEN_ID, hostile(bad, bad)]]) }),
            ).root;
            expect(toId.querySelector('.item-head .item-n')?.textContent, bad).toBe(TOKEN_ID);
        }
    });

    it('screens the name on every surface that paints one', () => {
        const bad = `a${BIDI}b`;
        for (const overlay of [
            { kind: 'idle' } as const,
            { kind: 'item', tokenId: TOKEN_ID, rail: 'listings' } as const,
            { kind: 'pay', tokenId: TOKEN_ID } as const,
            { kind: 'describe' } as const,
        ]) {
            const painted = paint(
                quoteView({ overlay, tokens: new Map([[TOKEN_ID, hostile(bad, bad)]]) }),
            ).root;
            expect(painted.textContent ?? '', overlay.kind).not.toContain(BIDI);
        }
        // The quote rail is its own side of the panel, so the shop screen above
        // never paints it: named here, or a genesis string reaches a row this
        // loop cannot see.
        const rail = paint(
            quoteView({ shopTab: 'quotes', tokens: new Map([[TOKEN_ID, hostile(bad, bad)]]) }),
        ).root;
        expect(rail.querySelector('[data-role="pay-row"]')).not.toBeNull();
        expect(rail.textContent ?? '').not.toContain(BIDI);
        const stream = paint(
            quoteView({
                tokens: new Map([[TOKEN_ID, hostile(bad, bad)]]),
                broadcast: {
                    preset: 'corner',
                    mode: 'fixed',
                    transparent: false,
                    cards: 'quotes', side: 'right', edge: 'bottom',
                },
                broadcastState: 'live',
            }),
        ).root;
        expect(stream.textContent ?? '').not.toContain(BIDI);
    });

    it('screens the ticker on its own, so a clean name keeps a dirty ticker off', () => {
        const { root } = paint(
            quoteView({
                overlay: { kind: 'item', tokenId: TOKEN_ID, rail: 'listings' },
                tokens: new Map([[TOKEN_ID, hostile('Roasted Beans', `a${BIDI}b`)]]),
            }),
        );
        expect(root.textContent ?? '').not.toContain(BIDI);
        expect(root.querySelector('.face-nm')?.textContent).toBe('Roasted Beans');
    });
});

/*
 * The Shop panel's two rails.
 *
 * A covenant's asked amount and the seller's own quote are two different
 * transactions for what may be the same item, and a reader looking at both at
 * once has no way to tell which figure they would be paying. So they are two
 * sides of one segmented control, each with its own outcomes in its own words.
 */

const railTab = (root: HTMLElement, side: 'listings' | 'quotes') =>
    root.querySelector<HTMLButtonElement>(`[data-role="shop-tab-${side}"]`);

const pressedRail = (root: HTMLElement): string | undefined =>
    root
        .querySelector('[data-role="shop-tabs"] [aria-pressed="true"]')
        ?.getAttribute('data-role') ?? undefined;

/** A shop with one listing and one quote on the same token. */
function railView(over: Partial<StallView> = {}): StallView {
    return offersView([OFFER], new Map([[TOKEN_ID, BEANS]]), {
        prices: new Map([[TOKEN_ID, QUOTE_USD]]),
        ...over,
    });
}

const HOSTS_TIMED_OUT = [{ host: 'one.example', result: 'timeout' as const }];
const HOSTS_NO_PLUGIN = [{ host: 'one.example', result: 'plugin-missing' as const }];

describe('the-two-rails-never-paint-on-one-screen', () => {
    it('paints the book alone, then the quotes alone', () => {
        const listings = paint(railView({ shopTab: 'listings' })).root;
        // The listing head is the row's one `<button>`; since round 8 the quote
        // row wears the same `.item-head` grid on a `div`, so the class alone no
        // longer tells the rails apart — the element does, and so do the roles.
        expect(listings.querySelector('button.item-head')).not.toBeNull();
        expect(listings.querySelector('[data-role="price"]')).not.toBeNull();
        expect(listings.querySelector('[data-role="pay-row"]')).toBeNull();
        expect(listings.querySelector('[data-role="seller-price"]')).toBeNull();

        const quotes = paint(railView({ shopTab: 'quotes' })).root;
        expect(quotes.querySelector('[data-role="pay-row"]')).not.toBeNull();
        expect(quotes.querySelector('[data-role="seller-price"]')).not.toBeNull();
        expect(quotes.querySelector('button.item-head')).toBeNull();
        expect(quotes.querySelector('[data-role="price"]')).toBeNull();
    });

    it('is a pressed group, never a tablist, and never a second dock', () => {
        const { root } = paint(railView({ shopTab: 'quotes' }));
        const seg = root.querySelector('[data-role="shop-tabs"]') as HTMLElement;
        expect(seg.getAttribute('role')).toBe('group');
        expect(root.querySelector('[role="tablist"]')).toBeNull();
        expect(root.querySelector('[role="tab"]')).toBeNull();
        // Two contracts on one node is what the design drew; one of them wins.
        expect(seg.querySelector('[aria-selected]')).toBeNull();
        expect(pressedRail(root)).toBe('shop-tab-quotes');
        expect(railTab(root, 'listings')!.getAttribute('aria-pressed')).toBe('false');
        expect(root.querySelectorAll('[data-role="shop-tabs"]')).toHaveLength(1);
        // The dock above it is untouched.
        expect(root.querySelector('[data-role="tab-shop"]')).not.toBeNull();
    });

    it('switches on a press', () => {
        const { root, h } = paint(railView({ shopTab: 'listings' }));
        railTab(root, 'quotes')!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        expect(h.onSwitchShopTab).toHaveBeenCalledWith('quotes');
    });

    it('keeps the seller’s notice and the settings notes above both sides', () => {
        for (const side of ['listings', 'quotes'] as const) {
            const { root } = paint(
                railView({
                    shopTab: side,
                    announcement: 'Back on the 10th',
                    settingsUnreadable: true,
                }),
            );
            const notice = root.querySelector('[data-role="announcement"]') as HTMLElement;
            const seg = root.querySelector('[data-role="shop-tabs"]') as HTMLElement;
            expect(notice, side).not.toBeNull();
            expect(root.textContent, side).toContain(SETTINGS_UNREADABLE);
            // Above, in reading order: the notice precedes the control.
            expect(
                notice.compareDocumentPosition(seg) & Node.DOCUMENT_POSITION_FOLLOWING,
                side,
            ).toBeTruthy();
        }
    });
});

describe('each-tab-paints-its-own-outcome', () => {
    it('gives the listings its own five, and none of the quotes’ words', () => {
        const rows = paint(railView({ shopTab: 'listings' })).root;
        expect(rows.querySelectorAll('.item-head').length).toBeGreaterThan(0);

        const empty = paint(railView({ shopTab: 'listings', fetch: { kind: 'empty' } })).root;
        expect(empty.textContent).toContain(DEFAULT_THEME.sparse.emptyTitle);
        expect(empty.querySelector('[data-role="retry"]')).not.toBeNull();

        const unreachable = paint(
            railView({
                shopTab: 'listings',
                fetch: { kind: 'unreachable', triedAtMs: 0, hosts: HOSTS_TIMED_OUT },
            }),
        ).root;
        expect(unreachable.textContent).toContain(UNREACHABLE_BODY);
        expect(unreachable.querySelector('.hosts')?.textContent).toContain('timeout');

        // A node that answered without the plugin is its own screen: the hosts
        // box says which, and neither is the one below it.
        const plugin = paint(
            railView({
                shopTab: 'listings',
                fetch: { kind: 'plugin-missing', triedAtMs: 0, hosts: HOSTS_NO_PLUGIN },
            }),
        ).root;
        expect(plugin.querySelector('.hosts')?.textContent).toContain('plugin-missing');

        const unreadable = paint(
            railView({
                shopTab: 'listings',
                fetch: { kind: 'unreadable', triedAtMs: 0, returned: 3 },
            }),
        ).root;
        expect(unreadable.textContent).toContain(UNREADABLE_BODY);
        expect(unreadable.querySelector('.hosts')).toBeNull();

        for (const screen of [rows, empty, unreachable, plugin, unreadable]) {
            for (const borrowed of [
                copy.PAY_SEC_TITLE,
                copy.QUOTES_NONE,
                copy.QUOTES_FAILED,
                copy.QUOTES_TRUNCATED,
            ]) {
                expect(screen.textContent).not.toContain(borrowed);
            }
        }
    });

    it('gives the quotes its own, and none of the book’s', () => {
        const rows = paint(railView({ shopTab: 'quotes' })).root;
        expect(rows.querySelector('[data-role="pay-row"]')).not.toBeNull();

        // Nothing quoted is not a failure: a quiet sentence, and no retry.
        const none = paint(railView({ shopTab: 'quotes', prices: new Map() })).root;
        expect(none.querySelector('[data-role="quotes-none"]')?.textContent).toBe(
            copy.QUOTES_NONE,
        );
        expect(none.querySelector('[data-role="retry"]')).toBeNull();

        // A walk that threw returns what it had already collected, so the
        // ordinary shape of this screen is rows AND a line — and the line says
        // the read did not finish, never that the records are damaged.
        const failed = paint(railView({ shopTab: 'quotes', descriptionsFailed: true })).root;
        expect(failed.querySelector('[data-role="quotes-failed"]')?.textContent).toBe(
            copy.QUOTES_FAILED,
        );
        expect(failed.querySelector('[data-role="pay-row"]')).not.toBeNull();
        expect(failed.querySelector('[data-role="quotes-truncated"]')).toBeNull();
        expect(failed.querySelector('[data-role="retry"]')).not.toBeNull();

        // Our own cap on a walk that answered: a different sentence, and no
        // retry, because asking again stops in the same place.
        const truncated = paint(
            railView({ shopTab: 'quotes', descriptionsTruncated: true }),
        ).root;
        expect(truncated.querySelector('[data-role="quotes-truncated"]')?.textContent).toBe(
            copy.QUOTES_TRUNCATED,
        );
        expect(truncated.querySelector('[data-role="quotes-failed"]')).toBeNull();
        expect(truncated.querySelector('[data-role="retry"]')).toBeNull();

        const unread = paint(
            railView({
                shopTab: 'quotes',
                prices: new Map([
                    [TOKEN_ID, QUOTE_USD],
                    [TOKEN_UNLISTED, QUOTE_USD],
                ]),
            }),
        ).root;
        expect(unread.querySelector('[data-role="pay-unreadable"]')?.textContent).toBe(
            copy.quotedUnreadable(1),
        );

        // The quotes need no offer book, so the book's failure is never their
        // screen: no hosts box, no "no index answered", one tab over.
        const overFailure = paint(
            railView({
                shopTab: 'quotes',
                fetch: { kind: 'unreachable', triedAtMs: 0, hosts: HOSTS_TIMED_OUT },
            }),
        ).root;
        expect(overFailure.querySelector('[data-role="pay-row"]')).not.toBeNull();
        expect(overFailure.querySelector('.hosts')).toBeNull();

        for (const screen of [rows, none, failed, truncated, unread, overFailure]) {
            for (const borrowed of [UNREACHABLE_BODY, UNREADABLE_BODY]) {
                expect(screen.textContent).not.toContain(borrowed);
            }
        }
    });
});

describe('a-tab-whose-read-failed-shows-no-count', () => {
    /**
     * The label is the one thing a reader who never scrolls will see, so it
     * carries a number only when this page read the whole of that side. A zero
     * is a fact about the seller; a read that did not finish is a fact about
     * this page, and the two must not wear the same shape.
     */
    it('counts both sides when both reads were whole', () => {
        const { root } = paint(railView({ shopTab: 'listings' }));
        expect(railTab(root, 'listings')!.textContent).toBe(
            copy.shopTabLabel(copy.SHOP_TAB_LISTINGS, 1),
        );
        expect(railTab(root, 'quotes')!.textContent).toBe(
            copy.shopTabLabel(copy.SHOP_TAB_QUOTES, 1),
        );
    });

    it('says zero only for a stall that really has none', () => {
        const { root } = paint(
            railView({ shopTab: 'listings', fetch: { kind: 'empty' }, prices: new Map() }),
        );
        expect(railTab(root, 'listings')!.textContent).toBe(
            copy.shopTabLabel(copy.SHOP_TAB_LISTINGS, 0),
        );
        expect(railTab(root, 'quotes')!.textContent).toBe(
            copy.shopTabLabel(copy.SHOP_TAB_QUOTES, 0),
        );
    });

    it('drops the listings number on each of the three book failures', () => {
        for (const fetch of [
            { kind: 'unreachable' as const, triedAtMs: 0, hosts: HOSTS_TIMED_OUT },
            { kind: 'plugin-missing' as const, triedAtMs: 0, hosts: HOSTS_NO_PLUGIN },
            { kind: 'unreadable' as const, triedAtMs: 0, returned: 3 },
        ]) {
            const { root } = paint(railView({ shopTab: 'quotes', fetch }));
            expect(railTab(root, 'listings')!.textContent, fetch.kind).toBe(
                copy.SHOP_TAB_LISTINGS,
            );
            // The other side read fine and keeps its number.
            expect(railTab(root, 'quotes')!.textContent, fetch.kind).toBe(
                copy.shopTabLabel(copy.SHOP_TAB_QUOTES, 1),
            );
        }
    });

    it('drops the quotes number when the walk threw', () => {
        const { root } = paint(railView({ shopTab: 'quotes', descriptionsFailed: true }));
        expect(railTab(root, 'quotes')!.textContent).toBe(copy.SHOP_TAB_QUOTES);
        expect(railTab(root, 'listings')!.textContent).toBe(
            copy.shopTabLabel(copy.SHOP_TAB_LISTINGS, 1),
        );
    });

    it('drops a number rather than printing a floor as a count', () => {
        // One quote whose item this page could not read, and one listing this
        // page could not read: on each side the number it could give would be
        // a count of what we managed, printed as a count of what they have.
        const quotes = paint(
            railView({
                shopTab: 'quotes',
                prices: new Map([
                    [TOKEN_ID, QUOTE_USD],
                    [TOKEN_UNLISTED, QUOTE_USD],
                ]),
            }),
        ).root;
        expect(railTab(quotes, 'quotes')!.textContent).toBe(copy.SHOP_TAB_QUOTES);

        const listings = paint(
            railView({
                shopTab: 'listings',
                fetch: { kind: 'offers', offers: [OFFER], dropped: 2 },
            }),
        ).root;
        expect(railTab(listings, 'listings')!.textContent).toBe(copy.SHOP_TAB_LISTINGS);
    });
});

describe('a-truncated-tab-counts-what-it-read-and-says-so', () => {
    /**
     * A walk that stopped at our own cap answered everything it asked for, so
     * the number is a true count of what it read — and the tab's own line is
     * what admits the walk may not have reached the end.
     */
    it('keeps its number and admits the gap under the rows', () => {
        const { root } = paint(railView({ shopTab: 'quotes', descriptionsTruncated: true }));
        expect(railTab(root, 'quotes')!.textContent).toBe(
            copy.shopTabLabel(copy.SHOP_TAB_QUOTES, 1),
        );
        expect(root.querySelectorAll('[data-role="pay-row"]')).toHaveLength(1);
        expect(root.querySelector('[data-role="quotes-truncated"]')?.textContent).toBe(
            copy.QUOTES_TRUNCATED,
        );
    });
});

/*
 * Round 8: every control that used to say what it does with a typed
 * character — ✕ to close, ← to go back, → to cross rails, › to open a row —
 * carries one drawn glyph instead, and its words carry no glyph character.
 * One `svg.ic` per control, aria-hidden, so a reader hears the label and
 * a `textContent` comparison still equals the copy constant.
 */
describe('every-glyph-control-carries-an-icon-and-no-glyph-text', () => {
    const GLYPH_CHARS = /[✕←→›×]/;

    function expectOneIcon(control: Element | null, name: string): void {
        expect(control, name).not.toBeNull();
        const icons = control!.querySelectorAll('svg.ic');
        expect(icons, `${name} carries one icon`).toHaveLength(1);
        expect(icons[0]!.getAttribute('aria-hidden'), `${name}'s icon is decoration`).toBe('true');
        expect(icons[0]!.textContent, `${name}'s icon holds no text`).toBe('');
        expect(control!.textContent ?? '', `${name} spells no glyph`).not.toMatch(GLYPH_CHARS);
    }

    it('the sheet close, the row caret and the pointer on the shop', () => {
        const { root } = paint(railView({ shopTab: 'listings', overlay: { kind: 'describe' } }));
        expectOneIcon(root.querySelector('[data-role="publish-close-top"]'), 'sheet close');
        expectOneIcon(root.querySelector('.item-head .item-caret')?.parentElement ?? null, 'row head');
        expect(root.querySelector('.item-head .item-caret')?.tagName.toLowerCase()).toBe('svg');
        expectOneIcon(root.querySelector('[data-role="pay-pointer"]'), 'row pointer');
    });

    it('the back control and the pointer on both faces', () => {
        const listing = paint(railView({ overlay: { kind: 'item', tokenId: TOKEN_ID, rail: 'listings' } })).root;
        expectOneIcon(listing.querySelector('[data-role="item-back"]'), 'back (listing face)');
        expectOneIcon(listing.querySelector('[data-role="pay-pointer"]'), 'pointer (listing face)');
        const quote = paint(railView({ overlay: { kind: 'item', tokenId: TOKEN_ID, rail: 'quotes' } })).root;
        expectOneIcon(quote.querySelector('[data-role="item-back"]'), 'back (quote face)');
        expectOneIcon(quote.querySelector('[data-role="listed-pointer"]'), 'pointer (quote face)');
    });

    it('the activity caret and the pin', () => {
        const { root } = paint(
            offersView([OFFER], undefined, {
                panel: 'activity',
                events: [{ txid: 'ab'.repeat(32), kind: 'book', seenAtMs: 1_756_400_000_000 }],
            }),
        );
        expectOneIcon(root.querySelector('.event-caret'), 'activity caret');
        const shop = paint(offersView([OFFER])).root;
        const pin = shop.querySelector('[data-role="pin-stall"]');
        expectOneIcon(pin, 'pin');
        expect(pin!.querySelector('svg.ic')!.getAttribute('viewBox')).toBe('0 0 16 16');
    });

    it('the fold caret is the same glyph node', () => {
        const { root } = paint(railView({ overlay: { kind: 'describe' } }));
        const caret = root.querySelector('details.fold > .fold-sum > .fold-caret');
        expect(caret?.classList.contains('ic')).toBe(true);
    });

    it('the retry, the add and the explorer link carry a glyph beside their words', () => {
        const down = paint(idlePubkey({ fetch: { kind: 'empty' } })).root;
        const retry = down.querySelector('[data-role="retry"]');
        expectOneIcon(retry, 'retry');
        expect([copy.TRY_AGAIN, copy.CHECK_AGAIN]).toContain(retry!.textContent);
        const sheet = paint(railView({ overlay: { kind: 'describe' } })).root;
        const add = sheet.querySelector('[data-role="describe-paste-add"]');
        expectOneIcon(add, 'add');
        expect(add!.textContent).toBe(copy.DESC_PASTE_ADD);
        const activity = paint(
            offersView([OFFER], undefined, {
                panel: 'activity',
                events: [{ txid: 'ab'.repeat(32), kind: 'book', seenAtMs: 1_756_400_000_000 }],
            }),
        ).root;
        const out = activity.querySelector('[data-role="event-explorer"]');
        expectOneIcon(out, 'explorer link');
        expect(out!.textContent).toBe(copy.EVENT_OPEN_EXPLORER);
    });

    it('a pressed default-stall toggle carries a check, an unpressed one nothing', () => {
        const off = paint(idlePubkey({ fetch: { kind: 'empty' }, panel: 'studio' })).root;
        const offBtn = off.querySelector('[data-role="studio-default-stall"]')!;
        expect(offBtn.querySelector('svg.ic')).toBeNull();
        expect(offBtn.textContent).toBe(copy.OPEN_BY_DEFAULT);
        const on = paint(
            idlePubkey({ fetch: { kind: 'empty' }, panel: 'studio', isDefaultStall: true }),
        ).root;
        const onBtn = on.querySelector('[data-role="studio-default-stall"]');
        expectOneIcon(onBtn, 'pressed toggle');
        expect(onBtn!.textContent).toBe(copy.OPENING_BY_DEFAULT);
    });

    it('the five constants carry the words alone', () => {
        expect(copy.ITEM_BACK_LISTINGS).toBe('Listings');
        expect(copy.ITEM_BACK_QUOTES).toBe('Quotes');
        expect(copy.PAY_POINTER).toBe(
            'Also: the seller’s own quote for one, paid directly — not this listing',
        );
        expect(copy.LISTED_POINTER).toBe('Also listed on Agora');
        expect('PUBLISH_X' in copy, 'the close control has no typed glyph to spell').toBe(false);
    });
});

/*
 * A copy control says "copied" by swapping its words; the glyph beside them
 * is a sibling node and must survive the swap — `textContent = …` on the
 * button would take it with the old words. The share copy and the Activity
 * copy are the two in this module; the OBS copy has the same test beside it.
 */
describe('a-copied-control-keeps-its-icon', () => {
    async function pressWithClipboard(btn: HTMLButtonElement): Promise<void> {
        const original = navigator.clipboard;
        const writeText = vi.fn().mockResolvedValue(undefined);
        Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
        try {
            btn.click();
            await Promise.resolve();
            await Promise.resolve();
            expect(writeText).toHaveBeenCalled();
        } finally {
            Object.defineProperty(navigator, 'clipboard', { configurable: true, value: original });
        }
    }

    it('the share copy swaps its words and keeps one glyph', async () => {
        const { root } = paint(idlePubkey({ fetch: { kind: 'empty' }, panel: 'studio' }));
        const btn = root.querySelector('.share button.mini') as HTMLButtonElement;
        expect(btn.querySelectorAll('svg.ic')).toHaveLength(1);
        expect(btn.textContent).toBe(copy.COPY_LINK);
        await pressWithClipboard(btn);
        expect(btn.textContent).toBe(copy.LINK_COPIED);
        expect(btn.querySelectorAll('svg.ic'), 'the glyph survives the swap').toHaveLength(1);
    });

    it('the activity copy does the same', async () => {
        const { root } = paint(
            offersView([OFFER], undefined, {
                panel: 'activity',
                events: [{ txid: 'ab'.repeat(32), kind: 'book', seenAtMs: 1_756_400_000_000 }],
            }),
        );
        const btn = root.querySelector('[data-role="event-copy"]') as HTMLButtonElement;
        expect(btn.querySelectorAll('svg.ic')).toHaveLength(1);
        expect(btn.textContent).toBe(copy.EVENT_COPY_TXID);
        await pressWithClipboard(btn);
        expect(btn.textContent).toBe(copy.EVENT_TXID_COPIED);
        expect(btn.querySelectorAll('svg.ic')).toHaveLength(1);
    });
});

/*
 * Round 8 put every tappable control on one 44px floor. The floor is a
 * declaration in the shipped block, so it is read there — a probe can only
 * measure the screens it paints, and a control that loses its floor on a
 * screen nobody fixtures is exactly the one that goes unmeasured.
 */
describe('the-four-doors-wear-one-dress', () => {
    /**
     * Round 16: the poster, the shop window, the stream overlay and the
     * embed are four doors off one card, and they wear ONE rule — `.tool` —
     * so none can come to read as the first or the second choice (the
     * 2026-09-19 ruling for two doors, kept for four). No door carries
     * `mini`: every look re-states `.t-* .mini` at (0,2,0), which would
     * out-rank the door's own class; the rule declares the 44px floor.
     */
    it('paints four buttons with the one class and no other', () => {
        const { root } = paint(
            idlePubkey({ fetch: { kind: 'offers', offers: [OFFER] }, tokens: new Map([[TOKEN_ID, BEANS]]), panel: 'studio' }),
        );
        const doors = [...root.querySelectorAll('[data-role="studio-tools"] > *')];
        expect(doors).toHaveLength(4);
        for (const door of doors) {
            expect(door.tagName).toBe('BUTTON');
            expect(door.className.split(/\s+/)).toEqual(['tool']);
            expect(door.querySelector('.tool-t')).not.toBeNull();
            expect(door.querySelector('.tool-lede')).not.toBeNull();
            expect(door.querySelector('svg.ic')).not.toBeNull();
        }
        const css = readFileSync(join(UI_DIR, 'stall.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
        const rule = css.match(/\n\.tool\s*\{([^}]+)\}/);
        expect(rule, 'one rule dresses every door').not.toBeNull();
        expect(rule![1]).toMatch(/min-height:\s*44px/);
        expect(css).not.toMatch(/\.studio-window/);
    });

    it('each door opens its own sheet, and nothing on the card composes anything', () => {
        const h = handlers();
        const root = document.createElement('div');
        renderStall(
            root,
            idlePubkey({ fetch: { kind: 'offers', offers: [OFFER] }, tokens: new Map([[TOKEN_ID, BEANS]]), panel: 'studio' }),
            h,
        );
        (root.querySelector('[data-role="studio-open-stream"]') as HTMLButtonElement).click();
        expect(h.onOpenStream).toHaveBeenCalledTimes(1);
        (root.querySelector('[data-role="studio-open-embed"]') as HTMLButtonElement).click();
        expect(h.onOpenEmbed).toHaveBeenCalledTimes(1);
        (root.querySelector('[data-role="studio-open-window"]') as HTMLButtonElement).click();
        expect(h.onOpenShopWindow).toHaveBeenCalledTimes(1);
        (root.querySelector('[data-role="open-poster"]') as HTMLButtonElement).click();
        expect(h.onOpenPoster).toHaveBeenCalledTimes(1);
        const card = root.querySelector('[data-role="studio-card-share"]')!;
        for (const a of card.querySelectorAll('a')) {
            expect(a.getAttribute('href') ?? '').not.toMatch(/^ecash:|op_return_raw/);
        }
    });
});

describe('every-tappable-control-keeps-a-44px-floor', () => {
    it('declares min-height: 44px on each control class', () => {
        const css = readFileSync(join(UI_DIR, 'stall.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
        const blocks = new Map<string, string>();
        for (const block of css.split('}')) {
            const [selector, body] = block.split('{');
            if (selector === undefined || body === undefined) continue;
            blocks.set(selector.trim().replace(/\s+/g, ' '), body);
        }
        const missing: string[] = [];
        // The fields stand on the same floor: a thumb lands on a field as
        // often as on a button, and the two share one block.
        const controls = ['.buy', '.mini', '.another', '.pinned-drop', '.door .pinned-open', '.door-nav a', '.door-more', '.seg-b', '.dec-chip', '.pay-pointer', '.item-back', '.token-link-url', '.addr', '.wearing-link', '.cta', '.paste-in, .share-url, .share-embed', '.step'];
        for (const selector of controls) {
            const body = blocks.get(selector);
            if (body === undefined || !/min-height:\s*44px/.test(body)) missing.push(selector);
        }
        expect(missing, 'each tappable control declares its own 44px floor').toEqual([]);
    });
});

/*
 * Round 8 put the small text on one scale: 11 for chips and the hex,
 * 11.5 for fine print, 12.5 for a note, a context line, a warning and the
 * publish summary. A size is a declaration in the shipped block, so the
 * scale is read there; a block that drifts off it is a new size nobody
 * chose. `.publish-hex` carries its ink as well, so the muted-text guard
 * sees it (it used to inherit, unseen).
 */
describe('small-text-is-one-scale', () => {
    it('declares each small face at its step', () => {
        const css = readFileSync(join(UI_DIR, 'stall.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
        const scale: Record<string, number> = {
            '.chip': 11,
            '.rail-label': 11,
            '.publish-hex': 11,
            '.fine': 11.5,
            '.note': 12.5,
            '.ctx': 12.5,
            '.warn': 12.5,
            '.pub': 12.5,
            // "Pay several" (2026-09-21): the strip's and the rows' small faces.
            '.sel-hint': 12.5,
            '.sel-names': 12.5,
            '.sel-count': 12.5,
            '.sel-clear': 12.5,
            '.sel-sub': 12.5,
            '.sel-q': 12.5,
            '.sel-empty': 12.5,
            '.sel-ask': 12.5,
            '.sel-note': 11,
            '.pay-line-s': 11.5,
        };
        // Only the named blocks are resolved: `fontSizePx` refuses a size it
        // cannot read statically, and a `clamp()` elsewhere is not this rule's.
        const sizes = new Map<string, number>();
        for (const block of css.split('}')) {
            const [selector, body] = block.split('{');
            if (selector === undefined || body === undefined) continue;
            const key = selector.trim().replace(/\s+/g, ' ');
            if (!(key in scale)) continue;
            const px = fontSizePx(body);
            if (px !== undefined) sizes.set(key, px);
        }
        const off: string[] = [];
        for (const [selector, px] of Object.entries(scale)) {
            if (sizes.get(selector) !== px) off.push(`${selector}: ${sizes.get(selector) ?? 'unset'} (wants ${px})`);
        }
        expect(off, 'one scale for the small text').toEqual([]);
        expect(css).toMatch(/\.publish-hex\s*\{[^}]*color:\s*var\(--s-muted\)/);
    });
});

/*
 * A quantity the field cannot read used to become 1 in silence — "1,000"
 * pasted or autofilled fails the whole-number rule, and the readout was
 * hidden behind the Edit press, so the buyer saw the XEC total for one item
 * with nothing saying why. A refused count is said, and the count that stood
 * before it stands still.
 */
describe('a-quantity-this-field-refuses-is-said-and-not-clamped', () => {
    it('keeps the last count and says why, then takes a whole number', () => {
        const h = { ...handlers(), onPayQuantity: vi.fn() };
        const root = document.createElement('div');
        renderStall(
            root,
            payView({ overlay: { kind: 'pay', tokenId: TOKEN_ID }, payRate: PAY_RATE, payQuantity: 2n }),
            h,
        );
        (root.querySelector('[data-role="pay-quantity-edit"]') as HTMLElement).click();
        const field = root.querySelector('[data-role="pay-quantity"]') as HTMLInputElement;
        const why = root.querySelector('[data-role="pay-quantity-why"]') as HTMLElement;
        expect(why.hidden).toBe(true);
        for (const bad of ['1,000', '1.5', 'three', '0']) {
            field.value = bad;
            field.dispatchEvent(new Event('input', { bubbles: true }));
            expect(why.hidden, bad).toBe(false);
            expect(why.textContent).toBe(copy.PAY_QUANTITY_REFUSED);
            expect(h.onPayQuantity, bad).not.toHaveBeenCalled();
        }
        // Emptying the field mid-edit is not a refusal worth a sentence.
        field.value = '';
        field.dispatchEvent(new Event('input', { bubbles: true }));
        expect(why.hidden).toBe(true);
        expect(h.onPayQuantity).not.toHaveBeenCalled();
        field.value = '3';
        field.dispatchEvent(new Event('input', { bubbles: true }));
        expect(why.hidden).toBe(true);
        expect(h.onPayQuantity).toHaveBeenCalledWith(TOKEN_ID, 3n);
        expect(why.closest('[data-role="pay"]'), 'the sentence lives inside the sheet').not.toBeNull();
    });
});

describe('a-shop-row-pointer-switches-tabs', () => {
    /**
     * The one line a Shop row carries about the other rail. It used to scroll
     * to a section further down the same screen; the section is a tab away now,
     * so it switches sides and changes no route.
     */
    it('switches to the quotes and opens nothing', () => {
        const { root, h } = paint(railView({ shopTab: 'listings' }));
        const pointer = root.querySelector('[data-role="pay-pointer"]') as HTMLElement;
        expect(pointer.textContent).toBe(copy.PAY_POINTER);
        pointer.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        expect(h.onSwitchShopTab).toHaveBeenCalledWith('quotes');
        expect(h.onOpenItem).not.toHaveBeenCalled();
        expect(h.onOpenPay).not.toHaveBeenCalled();
    });

    it('is a sibling of the row’s head, never a control inside a button', () => {
        const { root } = paint(railView({ shopTab: 'listings' }));
        const pointer = root.querySelector('[data-role="pay-pointer"]') as HTMLElement;
        expect(pointer.closest('button')).toBe(pointer);
        expect(pointer.parentElement?.classList.contains('item')).toBe(true);
    });

    it('a listed token with no quote gets no pointer at all', () => {
        const { root } = paint(offersView([OFFER]));
        expect(root.querySelector('[data-role="pay-pointer"]')).toBeNull();
    });
});

describe('every-composed-bip21-pays-the-stall-address', () => {
    /**
     * The one value on a money control a visitor can check for themselves.
     *
     * `CLAUDE.md` §2 says it twice, in bold — a composed BIP21 pays the
     * seller's **own address** — and until this test nothing held it: the
     * composers were proved against a fixture address and the call sites
     * against nothing at all. That is the invariant that makes every hand-off
     * on this origin fail safely for a stranger who presses the wrong thing:
     * the payee is the route, and the route is in the footer.
     *
     * Read out of the **painted DOM** rather than from the call sites,
     * deliberately. A source-level check proves the argument named at the
     * three sheets that exist today and is blind to the fourth; this one asks
     * every link a screen actually mounted, so a composer added later is
     * covered on the day it paints.
     */
    /**
     * The touch wall composes a payment into a QR and nothing else — `qrSvg`
     * puts a path in the DOM, so a code with no sibling would be the first
     * composed payment on this origin this sweep cannot see (the critic's
     * P1-3). The plate carries the URI on `data-pay-uri`, and that is read
     * here beside every anchor and both press roles.
     */
    const payeeOf = (href: string): string | undefined => {
        let text = href;
        try {
            text = decodeURIComponent(href);
        } catch {
            // A malformed escape is not a link this test can read, and
            // pretending otherwise would drop it from the sweep silently.
            return undefined;
        }
        const at = text.indexOf('ecash:');
        if (at < 0) {
            return undefined;
        }
        const rest = text.slice(at);
        const end = rest.indexOf('?');
        return end < 0 ? rest : rest.slice(0, end);
    };

    /** Every screen this app composes a payment URI on. */
    const screens: { name: string; view: StallView }[] = [
        {
            name: 'touch wall',
            view: {
                ...idlePubkey({
                    fetch: { kind: 'offers', offers: [OFFER] },
                    prices: new Map([[TOKEN_ID, QUOTE_USD]]),
                    selection: new Map([[TOKEN_ID, 2n]]),
                }),
                wallWidth: true,
                window: { show: 'quotes', mode: 'browse', payCode: true, turn: 'none', touch: true },
                windowPaying: {
                    sats: 52_500_000n,
                    uri: `${ADDR}?amount=525000.00`,
                    selection: new Map([[TOKEN_ID, 2n]]),
                    prices: new Map([[TOKEN_ID, QUOTE_USD]]),
                    names: new Map([[TOKEN_ID, 'Roasted Beans']]),
                    borrowed: new Set<string>(),
                    unit: 'usd',
                    atMs: Date.now(),
                },
            } as unknown as StallView,
        },
        {
            name: 'name sheet',
            view: idlePubkey({
                overlay: { kind: 'publish-name' },
                stallName: 'Riverside Goods',
            }),
        },
        {
            name: 'describe sheet',
            view: idlePubkey({
                fetch: { kind: 'offers', offers: [OFFER] },
                tokens: new Map([[TOKEN_ID, BEANS]]),
                overlay: { kind: 'describe' },
                descriptions: new Map([[TOKEN_ID, 'Existing words']]),
            }),
        },
        {
            name: 'pay sheet',
            view: payView({ overlay: { kind: 'pay', tokenId: TOKEN_ID }, payRate: PAY_RATE }),
        },
        {
            // The fourth composer (2026-09-21): several quotes, one payment.
            name: 'several-items sheet',
            view: payView({
                overlay: { kind: 'pay-several' },
                selectionOpen: true,
                selection: new Map([[TOKEN_ID, 2n]]),
                payRate: PAY_RATE,
            }),
        },
    ];

    it('names the stall in every payment link on every screen that composes one', () => {
        for (const screen of screens) {
            const { root } = paint(screen.view);
            // The record sheets hand a wallet an anchor; the pay sheet hands it
            // a URL through `window.open` at press time and carries no anchor
            // at all. Both are read, because both are money leaving a wallet.
            const hrefs = [...root.querySelectorAll('a[href]')].map(
                (node) => (node as HTMLAnchorElement).href,
            );
            for (const role of ['pay-cashtab', 'pay-wallet']) {
                if (root.querySelector(`[data-role="${role}"]`) !== null) {
                    const handed = pressForUrl(root, role);
                    expect(handed, `${role} handed nothing to a wallet`).toBeDefined();
                    hrefs.push(handed!);
                }
            }
            // The touch wall hands a wallet nothing: its payment is a code,
            // and the URI beside it is what this sweep reads.
            for (const plate of root.querySelectorAll('[data-pay-uri]')) {
                hrefs.push(plate.getAttribute('data-pay-uri')!);
            }
            const payees = hrefs
                .map((href) => payeeOf(href))
                .filter((payee): payee is string => payee !== undefined);
            // A screen that handed nothing over is a screen this sweep did not
            // measure — said out loud, because a silent zero here is the
            // vacuous green this guard exists to refuse.
            expect(payees.length, `${screen.name} composed no payment link`).toBeGreaterThan(0);
            for (const payee of payees) {
                expect(payee, `${screen.name} pays somebody else`).toBe(ADDR);
            }
        }
    });
});

describe('a-newer-refused-record-says-the-earlier-look-is-showing', () => {
    /**
     * Over a winner, "showing the default look" would be false: the sign says
     * the earlier settings are showing instead. The unaddressed sentence is
     * true either way and does not change.
     */
    it('picks the sentence by whether a winner is painted', () => {
        const noWinner = paint(idlePubkey({ fetch: { kind: 'empty' }, settingsUnreadable: true })).root;
        expect(noWinner.textContent).toContain(copy.SETTINGS_UNREADABLE);
        expect(noWinner.textContent).not.toContain(copy.SETTINGS_UNREADABLE_NEWER);
        const newer = paint(
            idlePubkey({ fetch: { kind: 'empty' }, settingsUnreadable: true, settingsRefusedNewer: true }),
        ).root;
        expect(newer.textContent).toContain(copy.SETTINGS_UNREADABLE_NEWER);
        expect(newer.textContent).not.toContain(copy.SETTINGS_UNREADABLE);
        const unaddressed = paint(
            idlePubkey({ fetch: { kind: 'empty' }, settingsUnaddressed: true, settingsRefusedNewer: true }),
        ).root;
        expect(unaddressed.textContent).toContain(copy.SETTINGS_UNADDRESSED);
    });
});

describe('a-record-signed-but-not-addressed-is-labelled-so', () => {
    /**
     * The third state. A record this stall's key signed that does not pay the
     * stall back the publish dust was not made from this stall's own publish
     * link and no reader applies it — "from another wallet" would be false,
     * and "published" would be a claim nothing checked. One field with three
     * members, so the label cannot default to the false one.
     */
    it('labels the row, on both kinds, and paints the sign’s note', () => {
        const { root } = paint(
            idlePubkey({
                fetch: { kind: 'empty' },
                panel: 'activity',
                events: [
                    { txid: 'ab'.repeat(32), kind: 'settings', recordAuthority: 'unaddressed' },
                    { txid: 'cd'.repeat(32), kind: 'description', recordAuthority: 'unaddressed' },
                ],
            }),
        );
        expect(root.textContent).toContain(copy.EVENT_SETTINGS_UNADDRESSED);
        expect(root.textContent).toContain(copy.EVENT_DESCRIPTION_UNADDRESSED);
        expect(root.textContent).not.toContain(copy.EVENT_SETTINGS_STRANGER);
        expect(root.textContent).not.toContain(copy.EVENT_SETTINGS);
        const sign = paint(idlePubkey({ fetch: { kind: 'empty' }, settingsUnaddressed: true })).root;
        expect(sign.textContent).toContain(copy.SETTINGS_UNADDRESSED);
        expect(sign.textContent).not.toContain(copy.SETTINGS_UNREADABLE);
        const quiet = paint(idlePubkey({ fetch: { kind: 'empty' } })).root;
        expect(quiet.textContent).not.toContain(copy.SETTINGS_UNADDRESSED);
    });
});

describe('a-strangers-record-row-says-what-to-do-if-it-was-you', () => {
    /**
     * "A description record from another wallet" is true and unhelpful to
     * the seller who signed it from their second Cashtab wallet: the record
     * never lands and nothing says why. The fold says what it means and what
     * to do; a signed record row and a payment row carry no such line.
     */
    const row = (over: Partial<StallEvent>): StallEvent => ({
        txid: 'ab'.repeat(32),
        kind: 'description',
        chainTimeS: 1_756_400_000,
        ...over,
    });
    const hint = (event: StallEvent) =>
        paint(idlePubkey({ fetch: { kind: 'empty' }, panel: 'activity', events: [event] })).root.querySelector(
            '[data-role="event-stranger-hint"]',
        );

    it('carries the hint under a record the stall did not sign', () => {
        const node = hint(row({ recordAuthority: 'unsigned' }));
        expect(node).not.toBeNull();
        expect(node!.textContent).toBe(copy.EVENT_STRANGER_HINT);
        expect(hint(row({ kind: 'settings', recordAuthority: 'unsigned' }))).not.toBeNull();
    });

    it('carries none under the stall’s own record, an unverified one, or a payment', () => {
        expect(hint(row({ recordAuthority: 'stalls' }))).toBeNull();
        expect(hint(row({ recordAuthority: 'unaddressed' })), 'not a stranger: no stranger hint').toBeNull();
        expect(hint(row({}))).toBeNull();
        expect(
            hint(row({ kind: 'payment', sats: 1_000n, payment: { kind: 'item' as const, tokenId: TOKEN_ID, quantity: 1n } })),
        ).toBeNull();
    });
});

describe('a-transaction-is-shown-once-across-both-clocks', () => {
    /**
     * The ring shows what arrived while this page was open, on the page
     * clock; the walk shows the address's history on the chain's clock. A
     * transaction in both was painted twice, and the owner read the same
     * payment under two clocks as two payments (2026-09-07). The walked list
     * omits what the ring already shows; the ring's row is the one that says
     * this page saw it arrive, and once the ring drops it the walk paints it.
     */
    const seen: StallEvent = {
        txid: 'ab'.repeat(32),
        kind: 'payment',
        seenAtMs: 1_756_400_000_000,
        sats: 25_000_000n,
        payment: { kind: 'item' as const, tokenId: TOKEN_ID, quantity: 1n },
    };
    const walkedTwin: StallEvent = { ...seen, seenAtMs: undefined, chainTimeS: 1_756_399_999 };
    const older: StallEvent = {
        txid: 'cd'.repeat(32),
        kind: 'payment',
        chainTimeS: 1_756_300_000,
        sats: 10_000_000n,
        payment: { kind: 'item' as const, tokenId: TOKEN_ID, quantity: 1n },
    };

    it('paints the ring row once and leaves the walked twin out of the history list', () => {
        const { root } = paint(
            idlePubkey({
                fetch: { kind: 'empty' },
                panel: 'activity',
                events: [seen],
                history: { rows: [walkedTwin, older], pagesRead: 1, done: true },
            }),
        );
        expect([...root.querySelectorAll('[data-role="events"] li')]).toHaveLength(1);
        const walked = [...root.querySelectorAll('[data-role="history"] li')];
        expect(walked).toHaveLength(1);
        expect(root.textContent!.split('ab'.repeat(32)).length - 1, 'the txid appears once').toBe(1);
        expect(walked[0]!.textContent).toContain('cd'.repeat(32));
    });

    it('paints the walked row once the ring no longer holds it', () => {
        const { root } = paint(
            idlePubkey({
                fetch: { kind: 'empty' },
                panel: 'activity',
                events: [],
                history: { rows: [walkedTwin, older], pagesRead: 1, done: true },
            }),
        );
        expect([...root.querySelectorAll('[data-role="history"] li')]).toHaveLength(2);
    });
});

describe('the-payers-address-is-offered-as-a-citation', () => {
    /**
     * The Activity panel is public and this app has no seller session, so a
     * control on a row is a control every visitor gets. This one copies twenty
     * bytes and does nothing else: no href, no amount, no wallet.
     */
    const payment = (over: Partial<StallEvent> = {}): StallEvent => ({
        txid: 'ef'.repeat(32),
        kind: 'payment',
        status: { kind: 'finalized', avalanche: false },
        sats: 25_000_000n,
        payment: { kind: 'item' as const, tokenId: TOKEN_ID, quantity: 1n },
        ...over,
    });
    const panel = (event: StallEvent) =>
        paint(idlePubkey({ fetch: { kind: 'empty' }, panel: 'activity', events: [event] }));

    it('copies the address and links nowhere', () => {
        const { root } = panel(payment({ payerAddress: ADDR }));
        const value = root.querySelector('[data-role="payer-address"]');
        expect(value?.textContent).toBe(ADDR);
        const control = root.querySelector('[data-role="payer-copy"]') as HTMLElement;
        expect(control, 'the citation is offered').not.toBeNull();
        expect(control.tagName).toBe('BUTTON');
        expect(control.getAttribute('href'), 'a citation opens nothing').toBeNull();
        // Nothing on this row may read as a destination the payer chose.
        expect(root.textContent).toContain(copy.EVENT_PAYER_NOTE);
        expect(root.textContent?.toLowerCase()).not.toContain('refund');
    });

    it('offers nothing when the payment named no single address', () => {
        const { root } = panel(payment());
        expect(root.querySelector('[data-role="payer-address"]')).toBeNull();
        expect(root.querySelector('[data-role="payer-copy"]')).toBeNull();
        expect(root.textContent).not.toContain(copy.EVENT_PAYER_NOTE);
    });
});

describe('the-price-lede-does-not-say-buyers-cannot-see-the-quote', () => {
    /**
     * The lede under the price field was written before the pay rail shipped,
     * when nothing public painted the figure, and it kept saying so after
     * `DESC_TWO_PRICES` on the same form began saying the opposite. A seller
     * signs a permanent record under the sentence beside the field, so that
     * sentence may not describe a round that is over. Pinned by absence: the
     * words that were false, not whichever replaced them.
     */
    it('carries no claim that buyers do not see the figure', () => {
        const { root } = paint(
            idlePubkey({
                fetch: { kind: 'offers', offers: [OFFER] },
                tokens: new Map([[TOKEN_ID, BEANS]]),
                overlay: { kind: 'describe' },
            }),
        );
        expect(root.textContent).toContain(copy.DESC_TWO_PRICES);
        expect(root.textContent).not.toMatch(/does not show it to buyers/i);
        expect(copy.DESC_PRICE_LEDE).not.toMatch(/this round/i);
    });
});

describe('a-quotes-count-is-a-number-only-when-every-record-is-a-row', () => {
    /**
     * A label's number is a claim about the seller. Three ways a record in
     * `view.prices` fails to become a row, and none of them is "the seller
     * quoted nothing": the walk has not answered yet (a failure screen paints
     * before its facts land), the code is a unit this page does not paint, or
     * the token is a kind `isPriceable` refuses. Each used to print `Quotes ·
     * 0` — the first one under `QUOTES_NONE` as the first sentence a scanned
     * link met — which is the empty-versus-unreachable collapse on a count.
     */
    const NFT: TokenMeta = {
        ...BEANS,
        tokenId: 'ee'.repeat(32),
        tokenType: { protocol: 'SLP', type: 'SLP_TOKEN_TYPE_NFT1_CHILD' },
    };

    it('prints no number and no "nothing quoted" while the walk is still out', () => {
        const { root } = paint(railView({ shopTab: 'quotes', prices: undefined }));
        expect(railTab(root, 'quotes')!.textContent).toBe(copy.SHOP_TAB_QUOTES);
        expect(root.querySelector('[data-role="quotes-none"]')).toBeNull();
        expect(root.querySelector('[data-role="quotes-reading"]')?.textContent).toBe(
            copy.QUOTES_READING,
        );
    });

    it('withholds the number when a quote is in a unit this page does not paint', () => {
        const { root } = paint(
            railView({
                shopTab: 'quotes',
                prices: new Map([
                    [TOKEN_ID, QUOTE_USD],
                    ['ee'.repeat(32), { code: 'zzz', exponent: 2, amount: 500n }],
                ]),
            }),
        );
        expect(railTab(root, 'quotes')!.textContent).toBe(copy.SHOP_TAB_QUOTES);
        expect(root.querySelector('[data-role="pay-unreadable"]')?.textContent).toBe(
            copy.quotedUnreadable(1),
        );
        expect(root.querySelector('[data-role="quotes-none"]')).toBeNull();
    });

    it('withholds the number when a quote sits on a kind this page refuses', () => {
        const { root } = paint(
            railView({
                shopTab: 'quotes',
                tokens: new Map([
                    [TOKEN_ID, BEANS],
                    [NFT.tokenId, NFT],
                ]),
                prices: new Map([
                    [TOKEN_ID, QUOTE_USD],
                    [NFT.tokenId, QUOTE_USD],
                ]),
            }),
        );
        expect(railTab(root, 'quotes')!.textContent).toBe(copy.SHOP_TAB_QUOTES);
        expect(root.querySelector('[data-role="pay-unreadable"]')?.textContent).toBe(
            copy.quotedUnreadable(1),
        );
        expect(root.querySelectorAll('[data-role="pay-row"]')).toHaveLength(1);
    });

    it('still says zero for a walk that finished and found no quote', () => {
        const { root } = paint(railView({ shopTab: 'quotes', prices: new Map() }));
        expect(railTab(root, 'quotes')!.textContent).toBe(
            copy.shopTabLabel(copy.SHOP_TAB_QUOTES, 0),
        );
        expect(root.querySelector('[data-role="quotes-none"]')).not.toBeNull();
    });
});

describe('a-pay-control-has-no-destination-to-copy', () => {
    /**
     * An anchor carrying the composed URL could be middle-clicked, opened from
     * the context menu or dragged to the address bar — none of which reaches
     * the press-time valve — so after the rate aged the wallet was handed the
     * stale amount by every road but the one guarded. A button holds no
     * destination: the URL lives in the sheet, is rewritten by every refresh,
     * and reaches a wallet only through a press the valve has seen.
     */
    const sheet = () =>
        paint(payView({ overlay: { kind: 'pay', tokenId: TOKEN_ID }, payRate: PAY_RATE }));

    it('carries no anchor with an amount, and opens the figure on screen once', () => {
        const { root } = sheet();
        const pay = root.querySelector('[data-role="pay"]') as HTMLElement;
        for (const link of pay.querySelectorAll('a[href]')) {
            expect((link as HTMLAnchorElement).href).not.toContain('amount=');
        }
        for (const role of ['pay-cashtab', 'pay-wallet']) {
            expect(root.querySelector(`[data-role="${role}"]`)?.tagName).toBe('BUTTON');
        }
        // Typed first, so a URL captured when the control was armed fails here.
        (
            root.querySelector('[data-role="pay-quantity-edit"]') as HTMLElement
        ).dispatchEvent(new MouseEvent('click', { bubbles: true }));
        const field = root.querySelector('[data-role="pay-quantity"]') as HTMLInputElement;
        field.value = '3';
        field.dispatchEvent(new Event('input'));
        const sats = satsForQuote(QUOTE_USD, 3n, PAY_RATE.rate)!;
        const open = vi.spyOn(window, 'open').mockImplementation(() => null);
        (root.querySelector('[data-role="pay-cashtab"]') as HTMLElement).dispatchEvent(
            new MouseEvent('click', { bubbles: true, cancelable: true }),
        );
        expect(open).toHaveBeenCalledOnce();
        const [url, target, features] = open.mock.calls[0]!;
        expect(String(url)).toBe(cashtabPayUrl(ADDR, sats, encodePaymentMemoHex(TOKEN_ID, 3n)!));
        expect(String(url)).toContain(`amount=${formatXecUngrouped(sats)}`);
        expect(target).toBe('_blank');
        expect(String(features)).toContain('noopener');
        open.mockRestore();
    });
});

describe('a-stale-rate-never-reaches-a-wallet', () => {
    /**
     * The timer path: the rate ages under an open sheet, the code is already
     * taken away, and a press must open nothing until a fresh rate has been
     * fetched and the figure repainted.
     */
    it('opens nothing on a press over an aged rate', async () => {
        const stale = { rate: scaleRate(0.00002)!, atMs: Date.now() - 300_000 };
        const root = mountedRoot();
        const h = {
            ...handlers(),
            onPayRate: vi.fn(async () => ({ rate: stale.rate, atMs: Date.now() })),
        };
        renderStall(
            root,
            payView({ overlay: { kind: 'pay', tokenId: TOKEN_ID }, payRate: stale }),
            h,
        );
        const open = vi.spyOn(window, 'open').mockImplementation(() => null);
        for (const role of ['pay-cashtab', 'pay-wallet']) {
            (root.querySelector(`[data-role="${role}"]`) as HTMLElement).dispatchEvent(
                new MouseEvent('click', { bubbles: true, cancelable: true }),
            );
        }
        expect(open).not.toHaveBeenCalled();
        await new Promise((resolve) => setTimeout(resolve, 0));
        expect(root.querySelector('[data-role="pay-valve"]')?.textContent).toBe(
            copy.PAY_RATE_REFRESHED,
        );
        open.mockRestore();
    });
});

describe('the-pay-sheet-says-a-payment-is-final', () => {
    /**
     * Escrow and delivery were said; that the money cannot come back was not.
     * One `fine` line below the amount card — the card keeps its one sentence
     * — and no refund verb anywhere on the sheet, because this page composes
     * no refund and must not read as if it could.
     */
    it('carries the line and no refund verb', () => {
        const { root } = paint(
            payView({ overlay: { kind: 'pay', tokenId: TOKEN_ID }, payRate: PAY_RATE }),
        );
        const line = root.querySelector('[data-role="pay-final"]');
        expect(line?.textContent).toBe(copy.PAY_NOTE_FINAL);
        expect(line?.closest('.pay-amt'), 'outside the amount card').toBeNull();
        const text = (root.querySelector('[data-role="pay"]') as HTMLElement).textContent!;
        expect(text.toLowerCase()).not.toContain('refund');
    });
});

describe('an-xec-quote-mounts-no-tolerance-line', () => {
    /**
     * A tolerance is a shortfall against a rate, and an xec quote has no rate.
     * The record may still carry the byte — it is carried whatever the code —
     * so "the seller has not stated a tolerance" was a sentence the record
     * contradicted. Nothing is mounted: not the figure, not its absence.
     */
    it('mounts the node for usd and not for xec', () => {
        const usd = paint(
            payView({ overlay: { kind: 'pay', tokenId: TOKEN_ID }, payRate: PAY_RATE }),
        ).root;
        expect(usd.querySelector('[data-role="pay-tolerance"]')?.textContent).toBe(
            copy.PAY_TOLERANCE_NONE,
        );
        const xec = paint(
            payView({
                overlay: { kind: 'pay', tokenId: TOKEN_ID },
                prices: new Map([
                    [TOKEN_ID, { code: 'xec', exponent: 2, amount: 500_000n, tolerancePct: 5 }],
                ]),
            }),
        ).root;
        expect(xec.querySelector('[data-role="pay-tolerance"]')).toBeNull();
        expect(xec.textContent).not.toContain(copy.PAY_TOLERANCE_NONE);
    });
});

describe('a-quote-is-refused-at-the-hex-not-in-css', () => {
    /**
     * `.hidden` on the price field is CSS; the record is the hex. The one
     * guard between a hidden field's value and the encoder is a single
     * expression, and the state is reachable: a token with no quote opens as
     * `unknown`, the seller types, the genesis answers `not-attributed`, and
     * the in-place refresh keeps the typed value in the field it just hid.
     */
    const PRICE_999 = '0d027573640200000000000003e7';

    it('drops a typed figure from the record the moment the genesis says not ours', async () => {
        let answer: (a: { attribution: 'not-attributed' }) => void = () => {};
        const pending = new Promise<{ attribution: 'not-attributed' }>((resolve) => {
            answer = resolve;
        });
        const root = document.createElement('div');
        const h = { ...handlers(), onLookupToken: vi.fn(() => pending) };
        renderStall(
            root,
            quoteView({ overlay: { kind: 'describe' }, prices: undefined, genesis: undefined }),
            h,
        );
        expect(h.onLookupToken).toHaveBeenCalledWith(TOKEN_ID);
        expect(describeField(root, 'describe-price-field').hidden).toBe(false);
        const amount = describeField(root, 'describe-price') as HTMLInputElement;
        amount.value = '9.99';
        amount.dispatchEvent(new Event('input'));
        expect(describeField(root, 'describe-hex').textContent).toContain(PRICE_999);

        answer({ attribution: 'not-attributed' });
        await new Promise((resolve) => setTimeout(resolve, 0));
        expect(describeField(root, 'describe-price-field').hidden).toBe(true);
        expect(amount.value, 'the field still holds what was typed').toBe('9.99');
        expect(describeField(root, 'describe-hex').textContent).not.toContain(PRICE_999);
        expect(describeField(root, 'describe-hex').textContent).not.toContain('0d02757364');
    });
});

describe('a-price-field-hidden-and-shown-again-keeps-the-published-quote', () => {
    /**
     * A quoted-but-unlisted token opens with no metadata, so it is not
     * priceable and the field is hidden while the published figure rides the
     * record as a carried price. When the metadata lands the field is shown
     * and becomes the source of truth — so whatever it holds at that moment
     * is what a publish restates, and an empty field there would delete a
     * permanent `0x02` as a side effect of the seller fixing a typo.
     */
    const PRICE_500 = '0d027573640200000000000001f4';

    it('shows the published figure in the field once the token becomes priceable', async () => {
        let answer: (a: { meta: TokenMeta; attribution: 'attributed' }) => void = () => {};
        const pending = new Promise<{ meta: TokenMeta; attribution: 'attributed' }>(
            (resolve) => {
                answer = resolve;
            },
        );
        const root = document.createElement('div');
        const h = { ...handlers(), onLookupToken: vi.fn(() => pending) };
        renderStall(
            root,
            quoteView({ overlay: { kind: 'describe' }, tokens: new Map(), genesis: undefined }),
            h,
        );
        expect(describeField(root, 'describe-price-field').hidden).toBe(true);
        expect(describeField(root, 'describe-hex').textContent, 'carried').toContain(PRICE_500);

        answer({ meta: BEANS, attribution: 'attributed' });
        await new Promise((resolve) => setTimeout(resolve, 0));
        expect(describeField(root, 'describe-price-field').hidden).toBe(false);
        expect((describeField(root, 'describe-price') as HTMLInputElement).value).toBe('5.00');
        expect(describeField(root, 'describe-hex').textContent, 'restated').toContain(PRICE_500);
    });
});

describe('a-painted-qr-encodes-the-same-bip21-as-the-link', () => {
    /**
     * Three sheets paint a code a phone wallet scans, and until now each was
     * asserted to exist and nothing more. One string is read off the screen
     * — the record hex the sheet itself painted — and the code and both
     * links are proved against it, so an error in which arguments the sheet
     * chose cannot pass by being repeated in the test.
     */
    const pathOf = (root: HTMLElement, role: string): string | null =>
        root.querySelector(`[data-role="${role}"] path`)?.getAttribute('d') ?? null;

    it('name sheet: the code is the hex the sheet painted, and so are both links', () => {
        const { root } = paint(
            idlePubkey({ overlay: { kind: 'publish-name' }, stallName: 'Riverside Goods' }),
        );
        const hex = root.querySelector('[data-role="publish-hex"]')!.textContent!.trim();
        expect(hex.length).toBeGreaterThan(8);
        expect(pathOf(root, 'publish-qr')).toBe(qrPathOf(publishBip21(ADDR, hex)!));
        expect((root.querySelector('[data-role="publish-cashtab"]') as HTMLAnchorElement).href).toBe(
            cashtabPublishUrl(ADDR, hex),
        );
        expect((root.querySelector('[data-role="publish-pay"]') as HTMLAnchorElement).href).toBe(
            payECashPublishUrl(ADDR, hex),
        );
    });

    it('describe sheet: the same, over the token record', () => {
        const { root } = paint(
            idlePubkey({
                fetch: { kind: 'offers', offers: [OFFER] },
                tokens: new Map([[TOKEN_ID, BEANS]]),
                overlay: { kind: 'describe' },
                descriptions: new Map([[TOKEN_ID, 'Existing words']]),
            }),
        );
        const hex = root.querySelector('[data-role="describe-hex"]')!.textContent!.trim();
        expect(hex.length).toBeGreaterThan(8);
        expect(pathOf(root, 'describe-qr')).toBe(qrPathOf(publishBip21(ADDR, hex)!));
        expect((root.querySelector('[data-role="describe-cashtab"]') as HTMLAnchorElement).href).toBe(
            cashtabPublishUrl(ADDR, hex),
        );
        expect((root.querySelector('[data-role="describe-pay"]') as HTMLAnchorElement).href).toBe(
            payECashPublishUrl(ADDR, hex),
        );
    });

    it('pay sheet: the code carries the figure the wallet is handed', () => {
        const { root } = paint(
            payView({ overlay: { kind: 'pay', tokenId: TOKEN_ID }, payRate: PAY_RATE }),
        );
        const sats = satsForQuote(QUOTE_USD, 1n, PAY_RATE.rate)!;
        const memo = encodePaymentMemoHex(TOKEN_ID, 1n)!;
        expect(pathOf(root, 'pay-qr')).toBe(qrPathOf(payBip21(ADDR, sats, memo)!));
        const handed = pressForUrl(root, 'pay-cashtab')!;
        expect(handed).toContain(`amount=${formatXecUngrouped(sats)}`);
        expect(handed).toContain(memo);
    });
});

describe('a-long-genesis-name-is-cut-without-splitting-a-character', () => {
    /**
     * A genesis name has no wire cap, and `isLegibleText` is a screen, not a
     * length rule. The cut is by code points — `slice` splits a surrogate
     * pair — and it covers the ticker too, since a 300-character ticker
     * reaches the same rows; the ticker's duplicate check compares cut forms.
     */
    const id = 'ab'.repeat(32);
    const long = 'A'.repeat(TOKEN_NAME_MAX_CHARS - 1) + '😀' + 'B'.repeat(200);

    it('cuts the name at the ceiling and keeps the last character whole', () => {
        const tokens = new Map([[id, { ...BEANS, tokenId: id, name: long, ticker: 'T' }]]);
        const shown = tokenName(tokens, id);
        expect([...shown]).toHaveLength(TOKEN_NAME_MAX_CHARS);
        expect(shown.endsWith('😀')).toBe(true);
    });

    it('cuts the ticker the same way, and drops it when it equals the cut name', () => {
        const tokens = new Map([[id, { ...BEANS, tokenId: id, name: long, ticker: long }]]);
        expect(tokenTicker(tokens, id)).toBeUndefined();
        const other = new Map([[id, { ...BEANS, tokenId: id, name: 'Short', ticker: long }]]);
        expect([...tokenTicker(other, id)!]).toHaveLength(TOKEN_NAME_MAX_CHARS);
    });
});

/** FIRMA, by id (cashtab/src/constants/tokens.ts) — one of the four the owner withheld. */
const FIRMA_ID = '0387947fd575db4fb19a3e322f635dec37fd192b5941625b66bc4b2c3008cbf0';
const FIRMA_META: TokenMeta = {
    ...BEANS,
    tokenId: FIRMA_ID,
    name: 'Firma',
    ticker: 'FIRMA',
    tokenType: { protocol: 'ALP', type: 'ALP_TOKEN_TYPE_STANDARD' },
};
const FIRMA_OFFER: StallOffer = {
    ...OFFER,
    outpoint: { txid: 'fa'.repeat(32), outIdx: 0 },
    tokenId: FIRMA_ID,
};
/** A fresh id whose genesis *name* is one Cashtab refuses at creation. */
const LOOKALIKE_ID = 'fb'.repeat(32);
const LOOKALIKE_META: TokenMeta = { ...BEANS, tokenId: LOOKALIKE_ID, name: 'Firma', ticker: 'FRM' };

describe('a-withheld-listing-paints-no-row-and-takes-the-number-off-the-label', () => {
    /**
     * A withheld row is one this page chose not to paint — not one it could
     * not read. It leaves the shop, the label loses its number (a floor
     * printed as a count is a claim about the seller), and one line says
     * how many and why.
     */
    it('paints the other listing, no number, and the line', () => {
        const { root } = paint(
            offersView([OFFER, FIRMA_OFFER], new Map([[TOKEN_ID, BEANS], [FIRMA_ID, FIRMA_META]]), {
                shopTab: 'listings',
            }),
        );
        expect(root.querySelectorAll('.item')).toHaveLength(1);
        expect(root.textContent).not.toContain('Firma');
        expect(railTab(root, 'listings')!.textContent).toBe(copy.SHOP_TAB_LISTINGS);
        expect(root.textContent).not.toContain(copy.itemsForSale(1));
        expect(root.textContent).not.toContain(copy.itemsForSale(2));
        expect(root.querySelector('[data-role="withheld-note"]')?.textContent).toBe(
            copy.withheldListingsLine(1),
        );
        expect(root.textContent).toContain(copy.WITHHELD_WHY);
    });
});

describe('a-withheld-shop-does-not-say-zero-items-for-sale', () => {
    /**
     * A stall whose only listing is withheld is not an empty stall and not a
     * stall with zero items: the header and the rail say what happened.
     */
    it('says the listings are withheld, never zero and never empty', () => {
        const { root } = paint(
            offersView([FIRMA_OFFER], new Map([[FIRMA_ID, FIRMA_META]]), { shopTab: 'listings' }),
        );
        expect(root.querySelectorAll('.item')).toHaveLength(0);
        expect(root.textContent).toContain(copy.WITHHELD_ALL_LISTINGS);
        expect(root.textContent).not.toContain(copy.itemsForSale(0));
        expect(root.textContent).not.toContain(copy.EMPTY_SUB);
    });
});

describe('a-withheld-quote-paints-no-row-and-is-not-counted-as-unreadable', () => {
    /**
     * The quote rail counts records it could not read; a withheld record is
     * not one of those. The arithmetic (`prices.size − rows`) must subtract
     * the withheld explicitly or the line would call the seller's FIRMA
     * quote one this page failed to read.
     */
    it('drops the row, keeps the count honest, says why', () => {
        const { root } = paint(
            railView({
                shopTab: 'quotes',
                tokens: new Map([[TOKEN_ID, BEANS], [LOOKALIKE_ID, LOOKALIKE_META]]),
                prices: new Map([[TOKEN_ID, QUOTE_USD], [LOOKALIKE_ID, QUOTE_USD]]),
            }),
        );
        expect(root.querySelectorAll('[data-role="pay-row"]')).toHaveLength(1);
        expect(root.querySelector('[data-role="pay-unreadable"]')).toBeNull();
        expect(railTab(root, 'quotes')!.textContent).toBe(copy.SHOP_TAB_QUOTES);
        expect(root.querySelector('[data-role="withheld-note"]')?.textContent).toBe(
            copy.withheldQuotesLine(1),
        );
    });

    it('a stall whose only quote is withheld does not say it quoted nothing', () => {
        const { root } = paint(
            railView({
                shopTab: 'quotes',
                fetch: { kind: 'empty' },
                tokens: new Map([[LOOKALIKE_ID, LOOKALIKE_META]]),
                prices: new Map([[LOOKALIKE_ID, QUOTE_USD]]),
            }),
        );
        expect(root.querySelector('[data-role="quotes-none"]')).toBeNull();
        expect(root.textContent).toContain(copy.WITHHELD_ALL_QUOTES);
    });
});

describe('a-withheld-card-is-never-at-the-cursor', () => {
    /**
     * Every cursor site asks `broadcastCards`, so the list it answers is the
     * one place a withheld card has to be absent from: a cursor over a
     * longer list than the one painted names the wrong row.
     */
    it('leaves withheld tokens out of both rails of the card list', () => {
        const listings = broadcastCards(
            broadcastView({
                fetch: { kind: 'offers', offers: [OFFER, FIRMA_OFFER] },
                tokens: new Map([[TOKEN_ID, BEANS], [FIRMA_ID, FIRMA_META]]),
            }),
        );
        expect(listings.map((card) => card.tokenId)).toEqual([TOKEN_ID]);
        const quotes = broadcastCards(
            broadcastView({
                broadcast: { ...BROADCAST, cards: 'quotes', side: 'right', edge: 'bottom' },
                fetch: { kind: 'empty' },
                tokens: new Map([[TOKEN_ID, BEANS], [LOOKALIKE_ID, LOOKALIKE_META]]),
                prices: new Map([[TOKEN_ID, QUOTE_USD], [LOOKALIKE_ID, QUOTE_USD]]),
            }),
        );
        expect(quotes.map((card) => card.tokenId)).toEqual([TOKEN_ID]);
    });
});

describe('the-price-field-is-refused-on-a-withheld-token', () => {
    /**
     * The token stays in the picker: a seller who published words on one
     * keeps the words, the shelf and the removal road, because a record is
     * permanent and this page must not make it unreachable. Only the quote
     * is refused, with the reason where the field was.
     */
    it('keeps the token, hides the price field, and still writes the words', () => {
        const root = document.createElement('div');
        renderStall(
            root,
            quoteView({
                overlay: { kind: 'describe', tokenId: FIRMA_ID },
                fetch: { kind: 'offers', offers: [OFFER, FIRMA_OFFER] },
                tokens: new Map([[TOKEN_ID, BEANS], [FIRMA_ID, FIRMA_META]]),
                prices: undefined,
                genesis: new Map([[FIRMA_ID, 'attributed' as const]]),
            }),
            handlers(),
        );
        const picker = describeField(root, 'describe-token') as HTMLSelectElement;
        expect([...picker.options].map((o) => o.value)).toContain(FIRMA_ID);
        expect(picker.value).toBe(FIRMA_ID);
        expect(describeField(root, 'describe-price-field').hidden).toBe(true);
        const why = describeField(root, 'describe-price-why');
        expect(why.hidden).toBe(false);
        expect(why.textContent).toBe(copy.DESC_QUOTE_WITHHELD);
        const field = describeField(root, 'describe-text') as HTMLTextAreaElement;
        field.value = 'Not for sale here.';
        field.dispatchEvent(new Event('input'));
        expect(describeField(root, 'describe-hex').textContent).toBe(
            encodeDescriptionHex(FIRMA_ID, 'Not for sale here.'),
        );
    });
});

describe('the-pay-sheets-fine-print-is-folded', () => {
    /**
     * Seven sentences stood between the figure and the Pay control. The two
     * that bind the rail stay where they were — the no-escrow sentence inside
     * the amount card, the final line under the control — and the rest fold
     * under one summary, closed. A closed `<details>` is not `hidden` and
     * keeps its text, so this asserts the fold itself, not the words.
     */
    const sheet = (over: Partial<StallView> = {}) =>
        paint(payView({ overlay: { kind: 'pay', tokenId: TOKEN_ID }, payRate: PAY_RATE, ...over }));

    it('folds the memo, wallet, delivery and tolerance lines under one closed summary', () => {
        const { root } = sheet({ genesis: new Map([[TOKEN_ID, 'attributed' as const]]) });
        const fold = root.querySelector('[data-role="pay-how"]') as HTMLDetailsElement;
        expect(fold).not.toBeNull();
        expect(fold.tagName).toBe('DETAILS');
        expect(fold.open).toBe(false);
        expect(fold.querySelector('summary')!.textContent).toBe(copy.PAY_HOW_FOLD);
        for (const line of [copy.PAY_FINE_MEMO, copy.PAY_FINE_SOME_WALLETS, copy.PAY_FINE_DELIVERY]) {
            expect(fold.textContent, line).toContain(line);
        }
        expect(fold.querySelector('[data-role="pay-tolerance"]')).not.toBeNull();
        expect(fold.querySelector('[data-role="quote-minted"]')).not.toBeNull();
    });

    it('keeps the binding sentences and the borrowed-id warning out of the fold', () => {
        const { root } = sheet({
            genesis: new Map([[TOKEN_ID, 'not-attributed' as const]]),
            descriptions: new Map([[TOKEN_ID, 'Roasted weekly.']]),
        });
        for (const role of ['pay-final', 'quote-not-minted', 'pay-words', 'pay-cashtab']) {
            const node = root.querySelector(`[data-role="${role}"]`);
            expect(node, role).not.toBeNull();
            expect(node!.closest('details'), `${role} is not folded`).toBeNull();
        }
        expect(root.querySelector('.pay-amt')!.textContent).toContain(copy.PAY_NOTE_DIRECT);
    });
});

describe('nothing-stands-between-the-figure-and-the-pay-control', () => {
    /**
     * The fence is containment, not a word count: every direct child of the
     * sheet before the one holding the Pay control is one of the named
     * parts. A paragraph slipped in between goes red; a re-wording does not.
     */
    const ALLOWED = [
        '.sheet-head',
        '.pay-amt',
        '.pay-words',
        '.pay-qty',
        '[data-role="pay-valve"]',
        '.acts',
    ];

    it('fences the several-items sheet the same way: head, card, valve, then Pay', () => {
        const { root } = paint(
            payView({
                overlay: { kind: 'pay-several' },
                selectionOpen: true,
                selection: new Map([[TOKEN_ID, 2n]]),
                payRate: PAY_RATE,
            }),
        );
        const sheet = root.querySelector('[data-role="pay-several"]') as HTMLElement;
        const control = sheet.querySelector('[data-role="pay-cashtab"]') as HTMLElement;
        expect(control).not.toBeNull();
        const children = [...sheet.children];
        const holder = children.find((child) => child.contains(control))!;
        for (const child of children.slice(0, children.indexOf(holder) + 1)) {
            expect(ALLOWED.some((selector) => child.matches(selector)), child.className).toBe(true);
        }
    });

    it('lets only the head, the card, the words, the quantity and the valve precede Pay', () => {
        const { root } = paint(
            payView({ overlay: { kind: 'pay', tokenId: TOKEN_ID }, payRate: PAY_RATE }),
        );
        const sheet = root.querySelector('[data-role="pay"]') as HTMLElement;
        const control = sheet.querySelector('[data-role="pay-cashtab"]') as HTMLElement;
        const children = [...sheet.children];
        const holder = children.find((child) => child.contains(control));
        expect(holder, 'the control is inside a direct child of the sheet').toBeDefined();
        const before = children.slice(0, children.indexOf(holder!) + 1);
        expect(before.length).toBeGreaterThan(2);
        for (const child of before) {
            expect(
                ALLOWED.some((selector) => child.matches(selector)),
                `${child.tagName.toLowerCase()}.${[...child.classList].join('.')} stands before Pay`,
            ).toBe(true);
        }
    });
});

describe('a-pay-sheet-says-it-is-asking-before-it-says-no-answer', () => {
    /**
     * The sheet opens before the feeds answer, and for up to eight seconds it
     * used to print "CoinGecko did not answer" — a failure asserted before it
     * happened, on the money screen (audit 2026-09-08, F3). "Asking" is its
     * own flag on the view, never a member of the answer type.
     */
    it('paints the asking line while the flag is up, and the no-answer line once it is down', () => {
        const asking = paint(
            payView({ overlay: { kind: 'pay', tokenId: TOKEN_ID }, payRate: undefined, payRateAsking: true }),
        ).root.querySelector('[data-role="pay"]') as HTMLElement;
        expect(asking.textContent).toContain(copy.PAY_RATE_ASKING);
        expect(asking.textContent).not.toContain(copy.PAY_NO_RATE_WHY);
        const answered = paint(
            payView({ overlay: { kind: 'pay', tokenId: TOKEN_ID }, payRate: undefined, payRateAsking: false }),
        ).root.querySelector('[data-role="pay"]') as HTMLElement;
        expect(answered.textContent).toContain(copy.PAY_NO_RATE_WHY);
        expect(answered.textContent).not.toContain(copy.PAY_RATE_ASKING);
    });

    it('says nothing of the kind on an XEC quote, which asks no feed', () => {
        const { root } = paint(
            payView({
                overlay: { kind: 'pay', tokenId: TOKEN_ID },
                prices: new Map([[TOKEN_ID, { code: 'xec', exponent: 2, amount: 500_000n }]]),
                payRateAsking: true,
            }),
        );
        const sheet = root.querySelector('[data-role="pay"]') as HTMLElement;
        expect(sheet.textContent).not.toContain(copy.PAY_RATE_ASKING);
        expect(sheet.textContent).not.toContain(copy.PAY_NO_RATE_WHY);
    });
});

describe('an-implausible-rate-is-said-and-never-called-no-answer', () => {
    /**
     * Two facts, two sentences. A feed that did not answer and a feed that
     * answered with a rate this page refuses to turn into an amount are
     * different things, and "CoinGecko did not answer" said about the second
     * is the empty-versus-unreachable collapse on the money path. The window
     * lives in the domain (`isPlausibleRate`, in the feed's own scaled unit);
     * `app.ts` applies it and writes `payRateWhy` onto the view; the sheet
     * paints the sentence for the fact it was handed, on the mount path and
     * on the press path alike (owner decision D9(a), 2026-09-07).
     */
    it('paints the refusal on the card, no link and no code', () => {
        const { root } = paint(
            payView({
                overlay: { kind: 'pay', tokenId: TOKEN_ID },
                payRate: undefined,
                payRateWhy: 'implausible',
            }),
        );
        const sheet = root.querySelector('[data-role="pay"]') as HTMLElement;
        expect(sheet.textContent).toContain(copy.PAY_RATE_IMPLAUSIBLE_WHY);
        expect(sheet.textContent).not.toContain(copy.PAY_NO_RATE_WHY);
        // A control with no destination is not a control: the role comes
        // off with the destination (CLAUDE §8), so absent or hidden both pass.
        const control = sheet.querySelector('[data-role="pay-cashtab"]') as HTMLElement | null;
        expect(control === null || control.hidden).toBe(true);
        expect(sheet.querySelector('svg.qr')).toBeNull();
    });

    it('a press whose refetch is refused says so on the valve, and opens nothing', async () => {
        const stale = { rate: scaleRate(0.00002)!, atMs: Date.now() - 300_000 };
        const root = mountedRoot();
        const h = {
            ...handlers(),
            onPayRate: vi.fn(async () => ({ why: 'implausible' as const })),
        };
        renderStall(
            root,
            payView({ overlay: { kind: 'pay', tokenId: TOKEN_ID }, payRate: stale }),
            h,
        );
        const open = vi.spyOn(window, 'open').mockImplementation(() => null);
        const control = root.querySelector('[data-role="pay-cashtab"]') as HTMLElement;
        control.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
        await new Promise((resolve) => setTimeout(resolve, 0));
        expect(open).not.toHaveBeenCalled();
        expect(h.onPayRate).toHaveBeenCalledTimes(1);
        // No figure, so no Pay; the refresh control stays
        // (`a-sheet-with-no-rate-offers-a-way-to-ask-again`): the refused
        // answer's own line, its first clause (no Pay to press again) —
        // still never the no-answer one.
        expect(root.querySelector('[data-role="pay-valve"]')?.textContent).toBe(copy.PAY_RATE_IMPLAUSIBLE_NO_PAY);
        expect(root.querySelector('[data-role="pay-valve"]')?.textContent).not.toBe(copy.PAY_RATE_UNAVAILABLE_NO_PAY);
        const sheet = root.querySelector('[data-role="pay"]') as HTMLElement;
        expect(sheet.textContent).toContain(copy.PAY_RATE_IMPLAUSIBLE_WHY);
        expect(sheet.textContent).not.toContain(copy.PAY_NO_RATE_WHY);
        open.mockRestore();
    });
});

describe('every-rate-refusal-has-its-own-sentence', () => {
    /**
     * The sheet reads two lookup tables, one per union, and the compiler
     * holds each table to its union — a new member cannot ship without a
     * sentence. Ternaries with an `else` let `disagree` fall through to
     * "CoinGecko did not answer", the exact collapse D9(a) shipped to fix.
     */
    it('keeps every sentence distinct and non-empty', () => {
        const whys = Object.values(copy.PAY_RATE_WHY_TEXT);
        const valves = Object.values(copy.PAY_VALVE_TEXT);
        expect(Object.keys(copy.PAY_RATE_WHY_TEXT).sort()).toEqual(['implausible', 'no-answer']);
        expect(Object.keys(copy.PAY_VALVE_TEXT).sort()).toEqual(
            ['disagree', 'implausible', 'moved', 'refreshed', 'unavailable'],
        );
        for (const list of [whys, valves]) {
            expect(new Set(list).size).toBe(list.length);
            for (const sentence of list) expect(sentence.length).toBeGreaterThan(0);
        }
    });
});

describe('a-disagreeing-check-is-said-and-the-figure-stands', () => {
    /**
     * The second feed can only speak: a disagreement is a valve sentence and
     * the figure restated on the control — the moved-rate shape — never a
     * refusal. The rate line names both feeds; the press still opens, on the
     * first feed's figure, because the buyer decides with the fact in view.
     */
    it('paints the valve, names both feeds, restates the figure, and opens on press', () => {
        const rate = { rate: PAY_RATE.rate, atMs: Date.now(), check: 'disagree' as const };
        const { root } = paint(payView({ overlay: { kind: 'pay', tokenId: TOKEN_ID }, payRate: rate }));
        const sats = satsForQuote(QUOTE_USD, 1n, rate.rate)!;
        expect(root.querySelector('[data-role="pay-valve"]')?.textContent).toBe(copy.PAY_RATE_DISAGREE);
        const line = root.querySelector('[data-role="rate"]')?.textContent ?? '';
        expect(line).toContain(copy.RATE_SOURCE_PRIMARY);
        expect(line).toContain(copy.RATE_SOURCE_CHECK);
        expect(root.querySelector('[data-role="pay-cashtab"]')?.textContent).toBe(
            copy.payFigure(formatXec(sats)),
        );
        expect(root.querySelector('[data-role="pay"] [data-role="price"]')?.textContent).toBe(formatXec(sats));
        const open = vi.spyOn(window, 'open').mockImplementation(() => null);
        (root.querySelector('[data-role="pay-cashtab"]') as HTMLElement).dispatchEvent(
            new MouseEvent('click', { bubbles: true, cancelable: true }),
        );
        expect(open).toHaveBeenCalledOnce();
        open.mockRestore();
    });

    it('an unchecked figure names one feed and no valve', () => {
        const { root } = paint(
            payView({ overlay: { kind: 'pay', tokenId: TOKEN_ID }, payRate: { ...PAY_RATE, check: 'none' } }),
        );
        const line = root.querySelector('[data-role="rate"]')?.textContent ?? '';
        expect(line).toContain(copy.RATE_SOURCE_PRIMARY);
        expect(line).not.toContain(copy.RATE_SOURCE_CHECK);
        expect((root.querySelector('[data-role="pay-valve"]') as HTMLElement).hidden).toBe(true);
        // A fixture that says nothing about the check reads the same way.
        const { root: bare } = paint(payView({ overlay: { kind: 'pay', tokenId: TOKEN_ID }, payRate: PAY_RATE }));
        expect(bare.querySelector('[data-role="rate"]')?.textContent).toBe(line);
    });

    it('a refresh that disagrees does not say no fresh price', async () => {
        const root = mountedRoot();
        const h = {
            ...handlers(),
            onPayRate: vi.fn(async () => ({ rate: PAY_RATE.rate, atMs: Date.now(), check: 'disagree' as const })),
        };
        renderStall(root, payView({ overlay: { kind: 'pay', tokenId: TOKEN_ID }, payRate: PAY_RATE }), h);
        (root.querySelector('[data-role="pay-refresh"]') as HTMLElement).dispatchEvent(
            new MouseEvent('click', { bubbles: true }),
        );
        await new Promise((resolve) => setTimeout(resolve, 0));
        expect(root.querySelector('[data-role="pay-valve"]')?.textContent).toBe(copy.PAY_RATE_DISAGREE);
    });
});

describe('the-coingecko-figure-names-coingecko-on-its-own-line', () => {
    /**
     * Owner, 2026-09-23: CoinGecko is named beside every figure it priced,
     * on that figure's own line — the name, no link, no logo, and no line
     * pushed down for it. The pay sheet, "Pay several" and the touch wall's
     * plate already say it inside the rate line they carry; the listing
     * face's fiat glance says it in a sibling span of the figure's own row,
     * because `[data-role="fiat"]` holds the figure and nothing else.
     * happy-dom lays nothing out, so "its own line" is asserted here as
     * structure — one node, or two siblings in one inline row — and the
     * layout probe measures the row on every look.
     */
    const cited = (surface: Element): void => {
        const line = surface.querySelector('[data-role="rate"]');
        expect(line, 'the surface paints its rate line').not.toBeNull();
        // Between the rate and the time, on the line that carries the rate.
        expect(line!.textContent).toContain(` · ${copy.RATE_SOURCE_PRIMARY} · `);
        // Said once on the surface: no second line of its own anywhere.
        expect(surface.textContent!.split(copy.RATE_SOURCE_PRIMARY)).toHaveLength(2);
        // Text only.
        expect(surface.querySelector('a[href*="coingecko" i], img[src*="coingecko" i]')).toBeNull();
    };

    it('the pay sheet says it inside the rate line', () => {
        const { root } = paint(payView({ overlay: { kind: 'pay', tokenId: TOKEN_ID }, payRate: PAY_RATE }));
        cited(root.querySelector('[data-role="pay"]')!);
    });

    it('"Pay several" says it inside the rate line', () => {
        const { root } = paint(
            payView({
                overlay: { kind: 'pay-several' },
                selectionOpen: true,
                selection: new Map([[TOKEN_ID, 2n]]),
                payRate: PAY_RATE,
            }),
        );
        cited(root.querySelector('[data-role="pay-several"]')!);
    });

    it('the touch wall’s plate says it inside the rate line', () => {
        const { root } = paint({
            ...idlePubkey({
                fetch: { kind: 'offers', offers: [OFFER] },
                prices: new Map([[TOKEN_ID, QUOTE_USD]]),
                selection: new Map([[TOKEN_ID, 2n]]),
            }),
            wallWidth: true,
            window: { show: 'quotes', mode: 'browse', payCode: true, turn: 'none', touch: true },
            windowPaying: {
                sats: 52_500_000n,
                uri: `${ADDR}?amount=525000.00`,
                selection: new Map([[TOKEN_ID, 2n]]),
                prices: new Map([[TOKEN_ID, QUOTE_USD]]),
                names: new Map([[TOKEN_ID, 'Roasted Beans']]),
                borrowed: new Set<string>(),
                unit: 'usd',
                rate: { ...PAY_RATE },
                atMs: Date.now(),
            },
        } as unknown as StallView);
        cited(root.querySelector('[data-role="window-paying"]')!);
    });

    const glance = (over: Partial<StallView> = {}) =>
        idlePubkey({
            fetch: { kind: 'offers', offers: [OFFER] },
            tokens: new Map([[TOKEN_ID, BEANS]]),
            overlay: { kind: 'item', tokenId: TOKEN_ID, rail: 'listings' },
            fiatCode: 'usd',
            fiatRate: scaleRate(0.00003),
            ...over,
        });

    it('the listing face’s glance says it beside the figure, never inside it', () => {
        const { root } = paint(glance());
        const fiat = root.querySelector('[data-role="fiat"]') as HTMLElement;
        const source = root.querySelector('[data-role="fiat-source"]') as HTMLElement;
        expect(fiat.textContent, 'the figure node holds the figure alone').toBe('$0.04');
        expect(source.textContent).toBe(copy.FIAT_SOURCE);
        expect(copy.FIAT_SOURCE).toContain(copy.RATE_SOURCE_PRIMARY);
        expect(fiat.contains(source)).toBe(false);
        // One row, the two in reading order: "$0.04 · CoinGecko".
        expect(source.parentElement).toBe(fiat.parentElement);
        expect(fiat.nextElementSibling).toBe(source);
        const row = fiat.parentElement!;
        expect(row.tagName, 'an inline row, not a block of its own').toBe('SPAN');
        expect(row.children).toHaveLength(2);
        expect(row.textContent).toBe(`$0.04${copy.FIAT_SOURCE}`);
        // Inside the fold that carries the glance, and said nowhere else.
        expect(row.closest('[data-role="item-how"]')).not.toBeNull();
        expect(root.textContent!.split(copy.RATE_SOURCE_PRIMARY)).toHaveLength(2);
        expect(root.querySelector('a[href*="coingecko" i], img[src*="coingecko" i]')).toBeNull();
    });

    it('leaves with the fiat line', () => {
        for (const over of [{ fiatRate: undefined }, { fiatCode: undefined }, { fiatCode: 'xyz' }]) {
            const { root } = paint(glance(over));
            expect(root.querySelector('[data-role="fiat"]'), JSON.stringify(over)).toBeNull();
            expect(root.querySelector('[data-role="fiat-source"]'), JSON.stringify(over)).toBeNull();
            expect(root.textContent, JSON.stringify(over)).not.toContain(copy.RATE_SOURCE_PRIMARY);
        }
    });
});

describe('an-xec-quote-says-nothing-about-a-price-source', () => {
    /**
     * No rate is involved in an XEC quote (`PAY_XEC_QUOTE_NOTE`), so no feed
     * is named and no disagreement can be said there — even when a fixture
     * carries a check, as `an-xec-quote-mounts-no-tolerance-line` already
     * guards the tolerance.
     */
    it('mounts no rate line and no valve for a staged disagreement', () => {
        const { root } = paint(
            payView({
                overlay: { kind: 'pay', tokenId: TOKEN_ID },
                prices: new Map([[TOKEN_ID, { code: 'xec', exponent: 2, amount: 500_000n }]]),
                payRate: { ...PAY_RATE, check: 'disagree' },
            }),
        );
        const sheet = root.querySelector('[data-role="pay"]') as HTMLElement;
        expect(sheet.textContent).not.toContain(copy.RATE_SOURCE_PRIMARY);
        expect(sheet.textContent).not.toContain(copy.RATE_SOURCE_CHECK);
        expect(sheet.textContent).not.toContain(copy.PAY_RATE_DISAGREE);
        expect((sheet.querySelector('[data-role="pay-valve"]') as HTMLElement).hidden).toBe(true);
    });
});

describe('a-moved-rate-on-the-view-paints-the-moved-state', () => {
    /**
     * The valve's outcome rides the view so a fixture can stage what only a
     * press produces: the moved line in the rate row and a Pay control that
     * restates the figure it will open — composed from the same satoshis as
     * the figure and both URLs.
     */
    it('restates the figure on the control and says the price moved', () => {
        const { root } = paint(
            payView({
                overlay: { kind: 'pay', tokenId: TOKEN_ID },
                payRate: PAY_RATE,
                payRateOutcome: 'moved',
            }),
        );
        const sats = satsForQuote(QUOTE_USD, 1n, PAY_RATE.rate)!;
        expect(root.querySelector('[data-role="pay-valve"]')?.textContent).toBe(copy.PAY_RATE_MOVED);
        expect(root.querySelector('[data-role="pay-cashtab"]')?.textContent).toBe(
            copy.payFigure(formatXec(sats)),
        );
        expect(pressForUrl(root, 'pay-cashtab')).toContain(`amount=${formatXecUngrouped(sats)}`);
    });
});

/** The item face: the expander raised to a surface of its own, one per token and rail. */
const listingFace = (over: Partial<StallView> = {}) =>
    paint(
        offersView([OFFER], new Map([[TOKEN_ID, BEANS]]), {
            overlay: { kind: 'item', tokenId: TOKEN_ID, rail: 'listings' },
            fiatCode: 'usd',
            fiatRate: scaleRate(0.00003),
            ...over,
        }),
    );

describe('the-item-face-carries-one-button-and-both-handoff-lines', () => {
    /**
     * A listing's face: name, `from` and the figure, stock, one control, and
     * the two handoff sentences — two different truths, decided once and not
     * reopened. Everything else the row used to carry folds. The face never
     * composes a BIP21: its one control is the token page.
     */
    it('paints the figure with from, the stock, one control and both sentences', () => {
        const { root } = listingFace();
        const face = root.querySelector('[data-role="item-face"]') as HTMLElement;
        expect(face, 'the face mounted').not.toBeNull();
        expect(face.querySelector('[data-role="price"]')?.textContent).toBe('1,200');
        expect(face.querySelector('[data-role="item-stock"]')).not.toBeNull();
        const controls = [...face.querySelectorAll('a.buy, button.buy')].filter(
            (node) => node.closest('details') === null,
        );
        expect(controls).toHaveLength(1);
        expect(controls[0]!.textContent).toBe(copy.OPEN_IN_CASHTAB);
        for (const line of [copy.HANDOFF_MAY_PRESELECT, copy.HANDOFF_PRICE_IS_NOT_THE_ROW]) {
            const node = [...face.querySelectorAll('.note')].find((n) => n.textContent === line);
            expect(node, line).toBeDefined();
            expect(node!.closest('details'), `${line} is not folded`).toBeNull();
        }
        expect(face.querySelector('[data-role="item-back"]')?.textContent).toBe(
            copy.ITEM_BACK_LISTINGS,
        );
        expect(root.querySelector('[data-role="shop-tabs"]'), 'no rows behind the face').toBeNull();
    });

    it('folds the glance lines, the covenant rows and the token facts', () => {
        const { root } = listingFace();
        const fold = root.querySelector('[data-role="item-how"]') as HTMLDetailsElement;
        expect(fold.tagName).toBe('DETAILS');
        expect(fold.open).toBe(false);
        expect(fold.querySelector('[data-role="rate"]')).not.toBeNull();
        expect(fold.querySelector('[data-role="fiat"]')).not.toBeNull();
        expect(fold.querySelector('.row.big dd')).not.toBeNull();
        expect(fold.textContent).toContain(copy.HANDOFF_FINE_PRINT);
    });
});

describe('the-shop-row-carries-no-glance-lines', () => {
    /**
     * A row is icon · name · label · from + figure. The rate, the fiat glance
     * and "lowest of N" moved to the face, where the fold explains them. The
     * label says which rail the row is on.
     */
    it('paints from and the figure, a rail label, and no rate or fiat', () => {
        const { root } = paint(
            offersView([OFFER], new Map([[TOKEN_ID, BEANS]]), {
                fiatCode: 'usd',
                fiatRate: scaleRate(0.00003),
            }),
        );
        const row = root.querySelector('.item') as HTMLElement;
        expect(row.querySelector('[data-role="price"]')?.textContent).toBe('1,200');
        expect(row.querySelector('[data-role="rate"]')).toBeNull();
        expect(row.querySelector('[data-role="fiat"]')).toBeNull();
        expect(row.querySelector('.item-lots')).toBeNull();
        expect(row.querySelector('[data-role="rail-label"]')?.textContent).toBe(copy.ROW_LABEL_AGORA);
    });
});

describe('an-item-face-is-keyed-by-token-and-rail', () => {
    /**
     * A partial fill re-creates the remainder as a new UTXO. A face keyed by
     * outpoint would close under the reader the moment a stranger took part
     * of the cheapest offer; keyed by token and rail it stays.
     */
    it('survives the cheapest offer being replaced by its remainder', () => {
        const remainder: StallOffer = {
            ...OFFER,
            outpoint: { txid: 'ee'.repeat(32), outIdx: 0 },
            atoms: OFFER.atoms - 1n,
        };
        const { root } = paint(
            offersView([remainder], new Map([[TOKEN_ID, BEANS]]), {
                overlay: { kind: 'item', tokenId: TOKEN_ID, rail: 'listings' },
            }),
        );
        expect(root.querySelector('[data-role="item-face"]')).not.toBeNull();
    });

    it('a quote face is the other rail, titled by the token with Pay as its control', () => {
        const { root } = paint(
            railView({
                overlay: { kind: 'item', tokenId: TOKEN_ID, rail: 'quotes' },
                descriptions: new Map([[TOKEN_ID, 'Roasted weekly, shipped rolled']]),
                genesis: new Map([[TOKEN_ID, 'not-attributed' as const]]),
            }),
        );
        const face = root.querySelector('[data-role="item-face"]') as HTMLElement;
        expect(face.querySelector('[data-role="seller-price"]')).not.toBeNull();
        expect(face.querySelector('[data-role="price"]'), 'no converted figure on a quote face').toBeNull();
        expect(face.querySelector('[data-role="pay-open"]')).not.toBeNull();
        expect(face.querySelector('[data-role="quote-not-minted"]')).not.toBeNull();
        expect(face.querySelector('[data-role="quote-not-minted"]')!.closest('details')).toBeNull();
        expect(face.textContent).toContain(copy.QUOTE_PAID_DIRECT);
        expect(face.querySelector('[data-role="item-back"]')?.textContent).toBe(copy.ITEM_BACK_QUOTES);
        expect(face.querySelectorAll('a[href*="amount="]'), 'the face composes no BIP21').toHaveLength(0);
    });
});

describe('the-mount-table-has-two-predicates', () => {
    /**
     * One table says, per overlay kind, whether it mounts and whether an
     * unsolicited paint waits for it. The item face mounts and never holds
     * the paint: nothing on it is typed, and a listing's figure is the
     * chain's. Two lists kept in step by hand is how an overlay that mounts
     * nothing stops a stall updating for good.
     */
    it('mounts the item face and lets the live paint through it', () => {
        const view = offersView([OFFER], new Map([[TOKEN_ID, BEANS]]), {
            overlay: { kind: 'item', tokenId: TOKEN_ID, rail: 'listings' },
        });
        expect(overlayMounts(view)).toBe(true);
        expect(holdsLivePaint(view)).toBe(false);
        expect(paint(view).root.querySelector('[data-role="item-face"]')).not.toBeNull();
    });

    it('keeps the four sheets holding the paint, and idle holding nothing', () => {
        for (const overlay of [
            { kind: 'publish-name' } as const,
            { kind: 'describe' } as const,
            { kind: 'pay', tokenId: TOKEN_ID } as const,
            { kind: 'pay-several' } as const,
        ]) {
            const view = offersView([OFFER], new Map([[TOKEN_ID, BEANS]]), { overlay });
            expect(overlayMounts(view), overlay.kind).toBe(true);
            expect(holdsLivePaint(view), overlay.kind).toBe(true);
        }
        const idle = offersView([OFFER], new Map([[TOKEN_ID, BEANS]]));
        expect(overlayMounts(idle)).toBe(false);
        expect(holdsLivePaint(idle)).toBe(false);
    });

    it('mounts the stream and embed sheets and lets the live paint through them', () => {
        for (const [kind, role] of [
            ['stream', 'stream-sheet'],
            ['embed', 'embed-sheet'],
        ] as const) {
            const view = offersView([OFFER], new Map([[TOKEN_ID, BEANS]]), { overlay: { kind } });
            expect(overlayMounts(view), kind).toBe(true);
            expect(holdsLivePaint(view), kind).toBe(false);
            expect(paint(view).root.querySelector(`[data-role="${role}"]`), kind).not.toBeNull();
        }
    });

    it('mounts nothing on a broadcast, whatever the kind', () => {
        const view = offersView([OFFER], new Map([[TOKEN_ID, BEANS]]), {
            overlay: { kind: 'item', tokenId: TOKEN_ID, rail: 'listings' },
            broadcast: BROADCAST,
        });
        expect(overlayMounts(view)).toBe(false);
        expect(holdsLivePaint(view)).toBe(false);
    });
});

describe('the-quotes-row-keeps-pay-straight-to-the-sheet', () => {
    /**
     * The face is opened from the row's name; the row's Pay control still
     * opens the pay sheet in one press. No press is added to the money path.
     */
    it('presses Pay on the row and opens the sheet, not the face', () => {
        const h = { ...handlers(), onOpenPay: vi.fn(), onOpenItem: vi.fn() };
        const root = document.createElement('div');
        renderStall(root, railView({ shopTab: 'quotes' }), h);
        (root.querySelector('[data-role="pay-open"]') as HTMLButtonElement).click();
        expect(h.onOpenPay).toHaveBeenCalledWith(TOKEN_ID);
        expect(h.onOpenItem).not.toHaveBeenCalled();
        (root.querySelector('[data-role="pay-row"] [data-role="item-open"]') as HTMLButtonElement).click();
        expect(h.onOpenItem).toHaveBeenCalledWith(TOKEN_ID, 'quotes');
    });
});

/*
 * An address that never spent is the first screen a new seller sees. It is a
 * checklist with the stuck step marked, one control for that step, a retry,
 * and the fact that the page is watching — no timing promised, no link to
 * share, because the link would open this screen.
 */
describe('the-first-stall-checklist-marks-the-stuck-step', () => {
    const waiting = (): StallView => ({
        route: { kind: 'unresolvable', address: ADDR },
        overlay: { kind: 'idle' },
        address: ADDR,
        tokens: new Map(),
        pasted: true,
    });

    it('paints three steps with the first marked current, the two controls and the watching line', () => {
        const { root } = paint(waiting());
        expect(root.textContent).toContain(copy.FIRST_STALL_HEADER);
        expect(root.textContent).toContain(copy.FIRST_STALL_SUB);
        expect(root.textContent).toContain(ADDR);
        const list = root.querySelector('[data-role="first-stall"]') as HTMLElement;
        expect(list).not.toBeNull();
        const steps = [...list.querySelectorAll('ol.steps > li')];
        expect(steps).toHaveLength(3);
        copy.FIRST_STALL_STEPS.forEach((row, i) => {
            expect(steps[i]!.textContent).toContain(row.step);
            expect(steps[i]!.textContent).toContain(row.status);
        });
        expect(steps[0]!.getAttribute('aria-current')).toBe('step');
        expect(steps[1]!.getAttribute('aria-current')).toBeNull();
        expect(steps[2]!.getAttribute('aria-current')).toBeNull();
        const acts = list.querySelector('[data-role="first-stall-acts"]') as HTMLElement;
        expect(acts.querySelector('[data-role="list-in-cashtab"]')).not.toBeNull();
        expect(acts.querySelector('[data-role="retry"]')?.textContent).toBe(copy.CHECK_AGAIN);
        expect(list.textContent).toContain(copy.FIRST_STALL_WATCHING);
        expect(root.textContent).not.toContain('Nothing to read from this address');
        expect(root.textContent).not.toContain('never sent');
    });

    it('the-first-stall-screen-shares-nothing', () => {
        const { root } = paint(waiting());
        expect(root.querySelector('[data-role="copy-link"]')).toBeNull();
        expect(root.querySelector('svg.qr')).toBeNull();
        expect(root.querySelector('[data-role="poster"]')).toBeNull();
        expect(root.textContent).not.toContain(copy.COPY_LINK);
    });

    /**
     * The third step said the link would appear when the stall resolves, and
     * nothing appears: `stallFooter` mounts the share control only where there
     * is no Studio (`hasStudio` is `route.kind === 'pubkey'`), which is exactly
     * the screen this step is waiting for. So the step names the place instead
     * of promising an arrival. The **whole sentence** is pinned, not a
     * substring, because a substring lets the promise back in beside the place.
     */
    it('the-first-stall-checklist-names-where-the-link-is', () => {
        expect(copy.FIRST_STALL_STEPS[2].status).toBe(
            'In Studio → Share, once the stall resolves',
        );
        const { root } = paint(waiting());
        const steps = [...root.querySelectorAll('[data-role="first-stall"] ol.steps > li')];
        expect(steps[2]!.textContent).toContain(copy.FIRST_STALL_STEPS[2].status);
    });
});

/*
 * The name sheet: name, tagline, the "Publishes:" line and the sentence that
 * refused a field stand before the sign controls, and nothing else does. A
 * containment fence over the sheet's own children, proved red by planting a
 * paragraph in the form.
 */
describe('nothing-stands-between-the-name-and-the-sign-control', () => {
    it('allows the head, then a form of name · tagline · summary · invalid · same-look, then the sign condition, then the controls', () => {
        const { root } = paint(
            offersView([OFFER], undefined, { overlay: { kind: 'publish-name' } }),
        );
        const sheet = root.querySelector('[data-role="publish"]') as HTMLElement;
        const before: Element[] = [];
        for (const child of sheet.children) {
            if (child.querySelector('[data-role="publish-cashtab"]') !== null) {
                break;
            }
            before.push(child);
        }
        expect(before.map((node) => node.className)).toEqual(['sheet-head', 'paste', 'fine']);
        // The one line allowed between the form and the controls is the sign
        // condition, by name — a second `fine` line here fails the equality.
        expect(before[2]!.getAttribute('data-role')).toBe('publish-must-sign');
        const form = before[1]!;
        // `publish-name` where `stall-name` used to be: the field gained a
        // role in round 12 so the draft that survives a close can find it,
        // and the fence reads a role before it falls back to an input name.
        // Same node, same place, named rather than guessed at.
        const allowed = new Set(['publish-name', 'publish-tagline', 'publish-summary', 'publish-invalid', 'publish-same-look']);
        for (const child of form.children) {
            const key =
                child.getAttribute('data-role') ??
                child.querySelector('[data-role]')?.getAttribute('data-role') ??
                child.querySelector('input')?.name;
            expect(allowed.has(key ?? ''), `unexpected node before the sign control: ${child.outerHTML.slice(0, 80)}`).toBe(true);
        }
        // The pay.e.cash road never folds; the fold comes after both controls.
        const pay = sheet.querySelector('[data-role="publish-pay"]')!;
        expect(pay.closest('details')).toBeNull();
        const more = sheet.querySelector('details[data-role="publish-more"]') as HTMLDetailsElement;
        expect(pay.compareDocumentPosition(more) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });
});

describe('the-sign-condition-stands-above-both-sign-controls', () => {
    /**
     * `PUBLISH_MUST_SIGN` is the one condition that decides whether a publish
     * lands at all, and the failure is silent: a record signed by any other
     * wallet never becomes this stall's. It sat under the closed "More" fold
     * below the name sheet's controls, and last on the describe sheet. It is
     * one named `fine` line directly above the controls on both, never folded
     * and said once — and the describe sheet gains the same containment fence
     * the name sheet has (owner, 2026-09-07, D2).
     */
    const beforeControls = (control: Element): Element[] => {
        const sheet = control.closest('.sheet') as HTMLElement;
        const before: Element[] = [];
        for (const child of sheet.children) {
            if (child.contains(control)) {
                break;
            }
            before.push(child);
        }
        return before;
    };
    const occurrences = (text: string, needle: string): number =>
        text.split(needle).length - 1;

    it('name sheet: head · form · the sign condition · controls, said once', () => {
        const { root } = paint(
            offersView([OFFER], undefined, { overlay: { kind: 'publish-name' } }),
        );
        const control = root.querySelector('[data-role="publish-cashtab"]')!;
        const before = beforeControls(control);
        expect(before.map((node) => node.className)).toEqual(['sheet-head', 'paste', 'fine']);
        const line = before[2]!;
        expect(line.getAttribute('data-role')).toBe('publish-must-sign');
        expect(line.textContent).toBe(copy.PUBLISH_MUST_SIGN);
        expect(line.closest('details')).toBeNull();
        expect(occurrences(control.closest('.sheet')!.textContent ?? '', copy.PUBLISH_MUST_SIGN)).toBe(1);
    });

    it('describe sheet: head · picker · form · the sign condition · controls, said once', () => {
        const { root } = paint(
            offersView([OFFER], new Map([[TOKEN_ID, BEANS]]), { overlay: { kind: 'describe' } }),
        );
        const control = root.querySelector('[data-role="describe-cashtab"]')!;
        const before = beforeControls(control);
        expect(before.map((node) => node.className)).toEqual(['sheet-head', 'paste', 'paste', 'fine']);
        const line = before[3]!;
        expect(line.getAttribute('data-role')).toBe('describe-must-sign');
        expect(line.textContent).toBe(copy.PUBLISH_MUST_SIGN);
        expect(line.closest('details')).toBeNull();
        expect(occurrences(control.closest('.sheet')!.textContent ?? '', copy.PUBLISH_MUST_SIGN)).toBe(1);
    });
});

describe('the-name-sheets-more-is-a-fold', () => {
    it('folds the look, the announcement, the decorations, the meter and the record bytes, closed', () => {
        const { root } = paint(
            offersView([OFFER], undefined, { overlay: { kind: 'publish-name' }, stallName: 'Riverside Goods' }),
        );
        const more = root.querySelector('details[data-role="publish-more"]') as HTMLDetailsElement;
        expect(more).not.toBeNull();
        expect(more.open).toBe(false);
        expect(more.querySelector('summary')?.textContent).toBe(copy.SHEET_MORE);
        for (const sel of ['[data-role="theme-picker"]', '[data-role="publish-announcement"]', '[data-role="decor"]', '.meter', '[data-role="publish-hex-fold"]', '[data-role="publish-qr-fold"]']) {
            expect(more.querySelector(sel), `${sel} is inside More`).not.toBeNull();
        }
        for (const sel of ['[data-role="publish-pay"]', '[data-role="publish-summary"]', '[data-role="publish-invalid"]']) {
            expect(root.querySelector(sel)?.closest('details'), `${sel} never folds`).toBeNull();
        }
        // Folded controls still write the record: the look picker is live.
        (more.querySelector('[data-role="look-2"]') as HTMLButtonElement).click();
        expect(root.querySelector('[data-role="publish-summary"]')?.textContent).toContain('Neo');
    });
});

describe('the-describe-sheets-more-is-a-fold', () => {
    it('folds the shelf, the tolerance, the paste field, removal and the bytes, closed', () => {
        const { root } = paint(
            offersView([OFFER], new Map([[TOKEN_ID, BEANS]]), { overlay: { kind: 'describe' } }),
        );
        const more = root.querySelector('details[data-role="describe-more"]') as HTMLDetailsElement;
        expect(more).not.toBeNull();
        expect(more.open).toBe(false);
        for (const sel of ['[data-role="describe-shelf"]', '[data-role="describe-tolerance"]', '[data-role="describe-remove"]', '.meter', '[data-role="describe-hex-fold"]', '[data-role="describe-qr-fold"]']) {
            expect(more.querySelector(sel), `${sel} is inside More`).not.toBeNull();
        }
        // The way in for a token this stall minted but never listed never folds.
        for (const sel of ['[data-role="describe-paste"]', '[data-role="describe-paste-add"]', '[data-role="describe-pay"]', '[data-role="describe-cashtab"]', '[data-role="describe-summary"]', '[data-role="describe-invalid"]', '[data-role="describe-price"]', '[data-role="describe-text"]', '[data-role="describe-token"]']) {
            expect(root.querySelector(sel)?.closest('details'), `${sel} never folds`).toBeNull();
        }
        const pay = root.querySelector('[data-role="describe-pay"]')!;
        expect(pay.compareDocumentPosition(more) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });

    it('with nothing to pick, the paste field stands beside the note and outside any fold', () => {
        const { root } = paint(idlePubkey({ fetch: { kind: 'empty' }, overlay: { kind: 'describe' } }));
        const note = root.querySelector('[data-role="describe-no-tokens"]') as HTMLElement;
        expect(note).not.toBeNull();
        expect(note.hidden).toBe(false);
        const paste = root.querySelector('[data-role="describe-paste"]') as HTMLElement;
        expect(paste.closest('details')).toBeNull();
        expect(note.compareDocumentPosition(paste) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });

    it('every fold on a sheet carries a caret node, so a summary never reads as a dead heading', () => {
        for (const overlay of [{ kind: 'describe' as const }, { kind: 'publish-name' as const }]) {
            const { root } = paint(offersView([OFFER], new Map([[TOKEN_ID, BEANS]]), { overlay }));
            const folds = [...root.querySelectorAll('details.fold')];
            expect(folds.length).toBeGreaterThan(0);
            for (const fold of folds) {
                const summary = fold.firstElementChild as HTMLElement;
                expect(summary.tagName).toBe('SUMMARY');
                const caret = summary.querySelector('.fold-caret');
                expect(caret, `${fold.getAttribute('data-role')} has a caret`).not.toBeNull();
                expect(caret?.getAttribute('aria-hidden')).toBe('true');
                // No glyph: the summary's text is still exactly its title.
                expect(caret?.textContent).toBe('');
            }
        }
    });
});

/*
 * The never-spent address, seen by someone who did not paste it: a buyer
 * holding a link or a poster before the seller listed. Nothing on that
 * screen is theirs — no "your", no checklist, no control that lists a token.
 */
describe('a-shared-link-to-a-never-spent-address-is-not-your-first-stall', () => {
    it('paints a fact about the seller and a retry, and nothing addressed to the reader', () => {
        const { root, h } = paint({
            route: { kind: 'unresolvable', address: ADDR },
            overlay: { kind: 'idle' },
            address: ADDR,
            tokens: new Map(),
        });
        expect(root.textContent).toContain(copy.NEVER_SPENT_HEADER);
        expect(root.textContent).toContain(copy.NEVER_SPENT_VISITOR);
        expect(root.textContent).toContain(ADDR);
        expect(document.title).toBe(copy.NEVER_SPENT_HEADER);
        expect(root.textContent).not.toContain(copy.FIRST_STALL_HEADER);
        expect(root.querySelector('[data-role="first-stall"]')).toBeNull();
        expect(root.querySelector('[data-role="list-in-cashtab"]')).toBeNull();
        expect(root.textContent?.toLowerCase()).not.toContain('you pasted');
        expect(root.querySelector('[data-role="copy-link"]')).toBeNull();
        (root.querySelector('[data-role="retry"]') as HTMLButtonElement).click();
        expect(h.onRetry).toHaveBeenCalledTimes(1);
    });
});

/*
 * The face's fold rides the overlay: a live repaint rebuilds the face, and a
 * fold that shut itself under a reader is a regression the old expander
 * could not have. The summary carries a focus key for the same reason.
 */
describe('a-live-update-does-not-close-an-open-fold', () => {
    const face = (how: boolean | undefined) =>
        paint(
            offersView([OFFER], new Map([[TOKEN_ID, BEANS]]), {
                overlay: { kind: 'item', tokenId: TOKEN_ID, rail: 'listings', how },
            }),
        );

    it('paints the fold open when the view says so, closed otherwise, and reports a toggle', () => {
        const closed = face(undefined).root.querySelector('details[data-role="item-how"]') as HTMLDetailsElement;
        expect(closed.open).toBe(false);
        const { root, h } = face(true);
        const open = root.querySelector('details[data-role="item-how"]') as HTMLDetailsElement;
        expect(open.open).toBe(true);
        expect(open.querySelector('summary')?.getAttribute('data-focus-key')).toBe('item-how');
        open.open = false;
        open.dispatchEvent(new Event('toggle'));
        expect(h.onItemHow).toHaveBeenCalledWith(false);
    });
});

describe('a-face-pointer-opens-the-other-rails-face', () => {
    it('a listing face with a quote opens the quote face, never a tab switch', () => {
        const { root, h } = paint(
            offersView([OFFER], new Map([[TOKEN_ID, BEANS]]), {
                overlay: { kind: 'item', tokenId: TOKEN_ID, rail: 'listings' },
                prices: new Map([[TOKEN_ID, { code: 'usd', exponent: 2, amount: 500n }]]),
                descriptions: new Map([[TOKEN_ID, 'Whole bean']]),
            }),
        );
        const pointer = root.querySelector('[data-role="item-face"] [data-role="pay-pointer"]') as HTMLButtonElement;
        expect(pointer, 'the cross-link is on the face').not.toBeNull();
        pointer.click();
        expect(h.onOpenItem).toHaveBeenCalledWith(TOKEN_ID, 'quotes');
        expect(h.onSwitchShopTab).not.toHaveBeenCalled();
    });
});

describe('the-face-opens-with-focus-on-its-back-control', () => {
    it('lands a keyboard reader on the back control when a row press opens the face', () => {
        const root = document.createElement('div');
        document.body.append(root);
        try {
            const h = handlers();
            renderStall(root, offersView([OFFER], new Map([[TOKEN_ID, BEANS]])), h);
            const head = root.querySelector('button.item-head') as HTMLButtonElement;
            head.focus();
            expect(document.activeElement).toBe(head);
            renderStall(
                root,
                offersView([OFFER], new Map([[TOKEN_ID, BEANS]]), {
                    overlay: { kind: 'item', tokenId: TOKEN_ID, rail: 'listings' },
                }),
                h,
            );
            expect(document.activeElement).toBe(root.querySelector('[data-role="item-back"]'));
            // A repaint while the face is up keeps whatever the reader was on.
            (root.querySelector('summary[data-focus-key="item-how"]') as HTMLElement).focus();
            renderStall(
                root,
                offersView([OFFER], new Map([[TOKEN_ID, BEANS]]), {
                    overlay: { kind: 'item', tokenId: TOKEN_ID, rail: 'listings' },
                }),
                h,
            );
            expect(document.activeElement?.getAttribute('data-focus-key')).toBe('item-how');
            expect(root.querySelector('button.item-head')).toBeNull();
        } finally {
            root.remove();
        }
    });

    it('a row makes no popup claim', () => {
        const { root } = paint(offersView([OFFER], new Map([[TOKEN_ID, BEANS]])));
        expect(root.querySelector('button.item-head')?.getAttribute('aria-haspopup')).toBeNull();
    });
});

describe('the-two-prices-line-needs-a-price-field', () => {
    const sheet = (genesis: Map<string, GenesisAttribution>) =>
        paint(
            offersView([OFFER], new Map([[TOKEN_ID, BEANS]]), {
                overlay: { kind: 'describe', tokenId: TOKEN_ID },
                genesis,
            }),
        ).root;

    it('hides the line when the token is another wallet’s mint and no price can be written', () => {
        const root = sheet(new Map([[TOKEN_ID, 'not-attributed']]));
        expect((root.querySelector('[data-role="describe-price-field"]') as HTMLElement).hidden).toBe(true);
        expect((root.querySelector('[data-role="describe-two-prices"]') as HTMLElement).hidden).toBe(true);
    });

    it('shows it when this stall minted the token and lists it too', () => {
        const root = sheet(new Map([[TOKEN_ID, 'attributed']]));
        expect((root.querySelector('[data-role="describe-price-field"]') as HTMLElement).hidden).toBe(false);
        expect((root.querySelector('[data-role="describe-two-prices"]') as HTMLElement).hidden).toBe(false);
    });
});

/*
 * The general guide is a static page (§9). Three screens point at it with a
 * plain same-origin anchor: the door, the studio's items card and the
 * seller's first-stall checklist — each at the chapter that answers the
 * question asked there.
 */
describe('the-guide-is-linked-from-the-door-the-studio-and-the-first-stall', () => {
    it('carries one plain anchor per screen, at the right chapter', () => {
        const door = paint({ route: { kind: 'home' }, overlay: { kind: 'idle' }, tokens: new Map() }).root;
        const doorLink = door.querySelector('[data-role="door-guide-link"]') as HTMLAnchorElement;
        expect(doorLink.tagName).toBe('A');
        expect(doorLink.getAttribute('href')).toBe('/guide');
        expect(doorLink.textContent).toBe(copy.HOME_GUIDE_LINK);
        expect(doorLink.getAttribute('target')).toBeNull();

        const studio = paint(
            idlePubkey({ fetch: { kind: 'offers', offers: [OFFER] }, tokens: new Map([[TOKEN_ID, BEANS]]), panel: 'studio' }),
        ).root;
        const studioLink = studio.querySelector('[data-role="studio-guide-link"]') as HTMLAnchorElement;
        expect(studioLink.getAttribute('href')).toBe('/guide#quotes');
        expect(studioLink.closest('[data-role="studio-items-hint"]')).not.toBeNull();
        // In a line of the card's own words: the `.cashtab-link` dress, not the browser's blue.
        expect(studioLink.classList.contains('guide-link')).toBe(true);

        const first = paint({
            route: { kind: 'unresolvable', address: ADDR },
            overlay: { kind: 'idle' },
            address: ADDR,
            tokens: new Map(),
            pasted: true,
        }).root;
        const firstLink = first.querySelector('[data-role="first-stall-guide-link"]') as HTMLAnchorElement;
        expect(firstLink.getAttribute('href')).toBe('/guide#listings');
        expect(firstLink.closest('[data-role="first-stall"]')).not.toBeNull();
        expect(firstLink.classList.contains('guide-link')).toBe(true);
    });
});

describe('a-live-update-keeps-the-readers-place-on-the-shop', () => {
    /**
     * A reconnect, a book tick or the fiat answer repaints the whole tree,
     * and a scroll region rebuilt from scratch starts at the top: a visitor
     * who reopened the tab halfway down a shop or the studio was thrown to
     * the sign. The old scroller's offset is put back when the screen is the
     * same screen, and dropped when it is not — a face just opened or a tab
     * just pressed starts at its top.
     */
    const many = Array.from({ length: 24 }, (_, i) => ({
        ...OFFER,
        tokenId: (i + 10).toString(16).padStart(2, '0').repeat(32),
        outpoint: { txid: OUTPOINT.txid, outIdx: i },
    }));
    const shop = (over: Partial<StallView> = {}) => offersView(many, undefined, over);

    it('puts the offset back on a repaint of the same screen, and not on another', async () => {
        const root = document.createElement('div');
        document.body.append(root);
        try {
            const h = handlers();
            renderStall(root, shop(), h);
            root.querySelector<HTMLElement>('.stall-scroll')!.scrollTop = 300;
            renderStall(root, shop(), h);
            await Promise.resolve();
            expect(root.querySelector<HTMLElement>('.stall-scroll')!.scrollTop, 'same screen').toBe(300);

            renderStall(root, shop({ overlay: { kind: 'item', tokenId: many[3]!.tokenId, rail: 'listings' } }), h);
            await Promise.resolve();
            expect(root.querySelector<HTMLElement>('.stall-scroll')!.scrollTop, 'a face just opened').toBe(0);

            renderStall(root, shop({ panel: 'studio' }), h);
            root.querySelector<HTMLElement>('.stall-scroll')!.scrollTop = 120;
            renderStall(root, shop({ panel: 'studio' }), h);
            await Promise.resolve();
            expect(root.querySelector<HTMLElement>('.stall-scroll')!.scrollTop, 'the studio too').toBe(120);

            renderStall(root, shop({ panel: 'activity' }), h);
            await Promise.resolve();
            expect(root.querySelector<HTMLElement>('.stall-scroll')!.scrollTop, 'another panel').toBe(0);
        } finally {
            root.remove();
        }
    });
});

describe('a-token-this-wallet-can-still-mint-is-on-the-items-card', () => {
    it('lists a baton-held token with no listing, record or quote, beside the rest', () => {
        const MINTED = '44'.repeat(32);
        const { root } = paint(
            idlePubkey({
                fetch: { kind: 'offers', offers: [OFFER] },
                tokens: new Map([[TOKEN_ID, BEANS], [MINTED, { ...TEA, tokenId: MINTED }]]),
                mintedHere: new Set([MINTED]),
                panel: 'studio',
            }),
        );
        const rows = [...root.querySelectorAll('[data-role="studio-item"]')].map((r) => r.getAttribute('data-token-id'));
        expect(rows).toEqual([TOKEN_ID, MINTED]);
        expect(describableTokenIds(idlePubkey({ fetch: { kind: 'empty' }, mintedHere: new Set([MINTED]) }))).toEqual([MINTED]);
    });
});

/*
 * The item tag (2026-09-08). One quoted item on the poster sheet: a fifth
 * format offered only where there is an item to tag, an item picker, and a
 * print page that is the item's — the ink-on-white tile, the token's name
 * and ticker, the chip, the figure under the seller's own role, the words,
 * the code that opens this page at that item, the caption, the line about
 * what paying does and the snapshot line. The canvas draws the same link.
 */
function tagView(over: Partial<StallView> = {}): StallView {
    return offersView([OFFER], new Map([[TOKEN_ID, BEANS]]), {
        panel: 'studio',
        stallName: 'Riverside Goods',
        prices: new Map([[TOKEN_ID, QUOTE_USD]]),
        descriptions: new Map([[TOKEN_ID, 'Half kilo of beans, roasted on the day it ships']]),
        genesis: new Map([[TOKEN_ID, 'attributed' as const]]),
        ...over,
    });
}

function landingOf(tokenId: string): string {
    return `${location.origin}${location.pathname}?pay=${tokenId.slice(0, 12)}`;
}

describe('the-poster-sheet-offers-a-tag-per-quoted-item', () => {
    it('lists the tag only with a quote, picks the item, and the page and the canvas are that item', () => {
        const h = handlers();
        const root = document.createElement('div');
        document.body.append(root);
        window.history.pushState({}, '', `/s/${ADDR}`);
        try {
            drivePoster(root, tagView(), h);
            (root.querySelector('[data-role="open-poster"]') as HTMLButtonElement).click();
            const tagButton = root.querySelector('[data-role="poster-format-tag"]') as HTMLButtonElement;
            expect(tagButton, 'the tag is offered').not.toBeNull();
            tagButton.click();

            const dialog = root.querySelector('[role="dialog"]') as HTMLElement;
            expect(dialog.getAttribute('data-format')).toBe('tag');
            expect(
                root.querySelector('[data-role="poster-format-tag"]')?.getAttribute('aria-pressed'),
            ).toBe('true');
            const pick = root.querySelector('[data-role="poster-item"]') as HTMLSelectElement;
            expect(pick, 'the item picker').not.toBeNull();
            expect([...pick.options].map((o) => o.value)).toEqual([TOKEN_ID]);
            expect(pick.options[0]!.textContent).toBe('Roasted Beans');
            expect(root.querySelector('[data-role="tag-lede"]')?.textContent).toBe(copy.TAG_LEDE);

            const pages = root.querySelectorAll('.poster-page');
            expect(pages, 'one page, and it is the tag').toHaveLength(1);
            const page = pages[0] as HTMLElement;
            expect(page.classList.contains('poster-tag')).toBe(true);
            expect(page.querySelector('.tag-ic')).not.toBeNull();
            expect(page.querySelector('.tag-name')?.textContent).toBe('Roasted Beans');
            expect(page.querySelector('[data-role="seller-price"]')?.textContent).toBe(
                quoteFigure(QUOTE_USD),
            );
            expect(page.querySelector('.tag-words')?.textContent).toBe(
                'Half kilo of beans, roasted on the day it ships',
            );
            // The code and the link are the item's landing link, never the
            // stall's share link and never a payment URI.
            const landing = landingOf(TOKEN_ID);
            expect(page.querySelector('.poster-url')?.textContent).toBe(landing);
            expect(page.querySelector('.poster-url')?.textContent).not.toMatch(/^(ecash|bitcoincash):/);
            expect(page.querySelector('svg.poster-qr path')?.getAttribute('d')).toBe(
                qrSvg(landing, '').querySelector('path')!.getAttribute('d'),
            );
            const spec = lastDrawnPosterSpec()!;
            expect(spec.kind).toBe('tag');
            expect(spec.url).toBe(landing);
            expect(spec.matrix).toEqual(qrMatrix(landing));
            expect(spec.item?.figure).toBe(quoteFigure(QUOTE_USD));
            expect(spec.item?.name).toBe('Roasted Beans');
            // Both roads on screen: the page that prints and the PNG to save.
            expect(root.querySelector('[data-role="poster-save"]')).not.toBeNull();
            expect(root.querySelector('[data-role="poster-print"]')).not.toBeNull();

            pick.dispatchEvent(new Event('change'));
            expect(h.onChoosePosterItem).toHaveBeenCalledWith(TOKEN_ID);
        } finally {
            root.remove();
        }
    });

    it('offers no tag without a quote', () => {
        const h = handlers();
        const root = document.createElement('div');
        document.body.append(root);
        window.history.pushState({}, '', `/s/${ADDR}`);
        try {
            drivePoster(root, tagView({ prices: undefined }), h);
            (root.querySelector('[data-role="open-poster"]') as HTMLButtonElement).click();
            expect(
                [...root.querySelectorAll('[data-role="poster-formats"] .fmt')].map((b) =>
                    b.getAttribute('data-role')!.replace('poster-format-', ''),
                ),
            ).toEqual(['print', 'square', 'story', 'stream']);
        } finally {
            root.remove();
        }
    });
});

describe('a-tag-with-no-item-is-not-a-blank-page', () => {
    /**
     * The state may say `tag` after the quote it named was removed under it,
     * or on a stall that never quoted. Either is the stall poster — never a
     * throw (`renderStall` empties the root first), and never another item: a
     * tag for item B printed when the seller asked for A is paper.
     */
    const OTHER = 'ef'.repeat(32);

    it('a tag state over a stall with no quote paints the stall page as print', () => {
        window.history.pushState({}, '', `/s/${ADDR}`);
        const { root } = paint(
            tagView({ prices: undefined, overlay: { kind: 'poster', format: 'tag' } }),
        );
        expect(root.querySelector('[role="dialog"]')?.getAttribute('data-format')).toBe('print');
        expect(root.querySelector('[data-role="poster-format-print"]')?.getAttribute('aria-pressed')).toBe('true');
        expect(root.querySelector('.poster-tag')).toBeNull();
        expect(root.querySelector('.poster-page .poster-name')?.textContent).toBe('Riverside Goods');
        expect(root.querySelector('[data-role="poster-item"]')).toBeNull();
    });

    it('a named token that is no longer quoted is the stall page, never another item', () => {
        window.history.pushState({}, '', `/s/${ADDR}`);
        const { root } = paint(
            tagView({ overlay: { kind: 'poster', format: 'tag', tokenId: OTHER } }),
        );
        expect(root.querySelector('[role="dialog"]')?.getAttribute('data-format')).toBe('print');
        expect(root.querySelector('.poster-tag')).toBeNull();
        // Scoped to the poster: the studio's own rows may print a quote behind it.
        expect(root.querySelector('[data-role="poster"] [data-role="seller-price"]')).toBeNull();
    });

    it('an unnamed tag is the first quoted item, and a named one is that item', () => {
        window.history.pushState({}, '', `/s/${ADDR}`);
        const second = OTHER;
        const two = tagView({
            tokens: new Map([
                [TOKEN_ID, BEANS],
                [second, { ...BEANS, name: 'Green Tea', ticker: 'TEA' }],
            ]),
            prices: new Map([
                [TOKEN_ID, QUOTE_USD],
                [second, { code: 'xec', exponent: 2, amount: 500_000n }],
            ]),
            genesis: new Map([
                [TOKEN_ID, 'attributed' as const],
                [second, 'attributed' as const],
            ]),
        });
        const first = paint({ ...two, overlay: { kind: 'poster', format: 'tag' } });
        expect(first.root.querySelector('.tag-name')?.textContent).toBe('Roasted Beans');
        const named = paint({ ...two, overlay: { kind: 'poster', format: 'tag', tokenId: second } });
        expect(named.root.querySelector('.tag-name')?.textContent).toBe('Green Tea');
        expect(named.root.querySelector('.poster-url')?.textContent).toBe(landingOf(second));
        expect((named.root.querySelector('[data-role="poster-item"]') as HTMLSelectElement).value).toBe(second);
    });
});

describe('a-printed-tag-says-what-paying-it-does', () => {
    /**
     * PLAN § D rule 5: a quote card carries the quote, the chip, one line
     * about what paying it does, and a code that opens this page at that
     * item. Paper adds the snapshot line and carries no age: a relative time
     * evaluated once at print reads "3 days ago" for as long as the sticker
     * is on the jar.
     */
    it('carries the chip, the pay line, the caption and the snapshot line, and no age', () => {
        window.history.pushState({}, '', `/s/${ADDR}`);
        const { root } = paint(
            tagView({
                quoteTimes: new Map([[TOKEN_ID, 1_748_000_000]]),
                overlay: { kind: 'poster', format: 'tag', tokenId: TOKEN_ID },
            }),
        );
        const page = root.querySelector('.poster-tag') as HTMLElement;
        expect(page.querySelector('.tag-chip')?.textContent).toBe(copy.SELLER_QUOTE_CHIP);
        expect(page.querySelector('.tag-line')?.textContent).toBe(copy.BROADCAST_QUOTE_LINE);
        expect(page.querySelector('.poster-scan')?.textContent).toBe(copy.TAG_SCAN);
        expect(page.querySelector('.tag-snapshot')?.textContent).toBe(copy.TAG_SNAPSHOT);
        expect(page.querySelector('.tag-stall')?.textContent).toBe('Riverside Goods');
        expect(page.textContent).not.toMatch(/\bago\b/);
        expect(page.querySelector('[data-role="quote-age"]')).toBeNull();
        // Nothing derived: no rate node, no covenant price node.
        expect(page.querySelector('[data-role="rate"]')).toBeNull();
        expect(page.querySelector('[data-role="price"]')).toBeNull();
    });
});

describe('a-borrowed-token-tag-says-the-id-is-borrowed', () => {
    it('paints initials and the borrowed-id line for another wallet’s token, and neither for this stall’s own', () => {
        window.history.pushState({}, '', `/s/${ADDR}`);
        const borrowed = paint(
            tagView({
                genesis: new Map([[TOKEN_ID, 'not-attributed' as const]]),
                overlay: { kind: 'poster', format: 'tag', tokenId: TOKEN_ID },
            }),
        );
        const page = borrowed.root.querySelector('.poster-tag') as HTMLElement;
        expect(page.querySelector('.tag-borrowed')?.textContent).toBe(copy.QUOTE_NOT_MINTED_HERE);
        const tile = page.querySelector('.tag-ic') as HTMLElement;
        expect(tile.querySelector('img')).toBeNull();
        expect(tile.textContent).toBe('RB');
        expect(lastDrawnPosterSpec()?.item?.borrowed).toBe(true);

        const own = paint(tagView({ overlay: { kind: 'poster', format: 'tag', tokenId: TOKEN_ID } }));
        expect(own.root.querySelector('.tag-borrowed')).toBeNull();
        expect(lastDrawnPosterSpec()?.item?.borrowed).toBe(false);
    });
});

describe('the-tag-format-prints-one-page-and-it-is-the-tag', () => {
    it('mounts the tag page alone, in the printed order', () => {
        window.history.pushState({}, '', `/s/${ADDR}`);
        const { root } = paint(
            tagView({
                tokens: new Map([[TOKEN_ID, { ...BEANS, ticker: 'BEAN' }]]),
                genesis: new Map([[TOKEN_ID, 'not-attributed' as const]]),
                overlay: { kind: 'poster', format: 'tag', tokenId: TOKEN_ID },
            }),
        );
        const pages = root.querySelectorAll('.poster-page');
        expect(pages).toHaveLength(1);
        expect([...pages[0]!.children].map((n) => n.getAttribute('class'))).toEqual([
            'poster-rule',
            'poster-brand',
            'tag-ic',
            'tag-name',
            'tag-ticker',
            'tag-chip',
            'tag-figure',
            'tag-words',
            'tag-borrowed',
            'tag-stall',
            'qr poster-qr',
            'poster-scan',
            'tag-line',
            'tag-snapshot',
            'poster-url',
        ]);
    });
});

describe('the-tag-caption-says-the-code-opens-and-never-that-it-pays', () => {
    it('keeps the scan verb the other two codes use', () => {
        expect(copy.TAG_SCAN.startsWith('Scan to open')).toBe(true);
        expect(copy.TAG_SCAN.toLowerCase()).not.toContain('pay');
        expect(copy.TAG_SNAPSHOT).not.toMatch(/current quote|this page shows/i);
    });
});

describe('the-printed-tag-is-ink-on-white', () => {
    /**
     * The derived form of `the-print-poster-stays-black-on-white`: paint the
     * tag page, take every class its nodes actually wear, and refuse a theme
     * token as ink or ground in any block that styles one of them. A browser
     * prints background graphics off by default, so reversed-out letters on
     * a themed gradient print white on white. `.poster-rule` is the one
     * themed mark on the page, stated rather than waived.
     */
    it('styles every class on the page with literal ink and ground', () => {
        window.history.pushState({}, '', `/s/${ADDR}`);
        const { root } = paint(
            tagView({
                tokens: new Map([[TOKEN_ID, { ...BEANS, ticker: 'BEAN' }]]),
                genesis: new Map([[TOKEN_ID, 'not-attributed' as const]]),
                // A surcharge, so the audit covers the line's class too.
                prices: new Map([[TOKEN_ID, { ...QUOTE_USD, surchargePct: 5 }]]),
                overlay: { kind: 'poster', format: 'tag', tokenId: TOKEN_ID },
            }),
        );
        const page = root.querySelector('.poster-tag') as HTMLElement;
        const classes = new Set<string>();
        for (const node of [page, ...page.querySelectorAll('*')]) {
            for (const cls of node.classList) {
                classes.add(cls);
            }
        }
        classes.delete('poster-rule');
        expect(classes.size).toBeGreaterThan(10);
        const css = readFileSync(join(UI_DIR, 'stall.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
        const blocks = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)];
        const offenders: string[] = [];
        for (const cls of classes) {
            const token = new RegExp(`\\.${cls}(?![\\w-])`);
            let seen = 0;
            for (const [, selector, body] of blocks) {
                if (!token.test(selector!)) {
                    continue;
                }
                seen += 1;
                if (/(?:^|;)\s*(?:color|background[\w-]*)\s*:[^;]*var\(--s-/.test(body!)) {
                    offenders.push(`${selector!.trim()} { ${body!.trim()} }`);
                }
            }
            expect(seen, `a block styles .${cls}`).toBeGreaterThan(0);
        }
        expect(offenders).toEqual([]);
    });
});

describe('the-describe-sheet-offers-a-tag-only-over-an-unchanged-published-quote', () => {
    /**
     * The poster replaces the sheet, so the link is offered only when nothing
     * typed would be lost — judged as the record: the hex this sheet would
     * sign against the published record's. A preset pressed onto the value
     * the record already carries is not an edit; a word typed is.
     */
    const QUOTE_WITH_MARGIN = { code: 'usd', exponent: 2, amount: 500n, tolerancePct: 2 } as const;
    const sheet = (over: Partial<StallView> = {}) =>
        describeSheetOf({
            descriptions: new Map([[TOKEN_ID, 'Roasted weekly.']]),
            prices: new Map([[TOKEN_ID, QUOTE_WITH_MARGIN]]),
            genesis: new Map([[TOKEN_ID, 'attributed' as const]]),
            overlay: { kind: 'describe', tokenId: TOKEN_ID },
            ...over,
        });

    it('is on screen over the published record, outside every fold, and opens the tag on that token', () => {
        const { root, h } = sheet();
        const link = describeField(root, 'describe-tag') as HTMLButtonElement;
        expect(link.hidden).toBe(false);
        expect(link.textContent).toBe(copy.DESC_TAG_OPEN);
        expect(link.closest('details')).toBeNull();
        link.click();
        expect(h.onOpenPoster).toHaveBeenCalledWith('tag', TOKEN_ID, 'describe');
    });

    it('hides the moment a word is typed, and comes back when the words are restored', () => {
        const { root } = sheet();
        const field = describeField(root, 'describe-text') as HTMLTextAreaElement;
        field.value = 'Roasted weekly. Now with tea.';
        field.dispatchEvent(new Event('input'));
        expect(describeField(root, 'describe-tag').hidden).toBe(true);
        field.value = 'Roasted weekly.';
        field.dispatchEvent(new Event('input'));
        expect(describeField(root, 'describe-tag').hidden).toBe(false);
    });

    it('stays over the preset the record already carries, and hides under another', () => {
        const { root } = sheet();
        (describeField(root, 'describe-tolerance-2') as HTMLButtonElement).click();
        expect(describeField(root, 'describe-tag').hidden, 'the carried preset is not an edit').toBe(false);
        (describeField(root, 'describe-tolerance-5') as HTMLButtonElement).click();
        expect(describeField(root, 'describe-tag').hidden, 'another margin is').toBe(true);
    });

    it('hides in removal mode, over a token with no quote, and over a not-attributed quote it still shows', () => {
        const removing = sheet();
        (describeField(removing.root, 'describe-remove') as HTMLButtonElement).click();
        expect(describeField(removing.root, 'describe-tag').hidden).toBe(true);

        const unquoted = sheet({ prices: undefined });
        expect(describeField(unquoted.root, 'describe-tag').hidden).toBe(true);

        // A published quote on a borrowed token is still a quote this page
        // paints (the reader refuses nothing the seller signed), restated
        // verbatim by the carried price: the tag is offered.
        const borrowed = sheet({ genesis: new Map([[TOKEN_ID, 'not-attributed' as const]]) });
        expect(describeField(borrowed.root, 'describe-tag').hidden).toBe(false);
    });
});

describe('an-activity-row-wears-the-token-the-transaction-names', () => {
    /**
     * A description and a token move name a token in their own bytes, so the
     * row wears its picture. A payment's token is the payer's memo — a logo
     * is louder than the word "claim" beside it — so the picture paints only
     * where the seller's own record names that token, and letters otherwise.
     * Book and other rows name no token. The tile is data on the glance,
     * never a control.
     */
    const AT = 1_756_400_000_000;
    const OTHER = 'ef'.repeat(32);
    const rows = (over: Partial<StallView> = {}) =>
        paint(
            offersView([OFFER], new Map([[TOKEN_ID, BEANS]]), {
                panel: 'activity',
                events: [
                    { txid: 'a1'.repeat(32), kind: 'description', seenAtMs: AT, tokenId: TOKEN_ID, recordAuthority: 'stalls' },
                    { txid: 'a2'.repeat(32), kind: 'token-move', seenAtMs: AT - 1, tokenId: TOKEN_ID },
                    { txid: 'a3'.repeat(32), kind: 'payment', seenAtMs: AT - 2, sats: 25_000_000n, payment: { kind: 'item' as const, tokenId: TOKEN_ID, quantity: 1n } },
                    { txid: 'a4'.repeat(32), kind: 'payment', seenAtMs: AT - 3, sats: 25_000_000n, payment: { kind: 'item' as const, tokenId: OTHER } },
                    { txid: 'a5'.repeat(32), kind: 'book', seenAtMs: AT - 4, book: 'consumed' },
                    { txid: 'a6'.repeat(32), kind: 'settings', seenAtMs: AT - 5, recordAuthority: 'stalls' },
                ],
                ...over,
            }),
        ).root;

    it('paints the picture on a description and a token move, and on a claim only over a token the seller named', () => {
        const root = rows({ prices: new Map([[TOKEN_ID, QUOTE_USD]]) });
        const tiles = [...root.querySelectorAll('li.event')].map((row) =>
            row.querySelector<HTMLElement>('summary [data-role="event-icon"]'),
        );
        expect(tiles.map((t) => t?.getAttribute('data-token-id') ?? null)).toEqual([
            TOKEN_ID,
            TOKEN_ID,
            TOKEN_ID,
            null,
            null,
            null,
        ]);
        // The claim on a token nobody here named: a tile of letters, no picture.
        expect(tiles[3]).not.toBeNull();
        expect(tiles[3]!.textContent).toBe('');
        expect(tiles[3]!.querySelector('img')).toBeNull();
        expect(tiles[4]).toBeNull();
        expect(tiles[5]).toBeNull();
        expect(tiles[0]!.classList.contains('event-ic')).toBe(true);
        expect(tiles[0]!.textContent).toBe('RB');
        // Data, not a control.
        for (const tile of tiles) {
            expect(tile?.querySelector('button, a') ?? null).toBeNull();
        }
    });

    it('a claim on a token the seller never quoted or described wears letters even when the genesis is known', () => {
        const root = rows({ tokens: new Map([[TOKEN_ID, BEANS]]), prices: undefined });
        const claim = [...root.querySelectorAll('li.event')][2]!.querySelector<HTMLElement>('summary [data-role="event-icon"]')!;
        expect(claim.getAttribute('data-token-id')).toBeNull();
        expect(claim.textContent).toBe('RB');
        // And a description names it, so the seller's own record makes the picture allowed.
        const named = rows({ descriptions: new Map([[TOKEN_ID, 'Roasted weekly.']]) });
        const claimNamed = [...named.querySelectorAll('li.event')][2]!.querySelector<HTMLElement>('summary [data-role="event-icon"]')!;
        expect(claimNamed.getAttribute('data-token-id')).toBe(TOKEN_ID);
    });
});

describe('the-activity-notes-fold-under-one-press', () => {
    /**
     * Owner, 2026-09-08: the panel's four notes — what it is, the gap
     * warning, the empty line, the walk's lede — hide under one press, closed,
     * so the rows lead; the "watching since" line is gone, because each
     * row's fold already names the clock it is dated by. A closed `<details>`
     * keeps its text, so the fold is asserted as a fold and the four lines
     * as its descendants, with none of them outside it.
     */
    const AT = 1_756_400_000_000;
    const panelOf = (over: Partial<StallView>) =>
        paint(offersView([OFFER], undefined, { panel: 'activity', watchedSinceMs: AT, ...over })).root;
    const FOUR = () => [
        copy.STUDIO_ACTIVITY_NOTE,
        copy.ACTIVITY_GAPS,
        copy.ACTIVITY_QUIET,
        copy.ACTIVITY_HISTORY_LEDE,
    ];

    it('folds all four, closed, with a caret, and prints no watching-since line', () => {
        const root = panelOf({ activityGaps: 1, events: [] });
        const fold = root.querySelector('details[data-role="activity-about"]') as HTMLDetailsElement;
        expect(fold).not.toBeNull();
        expect(fold.open).toBe(false);
        expect(fold.querySelector('summary')?.textContent).toBe(copy.ACTIVITY_ABOUT_FOLD);
        expect(fold.querySelector('summary svg.fold-caret')).not.toBeNull();
        for (const line of FOUR()) {
            expect(fold.textContent, line).toContain(line);
        }
        const outside = [...root.querySelectorAll('main *')].filter(
            (node) => node.closest('details[data-role="activity-about"]') === null,
        );
        for (const line of FOUR()) {
            expect(outside.some((node) => node.childNodes.length === 1 && node.textContent === line), `${line} outside the fold`).toBe(false);
        }
        expect(root.textContent).not.toContain('Watching since');
        expect(root.querySelector('.activity-lede')).toBeNull();
        // The two sections still exist as two lists' homes.
        expect(root.querySelector('[data-role="activity-watching"]')).not.toBeNull();
        expect(root.querySelector('[data-role="activity-history"]')).not.toBeNull();
    });

    it('drops the gap and empty lines when there is no gap and there are rows', () => {
        const root = panelOf({
            events: [{ txid: 'ab'.repeat(32), kind: 'other', seenAtMs: AT }],
        });
        const fold = root.querySelector('details[data-role="activity-about"]')!;
        expect(fold.textContent).toContain(copy.STUDIO_ACTIVITY_NOTE);
        expect(fold.textContent).toContain(copy.ACTIVITY_HISTORY_LEDE);
        expect(fold.textContent).not.toContain(copy.ACTIVITY_GAPS);
        expect(fold.textContent).not.toContain(copy.ACTIVITY_QUIET);
        expect(root.querySelector('[data-role="activity-watching"] li.event')).not.toBeNull();
    });
});

describe('the-frame-follows-the-dynamic-viewport', () => {
    /**
     * On an iPhone `100%` of `html` is the initial containing block — the
     * viewport with the toolbars showing — while the visible area is taller
     * once they collapse: the frame ended a toolbar's height above the bottom
     * edge and the ground showed through as a band (owner, Chrome on iOS
     * after a resume, 2026-09-08). `100dvh` tracks the toolbars, and the
     * percentage stays first as the fallback a browser without it keeps.
     * Static, because the probe emulates a fixed viewport where dvh = vh.
     */
    it('declares 100% and then 100dvh on html, body and #app', () => {
        const css = readFileSync(join(UI_DIR, 'stall.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
        const block = css.match(/html,\s*body,\s*#app\s*\{([^}]+)\}/);
        expect(block, 'the shell height block').not.toBeNull();
        const body = block![1]!;
        const percent = body.indexOf('height: 100%');
        const dynamic = body.indexOf('height: 100dvh');
        expect(percent).toBeGreaterThanOrEqual(0);
        expect(dynamic).toBeGreaterThan(percent);
    });
});

describe('a-strangers-record-shaped-dust-does-not-fetch-an-icon', () => {
    /**
     * The picture only for a record this stall applied. A stranger's
     * record-shaped dust names any 32 bytes, and a picture for it was our
     * origin fetching a third party's bytes on a stranger's instruction
     * (audit 2026-09-09, N3); a refused record wears letters, as its label
     * already says whose it is not. The paint-side twin of
     * `a-strangers-record-shaped-dust-walks-nothing`.
     */
    const AT = 1_756_400_000_000;
    const tileFor = (recordAuthority: 'stalls' | 'unsigned' | 'unaddressed') =>
        paint(
            offersView([OFFER], new Map([[TOKEN_ID, BEANS]]), {
                panel: 'activity',
                events: [
                    { txid: 'a1'.repeat(32), kind: 'description', seenAtMs: AT, tokenId: TOKEN_ID, recordAuthority },
                ],
            }),
        ).root.querySelector<HTMLElement>('summary [data-role="event-icon"]');

    it('paints letters for a refused record and the picture for the stall’s own', () => {
        for (const authority of ['unsigned', 'unaddressed'] as const) {
            const tile = tileFor(authority)!;
            expect(tile, authority).not.toBeNull();
            expect(tile.getAttribute('data-token-id'), authority).toBeNull();
            expect(tile.querySelector('img'), authority).toBeNull();
            expect(tile.textContent, authority).toBe('RB');
        }
        expect(tileFor('stalls')!.getAttribute('data-token-id')).toBe(TOKEN_ID);
    });
});

describe('a-withheld-tokens-picture-never-paints-on-activity', () => {
    /**
     * The name is a citation and the picture is a fetch. Activity prints a
     * withheld token's name — a payer's memo naming FIRMA is a fact about a
     * transaction (CLAUDE §4) — but a tile that paints its logo is this
     * origin fetching an impersonator's picture on its own initiative, and
     * on a row a logo is louder than the word "claim" beside it. N3-A gated
     * the picture on whose record it is; this gates it on which token it is
     * (audit 2026-09-09, N3-B; built 2026-09-14). Letters either way — by id
     * (`WITHHELD_TOKEN_IDS`) and by genesis name (`WITHHELD_NAMES`) alike.
     */
    const AT = 1_756_400_000_000;
    /** FIRMA, withheld by id. */
    const FIRMA = '0387947fd575db4fb19a3e322f635dec37fd192b5941625b66bc4b2c3008cbf0';
    /** A fresh id whose genesis name is one Cashtab refuses to mint: withheld by name. */
    const NAMED = 'ef'.repeat(32);
    const meta = (tokenId: string, name: string, ticker: string) => ({
        tokenId,
        name,
        ticker,
        decimals: 0,
        tokenType: { protocol: 'SLP' as const, type: 'SLP_TOKEN_TYPE_FUNGIBLE' as const },
    });
    const tokens = new Map([
        [TOKEN_ID, BEANS],
        [FIRMA, meta(FIRMA, 'Firma', 'FIRMA')],
        [NAMED, meta(NAMED, 'firma', 'FRM')],
    ]);
    const quote = { code: 'usd', exponent: 2, amount: 500n };
    const tileFor = (event: StallEvent) =>
        paint(
            offersView([OFFER], tokens, {
                panel: 'activity',
                events: [event],
                // The seller quotes all three, so the payment branch's own
                // gate ("the seller's record names that token") is open and
                // only the withheld rule can keep the picture off.
                prices: new Map([
                    [TOKEN_ID, quote],
                    [FIRMA, quote],
                    [NAMED, quote],
                ]),
            }),
        ).root.querySelector<HTMLElement>('summary [data-role="event-icon"]');

    it('paints letters for the stall’s own record about a withheld token, by id and by name', () => {
        for (const tokenId of [FIRMA, NAMED]) {
            const tile = tileFor({
                txid: 'a2'.repeat(32),
                kind: 'description',
                seenAtMs: AT,
                tokenId,
                recordAuthority: 'stalls',
            })!;
            expect(tile, tokenId).not.toBeNull();
            expect(tile.getAttribute('data-token-id'), tokenId).toBeNull();
            expect(tile.querySelector('img'), tokenId).toBeNull();
        }
    });

    it('paints letters for a payment whose memo names a withheld token the seller quoted, and the picture for an honest one', () => {
        for (const tokenId of [FIRMA, NAMED]) {
            const tile = tileFor({
                txid: 'a3'.repeat(32),
                kind: 'payment',
                seenAtMs: AT,
                sats: 1_000n,
                payment: { kind: 'item' as const, tokenId, quantity: 1n },
            })!;
            expect(tile, tokenId).not.toBeNull();
            expect(tile.getAttribute('data-token-id'), tokenId).toBeNull();
            expect(tile.querySelector('img'), tokenId).toBeNull();
        }
        const honest = tileFor({
            txid: 'a4'.repeat(32),
            kind: 'payment',
            seenAtMs: AT,
            sats: 1_000n,
            payment: { kind: 'item' as const, tokenId: TOKEN_ID, quantity: 1n },
        })!;
        expect(honest.getAttribute('data-token-id')).toBe(TOKEN_ID);
    });
});

describe('the-listing-face-says-the-sellers-words-on-the-card', () => {
    /**
     * The seller's words lived under the listing face's closed fold, three
     * taps from the row, and a description that was on the page could not
     * be found (a stranger's stall, 2026-09-09). They stand on the card now,
     * under the figure and before the handoff, still under their label —
     * a signature proves who wrote a sentence, not that it is true, and the
     * words sit beside the covenant's own figure. Said once: the fold keeps
     * the token's facts and the minter's link and no words.
     */
    it('mounts the labelled words outside the fold, on the buyable and the unbuyable face', () => {
        const faces = [
            paint(
                offersView([OFFER], new Map([[TOKEN_ID, BEANS]]), {
                    overlay: { kind: 'item', tokenId: TOKEN_ID, rail: 'listings' },
                    descriptions: new Map([[TOKEN_ID, 'Roasted the morning it ships.']]),
                }),
            ).root,
            paint(
                offersView([{ ...OFFER, askedAtoms: 0n, minAcceptedAtoms: OFFER.atoms + 1n }], new Map([[TOKEN_ID, BEANS]]), {
                    overlay: { kind: 'item', tokenId: TOKEN_ID, rail: 'listings' },
                    descriptions: new Map([[TOKEN_ID, 'Roasted the morning it ships.']]),
                }),
            ).root,
        ];
        for (const root of faces) {
            const block = root.querySelector('[data-role="token-description"]') as HTMLElement;
            expect(block, 'the words are on the face').not.toBeNull();
            expect(block.closest('details'), 'and not under the fold').toBeNull();
            expect(block.textContent).toContain(copy.TOKEN_DESCRIPTION_LABEL);
            expect(block.textContent).toContain('Roasted the morning it ships.');
            const fold = root.querySelector('[data-role="item-how"]')!;
            expect(fold.querySelector('[data-role="token-description"]'), 'said once').toBeNull();
            // Under the figure, before the handoff: the words precede the first control.
            const card = block.parentElement!;
            const kids = [...card.children];
            const control = kids.findIndex((n) => n.matches('a.buy, button.buy, .ctx'));
            expect(kids.indexOf(block)).toBeGreaterThan(0);
            if (control >= 0 && kids[control]!.matches('a.buy, button.buy')) {
                expect(kids.indexOf(block)).toBeLessThan(control);
            }
        }
    });
});

/*
 * The marquee (2026-09-09): a cut line runs once, then rests at its start.
 * happy-dom lays out nothing, so the measure is injected; the layout probe
 * judges the real one.
 */
describe('a-cut-row-name-runs-three-times-and-a-fitting-one-stands', () => {
    beforeEach(() => {
        resetMarqueesForTests();
    });

    const listing = () =>
        paint(offersView([OFFER], new Map([[TOKEN_ID, { ...BEANS, name: 'A name far too long for its line' }]]))).root;

    it('leaves a fitting name still and arms a cut one with its distance and pace', () => {
        setMarqueeMeasure(() => 0);
        const still = listing().querySelector('.item-n') as HTMLElement;
        expect(still.getAttribute('data-mq')).toBe('name');
        expect(still.hasAttribute('data-marquee')).toBe(false);

        setMarqueeMeasure(() => 120);
        const cut = listing().querySelector('.item-n') as HTMLElement;
        expect(cut.hasAttribute('data-marquee')).toBe(true);
        const run = cut.querySelector('.mq-run') as HTMLElement;
        expect(run.style.getPropertyValue('--mq-shift')).toBe('-120px');
        // The travel at the rows' pace — 120px at 30px/s (owner, 2026-09-12,
        // ten slower on both kinds) — plus the hold at the tail of the pass.
        expect(marqueeRunMs(120, 'name', ROW_SPEED_PX_PER_S)).toBe(4000);
        expect(run.style.getPropertyValue('--mq-ms')).toBe(
            `${marqueeRunMs(120, 'name', ROW_SPEED_PX_PER_S) + MARQUEE_HOLD_MS}ms`,
        );
        expect(run.style.getPropertyValue('--mq-delay')).toBe(`${MARQUEE_HOLD_MS}ms`);
        // Three passes on a row, written on the node — the count is the
        // surface's, and `--mq-ms` stays one pass.
        expect(run.style.getPropertyValue('--mq-runs')).toBe('3');
        expect(ROW_MARQUEE.runs).toBe(3);
        // The words stay quicker than the name at the same distance.
        expect(ROW_SPEED_PX_PER_S.words).toBeGreaterThan(ROW_SPEED_PX_PER_S.name);
    });

    it('a rounding overflow is not a run', () => {
        setMarqueeMeasure(() => 2);
        expect(listing().querySelector('.item-n')!.hasAttribute('data-marquee')).toBe(false);
    });

    it('caps the longest run', () => {
        expect(marqueeRunMs(100_000, 'name', ROW_SPEED_PX_PER_S)).toBe(MARQUEE_MAX_RUN_MS);
    });
});

describe('the-quote-rows-words-run-faster-than-its-name', () => {
    beforeEach(() => {
        resetMarqueesForTests();
    });

    it('arms the name and the words at their own paces, one text node each', () => {
        setMarqueeMeasure(() => 300);
        const root = paint(
            offersView([OFFER], new Map([[TOKEN_ID, BEANS]]), {
                prices: new Map([[TOKEN_ID, QUOTE_USD]]),
                descriptions: new Map([[TOKEN_ID, 'A sentence long enough to be cut on any phone']]),
                shopTab: 'quotes',
            }),
        ).root;
        const name = root.querySelector('[data-role="pay-row"] .item-n') as HTMLElement;
        const words = root.querySelector('[data-role="quote-words"]') as HTMLElement;
        expect(name.getAttribute('data-mq')).toBe('name');
        expect(words.getAttribute('data-mq')).toBe('words');
        const nameMs = Number.parseInt(name.querySelector<HTMLElement>('.mq-run')!.style.getPropertyValue('--mq-ms'), 10);
        const wordsMs = Number.parseInt(words.querySelector<HTMLElement>('.mq-run')!.style.getPropertyValue('--mq-ms'), 10);
        expect(wordsMs).toBeLessThan(nameMs);
        // One text node: the name and the words read exactly as they did.
        expect(name.textContent).toBe('Roasted Beans');
        expect(words.textContent).toBe('A sentence long enough to be cut on any phone');
        expect(name.querySelectorAll('.mq-run')).toHaveLength(1);
        expect(name.childNodes).toHaveLength(1);
    });
});

describe('a-repaint-mid-run-continues-the-run-and-a-finished-one-rests', () => {
    beforeEach(() => {
        resetMarqueesForTests();
    });

    it('owes less of the hold after a second, and nothing once every pass is over', () => {
        setMarqueeMeasure(() => 120);
        let now = 1_000_000;
        setMarqueeClock(() => now);
        const view = offersView([OFFER], new Map([[TOKEN_ID, { ...BEANS, name: 'A name far too long for its line' }]]));
        const first = paint(view).root.querySelector<HTMLElement>('.item-n .mq-run')!;
        expect(first.style.getPropertyValue('--mq-delay')).toBe(`${MARQUEE_HOLD_MS}ms`);
        now += 1_000;
        const second = paint(view).root.querySelector<HTMLElement>('.item-n .mq-run')!;
        expect(second.style.getPropertyValue('--mq-delay')).toBe(`${MARQUEE_HOLD_MS - 1_000}ms`);
        // Still owing, one pass in: three is the row's count, so the cycle is
        // not over at the end of the first pass. Derived from the constants,
        // never a literal — a pace change must not quietly retune this.
        const travel = marqueeRunMs(120, 'name', ROW_SPEED_PX_PER_S);
        // Start hold once, then every pass: travel and the hold at its tail.
        const onePass = travel + MARQUEE_HOLD_MS;
        const cycle = MARQUEE_HOLD_MS + ROW_MARQUEE.runs * onePass;
        now += MARQUEE_HOLD_MS + onePass;
        expect(
            paint(view).root.querySelector<HTMLElement>('.item-n')!.hasAttribute('data-marquee'),
            'rested after one pass of three',
        ).toBe(true);
        // Past the whole cycle: it rests, cut, and nothing moves.
        now = 1_000_000 + cycle;
        const last = paint(view).root.querySelector<HTMLElement>('.item-n')!;
        expect(last.hasAttribute('data-marquee')).toBe(false);
    });
});

describe('reduced-motion-stills-the-marquee', () => {
    it('names the moving span in the last reduce block of stall.css', () => {
        const css = readFileSync(join(UI_DIR, 'stall.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
        const blocks = [...css.matchAll(/@media \(prefers-reduced-motion: reduce\)\s*\{/g)];
        const last = blocks[blocks.length - 1]!;
        const tail = css.slice(last.index!);
        expect(tail).toMatch(/\[data-marquee\] > \.mq-run\s*\{[^}]*animation:\s*none/);
        // The moving rule sits above the kill, at the same specificity.
        expect(css.indexOf('[data-marquee] > .mq-run {')).toBeLessThan(last.index!);
    });
});

describe('a-finished-run-does-not-start-again-on-a-later-repaint', () => {
    /**
     * The bound is the rule, so the bound has to survive the paint that
     * follows it. `applyMarquees` used to drop a finished entry on a time
     * horizon, and the next paint — which every socket message causes —
     * found nothing and armed the line again. `renderStall` also measures
     * twice per paint (`remeasureWhenFontsReady`, whose `document.fonts.ready`
     * is already resolved after the first load), so the two halves of ONE
     * paint were enough: the first rested the line and evicted it, the
     * second re-armed it. happy-dom ships no `document.fonts`, which is why
     * no test could see this — the second measure is spelled out here.
     */
    beforeEach(() => {
        resetMarqueesForTests();
    });

    it('rests through both halves of a paint long after the run, and through the next', () => {
        setMarqueeMeasure(() => 120);
        let now = 1_000_000;
        setMarqueeClock(() => now);
        const view = offersView([OFFER], new Map([[TOKEN_ID, { ...BEANS, name: 'A name far too long for its line' }]]));
        paint(view);
        // Past the whole armed cycle, and past any horizon an eviction could use.
        now += 120_000;
        for (const label of ['first paint', 'second paint', 'third paint']) {
            const root = paint(view).root;
            const line = root.querySelector<HTMLElement>('.item-n')!;
            expect(line.hasAttribute('data-marquee'), `${label}: armed again`).toBe(false);
            // The fonts-ready measure of the same paint, on the same tree.
            applyMarquees(root, ROW_MARQUEE);
            expect(line.hasAttribute('data-marquee'), `${label}: re-armed by the second measure`).toBe(
                false,
            );
            now += 60_000;
        }
    });
});

describe('a-card-back-at-the-cursor-runs-its-name-again', () => {
    /**
     * The stream's count is one pass, and the carousel is what brings a card
     * back — so "once" has to mean once per **appearance**, not once per page
     * load. `cardDwell` in `app.ts` sizes a card's stay from the run still
     * ahead (`lastMarqueeRunAheadMs`), so a card that came back rested would
     * report nothing to wait for, fall to the fixed dwell, and never show the
     * tail of a cut name again — the regression a permanent "already ran"
     * flag would have shipped (critic, 2026-09-12).
     *
     * It comes free from the rule the rows need: an entry leaves when the
     * paint stops carrying its line, and a card away at the cursor is not
     * painted.
     */
    const TWIN = '22'.repeat(32);
    const TWIN_META: TokenMeta = {
        tokenId: TWIN,
        name: 'A stream card name far too long for its plate',
        ticker: 'TWIN',
        decimals: 0,
        tokenType: { protocol: 'SLP', type: 'SLP_TOKEN_TYPE_FUNGIBLE' },
    };
    const twoCards = (cursor: number): StallView =>
        idlePubkey({
            fetch: { kind: 'offers', offers: [OFFER] },
            tokens: new Map([
                [TOKEN_ID, { ...BEANS, name: 'A first card name far too long for its plate' }],
                [TWIN, TWIN_META],
            ]),
            prices: new Map([
                [TOKEN_ID, QUOTE_USD],
                [TWIN, QUOTE_USD],
            ]),
            stallName: 'Riverside Goods',
            broadcast: { preset: 'corner', mode: 'fixed', transparent: false, cards: 'quotes', side: 'right', edge: 'bottom' },
            broadcastState: 'live',
            broadcastCursor: cursor,
        });

    beforeEach(() => {
        resetMarqueesForTests();
    });

    it('runs again on its next appearance, and the rows do not', () => {
        setMarqueeMeasure(() => 300);
        let now = 5_000_000;
        setMarqueeClock(() => now);

        const armed = (root: HTMLElement): boolean =>
            root.querySelector('.bc-nm')!.hasAttribute('data-marquee');

        expect(armed(paint(twoCards(0)).root), 'first appearance').toBe(true);
        // Long past its single pass, with the other card at the cursor.
        now += 120_000;
        expect(armed(paint(twoCards(1)).root), 'the other card').toBe(true);
        now += 120_000;
        expect(armed(paint(twoCards(0)).root), 'back at the cursor').toBe(true);
        // And the run it reports is a whole one, which is what the dwell reads.
        const onePass = marqueeRunMs(300, 'name', STREAM_SPEED_PX_PER_S);
        expect(lastMarqueeRunAheadMs()).toBe(MARQUEE_HOLD_MS + onePass + MARQUEE_HOLD_MS);
    });
});

describe('a-pass-holds-at-the-end-of-the-text-before-it-returns', () => {
    /**
     * The end hold was written down from the first day — "travels left until
     * its end is in view, holds, and rests at its start" — and never
     * rendered: `animationend` stripped the attribute the instant the travel
     * finished, so the tail a reader ran the line to see flashed past. With
     * three passes on a row it mattered twice over, because each pass snapped
     * back the moment it arrived (owner, 2026-09-12).
     *
     * The hold is the compositor's, like the passes: the pass lasts travel +
     * hold and the easing reaches its end value at the travel mark, so the
     * text sits at its tail for `MARQUEE_HOLD_MS` before the next pass takes
     * it back to the start. The start hold stays the animation's delay, once,
     * before the first pass.
     */
    beforeEach(() => {
        resetMarqueesForTests();
    });

    const armedRow = (): HTMLElement => {
        setMarqueeMeasure(() => 120);
        const view = offersView([OFFER], new Map([[TOKEN_ID, { ...BEANS, name: 'A name far too long for its line' }]]));
        return paint(view).root.querySelector<HTMLElement>('.item-n .mq-run')!;
    };

    it('spends the pass on travel then the hold, and says so in the easing', () => {
        const run = armedRow();
        const travel = marqueeRunMs(120, 'name', ROW_SPEED_PX_PER_S);
        // The duration of ONE pass is the travel plus the hold at its end.
        expect(run.style.getPropertyValue('--mq-ms')).toBe(`${travel + MARQUEE_HOLD_MS}ms`);
        // And the easing reaches the end of the text at the travel mark, then
        // stays there — which is what makes the rest of the pass a hold.
        const ease = run.style.getPropertyValue('--mq-ease');
        const mark = Number.parseFloat(ease.match(/1 ([\d.]+)%/)![1]!);
        expect(mark).toBeCloseTo((travel / (travel + MARQUEE_HOLD_MS)) * 100, 1);
        expect(ease.endsWith('1 100%)')).toBe(true);
        // The start hold is still the delay, and still once.
        expect(run.style.getPropertyValue('--mq-delay')).toBe(`${MARQUEE_HOLD_MS}ms`);
    });

    it('leaves the stream card’s whole cycle exactly where it was', () => {
        // `cardDwell` budgets `lastMarqueeRunAheadMs()`, which has always been
        // hold + travel + hold for the stream's single pass. The end hold now
        // fills the second hold instead of the card sitting there snapped
        // back — the same total, so no number `/stream` publishes moves.
        resetMarqueesForTests();
        setMarqueeMeasure(() => 300);
        paint(
            quoteView({
                broadcast: { preset: 'corner', mode: 'fixed', transparent: false, cards: 'quotes', side: 'right', edge: 'bottom' },
                broadcastState: 'live',
            }),
        );
        const travel = marqueeRunMs(300, 'name', STREAM_SPEED_PX_PER_S);
        expect(lastMarqueeRunAheadMs()).toBe(MARQUEE_HOLD_MS + travel + MARQUEE_HOLD_MS);
    });
});

describe('a-quote-row-wears-the-listing-anatomy', () => {
    /**
     * Round 8 (owner, 2026-09-15): the two rails share one card. A quote row
     * is the listing row's head — icon · name and its label line · figure ·
     * control — with Pay where the listing has its caret, and a foot like the
     * listing's pointer line. The label line carries the rail label, the
     * record's age (on the row because Pay is); the foot carries the words
     * on one running line and, never displaced by them, one of the two
     * provenance sentences — the chip, or the borrowed-id warning, the
     * critic's finding on the design board, which had `words || warning`.
     * The chip moved from the label line to the foot after the probe: at
     * 11px uppercase it is ~178px wide and the phone's name column beside a
     * figure and a Pay pill is 112–148px, so it spilled under the figure.
     */
    const withWords = { descriptions: new Map([[TOKEN_ID, 'Half kilo of beans']]) };

    it('head: icon · name · label line · whole figure · Pay; foot: the words', () => {
        const { root } = paint(payView({ ...withWords, genesis: new Map([[TOKEN_ID, 'attributed']]) }));
        const row = root.querySelector<HTMLElement>('[data-role="pay-row"]')!;
        const head = row.querySelector<HTMLElement>('.item-head.item-head-q');
        expect(head, 'the quote head wears the listing grid').not.toBeNull();
        expect(head!.querySelector('.item-ic')).not.toBeNull();
        expect(head!.querySelector('.item-b [data-role="item-open"]')).not.toBeNull();
        expect(head!.querySelector('.item-labels [data-role="rail-label"]')?.textContent).toBe(copy.ROW_LABEL_PAY);
        expect(head!.querySelector('[data-role="quote-minted"]'), 'the chip is not in the head').toBeNull();
        expect(row.querySelector('.item-foot [data-role="quote-minted"]')).not.toBeNull();
        expect(head!.querySelector('.item-p [data-role="seller-price"]')?.textContent).toBe('$5.00');
        expect(head!.querySelector('[data-role="pay-open"]')).not.toBeNull();
        expect(row.querySelector('.item-foot [data-role="quote-words"]')?.textContent).toBe('Half kilo of beans');
        expect(row.querySelector('.item-foot [data-role="quote-not-minted"]')).toBeNull();
    });

    it('the borrowed-id warning stays on the row beside the words', () => {
        const { root } = paint(payView({ ...withWords, genesis: new Map([[TOKEN_ID, 'not-attributed']]) }));
        const foot = root.querySelector<HTMLElement>('[data-role="pay-row"] .item-foot')!;
        expect(foot.querySelector('[data-role="quote-words"]')?.textContent).toBe('Half kilo of beans');
        expect(foot.querySelector('[data-role="quote-not-minted"]')?.textContent).toBe(copy.QUOTE_NOT_MINTED_HERE);
    });

    it('a long figure steps the quote head down to its own row', () => {
        const { root } = paint(
            payView({ prices: new Map([[TOKEN_ID, { code: 'xec', exponent: 2, amount: 10_000_000_000n }]]) }),
        );
        const head = root.querySelector<HTMLElement>('[data-role="pay-row"] .item-head')!;
        expect(head.querySelector('[data-role="seller-price"]')?.textContent).toBe('100,000,000.00 XEC');
        expect(head.getAttribute('data-price-tier')).toBe('3');
    });
});

describe('quotes-stack-one-per-row-on-desktop', () => {
    /**
     * The desktop block used to give `.pay-items` two columns; with one card
     * anatomy for both rails a half-width quote beside a full-width listing
     * read as two kinds of thing. Read statically, like the other CSS pins.
     */
    it('the desktop block gives .pay-items one column, like the listings', () => {
        const css = readFileSync(join(UI_DIR, 'stall.css'), 'utf8');
        expect(css).not.toMatch(/\.pay-items\s*\{\s*grid-template-columns:\s*repeat\(2/);
        expect(css).toMatch(/\.pay-items\s*\{\s*grid-template-columns:\s*minmax\(0,\s*1fr\)/);
    });
});

describe('the-shop-sign-carries-no-count-chip-when-the-tab-counts', () => {
    /**
     * Round 8 (owner, 2026-09-15): the sign block took 250–300px of a 390px
     * screen, and one of its lines said what the tab label under it already
     * says — `Listings · N`. The chip leaves the sign exactly when the label
     * carries the number (a complete read, nothing withheld, nothing dropped,
     * no face open) and stays in every other case: a withheld side keeps its
     * sentence (`a-withheld-shop-does-not-say-zero-items-for-sale`), a read
     * that dropped rows keeps its line, and a face screen — which paints no
     * tabs — keeps the count.
     */
    it('no chip over a complete read; the tab label carries the number', () => {
        const { root } = paint(offersView());
        expect(root.querySelector('.stall-sub')).toBeNull();
        expect(railTab(root, 'listings')!.textContent).toContain('1');
    });

    it('a face screen keeps the count on the sign', () => {
        const { root } = paint(
            offersView([OFFER], undefined, { overlay: { kind: 'item', tokenId: TOKEN_ID, rail: 'listings' } }),
        );
        expect(root.querySelector('[data-role="shop-tabs"]')).toBeNull();
        expect(root.querySelector('.stall-sub')?.textContent).toBe(copy.itemsForSale(1));
    });

    it('a read that dropped rows keeps the line', () => {
        const { root } = paint(
            idlePubkey({
                fetch: { kind: 'offers', offers: [OFFER], dropped: 2 },
                tokens: new Map([[TOKEN_ID, BEANS]]),
            }),
        );
        expect(root.querySelector('.stall-sub')?.textContent).toBe(copy.itemsForSale(1));
    });
});

describe('the-address-box-is-the-copy-control', () => {
    /**
     * Round 9 (owner, 2026-09-16: "bỏ nút copy, khung địa chỉ gọn lại, bấm
     * vào để copy"). The round-8 row — a short-form toggle, the whole string
     * and a separate Copy pill — was three things where a buyer needs one:
     * the address they can copy. One compact box now, and the box is the
     * control: the payload's first and last eight characters on a phone, the
     * whole string at desk width, a small copy glyph, a tap that writes the
     * whole string and says "Copied" for a moment. No pill, no toggle. The
     * box keeps the `.addr` class the probe protects and its 44px floor.
     */
    const named = { stallName: 'Riverside Goods' };

    it('one button: short form on a phone, whole string at desk width, no separate control', () => {
        const { root } = paint(offersView([OFFER], undefined, named));
        const box = root.querySelector<HTMLButtonElement>('button.addr[data-role="addr-copy"]')!;
        expect(box, 'the address box is the control').not.toBeNull();
        expect(box.type).toBe('button');
        expect(box.querySelector('.addr-short')?.textContent).toBe('qpjqjm0l…c3j7hv09');
        expect(box.querySelector('.addr-full')?.textContent).toBe(ADDR);
        expect(box.getAttribute('aria-label')).toBe(copy.addrCopyLabel(ADDR));
        expect(box.querySelector('svg.ic'), 'a copy glyph, drawn').not.toBeNull();
        expect(root.querySelector('.addr-toggle')).toBeNull();
        expect(root.querySelector('.addr .mini')).toBeNull();
        const css = readFileSync(join(UI_DIR, 'stall.css'), 'utf8');
        expect(css).toMatch(/\.addr-full\s*\{\s*display:\s*none;\s*\}/);
        expect(css).toMatch(/\.addr-short\s*\{\s*display:\s*none;\s*\}\s*\.addr-full\s*\{\s*display:\s*inline;\s*\}/);
    });
});

describe('the-address-copy-control-copies-the-whole-address', () => {
    it('a tap writes the whole ecash: string, says Copied, then shows the address again', async () => {
        vi.useFakeTimers();
        const { root } = paint(offersView([OFFER], undefined, { stallName: 'Riverside Goods' }));
        const original = navigator.clipboard;
        const writeText = vi.fn().mockResolvedValue(undefined);
        Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
        try {
            const box = root.querySelector('button.addr[data-role="addr-copy"]') as HTMLButtonElement;
            box.click();
            await Promise.resolve();
            await Promise.resolve();
            expect(writeText).toHaveBeenCalledWith(ADDR);
            expect(box.getAttribute('data-copied')).toBe('true');
            expect(box.querySelector('.addr-said')?.textContent).toBe(copy.EVENT_TXID_COPIED);
            vi.advanceTimersByTime(ADDR_COPIED_MS + 1);
            expect(box.hasAttribute('data-copied'), 'the address comes back').toBe(false);
        } finally {
            Object.defineProperty(navigator, 'clipboard', { configurable: true, value: original });
            vi.useRealTimers();
        }
    });

    it('when the clipboard refuses, the whole string is shown instead', async () => {
        const { root } = paint(offersView([OFFER], undefined, { stallName: 'Riverside Goods' }));
        const original = navigator.clipboard;
        const writeText = vi.fn().mockRejectedValue(new Error('denied'));
        Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
        try {
            const box = root.querySelector('button.addr[data-role="addr-copy"]') as HTMLButtonElement;
            box.click();
            await Promise.resolve();
            await Promise.resolve();
            expect(box.getAttribute('data-copied')).toBe('shown');
        } finally {
            Object.defineProperty(navigator, 'clipboard', { configurable: true, value: original });
        }
    });
});

describe('the-studio-name-card-stacks-the-name-over-the-tagline', () => {
    /**
     * Round 8, item 3 (owner, 2026-09-15): the Name & look card set the name
     * and the tagline as one `kv` row — two spans, space-between, the tagline
     * right-aligned and muted — so a tagline of any length fought the name
     * for one line and wrapped ragged against the right edge. The name now
     * stands over its tagline (`.sname` over `.stag`) in one block that keeps
     * the `studio-name-row` role; the look row stays a `kv` under a rule.
     */
    it('paints the name over the tagline under the same role, and the look row as a kv', () => {
        const { root } = paint(
            offersView([OFFER], undefined, {
                stallName: 'Riverside Goods',
                tagline: 'Fresh from the riverside — roasted and packed weekly',
                panel: 'studio',
            }),
        );
        const block = root.querySelector<HTMLElement>('[data-role="studio-name-row"]')!;
        expect(block.classList.contains('sname-block')).toBe(true);
        expect(block.querySelector('.sname')?.textContent).toBe('Riverside Goods');
        expect(block.querySelector('.stag')?.textContent).toBe('Fresh from the riverside — roasted and packed weekly');
        const look = root.querySelector<HTMLElement>('[data-role="studio-look-row"]')!;
        expect(look.classList.contains('kv')).toBe(true);
        expect(look.textContent).toContain('Modern');
    });

    it('an unnamed, untagged stall says so in the same two slots', () => {
        const { root } = paint(offersView([OFFER], undefined, { panel: 'studio' }));
        const block = root.querySelector<HTMLElement>('[data-role="studio-name-row"]')!;
        expect(block.querySelector('.sname')?.textContent).toBe(copy.STUDIO_NO_NAME);
        expect(block.querySelector('.stag')?.textContent).toBe(copy.STUDIO_NO_TAGLINE);
    });
});

describe('an-activity-row-without-a-token-keeps-the-tile-column', () => {
    /**
     * Round 8, item 4 (owner, 2026-09-15): rows with no token left their tile
     * column empty, so the kind and the time of a book row started flush
     * where a neighbouring row's started 34px in — one list, two rhythms.
     * A row that names no token wears an empty tile in the same column: no
     * role, no token id, no image, hidden from assistive tech — nothing is
     * claimed and nothing is fetched. A row that names one wears its tile
     * as before.
     */
    it('a book row wears an empty tile; a description row wears its token', () => {
        const AT = 1_756_400_000_000;
        const { root } = paint(
            offersView([OFFER], undefined, {
                panel: 'activity',
                events: [
                    { txid: 'b1'.repeat(32), kind: 'book', seenAtMs: AT, book: 'consumed' },
                    { txid: 'b2'.repeat(32), kind: 'description', seenAtMs: AT - 1, tokenId: TOKEN_ID, recordAuthority: 'stalls' },
                ],
            }),
        );
        const rows = [...root.querySelectorAll<HTMLElement>('li.event')];
        expect(rows).toHaveLength(2);
        const empty = rows[0]!.querySelector<HTMLElement>('summary .event-ic.event-ic-empty')!;
        expect(empty, 'the book row keeps the column').not.toBeNull();
        expect(empty.getAttribute('aria-hidden')).toBe('true');
        expect(empty.hasAttribute('data-role')).toBe(false);
        expect(empty.hasAttribute('data-token-id')).toBe(false);
        expect(empty.querySelector('img')).toBeNull();
        expect(rows[0]!.querySelector('[data-role="event-icon"]')).toBeNull();
        const worn = rows[1]!.querySelector<HTMLElement>('summary [data-role="event-icon"]')!;
        expect(worn).not.toBeNull();
        expect(worn.classList.contains('event-ic-empty')).toBe(false);
    });
});

describe('the-doors-facts-are-not-styled-as-controls', () => {
    /**
     * Round 8, item 6 (owner, 2026-09-15): the door's three chips are facts
     * about the product, and they wore the same outlined pill as the door's
     * buttons — one shape for a thing you press and a thing you read. The
     * chips keep their words, weight and colour and lose the border and the
     * ground. Read statically, like the other CSS pins: a pill drawn back
     * onto them fails here before anyone taps a fact.
     */
    it('the door chips carry no border and no ground', () => {
        const css = readFileSync(join(UI_DIR, 'stall.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
        const block = css.match(/\.door-chips li\s*\{([^}]*)\}/)?.[1] ?? '';
        expect(block, 'the block exists').not.toBe('');
        expect(block).toMatch(/border:\s*0;/);
        expect(block).toMatch(/background:\s*transparent;/);
        expect(block).not.toMatch(/border-radius/);
        expect(block).toMatch(/font-weight:\s*600;/);
    });
});

describe('the-pin-sits-at-the-signs-corner-not-in-the-name-row', () => {
    /**
     * Round 9 (owner, 2026-09-16: "đẩy nút ghim sang phải góc trên để không
     * ảnh hưởng đến chữ"). The pin shared the name's row and took 44px of it
     * on every screen; the name wrapped early and could not be centred. It
     * is the sign's last child now, positioned at the card's top-right
     * corner by CSS, and the sign says it carries one (`has-pin`) so the
     * headings can keep clear of it. No name row remains.
     */
    it('the pin is the sign’s last child and the headings lead; no name row', () => {
        const { root } = paint(offersView([OFFER], undefined, { stallName: 'Riverside Goods' }));
        const sign = root.querySelector<HTMLElement>('.stall-head .stall-sign')!;
        expect(sign.classList.contains('has-pin')).toBe(true);
        expect(sign.firstElementChild?.classList.contains('stall-headings')).toBe(true);
        expect(sign.lastElementChild?.classList.contains('pin-btn')).toBe(true);
        expect(sign.querySelector('.stall-name-row')).toBeNull();
        expect(sign.querySelector('.stall-headings > h1.stall-name')).not.toBeNull();
        const css = readFileSync(join(UI_DIR, 'stall.css'), 'utf8');
        expect(css).toMatch(/\.stall-sign\s*\{[^}]*position:\s*relative;/);
        expect(css).toMatch(/\.pin-btn\s*\{[^}]*position:\s*absolute;[^}]*top:\s*-8px;[^}]*right:\s*0;/);
        expect(css).not.toMatch(/\.stall-name-row/);
    });

    it('a sign with no pin offered carries no class and no control', () => {
        const root = document.createElement('div');
        const h = handlers();
        delete (h as { onTogglePin?: unknown }).onTogglePin;
        renderStall(root, offersView([OFFER], undefined, { stallName: 'Riverside Goods' }), h);
        const sign = root.querySelector<HTMLElement>('.stall-head .stall-sign')!;
        expect(sign.classList.contains('has-pin')).toBe(false);
        expect(sign.querySelector('.pin-btn')).toBeNull();
    });
});

/*
 * Round 13, 2026-09-17: "Sign hums thêm hiệu ứng một chữ cái nhấp nháy như
 * bóng đèn bị hỏng". The crest's rule had refused a flicker since it shipped,
 * for a reason that still binds — it paints on a text node, so the only thing
 * it could animate was the whole seller's name. The sign hands it one
 * grapheme instead, and the two things that must hold are that the name is
 * still the name, and that the cut is never made inside a character.
 */
describe('the-sign-hums-guts-one-letter-and-never-the-name', () => {
    const nameOf = (stallName: string): HTMLElement =>
        paint(offersView([OFFER], undefined, { stallName })).root.querySelector(
            '.stall-name',
        ) as HTMLElement;

    it('marks exactly one letter and leaves the words untouched', () => {
        const h1 = nameOf('Riverside Goods');
        expect(h1.textContent, 'the name reads as it was written').toBe('Riverside Goods');
        const lamps = h1.querySelectorAll('.sign-lamp');
        expect(lamps, 'one lamp, not a per-letter span soup').toHaveLength(1);
        expect([...(lamps[0]!.textContent ?? '')].length).toBe(1);
        expect(lamps[0]!.textContent!.trim(), 'a flickering space is no effect').not.toBe('');
    });

    it('lights the same letter on every repaint of one stall', () => {
        // The socket repaints on a stranger's dust. A lamp that moved each
        // time would read as the whole sign twitching, not one dead tube.
        const first = nameOf('Riverside Goods').querySelector('.sign-lamp')?.textContent;
        const again = nameOf('Riverside Goods').querySelector('.sign-lamp')?.textContent;
        const other = nameOf('Cà phê Sông Xanh').querySelector('.sign-lamp')?.textContent;
        expect(first).toBe(again);
        expect(first).not.toBe(undefined);
        expect(other).not.toBe(undefined);
    });

    it('never cuts inside a character', () => {
        /*
         * A stall name is up to 32 bytes of legible text the seller chose:
         * Vietnamese stacks, emoji, a family sequence joined by zero-width
         * joiners. Slicing by code unit paints a replacement character in
         * somebody's shop name; `Intl.Segmenter` is what stops that.
         */
        // The last one is every eligible letter multi-unit — a family
        // sequence, a flag pair, an emoji with a variation selector — so no
        // choice of lamp can dodge the cut this test is about.
        for (const stallName of [
            'Bánh mì Sài Gòn',
            '☕️ Roasters',
            'Chả cá 🇻🇳 Lã Vọng',
            'ẞ',
            '👨‍👩‍👧 🇻🇳 ☕️',
        ]) {
            const h1 = nameOf(stallName);
            expect(h1.textContent, stallName).toBe(stallName);
            expect(h1.textContent, `${stallName} lost a character`).not.toContain('\uFFFD');
            const lamp = h1.querySelector('.sign-lamp')?.textContent ?? '';
            /*
             * The lamp must be one of the NAME's own graphemes. Segmenting
             * the lamp alone is not enough — a lone surrogate half segments
             * as one grapheme too, and `textContent` still reconstructs the
             * string, so both of those checks pass over a cut that paints a
             * replacement glyph on the seller's sign. Membership is what
             * fails; proved red by slicing the name with `split('')`.
             */
            const graphemes = [
                ...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(stallName),
            ].map((part) => part.segment);
            expect(graphemes, `${stallName}: the lamp is a whole character`).toContain(lamp);
        }
    });

    it('guts the glow and never the glyph, and stops under reduced motion', () => {
        /*
         * Read statically, because happy-dom lays nothing out: what the rule
         * may animate is the shadow and an ink that stays legible — the
         * contrast pass samples pixels at instants it picks, so a dim state
         * has to be safe by construction rather than by where a seek lands.
         */
        const css = readFileSync(join(UI_DIR, 'stall.css'), 'utf8');
        const frames = /@keyframes att-hum-gutter\s*\{([\s\S]*?)\n\}/.exec(css)?.[1];
        expect(frames, 'the gutter has keyframes').toBeDefined();
        expect(frames, 'nothing here hides the letter').not.toMatch(/opacity|visibility|display/);
        // Every dim step mixes toward the ground in tokens, so a mood moves it
        // and the floor is the palette's, never a hardcoded grey.
        for (const decl of frames!.matchAll(/color:\s*([^;]+);/g)) {
            const value = decl[1]!.trim();
            expect(
                value === 'inherit' || /color-mix\(in srgb, var\(--s-text\) 7\d%/.test(value),
                `dim ink out of the palette: ${value}`,
            ).toBe(true);
        }
        // And the whole thing is off under reduce, at this selector's own
        // specificity — a kill one class short loses the cascade in silence.
        const reduce = css.slice(css.lastIndexOf('@media (prefers-reduced-motion'));
        expect(reduce).toMatch(/\.stall\.att-hum \.sign-lamp[^{]*\{[^}]*animation:\s*none/);
    });
});

/*
 * Round 15, 2026-09-18. The caret owned a 14–16px track plus the grid's gap,
 * and on a phone that track came out of the one column with nothing to
 * spare: measured at 390px, the seller's own name had 9 characters on
 * Modern, 12 on Neo and 8 on Rural, and dropping the caret gives back
 * 12 / 15 / 11. The owner took that trade knowing the cost — a thumb loses
 * the only mark saying the row opens (the row is still a `<button>`, so a
 * screen reader and a mouse are unaffected).
 *
 * Two halves that must agree or the row breaks: every look's PHONE grid
 * names no `caret` area, and the stylesheet takes the caret out of flow at
 * the same width. A grid child with no named area is auto-placed — it would
 * land in a row of its own rather than vanish.
 */
describe('the-row-caret-is-a-desk-affordance', () => {
    it('no phone grid names it, and the sheet takes it out of flow with them', () => {
        for (const id of [DEFAULT_THEME_ID, NEO_CITY_THEME_ID, RURAL_THEME_ID]) {
            const vars = themeVars(decodeTheme(id));
            expect(vars['--s-areas-m'], `look ${id} phone areas`).not.toContain('caret');
            expect(vars['--s-areas-m3'], `look ${id} tier-3 areas`).not.toContain('caret');
            // Tier 3 is a phone-only ladder (§6), so it loses the track too.
            expect(vars['--s-areas-d'], `look ${id} desk areas`).toContain('caret');
        }
        const css = readFileSync(join(UI_DIR, 'stall.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
        const base = /\n\.item-caret\s*\{([^}]*)\}/.exec(css)?.[1];
        expect(base, 'the caret has its own rule').toBeDefined();
        expect(base, 'and it is out of flow by default').toMatch(/display:\s*none/);
        expect(
            css,
            'the one desk block puts it back',
        ).toMatch(/\.item-head > \.item-caret\s*\{\s*display:\s*block;\s*\}/);
    });
});

/*
 * Round 15, 2026-09-18 (owner: "bấm vào icon để phóng to ảnh trong detail").
 * The face's picture is a control, and what it opens rides `overlay.zoom`
 * rather than an overlay kind of its own — the face does not hold the live
 * paint (§4), so a surface outside this state would be thrown away by the
 * next socket tick under whoever was looking at it.
 */
describe('the-faces-picture-opens-at-full-size', () => {
    const faceView = (over: Partial<StallView> = {}): StallView =>
        offersView([OFFER], undefined, {
            overlay: { kind: 'item', tokenId: TOKEN_ID, rail: 'listings' },
            ...over,
        });

    it('the picture is a control, and pressing it asks for the picture', () => {
        const { root, h } = paint(faceView());
        const btn = root.querySelector('[data-role="face-icon"]') as HTMLButtonElement;
        expect(btn, 'the face wraps its tile in a control').not.toBeNull();
        expect(btn.tagName.toLowerCase(), 'a control a keyboard can reach').toBe('button');
        expect(btn.getAttribute('aria-label') ?? '', 'and it says what it opens').toContain(
            copy.ITEM_ICON_OPEN,
        );
        expect(btn.querySelector('.item-ic-lg'), 'the look keeps its own tile').not.toBeNull();
        expect(h.onZoomIcon).not.toHaveBeenCalled();
        btn.dispatchEvent(new Event('click'));
        expect(h.onZoomIcon).toHaveBeenCalledWith(true);
        // Nothing opened on its own: the flag is the app's to set.
        expect(root.querySelector('[data-role="zoom"]')).toBeNull();
    });

    it('opens the picture, its name and one way out — and survives a repaint', () => {
        const open = faceView({
            overlay: { kind: 'item', tokenId: TOKEN_ID, rail: 'listings', zoom: true },
        });
        const { root, h } = paint(open);
        const scrim = root.querySelector('[data-role="zoom"]') as HTMLElement;
        expect(scrim, 'the picture is over the face').not.toBeNull();
        expect(scrim.getAttribute('aria-modal'), 'and it says it is one').toBe('true');
        expect(scrim.querySelector('.zoom-card'), 'one card, so the probe can measure it').not.toBeNull();
        expect(scrim.querySelector('.zoom-ic'), 'the token\u2019s own tile, enlarged').not.toBeNull();
        expect(scrim.querySelector('.zoom-name')?.textContent, 'named').toBe(BEANS.name);
        const close = scrim.querySelector('[data-role="zoom-close"]') as HTMLButtonElement;
        close.dispatchEvent(new Event('click'));
        expect(h.onZoomIcon).toHaveBeenCalledWith(false);

        // The reason it is a flag and not an overlay kind: the face lets an
        // unsolicited paint through, and this has to come back with it.
        const again = paint(open).root;
        expect(
            again.querySelector('[data-role="zoom"]'),
            'a repaint rebuilds the picture instead of closing it',
        ).not.toBeNull();
    });
});

describe('the-sign-is-centred', () => {
    /**
     * Round 9 (owner, 2026-09-16, after a side-by-side at 390 and 1280 on
     * the three looks): a sign is a sign, not a document heading. The name,
     * the tagline, the state line and the address centre on every look at
     * every width — Rural's board already did at desk width — and the pin,
     * at the top-right corner since the same day, reserves the name's two
     * sides symmetrically so the centre holds; the tagline, below the pin,
     * runs the full width. Pinned statically, like the other CSS rules that
     * decide a shape: the probe measures what this paints.
     */
    it('the sign, its headings and the name’s pin reservation centre by rule', () => {
        const css = readFileSync(join(UI_DIR, 'stall.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
        // Anchored at a line start, like `.stall-head` below: since round 14
        // a decoration writes `.stall.att-horizon .stall-sign`, and an
        // unanchored match read THAT rule and asked it to be a flex column.
        const sign = css.match(/\n\.stall-sign\s*\{([^}]*)\}/)![1];
        expect(sign).toMatch(/flex-direction:\s*column;/);
        expect(sign).toMatch(/align-items:\s*center;/);
        expect(sign).toMatch(/text-align:\s*center;/);
        const headings = css.match(/\n\.stall-headings\s*\{([^}]*)\}/)![1];
        expect(headings).toMatch(/align-items:\s*center;/);
        expect(headings).toMatch(/width:\s*100%;/);
        expect(css).toMatch(/\.stall-sign\.has-pin \.stall-name\s*\{\s*padding-inline:\s*40px;\s*\}/);
        expect(css).not.toMatch(/\.stall-sign\.has-pin \.stall-headings/);
        const head = css.match(/\n\.stall-head\s*\{([^}]*)\}/)![1];
        expect(head).toMatch(/align-items:\s*center;/);
    });
});

/*
 * Round 14, 2026-09-17, from the owner's screencast: "mưa bị giật cục và có
 * dãi đường ngang quét xuống trông như tivi cũ bị lỗi".
 *
 * `var(--s-backdrop)` is ONE token that expands to MORE THAN ONE background
 * layer — two on Neo, a scanline pattern and the ground glow. Every
 * decoration rule that ends its `background-image` with that token therefore
 * has more layers than the token count suggests, and a `background-size` /
 * `-position` / `-repeat` list that is shorter than the image list does not
 * stop: it CYCLES. The seventh layer took the first entry's size and the
 * first entry's animated position, so Neo's own ground became a 430px tile
 * rolling down the page, and re-rastered on every frame of a 60fps
 * animation. An old television, and a stutter, out of one miscount.
 *
 * Nothing in the language can catch that, and no probe rule can see it
 * either — the page it paints is wrong, not broken. So it is counted here:
 * the number of top-level entries in each list must equal the number of
 * layers the rule really has, backdrop expansion included.
 */
describe('a-decoration-counts-the-layers-the-backdrop-brings', () => {
    it('sizes, positions and repeats every layer these rules paint', () => {
        const css = readFileSync(join(UI_DIR, 'stall.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
        // Top-level commas only: a gradient carries plenty of its own.
        const parts = (value: string): number => {
            let depth = 0;
            let n = 1;
            for (const ch of value) {
                if (ch === '(') depth += 1;
                else if (ch === ')') depth -= 1;
                else if (ch === ',' && depth === 0) n += 1;
            }
            return n;
        };
        // What the token expands to is the LOOK's, not a constant: Modern's
        // ground is one gradient and Neo's is two. So each rule is asked
        // about its own look, found by the `att-` class in its selector
        // against the shipped catalogue — the same table the picker reads.
        const backdropLayers = (themeId: number): number =>
            parts(themeVars(decodeTheme(themeId))['--s-backdrop'] ?? '');
        const lookOfRule = (selector: string): number | undefined => {
            for (const cls of selector.matchAll(/\.(att-[a-z0-9-]+)/g)) {
                const row = SHIPPED_ATTACHMENTS.find((a) => a.cls === cls[1]);
                if (row !== undefined) return row.themeId;
            }
            return undefined;
        };
        expect(backdropLayers(NEO_CITY_THEME_ID), 'Neo grounds in two layers').toBeGreaterThan(1);

        let checked = 0;
        for (const rule of css.matchAll(/([^{}]*)\{([^{}]*)\}/g)) {
            const body = rule[2]!;
            const image = /(?:^|;)\s*background-image:\s*([^;]+)/.exec(body)?.[1];
            if (image === undefined || !image.includes('var(--s-backdrop)')) continue;
            const themeId = lookOfRule(rule[1]!);
            if (themeId === undefined) continue;
            const layers = parts(image) - 1 + backdropLayers(themeId);
            for (const prop of ['background-size', 'background-repeat', 'background-position']) {
                const value = new RegExp(`(?:^|;)\\s*${prop}:\\s*([^;]+)`).exec(body)?.[1];
                if (value === undefined) continue;
                expect(
                    parts(value),
                    `${rule[1]!.trim()} — ${prop} lists ${parts(value)} of ${layers} layers, so it cycles`,
                ).toBe(layers);
            }
            checked += 1;
        }
        expect(checked, 'the sweep found the decoration rules').toBeGreaterThanOrEqual(3);
    });
});

/*
 * Round 13, 2026-09-17, the owner watching their own stall: "Với hiệu ứng
 * Pinstripe bị giật cục thấy rõ … giật là lúc nó hết vòng lặp đó."
 *
 * A running border is only running if its loop closes. Three numbers decide
 * that and they sit in three different declarations of the same rule — the
 * stripe period inside a `repeating-linear-gradient`, the tile in
 * `background-size`, and the travel in a `@keyframes` block — so nothing but
 * a reader like this one can see that they agree. The geometry, once:
 * the stripes run at 135deg, so moving the layer by (d, d) moves the pattern
 * d·√2 along the gradient's own axis; a travel closes the loop when d·√2 is a
 * whole number of periods, and a square tile is seamless when S·√2 is too.
 * Both were one-line changes away from being wrong, and one of them was.
 */
describe('the-running-border-closes-its-own-loop', () => {
    it('travels a whole number of stripes across a tile that repeats', () => {
        const css = readFileSync(join(UI_DIR, 'stall.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
        const rule = /\.stall\.att-pinstripe \.item\s*\{([\s\S]*?)\n\}/.exec(css)?.[1];
        expect(rule, 'the pinstripe rule is still one block').toBeDefined();
        // The angle the whole calculation rests on.
        expect(rule).toMatch(/repeating-linear-gradient\(\s*135deg/);
        // The period is the gradient's last stop; the tile is the second layer.
        const period = Number(/transparent\s+[\d.]+px\s+([\d.]+)px/.exec(rule!)?.[1]);
        const tile = Number(/background-size:\s*auto,\s*([\d.]+)px\s+\1px/.exec(rule!.replace(/\s+/g, ' '))?.[1]);
        const frames = /@keyframes att-pinstripe-run\s*\{([\s\S]*?)\n\}/.exec(css)?.[1] ?? '';
        const travel = Number(/to\s*\{[^}]*?([\d.]+)px\s+\1px/.exec(frames.replace(/\s+/g, ' '))?.[1]);
        expect([period, tile, travel].every(Number.isFinite), `read ${period} / ${tile} / ${travel}`).toBe(true);
        const whole = (px: number): number => (px * Math.SQRT2) / period;
        // A hair of tolerance, because 22.627px is 16√2 written down.
        expect(Math.abs(whole(travel) - Math.round(whole(travel))), 'the travel is whole stripes').toBeLessThan(0.001);
        expect(Math.round(whole(travel)), 'and at least one, or nothing moves').toBeGreaterThanOrEqual(1);
        expect(Math.abs(whole(tile) - Math.round(whole(tile))), 'the tile is whole stripes too').toBeLessThan(0.001);
    });
});

/*
 * Round 10, 2026-09-16. The beetle's yard is the ground under Rural's hanging
 * board, and at 1280 it ran 1,261px against the board's 558px — the owner saw
 * a strip across the whole window. Its width is the board's own now, and that
 * number is stated in two files: `.att-beetle` in stall.css, where every
 * decoration rule lives, and `.t-rural .stall-sign` in the look's own sheet.
 * A number repeated in two places drifts, and no probe rule can see that these
 * two are meant to agree — only that neither covers anything. So the agreement
 * is read statically here.
 */
describe('the-yard-is-as-wide-as-the-board', () => {
    it('gives the beetle Rural’s board metrics at both widths', () => {
        const noComments = (css: string): string => css.replace(/\/\*[\s\S]*?\*\//g, '');
        const stall = noComments(readFileSync(join(UI_DIR, 'stall.css'), 'utf8'));
        const rural = noComments(readFileSync(join(UI_DIR, 'theme-rural.css'), 'utf8'));
        // Innermost blocks only: a rule body holds no braces, so this reads a
        // rule wherever it sits, inside a media block included. The last match
        // in source order wins, which is the cascade between two rules of
        // equal specificity — and a desk override is exactly that.
        const decl = (css: string, selector: string, prop: string): string | undefined => {
            let found: string | undefined;
            for (const match of css.matchAll(/([^{}]*)\{([^{}]*)\}/g)) {
                const selectors = match[1].split(',').map((one) => one.trim().replace(/\s+/g, ' '));
                if (!selectors.includes(selector)) continue;
                const hit = new RegExp(`(?:^|;)\\s*${prop}:\\s*([^;]+)`).exec(match[2]);
                if (hit?.[1] !== undefined) found = hit[1].trim();
            }
            return found;
        };
        // Phone: the board is inset 28px inside its head, and so is the yard.
        expect(decl(rural, '.t-rural .stall-sign', 'width')).toBe('calc(100% - 28px)');
        expect(decl(stall, '.att-beetle', 'width')).toBe('calc(100% - 28px)');
        // Desk: the board takes a fixed maximum, and the yard takes the same.
        const boardMax = decl(rural, '.t-rural .stall-sign', 'max-width');
        expect(boardMax).toBe('556px');
        expect(decl(stall, '.att-beetle', 'max-width')).toBe(boardMax);
        // And it is centred, never pinned to an edge.
        expect(decl(stall, '.att-beetle', 'margin')).toBe('10px auto 14px');
    });
});

/*
 * Grid horizon v6, 2026-09-26. The owner approved the moon on one condition:
 * it stays clear of the seller's name at phone width. It is a background
 * layer, not a box, so no probe rule can compare it with the name; what keeps
 * it clear is that it stands in the gutter `has-pin` reserves on both sides of
 * the name, and is not drawn where no pin reserves one. Measured before this
 * was written: with the mock's `left 4%` a long name ran through the moon on
 * every failure screen at 390 and on the wall at 1280. Read statically, like
 * the yard's width above: three numbers in one sheet that must agree.
 */
describe('the-moon-stands-in-the-pins-gutter', () => {
    it('ends before the name can begin, and is not drawn without a pin', () => {
        const css = readFileSync(join(UI_DIR, 'stall.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
        const decl = (selector: string, prop: string): string | undefined => {
            let found: string | undefined;
            for (const match of css.matchAll(/([^{}]*)\{([^{}]*)\}/g)) {
                const selectors = match[1].split(',').map((one) => one.trim().replace(/\s+/g, ' '));
                if (!selectors.includes(selector)) continue;
                const hit = new RegExp(`(?:^|;)\\s*${prop}:\\s*([^;]+)`).exec(match[2]);
                if (hit?.[1] !== undefined) found = hit[1].trim();
            }
            return found;
        };
        // Lengths written as `calc(Npx * var(--s-decor-scale, 1))`: a pin is
        // offered only where the scale is 1 (the wall, at 2, has none).
        const px = (value: string | undefined): number => {
            const n = /^calc\(\s*([\d.]+)px \* var\(--s-decor-scale, 1\)\s*\)$/.exec(value ?? '')?.[1];
            expect(n, `"${value}" is a length this test can read`).toBeDefined();
            return Number(n);
        };
        const sign = '.stall.att-horizon .stall-sign';
        const gutter = decl('.stall-sign.has-pin .stall-name', 'padding-inline');
        expect(gutter).toBe('40px');
        const reach = px(decl(sign, '--att-moon-x')) + px(decl(sign, '--att-moon'));
        expect(reach, 'the moon ends inside the gutter').toBeLessThanOrEqual(40);
        // The layer is placed by that offset, not by a percentage of the sign.
        expect(decl(sign, 'background-position')).toContain('left var(--att-moon-x) top');
        // And where no pin reserves the gutter, it is not drawn at all.
        expect(decl('.stall.att-horizon .stall-sign:not(.has-pin)', '--att-moon')).toBe('0px');
    });
});

describe('the-door-deck-is-three-real-looks-and-fetches-nothing', () => {
    /**
     * Q8 of the 2026-09-20 board: the deck is painted by the real renderer —
     * three `.stall` subtrees wearing the three looks and one minted
     * decoration each — not three hand-drawn minis in the door's own CSS
     * that no guard measures. Inert and fixture: no control, no price role,
     * no marquee, and the only image is the vendored asset, because the apex
     * asks nothing of any other service (§3).
     */
    it('paints Neo city, Modern and Rural as real subtrees over the fixture', () => {
        const { root } = paint({ route: { kind: 'home' }, overlay: { kind: 'idle' }, tokens: new Map() });
        const deck = root.querySelector('[data-role="door-deck"]')!;
        expect(deck.getAttribute('aria-hidden')).toBe('true');
        const looks = [...deck.querySelectorAll('.deck-stall')];
        expect(looks.map((look) => look.classList.contains('stall'))).toEqual([true, true, true]);
        expect(looks.map((look) => [...look.classList].find((c) => c.startsWith('t-')))).toEqual([
            't-neo',
            't-modern',
            't-rural',
        ]);
        expect(looks.map((look) => [...look.classList].filter((c) => c.startsWith('att-')))).toEqual([
            ['att-rainfall'],
            ['att-awning'],
            [],
        ]);
        // Rural's Bunting is a node in the ornament strip, not a root class.
        expect(looks[2]!.querySelector('.orn .att-bunting')).not.toBeNull();
        for (const look of looks) {
            expect((look as HTMLElement).style.getPropertyValue('--s-bg')).not.toBe('');
            expect(look.querySelector('h1'), 'a mini keeps no outline').toBeNull();
            expect(look.querySelector('.stall-name')?.textContent).toBe(copy.HOME_PREVIEW.name);
            expect(look.querySelectorAll('.item')).toHaveLength(copy.HOME_PREVIEW.items.length);
        }
        expect(deck.querySelector('button, a, input')).toBeNull();
        expect(deck.querySelector('[data-role="price"]')).toBeNull();
        expect(deck.querySelector('[data-marquee]')).toBeNull();
        for (const img of deck.querySelectorAll('img')) {
            expect(img.getAttribute('src')).not.toMatch(/\/icon\//);
        }
        // One picture per item, each its own (owner, 2026-09-21): nine tiles
        // wearing one token's icon read as one shop selling one thing.
        const art = [...deck.querySelectorAll('.deck-stall .item-ic img')].map((i) => i.getAttribute('src'));
        expect(art).toHaveLength(3 * copy.HOME_PREVIEW.items.length);
        expect(new Set(art.slice(0, copy.HOME_PREVIEW.items.length)).size).toBe(copy.HOME_PREVIEW.items.length);
        expect(deck.textContent).toContain(copy.HOME_DECK_CAP);
        expect(deck.textContent).toContain(copy.DECOR_LEDE);
        expect(deck.textContent).toContain(copy.HOME_WORKSHOP_NEXT);
    });

    /**
     * The door wears no look class and no decoration class (2026-09-24): a
     * look's sheet selects by descent, so a door dressed `t-modern` dressed
     * every mini in Modern's rules wherever the mini's own sheet is silent
     * (the Neo mini's sign at Modern's 27px). The door keeps the default
     * look's values inline, which is all its own chrome reads. The probe's
     * `a-door-mini-paints-as-its-own-look` measures what this cannot.
     */
    it('dresses the door in no look of its own, even over a worn look', () => {
        const { root } = paint({
            route: { kind: 'home' },
            overlay: { kind: 'idle' },
            tokens: new Map(),
            // Modern's rows, its mood dressed in a class (D11): a mood's
            // class is one more `att-` class the door must not wear.
            worn: SHIPPED_ATTACHMENTS.filter((row) => row.themeId === DEFAULT_THEME_ID).map((row) =>
                row.slot === 'mood' ? { ...row, cls: 'att-harness-door-mood' } : row,
            ),
        });
        const door = root.querySelector('.stall.door') as HTMLElement;
        expect([...door.classList].filter((c) => c.startsWith('t-') || c.startsWith('att-'))).toEqual([]);
        expect(door.style.getPropertyValue('--s-bg')).not.toBe('');
        // And no mood's palette either: a mood is merged into the inline vars,
        // which the class strip cannot take back, so a worn door came out in
        // the night palette production never paints (the critic's item 7).
        const bare = paint({ route: { kind: 'home' }, overlay: { kind: 'idle' }, tokens: new Map() }).root.querySelector(
            '.stall.door',
        ) as HTMLElement;
        for (const name of ['--s-bg', '--s-text', '--s-surface', '--s-accent']) {
            expect(door.style.getPropertyValue(name), name).toBe(bare.style.getPropertyValue(name));
        }
        expect(root.querySelectorAll('.deck-stall.t-neo, .deck-stall.t-modern, .deck-stall.t-rural')).toHaveLength(3);
    });

    it('does not claim the document for any of the three looks', () => {
        document.documentElement.style.backgroundColor = '';
        paint({ route: { kind: 'home' }, overlay: { kind: 'idle' }, tokens: new Map() });
        // `applyTheme` paints <html>; the deck's `dressLook` must not.
        expect(document.documentElement.style.backgroundColor).not.toMatch(/rgb\(5, 6, 13\)|rgb\(251, 242, 223\)/);
    });
});

describe('the-real-stall-card-is-the-embed-widget', () => {
    /**
     * Owner, 2026-09-20: the card stood nearly empty, and the widget the
     * Studio hands out had no example anywhere. So the card IS the widget —
     * parse the one line `embedSnippet` gives a seller for the same stall,
     * and the door's picture must match it attribute for attribute: same
     * href, same still, same alt, same size. Anything more on the picture
     * would be a claim the seller's own site does not get.
     */
    it('paints exactly the snippet the Studio hands out, for the fittings stall', () => {
        const h = handlers();
        const root = document.createElement('div');
        renderStall(root, { route: { kind: 'home' }, overlay: { kind: 'idle' }, tokens: new Map() }, h);
        const card = root.querySelector('[data-role="demo-soon"]')!;
        const link = card.querySelector('a[data-role="open-demo"]') as HTMLAnchorElement;
        const img = link.querySelector('img')!;
        const tpl = document.createElement('template');
        tpl.innerHTML = embedSnippet({
            stallUrl: stallPath(copy.DEMO_STALL_ADDRESS),
            imageUrl: embedImagePath(copy.DEMO_STALL_THEME),
            alt: copy.embedAlt(copy.DEMO_STALL_NAME),
        });
        const snippetLink = tpl.content.querySelector('a')!;
        const snippetImg = snippetLink.querySelector('img')!;
        expect(link.getAttribute('href')).toBe(snippetLink.getAttribute('href'));
        for (const attr of ['src', 'alt', 'width', 'height']) {
            expect(img.getAttribute(attr), attr).toBe(snippetImg.getAttribute(attr));
        }
        expect(img.getAttribute('width')).toBe(String(EMBED_WIDTH));
        expect(img.getAttribute('height')).toBe(String(EMBED_HEIGHT));
        // Below the fold at every width and ~245 KB: fetched when scrolled to.
        expect(img.getAttribute('loading')).toBe('lazy');
        // Still nothing from the icon host: the door fetches no stall.
        for (const picture of root.querySelectorAll('img')) {
            expect(picture.getAttribute('src')).not.toMatch(/\/icon\//);
        }
        // The name and the look are a snapshot; the caption names the stall.
        expect(card.textContent).toContain(copy.DEMO_STALL_NAME);
        // The picture is the one control (owner, 2026-09-20 evening: no
        // button beside it, no line explaining it): reachable, named by the
        // alt, and a plain click opens in place rather than navigating.
        expect(card.querySelector('button')).toBeNull();
        expect(link.getAttribute('aria-hidden')).toBeNull();
        expect(link.getAttribute('tabindex')).toBeNull();
        const press = new MouseEvent('click', { bubbles: true, cancelable: true });
        link.dispatchEvent(press);
        expect(press.defaultPrevented).toBe(true);
        expect(h.onOpenStall).toHaveBeenCalledWith(copy.DEMO_STALL_ADDRESS);
    });
});

describe('the-pinned-card-teaches-the-gesture-when-nothing-is-pinned', () => {
    /**
     * Owner, 2026-09-20: a card that vanished when nothing was pinned said
     * nothing about how to fill it. Empty, the card stays and shows the
     * gesture — a fixture sign with the real drawn pin at its corner and the
     * row it lands as — inert and hidden from readers, with the sentence
     * under it; with a pin, the rows and no demo.
     */
    it('paints the demo sign and the sentence, and no control, when there are no pins', () => {
        const h = handlers();
        const root = document.createElement('div');
        renderStall(root, { route: { kind: 'home' }, overlay: { kind: 'idle' }, tokens: new Map() }, h);
        const card = root.querySelector('[data-role="pinned-stalls"]')!;
        expect(card).not.toBeNull();
        const empty = card.querySelector('[data-role="pinned-empty"]')!;
        expect(empty).not.toBeNull();
        expect(empty.textContent).toContain(copy.PINNED_EMPTY);
        const demo = empty.querySelector('.pin-demo')!;
        expect(demo.getAttribute('aria-hidden')).toBe('true');
        expect(demo.querySelector('svg.ic.pin-ic'), 'the real drawn pin').not.toBeNull();
        expect(demo.querySelector('.pin-demo-sign')?.textContent).toContain(copy.HOME_PREVIEW.name);
        expect(demo.querySelector('.pin-demo-row')?.textContent).toContain(copy.HOME_PREVIEW.name);
        expect(empty.querySelector('button, a, input')).toBeNull();
        expect(card.querySelector('[data-role="pinned-open"]')).toBeNull();
    });

    it('paints the rows and no demo once something is pinned', () => {
        const h = handlers();
        const root = document.createElement('div');
        renderStall(
            root,
            {
                route: { kind: 'home' },
                overlay: { kind: 'idle' },
                tokens: new Map(),
                pinnedStalls: [copy.DEMO_STALL_ADDRESS],
            },
            h,
        );
        const card = root.querySelector('[data-role="pinned-stalls"]')!;
        expect(card.querySelector('[data-role="pinned-empty"]')).toBeNull();
        expect(card.querySelectorAll('[data-role="pinned-open"]')).toHaveLength(1);
    });
});

describe('the-door-cards-stand-above-the-tiles', () => {
    /** Owner, 2026-09-20: what a visitor does next before what a stall does. */
    it('paints the pinned, real-stall and first-stall cards before "what a stall does"', () => {
        const h = handlers();
        const root = document.createElement('div');
        renderStall(root, { route: { kind: 'home' }, overlay: { kind: 'idle' }, tokens: new Map() }, h);
        const back = root.querySelector('.door-back')!;
        const tiles = root.querySelector('.door-does')!;
        expect(back).not.toBeNull();
        expect(tiles).not.toBeNull();
        expect(back.compareDocumentPosition(tiles) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
        expect([...back.children].map((c) => c.getAttribute('data-role'))).toEqual([
            'pinned-stalls',
            'demo-soon',
            'door-first-stall',
        ]);
    });
});

describe('the-door-tiles-open-the-manuals-chapters', () => {
    it('paints four tiles, each a box with exactly one link into a guide', () => {
        const { root } = paint({ route: { kind: 'home' }, overlay: { kind: 'idle' }, tokens: new Map() });
        const tiles = [...root.querySelectorAll('[data-role="door-tile"]')];
        expect(tiles).toHaveLength(copy.HOME_TILES.length);
        tiles.forEach((tile, i) => {
            expect(tile.tagName).not.toBe('A');
            expect(tile.querySelector('h3')?.textContent).toBe(copy.HOME_TILES[i]!.title);
            const more = tile.querySelector('a.door-more')!;
            expect(more.getAttribute('href')).toBe(copy.HOME_TILES[i]!.href);
            expect(more.textContent).toBe(copy.HOME_TILES[i]!.link);
            expect(more.querySelector('svg.ic')).not.toBeNull();
        });
        expect(root.textContent).toContain(copy.HOME_DOES);
        // The two facts stayed facts.
        for (const chip of copy.HOME_CHIPS) {
            expect(root.querySelector('.door-chips')!.textContent).toContain(chip);
        }
        // The site bar: the guide link carries its role and the workshop is named, not linked.
        const bar = root.querySelector('.door-bar')!;
        expect(bar.querySelector('[data-role="door-guide-link"]')?.getAttribute('href')).toBe('/guide');
        const soon = bar.querySelector('[data-role="door-workshop"]')!;
        expect(soon.tagName).not.toBe('A');
        expect(soon.textContent).toBe(copy.HOME_WORKSHOP + copy.HOME_WORKSHOP_TAG);
    });
});

describe('every-cashtab-mention-on-the-door-is-a-link', () => {
    /**
     * Owner, 2026-09-20: wherever the door says "Cashtab", the word opens
     * Cashtab. A plain navigation in a new tab with no opener — not a
     * handoff, and never §2's deep link. The sentence stays the constant:
     * the anchors hold only the word, so `textContent` is byte-identical.
     */
    it('links the word and leaves the sentences whole', () => {
        const { root } = paint({ route: { kind: 'home' }, overlay: { kind: 'idle' }, tokens: new Map() });
        const links = [...root.querySelectorAll('[data-role="cashtab-link"]')];
        expect(links.length).toBeGreaterThanOrEqual(4);
        for (const link of links) {
            expect(link.tagName).toBe('A');
            expect(link.textContent).toBe('Cashtab');
            expect(link.getAttribute('href')).toBe('https://cashtab.com');
            expect(link.getAttribute('target')).toBe('_blank');
            expect(link.getAttribute('rel')).toBe('noopener noreferrer');
        }
        const first = root.querySelector('[data-role="door-first-stall"]')!;
        expect(first.querySelector('p.fine')!.textContent).toBe(copy.HOME_SELLER);
        expect(first.textContent).toContain(copy.FIRST_STALL_STEPS[0].step);
        expect(first.textContent).toContain(copy.HOME_FIRST_PASTE);
        expect(first.querySelector('li.now')?.getAttribute('aria-current')).toBe('step');
        const tile = root.querySelector('[data-role="door-tile"] p')!;
        expect(tile.textContent).toBe(copy.HOME_TILES[0]!.body);
        expect(tile.querySelector('[data-role="cashtab-link"]')).not.toBeNull();
    });
});

describe('the-paste-box-types-example-addresses-then-rests', () => {
    /**
     * `doorTyping.ts`: the placeholder types three dummy addresses in turn,
     * then the instruction, and rests on it — never the value, stopped the
     * moment the box is touched, still under reduced motion.
     */
    const home = { route: { kind: 'home' as const }, overlay: { kind: 'idle' as const }, tokens: new Map() };

    it('types the samples and rests on the instruction', () => {
        vi.useFakeTimers();
        resetDoorTyping();
        const root = document.createElement('div');
        document.body.append(root);
        try {
            renderStall(root, home, handlers());
            const input = root.querySelector<HTMLInputElement>('.paste-in')!;
            expect(input.value).toBe('');
            vi.advanceTimersByTime(2000);
            const typed = input.placeholder;
            expect(typed.length).toBeGreaterThan(0);
            expect(copy.HOME_PASTE_SAMPLES[0]!.startsWith(typed)).toBe(true);
            vi.advanceTimersByTime(60_000);
            expect(input.placeholder).toBe(copy.HOME_PASTE_PLACEHOLDER);
            expect(input.value).toBe('');
        } finally {
            root.remove();
            vi.useRealTimers();
            resetDoorTyping();
        }
    });

    it('stops when the box is touched, and a repaint does not restart it', () => {
        vi.useFakeTimers();
        resetDoorTyping();
        const root = document.createElement('div');
        document.body.append(root);
        try {
            renderStall(root, home, handlers());
            const input = root.querySelector<HTMLInputElement>('.paste-in')!;
            vi.advanceTimersByTime(1500);
            input.dispatchEvent(new Event('focus'));
            expect(input.placeholder).toBe(copy.HOME_PASTE_PLACEHOLDER);
            vi.advanceTimersByTime(5000);
            expect(input.placeholder).toBe(copy.HOME_PASTE_PLACEHOLDER);
            renderStall(root, home, handlers());
            vi.advanceTimersByTime(5000);
            expect(root.querySelector<HTMLInputElement>('.paste-in')!.placeholder).toBe(copy.HOME_PASTE_PLACEHOLDER);
        } finally {
            root.remove();
            vi.useRealTimers();
            resetDoorTyping();
        }
    });

    it('is still under reduced motion', () => {
        vi.useFakeTimers();
        resetDoorTyping();
        const original = window.matchMedia;
        window.matchMedia = ((query: string) =>
            ({ matches: query.includes('reduce'), media: query }) as MediaQueryList) as typeof window.matchMedia;
        const root = document.createElement('div');
        document.body.append(root);
        try {
            renderStall(root, home, handlers());
            const input = root.querySelector<HTMLInputElement>('.paste-in')!;
            expect(input.placeholder).toBe(copy.HOME_PASTE_PLACEHOLDER);
            vi.advanceTimersByTime(5000);
            expect(input.placeholder).toBe(copy.HOME_PASTE_PLACEHOLDER);
        } finally {
            window.matchMedia = original;
            root.remove();
            vi.useRealTimers();
            resetDoorTyping();
        }
    });
});

describe('the-name-card-reads-the-whole-record-back', () => {
    /**
     * Round 16: the announcement under its chip, the look, and what is
     * worn — in three states. `worn` is empty both when nothing is worn and
     * when the holdings read never answered, so the row reads the holdings'
     * own answer first (§4: an empty answer and no answer are two things).
     */
    it('paints the announcement, the look and the worn set', () => {
        const worn = SHIPPED_ATTACHMENTS.filter((row) => row.themeId === DEFAULT_THEME_ID).slice(0, 2);
        const { root } = paint(
            idlePubkey({
                fetch: { kind: 'empty' },
                panel: 'studio',
                announcement: 'Back on the 10th — orders ship then',
                worn,
                heldTokens: new Set(worn.flatMap((row) => (row.tokenId === undefined ? [] : [row.tokenId]))),
            }),
        );
        const card = root.querySelector('[data-role="studio-card-name"]')!;
        const ann = card.querySelector('[data-role="studio-announcement-row"]')!;
        expect(ann.textContent).toContain(copy.ANNOUNCEMENT_CHIP);
        expect(ann.textContent).toContain('Back on the 10th — orders ship then');
        const wearing = card.querySelector('[data-role="studio-wearing-row"]')!;
        expect([...wearing.querySelectorAll('.wchip')].map((c) => c.textContent)).toEqual(worn.map((row) => row.label));
        expect(card.textContent).toContain(copy.DECOR_LEDE);
    });

    it('says nothing is worn only once the holdings answered, and not known before', () => {
        const known = paint(idlePubkey({ fetch: { kind: 'empty' }, panel: 'studio', worn: [], heldTokens: new Set() })).root;
        expect(known.querySelector('[data-role="studio-wearing-row"]')?.textContent).toContain(copy.STUDIO_WEARING_NONE);
        const unknown = paint(idlePubkey({ fetch: { kind: 'empty' }, panel: 'studio', worn: [] })).root;
        const row = unknown.querySelector('[data-role="studio-wearing-row"]')!;
        expect(row.textContent).toContain(copy.DECOR_ROW_UNKNOWN);
        expect(row.textContent).not.toContain(copy.STUDIO_WEARING_NONE);
        expect(unknown.querySelector('[data-role="studio-announcement-row"]')).toBeNull();
    });
});

describe('a-studio-row-does-not-call-an-unread-book-not-listed', () => {
    /**
     * The state line (round 16) is derived from what this load read: the
     * book only when it answered, the quote through `quoteFigure` under its
     * own role, the words and the shelf from the records. Over a failed
     * book a row says nothing about listing — never "not listed", which
     * would be our failure printed as the seller's inventory (§4).
     */
    const QUOTED = '33'.repeat(32);
    it('names the listing, the quote, the words and the shelf on a read book', () => {
        const { root } = paint(
            idlePubkey({
                fetch: { kind: 'offers', offers: [OFFER] },
                // A fungible meta: `isPriceable` is affirmative, and TEA carries no type.
                tokens: new Map([[TOKEN_ID, BEANS], [QUOTED, { ...TEA, tokenId: QUOTED, tokenType: BEANS.tokenType }]]),
                descriptions: new Map([[TOKEN_ID, 'Dark roast']]),
                shelves: new Map([[TOKEN_ID, 'Morning roast']]),
                prices: new Map([[QUOTED, { code: 'usd', exponent: 2, amount: 500n }]]),
                genesis: new Map([[QUOTED, 'attributed']]),
                panel: 'studio',
            }),
        );
        const rows = [...root.querySelectorAll('[data-role="studio-item"]')];
        const beans = rows.find((row) => row.getAttribute('data-token-id') === TOKEN_ID)!;
        const state = beans.querySelector('[data-role="studio-item-state"]')!;
        expect(state.textContent).toContain(copy.STUDIO_STATE_LISTED);
        expect(state.textContent).toContain(copy.STUDIO_STATE_WORDS);
        expect(state.textContent).toContain(`${copy.STUDIO_STATE_SHELF}: Morning roast`);
        expect(state.textContent).not.toContain(copy.STUDIO_STATE_NO_WORDS);
        const tea = rows.find((row) => row.getAttribute('data-token-id') === QUOTED)!;
        const teaState = tea.querySelector('[data-role="studio-item-state"]')!;
        expect(teaState.textContent).not.toContain(copy.STUDIO_STATE_LISTED);
        const figure = teaState.querySelector('[data-role="seller-price"]')!;
        expect(figure.textContent).toBe('$5.00');
        expect(teaState.textContent).toContain(copy.STUDIO_STATE_NO_WORDS);
        expect(teaState.textContent).not.toMatch(/NFT|not listed/i);
    });

    it('says nothing about listing over a book that never answered', () => {
        const { root } = paint(
            idlePubkey({
                fetch: { kind: 'plugin-missing', triedAtMs: 0, hosts: [] } as unknown as StallView['fetch'],
                tokens: new Map([[TOKEN_ID, BEANS]]),
                descriptions: new Map([[TOKEN_ID, 'Dark roast']]),
                panel: 'studio',
            }),
        );
        const state = root.querySelector('[data-role="studio-item-state"]')!;
        expect(state.textContent).not.toContain(copy.STUDIO_STATE_LISTED);
        expect(state.textContent).not.toMatch(/not listed/i);
        expect(state.textContent).toContain(copy.STUDIO_STATE_WORDS);
    });

    it('says a quote it cannot show is one, rather than dropping it', () => {
        const { root } = paint(
            idlePubkey({
                fetch: { kind: 'empty' },
                tokens: new Map([[QUOTED, { ...TEA, tokenId: QUOTED, tokenType: BEANS.tokenType }]]),
                prices: new Map([[QUOTED, { code: 'zzz', exponent: 2, amount: 500n }]]),
                panel: 'studio',
            }),
        );
        const state = root.querySelector('[data-role="studio-item-state"]')!;
        expect(state.textContent).toContain(copy.STUDIO_STATE_QUOTE_UNSHOWN);
        expect(state.querySelector('[data-role="seller-price"]')).toBeNull();
    });
});

describe('a-surcharge-rides-the-composed-figure-and-says-so', () => {
    /**
     * The seller's surcharge (`STLD` tag 0x04) is applied to the satoshis
     * this page composes — the figure, both links and the code are one
     * `bigint`, the rule `the-figure-on-screen-is-the-figure-in-the-link`
     * keeps — and it is said as the seller's record on its own node, never
     * inside the quote's: `seller-price` is the quote as written, and the
     * "=" moves to the surcharge line because the figure above is no longer
     * equal to the quote.
     */
    const sheet = (over: Partial<StallView> = {}) =>
        paint(payView({ overlay: { kind: 'pay', tokenId: TOKEN_ID }, payRate: PAY_RATE, ...over }));

    it('composes the surcharged satoshis into the figure, both links and the memo-bearing BIP21', () => {
        const { root } = sheet({
            prices: new Map([[TOKEN_ID, { ...QUOTE_USD, surchargePct: 5 }]]),
        });
        const base = satsForQuote(QUOTE_USD, 1n, PAY_RATE.rate)!;
        const sats = satsWithSurcharge(base, 5)!;
        expect(sats).toBe(26_250_000n);
        const figure = root.querySelector('[data-role="pay"] [data-role="price"]');
        expect(figure?.textContent).toBe(formatXec(sats));
        const memo = encodePaymentMemoHex(TOKEN_ID, 1n)!;
        expect(pressForUrl(root, 'pay-cashtab')).toBe(cashtabPayUrl(ADDR, sats, memo));
        expect(pressForUrl(root, 'pay-wallet')).toBe(payECashPayUrl(ADDR, sats, memo));
    });

    it('keeps the quote as written in its role and says the surcharge on its own node', () => {
        const { root } = sheet({
            prices: new Map([[TOKEN_ID, { ...QUOTE_USD, surchargePct: 5 }]]),
        });
        const quote = root.querySelector('[data-role="pay"] [data-role="seller-price"]');
        expect(quote?.textContent).toBe(copy.payQuoteAsWritten('$5.00'));
        expect(quote?.textContent).not.toContain('=');
        const line = root.querySelector('[data-role="pay"] [data-role="pay-surcharge"]') as HTMLElement;
        expect(line).not.toBeNull();
        expect(line.hidden).toBe(false);
        expect(line.textContent).toBe(copy.paySurchargeLine(5, '$5.25'));
        expect(line.textContent).not.toMatch(/\btax\b/i);
    });

    it('mounts the node hidden and keeps the "=" on the quote when the record carries none', () => {
        const { root } = sheet();
        const line = root.querySelector('[data-role="pay"] [data-role="pay-surcharge"]') as HTMLElement;
        expect(line.hidden).toBe(true);
        expect(line.textContent).toBe('');
        expect(
            root.querySelector('[data-role="pay"] [data-role="seller-price"]')?.textContent,
        ).toBe(copy.payQuoteEquals('$5.00'));
    });

    it('applies to an xec quote too, with no rate anywhere — and prints the quote as written, never the note', () => {
        const { root } = sheet({
            prices: new Map([[TOKEN_ID, { code: 'xec', exponent: 2, amount: 500_000n, surchargePct: 5 }]]),
        });
        expect(root.querySelector('[data-role="pay"] [data-role="rate"]')).toBeNull();
        expect(root.querySelector('[data-role="pay"] [data-role="price"]')?.textContent).toBe('5,250');
        // The 5,000 the seller signed must be on the sheet: with the figure
        // above composed, the XEC note ("the quote is the figure") would
        // attach "seller's quote" to this page's arithmetic (critic).
        const quote = root.querySelector('[data-role="pay"] [data-role="seller-price"]');
        expect(quote?.textContent).toBe(copy.payQuoteAsWritten('5,000.00 XEC'));
        expect(quote?.textContent).not.toBe(copy.PAY_XEC_QUOTE_NOTE);
        const line = root.querySelector('[data-role="pay"] [data-role="pay-surcharge"]') as HTMLElement;
        expect(line.hidden).toBe(false);
        expect(line.textContent).toBe(copy.paySurchargeLine(5, '5,250.00 XEC'));
        // Without a surcharge the note stands, as before.
        const bare = sheet({ prices: new Map([[TOKEN_ID, { code: 'xec', exponent: 2, amount: 500_000n }]]) });
        expect(bare.root.querySelector('[data-role="pay"] [data-role="seller-price"]')?.textContent).toBe(
            copy.PAY_XEC_QUOTE_NOTE,
        );
    });

    it('says how the tolerance and the surcharge compose, only when both are on the record', () => {
        const both = sheet({
            prices: new Map([[TOKEN_ID, { ...QUOTE_USD, tolerancePct: 2, surchargePct: 5 }]]),
        });
        expect(both.root.textContent).toContain(copy.PAY_FINE_SURCHARGE_TOLERANCE);
        const one = sheet({ prices: new Map([[TOKEN_ID, { ...QUOTE_USD, surchargePct: 5 }]]) });
        expect(one.root.textContent).not.toContain(copy.PAY_FINE_SURCHARGE_TOLERANCE);
        // An XEC quote mounts no tolerance line (§5), so it gets no sentence
        // about one either, whatever bytes the record carries.
        const xec = sheet({
            prices: new Map([[TOKEN_ID, { code: 'xec', exponent: 2, amount: 500_000n, tolerancePct: 2, surchargePct: 5 }]]),
        });
        expect(xec.root.querySelector('[data-role="pay-tolerance"]')).toBeNull();
        expect(xec.root.textContent).not.toContain(copy.PAY_FINE_SURCHARGE_TOLERANCE);
        // And it is this page's reading, never the record's rule.
        expect(copy.PAY_FINE_SURCHARGE_TOLERANCE).toMatch(/^This page /);
    });
});

describe('every-quote-surface-prints-the-surcharge-line', () => {
    /**
     * A surcharge (`STLD` tag 0x04) is a fact about the quote, so every
     * surface that prints `seller-price` says it beside the figure, in the
     * seller's own words — the row, the face, the printed tag and its PNG,
     * the stream card, the studio row and the editor's read-back (the wall
     * is window.test.ts's) — under its own role `quote-surcharge`, never
     * inside the `seller-price` node (the quote as written, the audit's key)
     * and never as a composed figure: composing is the pay sheet's, where a
     * quantity and a rate exist. Three of these surfaces are unattended
     * (paper, stream, wall), which is why the byte lives on the quote's own
     * record and not on the stall's (D5, 2026-09-21). Absent is "no
     * surcharge stated": no byte, no node, on every surface.
     */
    const SURCHARGED = { ...QUOTE_USD, surchargePct: 5 };
    const LINE = copy.quoteSurchargeLine(5);
    const attributed = { genesis: new Map([[TOKEN_ID, 'attributed' as const]]) };

    it('the row says it in the foot, after the words and before the provenance sentence', () => {
        const { root } = paint(
            payView({
                prices: new Map([[TOKEN_ID, SURCHARGED]]),
                descriptions: new Map([[TOKEN_ID, 'Half kilo of beans']]),
                ...attributed,
            }),
        );
        const row = root.querySelector('[data-role="pay-row"]')!;
        expect(row.querySelector('[data-role="seller-price"]')?.textContent).toBe('$5.00');
        expect(row.querySelector('.item-head [data-role="quote-surcharge"]')).toBeNull();
        const foot = row.querySelector('.item-foot')!;
        expect(
            [...foot.children].map((node) => node.getAttribute('data-role')),
        ).toEqual(['quote-words', 'quote-surcharge', 'quote-minted']);
        expect(foot.querySelector('[data-role="quote-surcharge"]')?.textContent).toBe(LINE);
    });

    it('the face says it under the figure, before Pay', () => {
        const { root } = paint(
            quoteView({
                prices: new Map([[TOKEN_ID, SURCHARGED]]),
                overlay: { kind: 'item', tokenId: TOKEN_ID, rail: 'quotes' },
            }),
        );
        const face = root.querySelector('[data-role="item-face"]')!;
        const line = face.querySelector('[data-role="quote-surcharge"]');
        expect(line?.textContent).toBe(LINE);
        expect(face.querySelector('.face-x')!.nextElementSibling).toBe(line);
        expect(line!.nextElementSibling?.getAttribute('data-role')).toBe('pay-open');
        expect(face.querySelector('[data-role="seller-price"]')?.textContent).toBe('$5.00');
    });

    it('the printed tag and its PNG carry it right after the figure', () => {
        window.history.pushState({}, '', `/s/${ADDR}`);
        const { root } = paint(
            tagView({
                prices: new Map([[TOKEN_ID, SURCHARGED]]),
                overlay: { kind: 'poster', format: 'tag', tokenId: TOKEN_ID },
            }),
        );
        const page = root.querySelector('.poster-tag')!;
        const line = page.querySelector('.tag-surcharge');
        expect(line?.textContent).toBe(LINE);
        expect(line?.getAttribute('data-role')).toBe('quote-surcharge');
        expect(page.querySelector('.tag-figure')!.nextElementSibling).toBe(line);
        expect(page.querySelector('[data-role="seller-price"]')?.textContent).toBe('$5.00');
        expect(lastDrawnPosterSpec()?.item?.surcharge).toBe(LINE);
    });

    it('the stream card carries it, in its one-line form, between the figure and the pay line, still with no rate', () => {
        const { root } = paint(
            quoteCardView({
                prices: new Map([[TOKEN_ID, { ...USD_QUOTE, surchargePct: 5 }]]),
                fiatCode: 'usd',
                fiatRate: scaleRate(0.00002),
            }),
        );
        const card = root.querySelector('.bc-ext') as HTMLElement;
        // The plate's own one-line form: the chip above it says whose.
        const streamLine = copy.streamSurchargeLine(5);
        expect(card.querySelector('[data-role="quote-surcharge"]')?.textContent).toBe(streamLine);
        expect(card.textContent).toBe(
            `${BEANS.name}${copy.SELLER_QUOTE_CHIP}$5.00${streamLine}${copy.BROADCAST_QUOTE_LINE}`,
        );
        expect(root.querySelector('[data-role="rate"]')).toBeNull();
        expect(root.querySelector('[data-role="price"]')).toBeNull();
    });

    it('the studio row says it beside the quote it reads back', () => {
        const { root } = paint(
            idlePubkey({
                fetch: { kind: 'offers', offers: [OFFER] },
                tokens: new Map([[TOKEN_ID, BEANS]]),
                prices: new Map([[TOKEN_ID, SURCHARGED]]),
                ...attributed,
                panel: 'studio',
            }),
        );
        const state = root.querySelector('[data-role="studio-item-state"]')!;
        expect(state.querySelector('[data-role="seller-price"]')?.textContent).toBe('$5.00');
        expect(state.querySelector('[data-role="quote-surcharge"]')?.textContent).toBe(LINE);
    });

    it('the editor reads it back under the published price, in the sheet and never the rail behind it', () => {
        const { root } = describeSheetOf({ prices: new Map([[TOKEN_ID, SURCHARGED]]) });
        const back = root.querySelector('[data-role="describe"] [data-role="quote-surcharge"]') as HTMLElement;
        expect(back).not.toBeNull();
        expect(back.hidden).toBe(false);
        expect(back.textContent).toBe(LINE);
        expect(
            root.querySelector('[data-role="describe"] [data-role="seller-price"]')?.textContent,
        ).toBe(copy.sellerPrice('5.00', 'USD'));
        const none = describeSheetOf();
        const bare = none.root.querySelector('[data-role="describe"] [data-role="quote-surcharge"]') as HTMLElement;
        expect(bare.hidden).toBe(true);
        expect(bare.textContent).toBe('');
    });

    it('no byte, no node: every surface stays as it was', () => {
        window.history.pushState({}, '', `/s/${ADDR}`);
        const screens = [
            paint(payView({ descriptions: new Map([[TOKEN_ID, 'Half kilo of beans']]), ...attributed })).root,
            paint(quoteView({ overlay: { kind: 'item', tokenId: TOKEN_ID, rail: 'quotes' } })).root,
            paint(tagView({ overlay: { kind: 'poster', format: 'tag', tokenId: TOKEN_ID } })).root,
            paint(quoteCardView()).root,
            paint(
                idlePubkey({
                    fetch: { kind: 'offers', offers: [OFFER] },
                    tokens: new Map([[TOKEN_ID, BEANS]]),
                    prices: new Map([[TOKEN_ID, QUOTE_USD]]),
                    panel: 'studio',
                }),
            ).root,
        ];
        for (const root of screens) {
            expect(root.querySelector('[data-role="seller-price"]'), 'the surface prints a quote').not.toBeNull();
            expect(root.querySelector('[data-role="quote-surcharge"]:not([hidden])')).toBeNull();
            expect(root.textContent).not.toMatch(/surcharge/i);
        }
        expect(lastDrawnPosterSpec()?.item?.surcharge).toBeUndefined();
    });
});

describe('the-surcharge-field-prefills-visibly-and-names-itself', () => {
    /**
     * `STLD` tag 0x04 on the describe sheet (D5, 2026-09-21). The field
     * stands above the fold — never under "More" — opens empty, writes the
     * byte only over a price and only once a whole percent is typed, on
     * every unit, and the "Publishes:" line names it; the encoder, the meter
     * and the summary read one record. The prefill is the one thing that
     * differs from the tolerance's "nothing by default": what this browser
     * last handed to a wallet on this stall fills an EMPTY field, visibly
     * and said so, and a published byte always wins over it.
     */
    const sheet = (over: Partial<StallView> = {}) =>
        paint(
            idlePubkey({
                fetch: { kind: 'offers', offers: [OFFER] },
                tokens: new Map([[TOKEN_ID, BEANS]]),
                overlay: { kind: 'describe' },
                stallName: 'Riverside Goods',
                ...over,
            }),
        );
    const field = (root: HTMLElement) => root.querySelector('[data-role="describe-surcharge"]') as HTMLInputElement;
    const note = (root: HTMLElement) => root.querySelector('[data-role="describe-surcharge-note"]')?.textContent;
    const hexOf = (root: HTMLElement) => root.querySelector('[data-role="describe-hex"]')?.textContent;
    const typeInto = (input: HTMLInputElement | HTMLTextAreaElement, value: string) => {
        input.value = value;
        input.dispatchEvent(new Event('input'));
    };
    const priced = (surchargePct?: number) => ({
        code: 'usd' as const,
        exponent: 2,
        amount: 1250n,
        ...(surchargePct === undefined ? {} : { surchargePct }),
    });

    it('stands above the fold, opens empty, and writes the byte only once a percent is typed over a price', () => {
        const { root } = sheet();
        const input = field(root);
        expect(input).not.toBeNull();
        expect(input.closest('details'), 'never under More').toBeNull();
        expect(input.value).toBe('');
        expect(input.placeholder).toBe(copy.DESC_SURCHARGE_PLACEHOLDER);
        expect(note(root)).toBe(copy.DESC_SURCHARGE_HINT);
        const control = root.querySelector('[data-role="describe-cashtab"]')!;
        expect(input.compareDocumentPosition(control) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
        // A percent with no price goes nowhere — and the note says so rather
        // than leaving a value on screen that the record does not carry.
        typeInto(input, '5');
        expect(root.querySelector('[data-role="describe-summary"]')?.textContent).not.toContain(copy.SUMMARY_SURCHARGE);
        expect(note(root)).toBe(copy.DESC_SURCHARGE_NO_PRICE);
        typeInto(root.querySelector('[data-role="describe-price"]') as HTMLInputElement, '12.50');
        expect(note(root)).toBe(copy.DESC_SURCHARGE_HINT);
        // The hint says whose arithmetic this is: a buyer paying by another
        // route pays the quote (the memo's own sentence, §1).
        expect(copy.DESC_SURCHARGE_HINT).toContain('another route pays the quote');
        expect(hexOf(root)).toBe(encodeDescriptionHex(TOKEN_ID, '', { price: priced(5) }));
        expect(root.querySelector('[data-role="describe-summary"]')?.textContent).toContain(
            `${copy.SUMMARY_SURCHARGE} ${copy.surchargePercent(5)}`,
        );
        typeInto(input, '');
        expect(hexOf(root)).toBe(encodeDescriptionHex(TOKEN_ID, '', { price: priced() }));
        expect(root.querySelector('[data-role="describe-summary"]')?.textContent).not.toContain(copy.SUMMARY_SURCHARGE);
    });

    it('refuses anything but a whole percent from 1 to 100, in its own sentence, and signs nothing', () => {
        const { root } = sheet();
        typeInto(root.querySelector('[data-role="describe-price"]') as HTMLInputElement, '12.50');
        const err = root.querySelector('[data-role="describe-invalid"]') as HTMLElement;
        const link = root.querySelector('[data-role="describe-cashtab"]') as HTMLElement;
        for (const bad of ['0', '101', '5.5', '5%', 'abc', '-5']) {
            typeInto(field(root), bad);
            expect(err.hidden, bad).toBe(false);
            expect(err.textContent, bad).toBe(copy.DESC_SURCHARGE_REFUSED);
            expect(link.hidden, bad).toBe(true);
            expect(root.querySelector('[data-role="describe-hex"]')?.textContent).toBe('');
        }
        typeInto(field(root), '100');
        expect(err.hidden).toBe(true);
        expect(link.hidden).toBe(false);
        expect(hexOf(root)).toBe(encodeDescriptionHex(TOKEN_ID, '', { price: priced(100) }));
    });

    it('a refused surcharge alone still says why, and never leaves a dead sheet', () => {
        // "0" is what a seller types for none. With every other field blank
        // the record used to read as empty — controls hidden, counter
        // "Nothing to publish yet", no sentence — the failure shape the price
        // field's own `!priceRefused` exists to prevent (critic, 2026-09-21).
        const { root } = sheet();
        typeInto(field(root), '0');
        const err = root.querySelector('[data-role="describe-invalid"]') as HTMLElement;
        expect(err.hidden).toBe(false);
        expect(err.textContent).toBe(copy.DESC_SURCHARGE_REFUSED);
        expect(root.querySelector('[data-role="describe-summary"]')?.textContent).not.toBe(copy.SUMMARY_NOTHING);
        expect((root.querySelector('[data-role="describe-cashtab"]') as HTMLElement).hidden).toBe(true);
        typeInto(field(root), '');
        expect(err.hidden).toBe(true);
    });

    it('applies on an xec quote too, where the tolerance does not', () => {
        const { root } = sheet();
        const unit = root.querySelector('[data-role="describe-unit"]') as HTMLSelectElement;
        unit.value = 'xec';
        unit.dispatchEvent(new Event('change', { bubbles: true }));
        typeInto(root.querySelector('[data-role="describe-price"]') as HTMLInputElement, '450.00');
        typeInto(field(root), '5');
        expect((root.querySelector('[data-role="describe-tolerance"]') as HTMLElement).hidden).toBe(true);
        expect((root.querySelector('[data-role="describe-surcharge-field"]') as HTMLElement).hidden).toBe(false);
        expect(hexOf(root)).toBe(
            encodeDescriptionHex(TOKEN_ID, '', {
                price: { code: 'xec', exponent: 2, amount: 45_000n, surchargePct: 5 },
            }),
        );
    });

    it('reads a published byte back, restates it untouched, lets the seller clear it, and it beats the browser’s memory', () => {
        const published = { ...QUOTE_USD, surchargePct: 7 };
        const { root } = sheet({ prices: new Map([[TOKEN_ID, published]]), rememberedSurcharge: 5 });
        expect(field(root).value).toBe('7');
        expect(note(root)).toBe(copy.DESC_SURCHARGE_HINT);
        expect(hexOf(root)).toBe(encodeDescriptionHex(TOKEN_ID, '', { price: published }));
        // Untouched, the tag shortcut still stands: the form is the record.
        expect((root.querySelector('[data-role="describe-tag"]') as HTMLElement).hidden).toBe(false);
        typeInto(field(root), '');
        expect(hexOf(root)).toBe(encodeDescriptionHex(TOKEN_ID, '', { price: QUOTE_USD }));
        expect((root.querySelector('[data-role="describe-tag"]') as HTMLElement).hidden).toBe(true);
    });

    it('prefills an empty field from what this browser last signed on this stall, says so until touched, and "none" leaves it empty', () => {
        const { root } = sheet({ rememberedSurcharge: 5 });
        expect(field(root).value).toBe('5');
        expect(note(root)).toBe(copy.descSurchargePrefilled(5));
        typeInto(root.querySelector('[data-role="describe-price"]') as HTMLInputElement, '12.50');
        expect(hexOf(root)).toBe(encodeDescriptionHex(TOKEN_ID, '', { price: priced(5) }));
        expect(root.querySelector('[data-role="describe-summary"]')?.textContent).toContain(
            `${copy.SUMMARY_SURCHARGE} ${copy.surchargePercent(5)}`,
        );
        typeInto(field(root), '8');
        expect(note(root)).toBe(copy.DESC_SURCHARGE_HINT);
        // A published quote WITHOUT the byte is not a new quote: it opens
        // empty and is restated verbatim, byte or no byte, like the
        // tolerance's rule — so the tag shortcut stands and a seller fixing a
        // typo in the words arms exactly the record they published. The
        // narrow reading of D5 (critic, 2026-09-21); the wide one — fill it
        // here too — is the owner's to take.
        const over = sheet({ prices: new Map([[TOKEN_ID, QUOTE_USD]]), rememberedSurcharge: 5 });
        expect(field(over.root).value).toBe('');
        expect(note(over.root)).toBe(copy.DESC_SURCHARGE_HINT);
        expect(hexOf(over.root)).toBe(encodeDescriptionHex(TOKEN_ID, '', { price: QUOTE_USD }));
        expect((over.root.querySelector('[data-role="describe-tag"]') as HTMLElement).hidden).toBe(false);
        const none = sheet({ rememberedSurcharge: 'none' });
        expect(field(none.root).value).toBe('');
        expect(note(none.root)).toBe(copy.DESC_SURCHARGE_HINT);
    });

    it('is hidden over a price this sheet only carries forward, and the byte rides that record verbatim', () => {
        const other = { code: 'zzz', exponent: 2, amount: 900n, surchargePct: 9 } as const;
        const { root } = sheet({ prices: new Map([[TOKEN_ID, other]]), rememberedSurcharge: 5 });
        expect((root.querySelector('[data-role="describe-surcharge-field"]') as HTMLElement).hidden).toBe(true);
        typeInto(root.querySelector('[data-role="describe-text"]') as HTMLTextAreaElement, 'New words');
        expect(hexOf(root)).toBe(encodeDescriptionHex(TOKEN_ID, 'New words', { price: other }));
        // And the summary names the byte the record carries: a line that
        // omitted a field the encoder was handed would under-report the
        // record being signed (the `0x04` fiat-hint rule on the name sheet).
        expect(root.querySelector('[data-role="describe-summary"]')?.textContent).toContain(
            `${copy.SUMMARY_SURCHARGE} ${copy.surchargePercent(9)}`,
        );
    });

    it('a press of either sign control remembers the byte, or that there was none — never for words alone or a removal', () => {
        const remember = vi.fn();
        const root = document.createElement('div');
        renderStall(
            root,
            idlePubkey({
                fetch: { kind: 'offers', offers: [OFFER] },
                tokens: new Map([[TOKEN_ID, BEANS]]),
                descriptions: new Map([[TOKEN_ID, 'Dark roast']]),
                overlay: { kind: 'describe' },
                stallName: 'Riverside Goods',
            }),
            { ...handlers(), onRememberSurcharge: remember },
        );
        const press = (role: string) => {
            const link = root.querySelector(`[data-role="${role}"]`) as HTMLAnchorElement;
            link.addEventListener('click', (e) => e.preventDefault(), { once: true });
            link.click();
        };
        // Words alone: nothing to remember.
        press('describe-cashtab');
        expect(remember).not.toHaveBeenCalled();
        typeInto(root.querySelector('[data-role="describe-price"]') as HTMLInputElement, '12.50');
        press('describe-cashtab');
        expect(remember).toHaveBeenLastCalledWith('none');
        typeInto(field(root), '5');
        press('describe-pay');
        expect(remember).toHaveBeenLastCalledWith(5);
        expect(remember).toHaveBeenCalledTimes(2);
        // Removal mode: the record carries no quote, so nothing is remembered.
        (root.querySelector('[data-role="describe-remove"]') as HTMLButtonElement).click();
        press('describe-cashtab');
        expect(remember).toHaveBeenCalledTimes(2);
    });

    it('a middle-click on a sign control remembers, a right-click remembers nothing', () => {
        // `auxclick` fires for every non-primary button: the middle one
        // follows the link, the right one opens a menu and hands nothing to
        // a wallet (critic, 2026-09-21).
        const remember = vi.fn();
        const root = document.createElement('div');
        renderStall(
            root,
            idlePubkey({
                fetch: { kind: 'offers', offers: [OFFER] },
                tokens: new Map([[TOKEN_ID, BEANS]]),
                overlay: { kind: 'describe' },
                stallName: 'Riverside Goods',
            }),
            { ...handlers(), onRememberSurcharge: remember },
        );
        typeInto(root.querySelector('[data-role="describe-price"]') as HTMLInputElement, '12.50');
        typeInto(field(root), '5');
        const link = root.querySelector('[data-role="describe-cashtab"]') as HTMLAnchorElement;
        link.dispatchEvent(new MouseEvent('auxclick', { button: 2, bubbles: true }));
        expect(remember).not.toHaveBeenCalled();
        link.dispatchEvent(new MouseEvent('auxclick', { button: 1, bubbles: true }));
        expect(remember).toHaveBeenCalledWith(5);
    });

    it('a record this sheet only carries forward remembers nothing: the field was never on screen', () => {
        const remember = vi.fn();
        const root = document.createElement('div');
        const other = { code: 'zzz', exponent: 2, amount: 900n, surchargePct: 9 } as const;
        renderStall(
            root,
            idlePubkey({
                fetch: { kind: 'offers', offers: [OFFER] },
                tokens: new Map([[TOKEN_ID, BEANS]]),
                prices: new Map([[TOKEN_ID, other]]),
                overlay: { kind: 'describe' },
                stallName: 'Riverside Goods',
            }),
            { ...handlers(), onRememberSurcharge: remember },
        );
        typeInto(root.querySelector('[data-role="describe-text"]') as HTMLTextAreaElement, 'New words');
        const link = root.querySelector('[data-role="describe-cashtab"]') as HTMLAnchorElement;
        link.addEventListener('click', (e) => e.preventDefault(), { once: true });
        link.click();
        expect(remember).not.toHaveBeenCalled();
    });

    it('a second quote in the same sheet opens with the first one’s surcharge', () => {
        // The view's memory is a paint-time snapshot and this sheet holds the
        // live paint, so the press updates the sheet's own closure too — or
        // quoting three tokens in one sitting would prefill none of them
        // (critic, 2026-09-21).
        const other = '77'.repeat(32);
        const root = document.createElement('div');
        renderStall(
            root,
            idlePubkey({
                fetch: {
                    kind: 'offers',
                    offers: [OFFER, { ...OFFER, outpoint: { txid: 'bc'.repeat(32), outIdx: 1 }, tokenId: other }],
                },
                tokens: new Map([
                    [TOKEN_ID, BEANS],
                    [other, { ...BEANS, tokenId: other, name: 'Green Tea' }],
                ]),
                overlay: { kind: 'describe', tokenId: TOKEN_ID },
                stallName: 'Riverside Goods',
            }),
            { ...handlers(), onRememberSurcharge: vi.fn() },
        );
        const picker = root.querySelector('[data-role="describe-token"]') as HTMLSelectElement;
        expect(field(root).value).toBe('');
        typeInto(root.querySelector('[data-role="describe-price"]') as HTMLInputElement, '12.50');
        typeInto(field(root), '5');
        const link = root.querySelector('[data-role="describe-pay"]') as HTMLAnchorElement;
        link.addEventListener('click', (e) => e.preventDefault(), { once: true });
        link.click();
        picker.value = other;
        picker.dispatchEvent(new Event('change'));
        expect(picker.value).toBe(other);
        expect(field(root).value).toBe('5');
        expect(note(root)).toBe(copy.descSurchargePrefilled(5));
        // And a quote handed over without one leaves the next token empty.
        typeInto(root.querySelector('[data-role="describe-price"]') as HTMLInputElement, '3.00');
        typeInto(field(root), '');
        link.addEventListener('click', (e) => e.preventDefault(), { once: true });
        link.click();
        picker.value = TOKEN_ID;
        picker.dispatchEvent(new Event('change'));
        expect(field(root).value).toBe('');
        expect(note(root)).toBe(copy.DESC_SURCHARGE_HINT);
    });

    it('names the surcharge when the shared record overflows, with the maxima the encoder pins', () => {
        const { root } = sheet();
        typeInto(
            root.querySelector('[data-role="describe-text"]') as HTMLTextAreaElement,
            'D'.repeat(MAX_PRICED_DESCRIPTION_BYTES + 1),
        );
        typeInto(root.querySelector('[data-role="describe-price"]') as HTMLInputElement, '12.50');
        typeInto(field(root), '5');
        const err = root.querySelector('[data-role="describe-invalid"]') as HTMLElement;
        expect(err.hidden).toBe(false);
        expect(err.textContent).toBe(copy.DESC_OVER_BUDGET_SURCHARGE);
        expect(copy.DESC_OVER_BUDGET_SURCHARGE).toContain(String(MAX_PRICED_DESCRIPTION_BYTES - 3));
        expect(copy.DESC_OVER_BUDGET_SURCHARGE).toContain(String(MAX_PRICED_SHELVED_DESCRIPTION_BYTES - 3));
        expect(copy.DESC_OVER_BUDGET_SURCHARGE).toContain(String(MAX_SURCHARGE_DESCRIPTION_BYTES));
        expect(copy.DESC_OVER_BUDGET_SURCHARGE).toContain(String(MAX_SURCHARGE_SHELVED_DESCRIPTION_BYTES));
        expect(MAX_SURCHARGE_DESCRIPTION_BYTES).toBe(MAX_PRICED_DESCRIPTION_BYTES - 6);
    });
});

describe('the-studio-says-what-this-browser-remembers-and-forgets-it', () => {
    /**
     * §2's second named storage exception is listed where the first one is:
     * the Studio's "This browser" block says what the next describe sheet
     * opens with, in words, and carries the one control that forgets it.
     * Absent when nothing is remembered — a line about nothing is noise.
     */
    const studio = (over: Partial<StallView> = {}) => {
        const forget = vi.fn();
        const root = document.createElement('div');
        renderStall(
            root,
            idlePubkey({
                fetch: { kind: 'offers', offers: [OFFER] },
                tokens: new Map([[TOKEN_ID, BEANS]]),
                panel: 'studio',
                ...over,
            }),
            { ...handlers(), onForgetSurcharge: forget },
        );
        return { root, forget };
    };

    it('says the remembered percent, or that none is remembered, beside the default-stall control', () => {
        const pct = studio({ rememberedSurcharge: 5 });
        const pref = pct.root.querySelector('.studio-browser')!;
        expect(pref.querySelector('[data-role="studio-surcharge-memory"]')?.textContent).toBe(copy.studioSurchargeMemory(5));
        const none = studio({ rememberedSurcharge: 'none' });
        expect(none.root.querySelector('[data-role="studio-surcharge-memory"]')?.textContent).toBe(
            copy.STUDIO_SURCHARGE_MEMORY_NONE,
        );
        const nothing = studio();
        expect(nothing.root.querySelector('[data-role="studio-surcharge-memory"]')).toBeNull();
        expect(nothing.root.querySelector('[data-role="studio-forget-surcharge"]')).toBeNull();
    });

    it('the forget control calls the handler, and wears the mini dress that has the 44px floor', () => {
        const { root, forget } = studio({ rememberedSurcharge: 5 });
        const button = root.querySelector('[data-role="studio-forget-surcharge"]') as HTMLButtonElement;
        expect(button.textContent).toBe(copy.STUDIO_FORGET_SURCHARGE);
        expect(button.getAttribute('aria-label')).toBe(copy.STUDIO_FORGET_SURCHARGE_LABEL);
        expect(button.classList.contains('mini')).toBe(true);
        button.click();
        expect(forget).toHaveBeenCalledTimes(1);
    });
});

describe('the-stream-card-counts-the-surcharge-in-what-a-scan-pays', () => {
    /**
     * Two comparators in `broadcast.ts` read `TokenPrice` (critic,
     * 2026-09-21): the dust gate decides whether a scan can reach a payment
     * at all, and the figure string is what a pulse compares. Both are about
     * what the landing page composes, which includes the surcharge.
     */
    it('a surcharge that lifts an xec quote over the dust floor makes it a card', () => {
        const under = paint(
            quoteCardView({ prices: new Map([[TOKEN_ID, { code: 'xec', exponent: 2, amount: 500n }]]) }),
        ).root;
        expect(under.querySelector('[data-role="seller-price"]')).toBeNull();
        const lifted = paint(
            quoteCardView({
                prices: new Map([[TOKEN_ID, { code: 'xec', exponent: 2, amount: 500n, surchargePct: 10 }]]),
            }),
        ).root;
        expect(satsWithSurcharge(500n, 10)).toBe(550n);
        expect(lifted.querySelector('[data-role="seller-price"]')?.textContent).toBe(`5.00 ${copy.XEC}`);
        expect(lifted.querySelector('[data-role="quote-surcharge"]')?.textContent).toBe(copy.streamSurchargeLine(10));
    });

    it('a republish that moves only the percent is a figure change', () => {
        const at = (surchargePct?: number) =>
            broadcastFigure({
                kind: 'quote',
                tokenId: TOKEN_ID,
                price: { code: 'usd', exponent: 2, amount: 500n, ...(surchargePct === undefined ? {} : { surchargePct }) },
            } as Parameters<typeof broadcastFigure>[0]);
        expect(at(5)).not.toBe(at());
        expect(at(5)).not.toBe(at(20));
        expect(at(5)).toBe(at(5));
    });
});

/*
 * "Pay several" (2026-09-21, the basket round's step 3): the strip under the
 * rail tabs, the rows' three modes, and the sheet over the lot.
 */
describe('the-pay-several-strip-sits-under-the-tabs-and-opens-a-tray', () => {
    const OTHER = '77'.repeat(32);
    const twoQuotes = (over: Partial<StallView> = {}) =>
        paint(
            payView({
                tokens: new Map([
                    [TOKEN_ID, BEANS],
                    [OTHER, { ...BEANS, tokenId: OTHER, name: 'Green Tea' }],
                ]),
                prices: new Map([
                    [TOKEN_ID, { ...QUOTE_USD, surchargePct: 5 }],
                    [OTHER, { code: 'xec', exponent: 2, amount: 500_000n }],
                ]),
                ...over,
            }),
        );

    it('paints the strip in the tabs’ dress, closed by default, with nothing built in the tray', () => {
        const { root } = paint(payView());
        const tabs = root.querySelector('[data-role="shop-tabs"]')!;
        const strip = root.querySelector('[data-role="selection-strip"]') as HTMLElement;
        expect(strip).not.toBeNull();
        expect(strip.classList.contains('seg')).toBe(true);
        expect(strip.getAttribute('role')).toBe('group');
        expect(tabs.compareDocumentPosition(strip) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
        const toggle = strip.querySelector('[data-role="selection-toggle"]') as HTMLButtonElement;
        expect(toggle.textContent).toBe(copy.SELECTION_OPEN);
        expect(toggle.getAttribute('aria-pressed')).toBe('false');
        expect(strip.querySelector('.sel-tray')?.getAttribute('aria-hidden')).toBe('true');
        expect(strip.querySelector('.sel-tray-in')?.childElementCount, 'the tray is not built while closed').toBe(0);
        expect(root.querySelector('[data-role="pay-open"]'), 'Pay stays on the row while closed').not.toBeNull();
        // Never sticky: read statically.
        const css = readFileSync(join(UI_DIR, 'stall.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
        const block = /\.sel-strip\s*\{([^}]*)\}/.exec(css)![1]!;
        expect(block).not.toMatch(/position\s*:/);
    });

    it('is not painted on a rail with nothing to choose', () => {
        const { root } = paint(payView({ prices: new Map() }));
        expect(root.querySelector('[data-role="selection-strip"]')).toBeNull();
    });

    it('open and empty, it says to add items; with items it names them, counts them and totals them in the seller’s unit', () => {
        const empty = paint(payView({ selectionOpen: true, selection: new Map() })).root;
        expect(empty.querySelector('.sel-tray')?.getAttribute('aria-hidden')).toBe('false');
        expect(empty.querySelector('.sel-empty')?.textContent).toBe(copy.SELECTION_EMPTY);
        expect(empty.querySelector('[data-role="selection-total"]')).toBeNull();
        const { root } = twoQuotes({ selectionOpen: true, selection: new Map([[TOKEN_ID, 2n]]) });
        const strip = root.querySelector('[data-role="selection-strip"]')!;
        expect(strip.querySelector('[data-role="selection-toggle"]')?.textContent).toBe(copy.selectionOpenCount(2));
        expect(strip.querySelector('[data-role="selection-names"]')?.textContent).toBe('Roasted Beans ×2');
        expect(strip.querySelector('.sel-count')?.textContent).toContain(copy.selectionCountLine(2));
        expect(strip.querySelector('[data-role="selection-clear"]')?.textContent).toBe(copy.SELECTION_CLEAR);
        // 2 × ($5.00 + 5% = $5.25) = $10.50 — a glance in the seller's unit, surcharge included.
        expect(strip.querySelector('[data-role="selection-total"]')?.textContent).toBe('$10.50');
        expect(strip.querySelector('.sel-note')?.textContent).toBe(copy.SELECTION_NOTE_SURCHARGE);
        expect(strip.querySelector('[data-role="pay-several-open"]')?.textContent).toBe(copy.SELECTION_PAY);
        // The strip carries no covenant price and no seller-price node.
        expect(strip.querySelector('[data-role="price"]')).toBeNull();
        expect(strip.querySelector('[data-role="seller-price"]')).toBeNull();
    });

    it('says once, by name, that a re-read took a chosen item out — even when it was the last quote', () => {
        const { root } = paint(payView({ selectionOpen: true, selection: new Map(), selectionDropped: [TOKEN_ID] }));
        expect(root.querySelector('[data-role="selection-dropped"]')?.textContent).toBe(
            copy.selectionDroppedItems('Roasted Beans', 1),
        );
        const last = paint(payView({ prices: new Map(), selectionOpen: true, selection: new Map(), selectionDropped: [TOKEN_ID] })).root;
        expect(last.querySelector('[data-role="selection-dropped"]')?.textContent).toBe(
            copy.selectionDroppedItems('Roasted Beans', 1),
        );
        const quiet = paint(payView({ selectionOpen: true, selection: new Map() })).root;
        expect(quiet.querySelector('[data-role="selection-dropped"]')).toBeNull();
    });
});

describe('a-quote-row-in-selection-mode-builds-no-pay-and-a-stepper', () => {
    const OTHER = '77'.repeat(32);
    const twoQuotes = (over: Partial<StallView> = {}) =>
        paint(
            payView({
                tokens: new Map([
                    [TOKEN_ID, BEANS],
                    [OTHER, { ...BEANS, tokenId: OTHER, name: 'Green Tea' }],
                ]),
                prices: new Map([
                    [TOKEN_ID, { ...QUOTE_USD, surchargePct: 5 }],
                    [OTHER, { code: 'xec', exponent: 2, amount: 500_000n }],
                ]),
                ...over,
            }),
        );
    const rowOf = (root: HTMLElement, tokenId: string) =>
        [...root.querySelectorAll<HTMLElement>('[data-role="pay-row"]')].find(
            (row) => row.querySelector('[data-focus-key]')?.getAttribute('data-focus-key')?.endsWith(tokenId),
        )!;

    it('in the selection’s unit the row loses Pay and gains a stepper; the count and the line follow the count', () => {
        const { root } = twoQuotes({ selectionOpen: true, selection: new Map([[TOKEN_ID, 2n]]) });
        const row = rowOf(root, TOKEN_ID);
        expect(row.querySelector('[data-role="pay-open"]'), 'Pay is not built').toBeNull();
        expect(row.querySelector('.item-head')?.classList.contains('sel-in')).toBe(true);
        expect(row.querySelector('[data-role="seller-price"]')?.textContent).toBe('$5.00');
        const line = row.querySelector('.item-foot [data-role="selection-line"]')!;
        expect(line).not.toBeNull();
        expect(line.querySelector('[data-role="selection-count"]')?.textContent).toBe('2');
        // The quote as written, so the "=" is true; the surcharge is the row's
        // own line above and the strip's note, never folded into this figure.
        // Its own role, which the layout probe protects and reads whole.
        expect(line.querySelector('[data-role="selection-figure"]')?.textContent).toBe(
            copy.selectionLine('2', '$5.00', '$10.00'),
        );
        expect(line.querySelector('[data-role="selection-sub"]')).toBeNull();
        expect((line.querySelector('[data-role="selection-fewer"]') as HTMLButtonElement).disabled).toBe(false);
        expect(line.querySelector('[data-role="selection-fewer"]')?.getAttribute('aria-label')).toBe(
            copy.selectionFewer('Roasted Beans', '2'),
        );
        expect(line.querySelector('[data-role="selection-more"]')?.getAttribute('aria-label')).toBe(
            copy.selectionMore('Roasted Beans', '2'),
        );
        expect(line.querySelector('[data-role="selection-count"]')?.getAttribute('aria-live')).toBeNull();
        expect(line.querySelector('[data-role="selection-more"]')?.getAttribute('data-focus-key')).toBe(
            `selection-step:${TOKEN_ID}:more`,
        );
        // The stepper wears `.step`, never `.mini`.
        for (const button of line.querySelectorAll('button')) {
            expect(button.classList.contains('step')).toBe(true);
            expect(button.classList.contains('mini')).toBe(false);
        }
    });

    it('a row not yet chosen says so, with "−" disabled; any unit may join an empty selection', () => {
        const { root } = twoQuotes({ selectionOpen: true, selection: new Map() });
        for (const id of [TOKEN_ID, OTHER]) {
            const line = rowOf(root, id).querySelector('[data-role="selection-line"]')!;
            expect(line.querySelector('[data-role="selection-sub"]')?.textContent).toBe(copy.SELECTION_NOT_CHOSEN);
            expect((line.querySelector('[data-role="selection-fewer"]') as HTMLButtonElement).disabled).toBe(true);
            expect((line.querySelector('[data-role="selection-more"]') as HTMLButtonElement).disabled).toBe(false);
        }
    });

    it('an apart row keeps Pay, named for what it does, and says why', () => {
        const { root } = twoQuotes({ selectionOpen: true, selection: new Map([[TOKEN_ID, 1n]]) });
        const apart = rowOf(root, OTHER);
        expect(apart.querySelector('[data-role="pay-open"]')?.textContent).toBe(copy.PAY_OPEN_APART);
        const line = apart.querySelector('[data-role="selection-line"]')!;
        expect(line.textContent).toBe(copy.selectionApart('XEC'));
        expect(line.querySelector('button')).toBeNull();
        expect(apart.querySelector('.item-head')?.classList.contains('sel-in')).toBe(false);
    });

    it('closed, the rows are what they were: Pay in one press and no line', () => {
        const { root } = twoQuotes();
        for (const row of root.querySelectorAll('[data-role="pay-row"]')) {
            expect(row.querySelector('[data-role="pay-open"]')?.textContent).toBe(copy.PAY_OPEN);
            expect(row.querySelector('[data-role="selection-line"]')).toBeNull();
        }
    });

    /**
     * The apart pill is "Pay on its own", 121–152px at 390px against Pay's
     * 57–59, and the ladder counted it as the narrow one: the probe measured
     * a `$5.00` apart row with 40–53px of name beside it on every look
     * (2026-09-21). The ladder counts `PAY_APART_PILL_CHARS` for that pill,
     * which puts a five-character figure on the phone's own-row rung; the
     * same figure beside plain Pay keeps the rung it had.
     */
    it('an apart row counts its wider pill on the ladder and takes the figure’s own row', () => {
        const closed = rowOf(twoQuotes().root, TOKEN_ID).querySelector('.item-head')!;
        expect(closed.getAttribute('data-price-tier')).toBe('1');
        const { root } = twoQuotes({ selectionOpen: true, selection: new Map([[OTHER, 1n]]) });
        const apart = rowOf(root, TOKEN_ID);
        expect(apart.querySelector('[data-role="pay-open"]')?.textContent).toBe(copy.PAY_OPEN_APART);
        expect(apart.querySelector('.item-head')?.getAttribute('data-price-tier')).toBe('3');
        expect(PAY_APART_PILL_CHARS).toBeGreaterThan(PAY_PILL_CHARS);
    });
});

describe('the-stepper-and-the-questions-drive-the-handlers', () => {
    const drive = (over: Partial<StallView> = {}) => {
        const h = {
            ...handlers(),
            onToggleSelection: vi.fn(),
            onSelectionSet: vi.fn(),
            onSelectionAsk: vi.fn(),
            onSelectionClear: vi.fn(),
            onOpenPaySeveral: vi.fn(),
        };
        const root = document.createElement('div');
        renderStall(root, payView({ selectionOpen: true, selection: new Map(), ...over }), h);
        return { root, h };
    };
    const press = (root: HTMLElement, role: string) =>
        (root.querySelector(`[data-role="${role}"]`) as HTMLButtonElement).click();

    it('"+" adds one, "−" takes one, and "−" at one asks', () => {
        const zero = drive();
        press(zero.root, 'selection-more');
        expect(zero.h.onSelectionSet).toHaveBeenCalledWith(TOKEN_ID, 1n);
        const two = drive({ selection: new Map([[TOKEN_ID, 2n]]) });
        press(two.root, 'selection-fewer');
        expect(two.h.onSelectionSet).toHaveBeenCalledWith(TOKEN_ID, 1n);
        const one = drive({ selection: new Map([[TOKEN_ID, 1n]]) });
        press(one.root, 'selection-fewer');
        expect(one.h.onSelectionAsk).toHaveBeenCalledWith({ kind: 'remove', tokenId: TOKEN_ID });
        expect(one.h.onSelectionSet).not.toHaveBeenCalled();
    });

    it('the remove question replaces the stepper, Yes removes and No puts it back', () => {
        const { root, h } = drive({
            selection: new Map([[TOKEN_ID, 1n]]),
            selectionAsk: { kind: 'remove', tokenId: TOKEN_ID },
        });
        const line = root.querySelector('[data-role="selection-line"]')!;
        expect(line.classList.contains('sel-ask')).toBe(true);
        expect(line.textContent).toContain(copy.selectionAskRemove('Roasted Beans'));
        expect(line.querySelector('[data-role="selection-more"]')).toBeNull();
        press(root, 'selection-yes');
        expect(h.onSelectionSet).toHaveBeenCalledWith(TOKEN_ID, 0n);
        press(root, 'selection-no');
        expect(h.onSelectionAsk).toHaveBeenCalledWith(undefined);
    });

    it('Clear asks under the summary, never in its place; Yes clears', () => {
        const { root, h } = drive({ selection: new Map([[TOKEN_ID, 2n]]) });
        press(root, 'selection-clear');
        expect(h.onSelectionAsk).toHaveBeenCalledWith({ kind: 'clear' });
        const asked = drive({ selection: new Map([[TOKEN_ID, 2n]]), selectionAsk: { kind: 'clear' } });
        const sum = asked.root.querySelector('.sel-sum')!;
        const ask = asked.root.querySelector('[data-role="selection-ask"]')!;
        expect(ask.textContent).toContain(copy.SELECTION_ASK_CLEAR);
        expect(sum.compareDocumentPosition(ask) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
        expect(asked.root.querySelector('[data-role="selection-total"]'), 'the summary stands').not.toBeNull();
        (ask.querySelector('[data-role="selection-yes"]') as HTMLButtonElement).click();
        expect(asked.h.onSelectionClear).toHaveBeenCalledTimes(1);
    });

    it('the toggle opens and closes; Pay on the strip opens the several-items sheet', () => {
        const { root, h } = drive({ selection: new Map([[TOKEN_ID, 2n]]) });
        press(root, 'selection-toggle');
        expect(h.onToggleSelection).toHaveBeenCalledTimes(1);
        press(root, 'pay-several-open');
        expect(h.onOpenPaySeveral).toHaveBeenCalledTimes(1);
    });

    it('a press that replaces its own control lands focus on the one that replaced it', () => {
        const h = handlers();
        const root = document.createElement('div');
        document.body.append(root);
        try {
            // "−" at one: the question takes the stepper's place, and No takes the focus.
            renderStall(root, payView({ selectionOpen: true, selection: new Map([[TOKEN_ID, 1n]]) }), h);
            (root.querySelector('[data-role="selection-fewer"]') as HTMLButtonElement).focus();
            renderStall(
                root,
                payView({ selectionOpen: true, selection: new Map([[TOKEN_ID, 1n]]), selectionAsk: { kind: 'remove', tokenId: TOKEN_ID } }),
                h,
            );
            expect(document.activeElement?.getAttribute('data-focus-key')).toBe(`selection-no:${TOKEN_ID}`);
            // Yes: the stepper is back at zero, and "+" takes the focus.
            (root.querySelector('[data-role="selection-yes"]') as HTMLButtonElement).focus();
            renderStall(root, payView({ selectionOpen: true, selection: new Map() }), h);
            expect(document.activeElement?.getAttribute('data-focus-key')).toBe(`selection-step:${TOKEN_ID}:more`);
            // Clear's Yes: the selection is empty, the toggle takes the focus.
            renderStall(root, payView({ selectionOpen: true, selection: new Map([[TOKEN_ID, 2n]]), selectionAsk: { kind: 'clear' } }), h);
            (root.querySelector('[data-role="selection-ask"] [data-role="selection-yes"]') as HTMLButtonElement).focus();
            renderStall(root, payView({ selectionOpen: true, selection: new Map() }), h);
            expect(document.activeElement?.getAttribute('data-focus-key')).toBe('selection-toggle');
        } finally {
            root.remove();
        }
    });

    it('a stepper keeps focus across a repaint', () => {
        const h = handlers();
        const root = document.createElement('div');
        document.body.append(root);
        try {
            const view = payView({ selectionOpen: true, selection: new Map([[TOKEN_ID, 2n]]) });
            renderStall(root, view, h);
            (root.querySelector('[data-role="selection-more"]') as HTMLButtonElement).focus();
            renderStall(root, view, h);
            expect(document.activeElement?.getAttribute('data-focus-key')).toBe(`selection-step:${TOKEN_ID}:more`);
        } finally {
            root.remove();
        }
    });
});

describe('the-selection-figure-is-the-figure-in-the-link', () => {
    /**
     * The several-items sheet: one bigint per item (the single sheet's own
     * arithmetic — the quote converted, then its surcharge, both rounding
     * up), summed; that sum is the figure, both links and the code. The
     * memo is `STLP`'s second shape over the same entries; no `seller-price`
     * node, because there is no single quote on it.
     */
    const OTHER = '77'.repeat(32);
    const sheet = (over: Partial<StallView> = {}) =>
        paint(
            payView({
                tokens: new Map([
                    [TOKEN_ID, BEANS],
                    [OTHER, { ...BEANS, tokenId: OTHER, name: 'Green Tea' }],
                ]),
                prices: new Map([
                    [TOKEN_ID, { ...QUOTE_USD, surchargePct: 5 }],
                    [OTHER, { code: 'usd', exponent: 2, amount: 350n }],
                ]),
                overlay: { kind: 'pay-several' },
                selectionOpen: true,
                selection: new Map([[TOKEN_ID, 2n], [OTHER, 1n]]),
                payRate: PAY_RATE,
                stallName: 'Riverside Goods',
                ...over,
            }),
        );

    it('names the seller only when they named themselves', () => {
        const unnamed = sheet({ stallName: undefined });
        expect(unnamed.root.querySelector('[data-role="pay-several"] .sheet-head')?.textContent).toContain(
            copy.PAY_SEVERAL_SUB_NO_NAME,
        );
        expect(unnamed.root.querySelector('[data-role="pay-several"] .sheet-head')?.textContent).not.toContain('ecash:');
    });

    it('composes every item, sums them, and the figure is the link the memo names', () => {
        const { root } = sheet();
        const a = satsWithSurcharge(satsForQuote({ ...QUOTE_USD, surchargePct: 5 }, 2n, PAY_RATE.rate), 5)!;
        const b = satsForQuote({ code: 'usd', exponent: 2, amount: 350n }, 1n, PAY_RATE.rate)!;
        const sats = a + b;
        const dialog = root.querySelector('[data-role="pay-several"]') as HTMLElement;
        expect(dialog.getAttribute('aria-label')).toBe(copy.paySeveralTitle(3));
        expect(dialog.querySelector('.sheet-head')?.textContent).toContain(copy.paySeveralSub('Riverside Goods'));
        expect(dialog.querySelector('[data-role="price"]')?.textContent).toBe(formatXec(sats));
        // The memo is `STLP`'s second shape over the same two entries, in the
        // selection's own order, and it rides every road out of this sheet:
        // both links and the code are one string, the way the figure is one
        // bigint. A selection of one composes the shape that already exists.
        const composed = encodeMultiPaymentMemoHex([
            { tokenId: TOKEN_ID, quantity: 2n },
            { tokenId: OTHER, quantity: 1n },
        ]);
        expect(composed).toHaveProperty('hex');
        const memo = 'hex' in composed ? composed.hex : undefined;
        const url = pressForUrl(root, 'pay-cashtab');
        expect(url).toBe(cashtabPayUrl(ADDR, sats, memo));
        expect(url).toContain('op_return_raw');
        expect(pressForUrl(root, 'pay-wallet')).toBe(payECashPayUrl(ADDR, sats, memo));
        expect(root.querySelector('[data-role="pay-qr"] path')?.getAttribute('d')).toBe(
            qrPathOf(payBip21(ADDR, sats, memo)!),
        );
        expect(dialog.querySelector('[data-role="seller-price"]')).toBeNull();
        expect(dialog.textContent).toContain(copy.PAY_FINE_MEMO_NAMES);
        expect(dialog.textContent).toContain(copy.PAY_FINE_TOLERANCES_PER_ITEM);
        expect(dialog.querySelector('[data-role="pay-quantity"]'), 'no quantity row').toBeNull();
    });

    /**
     * **The code's gate is the composed string, never an item count** (the
     * critic's P2-6, 2026-09-22): a memo grows with the counts as well as
     * the items, so the same twenty-six items draw at 5.18px a module at
     * small counts and 4.73 at large ones. The sheet asks `qrScansInBox` at
     * the narrowest box it paints in, and the sentence it prints instead is
     * about the code — never `PAY_QR_STALE`, which is about the rate and is
     * where a too-long link used to fall.
     */
    it('draws the code only while it scans, and says which of the two it is', () => {
        const ids = Array.from({ length: 8 }, (_, i) => (0x40 + i).toString(16).repeat(32));
        const many = sheet({
            tokens: new Map(ids.map((id) => [id, { ...BEANS, tokenId: id, name: `Crate ${id.slice(0, 2)}` }])),
            prices: new Map(ids.map((id) => [id, { code: 'usd', exponent: 2, amount: 350n } as const])),
            selection: new Map(ids.map((id) => [id, 1n])),
        });
        const body = many.root.querySelector('.pay-qr-body')!;
        expect(body.querySelector('svg.qr'), 'eight items is past the density').toBeNull();
        expect(body.querySelector('[data-role="pay-qr-why"]')?.textContent).toBe(copy.PAY_QR_TOO_MANY);
        // The memo still rides the links: only the code has a size limit.
        expect(pressForUrl(many.root, 'pay-cashtab')).toContain('op_return_raw');
        expect(many.root.textContent).toContain(copy.PAY_FINE_MEMO_NAMES);
        // Two items keep both.
        const few = sheet();
        expect(few.root.querySelector('.pay-qr-body svg.qr')).not.toBeNull();
        expect(few.root.querySelector('[data-role="pay-qr-why"]')).toBeNull();
        /*
         * **The box the gate is told, by value.** It is a browser
         * measurement (Rural 308 at 390px, where the sheet is as narrow as it
         * gets before the pay code takes more of it; at 360 the code paints
         * 310 on Rural, 318 on Modern, the skeleton and the fixture, 320 on
         * Neo; 440 at desk width) and it shipped wrong once — read off the
         * wrong node as 318 when the plate painted 300 — so it is pinned here
         * and measured on the painted node by the probe's "a pay code is as
         * wide as the gate was told", at 360 too. A test deriving its
         * expectation from the symbol would have stayed green at any number.
         */
        expect(PAY_QR_NARROWEST_PX).toBe(308);
        /*
         * The box that makes 308 true below 390 (the wider code box, read
         * statically: happy-dom lays nothing out), and the corner it caps
         * there (round 2, the critic's P3-4): `lookData` takes a `qrRadius`
         * up to 2000px, and the quiet-zone read, which runs at 390 and 1280,
         * refuses a corner that cuts more than one module into the code's
         * square there — with 4px of white the same radius would cut past one
         * module at 360, where no read looks. At 8px it cannot.
         */
        const css = readFileSync(join(UI_DIR, 'stall.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
        const narrow = css.match(/@media \(max-width: 389\.98px\) \{\s*\.publish-qr\.pay-qr-body[\s\S]*?\n\}/)?.[0] ?? '';
        expect(narrow).toMatch(/\.pay-qr-body \.pay-qr \.qr \{\s*padding: 4px;\s*border-radius: min\(var\(--s-qr-radius\), 8px\);/);
    });

    /**
     * Three states, three sentences: the memo rides along, it did not fit in
     * the 222 bytes a wallet takes, or there is none. "Carries no memo yet"
     * was a sentence about this project's roadmap and could not be left
     * standing for a payment that carries one.
     */
    it('says the memo names the items, and says so differently when it did not fit', () => {
        const ids = Array.from({ length: 35 }, (_, i) => (0x40 + i).toString(16).repeat(32));
        const over = sheet({
            tokens: new Map(ids.map((id) => [id, { ...BEANS, tokenId: id, name: 'Crate' }])),
            prices: new Map(ids.map((id) => [id, { code: 'usd', exponent: 2, amount: 350n } as const])),
            // Four counts past 255 push the record over 222 bytes: the memo
            // is what gives way, never the payment.
            selection: new Map(ids.map((id, i) => [id, i < 4 ? 300n : 1n])),
        });
        expect(over.root.textContent).toContain(copy.PAY_FINE_MEMO_TOO_MANY);
        expect(pressForUrl(over.root, 'pay-cashtab')).not.toContain('op_return_raw');
        expect(pressForUrl(over.root, 'pay-cashtab')).toBeDefined();
        expect(sheet().root.textContent).toContain(copy.PAY_FINE_MEMO_NAMES);
        // A refusal that is not about size does not borrow the size
        // sentence: two quotes sharing their first four bytes is ~0 on a
        // real stall, and it is not "too many items".
        const twin = `${TOKEN_ID.slice(0, 8)}${'ab'.repeat(28)}`;
        const clash = sheet({
            tokens: new Map([
                [TOKEN_ID, BEANS],
                [twin, { ...BEANS, tokenId: twin, name: 'Twin' }],
            ]),
            prices: new Map<string, TokenPrice>([
                [TOKEN_ID, QUOTE_USD],
                [twin, { code: 'usd', exponent: 2, amount: 350n }],
            ]),
            selection: new Map([[TOKEN_ID, 1n], [twin, 1n]]),
        });
        expect(clash.root.textContent).toContain(copy.PAY_FINE_NO_MEMO);
        expect(clash.root.textContent).not.toContain(copy.PAY_FINE_MEMO_TOO_MANY);
        /*
         * And nothing is said about a payment this page did not compose: with
         * no rate the sheet has no figure, no links and no code, and "this
         * payment carries the items in its memo" over that is the
         * empty-versus-unreachable collapse on the money screen.
         */
        const noRate = sheet({ payRate: undefined });
        expect(
            noRate.root.querySelector('[data-role="pay-cashtab"]'),
            'no control carries a payment',
        ).toBeNull();
        const line = noRate.root.querySelector('[data-role="pay-memo-line"]') as HTMLElement;
        expect(line.hidden).toBe(true);
    });

    it('prints one line per item and the total in the seller’s unit, surcharges included', () => {
        const { root } = sheet();
        const lines = root.querySelector('[data-role="pay-lines"]')!;
        const rows = [...lines.querySelectorAll('.pay-line')];
        expect(rows).toHaveLength(2);
        expect(rows[0]!.querySelector('dt')?.textContent).toBe(copy.paySeveralLine('Roasted Beans', '2'));
        expect(rows[0]!.querySelector('.pay-line-x')?.textContent).toBe('$10.00');
        expect(rows[0]!.querySelector('[data-role="quote-surcharge"]')?.textContent).toBe(copy.quoteSurchargeLine(5));
        expect(rows[1]!.querySelector('dt')?.textContent).toBe(copy.paySeveralLine('Green Tea', '1'));
        expect(rows[1]!.querySelector('[data-role="quote-surcharge"]')).toBeNull();
        // 2 × $5.25 + $3.50 = $14.00
        expect(root.querySelector('[data-role="pay-total"]')?.textContent).toBe(copy.paySeveralTotalSurcharged('$14.00'));
    });

    it('composes one item exactly as the single sheet composes that item alone', () => {
        // The load-bearing claim, compared across the two painted sheets
        // rather than recomputed with the same helpers: the single sheet at
        // quantity 2 and the several sheet with that item chosen twice
        // print one figure.
        const price = { ...QUOTE_USD, surchargePct: 5 };
        const single = paint(
            payView({
                prices: new Map([[TOKEN_ID, price]]),
                overlay: { kind: 'pay', tokenId: TOKEN_ID },
                payRate: PAY_RATE,
                payQuantity: 2n,
            }),
        ).root;
        const several = paint(
            payView({
                prices: new Map([[TOKEN_ID, price]]),
                overlay: { kind: 'pay-several' },
                selectionOpen: true,
                selection: new Map([[TOKEN_ID, 2n]]),
                payRate: PAY_RATE,
            }),
        ).root;
        const one = single.querySelector('[data-role="pay"] [data-role="price"]')?.textContent;
        expect(one).toBeTruthy();
        expect(several.querySelector('[data-role="pay-several"] [data-role="price"]')?.textContent).toBe(one);
    });

    it('says a borrowed id beside the item it is about', () => {
        const { root } = sheet({ genesis: new Map([[OTHER, 'not-attributed' as const]]) });
        const rows = [...root.querySelectorAll('[data-role="pay-lines"] .pay-line')];
        expect(rows[0]!.querySelector('[data-role="quote-not-minted"]')).toBeNull();
        expect(rows[1]!.querySelector('[data-role="quote-not-minted"]')?.textContent).toBe(copy.QUOTE_NOT_MINTED_HERE);
    });

    it('an xec selection mounts no rate and composes from the records alone', () => {
        const { root } = sheet({
            prices: new Map([
                [TOKEN_ID, { code: 'xec', exponent: 2, amount: 500_000n, surchargePct: 10 }],
                [OTHER, { code: 'xec', exponent: 2, amount: 100_000n }],
            ]),
            payRate: undefined,
        });
        const dialog = root.querySelector('[data-role="pay-several"]') as HTMLElement;
        expect(dialog.querySelector('[data-role="rate"]')).toBeNull();
        // 2 × 500,000 sats × 1.10 + 100,000 = 1,200,000 sats = 12,000 XEC
        expect(dialog.querySelector('[data-role="price"]')?.textContent).toBe(formatXec(1_200_000n));
        expect(dialog.querySelector('[data-role="pay-total"]')?.textContent).toBe(
            copy.paySeveralTotalSurcharged('12,000.00 XEC'),
        );
    });

    it('holds the live paint, and an emptied selection says so rather than composing nothing', () => {
        const view = payView({ overlay: { kind: 'pay-several' }, selection: new Map(), selectionOpen: true });
        expect(overlayMounts(view)).toBe(true);
        expect(holdsLivePaint(view)).toBe(true);
        const { root } = paint(view);
        const dialog = root.querySelector('[data-role="pay-several"]') as HTMLElement;
        expect(dialog.textContent).toContain(copy.SELECTION_EMPTY);
        expect(dialog.querySelector('[data-role="price"]')).toBeNull();
        expect(dialog.querySelector('[data-role="pay-close"]')).not.toBeNull();
    });
});
