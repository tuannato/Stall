import './window.css';
import { formatXecRate } from '../domain/fiat';
import { formatXec, isUnbuyable } from '../domain/money';
import { fitsQr } from '../domain/qr';
import { itemLandingUrl, parseBlockParam, payLandingUrl, stallPath } from '../domain/route';
import type { StallView, WallPayment, WindowParams } from '../domain/state';
import type { StallHandlers } from './render';
import {
    selectionCount,
    selectionGlance,
    selectionHasSurcharge,
    selectionUnit,
} from '../domain/selection';
import { offersWithinLock, suggestedLock } from '../domain/window';
import * as copy from './copy';
import { marqueeNode } from './marquee';
import { lookMark } from './lookHooks';
import type { TokenListing } from './render';
import { glyphLabel } from './glyphs';
import {
    announcementNote,
    cheapestOf,
    unbuyableLabel,
    header,
    itemIcon,
    listingsInShopOrder,
    qrSvg,
    quoteFigure,
    quoteNaming,
    quotedItems,
    shelf,
    unreadChosen,
    chosenIsNamed,
    stallBaseUrl,
    tokenName,
    unreadableQuotes,
    withheldQuotes,
} from './render';
import { ICON_HERO_SIZE, ICON_WALL_SIZE } from '../domain/icons';
import {
    PAY_RATE_MAX_AGE_MS,
    ROW_REFLOW_LISTING_CHARS,
    ROW_REFLOW_QUOTE_CHARS,
    formatTriedAt,
    moneyFigure,
    quoteSurchargeNode,
    rowFigure,
} from './render';

/**
 * The shop window: this stall on a screen in a physical shop.
 *
 * A mode of the stall, not a second product. The sign, the row anatomy, the
 * looks and every decoration are the ones already shipped — what changes is
 * the scale and what is left out, which is why a look dresses this screen
 * without anybody drawing a thing for it.
 *
 * **No controls, ever**, the broadcast's contract for the broadcast's reason:
 * a screen nobody attends must not be navigable into a state the seller then
 * has to walk over and fix. The dock, the footer, the rail tabs and the row
 * buttons are not hidden here — they are never built. Scrolling needs no
 * control and scanning needs no control, so nothing is missing.
 *
 * That costs one duplication, stated rather than hidden: the row below mirrors
 * `offerRow`'s anatomy in non-interactive elements. It wears the same classes
 * on purpose — `.item`, `.item-head`, `.item-ic`, `.item-b`, `.item-n`,
 * `.item-p`, `.item-a`, `.item-x` — so every look's own rules reach it, and
 * `the-window-row-wears-the-shop-row-anatomy` fails when the two drift.
 */

/**
 * The code's box: what it takes where there is room, and what it will not go
 * below.
 *
 * The ceiling is a third of 1080 — the floor `every-format-keeps-the-qr-at-a-
 * third-of-the-short-side` already applies to a poster.
 *
 * The minimum is derived from the DENSEST code this screen can draw, and that
 * depends on the origin: a quote's landing link carries `stallBaseUrl()`, so
 * a pubkey route is 41 data modules in a 49 span at `stall.cash` and 45 in a
 * 53 span at `stall-cash.pages.dev`. 280px clears 5.17px a module — the only
 * density this project has watched a phone read — at 53, and 5.71 at 49. The
 * first version pinned 240 against a hardcoded 49 and would have shipped 4.53
 * on the host §9 names.
 *
 * `the-window-code-is-the-size-the-module-tests-pin` recomputes the span from
 * the real composers, so a longer origin turns it red rather than shrinking
 * the code under a wall.
 */
export const WINDOW_QR_PX = 360;
export const WINDOW_QR_MIN_PX = 280;

/**
 * How many hex characters of the token id a wall's listing code writes after
 * `?item=` (D-2026-11-22-05, -06, widened by -09): 28, which is 112 bits.
 *
 * Why not the whole 64 the decoration links write. The code is printed and
 * read across a room, so its width is density: `qrSvg` adds eight quiet
 * modules to the data modules to make the span. With 64 hex the address-route
 * link is a 57 span at `https://stall.cash` and the project's own pages.dev
 * host and 61 at its preview alias
 * (4.91 and 4.59px a module at `WINDOW_QR_MIN_PX`), under the 5.17 bar
 * `the-window-code-is-the-size-the-module-tests-pin` holds.
 *
 * Why 28 and not 32. At 28 the address-route link is a 49 span at
 * `https://stall.cash` and the project's pages.dev host and 53 at a
 * deployment alias and at the preview alias (5.71 and 5.28px a module at the
 * floor, 7.35 and 6.79 at the 360 ceiling), so the floor, `WINDOW_QR_PX` and
 * every wall layout stand on every host the project serves. At 32 the preview
 * alias is 57 (4.91), which is under the bar.
 *
 * Why not the 12 a quote's link writes. `?item=` resolves against the agora
 * book, where anyone can plant a listing in any stall's group (CLAUDE.md
 * §10's gift listing), and a short prefix is a match a stranger can grind: 48
 * bits would open THEIR token's face when the seller's has sold out. 112 bits
 * cannot be ground. The parse reads 12 to 64 and is unchanged.
 */
export const WALL_ITEM_PREFIX_CHARS = 28;

/**
 * Which code a row carries, and it is not the same code on the two rails.
 *
 * A **quote** goes to this page's own pay sheet: `payLandingUrl` writes
 * `?pay=<prefix>`, which `applyPayHint` resolves against `quotedItems` and
 * opens the sheet for.
 *
 * A **listing** goes to this stall's own listing face: `?item=` on the stall's
 * **address** route, which `applyItemHint` resolves against the book this page
 * read and opens that token's face for, where the covenant's figure, the stock
 * and the two Cashtab lines stand and the face's own Buy control reaches
 * Cashtab's action-less token page (§2). The address route and never the path
 * the seller opened, because a pubkey path is four modules denser (see
 * `WALL_ITEM_PREFIX_CHARS`); it needs the address, and with none known there
 * is no link, so no code.
 *
 * Two things this cannot promise and so does not say (`WINDOW_SCAN_ITEM` is
 * "open", never "buy"): the link opens a face only while the listing is still
 * in this stall's book when it is scanned, and says so otherwise; and the
 * face's Buy control hands over to Cashtab, whose `prepareBuyableOffers` drops
 * offers this page can paint (§10).
 */
export function windowItemLink(
    tokenId: string,
    rail: 'listing' | 'quote',
    address?: string,
): string | undefined {
    if (rail === 'quote') {
        return payLandingUrl(stallBaseUrl(), tokenId);
    }
    if (address === undefined || address === '') {
        return undefined;
    }
    return itemLandingUrl(
        `${location.origin}${stallPath(address)}`,
        tokenId,
        WALL_ITEM_PREFIX_CHARS,
    );
}

/**
 * The link a seller bookmarks on the shop's own computer.
 *
 * Every option rides the URL rather than storage, the freeze included, because
 * the whole point is that the screen is opened on a DIFFERENT machine from the
 * one the seller composed it on. A choice kept in one browser's `localStorage`
 * would be set on a laptop and absent on the computer behind the television.
 *
 * Defaults are omitted, the way `cards=quotes` is on the stream link: a link
 * that names only what was chosen is a link a person can read.
 */
export function windowLinkFor(params: WindowParams, base = stallBaseUrl()): string {
    const query = new URLSearchParams({ view: 'window' });
    if (params.show !== 'all') {
        query.set('show', params.show);
    }
    if (params.mode !== 'cycle') {
        query.set('mode', params.mode);
    }
    if (params.upto !== undefined) {
        query.set('upto', String(params.upto));
    }
    // Written only when it is off: the link names a choice and omits a
    // default, which is what keeps a shared window link readable.
    if (!params.payCode) {
        query.set('paycode', 'off');
    }
    if (params.turn !== 'none') {
        query.set('turn', params.turn);
    }
    // Only under Browse, where it means something: `cycle` shows one card at
    // a time and has no list to choose from, so the painter and the composer
    // both read it there alone.
    if (params.touch && params.mode === 'browse') {
        query.set('touch', 'on');
    }
    return `${base}?${query.toString()}`;
}

/** The shop's own link: one code for a whole catalogue, in `browse`. */
function shopLink(): string {
    return stallBaseUrl();
}

/**
 * A switch that says which way it is set, in words.
 *
 * `aria-pressed` alone was the whole state, and nothing painted it: there is
 * no base rule for it in `stall.css`, and the look-scoped
 * `.t-* .mini[aria-pressed='true']` exists on two of the three looks — so on
 * the third a seller pressed this and **nothing on screen changed** (owner,
 * 2026-09-19). The freeze switch had the same hole and got away with it,
 * because turning it on reveals the height field underneath and the
 * consequence stood in for the state.
 *
 * So the state is CONTENT, not dress: one span, two words, in the button.
 * It survives every look, every mood, a decoration painted over the sheet
 * and a reader who cannot see colour — none of which a pressed tint does.
 * `aria-pressed` stays for the screen reader that already reads it.
 */
/**
 * The state of a switch, as content.
 *
 * Its own function so a caller whose state is decided elsewhere repaints the
 * words and the attribute TOGETHER. Setting `aria-pressed` alone is the
 * 2026-09-19 defect in miniature: the words then say one thing and the
 * attribute another, which is worse than the colour-only state that bug was
 * about.
 */
function paintSwitch(button: HTMLButtonElement, on: boolean): void {
    button.setAttribute('aria-pressed', String(on));
    const state = button.querySelector('.sw-switch-state');
    if (state !== null) {
        state.textContent = on ? copy.WINDOW_SWITCH_ON : copy.WINDOW_SWITCH_OFF;
    }
}

/**
 * `current` is for a switch whose truth lives outside the button.
 *
 * Without it the next press is derived from the attribute — and a control
 * that can be repainted to `false` while its owner's flag is `true` (the
 * lock over a height the parse refuses) would then read its own correction
 * as the state and never toggle back. The lock passes its own flag; the
 * paycode switch owns its state and passes nothing.
 */
function switchControl(
    label: string,
    role: string,
    on: boolean,
    onToggle: (on: boolean) => void,
    current?: () => boolean,
): HTMLButtonElement {
    const button = el('button', 'mini sw-switch') as HTMLButtonElement;
    button.type = 'button';
    button.setAttribute('data-role', role);
    /*
     * The words in their own span, so the contrast pass can sample them
     * (2026-09-20). The button's box holds the state pill, which paints its
     * own ground — the accent, when pressed — and `.mini`'s ink IS the
     * accent on two of the three looks, so sampling the button measured the
     * label's ink against the pill's background and read 1.00:1 on every
     * look and width the day this sheet first met the probe. The same shape
     * as the sign's address row on 2026-09-15: a container holding a control
     * with its own ground stops being the target, and its text becomes one.
     */
    const words = el('span', 'sw-switch-label', label);
    const state = el('span', 'sw-switch-state');
    state.setAttribute('data-role', `${role}-state`);
    button.append(words, state);
    paintSwitch(button, on);
    button.addEventListener('click', () => {
        const now =
            current === undefined ? button.getAttribute('aria-pressed') === 'true' : current();
        paintSwitch(button, !now);
        onToggle(!now);
    });
    return button;
}

function codePlate(text: string, caption: string, cls: string): HTMLElement {
    const box = el('div', cls);
    box.append(qrSvg(text, caption));
    box.append(el('span', 'sw-cap', caption));
    return box;
}

function el<K extends keyof HTMLElementTagNameMap>(
    tag: K,
    cls?: string,
    text?: string,
): HTMLElementTagNameMap[K] {
    const node = document.createElement(tag);
    if (cls !== undefined) {
        node.className = cls;
    }
    if (text !== undefined) {
        node.textContent = text;
    }
    return node;
}

/**
 * Which rail this row is on, in the row.
 *
 * Both shop rows carry one and the window's dropped it — on the surface that
 * needs it MOST. With `show=all` a wall rotates between a covenant's asked
 * amount and the seller's own quote, and this module's own docblock gives
 * "no tab to press to ask which figure is which" as the reason the two rails
 * never share a screen. Dropping the only per-row thing that answers that
 * question left a customer looking at a number with no way to know which kind
 * it is.
 */
function railLabel(words: string): HTMLElement {
    const rail = el('span', 'item-q rail-label', words);
    rail.setAttribute('data-role', 'rail-label');
    return rail;
}

/**
 * Which icon the window's tile asks the Worker for.
 *
 * `cycle` paints ONE card, at up to 460px, so it pays 512's ~315KB once;
 * `browse` paints every row into a 72–160px tile and keeps the hero's 256.
 * Sizing the wall card off the catalogue's tile is what left a 256px source
 * upscaled across a room.
 */
function tileSize(cycle: boolean): typeof ICON_WALL_SIZE | typeof ICON_HERO_SIZE {
    return cycle ? ICON_WALL_SIZE : ICON_HERO_SIZE;
}

/**
 * Where a wall row's figure no longer fits the counter tablet's row (round 3,
 * the critic's P2-3, pre-existing): measured on main at 768x1024, Browse, the
 * shipped looks — a listing first spilled its row at **14** characters
 * (`999,999,999.99` with `from` and ` XEC`, on every look) and a quote at
 * **17** (`10,000,000.00 XEC`, its `XEC` cut on Neo and Rural). Counted as the
 * row prints the figure, like the shop's cuts. There, from these, the tag
 * takes the whole row under the picture; every other wall keeps it beside
 * the name until the shop's own cut (`ROW_REFLOW_LISTING_CHARS`,
 * `ROW_REFLOW_QUOTE_CHARS`, `rowFigure`), where it moves under the name and
 * from 21 characters may break after a comma. Every figure under the cut is
 * the row it always was. Pinned by value in
 * `a-wall-row-keeps-its-leading-digits`.
 */
export const WALL_NARROW_LISTING_CHARS = 14;
export const WALL_NARROW_QUOTE_CHARS = 17;

/**
 * The Cycle figure's length, in bands (the critic's P1 on narrow-phone round
 * 4, pre-existing; PLAN § Open's first P1). Counted as the rows count
 * (`priceTier`): the figure as printed, a listing's without ` XEC`, and two
 * characters more for a listing's `from`. **The bands size nothing**: the
 * card's figure is fitted to its column after the paint (`fitWallFigures`,
 * `wallFit.ts`), which replaced a table of sizes by band, one per wall
 * layout, right only at the five sizes the probe paints — at 1024x768 it
 * printed `$999.99` as "$999.9" on Neo, and where it was right for the
 * widest look it shrank the others with it. What the bands still decide is
 * which fixtures the probe owes on every wall pass: one Cycle figure at the
 * widest of every band, on every look (`CYCLE_STEPS_OWED`,
 * `the-wall-passes-owe-the-cycle-cards-every-step`), so the fit is proved
 * from three characters to the widest a record can make. Pinned by value in
 * `the-cycle-figure-is-fitted-to-its-column`.
 */
export const WALL_FIGURE_CEILINGS = [5, 7, 9, 11, 13, 16, 19, 22, 26] as const;

/**
 * From this band on (12 characters, as counted above) the Cycle figure is
 * built with a soft break after each comma (`moneyFigure`: `<wbr>`s, its
 * pieces `aria-hidden` under one `role="img"` named by the whole figure),
 * so the fit may break it there (`data-wall-wrap="break"`) where neither
 * one line nor a stacked `from` stands at `WALL_FIGURE_MIN_PX`, at the
 * largest size it stands at. Below it the figure is plain text, which a
 * reader hears as text rather than an image, and which the fit makes
 * smaller where no one-line shape stands at that size: measured at
 * 1024x768, the narrowest column a probed wall paints (2026-10-20), Rural's
 * `$123,456.78` at 31.6px on one line and `from 1,234,567 XEC` stacked at
 * 26.4px on Rural and 29.3px on Neo.
 */
export const WALL_BREAK_TIER = 4;

/** The Cycle figure's band: `figure`'s length, and two more for a listing's `from`. */
export function wallFigureTier(figure: string, hasFrom: boolean): number {
    const chars = figure.length + (hasFrom ? 2 : 0);
    const step = WALL_FIGURE_CEILINGS.findIndex((ceiling) => chars <= ceiling);
    return step < 0 ? WALL_FIGURE_CEILINGS.length : step;
}

/**
 * A wall figure: on a Browse row, re-flowed and broken by the shop's rule and
 * marked where the counter tablet cannot seat it; on the Cycle card, plain
 * or built with its comma breaks by its band (`WALL_BREAK_TIER`), its size
 * and shape the fit's (`fitWallFigures`). **The Cycle card is not a row**
 * (round 4, the critic's P1-1 on round 3): its one card is laid out by its
 * own grid, and giving it `fig-wraps` let the shop's desk own-row rule —
 * written for the shop's four-column rows — take the card's grid from 17
 * characters for a listing and 18 for a quote, so at 1920x1080 Neo printed
 * a hundred million as ",000,000.00 XEC". It takes neither of the rows'
 * classes. Tests: `a-cycle-card-keeps-its-grid-at-the-cut`,
 * `the-cycle-figure-is-fitted-to-its-column`.
 */
function wallFigure(
    amount: HTMLElement,
    node: HTMLElement,
    figure: string,
    cycle: boolean,
    hasFrom: boolean,
    cut: number,
    narrow: number,
): void {
    if (cycle) {
        moneyFigure(node, figure, wallFigureTier(figure, hasFrom) >= WALL_BREAK_TIER);
        return;
    }
    rowFigure(amount, node, figure, 3, cut);
    if (figure.length >= narrow) {
        amount.classList.add('fig-narrow');
    }
}

/** A listing, as the window paints it: picture, name, the covenant's figure. */
function listingRow(listing: TokenListing, view: StallView, withCode: boolean): HTMLElement {
    const offer = cheapestOf(listing);
    const name = tokenName(view.tokens, offer.tokenId);
    const card = el('div', 'item');
    const head = el('div', 'item-head sw-row');
    // `withCode` is `cycle`, and cycle is exactly when this tile is
    // `clamp(200px, 40vh, 460px)` rather than `clamp(72px, 9vw, 140px)` —
    // one card on a television against the whole catalogue down a wall. One
    // flag decides both because they are one fact about the screen.
    head.append(itemIcon(offer.tokenId, name, undefined, tileSize(withCode)));
    const info = el('span', 'item-b');
    info.append(marqueeNode(el('span', 'item-n', name), 'name', offer.tokenId));
    info.append(railLabel(copy.ROW_LABEL_AGORA));
    head.append(info);

    const price = el('span', 'item-p');
    const unbuyable = isUnbuyable(offer);
    if (unbuyable) {
        // The price this page holds is for a take the covenant will refuse,
        // so it is not shown as a price — `offerRow`'s rule, and it matters
        // more here: a shop row a buyer can open to find out is one thing, a
        // number on a wall with nothing to press is another. No stand-in for
        // the figure either: the label alone (the owner, 2026-09-24).
        price.append(unbuyableLabel('item-u'));
    } else {
        const amount = el('span', 'item-a');
        // "from" is a claim about the figure — that it prices PART of the lot.
        // On a whole-lot offer it is simply false.
        const from = offer.askedAtoms < offer.atoms;
        if (from) {
            amount.append(el('span', 'item-from', copy.PRICE_FROM));
        }
        const figure = el('span', 'item-x');
        figure.setAttribute('data-role', 'price');
        wallFigure(amount, figure, formatXec(offer.askedSats), withCode, from, ROW_REFLOW_LISTING_CHARS, WALL_NARROW_LISTING_CHARS);
        amount.append(figure);
        amount.append(el('span', 'item-u', copy.XEC), lookMark('figure'));
        price.append(amount);
    }
    head.append(price);

    // No code for an offer nobody can take (the owner's C, 2026-09-24): the
    // code opens this stall's own face for it, which refuses to link
    // Cashtab for the same offer ("Cashtab will not show this row either").
    // The cycle skips such a listing outright (`cycleListings`), so this is
    // the fence behind that rule rather than a card anyone should see.
    if (withCode && !unbuyable) {
        const link = windowItemLink(offer.tokenId, 'listing', view.address);
        if (link !== undefined) {
            head.append(codePlate(link, copy.WINDOW_SCAN_ITEM, 'sw-qr'));
        }
    }
    card.append(head);
    return card;
}

/** A quote, as the window paints it: the seller's own figure and their words. */
/**
 * `cycle` and `withCode` are two facts, not one.
 *
 * They were one argument, which was right while the code was unconditional:
 * cycle paints one card, so cycle is when a card gets its own code AND when
 * the tile is 200–460px rather than 72–160. `paycode=off` separates them —
 * the card keeps its size and loses its code — so folding them back together
 * would shrink the picture on a price board for no reason anyone could name.
 */
type WallTouch = {
    /** The selection's unit, or nothing while it is empty: every row is then `in`. */
    unit: string | undefined;
    selection: ReadonlyMap<string, bigint>;
    handlers: Partial<StallHandlers>;
};

function quoteRow(
    item: { tokenId: string; price: Parameters<typeof quoteFigure>[0] },
    view: StallView,
    cycle: boolean,
    withCode: boolean,
    touch?: WallTouch,
): HTMLElement {
    // The words come from the descriptions map through the shop's own helper.
    // They are NOT on `QuotedItem`, which carries a token and a price — the
    // first version read a field that does not exist, TypeScript saw an
    // optional, and every quote on every wall said the seller wrote nothing.
    const named = quoteNaming(view, item.tokenId);
    const name = named.title;
    // §5's reader rule: a quote on somebody else's token borrows its id, its
    // picture and whatever it stands for, so the icon is refused and the
    // sentence is said. At 460px on a shop wall the borrowed logo is the
    // largest thing in the room.
    const minted = view.genesis?.get(item.tokenId);
    const card = el('div', 'item');
    const head = el('div', 'item-head item-head-q sw-row');
    head.append(
        itemIcon(item.tokenId, name, undefined, tileSize(cycle), minted !== 'not-attributed'),
    );
    const info = el('span', 'item-b');
    info.append(marqueeNode(el('span', 'item-n', name), 'name', item.tokenId));
    info.append(railLabel(copy.ROW_LABEL_PAY));
    head.append(info);

    const price = el('span', 'item-p');
    const amount = el('span', 'item-a');
    const figure = el('span', 'item-x');
    figure.setAttribute('data-role', 'seller-price');
    wallFigure(amount, figure, quoteFigure(item.price), cycle, false, ROW_REFLOW_QUOTE_CHARS, WALL_NARROW_QUOTE_CHARS);
    amount.append(figure, lookMark('figure'));
    price.append(amount);
    head.append(price);

    if (withCode) {
        const link = windowItemLink(item.tokenId, 'quote');
        if (link !== undefined) {
            head.append(codePlate(link, copy.WINDOW_SCAN_ITEM, 'sw-qr'));
        }
    }
    /*
     * The customer's own control, and the only one a quote row ever gets:
     * − · count · + at arm's length. One unit per payment (`selectionUnit`,
     * the phone's rule and the same code), so a row in another unit paints
     * no stepper and names its road in the foot instead — in `browse` no row
     * carries a code of its own, so the phone's "paid on its own" would
     * point at nothing (the critic's P2-13).
     */
    const apart = touch !== undefined && touch.unit !== undefined && touch.unit !== item.price.code;
    if (touch !== undefined && !apart) {
        head.append(stepper(item.tokenId, name, touch));
        if ((touch.selection.get(item.tokenId) ?? 0n) > 0n) {
            head.classList.add('sw-in');
        }
    }
    card.append(head);

    // The seller's own words, on the rail where the item is off-chain and the
    // words ARE the item. Cut lines run; `marqueeNode` decides which.
    const foot = el('div', 'item-foot');
    if (named.words === undefined) {
        foot.append(el('span', 'item-foot-words fine', named.note ?? copy.QUOTE_NO_WORDS_LINE));
    } else {
        const line = el('span', 'item-foot-words', named.words);
        line.setAttribute('data-role', 'quote-words');
        foot.append(marqueeNode(line, 'words', item.tokenId));
    }
    // The seller's surcharge as their record, under the figure a customer
    // reads off the wall: the unattended surface is why the byte lives on
    // the quote (D5). Never composed — a composed figure needs a quantity,
    // and a wall has no buyer at it.
    if (item.price.surchargePct !== undefined) {
        const surcharge = el('span', 'pay-sub quote-surcharge sw-sur', copy.quoteSurchargeLine(item.price.surchargePct));
        surcharge.setAttribute('data-role', 'quote-surcharge');
        foot.append(surcharge);
    }
    if (apart) {
        foot.append(el('span', 'sw-apart fine', copy.windowApart(item.price.code.toUpperCase())));
    }
    // One of the two provenance sentences, never displaced by the words —
    // the shop's foot rule, and a buyer at a wall has no fold to open.
    // Three states, three shapes (§5). `unknown` — and an absent map, which
    // is every first paint before `fillQuotedGenesis` lands — says NOTHING:
    // the positive is only honest because silence is what "this page could
    // not tell" looks like, and a chip that vouched for a borrowed token on a
    // wall is the one direction this must not err in.
    if (minted === 'not-attributed') {
        foot.append(el('span', 'chip', copy.QUOTE_NOT_MINTED_HERE));
    } else if (minted === 'attributed') {
        foot.append(el('span', 'chip', copy.QUOTE_MINTED_CHIP));
    }
    card.append(foot);
    return card;
}

/**
 * The stepper: − · count · +, at arm's length rather than a thumb's.
 *
 * Real `<button>`s named for what they do (`selectionFewer` / `selectionMore`,
 * the phone's own copy) with the count `aria-hidden` and riding those names —
 * an `aria-live` region rebuilt with the paint it would announce is one a
 * screen reader never hears. **No question at "−"**: the phone asks because
 * the press is destructive, and the owner's ruling for the wall is that a
 * question on a wall is a question somebody has to read (T-B). Focus keys,
 * so the sixty-second heartbeat does not drop focus mid-count.
 */
function stepper(tokenId: string, name: string, touch: WallTouch): HTMLElement {
    const at = touch.selection.get(tokenId) ?? 0n;
    const box = el('span', 'sw-step');
    const set = touch.handlers.onSelectionSet;
    const button = (
        role: string,
        label: string,
        words: string,
        to: bigint,
        disabled: boolean,
    ): HTMLButtonElement => {
        const node = el('button', 'sw-step-b') as HTMLButtonElement;
        node.type = 'button';
        node.textContent = words;
        node.setAttribute('data-role', role);
        node.setAttribute('aria-label', label);
        node.setAttribute('data-focus-key', `${role}:${tokenId}`);
        node.disabled = disabled;
        if (set !== undefined && !disabled) {
            node.addEventListener('click', () => set(tokenId, to));
        }
        return node;
    };
    box.append(
        button('window-step-fewer', copy.selectionFewer(name, at.toString()), '\u2212', at - 1n, at <= 0n),
    );
    const count = el('span', 'sw-step-n', String(at));
    count.setAttribute('aria-hidden', 'true');
    box.append(count);
    box.append(button('window-step-more', copy.selectionMore(name, at.toString()), '+', at + 1n, false));
    return box;
}

/**
 * The strip: a row of the frame's own grid between the list and the status
 * bar — in flow, never sticky or fixed (the probe sweeps every absolutely
 * positioned node against every protected box, and a grid row is neither),
 * so it is on screen while the list scrolls itself.
 *
 * The glance is the records' own figure in the seller's unit, surcharges
 * included, for the eye and never for a link (`selectionGlance`); the code
 * the Pay press composes is the satoshi sum, the same bigint the phone's
 * sheet composes (`selectionSats`), and the two agree by construction
 * because both round per line.
 */
function selectionBar(
    view: StallView,
    selection: ReadonlyMap<string, bigint>,
    handlers: Partial<StallHandlers>,
): HTMLElement {
    const bar = el('div', 'sw-sel');
    bar.setAttribute('data-role', 'window-selection');
    const names = el('div', 'sw-sel-names');
    if (selection.size === 0) {
        names.append(el('span', 'sw-sel-empty', copy.WINDOW_TOUCH_EMPTY));
        if (view.selectionDropped !== undefined) {
            const said = el('span', 'sw-sel-drop', copy.SELECTION_DROPPED);
            said.setAttribute('data-role', 'selection-dropped');
            names.append(said);
        }
        bar.append(names);
        return bar;
    }
    // Every chosen item by name, the rows' own and then any this screen's
    // read did not reach (`unreadChosen`) that the view can name
    // (`chosenIsNamed`); the rest are counted below, never named by an id.
    const unread = unreadChosen(selection, view);
    const chosen = [
        ...quotedItems(view)
            .filter((item) => (selection.get(item.tokenId) ?? 0n) > 0n)
            .map((item) => item.tokenId),
        ...unread.map((u) => u.tokenId).filter((tokenId) => chosenIsNamed(view, tokenId)),
    ];
    const line = chosen
        .map((tokenId) => `${quoteNaming(view, tokenId).title} \u00d7${(selection.get(tokenId) ?? 0n).toString()}`)
        .join(' \u00b7 ');
    const namesRow = el('span', 'sw-sel-n', line);
    names.append(namesRow);
    names.append(el('span', 'sw-sel-c', copy.selectionCountLine(Number(selectionCount(selection)))));
    /*
     * Between the press and the code, and after a feed that would not price
     * it: a wall with a Pay control that did nothing for eight seconds is a
     * wall a customer presses again. Both sentences are the wall's own —
     * the phone's name a link this screen does not have.
     */
    const why =
        view.payRateAsking === true
            ? copy.WINDOW_PAY_ASKING
            : view.windowPaySubDust === true
              ? // Below the dust floor the network relays nothing, so no code
                // is composed at all — said here rather than left as a press
                // that did nothing (§8's floor, the phone's own sentence).
                copy.PAY_SUB_DUST_SEVERAL
              : view.windowPaying === undefined && view.payRateWhy !== undefined
                ? copy.WINDOW_PAY_WHY_TEXT[view.payRateWhy]
                : undefined;
    if (why !== undefined) {
        const said = el('span', 'sw-sel-why', why);
        said.setAttribute('data-role', 'window-pay-why');
        names.append(said);
    }
    if (view.selectionDropped !== undefined) {
        const said = el('span', 'sw-sel-drop', copy.SELECTION_DROPPED);
        said.setAttribute('data-role', 'selection-dropped');
        names.append(said);
    }
    bar.append(names);

    const totals = el('div', 'sw-sel-tot');
    if (unread.length > 0) {
        // In place of the total, and Pay is not built below: a code over
        // part of a choice would pay for items nobody picked on their own.
        // Said per reason, and nothing while the records are still being
        // read (`unreadChosen`'s `reading`).
        const failed = unread.filter((u) => u.why === 'unread').length;
        const capped = unread.filter((u) => u.why === 'capped').length;
        const lines = [
            ...(failed > 0 ? [copy.windowSelectionUnread(failed)] : []),
            ...(capped > 0 ? [copy.windowSelectionCapped(capped)] : []),
        ];
        if (lines.length > 0) {
            const said = el('span', 'sw-sel-unread', lines.join(' '));
            said.setAttribute('data-role', 'selection-unread');
            totals.append(said);
        }
    } else {
        const glance = selectionGlance(selection, view.prices);
        const total = el('span', 'sw-sel-t', glance === undefined ? '' : quoteFigure(glance));
        total.setAttribute('data-role', 'selection-total');
        totals.append(total);
        if (selectionHasSurcharge(selection, view.prices)) {
            totals.append(el('span', 'sw-sel-s', copy.SELECTION_NOTE_SURCHARGE));
        }
    }
    bar.append(totals);

    const buttons = el('div', 'sw-sel-btns');
    const clear = el('button', 'sw-sel-btn sw-sel-clear', copy.WINDOW_CLEAR_ALL) as HTMLButtonElement;
    clear.type = 'button';
    clear.setAttribute('data-role', 'window-clear');
    clear.setAttribute('data-focus-key', 'window-clear');
    if (handlers.onSelectionClear !== undefined) {
        clear.addEventListener('click', handlers.onSelectionClear);
    }
    buttons.append(clear);
    /*
     * "Pay again for a fresh price" belongs to the state where the price IS
     * stale — after the rate aged out and the plate closed (T-D) — and the
     * first version had it exactly the wrong way round, saying it over a
     * code composed seconds ago and plain "Pay" once that code had gone
     * (the critic's P2-5). Over a standing plate the press composes the
     * same selection again, which is what "Pay" already says.
     */
    const pay = el(
        'button',
        'sw-sel-btn sw-sel-pay',
        view.windowPayAged === true ? copy.WINDOW_PAY_AGAIN : copy.WINDOW_PAY,
    ) as HTMLButtonElement;
    pay.type = 'button';
    pay.setAttribute('data-role', 'window-pay');
    pay.setAttribute('data-focus-key', 'window-pay');
    if (handlers.onWallPay !== undefined) {
        pay.addEventListener('click', handlers.onWallPay);
    }
    if (unread.length === 0) {
        buttons.append(pay);
    }
    bar.append(buttons);
    return bar;
}

/**
 * The payment, in the wall's one code slot: the phone's several sheet minus
 * what a wall cannot do — no wallet buttons (a wall hands off to nothing),
 * no quantity field, no fold, and never the valve's "press again" sentences.
 *
 * Every figure here comes from the snapshot the press took, never from the
 * view: a camera pointed at the code must decode what the screen shows.
 */
function payingPlate(paying: WallPayment, handlers: Partial<StallHandlers>): HTMLElement {
    /*
     * `item` is the card, not a row: the class every look dresses its list
     * cards through (`.item` in `stall.css`, `.t-* .item` in each theme
     * sheet, `.att-pinstripe .item` among the decorations), worn here for
     * its ground alone. The band had none, so its text — the figure a
     * wallet signs among it — sat straight on whatever the look and its
     * decorations paint behind the stall: Neo's rain read 2.89:1 under a
     * line's figure the day the probe first measured this screen at its
     * own 1920x1080 (`PROBE-RULES.md`, 2026-09-24). The class brings the
     * look's surface, border, radius and shadow and nothing a row has —
     * no head, no areas — so a look or a mood carries the band with the
     * cards above it, and a workshop look dresses it by dressing `.item`.
     */
    const box = el('div', 'sw-plate sw-paying item');
    box.setAttribute('data-role', 'window-paying');
    // The composed URI where the payee sweep can read it: `qrSvg` puts a
    // path in the DOM and nothing else, and a wall code with no sibling
    // would be the first composed payment on this origin that
    // `every-composed-bip21-pays-the-stall-address` cannot see (P1-3).
    box.setAttribute('data-pay-uri', paying.uri);
    const count = Number(selectionCount(paying.selection));
    /*
     * The throw fence, and nothing more: `qrMatrix` throws past
     * `MAX_QR_CHARS`, `renderStall` has already emptied the root by the time
     * this runs, and every repaint would throw again — a blank wall for the
     * life of the screen, heartbeat included. What this plate composes is a
     * bare BIP21 with no memo (`freezeWallPayment` says why), so the branch
     * is unreachable today and is here because the cost of being wrong is
     * the whole screen.
     */
    if (fitsQr(paying.uri)) {
        box.append(qrSvg(paying.uri, copy.windowPayCaption(count)));
    } else {
        // Never blank: the caption below says "scan", and a plate saying that
        // over an empty box is a wall telling a customer to scan nothing.
        box.append(el('div', 'sw-pay-why', copy.WINDOW_PAY_NO_CODE));
    }
    /*
     * Two text columns beside the code, not one under it: what a customer
     * reads first (what to do, what it costs, what they chose) and what
     * they read second (the rate's own life, the two truths, the way back).
     * Measured at 1920×1080 with one column: the band ran 576px and left
     * 140px of list — the shelf a customer was choosing from vanished
     * behind the code they had just asked for.
     */
    const what = el('div', 'sw-pay-a');
    const how = el('div', 'sw-pay-b');
    box.append(what, how);
    what.append(el('div', 'sw-cap', copy.windowPayCaption(count)));

    const figure = el('div', 'sw-pay-fig', formatXec(paying.sats));
    figure.setAttribute('data-role', 'price');
    figure.append(el('span', 'item-u', copy.XEC));
    what.append(figure);

    const lines = el('dl', 'sw-pay-lines');
    lines.setAttribute('data-role', 'pay-lines');
    const shown = [...paying.selection.keys()].filter((tokenId) => paying.prices.has(tokenId));
    const borrowed = shown.filter((tokenId) => paying.borrowed.has(tokenId)).length;
    for (const [tokenId, at] of paying.selection) {
        const price = paying.prices.get(tokenId);
        if (price === undefined) {
            continue;
        }
        const row = el('div', 'sw-pay-line');
        row.append(el('dt', undefined, copy.paySeveralLine(paying.names.get(tokenId) ?? tokenId, at.toString())));
        row.append(el('dd', 'sw-pay-v', quoteFigure({ ...price, amount: price.amount * at })));
        const surcharge = quoteSurchargeNode(price, 'dd', 'sw-pay-s');
        if (surcharge !== null) {
            row.append(surcharge);
        }
        // The mark says WHICH line; the sentence outside the scroller (below)
        // is what says it at all. One line is the sentence's own item, and a
        // second copy of the words beside it would say one thing twice.
        if (paying.borrowed.has(tokenId) && shown.length > 1) {
            const mark = el('dd', 'sw-pay-s warn', copy.QUOTE_NOT_MINTED_HERE);
            mark.setAttribute('data-role', 'quote-not-minted');
            row.append(mark);
        }
        lines.append(row);
    }
    what.append(lines);
    /*
     * Outside the scroller, both: how many lines it does not show whole, and
     * whether a chosen item is on a token another wallet minted (the owner,
     * 2026-09-24). The lines scroll under a cap (`window.css`), so a line
     * that said either inside them could be out of view while the code
     * stood. The count is geometry — the cap is in pixels and the lines'
     * heights are the fonts' — so it is set once the tree is laid out
     * (`sayHiddenPayLines`), and on every scroll; until then the node is
     * hidden and says nothing.
     */
    const more = el('div', 'sw-pay-more');
    more.setAttribute('data-role', 'pay-lines-more');
    more.hidden = true;
    what.append(more);
    lines.addEventListener('scroll', () => sayHiddenPayLines(box), { passive: true });

    const glance = selectionGlance(paying.selection, paying.prices);
    const total = el(
        'div',
        'sw-pay-tot',
        glance === undefined
            ? ''
            : selectionHasSurcharge(paying.selection, paying.prices)
              ? copy.paySeveralTotalSurcharged(quoteFigure(glance))
              : copy.paySeveralTotal(quoteFigure(glance)),
    );
    total.setAttribute('data-role', 'pay-total');
    what.append(total);
    if (borrowed > 0) {
        const said = el('div', 'sw-pay-borrowed', copy.windowPayBorrowed(borrowed, shown.length));
        said.setAttribute('data-role', 'pay-borrowed');
        what.append(said);
    }

    /*
     * The rate that priced this figure, and how long the code lives. A
     * customer at a wall has no refresh control to press, so the lifetime is
     * said in advance rather than discovered when the plate goes.
     */
    const glanceRate = formatXecRate(paying.rate?.rate, paying.unit);
    if (paying.rate !== undefined && glanceRate !== undefined) {
        const minutes = Math.round(PAY_RATE_MAX_AGE_MS / 60_000);
        const line = el(
            'div',
            'sw-pay-rate',
            `${copy.payRateLine(
                glanceRate,
                formatTriedAt(paying.rate.atMs),
                copy.rateSources(paying.rate.check, paying.unit === 'usd'),
            )} \u00b7 ${copy.windowPayGoodFor(minutes)}`,
        );
        line.setAttribute('data-role', 'rate');
        how.append(line);
        // Two feeds past the line: said, never a refusal — the figure stands
        // and the reader is told (§8's D9(b), on the one surface where
        // nobody can ask). The valve's own sentence, because it is the same
        // fact about the same pair.
        if (paying.rate.check === 'disagree') {
            const said = el('div', 'sw-pay-note warn', copy.PAY_RATE_DISAGREE);
            said.setAttribute('data-role', 'pay-valve');
            how.append(said);
        }
    }
    how.append(el('div', 'sw-pay-note', copy.PAY_NOTE_DIRECT));
    how.append(el('div', 'sw-pay-note', copy.PAY_NOTE_FINAL));

    const back = el('button', 'sw-sel-btn sw-pay-back', copy.WINDOW_PAY_BACK) as HTMLButtonElement;
    back.type = 'button';
    back.setAttribute('data-role', 'window-back');
    back.setAttribute('data-focus-key', 'window-back');
    if (handlers.onWallBack !== undefined) {
        back.addEventListener('click', handlers.onWallBack);
    }
    how.append(back);
    return box;
}

/**
 * Says, under the payment's lines, how many of them the scroller does not
 * show whole — nothing, and the node hidden, when it shows them all.
 *
 * A line is hidden when any part of it is outside the scroller's client box:
 * the caps fit whole lines at the top (`window.css`), so at rest this is the
 * lines past the cap, and mid-scroll a line cut at either edge counts too,
 * because a customer cannot read it. Geometry, so it needs a laid-out tree:
 * `renderStall` calls it once the wall is connected and again when the
 * fonts land, and the scroller on every scroll. An unlaid tree (a scroller
 * with no height) measures nothing and says nothing.
 */
export function sayHiddenPayLines(root: ParentNode): void {
    const lines = root.querySelector<HTMLElement>('.sw-paying [data-role="pay-lines"]');
    const more = root.querySelector<HTMLElement>('.sw-paying [data-role="pay-lines-more"]');
    if (lines === null || more === null) {
        return;
    }
    const hidden = hiddenPayLines(lines);
    more.hidden = hidden === 0;
    more.textContent = hidden === 0 ? '' : copy.windowPayMore(hidden);
}

/** The lines of `lines` not wholly inside its client box; 0 on an unlaid tree. */
export function hiddenPayLines(lines: HTMLElement): number {
    if (lines.clientHeight <= 0) {
        return 0;
    }
    const top = lines.getBoundingClientRect().top + lines.clientTop;
    const bottom = top + lines.clientHeight;
    let hidden = 0;
    for (const line of lines.children) {
        const at = line.getBoundingClientRect();
        if (at.top < top - 1 || at.bottom > bottom + 1) {
            hidden += 1;
        }
    }
    return hidden;
}

/**
 * The offers this screen paints, after the freeze.
 *
 * Listings only — a quote cannot be planted, so there is nothing for a freeze
 * to refuse on that rail (`src/domain/window.ts`).
 */
export function windowListings(view: StallView, params: WindowParams): TokenListing[] {
    const all = listingsInShopOrder(view);
    if (params.upto === undefined) {
        return all;
    }
    const kept: TokenListing[] = [];
    for (const listing of all) {
        // The OFFERS, not the token. Filtering by token decides whose goods
        // are on the shelf and leaves `cheapestOf` to pick across every offer
        // of a kept token — so a stranger who plants a cheap PARTIAL on
        // something the seller already sells takes the figure, while the lock
        // reports itself as holding. Measured before this was written: the
        // seller's 1,200 painted as 6.
        const within = offersWithinLock(listing.offers, params.upto);
        if (within.length > 0) {
            kept.push({ tokenId: listing.tokenId, offers: within });
            continue;
        }
        // Nothing of this token survives the height test, and that is the
        // partial-fill case as often as it is a stranger: a fill spends the
        // offer and re-creates the remainder in a later block (§3), so the
        // seller's own goods move past the lock by being bought. The
        // remembered set is what tells the two apart — and it only tells them
        // apart by TOKEN, so what is left here is the seller's item shown at
        // whatever price now stands against it.
        //
        // **The hole this leaves, stated rather than hidden:** a token that
        // was on the shelf at the lock, whose every pre-lock offer has since
        // gone, and which a stranger has planted against, shows the
        // stranger's figure. It needs both halves; a plant alone no longer
        // reaches the wall. Closing it means refusing the item outright once
        // its own offers have moved, which takes a partly-sold item off the
        // screen until the seller re-locks — a product trade, not a bug fix.
        if (view.windowLock?.has(listing.tokenId) === true) {
            kept.push(listing);
        }
    }
    return kept;
}

/**
 * The listings the Cycle card steps through: the screen's own
 * (`windowListings`, after the freeze), less every listing nobody can take.
 *
 * The owner, 2026-09-24: "Bỏ qua món không mua được trong vòng cycle". A
 * card stands twenty seconds on a wall, and an offer whose covenant refuses
 * every take (`isUnbuyable`, the listing's cheapest being one) had a card
 * with no figure and no code — twenty seconds of a shop window saying what
 * cannot be bought. Browse still lists it, labelled, as the shop does: a
 * catalogue shows the shelf, a carousel shows what to buy. A rail whose
 * every listing is unbuyable has nothing to cycle and is an empty rail —
 * `windowRail` turns a `show=all` screen past it, and the status line says
 * "Nothing here this screen can show", a sentence about the screen.
 *
 * Read after the freeze: a token whose only offer at `upto` was an
 * unbuyable remainder stays off the Cycle even once a buyable relist is
 * mined past the lock — a relist is what a plant looks like — until the
 * seller re-locks (stated, and pinned by a test in `window.test.ts`).
 */
export function cycleListings(view: StallView, params: WindowParams): TokenListing[] {
    return windowListings(view, params).filter((listing) => !isUnbuyable(cheapestOf(listing)));
}

/** The listings the listings rail steps or scrolls through in the mode that is on. */
export function wallListings(view: StallView, params: WindowParams): TokenListing[] {
    return params.mode === 'cycle' ? cycleListings(view, params) : windowListings(view, params);
}

/**
 * Which rail is on screen right now — **the one derivation there is**.
 *
 * `all` rotates; it never merges. A covenant's asked amount beside a seller's
 * own quote is what `the-two-rails-never-paint-on-one-screen` forbids, and a
 * shop screen has no tab to press to ask which figure is which.
 *
 * Pure, and taking the rail the driver holds as an argument, because the
 * painter reads it off the view and the driver keeps it in a closure — and
 * when those were two expressions the driver stepped the cursor modulo the
 * LISTINGS count while the painter indexed the quotes. Measured:
 * `show=quotes` on a stall with one listing and three quotes showed the same
 * card for ever. CLAUDE.md §4 states this for the stream in one line — "a
 * list derived in five places is how the cursor and the card come to mean
 * different rows" — and this screen had two.
 *
 * **Under `all`, an empty rail turns itself off** (2026-09-24, the owner;
 * the stream's `broadcastRail` on this surface). The Cycle skips an
 * unbuyable listing, so a listings rail of only unbuyable ones has nothing to
 * show — and a wall standing on it painted an empty strip with no code for a
 * whole dwell, every other turn. A rail with something on it wins over one
 * with nothing; with both empty the listings stand, where the status line
 * says so.
 */
export function windowRail(
    view: StallView,
    params: WindowParams,
    rail: 'listings' | 'quotes',
): 'listings' | 'quotes' {
    if (params.show !== 'all') {
        return params.show;
    }
    const hasQuotes = quotedItems(view).length > 0;
    const hasListings = wallListings(view, params).length > 0;
    if (rail === 'quotes') {
        return hasQuotes ? 'quotes' : 'listings';
    }
    return hasListings || !hasQuotes ? 'listings' : 'quotes';
}

/**
 * Whether a Cycle wall composed with these options would show nothing,
 * because every listing is one the Cycle skips (`cycleListings`) and there
 * is no quote to turn to. The composing sheet composes no link for it and
 * says why (2026-09-24, the critic): a rail with nothing at all on it was
 * refused at the picker already, and the skip made a second way to a blank
 * wall that the picker could not see.
 */
export function wallCyclesNothing(view: StallView, params: WindowParams): boolean {
    if (params.mode !== 'cycle' || params.show === 'quotes') {
        return false;
    }
    const listed = windowListings(view, params).length > 0;
    const cycled = cycleListings(view, params).length > 0;
    const quoted = quotedItems(view).length > 0;
    return listed && !cycled && (params.show === 'listings' || !quoted);
}

/** Under `all`, both rails have something to show, so the wrap turns — `broadcastTurns` on the wall. */
export function windowTurns(view: StallView, params: WindowParams): boolean {
    return params.show === 'all' && quotedItems(view).length > 0 && wallListings(view, params).length > 0;
}

/** Whether this wall takes a customer's touch: Browse, the quotes, the seller's switch. */
export function wallTouches(params: WindowParams): boolean {
    return params.touch && params.mode === 'browse';
}

/** The scrolling half of the screen, for the mode that is on. */
export function renderShopWindow(
    view: StallView,
    params: WindowParams,
    /** Only the touch wall's five ever fire; every other screen passes none. */
    handlers: Partial<StallHandlers> = {},
): HTMLElement {
    const scroll = el('div', 'stall-scroll sw');
    scroll.setAttribute('data-role', 'shop-window');
    scroll.setAttribute('data-show', params.show);

    /*
     * The sign, and the seller's own sentence inside it.
     *
     * A shop window's sign has width the phone's never had, and the first
     * draft left it as a name centred in 1720px of nothing. The announcement
     * (`STL1` tag 0x05) is the piece of copy on this screen a regular
     * customer would actually read twice — market days, a thank-you, "back on
     * the 10th" — so it fills the space rather than a decoration doing it.
     * Dropping it, which the first draft also did, took the most
     * shop-window-native thing this app has off the shop window.
     */
    const sign = header(view.stallName, undefined, undefined, view.tagline, undefined);
    const notice = announcementNote(view);
    if (notice !== null) {
        sign.querySelector('.stall-headings')?.append(notice);
    }
    scroll.append(sign);

    const body = el('main', 'stall-body');
    const strip = shelf('sw-strip');
    const rail = windowRail(view, params, view.windowRail ?? 'listings');
    const cycle = params.mode === 'cycle';
    // The customer's own half, on the quotes rail alone: a listing's road off
    // this wall is its face and then Cashtab, and "Pay several" is the quotes
    // rail's feature (`private/design/touch-2026-09-21/`).
    const touch = wallTouches(params) && rail === 'quotes';
    const selection = view.selection ?? new Map<string, bigint>();

    if (rail === 'quotes') {
        const items = quotedItems(view);
        const at = cycle ? [items[windowCursor(view, items.length)]].filter(Boolean) : items;
        const unit = selectionUnit(selection, view.prices);
        for (const item of at) {
            strip.append(
                quoteRow(item!, view, cycle, cycle && params.payCode, touch ? { unit, selection, handlers } : undefined),
            );
        }
    } else {
        const items = wallListings(view, params);
        const at = cycle ? [items[windowCursor(view, items.length)]].filter(Boolean) : items;
        for (const listing of at) {
            strip.append(listingRow(listing!, view, cycle));
        }
    }
    body.append(strip);

    /*
     * A catalogue gets ONE code — the shop's. Five identical plates down a
     * wall read as a wall of codes rather than as goods, and a code per row
     * at the size this screen needs would leave no room for the goods
     * themselves. While a touch wall's payment is composed, that one slot
     * carries the payment instead: the wall's own rule, and the reason an
     * aged plate gives the slot back rather than holding the shop's only
     * road (the critic's P2-11).
     */
    if (!cycle) {
        const paying = touch ? view.windowPaying : undefined;
        body.append(
            paying === undefined
                ? codePlate(shopLink(), copy.WINDOW_SCAN_SHOP, 'sw-plate')
                : payingPlate(paying, handlers),
        );
        if (paying !== undefined) {
            // The payment's column is wider than the shop code's: stacked in
            // 400px it ran 1004px tall and the rate line, both notes and Back
            // were cut off the bottom of a 1080 screen — and a wall is the
            // one surface where nothing below the fold is reachable.
            scroll.setAttribute('data-paying', 'on');
        }
    }
    scroll.append(body);
    if (touch) {
        scroll.append(selectionBar(view, selection, handlers));
    }
    scroll.append(statusBar(view, params, rail));
    return scroll;
}

/** Where the carousel is, clamped to a list that may have shrunk under it. */
function windowCursor(view: StallView, length: number): number {
    if (length === 0) {
        return 0;
    }
    return (view.windowCursor ?? 0) % length;
}

/**
 * What the screen is showing, and how fresh it is.
 *
 * The freshness line exists because nothing else on an unattended screen can
 * say it: `chronik-client` sends no ping, a half-open socket fires no `close`,
 * and the one recovery path that saves every other case — `visibilitychange`
 * into `resume()` — never fires on a kiosk that is visible around the clock.
 *
 * **No time, no line.** A screen that could not date its own read prints
 * nothing rather than "just now", which is §5's rule about a record this page
 * cannot date, applied where the claim is about our own reading.
 */
function statusBar(
    view: StallView,
    params: WindowParams,
    rail: 'listings' | 'quotes',
): HTMLElement {
    const bar = el('div', 'sw-status');
    // The quotes rail is read from the descriptions walk, not the book, so a
    // failed BOOK says nothing about it — §4's rule that neither side lends
    // the other its words, on a new surface.
    // The route outranks the rail: an address that never spent has no quotes
    // rail either, so the exemption below is only about the BOOK.
    const route = view.route.kind === 'pubkey' ? undefined : view.route.kind;
    const outcome =
        route !== undefined
            ? copy.windowOutcome(view.fetch?.kind, route)
            : rail === 'quotes'
              ? copy.windowQuotesOutcome({
                    failed: view.descriptionsFailed === true,
                    truncated: view.descriptionsTruncated === true,
                    answered: view.prices !== undefined,
                    rows: quotedItems(view).length,
                    hidden: withheldQuotes(view) + unreadableQuotes(view),
                })
              : // What is on the strip. Only the empty case produces a
                // sentence, so nothing else needs counting here.
                copy.windowOutcome(
                    view.fetch?.kind,
                    undefined,
                    wallListings(view, params).length,
                );
    /*
     * The lock line is the listings rail's alone. The freeze is listings-only
     * by construction — `recordIsStalls` demands the stall's own signature
     * and a 546-sat self-output, so nobody can plant a quote and a freeze
     * over that rail would be a control with nothing to do — and the sheet
     * that composes this link says so in `WINDOW_LOCK_WHY`: "Your own quotes
     * are never locked: nobody else can add one." Passing `upto` for both
     * rails printed "Showing quotes · locked at block N" on a wall in a shop,
     * contradicting the screen's own composer, with nobody standing there to
     * ask (2026-09-20).
     */
    const lockLine = rail === 'listings' ? params.upto : undefined;
    const left = el('span', 'sw-state', copy.windowState(rail, lockLine, outcome));
    left.setAttribute('data-role', 'window-state');
    bar.append(left);
    // Over records kept from the last read that finished, the quotes rail
    // says so where the book's stamp would claim they were read just now —
    // "some" when the walk that threw still read some of the rows on it
    // (`recordsKept` names the kept ones), and nothing of the kind when
    // every row on it was read now (what was kept is off this rail).
    const rows = rail === 'quotes' && view.recordsStale === true ? quotedItems(view) : [];
    const keptRows = rows.filter((item) => view.recordsKept?.has(item.tokenId) ?? true).length;
    const fresh =
        keptRows === 0
            ? copy.windowFreshness(view.readAtMs, Date.now())
            : keptRows < rows.length
              ? copy.WINDOW_SOME_QUOTES_AS_LAST_READ
              : copy.WINDOW_QUOTES_AS_LAST_READ;
    if (fresh !== undefined) {
        const right = el('span', 'sw-fresh', fresh);
        right.setAttribute('data-role', 'window-fresh');
        bar.append(right);
    }
    return bar;
}

/**
 * The options, on the seller's own side of the glass.
 *
 * Every choice here is **local to this sheet** — no app state, no handler per
 * picker, nothing on the view. The options exist only to compose a URL, so the
 * sheet keeps them in its own closure and rewrites the link field on every
 * press. A seller who closes it and reopens it starts from the defaults, which
 * is correct: the link they already bookmarked is where the choice lives.
 *
 * Two ways out, and they are two different elements on purpose. "Open here" is
 * a `<button>`; "Open in a new tab" is a real `<a target="_blank">`. §8 bans an
 * anchor on the two Pay controls because an anchor carries its destination
 * where a middle-click or "copy link address" can take it, past every listener
 * — and once a rate has aged that hands a wallet a stale amount. Nothing here
 * carries an amount and nothing here goes stale, so the anchor is right, and
 * the browser's own "open in new tab" works for free.
 */
export function shopWindowSheet(
    view: StallView,
    onClose: () => void,
    tipHeight?: number,
): HTMLElement {
    let show: WindowParams['show'] = 'all';
    let mode: WindowParams['mode'] = 'cycle';
    let payCode = true;
    let touch = false;
    let turn: WindowParams['turn'] = 'none';
    let locked = false;
    let height = tipHeight === undefined ? undefined : suggestedLock(tipHeight);
    const noListings = listingsInShopOrder(view).length === 0;
    const noQuotes = quotedItems(view).length === 0;

    const sheet = el('div', 'sheet sw-sheet');
    sheet.setAttribute('data-role', 'shop-window-sheet');

    const head = el('div', 'sheet-head');
    const title = el('div', 'sheet-head-t');
    title.append(el('h2', undefined, copy.WINDOW_TITLE));
    title.append(el('p', 'fine', copy.WINDOW_LEDE));
    head.append(title);
    const x = el('button', 'mini another sheet-x', copy.PUBLISH_CLOSE);
    x.type = 'button';
    x.setAttribute('data-role', 'shop-window-close-top');
    x.addEventListener('click', onClose);
    head.append(x);
    sheet.append(head);

    const linkField = el('input', 'share-url');
    linkField.readOnly = true;
    linkField.setAttribute('data-role', 'shop-window-link');
    const openHere = el('button', 'buy', copy.WINDOW_OPEN_HERE);
    openHere.type = 'button';
    openHere.setAttribute('data-role', 'shop-window-open-here');
    const openTab = el('a', 'mini another', copy.WINDOW_OPEN_TAB);
    openTab.setAttribute('target', '_blank');
    openTab.setAttribute('rel', 'noopener noreferrer');
    openTab.setAttribute('data-role', 'shop-window-open-tab');
    const copyBtn = el('button', 'mini another');
    copyBtn.type = 'button';
    copyBtn.setAttribute('data-role', 'shop-window-copy');
    // A Cycle wall whose every listing is skipped shows nothing: no link is
    // composed for it, and this says why and what to choose instead.
    const nothingWhy = el('p', 'fine', copy.WINDOW_CYCLE_NOTHING);
    nothingWhy.setAttribute('data-role', 'window-cycle-nothing');
    nothingWhy.hidden = true;

    const composed = (): WindowParams => ({
        show,
        mode,
        payCode,
        turn,
        // The switch's truth, not the variable's: with the pay code off the
        // link must not carry `touch=on` either, or the switch would say one
        // thing and the link set another — the 2026-09-19 defect, which the
        // touch round's own test caught again here.
        touch: touch && payCode,
        ...(locked && height !== undefined ? { upto: height } : {}),
    });
    /**
     * The switch's truth is `touch && payCode`, and `settle` owns it: a press
     * over a pay code that is off paints the correction rather than a state
     * the link does not carry. The row is hidden outside Browse, where the
     * option means nothing — never disabled, which reads as a control that
     * does nothing (`modePicker`'s own rule on the stream guide).
     */
    const settleTouch = (): void => {
        touchRow.hidden = mode !== 'browse';
        touchWhy.hidden = payCode;
        paintSwitch(touchSwitch, touch && payCode);
        sync();
    };

    const sync = (): void => {
        const params = composed();
        const blank = wallCyclesNothing(view, params);
        const url = windowLinkFor(params);
        nothingWhy.hidden = !blank;
        nothingWhy.textContent =
            quotedItems(view).length > 0 ? copy.WINDOW_CYCLE_NOTHING_QUOTED : copy.WINDOW_CYCLE_NOTHING;
        linkField.value = blank ? '' : url;
        openHere.disabled = blank;
        copyBtn.disabled = blank;
        if (blank) {
            openTab.removeAttribute('href');
            openTab.setAttribute('aria-disabled', 'true');
        } else {
            openTab.setAttribute('href', url);
            openTab.removeAttribute('aria-disabled');
        }
        screen.setAttribute('data-mode', mode);
        screen.setAttribute('data-show', show);
        screen.setAttribute('data-code', String(payCode));
        cap.textContent = copy.windowPreviewCaption(showWords[show], modeWords[mode], mode === 'cycle');
    };

    const picker = <T extends string>(
        label: string,
        options: ReadonlyArray<readonly [T, string, boolean?]>,
        current: () => T,
        set: (value: T) => void,
    ): HTMLElement => {
        const wrap = el('div');
        wrap.append(el('label', 'paste-label', label));
        const seg = el('div', 'seg');
        for (const [value, words, empty] of options) {
            const button = el('button', 'seg-b', words);
            button.type = 'button';
            // A rail this stall has nothing on is a blank wall for however
            // long the screen is left running, so the sheet says so where the
            // choice is made rather than letting the seller find out in the
            // shop.
            if (empty === true) {
                button.disabled = true;
                button.title = copy.WINDOW_RAIL_EMPTY;
                button.setAttribute('data-role-empty', 'true');
            }
            button.setAttribute('data-role', `window-${label.toLowerCase()}-${value}`);
            button.setAttribute('aria-pressed', String(current() === value));
            button.addEventListener('click', () => {
                set(value);
                for (const other of seg.querySelectorAll('.seg-b')) {
                    other.setAttribute('aria-pressed', 'false');
                }
                button.setAttribute('aria-pressed', 'true');
                sync();
            });
            seg.append(button);
        }
        wrap.append(seg);
        return wrap;
    };

    const form = el('form', 'paste sw-form');
    form.addEventListener('submit', (event) => event.preventDefault());
    /*
     * Four groups (round 16), each one job: what the screen shows, a
     * preview of it with the code switch, the lock, and opening it. The
     * controls and their roles are the ones the tests drive; only the
     * grouping, the preview and the copy control are new.
     */
    const group = (role: string, title: string): HTMLElement => {
        const box = el('div', 'sw-group');
        box.setAttribute('data-role', `window-group-${role}`);
        box.append(el('p', 'pub sw-gt', title));
        return box;
    };
    const shows = group('show', copy.WINDOW_GROUP_SHOW);
    shows.append(
        picker(
            copy.WINDOW_SHOW_LABEL,
            [
                ['listings', copy.WINDOW_SHOW_LISTINGS, noListings],
                ['quotes', copy.WINDOW_SHOW_QUOTES, noQuotes],
                ['all', copy.WINDOW_SHOW_ALL, noListings && noQuotes],
            ] as const,
            () => show,
            (value) => {
                show = value;
            },
        ),
    );
    shows.append(
        picker(
            copy.WINDOW_MODE_LABEL,
            [
                ['cycle', copy.WINDOW_MODE_CYCLE],
                ['browse', copy.WINDOW_MODE_BROWSE],
            ] as const,
            () => mode,
            (value) => {
                mode = value;
                settleTouch();
            },
        ),
    );
    shows.append(el('p', 'fine', copy.WINDOW_MODE_WHY));
    /*
     * "Pay several" on a touch screen (owner, 2026-09-21). Revealed by
     * Browse — `cycle` shows one card and has no list to choose from — and
     * a CONTROLLED switch whose truth is `touch && payCode`: a price board
     * that takes payment at the counter has nowhere to put a code that pays
     * the quotes a customer picked, so turning the code off turns this off
     * and the line beside it says why (the critic's P2-10; the 2026-09-19
     * defect was a switch that said one thing and set another).
     */
    const touchRow = el('div', 'sw-touch');
    const touchSwitch = switchControl(
        copy.WINDOW_TOUCH_SWITCH,
        'window-touch-switch',
        false,
        (on) => {
            touch = on;
            settleTouch();
        },
        () => touch && payCode,
    );
    touchRow.append(touchSwitch);
    touchRow.append(el('p', 'fine', copy.WINDOW_TOUCH_WHY));
    const touchWhy = el('p', 'fine', copy.WINDOW_TOUCH_NEEDS_CODE);
    touchWhy.setAttribute('data-role', 'window-touch-why');
    touchRow.append(touchWhy);
    shows.append(touchRow);

    shows.append(
        picker(
            copy.WINDOW_TURN_LABEL,
            [
                ['none', copy.WINDOW_TURN_NONE],
                ['cw', copy.WINDOW_TURN_CW],
                ['ccw', copy.WINDOW_TURN_CCW],
            ] as const,
            () => turn,
            (value) => {
                turn = value;
            },
        ),
    );
    shows.append(el('p', 'fine', copy.WINDOW_TURN_WHY));
    form.append(shows);

    /*
     * On, because the code is what the quotes rail is for. Off makes the
     * screen a price board for a shop that takes payment at the counter —
     * a whole way of using this feature, and one press rather than a second
     * link to compose by hand.
     */
    // The preview: a schematic of the wall, never a render — one card and
    // its code in cycle, a strip of rows in browse — captioned in words so
    // the picture is not the only thing saying what was chosen.
    const preview = group('preview', copy.WINDOW_GROUP_PREVIEW);
    const screen = el('div', 'sw-preview');
    screen.setAttribute('data-role', 'window-preview');
    screen.setAttribute('aria-hidden', 'true');
    const wall = el('div', 'sw-pv-wall');
    wall.append(el('i', 'sw-pv-card'), el('i', 'sw-pv-qr'));
    screen.append(wall);
    preview.append(screen);
    const cap = el('p', 'fine sw-preview-cap');
    cap.setAttribute('data-role', 'window-preview-cap');
    preview.append(cap);
    const showWords: Record<WindowParams['show'], string> = {
        listings: copy.WINDOW_SHOW_LISTINGS,
        quotes: copy.WINDOW_SHOW_QUOTES,
        all: copy.WINDOW_SHOW_ALL,
    };
    const modeWords: Record<WindowParams['mode'], string> = {
        cycle: copy.WINDOW_MODE_CYCLE,
        browse: copy.WINDOW_MODE_BROWSE,
    };

    const codeSwitch = switchControl(
        copy.WINDOW_PAYCODE_SWITCH,
        'window-paycode-switch',
        true,
        (on) => {
            payCode = on;
            settleTouch();
        },
    );
    preview.append(codeSwitch);
    preview.append(el('p', 'fine', copy.WINDOW_PAYCODE_WHY));
    form.append(preview);

    const lock = group('lock', copy.WINDOW_LOCK_LABEL);
    /*
     * The switch comes first, and the machinery only after it.
     *
     * A block height is a thing a seller has to go and look up, and most
     * stalls never meet the problem it solves — so the sheet does not put one
     * in front of everybody. Off is the default and off is the common answer;
     * the height field, its refusal line and the explanation all live behind
     * this one press.
     */
    const lockSwitch = switchControl(
        copy.WINDOW_LOCK_SWITCH,
        'window-lock-switch',
        false,
        (on) => showLock(on),
    );
    lock.append(lockSwitch);
    lock.append(el('p', 'fine', copy.WINDOW_LOCK_SWITCH_WHY));
    const lockRow = el('div', 'sw-lock');
    /*
     * The control that actually decides `upto`, and it is a switch like the
     * two above it (2026-09-20). It was a bare `.mini` carrying `aria-pressed`
     * and nothing else — the exact hole `1d25685` closed for the other two,
     * still open on the one that matters: `stall.css` has no base rule for
     * that attribute and only two of the three looks re-state
     * `.t-* .mini[aria-pressed='true']`, so on Neo pressing the lock changed
     * nothing on screen. Its truth is `locked && height !== undefined`, which
     * `settle` owns, so it is a CONTROLLED switch: the press asks `locked`
     * rather than the attribute it may have been corrected through.
     */
    const lockPress = switchControl(
        copy.WINDOW_LOCK_PRESS,
        'window-lock',
        false,
        (on) => {
            locked = on;
            settle();
        },
        () => locked,
    );
    const heightField = el('input', 'paste-in sw-block');
    heightField.setAttribute('inputmode', 'numeric');
    heightField.setAttribute('data-role', 'window-lock-height');
    heightField.value = height === undefined ? '' : String(height);
    const refused = el('p', 'fine', copy.WINDOW_LOCK_REFUSED);
    refused.setAttribute('data-role', 'window-lock-refused');
    refused.hidden = true;
    /**
     * A lock is on only when there is a height to lock at. Pressing it over a
     * field the parse refuses used to say `aria-pressed="true"` while the
     * link silently carried no `upto` — a control claiming to do the one
     * thing it was not doing.
     */
    const settle = (): void => {
        const typed = heightField.value.trim();
        height = parseBlockParam(typed);
        refused.hidden = typed === '' || height !== undefined;
        paintSwitch(lockPress, locked && height !== undefined);
        sync();
    };
    heightField.addEventListener('input', settle);
    lockRow.append(lockPress, heightField);
    const lockWhy = el('p', 'fine', copy.WINDOW_LOCK_WHY);
    lock.append(lockRow);
    lock.append(refused);
    lock.append(lockWhy);
    form.append(lock);
    // Hidden until the switch is on, and turning it off takes the lock with
    // it — a link must never carry an `upto` from a control the seller can no
    // longer see.
    const showLock = (on: boolean): void => {
        lockRow.hidden = !on;
        lockWhy.hidden = !on;
        if (!on) {
            refused.hidden = true;
            locked = false;
            paintSwitch(lockPress, false);
        }
        sync();
    };
    showLock(false);
    sheet.append(form);

    const open = group('open', copy.WINDOW_GROUP_OPEN);
    linkField.setAttribute('aria-label', copy.WINDOW_LINK_LABEL);
    open.append(nothingWhy);
    open.append(linkField);
    open.append(el('p', 'fine', copy.WINDOW_LINK_WHY));
    openHere.addEventListener('click', () => {
        window.location.assign(windowLinkFor(composed()));
    });
    // The copy control, for the shop's own computer: the same fallback the
    // share link keeps — select the field and say so when the clipboard
    // refuses.
    const say = glyphLabel(copyBtn, 'copy', copy.COPY_LINK);
    const fallback = (): void => {
        linkField.focus();
        linkField.select();
        say(copy.COPY_LINK_FALLBACK);
    };
    copyBtn.addEventListener('click', () => {
        const clipboard = navigator.clipboard;
        if (clipboard !== undefined && typeof clipboard.writeText === 'function') {
            void clipboard.writeText(linkField.value).then(
                () => {
                    say(copy.LINK_COPIED, 'check');
                },
                () => {
                    fallback();
                },
            );
            return;
        }
        fallback();
    });
    const acts = el('div', 'acts');
    acts.append(openHere, openTab, copyBtn);
    open.append(acts);
    sheet.append(open);

    const foot = el('div', 'sheet-foot');
    const close = el('button', 'mini another', copy.PUBLISH_CLOSE);
    close.type = 'button';
    close.setAttribute('data-role', 'shop-window-close');
    close.addEventListener('click', onClose);
    foot.append(close);
    sheet.append(foot);

    settleTouch();
    return sheet;
}
