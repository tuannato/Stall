
import { EMBED_HEIGHT, EMBED_WIDTH, embedImagePath, embedSnippet } from '../domain/embed';
import {
    CASHTAB_LIST_URL,
    cashtabPayUrl,
    cashtabPublishUrl,
    cashtabTokenUrl,
    payBip21,
    payECashPayUrl,
    payECashPublishUrl,
    publishBip21,
    CASHTAB_HOME_URL,
} from '../domain/cashtab';
import {
    DEFAULT_FIAT_CODE,
    QUOTE_UNITS,
    fiatCurrency,
    formatFiat,
    formatXecRate,
    isQuoteUnit,
    quoteUnitExponent,
    satsForQuote,
    satsWithSurcharge,
    withSymbol,
} from '../domain/fiat';
import { isPriceable, sectionsOf, type Category } from '../domain/category';
import { ICON_HERO_SIZE, ICON_ROW_SIZE, iconUrl, type IconSize } from '../domain/icons';
import { tokenUrl, tokenUrlHost } from '../domain/tokenlink';
import { fitsQr, qrMatrix, qrScansInBox } from '../domain/qr';
import { OP_RETURN_BUDGET, encodeManifestHex } from '../domain/manifest';
import { encodeMultiPaymentMemoHex, encodePaymentMemoHex } from '../domain/payment';
import {
    MAX_SELECTION_ENTRIES,
    pruneSelection,
    selectionCount,
    selectionGlance,
    selectionHasSurcharge,
    selectionSats,
    selectionTolerance,
    selectionUnit,
} from '../domain/selection';
import {
    MAX_DESCRIPTION_BYTES,
    XEC_PRICE_CODE,
    descriptionBytes,
    descriptionRecordBytes,
    encodeDescriptionHex,
    encodeRemovalHex,
    formatPriceFigure,
    parsePriceFigure,
    parseSurchargePct,
    samePrice,
    surchargedQuote,
    type TokenPrice,
} from '../domain/description';
import { movedRecords, samePayment, type RecordsNow } from '../domain/records';
import {
    compareOffers,
    DUST_SATS,
    formatAtoms,
    formatTokenRate,
    formatXec,
    isUnbuyable,
    RATE_TOO_SMALL,
} from '../domain/money';
import { shortAddress,
    parseSellerParam,
    PAY_PARAM_PREFIX,
    itemLandingUrl,
    payLandingUrl,
    stallPath,
} from '../domain/route';
import { isLegibleText, TOKEN_NAME_MAX_CHARS, cutAtCodePoints, scriptOf, shortTokenId } from '../domain/text';
import { glyph, glyphLabel, SVG_NS } from './glyphs';
import { armDoorTyping } from './doorTyping';
import { isWithheldToken } from '../domain/withheld';
import type { GenesisAttribution } from '../domain/genesis';
import { recordAge } from '../domain/age';
import {
    attachmentClasses,
    attachmentMount,
    attachmentNodesWanted,
    chooseAttachment,
    withMood,
    type ShippedAttachment,
} from '../domain/attachments';
import {
    CARRIES_WORN_ONLY_LOOKS,
    attachmentsForLook,
    decodeLook,
    lookSheetOf,
    paintableLook,
    publishableLookFlags,
    wornForLook,
    LOOK_ATTACHMENTS,
    LOOK_ROWS,
    type PaintedLook,
} from '../domain/lookTable';
import { askForLookSheet, lookSheetState, waitForLookSheet } from './lookSheets';
import { applyNameTiers, lookMark } from './lookHooks';
import { fitWallFigures, forgetWallFit } from './wallFit';
import type {
    SelectionAsk,
    RememberedSurcharge,
    EventStatus,
    FetchStatus,
    HostAttempt,
    PanelKind,
    PosterFormat,
    RouteWhy,
    SessionTokenCache,
    ShopSort,
    ShopTab,
    StallEvent,
    StallHistory,
    StallOffer,
    StallView,
    TokenMeta,
    Overlay,
    PayRateAnswer,
    PayRateOutcome,
    PayRateWhy,
    WindowParams,
} from '../domain/state';
import { MAX_ACTIVITY_PAGES, MAX_STALL_EVENTS } from '../domain/state';
import { EXPLORER_TX_URL } from '../domain/explorer';
import {
    DEFAULT_THEME,
    DEFAULT_THEME_ID,
    FONT_STACKS,
    NEO_CITY_THEME_ID,
    RURAL_THEME_ID,
    themeVars,
    type DecodedTheme,
} from '../domain/theme';
import { stallMark } from './brand';
import * as copy from './copy';
import { armTicker, renderBroadcastView } from './broadcast';
import { renderShopWindow, sayHiddenPayLines, shopWindowSheet, wallTouches } from './window';
import { OBS_GUIDE_TITLE, paintObsGuide, OBS_GUIDE_LEDE } from './obsGuide';
import {
    drawPosterWhenFontsLoad,
    posterSpec,
    savePng,
    type PosterItem,
    type PosterKind,
    type PosterPaint,
} from './posterImage';
import {
    ROW_MARQUEE,
    STREAM_MARQUEE,
    WINDOW_MARQUEE,
    applyMarquees,
    marqueeNode,
    remeasureWhenFontsReady,
} from './marquee';
import deckBeans from './deck-beans.png';
import deckTea from './deck-tea.png';
import deckPixel from './deck-pixel.png';
import './stall.css';
import './theme-modern.css';
import './theme-neo.css';
import './theme-rural.css';
import './broadcast.css';

/**
 * What an open pay sheet had on screen as it handed itself back to the app
 * (`onPayRecordMoved`; CRITIC-CARRYOVER-6 item 1): the rate its figure was
 * composed at — a rate it took in place (the valve's answer, the refresh
 * control's, its own ask for a moved unit) is one the app never painted —
 * and the later of its two change stamps, on the page's monotonic clock: a
 * record's, which the app already holds (`onPayFigureChanged`), and a rate
 * answer's, which is sheet-local until now. The app's paint then carries a
 * grace still running, and a figure composed at another rate than this one
 * is a change on screen that starts its own.
 */
export type PayShown = {
    readonly rate: bigint | undefined;
    readonly changedAtMs: number | undefined;
    /**
     * The valve's outcome, when its line is the one standing — newer than
     * any change of the record under the sheet (CRITIC-CARRYOVER-6 item 4)
     * — so the paint that replaces the sheet says the line the buyer was
     * reading, and an absorbed press repeats it. Absent when the record's
     * line stands.
     */
    readonly outcome?: PayRateOutcome;
    /**
     * A press on the sheet opened a wallet after it last absorbed a Pay
     * press, so that line is said without its ask on the paint that
     * replaces the sheet too (`PAY_VALVE_TEXT_AFTER_OPEN`;
     * CRITIC-CARRYOVER-7 item 2). Meaningful beside `outcome` alone, and
     * sent by "Pay several" alone: the one sheet that hands its valve line
     * back to a sheet that composes again (a chosen item taken out, the rest
     * standing).
     */
    readonly opened?: boolean;
    /**
     * An ask this sheet made — the valve's or the refresh control's — was
     * still out as it handed itself back: the app says so on the sheet it
     * paints in its place (`payRateAsking`), so that sheet sends no second
     * ask while the first is out, and paints the answer when it lands, the
     * sheet that asked being gone (CRITIC-CARRYOVER-10 item 5: one ask at a
     * time held per sheet, not across a hand-back).
     */
    readonly asking?: true;
};

export type StallHandlers = {
    /**
     * Open the shop window's options. The Studio's own control; the window
     * itself is reached by the link that sheet composes.
     */
    onOpenShopWindow?: () => void;
    /** The stream recipe and the embed code, each its own sheet (round 16). */
    onOpenStream?: () => void;
    onOpenEmbed?: () => void;
    /** Open one token's face on one rail — the expander raised to a surface. */
    onOpenItem: (tokenId: string, rail: 'listings' | 'quotes') => void;
    /** The item face's fold was opened or closed: state only, no paint. */
    onItemHow?: (open: boolean) => void;
    /**
     * The face's picture was opened or closed at full size. It paints —
     * unlike the fold above, which only records — because the surface it
     * opens is the whole screen. Optional, so a render-only test that never
     * mounts it gets a tile with no control, which is also what a screen
     * with no handler should paint.
     */
    onZoomIcon?: (open: boolean) => void;
    onRetry: () => void;
    onCloseSheet: () => void;
    /** Apex paste. Optional so a render-only test need not invent navigation. */
    onOpenStall?: (raw: string, pasted?: boolean) => void;
    /** Stall → apex. Optional so a render-only test need not invent navigation. */
    onGoHome?: () => void;
    /** Toggle whether the bare domain opens this stall. */
    onToggleDefault?: (raw: string) => void;
    /**
     * The describe sheet handed a quote to a wallet: remember its surcharge
     * (or that it carried none) for the next quote on this stall (§2's
     * second named storage exception, D5 2026-09-21).
     */
    onRememberSurcharge?: (pct: RememberedSurcharge) => void;
    /** Forget what this browser remembers for this stall — the Studio's "This browser" block. */
    onForgetSurcharge?: () => void;
    /** Open the stall's own record: name, tagline, announcement, look, decor. */
    onOpenPublish?: () => void;
    /**
     * Open one token's record. The id is a preselection, never a promise: the
     * picker's set is what the stall lists, and an id that is not in it simply
     * does not select.
     */
    onOpenDescribe?: (tokenId?: string) => void;
    /** Change the currency the fiat line is read in. */
    onChangeFiat?: (code: string) => void;
    /**
     * Open the pay sheet for one quoted item. The app fetches and freezes the
     * rate there, so the figure a buyer reads cannot move under their cursor.
     */
    onOpenPay?: (tokenId: string) => void;
    /**
     * Ask the feed for a fresh rate for the open pay sheet: it is remembered
     * without a paint and handed straight back, because the sheet holds the
     * buyer's own quantity in its closure and a repaint would throw it away.
     *
     * The fetch itself stays on the app's side of the wall; the sheet decides
     * when to ask, which is on the refresh control and on a stale press.
     */
    /**
     * The quantity the buyer typed into the pay sheet, so a repaint — the
     * rate landing, a flush when the overlay closes — rebuilds the sheet with
     * it rather than at one. Answers nothing and paints nothing.
     */
    onPayQuantity?: (tokenId: string, quantity: bigint) => void;
    /**
     * "Pay several" (2026-09-21): the strip under the rail tabs opens and
     * closes, a row's stepper sets one item's count (zero removes it), the
     * strip or a row asks its one question (undefined answers No), Clear
     * empties the selection, and the sheet composes one payment for the
     * lot. All of it is `boot` closure state written back at paint time.
     */
    onToggleSelection?: () => void;
    onSelectionSet?: (tokenId: string, count: bigint) => void;
    onSelectionAsk?: (ask: SelectionAsk | undefined) => void;
    onSelectionClear?: () => void;
    onOpenPaySeveral?: () => void;
    /**
     * The touch wall's own two (2026-09-21): the Pay press, which freezes a
     * payment and paints it into the wall's one code slot, and Back, which
     * gives the slot to the shop's code again. The steppers and Clear all
     * are the phone's `onSelectionSet` / `onSelectionClear`, because they
     * do the same thing to the same state.
     */
    onWallPay?: () => void;
    onWallBack?: () => void;
    /**
     * One fresh rate for the pay sheet, or the reason there is none — a feed
     * that did not answer, or an answer this page refuses (CLAUDE §8). Bare
     * `undefined` is tolerated and read as no answer.
     */
    onPayRate?: (timeoutMs?: number) => Promise<PayRateAnswer | undefined>;
    /**
     * The seller's records as the app holds them now, for a Pay press to
     * judge the records its sheet composed from against (`movedRecords`): a
     * sheet holds the live paint, so what it painted may be older than this.
     */
    onPayRecords?: () => RecordsNow;
    /**
     * A press on the open sheet opened nothing because the figure changed
     * under it — a record the press found moved, or a Pay press inside the
     * grace of a change (`PAY_RECOMPOSE_GRACE_MS`): paint the sheet again
     * from the records as they stand, saying so. `tokenId` names the single
     * sheet's item and is absent for "Pay several"; a sheet no longer open is
     * left alone. `pressed` says whether a PAY press did it — never the
     * refresh control, and never an ask's tail — because only then may the
     * line ask for the press again (CRITIC-CARRYOVER-4 item 4). `shown` is
     * what the sheet had on screen as it handed itself back (`PayShown`),
     * absent when the app's own tail does it.
     */
    onPayRecordMoved?: (tokenId: string | undefined, pressed: boolean, shown?: PayShown) => void;
    /**
     * The figure on the open sheet changed under the buyer, in place (a
     * re-read recomposed it, or a rate the sheet asked for itself moved it):
     * when, on the page's monotonic clock (`performance.now()`), and which
     * items changed — so the app carries the grace and the line across the
     * next paint (`payChangedAt`, `payRecordMoved`).
     */
    onPayFigureChanged?: (atMs: number, tokenIds: readonly string[]) => void;
    /** A press on the open sheet opened a wallet: the line stops asking for another. */
    onPayWalletOpened?: () => void;
    /**
     * One token, on the seller's own ask: its genesis facts, and whether this
     * stall's own wallet minted it.
     *
     * **Answered, never painted.** The describe sheet holds a half-written
     * record in the DOM and nowhere else, so an answer that triggered a repaint
     * would take it — this hands the answer back and the sheet refreshes in
     * place. The read itself stays on the app's side of the wall; `src/ui`
     * never imports chronik.
     */
    onLookupToken?: (
        tokenId: string,
    ) => Promise<{ meta?: TokenMeta; attribution: GenesisAttribution }>;
    /** Close whichever sheet is open. They all wear the same way out. */
    onClosePublish?: () => void;
    /**
     * Open the poster sheet. Bare, it is the Share card's control (`print`);
     * the describe sheet asks for a `tag` on one token and names itself as
     * `from`, so closing the poster returns to it.
     */
    onOpenPoster?: (format?: PosterFormat, tokenId?: string, from?: 'describe') => void;
    onClosePoster?: () => void;
    onChoosePosterFormat?: (format: PosterFormat) => void;
    /** The tag's item picker: one quoted token. */
    onChoosePosterItem?: (tokenId: string) => void;
    /** Switch the shell's panel. UI state only: no navigation, no load. */
    onSwitchPanel?: (panel: PanelKind) => void;
    /** Pin or unpin this stall on the browser's front door. */
    onTogglePin?: (raw: string) => void;
    /** Reorder a big shop's cards. UI state only, like the panel. */
    onChangeSort?: (sort: ShopSort) => void;
    /**
     * Show the other rail of the Shop panel. UI state only, like the sort —
     * no navigation, no load, and nothing written down: which figures a
     * reader is looking at is not a fact about the stall.
     */
    onSwitchShopTab?: (tab: ShopTab) => void;
    /** Narrow a big shop to cards matching the typed text. */
    onChangeFilter?: (text: string) => void;
    /**
     * The seller tries a look on. Undefined clears it — picking the
     * record's own look back is how a preview ends.
     */
    onPreviewLook?: (preview: { themeId: number; attachmentFlags: number } | undefined) => void;
    /**
     * Read one more page of this address's history.
     *
     * **A plain handler, called by whatever asks.** The panel's control calls
     * it, and so does an `IntersectionObserver` on the sentinel when the
     * reader scrolls to the foot of the list — the observer is an
     * accelerator, never the mechanism, because happy-dom's is a no-op and a
     * paging path only a real browser can reach is a paging path no test can
     * drive. The app decides which page that is; the panel never counts.
     */
    onReadHistoryPage?: () => void;
};

/**
 * One detached image per token for the session. `renderStall` throws the tree
 * away on every paint; a fresh `<img src>` each time is a request burst.
 * Initials stay until this image has loaded. A failed load keeps them.
 */
type IconEntry =
    | { state: 'pending'; img: HTMLImageElement }
    | { state: 'loaded'; img: HTMLImageElement }
    | { state: 'error' };

const iconCache = new Map<string, IconEntry>();

/** Cells from the current paint, so a load reveals without walking `document`. */
const paintedIconCells = new Map<string, HTMLElement[]>();

export function resetIconsForTests(): void {
    iconCache.clear();
    paintedIconCells.clear();
}

/**
 * Every handler in `app.ts` ends in a repaint, and a repaint replaces the whole
 * tree — so pressing Enter on the fifth offer put focus back on `<body>`, and a
 * keyboard user had to tab from the top of the page to read the disclosure they
 * had just opened. A live agora message did the same thing mid-interaction.
 *
 * The fix is a stable name per control that survives the rebuild. `publishSheet`
 * already knew this for one input — it rebuilds in place rather than repainting,
 * "a repaint would take the focus out of the field on every keystroke" — and the
 * lesson was never generalised.
 */
function focusKeyOf(node: Element | null): string | null {
    if (node === null) {
        return null;
    }
    return node.getAttribute('data-focus-key');
}

/**
 * Compared by value, never interpolated into a selector: an offer's key carries
 * a chain-derived txid, and `querySelector` would be parsing it.
 *
 * Says whether it landed: the caller owns what happens when the control is
 * gone, because "gone" means two different things — a sold row must not hand
 * focus to whatever replaced it, and a closed sheet must hand focus back to
 * its opener rather than dropping a keyboard visitor at `<body>`, which
 * resets a screen reader to the top of the page.
 */
/**
 * Where focus goes when a "Pay several" control replaced itself: "−" at
 * one → the question's No; Yes or No on a row → that row's "+" (the stepper
 * is back, at zero or at one); Yes or No on Clear → Clear, then the toggle.
 */
function selectionFocusEdge(key: string | null): readonly string[] {
    if (key === null) {
        return [];
    }
    const step = /^selection-step:(.+):fewer$/.exec(key);
    if (step !== null) {
        return [`selection-no:${step[1]!}`];
    }
    const answer = /^selection-(?:yes|no):(.+)$/.exec(key);
    if (answer !== null) {
        return answer[1] === 'clear'
            ? ['selection-clear', 'selection-toggle']
            : [`selection-step:${answer[1]!}:more`];
    }
    return [];
}

function restoreFocus(root: HTMLElement, key: string | null): boolean {
    if (key === null) {
        return false;
    }
    for (const node of root.querySelectorAll('[data-focus-key]')) {
        if (node.getAttribute('data-focus-key') === key) {
            (node as HTMLElement).focus();
            // A rebuilt text field starts its caret at 0, so a visitor typing
            // into the find box would insert every next letter at the front.
            if (node instanceof HTMLInputElement) {
                const end = node.value.length;
                try {
                    node.setSelectionRange(end, end);
                } catch {
                    // Some input types refuse selection; focus is enough.
                }
            }
            return true;
        }
    }
    return false;
}

/**
 * Across paints, one fact each: whether the last painted view held an open
 * overlay, and the focus key of the control the visitor was on when it
 * opened. Module state rather than view state on purpose — it describes the
 * DOM this module just built, not the stall, and it must survive
 * `replaceChildren` exactly because nothing in the tree does.
 */
let overlayWasOpen = false;
/** Whether the last paint mounted an item face — the open edge focuses its back control. */
let faceWasOpen = false;
let overlayOpener: string | null = null;

/**
 * The one node a live update may speak through. It lives on `<body>`, beside
 * the root and not inside it, because `renderStall` replaces the whole tree
 * on every paint — an `aria-live` region rebuilt with the paint it is meant
 * to announce is a region a screen reader never hears. Polite, and only for
 * the book: a page whose premise is a live socket said nothing at all to a
 * visitor who cannot see the outline pulse.
 */
function announce(doc: Document, message: string): void {
    let region = doc.getElementById('sr-live');
    if (region === null) {
        region = doc.createElement('div');
        region.id = 'sr-live';
        region.className = 'sr-live';
        region.setAttribute('role', 'status');
        doc.body.append(region);
    }
    // The same text twice is not re-announced; alternate an invisible tail.
    region.textContent = region.textContent === message ? `${message} ` : message;
}

/**
 * `node` with a `data-role`, returned: a role names a sentence the layout
 * probe reads by role (the money and signing sentences on the four sheets,
 * `layout/honestDisplay.ts`) and paints nothing.
 */
function roled<T extends HTMLElement>(node: T, role: string): T {
    node.setAttribute('data-role', role);
    return node;
}

/** No holdings: the gate's `held` where only the look it paints is asked, never what it wears. */
const NO_HOLDINGS: ReadonlySet<string> = new Set();

/**
 * The record's look through the gate (`paintableLook`, `lookTable.ts`):
 * what the published record paints — its own look, or, for a paid look this
 * stall holds no licence for, the default wearing nothing — and why when it
 * is not its own. The sign's note, the Wearing row and the frame read this,
 * never `view.recordTheme` alone; the worn set itself is the app's
 * (`view.worn`, through the same gate). One of the few functions that may
 * read the record's look or flags at all
 * (`no-site-paints-the-record-look-around-the-gate`).
 */
function recordLook(view: StallView): PaintedLook {
    return paintableLook(view.recordTheme ?? DEFAULT_THEME, view.recordFlags ?? 0, view.heldTokens ?? NO_HOLDINGS);
}

/**
 * The look and flags the record paints, as the try-on compares against
 * them: the record's own, or — under a paid look not unlocked — the
 * default's with no flag, because that is what is on screen. So a seller
 * whose record names a locked look can try that look on (it differs from
 * what paints), and choosing the default back is no try-on at all.
 */
function recordAsPainted(view: StallView): { themeId: number; attachmentFlags: number } {
    const painted = recordLook(view);
    return painted.why === 'not-unlocked'
        ? { themeId: painted.theme.id, attachmentFlags: 0 }
        : { themeId: (view.recordTheme ?? DEFAULT_THEME).id, attachmentFlags: view.recordFlags ?? 0 };
}

/**
 * The record's look read back as words — the Studio's look row: its row's
 * label, or the number for an id this build ships no row for. A string, so
 * it paints nothing; the look on screen is `paintedTheme`'s.
 */
function recordLookLabel(view: StallView): string {
    return lookLabel(view.recordTheme ?? DEFAULT_THEME);
}

/**
 * The words for look `id` on the name sheet's "Publishes:" line: the
 * record's own look object while the choice is still that look, so a look
 * handed to the renderer as a row names itself; any other choice is a
 * picker row, decoded. A string, like `recordLookLabel`.
 */
function lookLabelOf(view: StallView, id: number): string {
    const record = view.recordTheme ?? DEFAULT_THEME;
    return lookLabel(id === record.id ? record : decodeLook(id));
}

/**
 * A look being tried on outranks the record's own on every paint — that is
 * what lets the seller walk to the Shop tab and see the candidate
 * storefront instead of snapping back. Previewing shows the rows
 * regardless of holding (looking is free); only a published record ever
 * needs the entitlement. One rule, one place: the frame and every card
 * that must know which look is painting it (`priceTier`'s per-look
 * ceilings) read it here. A preview is a try-on only where it differs from
 * what the record paints (`recordAsPainted`).
 */
function activePreview(view: StallView): { themeId: number; attachmentFlags: number } | undefined {
    const record = recordAsPainted(view);
    return view.previewLook !== undefined &&
        (view.previewLook.themeId !== record.themeId ||
            view.previewLook.attachmentFlags !== record.attachmentFlags)
        ? view.previewLook
        : undefined;
}

export function paintedThemeId(view: StallView): number {
    return activePreview(view)?.themeId ?? paintedTheme(view).id;
}

/**
 * The whole look that is painting, not just its id — the same answer
 * `renderStall` gives the frame, for the screens that read a look's *words*,
 * its *markup* and its price ladders (`tierCeilings`, and the overlay's in
 * `broadcast.ts`) off the row rather than by id.
 *
 * The sparse-shop chrome is exactly that: `theme.sparse.kind` chooses which
 * children the motif mounts, and each look's sheet styles only its own kind.
 * Those four call sites read the record's look (`view.recordTheme` now) — so a seller
 * trying Modern on over a published Rural stall got Rural's PLANKS markup
 * under Modern's stylesheet: the planks and carvings had no rules, and the
 * one child that carries its own colours, the Stall mark, was left hanging
 * off the motif's top-left corner with nothing around it. Measured on the
 * owner's own stall, 2026-09-17, on both Modern and Neo.
 *
 * Same family as `1c52639` (the node rows) and `d52c555` (the sheet's own
 * summary): whatever the try-on paints, it paints whole.
 */
export function paintedTheme(view: StallView): DecodedTheme {
    const previewed = activePreview(view);
    if (CARRIES_WORN_ONLY_LOOKS) {
        return paintedOnThisPage(view, previewed);
    }
    return previewed !== undefined ? decodeLook(previewed.themeId) : recordLook(view).theme;
}

/**
 * Where look `theme`'s own sheet stands on this page, as the app wrote it at
 * paint time (`view.lookSheets`; 8d2): `undefined` for a row that needs no
 * sheet of its own — a shipped look, whose sheet is in the entry CSS, the
 * default a locked look paints, an id this build carries no row for — and
 * `pending` for a worn-only row nobody has asked for yet.
 */
function sheetOnPage(view: StallView, theme: DecodedTheme): 'pending' | 'ready' | 'failed' | undefined {
    return lookSheetOf(theme) === undefined ? undefined : (view.lookSheets?.get(theme.id) ?? 'pending');
}

/** True when `theme` can paint on this page now: it needs no sheet of its own, or its sheet is ready. */
function onPage(view: StallView, theme: DecodedTheme): boolean {
    const state = sheetOnPage(view, theme);
    return state === undefined || state === 'ready';
}

/**
 * The record's look held back for its sheet (8d2): the state of that sheet
 * when the row the gate chose is worn-only and its sheet is not ready on this
 * page, and `undefined` when the record's look paints as it is. A locked look
 * paints the default, a shipped row, so it is never held.
 */
function recordHeld(view: StallView): 'pending' | 'failed' | undefined {
    const state = sheetOnPage(view, recordLook(view).theme);
    return state === 'ready' ? undefined : state;
}

/**
 * The look a paint puts on screen in a build that carries a worn-only look
 * (`paintedTheme`'s answer there; 8d2's hold, STEP-8-PLAN §3): a try-on whose
 * sheet is ready, else the record's look whose sheet is ready (or needs
 * none), else the default — **never a worn-only look before its own sheet has
 * arrived**. Before 8d2 the look's class went on at once over the base sheets
 * alone, and everything measured off that paint (a cut name's run, the
 * ticker's pass, the wall's payment lines) was measured in a layout the sheet
 * then changed with nothing measuring again (CRITIC-STEP-8D1 item 6). So the
 * paint that puts such a look on is always one made after its sheet is
 * `ready`, and it measures under it. A try-on that is not ready keeps the look
 * the stall had (the record's); a record that is not ready paints the
 * default, wearing nothing (`asThisPagePaints`), and says so
 * (`THEME_SHEET_UNLOADED` once it failed). The door paints no stall's look,
 * so it asks for no sheet (`a-look-the-door-does-not-paint-costs-the-door-nothing`).
 */
function paintedOnThisPage(
    view: StallView,
    previewed: { themeId: number; attachmentFlags: number } | undefined,
): DecodedTheme {
    if (view.route.kind === 'home') {
        return DEFAULT_THEME;
    }
    if (previewed !== undefined) {
        const tried = decodeLook(previewed.themeId);
        if (onPage(view, tried)) {
            return tried;
        }
    }
    return recordHeld(view) === undefined ? recordLook(view).theme : DEFAULT_THEME;
}

/**
 * The view as this page can paint it (8d2), handed to every reader below
 * `renderStall` in a build that carries a worn-only look: a try-on whose
 * sheet is not ready is not on screen (the look the stall had stays), and a
 * record held back for its sheet wears nothing —
 * none of its own rows, its flags being bits of its own table, and none of
 * the default's (`a-look-that-did-not-load-wears-none-of-its-rows`). The
 * record itself is kept: the Studio reads it back and the name sheet opens on
 * it, and both say the look has not loaded rather than that nothing was
 * chosen (`a-look-that-did-not-load-is-not-called-wearing-nothing`).
 */
function asThisPagePaints(view: StallView): StallView {
    let out = view;
    const tried = out.previewLook;
    if (tried !== undefined && !onPage(out, decodeLook(tried.themeId))) {
        out = { ...out, previewLook: undefined };
    }
    if (recordHeld(out) !== undefined) {
        out = { ...out, worn: [] };
    }
    return out;
}

/**
 * A look's name as a screen reads it back: its row's label — or, for an id
 * this build ships no row for, the number the record carries. That look wears
 * the default's row, label included, and "Modern" there would name a look the
 * seller never chose.
 */
function lookLabel(theme: DecodedTheme): string {
    return theme.known ? theme.label : String(theme.id);
}

export function renderStall(
    root: HTMLElement,
    view: StallView,
    handlers: StallHandlers,
): void {
    if (CARRIES_WORN_ONLY_LOOKS) {
        // The hold (8d2): what this page cannot paint yet is not painted.
        view = asThisPagePaints(view);
    }
    const serial = ++paintSerial;
    paintedIconCells.clear();
    // A timer from the paint before this one would fire against a tree that
    // no longer exists; the sheet that wants one arms it again below. The
    // record check likewise: only the sheet this paint builds answers it.
    clearPayQrTimer(root);
    payRecordChecks.delete(root);
    // The wall's figure watch belongs to the frame this paint throws away.
    forgetWallFit(root);
    const keptFocus = focusKeyOf(root.ownerDocument.activeElement);
    // Snapshot the opener on the idle→open edge only: a live repaint while
    // the sheet is up finds focus *inside* the sheet, and overwriting the
    // snapshot with that would return focus to a control about to vanish.
    const overlayOpen = view.overlay.kind !== 'idle';
    if (overlayOpen && !overlayWasOpen) {
        overlayOpener = focusKeyOf(root.ownerDocument.activeElement);
    }
    // Only a change a reader can see: a withheld listing that moved is a
    // book move over a screen on which nothing moved.
    const shownTokens = new Set(offersOf(view).map((offer) => offer.tokenId));
    if ([...(view.justChanged ?? [])].some((tokenId) => shownTokens.has(tokenId))) {
        announce(root.ownerDocument, copy.EVENT_BOOK);
    }
    // The reader's place, read off the tree about to go (see `lastScreenKey`).
    const keptScroll = (root.querySelector('.stall-scroll') as HTMLElement | null)?.scrollTop ?? 0;
    // The shop window scrolls its own strip inside a shell that does not, so
    // the shell's offset says nothing about where a catalogue was. Without
    // this a socket tick, a stranger's dust or the sixty-second heartbeat
    // sends a wall back to its first row — the same complaint §4 records
    // against the shop, on the screen where nobody is there to scroll again.
    const keptStrip = (root.querySelector('.sw-strip') as HTMLElement | null)?.scrollTop ?? 0;
    // And the payment's own lines, which scroll inside the plate: a customer
    // halfway down thirty-five lines lost their place to the heartbeat. Read
    // only off a plate that stood — after Back there is none, so the next
    // payment starts at its first line.
    const keptPayLines = (root.querySelector('.sw-paying .sw-pay-lines') as HTMLElement | null)?.scrollTop ?? 0;
    const thisScreen = screenKey(view);
    const sameScreen = thisScreen === lastScreenKey;
    lastScreenKey = thisScreen;
    root.replaceChildren();
    applyTitle(view);
    const frame = el('div', 'frame');
    const stall = el('div', 'stall');
    const previewed = activePreview(view);
    const theme = paintedTheme(view);

    /*
     * The overlay is a second render path on every route except `invalid`
     * (a streamer who typed a wrong seller needs to read that) and `home`
     * (the param cannot land there). Early return: no tabs, no publish
     * mount, no ornament, no footer. Moods still reach the palette — and
     * the palette alone.
     */
    if (
        view.broadcast !== undefined &&
        view.route.kind !== 'invalid' &&
        view.route.kind !== 'home'
    ) {
        const moods = (view.worn ?? []).filter((row) => row.slot === 'mood');
        applyTheme(stall, theme, moods, { ornament: false });
        /*
         * A mood may carry a look-scoped class (D11, step 5c): the shop and
         * the wall wear it, and the overlay never does. Stripped here, after
         * the root is dressed and by prefix, rather than by handing
         * `applyTheme` moods without one — a class that reached this root
         * by any road is a look's rule reaching a stream nobody can close,
         * over plates the probe measures bare. What stays is the palette,
         * merged into the inline vars. Test:
         * `a-mood-class-never-reaches-the-overlay`.
         */
        for (const cls of [...stall.classList]) {
            if (cls.startsWith('att-')) {
                stall.classList.remove(cls);
            }
        }
        stall.classList.add('broadcast');
        if (view.broadcast.transparent) {
            stall.classList.add('bc-clear');
            document.documentElement.classList.add('bc-clear');
            document.documentElement.style.backgroundColor = '';
            document
                .querySelector('meta[name="theme-color"]')
                ?.setAttribute('content', '');
        } else {
            document.documentElement.classList.remove('bc-clear');
        }
        stall.append(renderBroadcastView(view));
        frame.append(stall);
        root.append(frame);
        // The cards' lines run at the stream's pace; measured now, and again
        // when the real faces land. The ticker's ribbon the same: its pass is
        // computed from the measured widths and continued across a repaint.
        applyMarquees(root, STREAM_MARQUEE);
        armTicker(root);
        remeasureWhenFontsReady(root, () => paintSerial === serial, STREAM_MARQUEE, armTicker);
        overlayWasOpen = overlayOpen;
        return;
    }

    /*
     * The shop window is the third render path, and it is the stall rather
     * than a second product: the same sign, the same row anatomy, the same
     * looks and every decoration the seller chose, at the size a wall needs.
     *
     * Early return for the broadcast's reasons minus one. No dock, no footer,
     * no rail tabs, no overlay mount and no row buttons — a screen nobody
     * attends must not be navigable into a state the seller has to walk over
     * and fix. What it does NOT drop is the decoration set: the owner's call
     * (2026-09-18) is that whatever look and decor a seller chose paints here
     * in full, so `wornForLook` runs exactly as it does on the shop.
     *
     * The ornament strip is the one thing left off. Round 9 took the hexagon
     * off the seller's sign because it made Stall a co-author of their
     * shopfront; at 10px on a phone `// stall.cash` above their name is a
     * footnote, and blown up on a wall in their shop for an afternoon it is
     * an advertisement standing over the seller's own name.
     */
    // A phone is not a wall.
    //
    // This said "not width-gated" and rendered at every width, on the
    // reasoning that a portrait screen is 1080 wide and a counter tablet is
    // 768 — both true, and both above the line. What it also did was paint a
    // wall layout at 390px, where the probe measured a thousand failures: a
    // name column collapsed to nothing, figures over their clips, the asked
    // amount covered. Nobody hangs a phone in a shop, and a link opened on
    // one is a mistake that should land on the ordinary stall rather than on
    // a broken copy of a television. `WINDOW_MIN_PX` because it is this
    // app's one breakpoint: the row caret, the address's long form and the
    // sheets' QR all turn at it.
    if (shopWindowPaints(view)) {
        applyTheme(
            stall,
            theme,
            previewed !== undefined
                ? wornForLook(previewed.themeId, previewed.attachmentFlags)
                : (view.worn ?? []),
            { ornament: false },
        );
        stall.classList.add('shop-window');
        // The mode goes on the ROOT, because that is where `window.css`
        // selects it — the two modes are different layouts of the same
        // markup, and a selector that reached for the attribute one level
        // down matched nothing at all (378 probe failures, and every one of
        // them was this).
        stall.setAttribute('data-mode', view.window.mode);
        // The touch wall's rules are scoped to this attribute on the ROOT,
        // beside the mode: a stylesheet scoped one level down is how 378
        // probe failures arrived once (CLAUDE §4's own record).
        if (wallTouches(view.window)) {
            stall.setAttribute('data-touch', 'on');
        }
        // The turn goes on the same root and for the same reason: it sizes
        // and rotates the frame, and the frame IS the container every
        // orientation rule in `window.css` asks. No attribute when there is
        // no turn — the absent case must carry no rule at all, or an
        // untouched screen pays for a transform it never asked for.
        if (view.window.turn !== 'none') {
            stall.setAttribute('data-turn', view.window.turn);
        }
        stall.append(renderShopWindow(view, view.window, handlers));
        placeAttachmentNodes(stall, view.worn ?? []);
        frame.append(stall);
        root.append(frame);
        // AFTER the tree is connected, and in a microtask, the way the shell's
        // own restore does it: a detached element has no layout box, so the
        // setter terminates and the write is a silent no-op. The first version
        // wrote it before the append and happy-dom, which keeps `scrollTop` as
        // a plain property, could not have told anybody.
        //
        // Both restores look inside THIS paint's frame, never the root: two
        // paints in one task queue two microtasks, and one that queried the
        // root put the first tree's offset on the second — a payment the
        // customer had just asked for opened scrolled to where the last one
        // was (`the-payment-lines-keep-their-place-across-a-repaint`).
        if (sameScreen && keptStrip > 0) {
            queueMicrotask(() => {
                const strip = frame.querySelector('.sw-strip') as HTMLElement | null;
                if (strip !== null && strip.isConnected) {
                    strip.scrollTop = keptStrip;
                }
            });
        }
        // The payment's "+N more" is geometry, so it is said once the tree is
        // laid out — now, after the lines' offset is back, and when the
        // fonts land (their heights are the fonts').
        sayHiddenPayLines(frame);
        if (sameScreen && keptPayLines > 0) {
            queueMicrotask(() => {
                const lines = frame.querySelector('.sw-paying .sw-pay-lines') as HTMLElement | null;
                if (lines !== null && lines.isConnected) {
                    lines.scrollTop = keptPayLines;
                    sayHiddenPayLines(frame);
                }
            });
        }
        // The sign's name ladder first (`lookHooks.ts`): a rung can move the
        // column the rows stand beside. Inert on a look that names no rungs.
        // Then the Cycle card's figure, fitted to its column (`wallFit.ts`),
        // and both again when the faces land: a late face moves every width.
        // A frame that changes size with no paint (a window resized, a
        // tablet turned) is fitted again with the ladder and the marquees
        // around it (`WallRefit`).
        const refit = { before: applyNameTiers, after: (laid: ParentNode) => applyMarquees(laid, WINDOW_MARQUEE) };
        applyNameTiers(root);
        fitWallFigures(root, refit);
        applyMarquees(root, WINDOW_MARQUEE);
        remeasureWhenFontsReady(root, () => paintSerial === serial, WINDOW_MARQUEE, sayHiddenPayLines, (laid) => {
            applyNameTiers(laid);
            fitWallFigures(laid, refit);
        });
        // A touch wall has controls, so it has focus to keep: every socket
        // tick and the sixty-second heartbeat rebuild this tree, and without
        // the restore a customer counting on the stepper lost the control
        // under their finger (the critic's P3-17). The ordinary wall mounts
        // none, so this costs it nothing.
        if (!restoreFocus(root, keptFocus)) {
            for (const next of selectionFocusEdge(keptFocus)) {
                if (restoreFocus(root, next)) {
                    break;
                }
            }
        }
        overlayWasOpen = overlayOpen;
        return;
    }

    document.documentElement.classList.remove('bc-clear');
    applyTheme(
        stall,
        theme,
        // The door wears no look of its own (`paintHome`), so it wears no
        // decoration either — and a mood is one: `dressLook` merges a mood's
        // palette into the inline vars, which the class strip cannot take
        // back, so a worn door came out in the night palette production
        // never paints (the critic, 2026-09-24).
        view.route.kind === 'home'
            ? []
            : previewed !== undefined
              ? wornForLook(previewed.themeId, previewed.attachmentFlags)
              : (view.worn ?? []),
    );

    switch (view.route.kind) {
        case 'home':
            paintHome(stall, view, handlers);
            break;
        case 'invalid':
            paintInvalid(stall, view.route.raw, handlers, view.route.why);
            break;
        case 'unresolvable':
            paintUnresolvable(stall, view, handlers);
            break;
        case 'unresolved':
            paintUnresolved(stall, view, handlers);
            break;
        case 'pubkey': {
            // The three-panel shell. The shared link always lands on the
            // storefront; the panel is app state, never history.state
            // (PLAN-REDESIGN P3 — Back must not reload the stall or empty
            // the activity ring). One panel in the DOM at a time: a hidden
            // panel's protected boxes have no box at all, which stops the
            // layout probe cold.
            //
            // The panel paints into its own scroll region and the bar sits
            // after it, outside the scroll — never sticky, never fixed: a bar
            // that overlays scrolling content covers whatever figure happens
            // to pass under it, and the probe rightly refused exactly that on
            // its first run (`you-pay figure is covered by button.tab`).
            const scroller = el('div', 'stall-scroll');
            if (view.panel === 'studio') {
                paintStudio(scroller, view, handlers);
            } else if (view.panel === 'activity') {
                paintActivity(scroller, view, handlers);
            } else {
                paintPubkey(scroller, view, handlers);
            }
            stall.append(scroller);
            stall.append(stallTabs(view, handlers));
            break;
        }
    }

    /*
     * The sheets mount here, once, for every pubkey screen with an address —
     * they used to mount only inside paintOffers and paintEmpty, so the
     * footer's publish control on other screens flipped the overlay and
     * painted nothing. The studio launchers need them on their panel too.
     *
     * `overlayMounts` is the gate, and `livePaint` in app.ts asks that same
     * function whether to hold a paint back: two lists of overlay kinds kept
     * in step by hand is how an overlay that mounts nothing stops a stall
     * updating for good.
     */
    if (overlayMounts(view)) {
        /*
         * The page behind a sheet does not scroll (owner, 2026-09-17: "khi
         * cuộn page sẽ bị lòi ở đầu"). The scrim is `position: fixed` and
         * the sheet is capped at 92vh, so a band of the stall shows above
         * and below it — and the wheel was still reaching that stall, which
         * slid the seller's own sign up into the band until it read as the
         * sheet's title coming apart. A modal whose background scrolls is
         * a modal in name only; `.sheet` also carries `overscroll-behavior`
         * so reaching the sheet's own end does not hand the wheel on.
         *
         * Per branch, never on `overlayMounts` alone: the ITEM FACE is an
         * overlay kind too and it paints IN FLOW with no scrim — locking the
         * scroller under it clipped every screen's lower half, which the
         * contrast pass reported as twenty-two controls painting on nothing.
         * Modal is the four kinds that carry a scrim, not "an overlay".
         */
        if (view.overlay.kind === 'item' && view.overlay.zoom === true) {
            /*
             * The picture over the face. Mounted here rather than inside
             * `facePanel` because the face has four call sites and this is
             * one surface; and it rides `overlay.zoom`, so the repaint a
             * socket tick causes rebuilds it instead of closing it under a
             * reader (`state.ts` says why the face itself must not hold the
             * paint back). No `has-sheet`: the stall behind a picture may
             * still be scrolled, because nothing here is half-written.
             */
            const id = view.overlay.tokenId;
            const named =
                view.overlay.rail === 'quotes'
                    ? quoteNaming(view, id).title
                    : tokenName(view.tokens, id);
            const attributed =
                view.overlay.rail !== 'quotes' || view.genesis?.get(id) !== 'not-attributed';
            stall.append(zoomSheet(id, named, attributed, handlers));
        } else if (view.overlay.kind === 'publish-name') {
            stall.classList.add('has-sheet');
            stall.append(sheetOverlay(nameSheet(view, handlers), 'publish-sheet', handlers));
        } else if (view.overlay.kind === 'describe') {
            stall.classList.add('has-sheet');
            stall.append(sheetOverlay(describeSheet(view, handlers), 'describe-sheet', handlers));
        } else if (view.overlay.kind === 'pay') {
            stall.classList.add('has-sheet');
            stall.append(
                sheetOverlay(paySheet(view, handlers, paySheetRoot(root)), 'pay-sheet', handlers),
            );
        } else if (view.overlay.kind === 'pay-several') {
            stall.classList.add('has-sheet');
            stall.append(
                sheetOverlay(
                    paySeveralSheet(view, handlers, paySheetRoot(root)),
                    'pay-several-sheet',
                    handlers,
                ),
            );
        } else if (view.overlay.kind === 'poster') {
            stall.classList.add('has-sheet');
            stall.append(posterSheet(view, shareUrl(), stall, handlers));
        } else if (view.overlay.kind === 'stream') {
            stall.append(sheetOverlay(streamSheet(view, handlers), 'stream-sheet', handlers));
        } else if (view.overlay.kind === 'embed') {
            stall.append(sheetOverlay(embedSheet(view, handlers), 'embed-sheet', handlers));
        } else if (view.overlay.kind === 'shop-window') {
            stall.classList.add('has-sheet');
            stall.append(
                sheetOverlay(
                    shopWindowSheet(view, () => handlers.onCloseSheet(), view.tipHeight),
                    'shop-window-sheet',
                    handlers,
                ),
            );
        }
    }

    /*
     * After the screen, because a `yard` needs the footer to sit above and a
     * `fringe` needs the strip to sit inside. `applyTheme` has already put
     * the root classes on, which is everything a `root` row needs.
     *
     * And it takes the PREVIEW's set when one is active, as `applyTheme`
     * already does above. Reading the record here while the classes came
     * from the try-on meant a root row survived a repaint and a `node` row
     * did not: trying on the Yard beetle, the Grid horizon or the Bunting
     * and then walking to the Shop tab — the loop `activePreview`'s own
     * docblock advertises — showed a stall wearing nothing. No entitlement
     * filter either, for the same reason the try-on has none: looking is
     * free, and a seller deciding whether to buy is exactly who is looking.
     */
    placeAttachmentNodes(
        stall,
        previewed !== undefined
            ? wornForLook(previewed.themeId, previewed.attachmentFlags)
            : (view.worn ?? []),
    );

    frame.append(stall);
    root.append(frame);
    // The sign's name ladder, then the rows' cut lines: measured on the
    // connected tree (one layout, all reads before all writes), and again
    // when the real faces land. The ladder is inert on a look that names
    // no rungs (`lookHooks.ts`).
    applyNameTiers(root);
    applyMarquees(root, ROW_MARQUEE);
    remeasureWhenFontsReady(root, () => paintSerial === serial, ROW_MARQUEE, undefined, applyNameTiers);
    const scroller = stall.querySelector('.stall-scroll') as HTMLElement | null;
    if (sameScreen && keptScroll > 0 && scroller !== null) {
        // After the tree is connected: a browser does not keep `scrollTop`
        // on a detached node, so this rides a microtask the way the sheets'
        // focus hand-off does.
        queueMicrotask(() => {
            if (scroller.isConnected) {
                scroller.scrollTop = keptScroll;
            }
        });
    }
    // A link that named no item brings the section into view once — the app
    // clears the flag with the paint that showed it, so a live repaint cannot
    // throw a reader who has scrolled elsewhere back down the page.
    if (view.payHintScroll === true) {
        scrollSectionIntoView(stall.querySelector('[data-role="pay-section"]'));
    }
    // The container is the last resort a repaint may hand focus to: not
    // tabbable, but focusable by script, so an orphaned keyboard visitor
    // resumes from the shop instead of from `<body>` at the top of the page.
    stall.tabIndex = -1;
    let landed = restoreFocus(root, keptFocus);
    // "Pay several": a press that replaces its own control — "−" at one
    // becomes the question, Yes and No become the stepper again — lands on
    // the control that replaced it, never on the container (D13 has to be
    // reachable from a keyboard).
    if (!landed) {
        for (const next of selectionFocusEdge(keptFocus)) {
            if (restoreFocus(root, next)) {
                landed = true;
                break;
            }
        }
    }
    // The face replaces the list in flow with no dialog to take focus, so
    // on its open edge the back control does: a keyboard reader who pressed
    // a row must land on the face, not on `<body>` where the row was.
    const faceOpen = view.overlay.kind === 'item' && overlayMounts(view);
    if (faceOpen && !faceWasOpen && restoreFocus(root, 'item-back')) {
        landed = true;
    }
    faceWasOpen = faceOpen;
    if (!overlayOpen && overlayWasOpen) {
        // The sheet just closed. Its own controls are gone with it, so the
        // WAI-ARIA dialog contract applies: focus returns to the control
        // that opened it. `keptFocus` wins when it still exists — Escape
        // pressed with focus on a control the shop kept is not a hand-off.
        if (!landed) {
            landed = restoreFocus(root, overlayOpener);
        }
        overlayOpener = null;
    }
    if (!landed && keptFocus !== null) {
        // The control the visitor was on is gone — a sold row, a removed
        // screen — and nothing better claimed the focus. A sold row's
        // replacement must NOT (the test that pins this says why); the
        // container is neutral ground.
        stall.focus();
    }
    overlayWasOpen = overlayOpen;
}

/**
 * Dress one element as a look: the `--s-*` vars inline, the look's class
 * and the worn decorations' root classes. This half has no side effects
 * beyond the element, so the door's deck can wear three looks on one page
 * without any of them claiming the document (`applyTheme` does that part).
 *
 * A mood is merged before `themeVars`, never as a stylesheet block: every
 * `--s-*` is written inline on this element, and an inline custom property
 * beats any rule. Merging here also keeps `legibleOn` in the path, so a
 * palette a seller bought still cannot hide the asked amount.
 */
function dressLook(
    node: HTMLElement,
    theme: DecodedTheme,
    worn: readonly ShippedAttachment[],
): Record<string, string> {
    const vars = themeVars(withMood(theme, worn));
    for (const [name, value] of Object.entries(vars)) {
        node.style.setProperty(name, value);
    }
    for (const cls of [...node.classList]) {
        if (cls.startsWith('att-') || cls.startsWith('t-')) {
            node.classList.remove(cls);
        }
    }
    /*
     * The look's own stylesheet, by class (owner's ruling, 2026-08-30:
     * the design files apply directly). The chain still supplies only a
     * one-byte id — `decodeLook` turns it into a row, and the row names a
     * class over CSS we ship, exactly as it names the ornament kind. Unknown
     * ids wear the default's row, and so its class.
     */
    node.classList.add(theme.sheetClass);
    node.classList.add(...attachmentClasses(worn));
    // How the row's tag stands below 390px, from the look's own row and read
    // by the base sheet alone (`narrowTag`, D-2026-10-13-04): Rural's tags at
    // tiers 1 and 2 take a row of their own there.
    if (theme.narrowTag === 'own-row') {
        node.setAttribute('data-narrow-tag', 'own-row');
    } else {
        node.removeAttribute('data-narrow-tag');
    }
    return vars;
}

function applyTheme(
    stall: HTMLElement,
    theme: DecodedTheme,
    worn: readonly ShippedAttachment[] = [],
    opts: { ornament?: boolean } = {},
): void {
    const vars = dressLook(stall, theme, worn);
    /*
     * A worn-only look's sheet is its own file (`lookSheets.ts`): asked for
     * here, where every road that puts a look on the stall passes — the
     * frame on every route, the wall, the overlay and the try-on's live
     * patch — and only for the row this paint puts on screen. The gate has
     * already chosen it (`paintedTheme`, through `paintableLook`), so a
     * locked look painted as the default asks for nothing, and a shipped
     * look's sheet is in the entry CSS. No wait (8d2's hold): the look's
     * class is on the stall now, and its rules apply when its sheet lands.
     * Test: `a-try-on-asks-for-its-sheet-and-a-locked-look-for-none`.
     */
    const sheet = lookSheetOf(theme);
    if (sheet !== undefined) {
        askForLookSheet(sheet, stall.ownerDocument);
    }
    // The browser chrome joins the look: the static #0a1b33 in index.html is
    // the pre-paint colour, and a Rural stall framed by navy is somebody
    // else's page. Mood included — it went through the same merge above.
    document
        .querySelector('meta[name="theme-color"]')
        ?.setAttribute('content', vars['--s-bg']!);
    // And so does the page behind the page: rubber-band overscroll shows
    // whatever colour <html> carries, and white above a night market reads
    // as a broken frame (owner report, 2026-08-30).
    document.documentElement.style.backgroundColor = vars['--s-bg']!;
    // The strip is part of the look, so a live preview has to swap it too —
    // otherwise choosing Modern leaves Neo's ticker running above a white shop.
    // Direct children only, and walked rather than selected: `:scope >` is not
    // universally supported, and a miss here leaves two strips stacked.
    for (const child of [...stall.children]) {
        if (child.classList.contains('orn')) {
            child.remove();
        }
    }
    if (opts.ornament !== false) {
        const next = ornamentStrip(theme);
        if (next !== null) {
            stall.prepend(next);
        }
    }
}

/**
 * The door (round 16, owner 2026-09-20; the board and its critic report are
 * `private/design/redesign-2026-09-20/`). The counter from round 1 — canopy,
 * display line, paste box, slab, legs — stays; the product around it is
 * redrawn: a site bar with the two guides and the workshop named as next; a
 * kicker and a lede that name both rails; the two facts; a DECK of three
 * real looks beside the counter where one hand-drawn preview stood; four
 * tiles for what a stall does, each a door into the manual; then the pinned
 * stalls, the real stall and the first-stall card. Door-only chrome: none
 * of it exists on a seller's stall, so none of it can cover a price — and
 * the apex still fetches nothing.
 */
function paintHome(
    stall: HTMLElement,
    view: StallView,
    handlers: StallHandlers,
): void {
    stall.classList.add('door');
    /*
     * The door wears no look of its own — no `t-*` class and no decoration
     * or mood class (a mood may carry one since D11) — only the default look's `--s-*` values, which `applyTheme`
     * wrote inline (2026-09-24, the step-2 critic's item 8). A look's sheet
     * selects by descent (`.t-modern .stall-name`), and CSS has no nearest
     * ancestor for that: a door dressed `t-modern` reached into every mini
     * of the deck wherever the mini's own sheet is silent, so the Neo mini's
     * sign painted Modern's 27px where Neo's shop paints 25 and its figure
     * Neo's ink where Neo's shop paints the accent. What the door's own
     * chrome took from Modern's sheet — the root's 14.5px and the glyphs'
     * line — is stated on `.stall.door` in stall.css. Probe:
     * `a-door-mini-paints-as-its-own-look`.
     */
    for (const cls of [...stall.classList]) {
        if (cls.startsWith('t-') || cls.startsWith('att-')) {
            stall.classList.remove(cls);
        }
    }
    // Nor a look's narrow row dress: the door's rows are its minis', each
    // dressed by its own look.
    stall.removeAttribute('data-narrow-tag');
    const canopy = el('div', 'door-canopy');
    canopy.setAttribute('aria-hidden', 'true');
    stall.append(canopy);
    const body = el('main', 'stall-body door-wrap');
    body.append(doorBar());
    const hero = el('section', 'door-hero');
    const left = el('div', 'door-hero-l');
    left.append(el('p', 'door-kicker', copy.HOME_KICKER));
    left.append(pasteForm(handlers, el('p', 'door-lede', copy.HOME_LEDE)));
    const chips = el('ul', 'door-chips');
    for (const chip of copy.HOME_CHIPS) {
        chips.append(el('li', undefined, chip));
    }
    left.append(chips);
    hero.append(left);
    hero.append(doorDeck());
    body.append(hero);
    // The three cards stand above the tiles (owner, 2026-09-20): what a
    // visitor does next — open a pin, open the real stall, start their own
    // — before what a stall does in general.
    const back = el('section', 'door-back');
    back.append(pinnedDoor(view, handlers));
    back.append(realStallCard(handlers));
    back.append(firstStallCard());
    body.append(back);
    body.append(doorTiles());
    stall.append(body);
}

/**
 * The site bar: the brand, then the two guides and the workshop. One bar on
 * the door and on both static pages, so the three read as one site. The
 * guide link carries the role the tests and the first-stall screen share;
 * the stream link here is the short word, and the tile below carries the
 * full name (`HOME_STREAM_LINK`, `door-stream-link`).
 */
function doorBar(): HTMLElement {
    const bar = el('header', 'door-bar');
    const brand = el('div', 'door-brand');
    brand.append(stallMark());
    brand.append(el('h1', 'door-word', copy.HOME_TITLE));
    bar.append(brand);
    const nav = el('nav', 'door-nav');
    nav.setAttribute('aria-label', copy.HOME_NAV_LABEL);
    const guide = el('a', undefined, copy.HOME_GUIDE_LINK);
    guide.setAttribute('href', '/guide');
    guide.setAttribute('data-role', 'door-guide-link');
    const stream = el('a', undefined, copy.HOME_NAV_STREAM);
    stream.setAttribute('href', '/stream');
    // Named, not linked: there is nothing to open yet. A word with a tag,
    // never a date (owner, 2026-09-20).
    const soon = el('span', 'door-soon');
    soon.setAttribute('data-role', 'door-workshop');
    soon.append(copy.HOME_WORKSHOP);
    soon.append(el('small', undefined, copy.HOME_WORKSHOP_TAG));
    nav.append(guide, stream, soon);
    bar.append(nav);
    return bar;
}

/**
 * The three looks the deck wears, and the one decoration each shows. Every
 * row is a shipped, minted decoration of that look (`LOOK_ATTACHMENTS`);
 * the deck finds it by class so a renamed row still paints.
 */
const DECK_LOOKS: ReadonlyArray<{ themeId: number; cls: string; slug: string }> = [
    { themeId: NEO_CITY_THEME_ID, cls: 'att-rainfall', slug: 'neo' },
    { themeId: DEFAULT_THEME_ID, cls: 'att-awning', slug: 'modern' },
    { themeId: RURAL_THEME_ID, cls: 'att-bunting', slug: 'rural' },
];

/**
 * The deck: three real looks over one fixture, beside the counter.
 *
 * "It is the stall, not a second product" (§4, the shop window's ruling):
 * each card is a `.stall` subtree dressed by `dressLook` and the same
 * `header()`, row classes and decoration nodes the shop paints — so a look
 * that moves in its own sheet moves here, and nothing is drawn by hand.
 * Inert and `aria-hidden`: no control, no `data-role="price"`, no marquee,
 * and no icon fetch — the tiles are three vendored sprites, one per fixture
 * item, because the apex asks nothing of any other service (§3). Scaled by CSS, not by a smaller
 * stall: the cards are the 390px screen at ~0.64, which is why they read as
 * the real thing.
 */
function doorDeck(): HTMLElement {
    const aside = el('aside', 'door-deck');
    aside.setAttribute('aria-hidden', 'true');
    aside.setAttribute('data-role', 'door-deck');
    const row = el('div', 'deck-row');
    // A scroll container is focusable in Chrome, and a focusable node under
    // `aria-hidden` is the trap the critic named: out of the tab order.
    row.tabIndex = -1;
    // A `div`, never a `<p>`: the items are paragraphs, and a paragraph
    // cannot hold one — an HTML parser closes the outer one at the first
    // inner, which is how the regen cards showed the legend unstyled.
    const legend = el('div', 'deck-legend');
    for (const spec of DECK_LOOKS) {
        const theme = decodeLook(spec.themeId);
        const worn = LOOK_ATTACHMENTS.filter(
            (attachment) => attachment.cls === spec.cls && attachment.themeId === spec.themeId,
        );
        const look = el('div', `deck-look l-${spec.slug}`);
        const mini = el('div', 'stall deck-stall');
        dressLook(mini, theme, worn);
        const strip = ornamentStrip(theme);
        if (strip !== null) {
            mini.append(strip);
        }
        mini.append(
            header(copy.HOME_PREVIEW.name, copy.HOME_PREVIEW.sub, undefined, copy.HOME_PREVIEW.tagline),
        );
        const main = el('div', 'stall-body');
        const items = el('div', 'items');
        copy.HOME_PREVIEW.items.forEach((item, i) => {
            items.append(deckRow(item, DECK_ART[i]!));
        });
        main.append(items);
        mini.append(main);
        placeAttachmentNodes(mini, worn);
        demoteOutline(mini);
        look.append(mini);
        const label = LOOK_ROWS.find((row) => row.id === spec.themeId)?.label ?? '';
        const wornLabel = worn[0]?.label;
        look.append(deckCaption('deck-cap-look', label, wornLabel));
        row.append(look);
        legend.append(deckCaption('deck-legend-look', label, wornLabel));
    }
    aside.append(row);
    aside.append(legend);
    const cap = el('p', 'deck-cap');
    cap.append(el('b', undefined, copy.HOME_DECK_CAP));
    cap.append(' ', copy.DECOR_LEDE, ' ', copy.HOME_WORKSHOP_NEXT);
    aside.append(cap);
    return aside;
}

/**
 * A mini is a picture of a stall, not a stall: its sign's `<h1>` and its
 * `<header>` would be a second outline and a second banner on the door,
 * which has one of each. Same classes, plain elements — the looks select
 * by class, never by tag.
 */
function demoteOutline(mini: HTMLElement): void {
    for (const node of [...mini.querySelectorAll('h1, header')]) {
        const plain = el('div');
        plain.className = node.className;
        plain.append(...node.childNodes);
        node.replaceWith(plain);
    }
}

function deckCaption(cls: string, look: string, worn: string | undefined): HTMLElement {
    const cap = el('p', cls);
    cap.append(el('b', undefined, look));
    if (worn !== undefined) {
        cap.append(el('span', undefined, ` · ${worn}`));
    }
    return cap;
}

/**
 * One row of the deck: the shop row's anatomy (`itemIcon`'s tile, the name,
 * the rail label, `from` + figure + unit) in non-interactive elements, the
 * shop window's pattern. No price role — the figure is fixture copy, not a
 * covenant's — and the tile is the vendored asset rather than a Worker fetch.
 */
function deckRow(item: { readonly name: string; readonly price: string }, art: string): HTMLElement {
    const card = el('div', 'item');
    const head = el('div', 'item-head sw-row deck-head');
    const tile = el('span', 'item-ic');
    const img = el('img');
    img.src = art;
    img.alt = '';
    img.decoding = 'async';
    tile.append(img);
    head.append(tile);
    const info = el('span', 'item-b');
    info.append(el('span', 'item-n', item.name));
    info.append(el('span', 'item-q rail-label', copy.ROW_LABEL_AGORA));
    head.append(info);
    const price = el('span', 'item-p');
    const amount = el('span', 'item-a');
    // No "from": the fixture rows are plain listings, and the word is the
    // shop's for a partial offer's lowest figure — on nine tiles it was
    // noise, and the column it cost is the name's (owner, 2026-09-21).
    amount.append(el('span', 'item-x', item.price));
    amount.append(el('span', 'item-u', copy.XEC));
    price.append(amount);
    head.append(price);
    card.append(head);
    return card;
}

/**
 * Four tiles for what a stall does. Each is a box with one link into the
 * manual — a box and not an anchor, because a body that names Cashtab links
 * the word (`linkCashtab`) and an anchor cannot hold an anchor. The stream
 * tile's link is the door's `door-stream-link`.
 */
function doorTiles(): HTMLElement {
    const section = el('section', 'door-does');
    section.append(el('h2', 'door-sec', copy.HOME_DOES));
    const grid = el('div', 'door-tiles');
    copy.HOME_TILES.forEach((tile, i) => {
        const box = el('div', 'door-tile');
        box.setAttribute('data-role', 'door-tile');
        box.append(tileGlyph(i));
        box.append(el('h3', undefined, tile.title));
        const words = el('p');
        words.append(linkCashtab(tile.body));
        box.append(words);
        const more = el('a', 'door-more');
        more.setAttribute('href', tile.href);
        more.append(tile.link);
        more.append(glyph('chevron'));
        if (tile.href === '/stream') {
            more.setAttribute('data-role', 'door-stream-link');
        }
        box.append(more);
        grid.append(box);
    });
    section.append(grid);
    return section;
}

/** The tiles' glyphs: drawn, never typed (§6), and decorative. */
const TILE_GLYPHS: readonly string[] = [
    'M3 12l9-9h9v9l-9 9z M16 8h.01',
    'M4 3h16v18H4z M8 8h8 M8 12h8 M8 16h5',
    'M3 4h18v12H3z M8 20h8 M12 16v4 M10 8l5 2-5 2z',
    'M5 3h14v18H5z M8 7h8 M8 10h8 M9 13h6v5H9z',
];

function tileGlyph(index: number): SVGSVGElement {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('class', 'door-tile-ic');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', TILE_GLYPHS[index] ?? TILE_GLYPHS[0]!);
    svg.append(path);
    return svg;
}

/**
 * Every "Cashtab" in a sentence becomes a link to Cashtab's own site (owner,
 * 2026-09-20). A plain navigation off this origin, in a new tab with no
 * opener: not a handoff, not §2's deep link, and the CSP carries no
 * `navigate-to`, so nothing changes there. Text nodes and anchors only —
 * the sentence stays the constant, character for character.
 */
function linkCashtab(text: string): DocumentFragment {
    const frag = document.createDocumentFragment();
    const parts = text.split('Cashtab');
    parts.forEach((part, i) => {
        if (part !== '') {
            frag.append(part);
        }
        if (i < parts.length - 1) {
            const link = el('a', 'cashtab-link', 'Cashtab');
            link.setAttribute('href', CASHTAB_HOME_URL);
            link.setAttribute('target', '_blank');
            link.setAttribute('rel', 'noopener noreferrer');
            link.setAttribute('data-role', 'cashtab-link');
            frag.append(link);
        }
    });
    return frag;
}

/**
 * The first-stall card: `HOME_SELLER` over the checklist's three step
 * names, the paste step marked as where a new seller is. The same words as
 * the first-stall screen (`FIRST_STALL_STEPS`), so the door and the screen
 * a paste lands on tell one story.
 */
function firstStallCard(): HTMLElement {
    const card = el('div', 'door-card door-first');
    card.setAttribute('data-role', 'door-first-stall');
    card.append(el('h3', 'door-card-t', copy.HOME_FIRST_TITLE));
    const lede = el('p', 'fine');
    lede.append(linkCashtab(copy.HOME_SELLER));
    card.append(lede);
    const list = el('ol', 'steps');
    const rows: ReadonlyArray<{ step: string; status?: string }> = [
        { step: copy.FIRST_STALL_STEPS[0].step },
        { step: copy.FIRST_STALL_STEPS[1].step, status: copy.HOME_FIRST_PASTE },
        { step: copy.FIRST_STALL_STEPS[2].step, status: copy.FIRST_STALL_STEPS[2].status },
    ];
    rows.forEach((row, i) => {
        const li = el('li', i === 1 ? 'now' : undefined);
        if (i === 1) {
            li.setAttribute('aria-current', 'step');
        }
        li.append(el('i', undefined, String(i + 1)));
        const words = el('span');
        words.append(linkCashtab(row.step));
        if (row.status !== undefined) {
            words.append(el('span', 'st', row.status));
        }
        li.append(words);
        list.append(li);
    });
    card.append(list);
    return card;
}

/**
 * A numbered checklist: the number is a real `<i>` node, never a `::before`
 * counter the layout probe refuses. `now` marks the step the reader is on
 * (`aria-current="step"`); a `status` line under a step says what this page
 * is waiting for or will do — a fact about the page, never a time.
 */
function stepsList(
    rows: ReadonlyArray<{ step: string; status?: string }>,
    now?: number,
): HTMLOListElement {
    const list = el('ol', 'steps');
    rows.forEach((row, i) => {
        const li = el('li', i === now ? 'now' : undefined);
        if (i === now) {
            li.setAttribute('aria-current', 'step');
        }
        li.append(el('i', undefined, String(i + 1)));
        const words = el('span');
        words.append(row.step);
        if (row.status !== undefined) {
            words.append(el('span', 'st', row.status));
        }
        li.append(words);
        list.append(li);
    });
    return list;
}

/*
 * The deck's tile art: three 16-cell pixel sprites drawn for the fixture
 * items (a bean on tan, a leaf on blue-grey, an invader on navy), vendored
 * as fingerprinted same-origin assets rather than fetched from the icon
 * Worker on every door load — the apex stays a page that asks nothing of
 * any other service. One picture per item, each its own colour (owner,
 * 2026-09-21): the mingo token's icon on all nine tiles read as one shop
 * selling one thing. Written by `scripts`-free Python in the session that
 * added them; a real token's icon is never used here, so nothing on the
 * door names a token that exists.
 */
const DECK_ART: readonly string[] = [deckBeans, deckTea, deckPixel];

/**
 * The stalls this browser pinned. Route tokens from storage, painted as
 * rows and nothing more: the apex never fetches, so no row here may promise
 * a look or an inventory — that is the stall's own page to keep. The name
 * is the one exception, and it is a snapshot (`saved.ts`): the name the
 * stall had when it was pinned, said so in the lede.
 */
function pinnedDoor(view: StallView, handlers: StallHandlers): HTMLElement {
    const pins = view.pinnedStalls ?? [];
    const names = view.pinnedNames ?? new Map<string, string>();
    const wrap = el('div', 'pinned door-card');
    wrap.setAttribute('data-role', 'pinned-stalls');
    wrap.append(el('h3', 'door-card-t', copy.PINNED_TITLE));
    wrap.append(el('p', 'fine', copy.PINNED_LEDE));
    if (pins.length === 0) {
        wrap.append(pinDemo());
        return wrap;
    }
    const list = el('div', 'pinned-list');
    for (const raw of pins) {
        const row = el('div', 'pinned-row');
        const open = el('button', 'pinned-open');
        open.type = 'button';
        open.setAttribute('data-role', 'pinned-open');
        // Value-compared by restoreFocus, never a selector — raw is storage.
        open.setAttribute('data-focus-key', `pin:${raw}`);
        const name = names.get(raw);
        const title = el('b', 'pinned-name', name ?? copy.PINNED_NO_NAME);
        if (name === undefined) {
            title.classList.add('none');
        }
        open.append(title);
        open.append(el('span', 'pinned-addr', shortStallToken(raw)));
        const go = handlers.onOpenStall;
        if (go !== undefined) {
            open.addEventListener('click', () => go(raw));
        }
        row.append(open);
        const drop = el('button', 'pinned-drop', copy.PIN_REMOVE);
        drop.type = 'button';
        drop.setAttribute('data-role', 'pinned-unpin');
        drop.setAttribute('data-focus-key', `unpin:${raw}`);
        drop.setAttribute('aria-label', copy.unpinLabel(name ?? shortStallToken(raw)));
        const toggle = handlers.onTogglePin;
        if (toggle !== undefined) {
            drop.addEventListener('click', () => toggle(raw));
        }
        row.append(drop);
        list.append(row);
    }
    wrap.append(list);
    return wrap;
}

/**
 * The empty pinned card teaches the gesture instead of vanishing (owner,
 * 2026-09-20). A fixture sign — the deck's own name over a sample token —
 * with the real drawn pin at its corner, a tap ring, the pin going pressed,
 * and the row it lands as, on a loop. Inert and `aria-hidden`: no control,
 * nothing routes on the sample, and the sentence under it is the words a
 * reader gets. Real nodes only (the probe refuses positioned pseudos), tokens
 * only (the door is painted under After hours too), and the reduce block
 * rests it at its end state — pin pressed, row landed.
 */
function pinDemo(): HTMLElement {
    const wrap = el('div', 'pinned-empty');
    wrap.setAttribute('data-role', 'pinned-empty');
    const demo = el('div', 'pin-demo');
    demo.setAttribute('aria-hidden', 'true');
    const sign = el('div', 'pin-demo-sign');
    sign.append(el('b', 'pin-demo-name', copy.HOME_PREVIEW.name));
    sign.append(el('span', 'pin-demo-sub', shortStallToken(copy.HOME_PASTE_SAMPLES[0]!)));
    const pin = el('span', 'pin-demo-pin');
    pin.append(glyph('pin', 'pin-ic'));
    sign.append(pin);
    sign.append(el('span', 'pin-demo-ring'));
    demo.append(sign);
    const row = el('div', 'pin-demo-row');
    row.append(el('b', undefined, copy.HOME_PREVIEW.name));
    row.append(el('span', undefined, shortStallToken(copy.HOME_PASTE_SAMPLES[0]!)));
    demo.append(row);
    wrap.append(demo);
    wrap.append(el('p', 'fine', copy.PINNED_EMPTY));
    return wrap;
}

/**
 * A route token at glance length. Display only — the full token stays the
 * value every control carries; nothing routes on this string.
 */
function shortStallToken(raw: string): string {
    const body = raw.toLowerCase().startsWith('ecash:')
        ? raw.slice('ecash:'.length)
        : raw;
    return body.length <= 14 ? body : `${body.slice(0, 6)}…${body.slice(-4)}`;
}

/**
 * The real stall's card is the embed widget itself (owner, 2026-09-20: the
 * card stood nearly empty, and the widget had no example anywhere). What is
 * painted is exactly what `embedSnippet` hands a seller for their own site —
 * the look's own still at this origin, the same alt, the stall's path as the
 * href — so the door dogfoods the one line the Studio gives out, and a test
 * parses that line and compares it to this card attribute for attribute.
 * Still no fetch: the picture is a static file, `loading="lazy"` because the
 * card is below the fold at every width and the still is ~245 KB; the name
 * and the look are a snapshot (`DEMO_STALL_NAME`, `DEMO_STALL_THEME`),
 * because the apex never reads the chain and cannot promise what that shop
 * has in it — only that it is one. **The picture is the one control** (the
 * owner, the same evening, took the "Open this stall" button and the line
 * explaining the widget off the card): a plain click opens the stall in
 * place, a middle-click is the widget's own navigation, as it would be on a
 * seller's site, and the link's accessible name is the picture's alt. The
 * stall's name and short token caption it.
 */
function realStallCard(handlers: StallHandlers): HTMLElement {
    const wrap = el('div', 'demo-soon door-card');
    wrap.setAttribute('data-role', 'demo-soon');
    wrap.append(el('h3', 'door-card-t', copy.HOME_DEMO_TITLE));
    wrap.append(el('p', 'fine', copy.HOME_DEMO_SOON));
    const link = document.createElement('a');
    link.className = 'door-widget';
    link.setAttribute('data-role', 'open-demo');
    link.setAttribute('data-focus-key', 'open-demo');
    link.href = stallPath(copy.DEMO_STALL_ADDRESS);
    const img = document.createElement('img');
    img.src = embedImagePath(copy.DEMO_STALL_THEME);
    img.alt = copy.embedAlt(copy.DEMO_STALL_NAME);
    img.width = EMBED_WIDTH;
    img.height = EMBED_HEIGHT;
    img.loading = 'lazy';
    link.append(img);
    if (handlers.onOpenStall !== undefined) {
        const go = handlers.onOpenStall;
        link.addEventListener('click', (event) => {
            event.preventDefault();
            go(copy.DEMO_STALL_ADDRESS);
        });
    }
    const name = el('p', 'door-widget-name');
    name.append(el('b', undefined, copy.DEMO_STALL_NAME));
    name.append(el('span', undefined, shortStallToken(copy.DEMO_STALL_ADDRESS)));
    wrap.append(link, name);
    return wrap;
}

function paintInvalid(
    stall: HTMLElement,
    raw: string,
    handlers: StallHandlers,
    why?: RouteWhy,
): void {
    const script = why === 'script-address';
    stall.append(header(script ? copy.SCRIPT_ADDRESS_TITLE : copy.LINK_UNREADABLE_TITLE));
    const body = el('main', 'stall-body');
    body.append(el('p', 'mid-p', raw));
    if (script) {
        body.append(el('p', 'note', copy.SCRIPT_ADDRESS_BODY));
    }
    stall.append(body);
    stall.append(footer(undefined, { goHome: handlers.onGoHome }));
}

function paintUnresolvable(
    stall: HTMLElement,
    view: StallView,
    handlers: StallHandlers,
): void {
    const address = view.route.kind === 'unresolvable' ? view.route.address : undefined;
    const body = el('main', 'stall-body');
    if (view.pasted !== true) {
        // A visitor who did not paste this address — a buyer holding a link
        // or a poster before the seller listed. Nothing on this screen is
        // theirs: a fact about the seller, a retry, and no control that
        // lists a token.
        stall.append(header(copy.NEVER_SPENT_HEADER, copy.FIRST_STALL_SUB, address));
        appendLinkNote(body, view);
        const note = el('p', 'mid-p', copy.NEVER_SPENT_VISITOR);
        note.setAttribute('data-role', 'never-spent');
        body.append(note);
        body.append(retryControl(handlers, copy.CHECK_AGAIN));
        stall.append(body);
        stall.append(stallFooter(address, view, handlers, { share: false }));
        return;
    }
    stall.append(header(copy.FIRST_STALL_HEADER, copy.FIRST_STALL_SUB, address));
    // A waiting state, not a shop, and for a new seller the first screen: they
    // pasted the address they sell from before listing, which is the order
    // the door invites. A checklist with the stuck step marked, one control
    // for that step, a retry — a listing is a new spend on page 0 and
    // resolves this address the next time it is read — and the one fact
    // about this page: it is watching (`waiting-address-resolves-on-its-own`).
    // No timing is promised: the wrong wallet, a silent node or a dropped
    // socket each break the promise a "seconds" would make.
    appendLinkNote(body, view);
    const card = el('section', 'card beat first-stall');
    card.setAttribute('data-role', 'first-stall');
    card.append(stepsList(copy.FIRST_STALL_STEPS, 0));
    const acts = el('div', 'acts');
    acts.setAttribute('data-role', 'first-stall-acts');
    acts.append(listInCashtab(), retryControl(handlers, copy.CHECK_AGAIN));
    card.append(acts);
    const watching = el('p', 'fine', copy.FIRST_STALL_WATCHING);
    // The `.cashtab-link` dress (`guide-link`): an anchor no look coloured
    // painted the browser's own blue, 2.15:1 on Neo (CRITIC-4 item 5).
    const guide = el('a', 'guide-link', copy.FIRST_STALL_GUIDE_LINK);
    guide.setAttribute('href', '/guide#listings');
    guide.setAttribute('data-role', 'first-stall-guide-link');
    watching.append(' ', guide);
    card.append(watching);
    body.append(card);
    stall.append(body);
    // No share: the link here opens this screen.
    stall.append(stallFooter(address, view, handlers, { share: false }));
}

/**
 * The narrowest box a pay sheet's code is painted in, **measured in a browser
 * on the three looks and not derived from the stylesheet** — the first
 * version of this constant was read off the wrong node and said 318 where
 * the truth was 300, which drew five-to-seven-item codes at 4.92px a module
 * under a gate that computed 5.21 (the critic, 2026-09-22; §9's own 2026-09-21
 * lesson repeated, and the reason the probe now measures this box).
 *
 * Painted, at 390px: Modern 316, Neo 318, **Rural 308** — the sheets' own
 * paddings differ — and at desk width all three are 440, the record sheet's.
 * The plate moves one for one with the screen, so below 390 the pay sheets
 * give the code more of the sheet (stall.css, `.pay-qr-body` under 390px:
 * the ticket's sides 2px, the code's white 4px), and at 360, the narrowest
 * phone the probe measures, it paints Modern 286 → 318, Neo 288 → 320,
 * Rural 278 → 310, the skeleton and the tracked fixture 318 (2026-10-13, the
 * 8g1 critic's P2-4). So Rural's 308 at 390 is still the narrowest from 360
 * up. The narrowest decides, because one sheet draws one code at every width
 * and a code that cannot be read where it is drawn is not worth drawing.
 *
 * The cost, stated: at desk width a memo naming up to twenty-six items would
 * still scan at 5.18px a module, and this floor stops drawing it at about
 * seven — above that the fold says so, and both Pay controls are above it.
 * Below 360 nothing is measured (at 320 Rural would paint 270).
 */
export const PAY_QR_NARROWEST_PX = 308;

/**
 * The quiet zone `qrSvg` draws around a code's matrix, in modules: the
 * layout probe derives from it where a code's modules must land in its box
 * (`a-code-is-drawn-black-on-white`, `layout/probe.ts`).
 */
export const QR_SVG_QUIET_MODULES = 4;

/**
 * A QR of `text` as an SVG, drawn from the module matrix with one `<path>` built
 * through the DOM, not a markup string, and no external image. Always black on
 * white with a quiet zone: a QR that inherits a theme colour or loses its margin
 * does not scan. `title` is what a screen reader announces.
 */
export function qrSvg(text: string, title: string): SVGSVGElement {
    const matrix = qrMatrix(text);
    const n = matrix.length;
    const quiet = QR_SVG_QUIET_MODULES;
    const size = n + quiet * 2;
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', `0 0 ${size} ${size}`);
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', title);
    svg.classList.add('qr');
    const bg = document.createElementNS(SVG_NS, 'rect');
    bg.setAttribute('width', String(size));
    bg.setAttribute('height', String(size));
    bg.setAttribute('fill', '#ffffff');
    svg.append(bg);
    let d = '';
    for (let r = 0; r < n; r += 1) {
        for (let c = 0; c < n; c += 1) {
            if (matrix[r]![c]) {
                d += `M${c + quiet} ${r + quiet}h1v1h-1z`;
            }
        }
    }
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', d);
    path.setAttribute('fill', '#000000');
    svg.append(path);
    return svg;
}

/** A real link to list, for a seller who has not listed yet. */
function listInCashtab(): HTMLElement {
    const link = el('a', 'buy', copy.LIST_IN_CASHTAB_LINK);
    link.href = CASHTAB_LIST_URL;
    link.rel = 'noopener noreferrer';
    link.target = '_blank';
    link.setAttribute('data-role', 'list-in-cashtab');
    link.setAttribute('data-focus-key', 'list-in-cashtab');
    return link;
}

function paintUnresolved(
    stall: HTMLElement,
    view: StallView,
    handlers: StallHandlers,
): void {
    const fetch = view.fetch;
    if (fetch?.kind === 'opening') {
        paintOpening(stall, view, handlers);
        return;
    }
    if (fetch && (fetch.kind === 'unreachable' || fetch.kind === 'plugin-missing')) {
        paintUnreachable(stall, view, fetch, handlers);
        return;
    }
    // No fetch at all means `resolveSeller` returned rather than threw: it
    // walked, hit `MAX_HISTORY_PAGES`, and stopped. The index answered every
    // page. Painting the unreachable screen here told the visitor "no index
    // answered", which is our own limit reported as the network's failure —
    // the one collapse this project promised not to make.
    paintStoppedLooking(stall, view, handlers);
}

/**
 * We ran out of pages, not out of network. No hosts box, because nothing failed
 * to answer; a retry still helps, because any new spend from that address lands
 * on page 0 and resolves it.
 */
function paintStoppedLooking(
    stall: HTMLElement,
    view: StallView,
    handlers: StallHandlers,
): void {
    stall.append(header(identityOf(view), copy.UNRESOLVED_SUB, view.address));
    const body = el('main', 'stall-body');
    body.append(
        mid(copy.UNRESOLVED_TITLE, [copy.UNRESOLVED_BODY, copy.UNRESOLVED_HINT]),
    );
    appendLinkNote(body, view);
    body.append(retryControl(handlers));
    stall.append(body);
    stall.append(stallFooter(identityOf(view), view, handlers));
}

function paintPubkey(
    stall: HTMLElement,
    view: StallView,
    handlers: StallHandlers,
): void {
    const fetch = view.fetch;
    if (!fetch || fetch.kind === 'opening') {
        paintOpening(stall, view, handlers);
        return;
    }
    switch (fetch.kind) {
        case 'empty':
            paintEmpty(stall, view, handlers);
            break;
        case 'unreachable':
        case 'plugin-missing':
            paintUnreachable(stall, view, fetch, handlers);
            break;
        case 'unreadable':
            paintUnreadable(stall, view, handlers);
            break;
        case 'offers':
            paintOffers(stall, view, [...offersOf(view)], handlers);
            break;
    }
}

function paintOpening(
    stall: HTMLElement,
    view: StallView,
    handlers: StallHandlers,
): void {
    stall.append(header(displayName(view), copy.OPENING_SUB, view.address));
    const body = el('main', 'stall-body');
    body.append(mid('', [copy.OPENING_BODY]));
    stall.append(body);
    stall.append(stallFooter(identityOf(view), view, handlers));
}

/**
 * Ask the chain again. On the failure screens this is the only way forward; on
 * the empty one it is what makes a genuine sell-out clear, now that a live
 * empty answer is no longer applied over a painted book.
 */
function retryControl(handlers: StallHandlers, label = copy.TRY_AGAIN): HTMLElement {
    const retry = el('button', 'mini');
    glyphLabel(retry, 'retry', label);
    retry.type = 'button';
    retry.setAttribute('data-role', 'retry');
    retry.setAttribute('data-focus-key', 'retry');
    retry.addEventListener('click', () => {
        handlers.onRetry();
    });
    return retry;
}

/**
 * The seller's notice (STL1 tag 0x05), leading the shop because "back on the
 * 10th" is what a visitor needs before they browse. Labelled as the seller's
 * words — the same trust shape as a description: signature verified, sentence
 * unvouched — and painted on the empty screen too, where "away until Monday"
 * is most of the explanation.
 */
export function announcementNote(view: StallView): HTMLElement | null {
    const text = view.announcement;
    if (text === undefined || text === '') {
        return null;
    }
    const wrap = el('div', 'notice');
    wrap.setAttribute('data-role', 'announcement');
    wrap.append(el('span', 'notice-chip', copy.ANNOUNCEMENT_CHIP));
    wrap.append(el('p', 'notice-text', text));
    return wrap;
}


/**
 * The sparse-shop chrome (design round 2026-08-30). Three pieces, all
 * driven by the theme row's `sparse` data: an invitation under the name
 * when the seller has no tagline, a ghost note where the announcement
 * would sit, and a closing motif in the look's own material so an empty
 * lower half reads as intent instead of absence. The invitations open the
 * publish sheet — they are honest wayfinding, not controls of their own.
 */
function taglineInvite(view: StallView, handlers: StallHandlers): HTMLElement | null {
    if (view.pasted !== true || (view.tagline ?? '') !== '' || handlers.onOpenPublish === undefined) {
        return null;
    }
    const theme = paintedTheme(view);
    const btn = el('button', 'tagline-invite');
    btn.type = 'button';
    btn.setAttribute('data-role', 'edit-tagline');
    btn.append(el('b', undefined, theme.sparse.kind === 'floor' ? '>' : '+'));
    btn.append(document.createTextNode(theme.sparse.taglineInvite));
    const cursor = el('i', 'invite-cursor');
    cursor.setAttribute('aria-hidden', 'true');
    btn.append(cursor);
    btn.addEventListener('click', () => handlers.onOpenPublish!());
    return btn;
}

function noticeInvite(view: StallView, handlers: StallHandlers): HTMLElement | null {
    if (view.pasted !== true || (view.announcement ?? '') !== '' || handlers.onOpenPublish === undefined) {
        return null;
    }
    const theme = paintedTheme(view);
    const btn = el('button', 'notice-invite');
    btn.type = 'button';
    btn.setAttribute('data-role', 'announcement-invite');
    const pin = el('i', 'invite-pin');
    pin.setAttribute('aria-hidden', 'true');
    btn.append(pin);
    btn.append(el('span', 'ghost-chip', theme.sparse.noticeChip));
    btn.append(el('span', 'invite-text', theme.sparse.noticeInvite));
    const cursor = el('i', 'invite-cursor');
    cursor.setAttribute('aria-hidden', 'true');
    btn.append(cursor);
    btn.addEventListener('click', () => handlers.onOpenPublish!());
    return btn;
}

/** The kind's fixed child set — like the ornament, adding a look means
 *  adding a row that picks a kind, never growing this function per theme. */
function sparseMotif(view: StallView): HTMLElement {
    const theme = paintedTheme(view);
    // The kind rides as `sm-kind-*`, never bare `sm-${kind}`: 'floor' is
    // also a CHILD class, and the collision dressed the container as its
    // own perspective grid — measured as a 28px sideways scroll.
    const motif = el('div', `sparse-motif sm-kind-${theme.sparse.kind}`);
    motif.setAttribute('aria-hidden', 'true');
    if (theme.sparse.kind === 'floor') {
        motif.append(el('i', 'sm-floor'), el('i', 'sm-haze'));
        const sign = el('div', 'sm-neon');
        sign.append(el('i', 'sm-stem'));
        for (const ch of 'OPEN') {
            sign.append(el('span', undefined, ch));
        }
        motif.append(sign);
        const chevrons = el('div', 'sm-chevrons');
        chevrons.append(el('i'), el('i'), el('i'));
        motif.append(chevrons);
        motif.append(el('span', 'sm-cap', 'scan to enter'));
    } else if (theme.sparse.kind === 'planks') {
        motif.append(
            el('i', 'sm-pl sm-p1'),
            el('i', 'sm-pl sm-p2'),
            el('i', 'sm-pl sm-p3'),
            el('i', 'sm-carve sm-carve-l'),
            el('i', 'sm-carve sm-carve-r'),
        );
        const brand = el('div', 'sm-brand');
        brand.append(stallMark());
        motif.append(brand);
    } else {
        motif.append(
            el('i', 'sm-1'),
            el('i', 'sm-2'),
            el('i', 'sm-3'),
            el('i', 'sm-line'),
            el('i', 'sm-sweep'),
        );
    }
    return motif;
}

function paintEmpty(
    stall: HTMLElement,
    view: StallView,
    handlers: StallHandlers,
): void {
    stall.append(
        header(
            displayName(view),
            copy.EMPTY_SUB,
            view.address,
            view.tagline,
            signPinOf(view, handlers),
        ),
    );
    const body = el('main', 'stall-body');
    const hint = linkNote(view);
    if (hint !== null) {
        body.append(hint);
    }
    const notice = announcementNote(view) ?? noticeInvite(view, handlers);
    if (notice !== null) {
        body.append(notice);
    }
    settingsNotes(body, view);
    stall.querySelector('.stall-headings')?.append(
        ...[taglineInvite(view, handlers)].filter((n): n is HTMLElement => n !== null),
    );
    const face = facePanel(view, handlers);
    if (face !== null) {
        // One token's face replaces the rail it came from: no tabs, no rows.
        body.append(face);
    } else {
        body.append(shopTabsControl(view, handlers));
        if (shopTabOf(view) === 'quotes') {
            // A stall with nothing listed and three quotes is exactly what this
            // rail is for, so the empty book is not the whole screen here.
            body.append(quotesPanel(view, handlers));
        } else {
            const theme = paintedTheme(view);
            const emptyBlock = el('div', 'sparse-empty');
            emptyBlock.append(el('p', 'sparse-empty-t', theme.sparse.emptyTitle));
            emptyBlock.append(el('p', 'sparse-empty-s', theme.sparse.emptySub));
            emptyBlock.append(el('div', 'sparse-shelf'));
            const cta = el('a', 'cta', copy.LIST_FIRST);
            cta.setAttribute('data-role', 'list-first');
            cta.href = CASHTAB_LIST_URL;
            cta.target = '_blank';
            cta.rel = 'noopener';
            emptyBlock.append(cta);
            body.append(emptyBlock);
            // The live path no longer applies an empty answer, so a stall whose
            // last offer genuinely sold keeps that row until someone asks again.
            // This is where they ask.
            body.append(retryControl(handlers));
            body.append(sparseMotif(view));
        }
    }
    stall.append(body);
    stall.append(stallFooter(identityOf(view), view, handlers));
}

/**
 * The index answered and we could not read what it said. Our failure, so it
 * takes the same shape as unreachable — but never its copy, because "no index
 * answered" would be a second untruth on top of the first.
 */
function paintUnreadable(
    stall: HTMLElement,
    view: StallView,
    handlers: StallHandlers,
): void {
    const identity = identityOf(view);
    stall.append(
        readName(view) === undefined
            ? header(identity)
            : header(displayName(view), copy.UNREADABLE_SUB, view.address),
    );
    const body = el('main', 'stall-body');
    appendLinkNote(body, view);
    const face = facePanel(view, handlers);
    if (face !== null) {
        // One token's face replaces the rail it came from: no tabs, no rows.
        body.append(face);
    } else {
        body.append(shopTabsControl(view, handlers));
        if (shopTabOf(view) === 'quotes') {
            body.append(quotesPanel(view, handlers));
        } else {
            body.append(el('p', 'mid-p', copy.UNREADABLE_BODY));
            body.append(retryControl(handlers));
        }
    }
    stall.append(body);
    stall.append(stallFooter(identity, view, handlers));
}

function paintUnreachable(
    stall: HTMLElement,
    view: StallView,
    fetch: Extract<FetchStatus, { kind: 'unreachable' | 'plugin-missing' }>,
    handlers: StallHandlers,
): void {
    const identity = identityOf(view);
    const named = readName(view) !== undefined;
    if (named) {
        stall.append(header(displayName(view), copy.UNREACHABLE_SUB, view.address));
    } else {
        stall.append(header(identity));
    }

    const body = el('main', 'stall-body');
    appendLinkNote(body, view);
    const face = facePanel(view, handlers);
    if (face !== null) {
        // One token's face replaces the rail it came from: no tabs, no rows.
        body.append(face);
    } else {
        body.append(shopTabsControl(view, handlers));
        if (shopTabOf(view) === 'quotes') {
            body.append(quotesPanel(view, handlers));
        } else {
            // Two failures, two sentences. `plugin-missing` is a node that
            // answered — a protocol-level 404 from a chronik without `agora.py` —
            // and telling a reader no index answered describes our own situation
            // as the network's. The hosts box already names which of the two this
            // was, and the retry is a way forward from either.
            body.append(
                el(
                    'p',
                    'mid-p',
                    fetch.kind === 'plugin-missing'
                        ? copy.PLUGIN_MISSING_BODY
                        : copy.UNREACHABLE_BODY,
                ),
            );
            body.append(hostsBox(fetch.triedAtMs, fetch.hosts));
            body.append(retryControl(handlers));
        }
    }
    stall.append(body);

    if (named || identity !== undefined) {
        stall.append(stallFooter(identity, view, handlers));
    }
}

/**
 * The stall's name, when **this load** read it.
 *
 * The two failure screens key their chrome on this rather than on anything
 * remembered: the load path carries no session name, look or token metadata
 * onto a failed book, so a name here came off a settings record walked to
 * while the offer index was failing. A shop this session cached may have
 * closed since, and neither screen has any way to tell.
 */
function readName(view: StallView): string | undefined {
    const name = view.stallName;
    return name === undefined || name === '' ? undefined : name;
}

function paintOffers(
    stall: HTMLElement,
    view: StallView,
    offers: StallOffer[],
    handlers: StallHandlers,
): void {
    // The header counts what the shop displays: distinct tokens, one card
    // each. The per-token listing counts live on the cards and in the detail.
    const distinct = new Set(offers.map((offer) => offer.tokenId)).size;
    const withheld = withheldListings(view);
    const face = facePanel(view, handlers);
    // The sign's count line leaves when the tab label under it carries the
    // number (round 8, owner 2026-09-15: the sign took 250–300px of a phone
    // screen and this line repeated `Listings · N`). `listingsCount` is the
    // label's own rule — a complete read, nothing withheld, nothing dropped —
    // and a face screen paints no tabs, so it keeps the count.
    const counted = face === null && listingsCount(view) !== undefined;
    stall.append(
        header(
            displayName(view),
            // A number while anything is withheld would be a floor, and a
            // zero over a stall whose listings this page chose not to paint
            // is the empty-versus-unreachable collapse in the largest type.
            counted
                ? undefined
                : withheld === 0
                  ? copy.itemsForSale(distinct)
                  : distinct === 0
                    ? copy.WITHHELD_ALL_LISTINGS
                    : copy.ITEMS_FOR_SALE_WITHHELD,
            view.address,
            view.tagline,
            signPinOf(view, handlers),
        ),
    );
    const body = el('main', 'stall-body');
    const hint = linkNote(view);
    if (hint !== null) {
        body.append(hint);
    }
    const notice = announcementNote(view);
    if (notice !== null) {
        body.append(notice);
    }
    // Why the look is not the one the seller asked for, above the control:
    // it is about the stall, so it belongs to neither rail.
    settingsNotes(body, view);
    if (face !== null) {
        // One token's face replaces the rail it came from: no tabs, no tools,
        // no rows. The header above still counts the whole shop.
        body.append(face);
        stall.append(body);
        stall.append(stallFooter(identityOf(view), view, handlers));
        return;
    }
    body.append(shopTabsControl(view, handlers));
    /*
     * A big shop gets tools; a small one stays a stall. The threshold counts
     * the full shop, never the filtered remainder, so the tools cannot
     * filter themselves off the page. The filter narrows what is painted —
     * a way of looking, never a claim: the header above keeps counting
     * everything listed, and an emptied shelf says the filter did it.
     *
     * Computed whichever rail is on screen, because the sparse chrome below
     * keys on the shown count and that chrome belongs to the stall.
     */
    const tools = distinct >= SHOP_TOOLS_MIN;
    const filter = tools ? normalizedFilter(view.shopFilter) : undefined;
    const shown =
        filter === undefined
            ? offers
            : offers.filter((o) => tokenMatchesFilter(view.tokens, o.tokenId, filter));
    const onQuotes = shopTabOf(view) === 'quotes';
    if (onQuotes) {
        body.append(quotesPanel(view, handlers));
    } else {
        if (tools) {
            body.append(shopTools(view, handlers));
        }
        if (withheld > 0) {
            const note = el('p', 'fine', copy.withheldListingsLine(withheld));
            note.setAttribute('data-role', 'withheld-note');
            body.append(note, el('p', 'fine', copy.WITHHELD_WHY));
        }
        if (filter !== undefined && shown.length === 0) {
            const none = el('p', 'mid-p', copy.SHOP_FILTER_NONE);
            none.setAttribute('data-role', 'filter-none');
            body.append(none);
        }
        // Ordered first, then divided. Nothing sorted before this, so two offers
        // of one token could sit either side of a third token's row. Copied: the
        // array belongs to the caller's view.
        const ordered = [...shown].sort(compareOffers);
        const sort: ShopSort = tools ? (view.shopSort ?? 'curated') : 'curated';
        if (sort === 'curated') {
            /*
             * The seller's own shelves lead the curated view (STLD tag 0x01):
             * tokens whose winning record names a shelf are pulled out of the
             * type sections and grouped under that heading, in the order the
             * curated sort first meets them. The heading is seller text — the
             * decoder screened it, and it lands as textContent, never markup.
             * An explicit sort below flattens shelves and sections alike.
             */
            const named = view.shelves;
            let unshelved = ordered;
            if (named !== undefined && named.size > 0) {
                const runs = new Map<string, StallOffer[]>();
                unshelved = [];
                for (const offer of ordered) {
                    const shelfName = named.get(offer.tokenId);
                    if (shelfName === undefined) {
                        unshelved.push(offer);
                        continue;
                    }
                    const run = runs.get(shelfName);
                    if (run === undefined) {
                        runs.set(shelfName, [offer]);
                    } else {
                        run.push(offer);
                    }
                }
                for (const [shelfName, run] of runs) {
                    const listings = listingsOf(run);
                    body.append(shelfHead(shelfName, listings.length));
                    const items = shelf();
                    for (const listing of listings) {
                        items.append(offerRow(listing, view, handlers));
                    }
                    body.append(items);
                }
            }
            const sections = sectionsOf(unshelved, view.tokens, (id) => view.nftGroups?.get(id));
            // One section is not a division, it is a heading over the whole shop.
            // A stall that sells only tokens should look like a stall, not a
            // filing cabinet with one drawer.
            const divided = sections.length > 1;
            for (const section of sections) {
                if (divided) {
                    body.append(sectionHead(section.category, view));
                }
                for (const group of section.groups) {
                    const listings = listingsOf(group.offers);
                    if (group.groupTokenId !== undefined) {
                        body.append(collectionHead(group.groupTokenId, listings.length, view));
                    } else if (group.groupLabel !== undefined) {
                        body.append(lookHead(group.groupLabel, listings.length));
                    }
                    const items = shelf();
                    for (const listing of listings) {
                        items.append(offerRow(listing, view, handlers));
                    }
                    body.append(items);
                }
            }
        } else {
            // An explicit sort is one flat run: a price order that restarted at
            // every section border would not be a price order. The section and
            // collection headings return with the curated default.
            const items = shelf();
            for (const listing of sortedListings(listingsOf(ordered), sort, view.tokens)) {
                items.append(offerRow(listing, view, handlers));
            }
            body.append(items);
        }
        // Said on the shop that works, because that is where it is invisible.
        const dropped = view.fetch?.kind === 'offers' ? (view.fetch.dropped ?? 0) : 0;
        if (dropped > 0) {
            body.append(el('p', 'fine', copy.droppedOffers(dropped)));
        }
    }
    // A shop of one or two is a big stage with a small cast: the look's own
    // closing motif fills the lower half with intent, and the empty fields
    // invite the seller by name. Presence keys on the SHOWN count — a
    // filter narrowing to two earns the motif too, and its arrival is an
    // append below the cards, never a re-layout above them. The motif closes
    // the shelves, so it belongs to the rail that paints them.
    if (shown.length <= 2) {
        stall.querySelector('.stall-headings')?.append(
            ...[taglineInvite(view, handlers)].filter((n): n is HTMLElement => n !== null),
        );
        if (announcementNote(view) === null) {
            const invite = noticeInvite(view, handlers);
            if (invite !== null) {
                body.prepend(invite);
            }
        }
        if (!onQuotes) {
            body.append(sparseMotif(view));
        }
    }
    stall.append(body);
    stall.append(stallFooter(identityOf(view), view, handlers));
}

/**
 * Why the stall does not look the way its seller asked. Painted on every screen
 * that has a stall behind it, not only on the one with offers: a seller whose
 * settings we could not read has the same right to know it when their shop is
 * empty, and silence there would read as a look they chose.
 */
/**
 * A section heading. The unsorted one explains itself: a row lands there
 * because *we* could not read its type, and a reader owed that distinction is
 * the same reader §4 protects from "empty" standing in for "unreachable".
 */
function sectionHead(category: Category, view: StallView): HTMLElement {
    const wrap = el('div', 'section-head');
    wrap.setAttribute('data-role', `section-${category}`);
    const label =
        category === 'etoken'
            ? copy.SECTION_ETOKEN
            : category === 'nft'
              ? copy.SECTION_NFT
              : category === 'decor'
                ? copy.SECTION_DECOR
                : copy.SECTION_UNSORTED;
    wrap.append(el('h2', 'section-title', label));
    if (category === 'unsorted') {
        wrap.append(el('p', 'fine', copy.SECTION_UNSORTED_WHY));
    }
    if (category === 'nft' && view.nftGroupsTruncated === true) {
        wrap.append(el('p', 'fine', copy.NFT_GROUPS_TRUNCATED));
    }
    return wrap;
}

/**
 * A collection heading over a run of NFTs minted from one group. It carries the
 * collection's name and how many rows follow, and **no price**: a heading
 * priced at its cheapest member would name a number no covenant encodes.
 */
/**
 * A run of decorations for one look. Printed whether or not the page has more
 * than one section, because on the shop that sells them there is only one — so
 * these are the only dividers it has.
 */
function lookHead(look: string, count: number): HTMLElement {
    const wrap = el('div', 'collection-head');
    wrap.setAttribute('data-role', 'decor-run');
    wrap.append(el('div', 'collection-name', copy.decorFor(look)));
    wrap.append(el('div', 'collection-count', copy.itemsForSale(count)));
    return wrap;
}

/**
 * The seller's own heading over a run of their cards (STLD tag 0x01). The
 * collection-head shape on purpose: a shelf is the seller's collection. Like
 * every heading here it carries a count and **no price** — a heading priced
 * at its cheapest member is a number no covenant encodes (§8).
 */
function shelfHead(name: string, count: number): HTMLElement {
    const wrap = el('div', 'collection-head');
    wrap.setAttribute('data-role', 'shelf');
    wrap.append(el('div', 'collection-name', name));
    wrap.append(el('div', 'collection-count', copy.itemsForSale(count)));
    return wrap;
}

function collectionHead(groupTokenId: string, count: number, view: StallView): HTMLElement {
    const wrap = el('div', 'collection-head');
    wrap.setAttribute('data-role', 'collection');
    // Through the same screen as every other genesis string: a collection's
    // own name is a minter's free text, and this heading paints it over a run
    // of cards.
    wrap.append(el('div', 'collection-name', copy.collectionOf(tokenName(view.tokens, groupTokenId))));
    wrap.append(el('div', 'collection-count', copy.itemsForSale(count)));
    return wrap;
}

function settingsNotes(body: HTMLElement, view: StallView): void {
    if (view.settingsUnreadable === true) {
        // They did publish. Silence here would say they never did — and
        // "the default look" would be false over an older record that won.
        body.append(
            el(
                'p',
                'fine',
                view.settingsRefusedNewer === true
                    ? copy.SETTINGS_UNREADABLE_NEWER
                    : copy.SETTINGS_UNREADABLE,
            ),
        );
    }
    if (view.settingsUnaddressed === true) {
        // They signed one, not from this stall's own publish link. Same rule.
        body.append(el('p', 'fine', copy.SETTINGS_UNADDRESSED));
    }
    if (view.settingsTruncated === true) {
        // Without this the shipped default reads as a choice the seller made.
        body.append(el('p', 'fine', copy.SETTINGS_TRUNCATED));
    }
    // No record is the default's look, which the gate lets through with no
    // `why`: a stall that never published says nothing here.
    const why = recordLook(view).why;
    if (why === 'unknown') {
        // The record was fine. The missing row is ours, and saying so keeps
        // this apart from a record we could not read.
        body.append(el('p', 'fine', copy.THEME_UNKNOWN));
    } else if (why === 'not-unlocked') {
        // A paid look this stall holds no licence for: the record read
        // perfectly and names a look this build carries, so it is neither
        // of the sentences above — and the default on screen is not the
        // seller's choice either (the gate, `paintableLook`).
        body.append(el('p', 'fine', copy.THEME_NOT_UNLOCKED));
    }
    if (CARRIES_WORN_ONLY_LOOKS && recordHeld(view) === 'failed') {
        // The record's look is carried and its own sheet did not load on
        // this page (8d2): the default on screen is ours, not the seller's,
        // and a reload is the way on. Nothing while it is still on its way.
        body.append(el('p', 'fine', copy.THEME_SHEET_UNLOADED));
    }
}

/**
 * Any member outpoint keeps the card open: the overlay was opened on the
 * cheapest row, and a live re-read can hand "cheapest" to a sibling — the
 * visitor is reading this token, not one UTXO of it.
 */
/**
 * One icon variant per (size, token): the row's 128 and the opened card's
 * 256 are separate fetches with separate cache entries, keyed together so
 * a loaded hero never reveals into a 44px row cell or vice versa. The
 * `data-token-id` attribute stays the bare id — it is identity, not
 * variant — and the src check carries the size.
 */
function iconRef(
    tokenId: string,
    size: IconSize,
): { key: string; id: string; size: IconSize } | undefined {
    const id = tokenId.toLowerCase();
    if (iconUrl(id, size) === undefined) {
        return undefined;
    }
    return { key: `${size}/${id}`, id, size };
}

function iconMatchesToken(
    img: HTMLImageElement,
    ref: { id: string; size: IconSize },
): boolean {
    const url = iconUrl(ref.id, ref.size);
    if (url === undefined) {
        return false;
    }
    return img.getAttribute('data-token-id') === ref.id && img.getAttribute('src') === url;
}

function ensureIcon(ref: { key: string; id: string; size: IconSize }): void {
    if (iconCache.has(ref.key)) {
        return;
    }
    const url = iconUrl(ref.id, ref.size);
    if (url === undefined) {
        return;
    }
    const img = new Image();
    img.referrerPolicy = 'no-referrer';
    img.alt = '';
    img.setAttribute('data-token-id', ref.id);
    iconCache.set(ref.key, { state: 'pending', img });
    img.addEventListener('load', () => {
        const current = iconCache.get(ref.key);
        if (current === undefined || current.state === 'error' || current.img !== img) {
            return;
        }
        if (!iconMatchesToken(img, ref)) {
            return;
        }
        iconCache.set(ref.key, { state: 'loaded', img });
        revealLoadedIcon(ref, img);
    });
    img.addEventListener('error', () => {
        const current = iconCache.get(ref.key);
        if (current === undefined || current.state === 'error' || current.img !== img) {
            return;
        }
        iconCache.set(ref.key, { state: 'error' });
    });
    img.src = url;
}

function cloneLoadedIcon(
    ref: { key: string; id: string; size: IconSize },
): HTMLImageElement | undefined {
    const entry = iconCache.get(ref.key);
    if (entry === undefined || entry.state !== 'loaded') {
        return undefined;
    }
    if (!iconMatchesToken(entry.img, ref)) {
        return undefined;
    }
    const clone = entry.img.cloneNode(true) as HTMLImageElement;
    if (!iconMatchesToken(clone, ref)) {
        return undefined;
    }
    return clone;
}

function revealLoadedIcon(
    ref: { key: string; id: string; size: IconSize },
    source: HTMLImageElement,
): void {
    if (!iconMatchesToken(source, ref)) {
        return;
    }
    const cells = paintedIconCells.get(ref.key);
    if (cells === undefined) {
        return;
    }
    for (const cell of cells) {
        if (cell.getAttribute('data-token-id') !== ref.id) {
            continue;
        }
        const clone = source.cloneNode(true) as HTMLImageElement;
        if (!iconMatchesToken(clone, ref)) {
            continue;
        }
        // The picture replaces the initials alone: the tile's mark stays
        // (`lookHooks.ts`), under whatever the tile now shows.
        const mark = [...cell.children].filter((child) => child.classList.contains('look-mark'));
        cell.replaceChildren(...mark, clone);
    }
}

/**
 * `attributed` is false only on a quote surface, and only for a token this
 * stall did not mint: `iconUrl` keys on the token id, so painting it there
 * would put somebody else's logo on this seller's own row. Initials instead —
 * the same treatment a pending or failed load already gets. Every Agora row
 * keeps its icon whatever the genesis says: there the token *is* the thing
 * being sold, and its picture is its own.
 */
export function itemIcon(
    tokenId: string,
    name: string,
    extraClass?: string,
    size: IconSize = ICON_ROW_SIZE,
    attributed = true,
): HTMLElement {
    const cell = el('div', 'item-ic');
    if (extraClass !== undefined) {
        cell.classList.add(extraClass);
    }
    const ref = attributed ? iconRef(tokenId, size) : undefined;
    if (ref !== undefined) {
        cell.setAttribute('data-token-id', ref.id);
        let cells = paintedIconCells.get(ref.key);
        if (cells === undefined) {
            cells = [];
            paintedIconCells.set(ref.key, cells);
        }
        cells.push(cell);
        ensureIcon(ref);
        const clone = cloneLoadedIcon(ref);
        if (clone !== undefined) {
            cell.append(lookMark('tile'), clone);
            return cell;
        }
    }
    // The initials in a span of their own, beside the tile's mark (step
    // 8f1): a look that frames the tile draws the mark and leaves the
    // letters standing, and the picture, when it lands, replaces the
    // letters alone (`revealLoadedIcon`). `textContent` is still the
    // initials, which is what the tile's contrast target and
    // `a-tile-shows-its-letters-whole` read.
    cell.append(lookMark('tile'), el('span', 'ic-initials', initials(name)));
    return cell;
}


/**
 * Composing the settings transaction. This origin holds no key: it builds a
 * BIP21 string and the seller's own wallet signs it, the same handoff the buy
 * control uses.
 *
 * The record is shown in words here because the wallet cannot show it — Cashtab
 * previews an unrecognised LOKAD as raw hex — so this is the only screen where
 * a seller reads what they are about to sign.
 *
 * Nothing is composed unless the stall resolved to an address. A route that is
 * a bare pubkey still resolves to one; an unresolved or p2sh route does not,
 * and then the screen says so rather than offering a link that cannot work.
 */
/** The offers behind the current screen, or none when it is not a shop. */
function offersOf(view: StallView): readonly StallOffer[] {
    // The one place a listing becomes a row: a withheld token leaves here,
    // so every derivation — the shop, the picker, the card list — is clean.
    return view.fetch?.kind === 'offers'
        ? view.fetch.offers.filter(
              (offer) => !isWithheldToken(offer.tokenId, view.tokens.get(offer.tokenId)),
          )
        : [];
}

/** Distinct listed tokens this page chose not to paint, of those whose id starts with `prefix`. */
function withheldListings(view: StallView, prefix = ''): number {
    const ids = new Set<string>();
    for (const offer of view.fetch?.kind === 'offers' ? view.fetch.offers : []) {
        if (
            offer.tokenId.startsWith(prefix) &&
            isWithheldToken(offer.tokenId, view.tokens.get(offer.tokenId))
        ) {
            ids.add(offer.tokenId);
        }
    }
    return ids.size;
}

/** Quoted tokens this page chose not to paint. */
export function withheldQuotes(view: StallView): number {
    let n = 0;
    for (const tokenId of view.prices?.keys() ?? []) {
        if (isWithheldToken(tokenId, view.tokens.get(tokenId))) {
            n += 1;
        }
    }
    return n;
}

/**
 * One token, every offer of it in this stall. The card is the token — the
 * owner's call, 2026-08-29 — and the handoff was always per token
 * (`#/token/<id>`), so a token listed at three prices used to be three cards
 * pointing at one Cashtab page. The offers keep their identity underneath:
 * the expander and the live diff still speak outpoints.
 */
export type TokenListing = {
    tokenId: string;
    offers: readonly StallOffer[];
};

/**
 * Buckets in first-appearance order. `compareOffers` sorts a category's
 * offers by token id already, so buckets come out contiguous either way.
 */
export function listingsOf(offers: readonly StallOffer[]): TokenListing[] {
    const byToken = new Map<string, StallOffer[]>();
    for (const offer of offers) {
        const bucket = byToken.get(offer.tokenId);
        if (bucket === undefined) {
            byToken.set(offer.tokenId, [offer]);
        } else {
            bucket.push(offer);
        }
    }
    return [...byToken.entries()].map(([tokenId, list]) => ({ tokenId, offers: list }));
}

/**
 * "Not buyable", in the dress of the place it stands (`item-u` in a price
 * cell, `listing-meta` in the face's fold), under one role on every surface
 * — the overlay and the wall pass their own classes — so the probe can find
 * it by what it means and measure its ink (`[data-role="unbuyable"]` is a
 * contrast target). It is all an unbuyable offer's price cell says.
 */
export function unbuyableLabel(cls: string): HTMLElement {
    const label = el('span', cls, copy.UNBUYABLE_BADGE);
    label.setAttribute('data-role', 'unbuyable');
    return label;
}

/**
 * The card's figure: the cheapest **buyable** ask — an `askedSats` the
 * covenant encodes, never a computed number, and never the market's (§10:
 * the index silently drops offers it cannot parse, so "lowest on Agora" is a
 * claim this app cannot prove; "lowest at this stall" it can). All-unbuyable
 * falls back to the first row so the card can still say why nothing sells.
 */
export function cheapestOf(listing: TokenListing): StallOffer {
    const buyable = listing.offers.filter((offer) => !isUnbuyable(offer));
    const pool = buyable.length > 0 ? buyable : listing.offers;
    return pool.reduce((best, offer) => (offer.askedSats < best.askedSats ? offer : best));
}

/**
 * The shop's card order: seller shelves first, then `sectionsOf`, with
 * `compareOffers` only inside a run. The overlay's carousel walks this
 * rather than token-id order, so the first card is the shop's first card.
 */
export function listingsInShopOrder(view: StallView): TokenListing[] {
    const offers = offersOf(view);
    const ordered = [...offers].sort(compareOffers);
    const out: TokenListing[] = [];
    const named = view.shelves;
    let unshelved = ordered;
    if (named !== undefined && named.size > 0) {
        const runs = new Map<string, StallOffer[]>();
        unshelved = [];
        for (const offer of ordered) {
            const shelfName = named.get(offer.tokenId);
            if (shelfName === undefined) {
                unshelved.push(offer);
                continue;
            }
            const run = runs.get(shelfName);
            if (run === undefined) {
                runs.set(shelfName, [offer]);
            } else {
                run.push(offer);
            }
        }
        for (const run of runs.values()) {
            out.push(...listingsOf(run));
        }
    }
    const sections = sectionsOf(unshelved, view.tokens, (id) => view.nftGroups?.get(id));
    for (const section of sections) {
        for (const group of section.groups) {
            out.push(...listingsOf(group.offers));
        }
    }
    return out;
}

/**
 * The units a quote is painted in: the editor's own table (`QUOTE_UNITS`).
 * Every other code the wire carries is decoded, never painted, and counted
 * among the records this page could not read — the two sets are one list so
 * a seller can never publish a figure their own stall then refuses to show.
 */
const isPaintedQuoteCode = (code: string): boolean => isQuoteUnit(code);

/** One item the seller has quoted, and the figure they wrote for it. */
export type QuotedItem = { tokenId: string; price: TokenPrice };

/**
 * The pay set: every quote this page can paint, **not** the intersection with
 * what is listed on Agora.
 *
 * A quote needs no covenant, so gating it on a listing would defeat the rail:
 * a stall with nothing listed and three quotes is the price-tag case this
 * exists for, and a sold-out listing would otherwise take the quote off the
 * page with it.
 *
 * `isPriceable` is affirmative, so a token whose genesis this page never read
 * is not a row — it could be an NFT, and a quote per whole token means nothing
 * about one. Those are counted instead (`unreadableQuotes`).
 */
export function quotedItems(view: StallView): QuotedItem[] {
    const out: QuotedItem[] = [];
    for (const [tokenId, price] of view.prices ?? []) {
        if (!isPaintedQuoteCode(price.code)) {
            continue;
        }
        if (!isPriceable(tokenId, view.tokens.get(tokenId))) {
            continue;
        }
        if (isWithheldToken(tokenId, view.tokens.get(tokenId))) {
            continue;
        }
        out.push({ tokenId, price });
    }
    return out;
}

/**
 * Why a chosen item is not a row just now. Three different facts, and only
 * the second promises anything:
 * - `reading`: the records have not been read yet (a failure screen whose
 *   walk is still in flight) — nothing to say beyond the rail's own
 *   "still reading", and Pay waits;
 * - `unread`: a walk that threw did not reach the record, or the record is
 *   there and its genesis never arrived — a later read can reach it;
 * - `capped`: a walk that finished stopped at our own page cap before it
 *   reached the record — asking again stops in the same place, so no
 *   sentence about this one may offer a retry (the critic's sixth pass).
 */
export type UnreadWhy = 'reading' | 'unread' | 'capped';

/**
 * The chosen items this page cannot show as rows just now, in the order they
 * were chosen, each with its reason (`UnreadWhy`). Our gap, never the
 * seller's doing (`pruneSelection` keeps them), so every surface that prints
 * the choice says so and refuses Pay until they read — a payment composed
 * over part of a choice would be a figure for items nobody picked on their
 * own (the owner, "Nói rõ", 2026-09-24).
 */
export function unreadChosen(
    selection: ReadonlyMap<string, bigint>,
    view: StallView,
): { readonly tokenId: string; readonly why: UnreadWhy }[] {
    if (selection.size === 0) {
        return [];
    }
    const quoted = new Set(quotedItems(view).map((item) => item.tokenId));
    const reading = view.prices === undefined && view.descriptionsFailed !== true;
    // Past our own cap only on a walk that finished: over a floor a throw
    // left, or records kept from an older read, a later read may reach it.
    const capped = view.descriptionsTruncated === true && view.descriptionsFailed !== true && view.recordsStale !== true;
    return [...selection]
        .filter(([tokenId, count]) => count > 0n && !quoted.has(tokenId))
        .map(([tokenId]) => ({
            tokenId,
            why: reading ? 'reading' : capped && view.prices?.has(tokenId) !== true ? 'capped' : 'unread',
        }));
}

/**
 * Whether a chosen item may be named on the strip: only by a genesis name
 * the view holds, never by its 64-hex id (a count nobody can check is
 * better than a string nobody can read). The view holds a name this load
 * read, or on a screen whose book answered, one the page read earlier for
 * this stall (`chosenNames` in `app.ts`) — never on a failure screen, which
 * names nothing this load did not read (CLAUDE §4).
 */
export function chosenIsNamed(view: StallView, tokenId: string): boolean {
    return view.tokens.has(tokenId);
}

/**
 * Quotes this page could not read the item's genesis for. Our own gap, said
 * out loud for the same reason the dropped-listings line is: a section that
 * silently showed two of three would report our failure as the seller's
 * inventory.
 */
export function unreadableQuotes(view: StallView): number {
    // Every record in `prices` that did not become a row, whatever stopped
    // it: a genesis this page never read, a unit it does not paint, a kind
    // `isPriceable` refuses. Counting only the first of those let the other
    // two vanish from the rows and the count alike, and a label then said
    // `0` about a seller who had quoted.
    const prices = view.prices;
    if (prices === undefined) {
        return 0;
    }
    // A withheld record is not one this page could not read: subtracted
    // here, or the seller's withheld quote would be reported as our gap.
    return prices.size - quotedItems(view).length - withheldQuotes(view);
}

/**
 * The seller's figure, in the seller's own unit, exactly as they wrote it.
 *
 * Grouped for reading and never converted: the record's own exponent decides
 * the decimals, so a quote published as `5000.00` XEC prints five thousand
 * XEC with its own two places rather than being rounded, trimmed or run
 * through a rate (§8).
 */
export function quoteFigure(price: TokenPrice): string {
    const figure = groupWholePart(formatPriceFigure(price));
    if (price.code === XEC_PRICE_CODE) {
        return `${figure} ${copy.XEC}`;
    }
    const currency = fiatCurrency(price.code);
    // The sign goes where `withSymbol` puts it, the composer the converted
    // glance uses too, so the two can never place one sign two ways.
    return currency === undefined ? figure : withSymbol(currency, figure);
}

/**
 * The seller's surcharge, said as their record beside the quote as written
 * and never composed into it. The row, the face, the tag, the stream card,
 * the wall, the studio row and the editor's read-back print the record;
 * the pay sheet — where a quantity and a rate exist — is the one surface
 * that composes the figure, on its own `pay-surcharge` node. Null without
 * the byte: absent is "no surcharge stated", never zero (§5).
 */
export function quoteSurchargeNode(
    price: TokenPrice,
    tag: 'span' | 'p' | 'div' | 'dd',
    className: string,
): HTMLElement | null {
    if (price.surchargePct === undefined) {
        return null;
    }
    const node = el(tag, className, copy.quoteSurchargeLine(price.surchargePct));
    node.setAttribute('data-role', 'quote-surcharge');
    return node;
}

function groupWholePart(figure: string): string {
    const [whole = '', frac] = figure.split('.');
    const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return frac === undefined ? grouped : `${grouped}.${frac}`;
}

/** Which rail of the Shop panel is painted. Absent is the listings. */
function shopTabOf(view: StallView): ShopTab {
    return view.shopTab ?? 'listings';
}

/**
 * How many rows a side holds — or **no number at all**, which is the whole
 * rule these two functions exist for.
 *
 * The count rides the tab's label, and a label is the one thing a reader who
 * never scrolls will see. So it may only ever say what this page actually
 * read: a zero is a claim about the seller, and a side whose read did not
 * finish has nothing to claim. That covers the three book failures, a records
 * walk that threw, and — on either side — a read that came back knowing it had
 * dropped rows, because a floor printed as a count is our gap reported as
 * their inventory.
 *
 * A walk that stopped at our own cap is different and keeps its number: it
 * answered every page it asked for, and the tab's own line is what admits the
 * end may be further on.
 */
function listingsCount(view: StallView): number | undefined {
    const fetch = view.fetch;
    if (fetch === undefined) {
        return undefined;
    }
    if (fetch.kind === 'empty') {
        return 0;
    }
    if (fetch.kind === 'offers' && (fetch.dropped ?? 0) === 0 && withheldListings(view) === 0) {
        // One card per token, which is what the shop paints — and no number
        // while a card is withheld, because that number would be a floor.
        return new Set(offersOf(view).map((offer) => offer.tokenId)).size;
    }
    return undefined;
}

function quotesCount(view: StallView): number | undefined {
    // A number only when this page read the whole side and every record it
    // read is a row on it. No records yet is the failure screen's window
    // before its facts land — a zero there is a claim about the seller made
    // before anything was read, the same collapse `listingsCount` refuses
    // with no fetch.
    const prices = view.prices;
    if (prices === undefined || view.descriptionsFailed === true) {
        return undefined;
    }
    if (withheldQuotes(view) > 0) {
        return undefined;
    }
    const rows = quotedItems(view).length;
    return rows === prices.size ? rows : undefined;
}

/**
 * The Shop panel's two rails, as a segmented control at the top of the panel.
 *
 * `role="group"` with `aria-pressed`, the pattern every other segmented
 * control here already uses — deliberately **not** `role="tablist"`, which
 * promises a screen reader `tabpanel`, `aria-controls`, a roving `tabindex`
 * and arrow keys that this screen does not have, and buys nothing it does not
 * already get from a pressed button. Never a second dock either: the bar
 * below switches panels and is untouched.
 */
function shopTabsControl(view: StallView, handlers: StallHandlers): HTMLElement {
    const seg = el('div', 'seg seg-two shop-seg');
    seg.setAttribute('role', 'group');
    seg.setAttribute('aria-label', copy.SHOP_TABS_LABEL);
    seg.setAttribute('data-role', 'shop-tabs');
    const active = shopTabOf(view);
    const sides: { key: ShopTab; label: string; count?: number }[] = [
        { key: 'listings', label: copy.SHOP_TAB_LISTINGS, count: listingsCount(view) },
        { key: 'quotes', label: copy.SHOP_TAB_QUOTES, count: quotesCount(view) },
    ];
    for (const side of sides) {
        const button = el('button', 'seg-b', copy.shopTabLabel(side.label, side.count));
        button.type = 'button';
        button.setAttribute('aria-pressed', side.key === active ? 'true' : 'false');
        button.setAttribute('data-role', `shop-tab-${side.key}`);
        button.setAttribute('data-focus-key', `shop-tab-${side.key}`);
        const go = handlers.onSwitchShopTab;
        if (go !== undefined) {
            button.addEventListener('click', () => go(side.key));
        }
        seg.append(button);
    }
    return seg;
}

/**
 * The direct-payment rail: the seller's own quotes, and the outcomes of the
 * walk that found them.
 *
 * Its own side of the panel rather than a section under the shop list, so the
 * covenant's asked amount and the seller's figure are never on one screen.
 * Every sentence here is about the records walk and none of them is about the
 * offer book: a quote needs no covenant, so the book's failure is one tab over
 * and its words stay there.
 *
 * The three things this side can be short of are three different sentences.
 * The count of quotes whose item this page could not read is the seller's
 * inventory minus our own gap, said out loud rather than silently shortening
 * the list. A walk that threw says the read did not finish — never that the
 * records came back damaged, which is a different thing that does not stop a
 * walk — and carries the retry, because that is a failure with a way forward.
 * Our own page cap is the third, and gets no retry: asking again stops in the
 * same place. Nothing quoted at all is none of those and is not a failure:
 * this rail is the seller's to opt into.
 */
function quotesPanel(view: StallView, handlers: StallHandlers): HTMLElement {
    const items = quotedItems(view);
    const unreadable = unreadableQuotes(view);
    const section = el('section', 'pay-sec');
    section.setAttribute('data-role', 'pay-section');
    // "Pay several" sits under the rail tabs, above the section's own head,
    // in the tabs' dress: a control that changes what every row below it
    // carries belongs above them, and only where there is a row to choose.
    // …and once more when a re-read took the last chosen item away: the
    // open strip is the one place the sentence can be said.
    // …and while anything is chosen, whatever this read reached: a walk
    // that threw can leave no row at all, and a choice that vanished with
    // the rows is the emptying `pruneSelection` refuses, done by the screen.
    if (
        items.length > 0 ||
        (view.selection?.size ?? 0) > 0 ||
        (view.selectionOpen === true && view.selectionDropped !== undefined)
    ) {
        section.append(selectionStrip(view, handlers));
    }
    section.append(el('h2', 'section-title', copy.PAY_SEC_TITLE));
    section.append(el('p', 'fine pay-lede', copy.PAY_SEC_LEDE));
    if (items.length > 0) {
        const rows = shelf('pay-items');
        for (const item of items) {
            rows.append(payRow(item, view, handlers));
        }
        section.append(rows);
    }
    if (unreadable > 0) {
        const note = el('p', 'fine', copy.quotedUnreadable(unreadable));
        note.setAttribute('data-role', 'pay-unreadable');
        section.append(note);
    }
    const withheld = withheldQuotes(view);
    if (withheld > 0) {
        const note = el('p', 'fine', copy.withheldQuotesLine(withheld));
        note.setAttribute('data-role', 'withheld-note');
        section.append(note, el('p', 'fine', copy.WITHHELD_WHY));
    }
    if (view.descriptionsFailed === true) {
        const note = el('p', 'fine', copy.QUOTES_FAILED);
        note.setAttribute('data-role', 'quotes-failed');
        section.append(note);
        section.append(retryControl(handlers));
    }
    if (view.descriptionsTruncated === true) {
        const note = el('p', 'fine', copy.QUOTES_TRUNCATED);
        note.setAttribute('data-role', 'quotes-truncated');
        section.append(note);
    }
    if (view.prices === undefined) {
        // The walk has not answered — a failure screen paints before its
        // facts land. "Nothing quoted" is a sentence about the seller and
        // cannot be said before their records were read.
        const reading = el('p', 'fine', copy.QUOTES_READING);
        reading.setAttribute('data-role', 'quotes-reading');
        section.append(reading);
    } else if (
        items.length === 0 &&
        unreadable === 0 &&
        view.descriptionsFailed !== true &&
        view.descriptionsTruncated !== true
    ) {
        // A stall whose only quote is withheld did not quote nothing.
        const quiet = el('p', 'mid-p', withheld > 0 ? copy.WITHHELD_ALL_QUOTES : copy.QUOTES_NONE);
        if (withheld === 0) {
            quiet.setAttribute('data-role', 'quotes-none');
        }
        section.append(quiet);
    }
    return section;
}

/**
 * What a quoted item is called on the two pay surfaces, and what is said
 * beside it.
 *
 * **The token's own name is the title, and the seller's words follow**
 * (owner, 2026-09-05). The reverse shipped for two days — the words as the
 * title, cut at a character count — and a seller who wrote a sentence rather
 * than a name got "paid strai" where a name should be. A name is short and
 * screened; a sentence is read, not glanced at.
 *
 * So the title is always the genesis name. The words come after it, whole on
 * the face and in the pay sheet, and on the row as one line that runs when it
 * is cut (`marqueeNode`). With no words there is no second line and the row
 * says the seller wrote nothing, rather than letting a token name read as a
 * description. The stream overlay keeps the genesis name too: its plate is
 * 216px of nowrap with an ellipsis, a cut no probe rule can see.
 */
export function quoteNaming(
    view: StallView,
    tokenId: string,
): { title: string; words?: string; note?: string } {
    // The token's own name titles every quote surface (owner, 2026-09-05):
    // a name is a name, short and screened, where the seller's words are a
    // sentence — and a sentence cut at forty characters read "paid strai".
    // The words follow, whole on the face and the sheet, one line with an
    // ellipsis on the row; nothing is cut mid-word anywhere.
    const title = tokenName(view.tokens, tokenId);
    const words = view.descriptions?.get(tokenId);
    if (words === undefined || words === '') {
        return { title, note: copy.QUOTE_NO_WORDS_LINE };
    }
    return { title, words };
}

/**
 * How old the seller's quote is, or **nothing at all**.
 *
 * A stall that sold out and never published the removal leaves Pay lit for
 * ever, and nothing else on these two surfaces lets a buyer price that. Stock
 * cannot say it — the item is off-chain and only the seller knows — so this
 * says the one thing the chain proves: when the record was written.
 *
 * A record this page cannot date gets no node, not a dash and not a height:
 * both callers ask for the node and mount it only if there is one, so an
 * undated quote is one line shorter rather than one line wrong.
 *
 * A relative age rather than the absolute date `formatTriedAt` would give,
 * because what a reader is judging is a length of time — "written three months
 * ago" prices the staleness by itself, where a date has first to be compared
 * against today, in whatever timezone the reader is in and on a stream overlay
 * nobody can ask.
 */
function quoteAgeNode(
    view: StallView,
    tokenId: string,
    tag: 'span' | 'p',
    className: string,
): HTMLElement | null {
    const age = recordAge(view.quoteTimes?.get(tokenId), Date.now());
    if (age === undefined) {
        return null;
    }
    const node = el(tag, className, copy.quotedAgo(age));
    node.setAttribute('data-role', 'quote-age');
    return node;
}

/**
 * One quoted item: the seller's figure and the way to pay it.
 *
 * No "from", no stock, no rate, no converted glance — every one of those
 * belongs to an Agora row, and a quote wearing them would read as the same
 * money. The chip says whose figure this is; nothing on the row says what it
 * is worth in anything else.
 */
function payRow(
    item: QuotedItem,
    view: StallView,
    handlers: StallHandlers,
): HTMLElement {
    const row = el('div', 'item item-quote');
    row.setAttribute('data-role', 'pay-row');
    const named = quoteNaming(view, item.tokenId);
    const minted = view.genesis?.get(item.tokenId);
    /*
     * One anatomy for both rails (round 8, owner 2026-09-15): icon · name
     * and its label line · figure · control — the listing row's grid, with
     * the Pay control where the listing has its caret. A `div` rather than
     * the listing head's `<button>`, because this head holds two controls:
     * the name opens the face and Pay opens the sheet in one press, and a
     * control nested in a button is markup no browser agrees about.
     */
    const head = el('div', 'item-head item-head-q');
    head.append(itemIcon(item.tokenId, named.title, undefined, ICON_ROW_SIZE, minted !== 'not-attributed'));
    const info = el('span', 'item-b');
    const openFace = marqueeNode(el('button', 'item-n item-open', named.title), 'name', item.tokenId);
    openFace.type = 'button';
    openFace.setAttribute('data-role', 'item-open');
    openFace.setAttribute('data-focus-key', `item-open:${item.tokenId}`);
    openFace.addEventListener('click', () => handlers.onOpenItem(item.tokenId, 'quotes'));
    info.append(openFace);
    // The label line: whose figure this is and the record's age — on the row
    // because Pay is, and a buyer decides here. Not the provenance chip: at
    // 11px uppercase it is ~178px wide, and the name column beside a figure
    // and a Pay pill is 112–148px on a phone (probe, 2026-09-15), so a chip
    // here spilled under the figure on every look. Both provenance sentences
    // live in the foot, where the card is the full width.
    const labels = el('span', 'item-labels');
    const rail = el('span', 'item-q rail-label', copy.ROW_LABEL_PAY);
    rail.setAttribute('data-role', 'rail-label');
    labels.append(rail);
    const age = quoteAgeNode(view, item.tokenId, 'span', 'pay-sub');
    if (age !== null) {
        labels.append(age);
    }
    info.append(labels);
    head.append(info);
    // The seller's figure, whole and in the unit they wrote, in one node under
    // one role: `seller-price` is a protected box, a contrast target and the
    // pay-screen audit's key, so its text is never split into figure and unit.
    // The Pay pill sits where the listing's 16px caret does, so the tier
    // ladder counts its width in price characters.
    // Three modes (2026-09-21): plain; `in` — the strip is open and this row
    // is in (or can join) the selection's unit, so Pay is NOT built and the
    // ladder drops the pill's characters; `apart` — another unit, Pay stays,
    // is named for what it does now, and the ladder counts THAT pill's
    // width (`PAY_APART_PILL_CHARS`): a wider control counted as the narrow
    // one is how the probe found the name crushed to 40px.
    const mode = selectionModeOf(view, item);
    if (mode === 'in') {
        head.classList.add('sel-in');
    }
    const figureText = quoteFigure(item.price);
    const tier = priceTier(
        figureText,
        false,
        paintedTheme(view).tierCeilings,
        mode === 'in' ? 0 : mode === 'apart' ? PAY_APART_PILL_CHARS : PAY_PILL_CHARS,
    );
    if (tier > 0) {
        head.setAttribute('data-price-tier', String(tier));
    }
    const price = el('span', 'item-p');
    const amount = el('span', 'item-a');
    const figure = el('span', 'item-x');
    figure.setAttribute('data-role', 'seller-price');
    rowFigure(amount, figure, figureText, tier, ROW_REFLOW_QUOTE_CHARS);
    amount.append(figure, lookMark('figure'));
    price.append(amount);
    head.append(price);
    if (mode !== 'in') {
        // Never built rather than hidden in selection mode (the window's
        // rule): a hidden control is still a control to a keyboard.
        const open = el('button', 'buy pay-btn', mode === 'apart' ? copy.PAY_OPEN_APART : copy.PAY_OPEN);
        open.type = 'button';
        open.setAttribute('data-role', 'pay-open');
        open.setAttribute('data-focus-key', `pay-open:${item.tokenId}`);
        const onOpenPay = handlers.onOpenPay;
        if (onOpenPay !== undefined) {
            open.addEventListener('click', () => onOpenPay(item.tokenId));
        }
        head.append(open);
    }
    row.append(head);
    // The foot, the quote's counterpart of the listing's pointer line: the
    // seller's words on one running line (the face and the sheet show them
    // whole), the note that they wrote none, and — never displaced by the
    // words — one of the two provenance sentences, the chip or the
    // borrowed-id warning, because a buyer decides on this row.
    const foot = el('div', 'item-foot');
    if (named.words !== undefined) {
        const under = marqueeNode(el('span', 'item-foot-words pay-words-line', named.words), 'words', item.tokenId);
        under.setAttribute('data-role', 'quote-words');
        foot.append(under);
    }
    if (named.note !== undefined) {
        const note = el('span', 'pay-sub', named.note);
        note.setAttribute('data-role', 'quote-no-words');
        foot.append(note);
    }
    // The seller's surcharge, on the row because a buyer decides here: the
    // figure in the head is the quote as written, and the sheet composes.
    const surcharge = quoteSurchargeNode(item.price, 'span', 'pay-sub quote-surcharge');
    if (surcharge !== null) {
        foot.append(surcharge);
    }
    if (minted === 'attributed') {
        // The positive half. Without it, silence meant either "this stall
        // minted it" or "this page could not tell", and the reader had no way
        // to know which — `unknown` is the one that still says nothing.
        const here = el('span', 'chip', copy.QUOTE_MINTED_CHIP);
        here.setAttribute('data-role', 'quote-minted');
        foot.append(here);
    }
    if (minted === 'not-attributed') {
        const borrowed = el('span', 'pay-sub', copy.QUOTE_NOT_MINTED_HERE);
        borrowed.setAttribute('data-role', 'quote-not-minted');
        foot.append(borrowed);
    }
    // The selection's own line, last in the foot: the stepper, the question
    // it may be asking, or the sentence that this row pays on its own.
    if (mode !== 'plain') {
        foot.append(selectionLineNode(view, item, mode, named.title, handlers));
    }
    if (foot.childElementCount > 0) {
        row.append(foot);
    }
    return row;
}

/**
 * The one line a Shop row may carry about the other rail.
 *
 * A sibling of the row's head button, never inside it: the head is a
 * `<button>` and a control nested in one is markup no browser agrees about.
 * It shows the other side and changes no route — the two figures stay on two
 * screens, and this only says the other one exists.
 */
function payPointer(
    tokenId: string,
    view: StallView,
    handlers: StallHandlers,
): HTMLElement | null {
    if (!quotedItems(view).some((item) => item.tokenId === tokenId)) {
        return null;
    }
    const pointer = el('button', 'pay-pointer');
    pointer.append(el('span', undefined, copy.PAY_POINTER), glyph('forward'));
    pointer.type = 'button';
    pointer.setAttribute('data-role', 'pay-pointer');
    pointer.setAttribute('data-focus-key', `pay-pointer:${tokenId}`);
    pointer.addEventListener('click', (event) => {
        // The row's head opens the listing; this is a control of its own.
        event.stopPropagation();
        handlers.onSwitchShopTab?.('quotes');
    });
    return pointer;
}

/** happy-dom has no scroller, so the call is a capability check, not a cast. */
function scrollSectionIntoView(node: Element | null): void {
    if (node === null) {
        return;
    }
    const scroll = (node as { scrollIntoView?: unknown }).scrollIntoView;
    if (typeof scroll === 'function') {
        (node as HTMLElement).scrollIntoView({ block: 'start' });
    }
}

/**
 * What a `?pay=` or `?item=` link that opened nothing has to say, under the
 * screen it landed on. At most one of the two is ever set: a well-formed
 * `?pay=` wins and the app does not carry `?item=` beside it.
 */
function appendLinkNote(body: HTMLElement, view: StallView): void {
    const note = linkNote(view);
    if (note !== null) {
        body.append(note);
    }
}

function linkNote(view: StallView): HTMLElement | null {
    return payHintNote(view) ?? itemHintNote(view);
}

/** What an `?item=` link says when it opened no face. */
export type ItemHintNote = 'unknown' | 'partial' | 'unread' | 'withheld' | 'several';

/**
 * What an `?item=` link comes to over the view as it stands: the one
 * listed token it names (`open`), a sentence (`note`), or nothing to say.
 *
 * Worked out from the book on screen and never stored (D-2026-11-22-04):
 * the app opens the face from it once, when the load answers, and every
 * paint asks it again for the note — so a live relist that puts the item
 * on the shelf takes "not listing" away, and a later whole read takes
 * "could not read" away, where a stored note stayed false under both.
 *
 * Resolved against `listingsInShopOrder` — the rows the face itself is
 * found in, withheld tokens out — by distinct TOKEN: two offers of one
 * token, the seller's and a stranger's gift, are one listing and one face.
 * Silent while any face is up (the link's or one the reader opened, or one
 * a live sell-out hid under an `item` overlay) and while the stall is still
 * opening — an address route opens as `unresolved`, so that test comes
 * first, or the answer over an opening frame would be "could not read". (No
 * opening screen paints the note today; the order is held on this function
 * by `an-item-link-is-answered-from-the-view-as-it-stands`.)
 */
export function itemHintAnswer(
    view: StallView,
): { open: string } | { note: ItemHintNote } | undefined {
    const hint = view.itemHint;
    const fetch = view.fetch;
    if (hint === undefined || view.overlay.kind === 'item' || fetch?.kind === 'opening') {
        return undefined;
    }
    const route = view.route.kind;
    if (route === 'unresolved' || route === 'unresolvable') {
        // No key, so no book was asked: our gap, never the seller's absence.
        return { note: 'unread' };
    }
    // The door and an unreadable link carry no book and are no stall.
    if (fetch === undefined) {
        return undefined;
    }
    const named = new Set(
        listingsInShopOrder(view)
            .map((listing) => listing.tokenId)
            .filter((tokenId) => tokenId.startsWith(hint)),
    );
    if (named.size === 1) {
        return { open: [...named][0]! };
    }
    if (named.size > 1) {
        return { note: 'several' };
    }
    if (withheldListings(view, hint) > 0) {
        return { note: 'withheld' };
    }
    if (fetch.kind === 'empty') {
        return { note: 'unknown' };
    }
    if (fetch.kind === 'offers') {
        return { note: (fetch.dropped ?? 0) > 0 ? 'partial' : 'unknown' };
    }
    return { note: 'unread' };
}

/**
 * An `?item=` link that opened no listing face. Its own sentences and its own
 * role: the quote rail's note says "does not quote", which is false of a
 * listing and was what every decoration's buy link printed until 2026-11-22.
 */
function itemHintNote(view: StallView): HTMLElement | null {
    const answer = itemHintAnswer(view);
    if (answer === undefined || !('note' in answer)) {
        return null;
    }
    const sentence: Record<ItemHintNote, string> = {
        unknown: copy.ITEM_HINT_UNKNOWN,
        partial: copy.ITEM_HINT_PARTIAL,
        unread: copy.ITEM_HINT_UNREAD,
        withheld: copy.ITEM_HINT_WITHHELD,
        several: copy.ITEM_HINT_SEVERAL,
    };
    const note = el('p', 'note', sentence[answer.note]);
    note.setAttribute('data-role', 'item-hint-note');
    return note;
}

function payHintNote(view: StallView): HTMLElement | null {
    if (view.payHintNote === undefined) {
        return null;
    }
    const note = el(
        'p',
        'note',
        view.payHintNote === 'unknown'
            ? copy.PAY_HINT_UNKNOWN
            : view.payHintNote === 'withheld'
              ? copy.PAY_HINT_WITHHELD
              : copy.PAY_HINT_UNREAD,
    );
    note.setAttribute('data-role', 'pay-hint-note');
    return note;
}

/**
 * Cards or more before the sort and the find box appear. Below this they are
 * chrome on a shop a glance already covers.
 */
const SHOP_TOOLS_MIN = 7;

/** The typed filter as it is matched, or undefined for "not filtering". */
function normalizedFilter(text: string | undefined): string | undefined {
    const trimmed = (text ?? '').trim().toLowerCase();
    return trimmed === '' ? undefined : trimmed;
}

/**
 * Matched on what the card shows — name and ticker — plus the token id, for
 * the visitor who pasted one. Case-blind substring; no pattern language, so
 * nothing typed can become a selector or a regex.
 */
function tokenMatchesFilter(
    tokens: StallView['tokens'],
    tokenId: string,
    filter: string,
): boolean {
    if (tokenId.toLowerCase().includes(filter)) {
        return true;
    }
    if (tokenName(tokens, tokenId).toLowerCase().includes(filter)) {
        return true;
    }
    const ticker = tokenTicker(tokens, tokenId);
    return ticker !== undefined && ticker.toLowerCase().includes(filter);
}

/**
 * The explicit orders. Price sorts by the figure the card shows — its
 * cheapest buyable `askedSats`, a number a covenant encodes — never by a rate
 * across tokens, which compares nothing a visitor sees. Cards that show no
 * figure (all rows unbuyable) sink to the end in either direction rather than
 * winning "cheapest" with a price that cannot be paid.
 */
function sortedListings(
    listings: TokenListing[],
    sort: Exclude<ShopSort, 'curated'>,
    tokens: StallView['tokens'],
): TokenListing[] {
    if (sort === 'name') {
        return [...listings].sort((a, b) =>
            tokenName(tokens, a.tokenId).localeCompare(tokenName(tokens, b.tokenId)),
        );
    }
    const keyOf = (listing: TokenListing): bigint | undefined => {
        const offer = cheapestOf(listing);
        return isUnbuyable(offer) ? undefined : offer.askedSats;
    };
    const flip = sort === 'price-desc' ? -1 : 1;
    return [...listings].sort((a, b) => {
        const ka = keyOf(a);
        const kb = keyOf(b);
        if (ka === undefined && kb === undefined) {
            return 0;
        }
        if (ka === undefined) {
            return 1;
        }
        if (kb === undefined) {
            return -1;
        }
        if (ka === kb) {
            return 0;
        }
        return ka < kb ? -flip : flip;
    });
}

/**
 * The find box and the sort, painted only over a big shop. Rebuilt on every
 * keystroke like everything else; the focus-key machinery keeps the caret's
 * field, and `restoreFocus` puts the caret back at the end of it.
 *
 * **Two fields and nothing else, on one row.** The sort wore a `<label>`
 * stacked above it, so the strip was 123px tall at 390px — a find box, a
 * word and a select on three lines, above the first card on the one screen
 * where the sign is already on a diet (§4). The select carries its label as
 * its accessible name instead, which is the find box's own pattern, and the
 * options say what each ordering is (copy's own note). The row never wraps:
 * the select keeps its width and the find box takes what is left, measured
 * at 159–204px on the three looks at 390px and capped at 420 for desk width.
 */
function shopTools(view: StallView, handlers: StallHandlers): HTMLElement {
    const wrap = el('div', 'shop-tools');
    wrap.setAttribute('data-role', 'shop-tools');
    const box = el('span', 'shop-find-box');
    box.append(glyph('search', 'shop-find-ic'));
    const find = el('input', 'paste-in shop-find');
    find.type = 'search';
    find.maxLength = 64;
    find.placeholder = copy.SHOP_FILTER_HINT;
    find.setAttribute('aria-label', copy.SHOP_FILTER_LABEL);
    find.value = view.shopFilter ?? '';
    find.setAttribute('data-role', 'shop-filter');
    find.setAttribute('data-focus-key', 'shop-filter');
    const onFilter = handlers.onChangeFilter;
    if (onFilter !== undefined) {
        find.addEventListener('input', () => onFilter(find.value));
    }
    box.append(find);
    wrap.append(box);
    const select = el('select', 'paste-in shop-sort');
    select.name = 'shop-sort';
    select.setAttribute('aria-label', copy.SHOP_SORT_LABEL);
    select.setAttribute('data-role', 'shop-sort');
    select.setAttribute('data-focus-key', 'shop-sort');
    const options: { value: ShopSort; label: string }[] = [
        { value: 'curated', label: copy.SHOP_SORT_CURATED },
        { value: 'price-asc', label: copy.SHOP_SORT_PRICE_ASC },
        { value: 'price-desc', label: copy.SHOP_SORT_PRICE_DESC },
        { value: 'name', label: copy.SHOP_SORT_NAME },
    ];
    const active: ShopSort = view.shopSort ?? 'curated';
    for (const option of options) {
        const opt = el('option', undefined, option.label);
        opt.value = option.value;
        if (option.value === active) {
            opt.selected = true;
        }
        select.append(opt);
    }
    const onSort = handlers.onChangeSort;
    if (onSort !== undefined) {
        select.addEventListener('change', () => {
            const picked = options.find((o) => o.value === select.value);
            if (picked !== undefined) {
                onSort(picked.value);
            }
        });
    }
    wrap.append(select);
    return wrap;
}

/**
 * The units this editor writes, and the only ones it reads back to a seller:
 * `QUOTE_UNITS`, whose order is the chain's own unit, then the one every rate
 * feed prices, then the shipped table. A code outside it is decoded, never
 * painted, and carried forward untouched.
 */
const EDITABLE_PRICE_CODES: readonly string[] = QUOTE_UNITS.map((u) => u.code);

/**
 * The exponent a unit is written at, from the editor's own frozen table.
 * **Never `fiatFractionDigits`**: that one is a display convention this app
 * may change on any deploy, and a published record whose meaning moved with
 * it would be a different price after an unrelated release.
 */
const editorExponent = (code: string): number => quoteUnitExponent(code) ?? 2;

/**
 * The margins this editor offers, and the reason for the steps: under 1% is
 * unpayable in practice once a feed's update cadence and its rounding are in
 * play, 2% covers the drift between a glance and a signature on an ordinary
 * day, and past 10% the quote is decorative. The **reader** takes any 1–100,
 * because a record is permanent and another app may write one.
 */
const TOLERANCE_PRESETS = [1, 2, 5, 10] as const;

/**
 * A labelled group inside a sheet: a heading over a control that is not one
 * `<input>` (a segmented picker, a run of chips). Real fields keep their
 * `<label>`; a `<label>` over a group of buttons names nothing a browser can
 * point at.
 */
function sheetGroup(title: string): HTMLElement {
    const wrap = el('div', 'f');
    wrap.append(el('div', 'lab', title));
    return wrap;
}

/**
 * A fold. The hex and the QR are both things a seller checks once — the bytes
 * before the first signature, the code only when the wallet is on another
 * device — and both were walls of the sheet before they were folds.
 *
 * `<details>` and nothing else: the layout probe opens every one before it
 * measures, so a folded protected box is still guarded (`publish-hex` is in
 * `PROTECTED`), and a fold is the one disclosure a keyboard reaches without
 * script.
 */
function sheetFold(role: string, title: string, body: HTMLElement, extra?: string): HTMLElement {
    const fold = el('details', extra === undefined ? 'fold' : `fold ${extra}`);
    fold.setAttribute('data-role', role);
    const summary = el('summary', 'fold-sum', title);
    // A real caret node: the summary's own marker is styled away, and a fold
    // with nothing saying it opens reads as a heading with nothing under it —
    // which is exactly how the owner read "More" on a phone.
    // A drawn glyph, not a character: the summary's `textContent` stays the
    // title, which the fold tests compare byte for byte.
    summary.append(glyph('chevron', 'fold-caret'));
    fold.append(summary);
    fold.append(body);
    return fold;
}

/**
 * The byte meter: the record's size against the shared ceiling, as a bar.
 *
 * The figure itself is said in words on the summary line beside it — one
 * count, from the encoder — so this is the glance and never a second number.
 * The fill is written through the CSSOM, the same channel `applyTheme` uses
 * for every `--s-*`: an inline `style` attribute would be refused outright by
 * `style-src 'self'`, and a class per percentage is a stylesheet of 101 rules.
 */
function sheetMeter(): { wrap: HTMLElement; set: (used: number, max: number) => void } {
    const wrap = el('div', 'meter');
    wrap.setAttribute('aria-hidden', 'true');
    const fill = el('i', 'meter-i');
    wrap.append(fill);
    return {
        wrap,
        set: (used, max) => {
            const pct = max <= 0 ? 0 : Math.max(0, Math.min(100, (used / max) * 100));
            fill.style.setProperty('--meter-fill', `${pct.toFixed(1)}%`);
            wrap.setAttribute('data-over', used > max ? 'true' : 'false');
        },
    };
}

/**
 * A figure for the summary line, and **only** for a unit this editor writes.
 *
 * A carried price in some other code is void on screen and never on the wire
 * (`a-price-not-in-usd-or-xec-is-void-and-silent`): painting a figure this
 * sheet cannot change would offer a seller an edit that is not there. The
 * field is still named, because the record still carries it — the summary
 * says what is being signed, and "quote" with no figure is the honest half.
 */
function sayPrice(price: TokenPrice): string | undefined {
    return (EDITABLE_PRICE_CODES as readonly string[]).includes(price.code)
        ? `${formatPriceFigure(price)} ${price.code.toUpperCase()}`
        : undefined;
}

/**
 * The token descriptions sheet: one token's own record — words, shelf, quote.
 *
 * **Its own sheet because it is its own record.** `STLD` is a document about
 * one token and `STL1` is the stall's; describing three tokens costs three
 * fees, and a seller who reads one publish control as covering both learns
 * that the expensive way. One entry point still: a control per offer row would
 * put a second publish button beside every buy control, for every visitor, on
 * a page that cannot know which of them is the seller.
 */
/**
 * Every token this stall may write a record about: what it lists, what the
 * seller has already described or quoted — and whatever they paste into the
 * describe sheet, which joins in the sheet itself. The raw book, not
 * `offersOf`: a withheld token stays in the set so a record the seller
 * already published on it — words, shelf, removal — stays reachable; only its
 * price field is refused. The set used to be the shop's alone, so a listing
 * that sold out took its own record out of reach. Never a holdings read: the
 * sheet is visible to any visitor.
 */
export function describableTokenIds(view: StallView): string[] {
    const listed = (view.fetch?.kind === 'offers' ? view.fetch.offers : []).map((o) => o.tokenId);
    return [
        ...new Set([
            ...listed,
            ...(view.descriptions?.keys() ?? []),
            ...(view.prices?.keys() ?? []),
            // Tokens whose mint baton the stall's wallet holds: the seller's
            // own product, read from the same utxo answer as the decorations
            // (owner's call, 2026-09-05 — a fresh token had no way in but
            // its id, pasted by hand).
            ...(view.mintedHere ?? []),
        ]),
    ];
}

function describeSheet(view: StallView, handlers: StallHandlers): HTMLElement {
    const wrap = el('div', 'sheet');
    wrap.setAttribute('data-role', 'describe');
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-modal', 'true');
    wrap.setAttribute('aria-label', copy.DESC_TITLE);
    wrap.append(sheetHead(copy.DESC_TITLE, copy.DESC_SUB, handlers));
    // Everything the record can carry beyond words and a figure folds under
    // "More" after the sign controls: the shelf, the tolerance, the way in
    // for a pasted token id, the meter, removal, the bytes and the phone QR.
    const more = el('div', 'sheet-more');
    more.append(roled(el('p', 'fine', copy.DESC_LEDE), 'describe-lede'));

    const address = view.address;
    if (address === undefined || address === '') {
        wrap.append(el('p', 'ctx', copy.PUBLISH_UNAVAILABLE));
        return wrap;
    }

    const tokenIds = describableTokenIds(view);
    const listed = new Set((view.fetch?.kind === 'offers' ? view.fetch.offers : []).map((o) => o.tokenId));
    /**
     * Genesis facts and attributions this sheet asked for itself, held in its
     * own closure. A lookup answered by a repaint would take a half-written
     * record with it — `renderStall` opens with `replaceChildren()` — so the
     * handler answers and the sheet refreshes itself in place.
     */
    const known: SessionTokenCache = new Map(view.tokens);
    const learned = new Map<string, GenesisAttribution>();
    const asked = new Set<string>();
    const attributionOf = (tokenId: string): GenesisAttribution =>
        learned.get(tokenId) ?? view.genesis?.get(tokenId) ?? 'unknown';

    const pick = el('div', 'paste');
    const tokenLabel = el('label', 'paste-label', copy.DESC_TOKEN_LABEL);
    const picker = el('select', 'paste-in');
    picker.name = 'describe-token';
    picker.setAttribute('data-role', 'describe-token');
    picker.setAttribute('data-focus-key', 'describe-token');
    const addOption = (id: string): void => {
        if ([...picker.options].some((option) => option.value === id)) {
            return;
        }
        // Screened like every other genesis string: this label is a minter's
        // free text in a control the seller reads before signing.
        const option = el('option', '', pickerLabel(known, id));
        option.value = id;
        picker.append(option);
    };
    for (const id of tokenIds) {
        addOption(id);
    }
    // The launcher may name a token — the row a seller pressed. An id the
    // picker does not hold is simply not selected.
    const preselect = view.overlay.kind === 'describe' ? view.overlay.tokenId : undefined;
    if (preselect !== undefined && tokenIds.includes(preselect)) {
        picker.value = preselect;
    }
    tokenLabel.append(picker);
    pick.append(tokenLabel);

    // Nothing listed, described or quoted. A note now, never an early return:
    // the paste field below it is the way in, and returning here is what put a
    // seller with one unlisted token in front of a dead end.
    const noTokens = el('p', 'fine', copy.DESC_NO_TOKENS);
    noTokens.setAttribute('data-role', 'describe-no-tokens');
    pick.append(noTokens);

    /*
     * The way in for a token this stall neither lists nor has written about.
     * The seller reads the id off their own wallet; nothing here enumerates
     * what the address holds, because the sheet is visible to any visitor and
     * a holdings walk is round trips any of them could start.
     */
    const pasteLabel = el('label', 'paste-label', copy.DESC_PASTE_LABEL);
    const pasteField = el('input', 'paste-in');
    pasteField.type = 'text';
    pasteField.name = 'describe-paste';
    pasteField.autocomplete = 'off';
    pasteField.spellcheck = false;
    pasteField.maxLength = 64;
    pasteField.setAttribute('data-role', 'describe-paste');
    pasteField.setAttribute('data-focus-key', 'describe-paste');
    pasteLabel.append(pasteField);
    const pasteAdd = el('button', 'mini another');
    glyphLabel(pasteAdd, 'plus', copy.DESC_PASTE_ADD);
    pasteAdd.type = 'button';
    pasteAdd.setAttribute('data-role', 'describe-paste-add');
    pasteAdd.setAttribute('data-focus-key', 'describe-paste-add');
    const pasteWhy = el('p', 'ctx', '');
    pasteWhy.hidden = true;
    pasteWhy.setAttribute('data-role', 'describe-paste-why');
    // The way in for a token this stall minted but never listed stands beside
    // the picker, never under a fold: it was under "More" for a day and a
    // seller with a fresh token could not find it.
    pick.append(pasteLabel, pasteAdd, pasteWhy);
    wrap.append(pick);

    const form = el('form', 'paste');

    const textLabel = el('label', 'paste-label', copy.DESC_TEXT_LABEL);
    const field = el('textarea', 'paste-in');
    field.name = 'describe-text';
    field.rows = 3;
    field.setAttribute('data-role', 'describe-text');
    field.setAttribute('data-focus-key', 'describe-text');
    field.setAttribute('autocapitalize', 'sentences');
    textLabel.append(field);
    form.append(textLabel);

    // The shelf (STLD tag 0x01): one more field in the same record. maxLength
    // counts characters and is only first aid; the byte cap and the shared
    // budget are the encoder's, and the one meter below shows the record.
    //
    // A free field with a datalist, never a closed select: the
    // heading is the seller's own words, and a list of the ones they already
    // used is a suggestion, not a vocabulary.
    const shelfLabel = el('label', 'paste-label', copy.DESC_SHELF_LABEL);
    const shelfField = el('input', 'paste-in');
    shelfField.type = 'text';
    shelfField.name = 'describe-shelf';
    shelfField.maxLength = 32;
    shelfField.autocomplete = 'off';
    shelfField.spellcheck = false;
    shelfField.setAttribute('data-role', 'describe-shelf');
    shelfField.setAttribute('data-focus-key', 'describe-shelf');
    const shelvesKnown = [...new Set([...(view.shelves?.values() ?? [])])].sort();
    if (shelvesKnown.length > 0) {
        const list = el('datalist');
        list.id = 'stall-shelves';
        list.setAttribute('data-role', 'describe-shelf-list');
        for (const name of shelvesKnown) {
            const option = el('option');
            option.value = name;
            list.append(option);
        }
        shelfField.setAttribute('list', list.id);
        shelfLabel.append(list);
    }
    shelfLabel.append(shelfField);
    more.append(shelfLabel);

    /*
     * The quote (STLD tag 0x02): what the seller asks for one whole token.
     *
     * Two units, and no more. `usd` is what most sellers think in; `xec` is
     * the chain's own unit, and it is the only figure that does not go stale
     * behind a printed QR. Both at two decimal places, which is what the
     * record's exponent byte carries — never `fiatFractionDigits`, a display
     * table this app may change on any deploy.
     *
     * Offered only for a fungible token (`isPriceable`), because the figure is
     * per whole token and because a permanent record must not be written about
     * a row whose kind this page could not read.
     */
    const priceWrap = el('div', 'desc-price');
    priceWrap.setAttribute('data-role', 'describe-price-field');
    const priceAmountLabel = el('label', 'paste-label', copy.DESC_PRICE_LABEL);
    const priceAmount = el('input', 'paste-in');
    priceAmount.type = 'text';
    priceAmount.name = 'describe-price';
    priceAmount.inputMode = 'decimal';
    priceAmount.autocomplete = 'off';
    priceAmount.spellcheck = false;
    priceAmount.maxLength = 24;
    priceAmount.setAttribute('data-role', 'describe-price');
    priceAmount.setAttribute('data-focus-key', 'describe-price');
    priceAmountLabel.append(priceAmount);
    /*
     * The unit as a list, because a list is what it is now.
     *
     * It was a two-way segment while there were two units, and a segment is
     * right for a choice that is always visible. `QUOTE_UNITS` is the shipped
     * table, so the control is a `<select>`: the chain's own unit first, the
     * unit every rate feed prices second, and the rest after them. Nothing
     * below those two is ranked or recommended here or anywhere else — the
     * seller writing the record is the one who knows what their customers
     * think in, and the record is theirs.
     *
     * The option text carries the code and the currency's own name, never a
     * glyph alone: "$" is shared by several of these and reads aloud as
     * nothing.
     */
    const priceUnit = sheetGroup(copy.DESC_PRICE_CODE_LABEL);
    priceUnit.setAttribute('data-role', 'describe-price-code');
    const unitSeg = el('select', 'paste-in');
    unitSeg.setAttribute('aria-label', copy.DESC_PRICE_CODE_LABEL);
    unitSeg.setAttribute('data-role', 'describe-unit');
    unitSeg.setAttribute('data-focus-key', 'describe-unit');
    /*
     * The list opens on USD, which is NOT its first option.
     *
     * `QUOTE_UNITS` puts the chain's own unit first, and a `<select>` shows
     * the current value rather than the head of its list — so the order the
     * owner asked for costs nothing here. The default is a separate question
     * from the order and it does not move: a seller who types a figure
     * without touching this control publishes what they published before,
     * and a default that changed under them would sign a permanent record in
     * a unit they never chose.
     */
    let priceCode: string = DEFAULT_FIAT_CODE;
    const paintUnits = (): void => {
        (unitSeg as HTMLSelectElement).value = priceCode;
    };
    for (const unit of QUOTE_UNITS) {
        const option = el('option', undefined, copy.priceUnitLabel(unit.code));
        (option as HTMLOptionElement).value = unit.code;
        option.setAttribute('data-code', unit.code);
        unitSeg.append(option);
    }
    unitSeg.addEventListener('change', () => {
        const picked = (unitSeg as HTMLSelectElement).value;
        if (!isQuoteUnit(picked)) {
            return;
        }
        priceCode = picked;
        refresh();
    });
    priceUnit.append(unitSeg);
    priceWrap.append(priceAmountLabel, priceUnit);
    form.append(priceWrap);
    const priceLede = roled(el('p', 'fine', copy.DESC_PRICE_LEDE), 'describe-price-lede');
    form.append(priceLede);
    /*
     * The surcharge (STLD tag 0x04, 2026-09-21): a whole percent, 1–100,
     * added on top of the quote when a buyer pays. The pay sheet composes
     * it (`satsWithSurcharge`) and every quote surface prints it as the
     * seller's record — which is why the byte is on the quote and not on
     * the stall (D5: paper, the stream and the wall have no "not read"
     * state). On every unit: an XEC quote composes a figure too.
     *
     * Above the fold and named on the "Publishes:" line, because it is
     * PREFILLED: `view.rememberedSurcharge` is what this browser last handed
     * to a wallet on this stall (`saved.ts`, §2's second named exception),
     * read only into an empty field — a published byte always wins — and
     * said so in the note until the seller touches the field. The
     * 2026-09-07 lesson was a byte pressed under a closed fold; a prefilled
     * field a seller reads before signing is not that.
     */
    const surchargeWrap = el('div', 'desc-surcharge');
    surchargeWrap.setAttribute('data-role', 'describe-surcharge-field');
    const surchargeLabel = el('label', 'paste-label', copy.DESC_SURCHARGE_LABEL);
    const surchargeField = el('input', 'paste-in');
    surchargeField.type = 'text';
    surchargeField.name = 'describe-surcharge';
    surchargeField.inputMode = 'numeric';
    surchargeField.autocomplete = 'off';
    surchargeField.spellcheck = false;
    surchargeField.maxLength = 3;
    surchargeField.placeholder = copy.DESC_SURCHARGE_PLACEHOLDER;
    surchargeField.setAttribute('data-role', 'describe-surcharge');
    surchargeField.setAttribute('data-focus-key', 'describe-surcharge');
    surchargeLabel.append(surchargeField);
    surchargeWrap.append(surchargeLabel);
    const surchargeNote = el('p', 'fine', copy.DESC_SURCHARGE_HINT);
    surchargeNote.setAttribute('data-role', 'describe-surcharge-note');
    surchargeWrap.append(surchargeNote);
    form.append(surchargeWrap);
    /** Whether the field's value came from this browser's memory rather than the record or the seller. */
    let surchargePrefilled = false;
    let surchargeTouched = false;
    surchargeField.addEventListener('input', () => {
        surchargeTouched = true;
        refresh();
    });
    /** What a press of a sign control remembers: the record's byte, or that it carried none. */
    let signedSurcharge: RememberedSurcharge | undefined;
    /**
     * What the NEXT token on this sheet opens with. `view.rememberedSurcharge`
     * is a paint-time snapshot and this sheet holds the live paint, so a
     * press updates the closure too — or quoting three tokens in one sitting
     * would prefill none of them (critic, 2026-09-21).
     */
    let rememberedNow: RememberedSurcharge | undefined = view.rememberedSurcharge;
    /*
     * The tolerance (STLD tag 0x03): the shortfall this seller accepts on a
     * quote that needs a rate. Presets only, because <1% is unpayable in
     * practice and >10% makes the quote decorative — but the reader takes any
     * 1–100, since a record is permanent and another app may write one.
     *
     * Hidden under an XEC quote: no rate is involved in one, so there is no
     * drift for a margin to cover. A record that already carries a byte beside
     * an XEC quote keeps it — this sheet simply never adds one.
     */
    const toleranceGroup = sheetGroup(copy.DESC_TOLERANCE_LABEL);
    toleranceGroup.setAttribute('data-role', 'describe-tolerance');
    const toleranceSeg = el('div', 'seg');
    toleranceSeg.setAttribute('role', 'group');
    toleranceSeg.setAttribute('aria-label', copy.DESC_TOLERANCE_LABEL);
    const toleranceButtons: HTMLButtonElement[] = [];
    /**
     * What the sheet will write, and how it got there.
     *
     * `pressed` is the seller's own choice on this screen, and **nothing is
     * pressed until they press it** — a typed figure alone carries no byte.
     * 2% was pressed by default onto a new quote for three days, from under
     * the closed "More" fold: a byte nobody chose on a permanent record
     * (owner, 2026-09-07). A carried price is the same rule from the other
     * side: an untouched one is restated verbatim, byte or no byte. The
     * initial value here is the one `refresh()` recomputes on every paint
     * while the seller has not touched the segment; `loadToken` resets it.
     */
    let tolerancePressed: number | undefined;
    let toleranceTouched = false;
    const paintTolerance = (): void => {
        for (const button of toleranceButtons) {
            button.setAttribute(
                'aria-pressed',
                Number(button.getAttribute('data-pct')) === tolerancePressed
                    ? 'true'
                    : 'false',
            );
        }
    };
    for (const pct of TOLERANCE_PRESETS) {
        const button = el('button', 'seg-b', copy.tolerancePreset(pct));
        button.type = 'button';
        button.setAttribute('data-pct', String(pct));
        button.setAttribute('data-role', `describe-tolerance-${pct}`);
        button.setAttribute('data-focus-key', `describe-tolerance-${pct}`);
        button.addEventListener('click', () => {
            tolerancePressed = pct;
            toleranceTouched = true;
            paintTolerance();
            refresh();
        });
        toleranceButtons.push(button);
        toleranceSeg.append(button);
    }
    toleranceGroup.append(toleranceSeg);
    const toleranceNote = el('p', 'fine', copy.DESC_TOLERANCE_HINT);
    toleranceNote.setAttribute('data-role', 'describe-tolerance-note');
    toleranceGroup.append(toleranceNote);
    more.append(toleranceGroup);
    /*
     * The two rails, and the sentence that they are not one thing. Nothing
     * links them: the covenant asks what it asks, and this figure is what the
     * seller wrote.
     */
    const twoPrices = el('p', 'fine', copy.DESC_TWO_PRICES);
    twoPrices.setAttribute('data-role', 'describe-two-prices');
    form.append(twoPrices);
    const priceWhy = el('p', 'fine', copy.DESC_PRICE_NOT_PRICEABLE);
    priceWhy.setAttribute('data-role', 'describe-price-why');
    priceWhy.hidden = true;
    form.append(priceWhy);
    /*
     * Three warnings, and not one of them blocks a publish.
     *
     * A genesis this page could not read is **our** gap; a token listed here
     * as well is a choice the seller is allowed to make; a figure with no
     * words is a record that will paint under a token's name. Each is a thing
     * the seller has a right to know before signing and none is a thing this
     * app may decide for them. The one refusal is above: a **new** quote on a
     * token another wallet minted.
     */
    const warnUnattributed = el('p', 'fine', copy.DESC_QUOTE_UNATTRIBUTED);
    warnUnattributed.setAttribute('data-role', 'describe-warn-unattributed');
    warnUnattributed.hidden = true;
    const warnListed = el('p', 'fine', copy.DESC_QUOTE_LISTED_TOO);
    warnListed.setAttribute('data-role', 'describe-warn-listed');
    warnListed.hidden = true;
    const warnNoWords = el('p', 'fine', copy.DESC_QUOTE_NO_WORDS);
    warnNoWords.setAttribute('data-role', 'describe-warn-no-words');
    // Not a warning: the one line that says what an emptied price field does.
    const priceCleared = el('p', 'fine');
    priceCleared.textContent = copy.DESC_PRICE_CLEARED;
    priceCleared.setAttribute('data-role', 'describe-price-cleared');
    priceCleared.hidden = true;
    warnNoWords.hidden = true;
    form.append(warnUnattributed, warnListed, warnNoWords, priceCleared);
    /*
     * The seller's own figure, read back from the record they signed — its own
     * role, never `fiat`. That node is a conversion of the covenant's asked
     * amount; this is a number the seller wrote, and nothing on this page
     * converts it (CLAUDE §8).
     */
    const sellerPriceLine = el('p', 'fine', '');
    sellerPriceLine.setAttribute('data-role', 'seller-price');
    sellerPriceLine.hidden = true;
    form.append(sellerPriceLine);
    // The published surcharge, read back beside the price it rides — the
    // record's own words, under the role every quote surface uses.
    const surchargeLine = el('p', 'fine', '');
    surchargeLine.setAttribute('data-role', 'quote-surcharge');
    surchargeLine.hidden = true;
    form.append(surchargeLine);

    const meter = sheetMeter();
    more.append(meter.wrap);
    const counter = el('p', 'pub', '');
    counter.setAttribute('data-role', 'describe-summary');
    form.append(counter);

    const err = el('p', 'ctx', '');
    err.hidden = true;
    err.setAttribute('data-role', 'describe-invalid');
    form.append(err);

    const clearLede = el('p', 'fine', copy.DESC_CLEAR_ALL_LEDE);
    clearLede.setAttribute('data-role', 'describe-clear-lede');
    clearLede.hidden = true;
    form.append(clearLede);

    // Removal is a mode of this sheet, not a second pair of links under it:
    // the same meter, the same summary and the same two sign controls swap to
    // the removal record, so what is on screen is the record being signed.
    const warn = el('p', 'warn', copy.DESC_REMOVE_LEDE);
    warn.setAttribute('data-role', 'describe-remove-warn');
    warn.hidden = true;
    form.append(warn);

    wrap.append(form);

    // The one condition that decides whether this publish lands at all, and
    // the failure is silent — a record signed by any other wallet is never
    // this stall's. So it stands directly above the controls, never under a
    // fold below them (owner, 2026-09-07).
    const mustSign = el('p', 'fine', copy.PUBLISH_MUST_SIGN);
    mustSign.setAttribute('data-role', 'describe-must-sign');
    wrap.append(mustSign);

    const acts = el('div', 'acts');
    const web = el('a', 'buy', copy.PUBLISH_OPEN_CASHTAB);
    web.setAttribute('data-role', 'describe-cashtab');
    web.setAttribute('data-focus-key', 'describe-cashtab');
    const app = el('a', 'mini another', copy.PUBLISH_OPEN_PAY);
    app.setAttribute('data-role', 'describe-pay');
    app.setAttribute('data-focus-key', 'describe-pay');
    for (const link of [web, app]) {
        link.rel = 'noopener noreferrer';
        link.target = '_blank';
        // The press is the one moment this page sees of a publish: what the
        // record carried is what the next quote on this stall opens with.
        // A middle-click follows the link too, so `auxclick` counts — for
        // the middle button ALONE: a right-click opens a menu and hands
        // nothing to a wallet.
        const handedToWallet = (): void => {
            if (signedSurcharge !== undefined) {
                rememberedNow = signedSurcharge;
                handlers.onRememberSurcharge?.(signedSurcharge);
            }
        };
        link.addEventListener('click', handedToWallet);
        link.addEventListener('auxclick', (event) => {
            if (event.button === 1) {
                handedToWallet();
            }
        });
    }
    acts.append(web, app);
    // Never inside the fold: a phone reaches its wallet by this link.
    wrap.append(acts);

    // The road to this item's tag, shown only over a published quote the
    // form restates verbatim: the poster replaces this sheet, so the link is
    // offered only when nothing typed would be lost, and closing the poster
    // comes back here on the same token. Compared as the record — the hex
    // this sheet would sign against the hex the published record encodes to
    // — never as the controls: a preset pressed onto the value the record
    // already carries is not an edit.
    const tagOpen = el('button', 'mini another link-mute', copy.DESC_TAG_OPEN);
    tagOpen.type = 'button';
    tagOpen.setAttribute('data-role', 'describe-tag');
    tagOpen.setAttribute('data-focus-key', 'describe-tag');
    tagOpen.hidden = true;
    const openTag = handlers.onOpenPoster;
    if (openTag !== undefined) {
        tagOpen.addEventListener('click', () => {
            openTag('tag', picker.value, 'describe');
        });
    }
    wrap.append(tagOpen);

    const removeToggle = el('button', 'mini another link-mute', copy.DESC_REMOVE_OPEN);
    removeToggle.type = 'button';
    removeToggle.setAttribute('data-role', 'describe-remove');
    removeToggle.setAttribute('data-focus-key', 'describe-remove');
    more.append(removeToggle);

    // Cashtab previews an unknown LOKAD as raw hex, so this sheet is the only
    // place an `STLD` record is legible before it is signed — the same reason
    // the stall's own record says it, and the same sentence.
    more.append(roled(el('p', 'fine', copy.PUBLISH_WALLET_SHOWS_HEX), 'describe-wallet-hex'));
    const bytes = el('p', 'fine publish-hex', '');
    bytes.setAttribute('data-role', 'describe-hex');
    const hexFold = sheetFold('describe-hex-fold', copy.RECORD_BYTES_FOLD, bytes);
    more.append(hexFold);

    const qrBox = el('div', 'publish-qr');
    qrBox.setAttribute('data-role', 'describe-qr');
    qrBox.hidden = true;
    more.append(
        sheetFold('describe-qr-fold', copy.SCAN_WITH_PHONE_FOLD, qrBox, 'sheet-qr-fold'),
    );
    wrap.append(sheetFold('describe-more', copy.SHEET_MORE, more));

    /** Removal mode: the same controls, aimed at the removal record. */
    let removing = false;

    const refresh = (): void => {
        const tokenId = picker.value;
        const text = field.value;
        const shelf = shelfField.value;
        const used = descriptionBytes(text);

        /*
         * The picker's labels follow what this sheet has learned.
         *
         * An option is built when the sheet is, which is before `askAbout`
         * has answered — so a token whose genesis facts the load never read
         * is labelled with its own 64-character id. The name arrives moments
         * later and `addOption` refuses to touch a value it already holds, so
         * the id stood there for the life of the sheet while the same answer
         * painted the provenance line two fields down (measured on a live
         * stall, 2026-09-23). Screened like every other genesis string, and
         * written only when it changed: a `<select>` a seller is holding open
         * must not be rebuilt under them.
         */
        for (const option of picker.options) {
            const label = pickerLabel(known, option.value);
            if (option.textContent !== label) {
                option.textContent = label;
            }
        }

        // Nothing to write a record about yet. The picker and its note stay;
        // the record itself has no subject, so it is not on screen.
        const noToken = tokenId === '';
        noTokens.hidden = !noToken;
        tokenLabel.hidden = noToken;
        form.hidden = noToken;

        // Per whole token, and only for a fungible one: no field at all
        // otherwise, with the line saying why in its place.
        const priceable = isPriceable(tokenId, known.get(tokenId));
        const attribution = attributionOf(tokenId);
        /*
         * The one refusal on this sheet. A quote on a token another wallet
         * minted borrows that token's id, its picture and whatever it stands
         * for off-chain, so the field goes and the reason takes its place —
         * the shape `priceWhy` already had for a token that is not fungible.
         * Words and shelf stay editable: those are the seller's own sentences
         * about a row they are selling, and nothing is borrowed by writing one.
         */
        const notOurs = attribution === 'not-attributed';
        // A withheld token keeps its words, shelf and removal road — a
        // published record is permanent — and loses only the quote, which
        // this page would never show.
        const withheld = isWithheldToken(tokenId, known.get(tokenId));
        const quotable = priceable && !notOurs && !withheld;
        priceWrap.hidden = !quotable;
        priceLede.hidden = !quotable;
        priceWhy.hidden = quotable;
        // Two prices exist only when this sheet can write one and the shop
        // shows the other.
        twoPrices.hidden = !quotable || !listed.has(tokenId);
        // Most fundamental first: a token whose kind this page never read is
        // not a token it may write a per-whole-token figure about at all.
        priceWhy.textContent = withheld
            ? copy.DESC_QUOTE_WITHHELD
            : priceable
              ? copy.DESC_QUOTE_NOT_YOURS
              : copy.DESC_PRICE_NOT_PRICEABLE;

        const published = view.prices?.get(tokenId);
        // Whether the field on screen can express what the chain already says.
        const editable =
            quotable &&
            published !== undefined &&
            (EDITABLE_PRICE_CODES as readonly string[]).includes(published.code);
        /*
         * A published price this field cannot express is carried forward
         * untouched, not dropped — whichever reason it cannot: a unit this
         * editor does not write, or a token `isPriceable` refuses because its
         * genesis read failed, which is our gap and not a fact about the
         * seller. A publish restates the whole document, so erasing a field
         * this app merely could not show would destroy a permanent record as a
         * side effect of fixing a typo. The seller's own figure, once typed,
         * wins over it — so there is no record this sheet can reach but never
         * change.
         */
        const carriedPrice = editable ? undefined : published;
        const figure = quotable ? priceAmount.value.trim() : '';
        const typedPrice =
            figure === ''
                ? undefined
                : parsePriceFigure(figure, priceCode, editorExponent(priceCode));
        const priceRefused = figure !== '' && typedPrice === undefined;
        /*
         * The surcharge the record will carry: the field, read as a whole
         * percent or nothing. Hidden — and the record's own byte restated
         * verbatim — over a price this sheet only carries forward, the
         * tolerance's rule; shown on every unit otherwise.
         */
        const surchargeEditable = quotable && carriedPrice === undefined;
        const surchargeText = surchargeEditable ? surchargeField.value.trim() : '';
        const typedSurcharge = surchargeText === '' ? undefined : parseSurchargePct(surchargeText);
        const surchargeRefused = surchargeText !== '' && typedSurcharge === undefined;
        surchargeWrap.hidden = !surchargeEditable;
        // The prefilled sentence first — the one a seller must read before
        // signing — then the no-price sentence for a percent they typed
        // themselves, then the hint.
        surchargeNote.textContent =
            surchargePrefilled && !surchargeTouched && typedSurcharge !== undefined
                ? copy.descSurchargePrefilled(typedSurcharge)
                : typedSurcharge !== undefined && typedPrice === undefined
                  ? copy.DESC_SURCHARGE_NO_PRICE
                  : copy.DESC_SURCHARGE_HINT;
        /*
         * Which margin the record carries, and the whole rule in one place:
         * a **typed** figure takes the pressed preset and **none by default**,
         * a preset **pressed over a carried price** republishes that price
         * with the byte, and an **untouched carried price is restated
         * verbatim**, byte or no byte. The encoder writes what it is handed
         * and invents nothing.
         *
         * The carried value is offered back only when a preset can say it. One
         * this sheet cannot express is shown disabled and carried forward
         * untouched — a publish restates the whole document, so a sheet that
         * dropped a field it merely could not edit would destroy a permanent
         * record as a side effect of fixing a typo (the name sheet's
         * `STL1` `0x04` fiat-hint rule — not `STLD`'s `0x04`, the surcharge).
         */
        const carriedTolerance = published?.tolerancePct;
        const carriedIsPreset =
            carriedTolerance !== undefined &&
            (TOLERANCE_PRESETS as readonly number[]).includes(carriedTolerance);
        // Hidden under an XEC quote (no rate, no drift) and over a price this
        // sheet is only carrying forward: pressing a margin onto a record it
        // cannot otherwise edit would be an edit disguised as a restatement.
        const toleranceEditable =
            quotable && priceCode !== XEC_PRICE_CODE && carriedPrice === undefined;
        toleranceGroup.hidden = !toleranceEditable;
        for (const button of toleranceButtons) {
            button.disabled = removing || (carriedTolerance !== undefined && !carriedIsPreset);
        }
        if (!toleranceTouched) {
            // A carried preset is offered back; anything else — a value no
            // preset can say, a quote with no byte, no quote at all — presses
            // nothing. There is no default.
            tolerancePressed = carriedIsPreset ? carriedTolerance : undefined;
            paintTolerance();
        }
        toleranceNote.textContent =
            carriedTolerance !== undefined && !carriedIsPreset
                ? copy.DESC_TOLERANCE_FIXED
                : tolerancePressed === undefined
                  ? copy.DESC_TOLERANCE_NONE
                  : copy.DESC_TOLERANCE_HINT;
        /*
         * The margin the record will carry. An XEC quote takes only what the
         * record already had; a USD one takes what is pressed, falling back to
         * the carried byte so an untouched record is restated verbatim.
         */
        const tolerancePct =
            priceCode === XEC_PRICE_CODE
                ? carriedTolerance
                : (tolerancePressed ?? carriedTolerance);
        const typedWithMargin =
            typedPrice === undefined
                ? undefined
                : {
                      ...typedPrice,
                      ...(tolerancePct === undefined ? {} : { tolerancePct }),
                      ...(typedSurcharge === undefined ? {} : { surchargePct: typedSurcharge }),
                  };
        const price = typedWithMargin ?? carriedPrice;

        /*
         * The three warnings, each shown where it is true and none of them
         * blocking. The unattributed one rides the field's presence — there is
         * nothing to warn about on a row that takes no quote at all — and the
         * other two ride the quote itself.
         */
        warnUnattributed.hidden = noToken || !quotable || attribution !== 'unknown';
        warnListed.hidden = noToken || price === undefined || !listed.has(tokenId);
        warnNoWords.hidden = noToken || price === undefined || text !== '';

        // Read back what the chain says, in the unit it says it — never a
        // conversion, and never for a code this editor could not have written.
        sellerPriceLine.hidden = !editable;
        sellerPriceLine.textContent =
            published === undefined || !editable
                ? ''
                : copy.sellerPrice(formatPriceFigure(published), published.code.toUpperCase());
        const publishedSurcharge = published === undefined || !editable ? undefined : published.surchargePct;
        surchargeLine.hidden = publishedSurcharge === undefined;
        surchargeLine.textContent =
            publishedSurcharge === undefined ? '' : copy.quoteSurchargeLine(publishedSurcharge);

        const publishedShelf = view.shelves?.get(tokenId);
        const existing =
            view.descriptions?.get(tokenId) ?? publishedShelf ?? published;
        // Nothing asked of the record yet, which is not a refusal and gets no
        // error. A figure that was typed and cannot be written **is** asked of
        // it, so it does not count as untouched — otherwise the one refusal a
        // seller can reach with the other fields blank would print nothing.
        const blank =
            text === '' && shelf === '' && price === undefined && !priceRefused && !surchargeRefused;
        // Every field empty over a record that exists is a request — the bare
        // tombstone, which takes the words, the shelf and the price off this
        // page in one record. Over nothing it is still nothing asked.
        const clearing = blank && existing !== undefined;
        const empty = blank && existing === undefined;
        // A published, editable quote with the field emptied — and not the
        // clear-everything case, which has its own lede, nor removal mode,
        // which restates the price.
        priceCleared.hidden =
            noToken || !editable || figure !== '' || removing || clearing || priceRefused;

        // The removal record is the bare tombstone: the words, the shelf and
        // the price go together (owner, 2026-09-07 — a removal that restated
        // the price read as a removal that did nothing). Words alone come off
        // through the field, over a priced record.
        const removalHex = existing === undefined ? undefined : encodeRemovalHex(tokenId);
        const canRemove = removalHex !== undefined;
        if (removing && !canRemove) {
            // The token changed under the mode, or there is nothing left to
            // remove. A removal over nothing costs a fee and changes nothing.
            removing = false;
        }
        removeToggle.hidden = !canRemove && !removing;
        removeToggle.textContent = removing ? copy.DESC_KEEP : copy.DESC_REMOVE_OPEN;
        warn.hidden = !removing;
        // The form on screen is the record being signed, so in removal mode
        // the fields it will not publish take no input.
        for (const input of [field, shelfField, priceAmount, surchargeField]) {
            input.disabled = removing;
        }
        // The unit list is a field like the others in removal mode.
        (unitSeg as HTMLSelectElement).disabled = removing;
        form.classList.toggle('removing', removing);

        clearLede.hidden = removing || !clearing;
        const hex = removing
            ? removalHex
            : empty || priceRefused || surchargeRefused
              ? undefined
              : clearing
                ? encodeRemovalHex(tokenId, {})
                : encodeDescriptionHex(tokenId, text, {
                      shelf: shelf === '' ? undefined : shelf,
                      price,
                  });
        const ready = hex !== undefined;
        // A quote handed to a wallet is what the next one opens with; a
        // removal, a clearing and a words-only record say nothing about it.
        // Never over a record this sheet only carries forward: the field was
        // hidden, so nothing on screen said what the byte was.
        signedSurcharge =
            removing || clearing || price === undefined || carriedPrice !== undefined
                ? undefined
                : (price.surchargePct ?? 'none');
        err.hidden = removing || ready || empty;
        // Which rule bit, most specific first: the text's own caps, then the
        // price's own shape, then the shared record budget, then the text's
        // screen, then the shelf's.
        err.textContent =
            used > MAX_DESCRIPTION_BYTES
                ? copy.DESC_TOO_LONG
                : /[\r\n]/.test(text)
                  ? copy.DESC_ONE_LINE
                  : priceRefused
                    ? copy.priceRefusedFor(editorExponent(priceCode))
                    : surchargeRefused
                      ? copy.DESC_SURCHARGE_REFUSED
                      : descriptionRecordBytes(text, shelf, price) > OP_RETURN_BUDGET
                        ? price === undefined
                            ? copy.DESC_OVER_BUDGET
                            : price.surchargePct !== undefined
                              ? copy.DESC_OVER_BUDGET_SURCHARGE
                              : price.tolerancePct === undefined
                                ? copy.DESC_OVER_BUDGET_PRICED
                                : copy.DESC_OVER_BUDGET_TOLERANCE
                      : text !== '' && encodeDescriptionHex(tokenId, text) === undefined
                        ? copy.DESC_REFUSED
                        : copy.DESC_SHELF_REFUSED;

        /*
         * One meter and one summary, over the same record the encoder built.
         * The size is `descriptionRecordBytes` — the encoder's own arithmetic,
         * so a refused record still shows how far over it is — and every part
         * named is a field that same call was handed. Nothing here counts
         * anything twice.
         */
        const name = tokenName(known, tokenId);
        const parts: copy.SummaryPart[] = [];
        let size: number;
        if (removing) {
            /*
             * The removal and nothing else. `SummaryPart` is "a field the
             * record will carry" and the record is `encodeRemovalHex(tokenId)`
             * — the bare tombstone, which carries neither the shelf nor the
             * price. Naming them beside a 40-byte count was one line saying
             * two things (2026-09-20): before the meter was corrected both
             * halves described the same wrong record, which hid it.
             *
             * What goes is not lost to the reader: `DESC_REMOVE_LEDE` stands
             * directly above this, in words, and says the words, the shelf
             * and the price all go.
             */
            parts.push({ label: copy.SUMMARY_REMOVAL, value: name });
            // The bare tombstone, which is what `encodeRemovalHex(tokenId)`
            // above produces — the words, the shelf and the price go
            // together (owner, 2026-09-07). This counted the shelf's push
            // and the price's too, so the meter said 62 bytes over a record
            // that is 40, measured 2026-09-20. It overstated, so it could
            // never let an over-budget record through and no field is
            // editable in this mode — but CLAUDE §5's rule is that the size
            // is the record the same call produced, and it was not.
            size = descriptionRecordBytes('');
        } else if (clearing) {
            parts.push({ label: copy.SUMMARY_CLEARS, value: name });
            size = descriptionRecordBytes('');
        } else {
            if (text !== '') {
                parts.push({ label: copy.SUMMARY_WORDS });
            }
            if (shelf !== '') {
                parts.push({ label: copy.SUMMARY_SHELF, value: shelf });
            }
            if (price !== undefined) {
                parts.push({ label: copy.SUMMARY_QUOTE, value: sayPrice(price) });
                if (price.tolerancePct !== undefined) {
                    parts.push({
                        label: copy.SUMMARY_TOLERANCE,
                        value: copy.tolerancePreset(price.tolerancePct),
                    });
                }
                if (price.surchargePct !== undefined) {
                    parts.push({
                        label: copy.SUMMARY_SURCHARGE,
                        value: copy.surchargePercent(price.surchargePct),
                    });
                }
            }
            size = descriptionRecordBytes(text, shelf, price);
        }
        counter.textContent = empty
            ? copy.SUMMARY_NOTHING
            : copy.summaryLine(parts, size, OP_RETURN_BUDGET);
        meter.set(empty ? 0 : size, OP_RETURN_BUDGET);

        bytes.textContent = ready ? hex : '';
        // The node and its fold hide together: a fold open over an empty hex
        // is a disclosure of nothing.
        bytes.hidden = !ready;
        hexFold.hidden = !ready;

        const publishedHex =
            existing === undefined
                ? undefined
                : encodeDescriptionHex(tokenId, view.descriptions?.get(tokenId) ?? '', {
                      shelf: publishedShelf,
                      price: published,
                  });
        const quotedHere = quotedItems(view).some((item) => item.tokenId === tokenId);
        tagOpen.hidden =
            removing || !quotedHere || hex === undefined || hex !== publishedHex;
        const cashtab = ready ? cashtabPublishUrl(address, hex) : undefined;
        const pay = ready ? payECashPublishUrl(address, hex) : undefined;
        const linked = cashtab !== undefined && pay !== undefined;
        web.hidden = !linked;
        app.hidden = !linked;
        // A removal is a transaction like any other, so it gets the same
        // roads to a wallet as writing does — and its own words on them, or
        // two identical pills would sign two different records.
        web.textContent = removing ? copy.DESC_REMOVE : copy.PUBLISH_OPEN_CASHTAB;
        app.textContent = removing ? copy.DESC_REMOVE_PAY : copy.PUBLISH_OPEN_PAY;
        web.classList.toggle('danger', removing);
        if (linked) {
            web.href = cashtab;
            app.href = pay;
        }

        const bip21 = ready ? publishBip21(address, hex) : undefined;
        if (bip21 !== undefined && fitsQr(bip21)) {
            qrBox.replaceChildren(
                qrSvg(bip21, copy.PUBLISH_QR_ALT),
                roled(el('p', 'fine', copy.PUBLISH_QR_LEDE), 'describe-qr-lede'),
            );
            qrBox.hidden = false;
        } else {
            qrBox.replaceChildren();
            qrBox.hidden = true;
        }
    };

    /**
     * Whose token the selected one is, asked once per token.
     *
     * The answer comes back to this closure and the sheet refreshes itself;
     * the app never repaints for it. Skipped when the view already carries an
     * answer — the load path decides every quoted token, so this is for the
     * ones only the seller looks at: a listed row not yet quoted, and a pasted
     * id.
     */
    const askAbout = (tokenId: string): void => {
        const lookup = handlers.onLookupToken;
        if (lookup === undefined || tokenId === '' || asked.has(tokenId)) {
            return;
        }
        if (learned.has(tokenId) || view.genesis?.get(tokenId) !== undefined) {
            return;
        }
        asked.add(tokenId);
        void lookup(tokenId)
            .then((answer) => {
                if (answer.meta !== undefined) {
                    known.set(tokenId, answer.meta);
                }
                learned.set(tokenId, answer.attribution);
                refresh();
            })
            .catch(() => {
                // Undecided warns and never refuses, which is what an absent
                // answer already reads as.
            });
    };

    /** `chronik.tx()` concatenates its argument into a request path unchecked. */
    const TOKEN_ID_HEX = /^[0-9a-f]{64}$/;
    pasteAdd.addEventListener('click', () => {
        const typed = pasteField.value.trim().toLowerCase();
        const lookup = handlers.onLookupToken;
        if (!TOKEN_ID_HEX.test(typed) || lookup === undefined) {
            pasteWhy.hidden = false;
            pasteWhy.textContent = copy.DESC_PASTE_INVALID;
            return;
        }
        pasteWhy.hidden = true;
        asked.add(typed);
        void lookup(typed)
            .then((answer) => {
                learned.set(typed, answer.attribution);
                if (answer.meta === undefined) {
                    // No genesis facts is no row: the sheet would offer a
                    // picker entry named by a 64-character id, over a record
                    // whose kind it could not check.
                    pasteWhy.hidden = false;
                    pasteWhy.textContent = copy.DESC_PASTE_UNREAD;
                    refresh();
                    return;
                }
                known.set(typed, answer.meta);
                addOption(typed);
                picker.value = typed;
                pasteField.value = '';
                removing = false;
                loadToken();
                refresh();
            })
            .catch(() => {
                pasteWhy.hidden = false;
                pasteWhy.textContent = copy.DESC_PASTE_UNREAD;
            });
    });
    pasteField.addEventListener('keydown', (event) => {
        if (event.key === 'Enter') {
            event.preventDefault();
        }
    });

    removeToggle.addEventListener('click', () => {
        removing = !removing;
        refresh();
    });

    // Rebuilt in place, never by repainting: a repaint would take the focus out
    // of the field on every keystroke.
    // The one-line rule is the wire's, and it is right: a control character is
    // how one line is made to look like several. But the field offered three
    // rows and took the key, then refused the record with copy about hiding
    // text. Refusing the keystroke says the same thing at the moment it is
    // made. A pasted newline still reaches `refresh`, which now names it.
    field.addEventListener('keydown', (event) => {
        if (event.key === 'Enter') {
            event.preventDefault();
        }
    });
    field.addEventListener('input', refresh);
    shelfField.addEventListener('keydown', (event) => {
        if (event.key === 'Enter') {
            event.preventDefault();
        }
    });
    shelfField.addEventListener('input', refresh);
    priceAmount.addEventListener('keydown', (event) => {
        if (event.key === 'Enter') {
            event.preventDefault();
        }
    });
    priceAmount.addEventListener('input', refresh);
    /**
     * Every field belongs to the token, so switching tokens loads that token's
     * record — words, shelf and figure together. Loading two of the three is
     * how a publish quietly drops the one it did not load.
     */
    const loadToken = (): void => {
        const tokenId = picker.value;
        askAbout(tokenId);
        field.value = view.descriptions?.get(tokenId) ?? '';
        shelfField.value = view.shelves?.get(tokenId) ?? '';
        const price = view.prices?.get(tokenId);
        const editable =
            price !== undefined &&
            (EDITABLE_PRICE_CODES as readonly string[]).includes(price.code);
        priceAmount.value = editable ? formatPriceFigure(price) : '';
        priceCode = editable ? price.code : DEFAULT_FIAT_CODE;
        // The surcharge: the published byte when the record carries one;
        // on a token with NO published price, what this browser remembers
        // of the last quote handed to a wallet here — and the note says so.
        // Never over a published quote without the byte: that record is
        // restated verbatim, byte or no byte, like the tolerance's, and the
        // tag shortcut stays (the narrow reading of D5 — the wide one is the
        // owner's to take). "none" remembered leaves the field empty.
        const publishedSurcharge = price !== undefined && editable ? price.surchargePct : undefined;
        const remembered = rememberedNow;
        surchargePrefilled = price === undefined && typeof remembered === 'number';
        surchargeField.value =
            publishedSurcharge !== undefined
                ? String(publishedSurcharge)
                : surchargePrefilled
                  ? String(remembered)
                  : '';
        surchargeTouched = false;
        // A margin belongs to one token's record, so switching tokens drops
        // whatever was pressed for the last one.
        toleranceTouched = false;
        tolerancePressed = undefined;
        paintUnits();
    };
    picker.addEventListener('change', () => {
        // A removal is about one token. Switching tokens is a different
        // record, so the mode does not follow the picker.
        removing = false;
        loadToken();
        refresh();
    });
    form.addEventListener('submit', (event) => event.preventDefault());

    wrap.append(roled(el('p', 'fine', copy.PUBLISH_AFTER_SIGNING), 'describe-after-signing'));
    wrap.append(sheetFoot(handlers));
    loadToken();
    refresh();
    return wrap;
}

/**
 * How long a frozen rate may compose a payment before it is asked again.
 *
 * Two minutes bounds the gap between the figure a buyer read and the figure
 * their wallet is handed — it is a span between reading a page and pressing a
 * control, not a claim about the market.
 */
export const PAY_RATE_MAX_AGE_MS = 120_000;

/** A refetch that has not answered by here is "no fresh price", not a wait. */
export const PAY_RATE_TIMEOUT_MS = 8_000;

/**
 * How long after the figure on an open pay sheet changes under the buyer a
 * Pay press is still absorbed (the owner, 2026-09-25, CRITIC-CARRYOVER-3
 * item 2; a window, CRITIC-CARRYOVER-4 items 1, 2 and 6). A change that
 * lands under a buyer about to press must not let that press open a figure
 * they never saw — nor the second tap of a double tap: EVERY Pay press
 * inside the window opens nothing, across the repaint the first one asks
 * for. A change is any in-place recompose (a return to the record the
 * sheet was opened on, and a record that left and came back, included)
 * and a rate answer that moves the figure. A press after this span was
 * made over the new figure, which has stood on screen with its line, and
 * opens it.
 *
 * Measured on the page's monotonic clock: the change is stamped with
 * `performance.now()` when the new figure is painted, and a press is timed
 * by its own `event.timeStamp` — the same clock — so a click queued behind
 * a long task counts from when it was pressed, and a wall clock that jumps
 * shortens nothing.
 */
export const PAY_RECOMPOSE_GRACE_MS = 1_500;

/**
 * How long after a pay sheet first appears a Pay press on it is ignored
 * (the owner, 2026-09-25, CRITIC-CARRYOVER-6 item 2). The sheet paints
 * synchronously under the press that opened it and has no entrance, so the
 * second tap of a double tap on a row's Pay pill, the Pay several strip or
 * the item face lands on whichever control is now under the finger — and a
 * sheet's Pay spans the sheet near where a row's pill sat. That tap is not
 * a press anyone meant, so it is ignored SILENTLY: no line, no
 * announcement, nothing handed back. A press after it opens as usual.
 *
 * **A sheet's first figure is guarded by this, not by the change grace**
 * (`PAY_RECOMPOSE_GRACE_MS`): the rate a USD sheet opens with lands a moment
 * after the sheet appears, and inside this span a tap on it is ignored
 * however fast the feed answered; after it, the first figure is no change
 * and a press opens it. Measured from the paint that mounted the sheet
 * (`payOpenedAt`), whichever road opened it, on the page's monotonic clock,
 * against the press's own `event.timeStamp` (`pressedAt`), as the grace is.
 */
export const PAY_OPEN_GUARD_MS = 500;

/** Whether a press made at `event` is the second tap of the double tap that opened its sheet. */
function insideOpenGuard(event: Event, openedAtMs: number | undefined): boolean {
    return openedAtMs !== undefined && pressedAt(event) - openedAtMs <= PAY_OPEN_GUARD_MS;
}

/**
 * When a press was made, on the clock the grace is stamped on: the event's
 * own `timeStamp` (monotonic, the time origin `performance.now()` counts
 * from), or now where an event carries none this page can read. A stamp
 * later than now is on another clock and is not believed.
 */
function pressedAt(event: Event): number {
    const now = performance.now();
    const at = event.timeStamp;
    return typeof at === 'number' && Number.isFinite(at) && at >= 0 && at <= now ? at : now;
}

/** Whether a press made at `event` falls inside the grace of a change stamped `changedAtMs`. */
function insideGrace(event: Event, changedAtMs: number | undefined): boolean {
    return changedAtMs !== undefined && pressedAt(event) - changedAtMs <= PAY_RECOMPOSE_GRACE_MS;
}

/**
 * The valve's line for an outcome, in the form that fits what the buyer can
 * press (CRITIC-CARRYOVER-6 item 5): "press again" names the Pay press, so
 * where no Pay control is on the sheet (`payStands` false) a line that asks
 * for it is said without the ask — the refresh control that stays with no
 * rate names itself, and "again" would name a press the buyer cannot repeat
 * (the window's copy call, CRITIC-CARRYOVER-8 item 4) — a moved or
 * refreshed figure under the dust floor included, which composes no link
 * and so no Pay (CRITIC-CARRYOVER-9 item 3). And once a press on
 * the sheet has opened a wallet (`opened`), no line asks for a press, until
 * a Pay press is absorbed again (CRITIC-CARRYOVER-7 item 2): the record
 * line's rule.
 */
function valveLine(outcome: PayRateOutcome, payStands: boolean, opened: boolean): string {
    return (
        (opened ? copy.PAY_VALVE_TEXT_AFTER_OPEN[outcome] : undefined) ??
        (payStands ? undefined : copy.PAY_VALVE_TEXT_NO_PAY[outcome]) ??
        copy.PAY_VALVE_TEXT[outcome]
    );
}

/** Whether a control is on the sheet: inside it, and under nothing hidden. */
function onSheet(wrap: HTMLElement, control: HTMLElement): boolean {
    return wrap.contains(control) && control.closest('[hidden]') === null;
}

/** The later of two change stamps, either of which may be absent: the grace that runs longest. */
function laterStamp(a: number | undefined, b: number | undefined): number | undefined {
    return a === undefined ? b : b === undefined ? a : Math.max(a, b);
}
/**
 * The boot-time glance fetch's ceiling. It ran with none, and a request
 * started while the document is still loading holds WebKit's progress bar
 * until it ends — on a connection that died during a sleep, that is the OS's
 * own TCP timeout, minutes of "loading" over a shop that had painted (owner,
 * Chrome on iOS after a resume, 2026-09-08). The glance is `≈` and has a
 * sentence for absence; a slow feed is no rate, never a page that never
 * finishes loading.
 */
export const FIAT_GLANCE_TIMEOUT_MS = 8_000;

/**
 * How old the glance may be while it is on screen.
 *
 * Not the pay sheet's `PAY_RATE_MAX_AGE_MS`, and deliberately longer: that one
 * guards a figure a wallet is about to sign and is checked at the press, while
 * this is the `≈` beside a covenant's own asked amount. What it buys is that
 * the line is never a number from a tab opened this morning — which is what
 * `fetchXecPrice`'s "absent, never stale" always claimed and could not deliver
 * while the rate was read once per document load.
 */
export const FIAT_GLANCE_MAX_AGE_MS = 300_000;

/**
 * The second feed's budget, strictly shorter than the first's: it rides
 * beside the primary under `withDeadline`, so the figure a buyer waits for
 * is bounded by the primary's own ceiling and a hung check answers
 * "unchecked" rather than holding anything up.
 */
export const PAY_CHECK_TIMEOUT_MS = 3_000;

/**
 * The valve's own threshold when the seller stated none.
 *
 * **Never painted as the seller's.** A tolerance on screen is something they
 * published; this is only this app deciding when a moved figure deserves a
 * second look, and the sheet says outright that the seller stated nothing.
 */
const PAY_VALVE_DEFAULT_PCT = 2;

/** What the memo's quantity field holds: eight unsigned bytes. */
const MAX_PAY_QUANTITY = (1n << 64n) - 1n;

/** The width the design opens the scan fold at. Read once, at paint. */
const PAY_QR_OPEN_QUERY = '(min-width: 680px)';

/**
 * The open sheet's own code timer, in module state because `renderStall`
 * throws the tree away on every paint and a timer left armed would fire
 * against a sheet that is no longer there. Cleared at the top of every paint
 * of its root, re-armed by the sheet that wants it. **One slot per root**
 * (the critic, CARRYOVER-2 item 10), for `payRecordChecks`' own reason: a
 * module-wide slot was cleared by any other root's paint, and taken by any
 * other root's sheet, and the sheet it belonged to then kept a code past its
 * rate's lifetime.
 */
const payQrTimers = new WeakMap<HTMLElement, ReturnType<typeof setTimeout>>();

/**
 * The open pay sheet's own record check, per root, beside its timer and for
 * the same reason: a sheet holds the live paint (`holdsLivePaint`), so a
 * re-read that moves the seller's record while it is open lands in the
 * app's records and not on screen. The app calls `recheckPaySheet` whenever
 * it holds a paint back for a pay sheet, and the sheet answers in place,
 * without being rebuilt under the buyer: a record that moved what the buyer
 * pays recomposes the sheet from the record as it stands — the figure, the
 * quote, the surcharge, the rate row, both links, the code and the restated
 * figure, the quantity kept — says so on the valve's line, and absorbs every
 * Pay press inside the grace of the change (the owner, 2026-09-25;
 * `PAY_RECOMPOSE_GRACE_MS`); a record gone, or no longer
 * painted as a quote, leaves no figure, code or Pay; one that changed only
 * its margin or its words is taken in place. Cleared at the top of every
 * paint of that root; set by the sheet that paint builds. Keyed by root
 * rather than one module slot: any `renderStall` clearing another root's
 * check would leave that sheet composing a record the page no longer holds,
 * which is the one thing the check is for.
 */
const payRecordChecks = new WeakMap<HTMLElement, () => void>();

/** A re-read landed while a pay sheet holds the paint on `root`: let the sheet answer it in place. */
export function recheckPaySheet(root: HTMLElement): void {
    payRecordChecks.get(root)?.();
}

/**
 * The seller's tolerance as the rail says it: only for a quote that involves
 * a rate. An xec quote mounts no line at all — not the figure and not its
 * absence: the record may carry the byte (it is carried whatever the code),
 * and "not stated" would be a sentence that record contradicts. One helper,
 * so the pay sheet and the item face cannot disagree about which quotes
 * have one.
 */
export function toleranceLine(price: TokenPrice): HTMLElement | null {
    if (price.code === XEC_PRICE_CODE) {
        return null;
    }
    const stated = price.tolerancePct;
    const line = el(
        'p',
        'fine',
        stated === undefined
            ? copy.PAY_TOLERANCE_NONE
            : stated > 25
              ? copy.PAY_TOLERANCE_WIDE
              : copy.payTolerance(stated),
    );
    line.setAttribute('data-role', 'pay-tolerance');
    return line;
}

function clearPayQrTimer(root: HTMLElement): void {
    const timer = payQrTimers.get(root);
    if (timer !== undefined) {
        clearTimeout(timer);
        payQrTimers.delete(root);
    }
}

/**
 * What a pay sheet is handed of the root it is painted on: the record check
 * it registers (`payRecordChecks`) and its code timer (`payQrTimers`), both
 * keyed by that root.
 */
type PaySheetRoot = {
    readonly registerCheck: (check: () => void) => void;
    readonly armQrTimer: (run: () => void, ms: number) => void;
    readonly clearQrTimer: () => void;
};

function paySheetRoot(root: HTMLElement): PaySheetRoot {
    return {
        registerCheck: (check) => payRecordChecks.set(root, check),
        armQrTimer: (run, ms) => {
            clearPayQrTimer(root);
            payQrTimers.set(root, setTimeout(run, ms));
        },
        clearQrTimer: () => clearPayQrTimer(root),
    };
}

/**
 * One quoted item, and the payment a buyer's own wallet would sign for it.
 *
 * **Disclosure, not a checkout.** This origin holds no key: it composes a
 * BIP21 and the buyer's wallet signs it, the same hand-off the buy control and
 * both record sheets already use. Nothing here can tell that a payment
 * happened, and nothing on it claims to.
 *
 * The rate the figure was composed against lives in this closure, seeded from
 * `view.payRate`; so does the quantity, seeded from `view.payQuantity` and
 * reported back through `onPayQuantity` on every accepted input — because
 * `renderStall` opens with `replaceChildren()`, and a repaint that rebuilt
 * the sheet at one after the buyer typed three would sign the wrong figure.
 * Every update this sheet makes itself — the refresh control, the press-time
 * valve, the code ageing out — is its own `refresh()`, in place.
 */
function paySheet(
    view: StallView,
    handlers: StallHandlers,
    at: PaySheetRoot,
): HTMLElement {
    const wrap = el('div', 'sheet');
    wrap.setAttribute('data-role', 'pay');
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-modal', 'true');
    wrap.setAttribute('aria-label', copy.PAY_TITLE);

    const tokenId = view.overlay.kind === 'pay' ? view.overlay.tokenId : '';
    const item = quotedItems(view).find((row) => row.tokenId === tokenId);
    const address = view.address ?? '';
    if (item === undefined) {
        // A scanned link, or a re-read, can name a token this stall does not
        // quote. Say that rather than painting a sheet with no figure on it —
        // and keep the sheet's own title, because there is no item to name
        // here and a bare token id in a head is not one. A press that found
        // the record gone says that instead, and that no wallet was opened —
        // and a record still there in a form this page does not paint as a
        // quote (a unit it does not write, a genesis it never read) is our
        // gap, never "no longer on the stall" (the critic, 2026-09-25).
        //
        // Said once, in the box: the head carries the sheet's title and no
        // second copy of the sentence under it (the window, 2026-09-25).
        // Once a press on this sheet opened a wallet, never "no wallet was
        // opened": the first clause alone (`payWalletWasOpened`;
        // CRITIC-CARRYOVER-8 item 2).
        const walletWasOpened = view.payWalletWasOpened === true;
        const gone =
            view.payRecordMoved === undefined
                ? copy.PAY_HINT_UNKNOWN
                : view.prices?.has(tokenId) === true
                  ? walletWasOpened
                      ? copy.PAY_QUOTE_UNSHOWN_OPENED
                      : copy.PAY_QUOTE_UNSHOWN
                  : walletWasOpened
                    ? copy.PAY_QUOTE_GONE_OPENED
                    : copy.PAY_QUOTE_GONE;
        wrap.append(sheetHead(copy.PAY_TITLE, '', handlers));
        const said = el('p', 'ctx', gone);
        said.setAttribute('data-role', 'pay-lost');
        wrap.append(said);
        wrap.append(payFoot(handlers));
        return wrap;
    }
    // The token's name titles the head; the seller's words are printed whole
    // under their own label below the figure, so the head's second line
    // carries only the fact that they wrote none.
    const named = quoteNaming(view, tokenId);
    const head = sheetHead(named.title, named.note ?? '', handlers);
    wrap.append(head);
    /**
     * The head's second line as the record now asks for it — the note that
     * the seller wrote no words, or nothing. Painted only while the sheet
     * composes: a sheet whose record left has one head on both roads, the
     * sheet's own title over no second line (`lostHead`; the critic,
     * CARRYOVER-3 item 6), the one the rebuilt sheet paints.
     */
    let headNote = named.note ?? '';
    /**
     * The record the figure is composed from. A re-read that moves what the
     * buyer pays recomposes the sheet in place from the record as it stands
     * (the owner, 2026-09-25); one that asks the same payment — a new
     * tolerance, or the figure restated at another exponent — is taken in
     * place without a line (`samePayment`).
     */
    let price = item.price;
    /**
     * The record as the sheet last SAW it (the critic, CARRYOVER-3 item 1):
     * `price` while it composes, `undefined` once the record left, and the
     * record as it stands while this page cannot show it. A re-read is judged
     * against this and never against `price` alone, which a record that left
     * does not move — so a record that comes back, at any figure, is composed
     * again rather than left saying it is gone.
     */
    let seen: TokenPrice | undefined = item.price;
    /** An XEC quote reads no rate; a record that moved unit changes this. */
    let usesRate = price.code !== XEC_PRICE_CODE;

    /** The buyer's own quantity: whole items, at least one. */
    let quantity = view.payQuantity ?? 1n;
    /** The rate this sheet froze, and when. Never `view.fiatRate`. */
    let rate = usesRate ? view.payRate : undefined;
    /**
     * The unit `rate` was read for: the painted record's, because the app
     * never hands a sheet a rate read for another unit (`payRateUnit`). A
     * record recomposed in another unit drops it — a figure composed in one
     * currency from another's rate is the one mistake this rail exists to
     * make impossible.
     */
    let rateUnit: string | undefined = usesRate ? price.code : undefined;
    /** Why there is none, for the sentence: the feed did not answer, or was refused. */
    let payWhy: PayRateWhy | undefined = usesRate ? view.payRateWhy : undefined;
    /** The feeds are still being asked: say that, never "did not answer". */
    let asking = usesRate && view.payRateAsking === true;
    /**
     * The refresh control's own ask is out (CRITIC-CARRYOVER-8 item 3): an
     * ask like the open's, so while it is out the control is hidden, a press
     * that reaches it anyway sends nothing, and a card with no figure says
     * the feeds are being asked — never that they did not answer.
     */
    let refreshAsking = false;
    /**
     * The valve's own refetch is out (CRITIC-CARRYOVER-9 item 2): a Pay
     * press over an aged rate asks the feeds, and that ask counts as asking
     * like the refresh control's — the refresh control is hidden while it is
     * out, and a press on either control sends no second ask. One ask at a
     * time, whichever control made it.
     */
    let valveAsking = false;

    const card = el('div', 'pay-amt');
    const cap = el('div', 'pay-cap', copy.PAY_CAP_SIGNS);
    card.append(cap);
    const figureRow = el('div', 'pay-x');
    const figure = el('span', 'pay-x-n', '');
    figure.setAttribute('data-role', 'price');
    figureRow.append(figure, el('span', 'item-u', copy.XEC), lookMark('figure'));
    card.append(figureRow);
    const quote = el('div', 'pay-eq', '');
    quote.setAttribute('data-role', 'seller-price');
    card.append(quote);
    // The seller's surcharge, on its own node and never inside the quote's:
    // `seller-price` is the quote as written, and a derived figure inside it
    // would put this page's arithmetic under the seller's role (critic,
    // 2026-09-21). A protected box and a contrast target like the quote.
    const surcharge = el('div', 'pay-surcharge', '');
    surcharge.setAttribute('data-role', 'pay-surcharge');
    surcharge.hidden = true;
    card.append(surcharge);
    const rateRow = el('div', 'pay-rate-row');
    const rateLabel = el('span', 'pay-rate', '');
    rateLabel.setAttribute('data-role', 'rate');
    const refreshRate = el('button', 'mini', copy.PAY_RATE_REFRESH);
    refreshRate.type = 'button';
    refreshRate.setAttribute('data-role', 'pay-refresh');
    refreshRate.setAttribute('data-focus-key', 'pay-refresh');
    rateRow.append(rateLabel, refreshRate);
    if (usesRate) {
        card.append(rateRow);
    }
    const why = roled(el('p', 'fine', ''), 'pay-why');
    why.hidden = true;
    card.append(why);
    /**
     * The rate row is mounted only for a quote that reads a rate — an XEC
     * sheet carries no rate node at all — so a record recomposed into
     * another unit mounts it, or takes it off, in its own place above the
     * card's sentence.
     */
    const mountRateRow = (): void => {
        if (usesRate && rateRow.parentNode === null) {
            why.before(rateRow);
        } else if (!usesRate) {
            rateRow.remove();
        }
    };
    // The rail's own limits, under the figure and inside the card: this is
    // where a buyer is looking when they decide, and a note further down the
    // sheet is a note read after the decision.
    card.append(roled(el('p', 'note pay-amt-note', copy.PAY_NOTE_DIRECT), 'pay-direct'));
    // Whose genesis this is, said here as well as on the row: a scanned link
    // opens this sheet without the row ever being on screen. One node, painted
    // in place, because the answer can land after the sheet did.
    // The borrowed-id warning stays in the card, beside the figure: the id,
    // the picture and whatever the token stands for off-chain are all
    // borrowed, and a buyer decides here. The positive half — what the
    // genesis points at, never who signed — is mechanism, and folds.
    const borrowed = el('p', 'fine', copy.QUOTE_NOT_MINTED_HERE);
    borrowed.setAttribute('data-role', 'quote-not-minted');
    borrowed.hidden = true;
    card.append(borrowed);
    const minted = el('p', 'fine', copy.QUOTE_MINTED_HERE);
    minted.setAttribute('data-role', 'quote-minted');
    minted.hidden = true;
    const paintProvenance = (mintedBy: GenesisAttribution | undefined): void => {
        borrowed.hidden = mintedBy !== 'not-attributed';
        minted.hidden = mintedBy !== 'attributed';
    };
    const mintedBy = view.genesis?.get(tokenId);
    paintProvenance(mintedBy);
    if (
        (mintedBy === undefined || mintedBy === 'unknown') &&
        view.genesisPending?.includes(tokenId) === true &&
        handlers.onLookupToken !== undefined
    ) {
        // The capped genesis read lands after the first paint, and a live
        // paint waits while a sheet is open — so a sheet a scanned link opened
        // on that first paint would never learn the answer. It asks itself
        // (cached once decided) and paints the line in place — only for a
        // token the loader said it is reading, and only while this is still
        // the sheet on screen: a repaint detaches this tree.
        void handlers
            .onLookupToken(tokenId)
            .then((answer) => {
                // `isConnected`, not a parent: a repaint detaches the stall
                // around the sheet, and the sheet keeps its scrim as a parent.
                if (wrap.isConnected) {
                    paintProvenance(answer.attribution);
                }
            })
            .catch(() => {
                // Undecided says nothing, which is what the sheet already shows.
            });
    }
    wrap.append(card);

    /*
     * The seller's whole description, under its own label. The head carries a
     * cut of it as a title; this is the sheet where "describe the item so they
     * know what they pay for" pays off, so nothing here is shortened.
     */
    const wordsNode = (words: string | undefined): HTMLElement | null => {
        if (words === undefined || words === '') {
            return null;
        }
        const node = el('dl', 'row pay-words');
        node.append(el('dt', undefined, copy.PAY_WORDS_LABEL));
        const value = el('dd', undefined, words);
        value.setAttribute('data-role', 'pay-words');
        node.append(value);
        return node;
    };
    let wordsShown = view.descriptions?.get(tokenId);
    let said = wordsNode(wordsShown);
    if (said !== null) {
        wrap.append(said);
    }

    const valve = el('p', 'note', '');
    valve.setAttribute('data-role', 'pay-valve');
    valve.hidden = true;
    wrap.append(valve);

    /*
     * Quantity: a figure with a way in, because one is the ordinary case and a
     * bare number field over a money figure invites an edit nobody came here
     * to make.
     */
    const qtyRow = el('dl', 'row pay-qty');
    qtyRow.append(el('dt', undefined, copy.PAY_QUANTITY_LABEL));
    const qtyValue = el('dd');
    const qtyShown = el('b', undefined, copy.payQuantityShown(quantity.toString()));
    const qtyEdit = el('button', 'mini another', copy.PAY_QUANTITY_EDIT);
    qtyEdit.type = 'button';
    qtyEdit.setAttribute('data-role', 'pay-quantity-edit');
    qtyEdit.setAttribute('data-focus-key', 'pay-quantity-edit');
    const qtyField = el('input', 'paste-in pay-qty-in');
    qtyField.type = 'text';
    qtyField.inputMode = 'numeric';
    qtyField.autocomplete = 'off';
    qtyField.value = quantity.toString();
    qtyField.maxLength = 20;
    qtyField.hidden = true;
    qtyField.setAttribute('aria-label', copy.PAY_QUANTITY_LABEL);
    qtyField.setAttribute('data-role', 'pay-quantity');
    qtyField.setAttribute('data-focus-key', 'pay-quantity');
    // A refused count is said, inside the row: the sheet's children before
    // Pay are fenced, and a sentence about the quantity belongs to it.
    const qtyWhy = el('p', 'ctx', copy.PAY_QUANTITY_REFUSED);
    qtyWhy.hidden = true;
    qtyWhy.setAttribute('data-role', 'pay-quantity-why');
    qtyValue.append(qtyShown, qtyEdit, qtyField, qtyWhy);
    qtyRow.append(qtyValue);
    wrap.append(qtyRow);
    qtyEdit.addEventListener('click', () => {
        qtyShown.hidden = true;
        qtyEdit.hidden = true;
        qtyField.hidden = false;
        qtyField.focus();
    });
    qtyField.addEventListener('input', () => {
        // Whole items only, at least one, and no larger than the memo's own
        // field holds — eight unsigned bytes. Read as a `bigint`, never a
        // `Number`: the ceiling is past where a double keeps every digit.
        // A count the field cannot read is said and never substituted:
        // "1,000" used to become 1 in silence, behind a hidden readout, and
        // the buyer read the total for one item. An emptied field mid-edit
        // says nothing; the count that stood before still stands either way.
        const typed = qtyField.value.trim();
        const asked = /^\d{1,20}$/.test(typed) ? BigInt(typed) : undefined;
        const accepted = asked !== undefined && asked >= 1n && asked <= MAX_PAY_QUANTITY;
        qtyWhy.hidden = typed === '' || accepted;
        if (!accepted) {
            return;
        }
        quantity = asked;
        qtyShown.textContent = copy.payQuantityShown(quantity.toString());
        handlers.onPayQuantity?.(tokenId, quantity);
        refresh();
    });

    // Everything that binds the rail and is not the figure's own sentence
    // goes under one closed summary after the control: mechanism, read by
    // whoever wants it, never standing between the figure and Pay.
    const how = el('div');
    const someWallets = roled(el('p', 'fine', copy.PAY_FINE_SOME_WALLETS), 'pay-some-wallets');
    how.append(roled(el('p', 'fine', copy.PAY_FINE_MEMO), 'pay-memo'), someWallets);
    /*
     * The seller's own margin, and the two honest ways of not having one. Only
     * a quote that needs a rate can drift, and a value past what this app's
     * own presets can say is named as wider rather than printed as a figure
     * whose meaning nothing here can vouch for. Rewritten in place when the
     * record's margin changes under the open sheet (`recheck`).
     */
    const marginLines = (record: TokenPrice): HTMLElement[] => {
        const tolerance = toleranceLine(record);
        if (tolerance === null) {
            return [];
        }
        // Both bytes on the record AND a tolerance line on the sheet: an XEC
        // quote mounts none (§5), and "not stated" is a line about no margin.
        return record.tolerancePct !== undefined && record.surchargePct !== undefined
            ? [tolerance, roled(el('p', 'fine', copy.PAY_FINE_SURCHARGE_TOLERANCE), 'pay-surcharge-tolerance')]
            : [tolerance];
    };
    let margins = marginLines(price);
    someWallets.after(...margins);
    how.append(roled(el('p', 'fine', copy.PAY_FINE_DELIVERY), 'pay-delivery'));
    if (decimalsOf(view.tokens, tokenId) > 0) {
        how.append(roled(el('p', 'fine', copy.PAY_FINE_WHOLE_ITEMS), 'pay-whole-items'));
    }
    let age = quoteAgeNode(view, tokenId, 'p', 'fine');
    if (age !== null) {
        how.append(age);
    }
    how.append(minted);
    // Below the card, which keeps its one sentence: that the money cannot come
    // back is said right under the control that sends it.
    const final = el('p', 'fine', copy.PAY_NOTE_FINAL);
    final.setAttribute('data-role', 'pay-final');

    const acts = el('div', 'acts');
    // Buttons, not anchors. An anchor carries its destination where a
    // middle-click, the context menu's "open in new tab" or "copy link
    // address", or a drag to the address bar can take it — none of which
    // reaches the press-time valve below — so once the rate had aged, every
    // road but the guarded one handed a wallet the stale amount. A button
    // holds no destination: the URL lives here, is rewritten by every
    // `refresh()`, and reaches a wallet only through a press the valve saw.
    const web = el('button', 'buy', copy.PAY_CASHTAB);
    web.type = 'button';
    web.setAttribute('data-focus-key', 'pay-cashtab');
    const app = el('button', 'mini another', copy.PAY_OTHER_WALLET);
    app.type = 'button';
    app.setAttribute('data-focus-key', 'pay-wallet');
    /** The composed destinations: written by `refresh()`, read at press time. */
    let webUrl: string | undefined;
    let appUrl: string | undefined;
    acts.append(web, app);
    wrap.append(acts);

    const qrBody = el('div', 'publish-qr pay-qr-body');
    const qrFold = sheetFold('pay-qr-fold', copy.PAY_QR_FOLD, qrBody);
    /*
     * Closed on a phone, open from the width the design opens it at. Read once
     * at paint and never again: there is no resize handling, so a widened
     * window keeps whatever state it opened with — accepted, because the
     * summary is one click away either way, and a sentence explaining that on
     * a buyer's sheet would be chrome about the chrome.
     *
     * Not `.sheet-qr-fold`: that one hides itself on a phone, and this code is
     * the point of the sheet on a desktop and still worth reaching on a phone.
     */
    (qrFold as HTMLDetailsElement).open = payQrFoldOpens();
    wrap.append(final);
    wrap.append(qrFold);
    const howFold = sheetFold('pay-how', copy.PAY_HOW_FOLD, how);
    wrap.append(howFold);
    wrap.append(payFoot(handlers));
    /**
     * The sentence a record that left says, in the box the rebuilt sheet
     * says it in (the `item === undefined` branch): mounted under the head
     * only while the sheet has nothing to compose, so the fence before Pay
     * never meets it.
     */
    const lostBox = el('p', 'ctx', '');
    lostBox.setAttribute('data-role', 'pay-lost');

    /**
     * Everything the figure touches, recomposed from one `satsForQuote`
     * result: the figure on screen, both links and the code are that same
     * `bigint`, so a buyer cannot be shown one number and handed another.
     */
    /**
     * What the valve last found; seeded from the view so a fixture can stage
     * it. A check that disagreed at the open is the same fact on the same
     * node: said, and the figure restated — never refused.
     */
    let outcome: StallView['payRateOutcome'] =
        view.payRateOutcome ?? (usesRate && rate?.check === 'disagree' ? 'disagree' : undefined);
    /**
     * The seller's record moved under this sheet before this paint — found
     * by a press, by an ask's tail, or in place on the sheet this one
     * replaced (`payRecordMoved`): said on the valve's line until a valve
     * outcome of its own replaces it, and the control restates the figure
     * it will open, whatever the valve says after (the owner's rule,
     * CRITIC-CARRYOVER-4: never the plain "Pay with Cashtab" once the
     * figure has changed). A grace carried with no move on file
     * (`payChangedAt` alone: a hand-back that carried only a rate answer's
     * stamp, or the app's stamp for a rate it paints) holds presses and
     * restates the figure (`changedAtMs`), and says no record changed
     * (CRITIC-CARRYOVER-7 item 4).
     */
    const recordMoved = view.payRecordMoved !== undefined;
    /**
     * Which of the valve's two lines is the newer, and so the one that
     * stands (CRITIC-CARRYOVER-6 item 4): a change of the record under the
     * sheet (`recompose`) or a rate answer's outcome (the valve's, the
     * refresh control's). A valve answer after a change in place says the
     * valve's own line — "check the figure" would be stale over a figure the
     * answer moved — and a change after an answer says the record's. At the
     * paint the valve's outcome leads, as it always did, and a line the
     * sheet handed back with rides the paint that replaces it
     * (`PayShown.outcome`), so an absorbed press repeats the line that
     * stood.
     */
    let lineFrom: 'record' | 'rate' = 'rate';
    /**
     * The line asks for the press again (the owner's whole sentence,
     * `PAY_QUOTE_CHANGED`) only after a PAY press this sheet absorbed, and
     * only while a Pay control stands (`refresh`): set by that press, or by
     * the paint it asked for (`payRecordMovedUnpressed` absent); taken off
     * by a change in place, which no press made, and by a press that opened
     * a wallet, after which there is no "again" to ask for
     * (CRITIC-CARRYOVER-4 item 4).
     */
    let pressedLine = view.payRecordMoved !== undefined && view.payRecordMovedUnpressed !== true;
    /**
     * A press on this sheet has opened a wallet since it last absorbed a Pay
     * press — seeded from the paint (`payWalletOpened`, beside the valve's
     * carried line) — so the valve's line asks for no press
     * (`PAY_VALVE_TEXT_AFTER_OPEN`; CRITIC-CARRYOVER-7 item 2): set by the
     * press that opened, taken off by a Pay press that opened nothing,
     * whose line may ask again. The refresh control is no Pay press: its
     * answer after an open asks for none.
     */
    let opened = view.payWalletOpened === true;
    /**
     * A press on this sheet has opened a wallet since it opened — seeded from
     * the paint (`payWalletWasOpened`, kept by the app across every
     * hand-back) and set by the press that opened, never taken off: a sheet
     * whose record left then says its sentence without "no wallet was
     * opened" (`PAY_QUOTE_GONE_OPENED`; CRITIC-CARRYOVER-8 item 2).
     */
    let walletWasOpened = view.payWalletWasOpened === true;
    /**
     * What a re-read did to the record under the open sheet (the owner,
     * 2026-09-25): `changed` — still quoted, and the sheet recomposed in
     * place from it, the buyer's quantity kept — a return to the record the
     * sheet was opened on included, which is a change of the figure on
     * screen like any other (CRITIC-CARRYOVER-4 item 2); `gone` — taken off;
     * `unshown` — still there in a form this page does not paint as a quote
     * (a unit it does not write, a genesis it never read). The last two
     * compose nothing: no figure, no code, no Pay.
     */
    let movedUnder: 'changed' | 'gone' | 'unshown' | undefined;
    const lost = (): boolean => movedUnder === 'gone' || movedUnder === 'unshown';
    /**
     * When the figure on screen last changed under the buyer, on the page's
     * monotonic clock (`PAY_RECOMPOSE_GRACE_MS`), seeded from the paint so
     * the grace spans the repaint an absorbed press asks for
     * (`payChangedAt`). Every Pay press within the grace of it opens
     * nothing — a double tap included — and a press after it opens the
     * figure it was made over.
     */
    let changedAtMs: number | undefined = view.payChangedAt;
    /** The figure the last `refresh()` painted: a rate answer that moves it is a change (`askRate`). */
    let shownSats: bigint | undefined;
    /** The figure on screen changed under the buyer, now: stamped, and handed to the app for the next paint. */
    const stamp = (): void => {
        changedAtMs = performance.now();
        handlers.onPayFigureChanged?.(changedAtMs, [tokenId]);
    };
    /**
     * When the valve's answer or the refresh control's last moved the
     * figure on screen, on the same monotonic clock (CRITIC-CARRYOVER-5
     * item 1): the owner's standing rule counts such an answer as a change,
     * so every Pay press within `PAY_RECOMPOSE_GRACE_MS` of it opens
     * nothing — the second tap of a double tap over the valve included.
     * Sheet-local and never `stamp()`: the record did not move, so nothing
     * is handed to the app, and a press inside it is absorbed IN PLACE
     * (`absorbRatePress`) — the valve's line and the buyer's quantity stay,
     * which a repaint from the app would drop. When the sheet hands itself
     * back for another reason, the stamp rides the hand-back (`handBack`),
     * or the app's paint would drop a grace still running
     * (CRITIC-CARRYOVER-6 item 1).
     */
    let rateChangedAtMs: number | undefined;
    /**
     * `refresh()` after the valve's or the refresh control's answer,
     * stamping the rate grace when the figure on screen changed — a figure
     * where none stood included — and keeping focus in the dialog when the
     * answer hid the control it was on (`keepFocusIn`, CRITIC-CARRYOVER-5
     * item 7). A figure where none stood is a change HERE because it is not
     * this sheet's first: that one came with the open, and is guarded by
     * `PAY_OPEN_GUARD_MS` rather than the change grace (the app's
     * `payRateLanded`; the owner, 2026-09-25, CRITIC-CARRYOVER-6 item 2).
     */
    const refreshAfterRate = (): void => {
        const focused = focusedIn(wrap);
        const before = shownSats;
        refresh();
        if (shownSats !== undefined && shownSats !== before) {
            rateChangedAtMs = performance.now();
        }
        keepFocusIn(wrap, [valve, why], focused, head);
    };
    /**
     * The sheet hands itself back to be painted again from the records as
     * they stand (`onPayRecordMoved`), with what it had on screen
     * (`PayShown`; CRITIC-CARRYOVER-6 item 1): the rate its figure was
     * composed at — never an answer this hand-back is instead of — and the
     * later of its two stamps, so a rate grace still running is not dropped
     * by the paint that replaces this sheet; and the valve's outcome when
     * its line is the one standing (item 4).
     */
    const handBack = (pressed: boolean): void => {
        handlers.onPayRecordMoved?.(tokenId, pressed, {
            rate: rate?.rate,
            changedAtMs: laterStamp(changedAtMs, rateChangedAtMs),
            // No `opened` beside it: the single sheet carries its valve line
            // back only to a sheet whose record left, whose one sentence is
            // not the valve's (CRITIC-CARRYOVER-8 item 6: the flag no road
            // reached is gone; "Pay several" keeps its own).
            ...(rateLineStands() && outcome !== undefined ? { outcome } : {}),
            // Its own ask still out: the sheet painted in its place asks none.
            ...(valveAsking || refreshAsking ? { asking: true as const } : {}),
        });
    };
    /**
     * Bumped by every recompose that changed something on screen, so an
     * ask's tail knows the figure it measured is no longer the one there. A
     * recompose that changed nothing — a record this page cannot show
     * replaced by another it cannot show — bumps nothing: it cancelled an
     * in-flight valve or refresh answer that nothing had made stale
     * (CRITIC-CARRYOVER-5 item 6).
     */
    let composedAt = 0;

    /** The record's margin lines, taken in place (`marginLines`). */
    const takeMargins = (): void => {
        const next = marginLines(price);
        for (const line of margins) {
            line.remove();
        }
        someWallets.after(...next);
        margins = next;
    };

    /**
     * The unit an ask for this sheet's rate is out for: the open's own (the
     * app's, answered by a paint of its own) or one this sheet made in place
     * (`askRate`). A recompose asks only when none is out; an ask whose
     * unit the record has since left asks again for the one it stands in.
     */
    let askingUnit: string | undefined = asking ? price.code : undefined;
    /**
     * A rate for the unit a recompose moved the sheet into, asked in place.
     * The app answers for the unit its records hold now, which is this
     * sheet's; an answer landing after the record moved again is written
     * nowhere, and one landing on a sheet a repaint replaced is dropped.
     */
    const askRate = (): void => {
        if (handlers.onPayRate === undefined) {
            return;
        }
        const unit = price.code;
        askingUnit = unit;
        asking = true;
        payWhy = undefined;
        void handlers.onPayRate(PAY_RATE_TIMEOUT_MS).then((fresh) => {
            if (!wrap.isConnected || askingUnit !== unit) {
                return;
            }
            askingUnit = undefined;
            if (price.code !== unit) {
                // Moved again while this unit was asked for: never composed
                // across units — the unit it stands in now is asked for.
                if (usesRate && rate === undefined) {
                    askRate();
                } else {
                    asking = false;
                    refresh();
                }
                return;
            }
            asking = false;
            if (fresh !== undefined && fresh.rate !== undefined) {
                rate = fresh;
                rateUnit = unit;
                payWhy = undefined;
            } else {
                payWhy = fresh?.why ?? 'no-answer';
            }
            const focused = focusedIn(wrap);
            const before = shownSats;
            refresh();
            // The figure this answer puts on screen is a change like a
            // re-read's (CRITIC-CARRYOVER-4 item 6): the grace starts when
            // it is painted, not at the recompose that asked for it.
            if (shownSats !== undefined && shownSats !== before) {
                stamp();
            }
            keepFocusIn(wrap, [valve, why], focused, head);
        });
    };

    /**
     * The sheet recomposed in place from the record as it stands, after a
     * move in what the buyer pays: the figure, the quote, the surcharge, the
     * rate row, both links, the code and the restated figure — one bigint,
     * as ever (`refresh`) — or, for a record gone or no longer painted as a
     * quote, nothing composed at all. A return to the record the sheet was
     * opened on is recomposed the same way and keeps its line: the figure
     * on screen changed (CRITIC-CARRYOVER-4 item 2). Every such change is
     * stamped (`stamp`), spoken, and opens the grace; a re-read that moved
     * nothing on screen — a record this page cannot show replaced by
     * another it cannot show — changes nothing, says nothing and answers
     * false, so a press over it goes on.
     */
    const recompose = (now: RecordsNow, current: TokenPrice | undefined): boolean => {
        const focused = focusedIn(wrap);
        const was = movedUnder;
        const wasLost = lost();
        const quoted =
            current !== undefined &&
            quotedItems({ ...view, prices: now.prices }).some((row) => row.tokenId === tokenId);
        if (current === undefined || !quoted) {
            movedUnder = current === undefined ? 'gone' : 'unshown';
        } else {
            price = current;
            usesRate = price.code !== XEC_PRICE_CODE;
            const unitMoved = usesRate && rateUnit !== price.code;
            if (rateUnit !== price.code) {
                // A rate read for another unit composes nothing here.
                rate = undefined;
                rateUnit = undefined;
                payWhy = undefined;
                outcome = undefined;
            }
            mountRateRow();
            takeMargins();
            movedUnder = 'changed';
            // Only a unit the sheet holds no rate for is asked, and only
            // when no ask is already out: a feed that did not answer for
            // the same unit is the refresh control's to ask again.
            if (unitMoved && askingUnit === undefined) {
                askRate();
            }
        }
        if (wasLost && lost() && was === movedUnder) {
            return false;
        }
        composedAt += 1;
        // In place, no press was made: the line asks for none. The record's
        // line is the newer one now.
        pressedLine = false;
        lineFrom = 'record';
        refresh();
        stamp();
        speakRecompose(wrap, [lost() ? lostBox : valve], focused, head);
        return true;
    };

    /**
     * The seller's record as the app holds it now, taken onto the sheet.
     * Asked whenever a re-read lands while the sheet holds the paint
     * (`payRecordChecks`), at every press, and after every await that
     * precedes a figure.
     *
     * True when what the buyer pays moved since the sheet last saw the
     * record (`seen`) — the figure, the unit or the surcharge, the record
     * gone, or a record gone that came back (`movedRecords`) — and the sheet
     * was recomposed in place from the record as it stands (`recompose`),
     * a change on screen. A record that asks the same payment but changed
     * its tolerance, its words or its clock is taken in place with no line
     * and no stop (the owner, 2026-09-25); the valve then measures against
     * the margin the record states now. A record that came back to what the
     * sheet was opened on is a change like any other (CRITIC-CARRYOVER-4
     * item 2). A read that stopped at our cap before this token has not
     * moved it (`movedRecords`), so a record the sheet saw leave stays gone.
     */
    const recheck = (): boolean => {
        const now = handlers.onPayRecords?.();
        if (now === undefined) {
            return false;
        }
        // Not reached by a read that stopped at our cap, or no definite read
        // at all: nothing to take.
        const current = now.known ? now.prices?.get(tokenId) : undefined;
        if (current !== undefined) {
            const words = now.descriptions?.get(tokenId);
            if (words !== wordsShown) {
                wordsShown = words;
                const next = wordsNode(words);
                if (said !== null && next !== null) {
                    said.replaceWith(next);
                } else if (said !== null) {
                    said.remove();
                } else if (next !== null) {
                    valve.before(next);
                }
                said = next;
                if (said !== null) {
                    said.hidden = lost();
                }
                headNote = words === undefined || words === '' ? copy.QUOTE_NO_WORDS_LINE : '';
                paintHead(head, lost() ? undefined : { title: named.title, sub: headNote });
            }
            const ageNow = quoteAgeNode({ ...view, quoteTimes: now.quoteTimes }, tokenId, 'p', 'fine');
            if (ageNow?.textContent !== age?.textContent) {
                if (age !== null && ageNow !== null) {
                    age.replaceWith(ageNow);
                } else if (age !== null) {
                    age.remove();
                } else if (ageNow !== null) {
                    minted.before(ageNow);
                }
                age = ageNow;
            }
        }
        if (movedRecords(new Map([[tokenId, seen]]), now).length > 0) {
            seen = current;
            return recompose(now, current);
        }
        if (current === undefined || lost()) {
            return false;
        }
        if (!samePrice(price, current)) {
            seen = current;
            price = current;
            takeMargins();
            refresh();
        }
        return false;
    };
    at.registerCheck((): void => {
        recheck();
    });

    /** A change of the record stands on the valve's line: one in place, or on the sheet this one replaced. */
    const recordLineStands = (): boolean => movedUnder === 'changed' || recordMoved;
    /** The valve's own outcome stands on the line: newer than any record change (`lineFrom`), or alone. */
    const rateLineStands = (): boolean => outcome !== undefined && (lineFrom === 'rate' || !recordLineStands());

    const refresh = (): void => {
        at.clearQrTimer();
        const gone = lost();
        // One bigint: the quote converted, then the seller's surcharge on top
        // (rounded up, both steps), and that same number feeds the figure,
        // both links and the code below. Nothing at all over a record that
        // left.
        const sats = gone
            ? undefined
            : satsWithSurcharge(satsForQuote(price, quantity, rate?.rate), price.surchargePct);
        const memoHex = encodePaymentMemoHex(tokenId, quantity);
        const subDust = sats !== undefined && sats < DUST_SATS;
        const composable = sats !== undefined && memoHex !== undefined;
        const bip21 = composable ? payBip21(address, sats, memoHex) : undefined;
        const cashtab = composable ? cashtabPayUrl(address, sats, memoHex) : undefined;
        const pay = composable ? payECashPayUrl(address, sats, memoHex) : undefined;
        shownSats = sats;

        // A record gone or no longer painted as a quote: the head, one
        // sentence, the way out — the shape the rebuilt sheet has.
        if (gone && lostBox.parentNode === null) {
            head.after(lostBox);
        } else if (!gone) {
            lostBox.remove();
        }
        lostBox.textContent =
            movedUnder === 'unshown'
                ? walletWasOpened
                    ? copy.PAY_QUOTE_UNSHOWN_OPENED
                    : copy.PAY_QUOTE_UNSHOWN
                : movedUnder === 'gone'
                  ? walletWasOpened
                      ? copy.PAY_QUOTE_GONE_OPENED
                      : copy.PAY_QUOTE_GONE
                  : '';
        paintHead(head, gone ? undefined : { title: named.title, sub: headNote });
        card.hidden = gone;
        qtyRow.hidden = gone;
        acts.hidden = gone;
        final.hidden = gone;
        howFold.hidden = gone;
        if (said !== null) {
            said.hidden = gone;
        }

        figureRow.hidden = sats === undefined;
        // The figure and its row's step on the ladder, one call (`paintCardFigure`).
        paintCardFigure(figureRow, figure, sats === undefined ? '' : formatXec(sats));
        cap.textContent = sats === undefined ? copy.PAY_CAP_QUOTE : copy.PAY_CAP_SIGNS;
        /*
         * With a figure, the quote sits under it labelled as the seller's; an
         * XEC quote **is** the figure, so restating it would print one number
         * twice and the line says where it came from instead. With no figure
         * at all the quote is the only thing there is to show, and it takes
         * the top of the card.
         */
        const added = price.surchargePct;
        // An XEC quote IS the figure, so the note stands in for a restated
        // number — until a surcharge makes the figure above something this
        // page computed: then the quote is printed as written, or the note
        // would attach "seller's quote" to this page's arithmetic (critic,
        // 2026-09-21).
        quote.textContent = !usesRate
            ? added === undefined
                ? copy.PAY_XEC_QUOTE_NOTE
                : copy.payQuoteAsWritten(quoteFigure(price))
            : sats === undefined
              ? quoteFigure(price)
              : added === undefined
                ? copy.payQuoteEquals(quoteFigure(price))
                : copy.payQuoteAsWritten(quoteFigure(price));
        // The surcharge line follows the quote whenever the record carries
        // one, on every unit: an XEC quote has no rate but still has the
        // percent, and the figure above already includes it.
        surcharge.hidden = added === undefined;
        surcharge.textContent =
            added === undefined ? '' : copy.paySurchargeLine(added, quoteFigure(surchargedQuote(price)));

        // Any ask out — the open's, one this sheet made for a moved unit,
        // the refresh control's own (CRITIC-CARRYOVER-8 item 3) or the
        // valve's (CRITIC-CARRYOVER-9 item 2).
        const askingNow = asking || refreshAsking || valveAsking;
        if (usesRate) {
            const glance = formatXecRate(rate?.rate, price.code);
            // No rate and no ask out: the row stays for its refresh control,
            // the way on the sentence under it promises ("until a price
            // arrives"; CRITIC-CARRYOVER-7 item 3), its label empty. While an
            // ask is out the control is hidden, whatever the row shows.
            rateRow.hidden = glance === undefined && (rate !== undefined || askingNow);
            refreshRate.hidden = askingNow;
            rateLabel.textContent =
                glance === undefined || rate === undefined
                    ? ''
                    : copy.payRateLine(
                          glance,
                          formatTriedAt(rate.atMs),
                          // Both feeds price a USD quote; only the first
                          // prices any other unit (`judgeQuoteRates`).
                          copy.rateSources(rate.check, price.code === DEFAULT_FIAT_CODE),
                      );
        }
        why.hidden = sats !== undefined && !subDust;
        why.textContent = subDust
            ? copy.PAY_SUB_DUST
            : sats === undefined
              ? askingNow
                  ? copy.PAY_RATE_ASKING
                  : copy.PAY_RATE_WHY_TEXT[payWhy ?? 'no-answer']
              : '';

        const linked = cashtab !== undefined && pay !== undefined;
        webUrl = cashtab;
        appUrl = pay;
        web.hidden = !linked;
        app.hidden = !linked;
        // After the price moved the control restates the figure it will open,
        // composed from the same satoshis as the figure and both URLs — the
        // rate after a valve, the record after a re-read or a press — and
        // once the figure has changed under the sheet it never goes back to
        // the plain control, whatever the valve says after
        // (CRITIC-CARRYOVER-4 item 2).
        web.textContent =
            (movedUnder === 'changed' ||
                recordMoved ||
                changedAtMs !== undefined ||
                outcome === 'moved' ||
                outcome === 'disagree') &&
            sats !== undefined
                ? copy.payFigure(formatXec(sats))
                : copy.PAY_CASHTAB;
        valve.hidden = movedUnder !== 'changed' && outcome === undefined && !recordMoved;
        // In place, no press was made: the first clause alone (the owner,
        // 2026-09-25, CRITIC-CARRYOVER-3 item 2). After a PAY press this
        // sheet absorbed, the owner's whole sentence — only while a Pay
        // control stands to press again (CRITIC-CARRYOVER-4 item 4).
        const recordLine =
            pressedLine && linked ? copy.PAY_QUOTE_CHANGED : copy.PAY_QUOTE_CHANGED_UNPRESSED;
        // The newer of the two lines (`lineFrom`), asking for the Pay press
        // only where a Pay control stands (`valveLine`).
        const standing = rateLineStands() ? outcome : undefined;
        valve.textContent =
            standing !== undefined
                ? valveLine(standing, linked, opened)
                : recordLineStands()
                  ? recordLine
                  : '';
        if (gone) {
            valve.hidden = true;
        }
        // A control with no destination is not a control: the role comes off
        // with the destination, so nothing on screen offers a press that does
        // nothing.
        if (linked) {
            web.setAttribute('data-role', 'pay-cashtab');
            app.setAttribute('data-role', 'pay-wallet');
        } else {
            web.removeAttribute('data-role');
            app.removeAttribute('data-role');
        }

        /*
         * The code has the rate's own lifetime. A phone can scan it an hour
         * after it was painted, and the amount inside it came from a rate that
         * has moved since — so it is taken away rather than left scannable,
         * and a timer does that without anyone touching the page. An XEC quote
         * never ages: no rate is involved in it at all. A record that moved
         * under the sheet is recomposed into it (`recompose`), so what a
         * phone reads is the record as the page holds it now.
         */
        const aged =
            usesRate && rate !== undefined && Date.now() - rate.atMs >= PAY_RATE_MAX_AGE_MS;
        qrFold.hidden = bip21 === undefined;
        if (bip21 !== undefined && !aged && fitsQr(bip21)) {
            const box = el('div', 'pay-qr');
            box.setAttribute('data-role', 'pay-qr');
            box.append(qrSvg(bip21, copy.PAY_QR_ALT), roled(el('p', 'fine', copy.PAY_QR_LEDE), 'pay-qr-lede'));
            qrBody.replaceChildren(box);
            if (usesRate && rate !== undefined) {
                const left = rate.atMs + PAY_RATE_MAX_AGE_MS - Date.now();
                at.armQrTimer(refresh, Math.max(left, 0));
            }
        } else if (bip21 !== undefined) {
            qrBody.replaceChildren(roled(el('p', 'fine', copy.PAY_QR_STALE), 'pay-qr-stale'));
        } else {
            qrBody.replaceChildren();
        }
    };

    /**
     * The press-time valve. A frozen rate older than `PAY_RATE_MAX_AGE_MS` is
     * refetched **on the press**, and the press opens nothing afterwards: a
     * second press is always required.
     *
     * That is the platform, not caution about the market. WebKit blocks
     * `window.open` after an awaited fetch as a matter of course, and a link
     * opened with `noopener` returns `null` whether it was blocked or not — so
     * an auto-open would be a silent no-op on every iPhone, with a buyer
     * pressing a control that appears to do nothing. The change lands on the
     * press and never under the cursor.
     */
    /**
     * A Pay press that opened nothing because the figure changed under it:
     * the line says so in the owner's whole sentence (a Pay control stands
     * to press again), it is spoken, and the sheet is handed back to be
     * painted again from the records as they stand — carrying the later of
     * its two graces (`handBack`), so the second tap of a double tap is
     * absorbed too, and a rate answer's grace outlives the repaint
     * (CRITIC-CARRYOVER-6 item 1).
     */
    const absorbPress = (): void => {
        pressedLine = true;
        opened = false;
        refresh();
        speakRecompose(wrap, [lost() ? lostBox : valve], undefined, head);
        handBack(true);
    };
    /**
     * A Pay press inside the grace of a rate answer that moved the figure
     * (`rateChangedAtMs`): it opens nothing, and it is absorbed here, in
     * place — the valve's line, which already asks for the press again, is
     * spoken once more, and nothing is handed to the app (CRITIC-CARRYOVER-5
     * item 1). The app does not carry the valve's outcome, so a repaint
     * from it would drop the line the buyer is reading.
     */
    const absorbRatePress = (): void => {
        // A Pay press that opened nothing: after an open, its line may ask
        // for the press again.
        if (opened) {
            opened = false;
            refresh();
        }
        speakRecompose(wrap, [valve], undefined, head);
    };
    const armValve = (control: HTMLButtonElement, destination: () => string | undefined): void => {
        control.addEventListener('click', (event) => {
            if (control.hidden) {
                return;
            }
            // The second tap of the double tap that opened this sheet
            // (`PAY_OPEN_GUARD_MS`): ignored silently — no line, no
            // announcement, nothing asked, nothing handed back.
            if (insideOpenGuard(event, view.payOpenedAt)) {
                return;
            }
            // The seller's record first (the critic's final merge, item 11):
            // a figure the page no longer holds as their quote is not opened
            // from this press, and neither is one that changed under the
            // sheet within the grace before the press was made
            // (`insideGrace`, on the press's own time) — a double tap
            // included. The sheet is handed back, painted again from the
            // record as it stands, says so, and a press after the grace is
            // the one that opens — the moved-rate valve's shape, for the
            // other input. A record that changed only its margin or its words
            // is taken in place (`recheck`) and the press goes on. The scan
            // code is no press: a re-read recomposes it in place the moment
            // the record moves (`payRecordChecks`), so what a phone can read
            // is the record as the page holds it.
            if (recheck() || insideGrace(event, changedAtMs)) {
                absorbPress();
                return;
            }
            // And inside the grace of a rate answer that moved the figure —
            // the valve's own, or the refresh control's: a double tap over
            // the valve is two presses, and the second was made over a
            // figure painted a moment before (CRITIC-CARRYOVER-5 item 1).
            if (insideGrace(event, rateChangedAtMs)) {
                absorbRatePress();
                return;
            }
            // The link is read AFTER the record check (CRITIC-CARRYOVER-4
            // item 7): whatever `recheck()` put on screen, the press opens
            // that, never a link composed before it.
            const url = destination();
            if (url === undefined) {
                return;
            }
            if (!usesRate || rate === undefined || Date.now() - rate.atMs <= PAY_RATE_MAX_AGE_MS) {
                // Synchronously, inside the buyer's own press — the one open a
                // browser treats as theirs. `noreferrer` on top of `noopener`;
                // the origin's `Referrer-Policy: no-referrer` header is the belt
                // behind it.
                window.open(url, '_blank', 'noopener,noreferrer');
                // A wallet opened: there is no "again" left to ask for, on
                // the record's line or the valve's (CRITIC-CARRYOVER-7 item 2).
                const asked = pressedLine || (outcome !== undefined && !opened);
                pressedLine = false;
                opened = true;
                walletWasOpened = true;
                if (asked) {
                    refresh();
                }
                handlers.onPayWalletOpened?.();
                return;
            }
            // One ask at a time (CRITIC-CARRYOVER-9 item 2): while any ask is
            // out — the open's, a moved unit's, the refresh control's or this
            // valve's own — a Pay press over an aged rate sends nothing, and
            // the answer lands with a line that asks for the press again.
            if (asking || refreshAsking || valveAsking) {
                return;
            }
            // The valve's refetch counts as asking: the refresh control
            // leaves until the answer. Painted before `opened` drops, so the
            // line on screen does not change while the feeds are asked.
            valveAsking = true;
            refresh();
            // A Pay press that opens nothing: the valve's answer below may
            // ask for the press again.
            opened = false;
            // Measured on the figure this sheet composes — surcharge included —
            // through the verdict both pay sheets share (`settleValve`).
            const before = satsWithSurcharge(satsForQuote(price, quantity, rate.rate), price.surchargePct);
            const at = composedAt;
            void (async () => {
                const fresh = await askForRate(handlers, () => {
                    valveAsking = false;
                });
                // A sheet a repaint replaced while the feeds were asked marks
                // nothing and composes nothing: a fresh sheet on the same item
                // is not this one (the critic, 2026-09-25, item 7).
                if (!wrap.isConnected) {
                    return;
                }
                // A record that moved during the ask: the fresh rate is read
                // for the unit the app holds now, which may not be the one
                // `before` was measured in, so nothing is composed from it
                // here and the sheet is handed back — a Pay press did it.
                if (recheck() || composedAt !== at) {
                    // Unless a later press opened a wallet over the figure
                    // the move put on screen (`opened`, which this ask's own
                    // press took off): there is no "again" left to ask for,
                    // and this press came before that open, so it takes
                    // nothing off. The line stands as the open left it, and
                    // the sheet is handed back as no Pay press would hand it
                    // (CRITIC-CARRYOVER-10 item 1).
                    if (opened) {
                        refresh();
                        handBack(false);
                        return;
                    }
                    absorbPress();
                    return;
                }
                const settled = settleValve(
                    fresh,
                    before,
                    (r) => satsWithSurcharge(satsForQuote(price, quantity, r), price.surchargePct),
                    price.tolerancePct,
                );
                rate = settled.rate;
                asking = false;
                payWhy = settled.payWhy;
                outcome = settled.outcome;
                // Newer than any change in place: its line stands.
                lineFrom = 'rate';
                // The answer's figure is a change on screen: the grace
                // starts when it is painted (`rateChangedAtMs`).
                refreshAfterRate();
            })();
        });
    };
    armValve(web, () => webUrl);
    armValve(app, () => appUrl);

    // No Pay press: a move it finds is handed back with a line that asks
    // for no press (CRITIC-CARRYOVER-4 item 4).
    refreshRate.addEventListener('click', () => {
        // One ask at a time (CRITIC-CARRYOVER-8 item 3): the control is
        // hidden while any ask is out — the valve's included
        // (CRITIC-CARRYOVER-9 item 2) — and a press that reaches it anyway
        // sends nothing.
        if (refreshAsking || asking || valveAsking) {
            return;
        }
        if (recheck()) {
            handBack(false);
            return;
        }
        const at = composedAt;
        // Asking, said before the await: the control leaves, a card with no
        // figure says the feeds are being asked, and focus stays in the
        // dialog (`keepFocusIn`) — parked, and given back to the control
        // with the answer unless the buyer or the answer moved it since.
        const focused = focusedIn(wrap);
        refreshAsking = true;
        refresh();
        keepFocusIn(wrap, [why], focused, head);
        const parked = focused === refreshRate ? focusedIn(wrap) : undefined;
        void (async () => {
            const fresh = await askForRate(handlers, () => {
                refreshAsking = false;
            });
            // A sheet a repaint replaced while the feeds were asked marks
            // nothing and composes nothing: a fresh sheet on the same item
            // is not this one (the critic, 2026-09-25, item 7).
            if (!wrap.isConnected) {
                return;
            }
            if (recheck() || composedAt !== at) {
                // The ask is no longer out, on the sheet handed back too.
                refresh();
                handBack(false);
                return;
            }
            const settled = settleValve(
                fresh,
                undefined,
                (r) => satsWithSurcharge(satsForQuote(price, quantity, r), price.surchargePct),
                price.tolerancePct,
            );
            rate = settled.rate;
            asking = false;
            payWhy = settled.payWhy;
            // A refresh is never a "move": there was no figure to move from.
            outcome = settled.outcome === 'moved' ? 'refreshed' : settled.outcome;
            lineFrom = 'rate';
            refreshAfterRate();
            giveFocusBack(wrap, refreshRate, parked);
        })();
    });

    refresh();
    return wrap;
}

/** Which of the three row modes a quote row paints in (2026-09-21). */
type SelectionMode = 'plain' | 'in' | 'apart';

function selectionModeOf(view: StallView, item: QuotedItem): SelectionMode {
    if (view.selectionOpen !== true) {
        return 'plain';
    }
    const unit = selectionUnit(view.selection ?? new Map(), view.prices);
    return unit !== undefined && item.price.code !== unit ? 'apart' : 'in';
}

/**
 * A quote's figure times a count, in the seller's unit — the quote AS
 * WRITTEN, so the "=" on the row is true; the record's own surcharge is
 * the row's `quote-surcharge` line above it and the strip's note, and the
 * several-items sheet prints the same line the same way (the critic,
 * 2026-09-21: the first cut printed `2 × $5.00 = $10.50`).
 */
function lineFigure(price: TokenPrice, count: bigint): string {
    return quoteFigure({ ...price, amount: price.amount * count });
}

/**
 * The row's selection line: "count × quote = line" and the stepper, or the
 * question "−" from one asks, or the sentence that a row in another unit
 * pays on its own. `.step` is its own class — every look re-states `.mini`
 * at (0,2,0) and would win on source order — and each control carries a
 * focus key, or a stranger's dust drops focus mid-count. The entrance
 * animates only on the paint after the press (`selectionEntered`), never
 * on a repaint.
 */
function selectionLineNode(
    view: StallView,
    item: QuotedItem,
    mode: SelectionMode,
    name: string,
    handlers: StallHandlers,
): HTMLElement {
    const line = el('div', 'sel-line');
    line.setAttribute('data-role', 'selection-line');
    if (view.selectionEntered === true) {
        line.classList.add('sel-enter');
        const at = quotedItems(view).findIndex((row) => row.tokenId === item.tokenId);
        line.style.setProperty('--sel-i', String(Math.max(at, 0)));
    }
    if (mode === 'apart') {
        line.append(el('span', 'sel-sub', copy.selectionApart(item.price.code.toUpperCase())));
        return line;
    }
    const selection = view.selection ?? new Map<string, bigint>();
    const count = selection.get(item.tokenId) ?? 0n;
    const ask = view.selectionAsk;
    if (ask?.kind === 'remove' && ask.tokenId === item.tokenId) {
        line.classList.add('sel-ask');
        line.append(el('span', 'sel-q', copy.selectionAskRemove(name)));
        const yn = el('span', 'sel-yn');
        const yes = el('button', 'mini', copy.SELECTION_YES);
        yes.type = 'button';
        yes.setAttribute('data-role', 'selection-yes');
        yes.setAttribute('data-focus-key', `selection-yes:${item.tokenId}`);
        yes.addEventListener('click', () => handlers.onSelectionSet?.(item.tokenId, 0n));
        const no = el('button', 'mini another', copy.SELECTION_NO);
        no.type = 'button';
        no.setAttribute('data-role', 'selection-no');
        no.setAttribute('data-focus-key', `selection-no:${item.tokenId}`);
        no.addEventListener('click', () => handlers.onSelectionAsk?.(undefined));
        yn.append(yes, no);
        line.append(yn);
        return line;
    }
    const sub = el('span', count > 0n ? 'sel-sub in' : 'sel-sub');
    if (count > 0n) {
        // Each figure from `STRIP_BREAK_CHARS` breaks after a comma (round
        // 3, the critic's P2-2: an eight-byte line ran under the stepper on
        // Neo at 360 and 390; round 4, P3-4: from 18 characters, so a unit
        // never stands alone on a line).
        const quoted = quoteFigure(item.price);
        const line = lineFigure(item.price, count);
        moneyLine(sub, copy.selectionLine(count.toString(), quoted, line), [quoted, line]);
    } else {
        sub.textContent = copy.SELECTION_NOT_CHOSEN;
    }
    // The chosen line is money — "2 × $5.00 = $10.00", the figure a buyer
    // adds up before Pay — and wears its own role, which the layout probe
    // protects and reads whole (`layout/moneySet.ts`); the unchosen note is
    // words.
    sub.setAttribute('data-role', count > 0n ? 'selection-figure' : 'selection-sub');
    const stepper = el('span', 'sel-step');
    const fewer = el('button', 'step');
    fewer.type = 'button';
    fewer.setAttribute('aria-label', copy.selectionFewer(name, count.toString()));
    fewer.setAttribute('data-role', 'selection-fewer');
    fewer.setAttribute('data-focus-key', `selection-step:${item.tokenId}:fewer`);
    fewer.append(glyph('minus'));
    fewer.disabled = count === 0n;
    fewer.addEventListener('click', () => {
        if (count === 1n) {
            handlers.onSelectionAsk?.({ kind: 'remove', tokenId: item.tokenId });
        } else {
            handlers.onSelectionSet?.(item.tokenId, count - 1n);
        }
    });
    const shown = el('b', 'step-n', count.toString());
    // No `aria-live`: this node is rebuilt with the paint it would announce
    // (`announce`'s docblock); the count rides the two buttons' names.
    shown.setAttribute('aria-hidden', 'true');
    shown.setAttribute('data-role', 'selection-count');
    if (view.selectionBumped === item.tokenId) {
        shown.classList.add('bump');
    }
    const more = el('button', 'step');
    more.type = 'button';
    more.setAttribute('aria-label', copy.selectionMore(name, count.toString()));
    more.setAttribute('data-role', 'selection-more');
    more.setAttribute('data-focus-key', `selection-step:${item.tokenId}:more`);
    more.append(glyph('plus'));
    // The cap counts distinct items: a new entry past it is refused, a
    // count on an item already in never is.
    more.disabled = count === 0n && selection.size >= MAX_SELECTION_ENTRIES;
    more.addEventListener('click', () => handlers.onSelectionSet?.(item.tokenId, count + 1n));
    stepper.append(fewer, shown, more);
    line.append(sub, stepper);
    return line;
}

/**
 * The sentence naming the chosen items a re-read took out
 * (`view.selectionDropped`), or nothing: the strip and the sheet say which
 * item left (the critic, 2026-09-25, item 4).
 */
function selectionDroppedLine(view: StallView): string | undefined {
    const dropped = view.selectionDropped;
    if (dropped === undefined || dropped.length === 0) {
        return undefined;
    }
    return copy.selectionDroppedItems(
        copy.itemNames(dropped.map((tokenId) => tokenName(view.tokens, tokenId))),
        dropped.length,
    );
}

/**
 * The "Pay several" strip: the tabs' own dress (`.seg`), in flow under the
 * rail tabs and never sticky. Closed, it is the control and a hint; open,
 * the tray unfolds under it (phone) or beside it (desk) with the chosen
 * names, the count and Clear, the total in the seller's unit with its
 * surcharge note, and Pay. **The tray's contents are not built while it is
 * closed** (D14): a `0fr` row with `overflow: hidden` keeps its children
 * focusable. The total is a GLANCE — computed from the records for the eye
 * and never for a link; the sheet is where a figure freezes.
 */
function selectionStrip(view: StallView, handlers: StallHandlers): HTMLElement {
    const open = view.selectionOpen === true;
    const selection = view.selection ?? new Map<string, bigint>();
    const strip = el('div', 'seg sel-strip');
    strip.setAttribute('role', 'group');
    strip.setAttribute('aria-label', copy.SELECTION_LABEL);
    strip.setAttribute('data-role', 'selection-strip');
    strip.classList.toggle('is-open', open);
    if (view.selectionEntered === true) {
        strip.classList.add('sel-enter');
    }
    const count = Number(selectionCount(selection));
    const toggle = el('button', 'seg-b sel-btn', open && count > 0 ? copy.selectionOpenCount(count) : copy.SELECTION_OPEN);
    toggle.type = 'button';
    toggle.setAttribute('aria-pressed', open ? 'true' : 'false');
    toggle.setAttribute('data-role', 'selection-toggle');
    toggle.setAttribute('data-focus-key', 'selection-toggle');
    toggle.addEventListener('click', () => handlers.onToggleSelection?.());
    const hint = el('span', 'sel-hint', copy.SELECTION_HINT);
    const tray = el('div', 'sel-tray');
    tray.setAttribute('aria-hidden', open ? 'false' : 'true');
    const trayIn = el('div', 'sel-tray-in');
    tray.append(trayIn);
    if (open) {
        const droppedLine = selectionDroppedLine(view);
        if (droppedLine !== undefined) {
            const dropped = el('p', 'fine sel-dropped', droppedLine);
            dropped.setAttribute('data-role', 'selection-dropped');
            trayIn.append(dropped);
        }
        if (count === 0) {
            trayIn.append(el('div', 'sel-empty', copy.SELECTION_EMPTY));
        } else {
            const sum = el('div', 'sel-sum');
            // Every chosen item by name, the rows' own and then any this read
            // did not reach that the view can name (`chosenIsNamed`); the
            // rest are counted by the sentence below, never named by an id.
            const unread = unreadChosen(selection, view);
            const names = [
                ...quotedItems(view)
                    .filter((item) => (selection.get(item.tokenId) ?? 0n) > 0n)
                    .map((item) => item.tokenId),
                ...unread.map((u) => u.tokenId).filter((tokenId) => chosenIsNamed(view, tokenId)),
            ]
                .map((tokenId) => `${quoteNaming(view, tokenId).title} ×${selection.get(tokenId)!.toString()}`)
                .join(' · ');
            const namesNode = el('span', 'sel-names', names);
            namesNode.setAttribute('data-role', 'selection-names');
            sum.append(namesNode);
            const countCell = el('span', 'sel-count');
            countCell.append(el('span', undefined, copy.selectionCountLine(count)));
            const clear = el('button', 'mini another sel-clear', copy.SELECTION_CLEAR);
            clear.type = 'button';
            clear.setAttribute('aria-label', copy.SELECTION_CLEAR_LABEL);
            clear.setAttribute('data-role', 'selection-clear');
            clear.setAttribute('data-focus-key', 'selection-clear');
            clear.addEventListener('click', () => handlers.onSelectionAsk?.({ kind: 'clear' }));
            countCell.append(clear);
            sum.append(countCell);
            if (unread.length > 0) {
                // In place of the total and Pay: a total over part of a
                // choice is a figure for items nobody picked on their own.
                // Said per reason, and nothing while the records are still
                // being read — the rail already says so, and "could not read"
                // over a read in flight is our failure announced early.
                const failed = unread.filter((u) => u.why === 'unread').length;
                const capped = unread.filter((u) => u.why === 'capped').length;
                const lines = [
                    ...(failed > 0 ? [copy.selectionUnread(failed)] : []),
                    ...(capped > 0 ? [copy.selectionCapped(capped)] : []),
                ];
                if (lines.length > 0) {
                    const said = el('span', 'sel-unread', lines.join(' '));
                    said.setAttribute('data-role', 'selection-unread');
                    sum.append(said);
                }
            } else {
                const glance = selectionGlance(selection, view.prices);
                const totalBlock = el('span', 'sel-totalblk');
                const total = el('b', 'sel-total');
                // From `STRIP_BREAK_CHARS` the total breaks after a comma
                // (round 3, the critic's P2-2: an eight-byte total ran off
                // the strip's left edge at 360, its leading digits gone;
                // round 4, P3-4: from 18, where ` XEC` first stood alone).
                const totalFigure = glance === undefined ? '' : quoteFigure(glance);
                moneyFigure(total, totalFigure, totalFigure.length >= STRIP_BREAK_CHARS);
                markFigureStep(totalBlock, totalFigure);
                total.setAttribute('data-role', 'selection-total');
                totalBlock.append(total);
                if (selectionHasSurcharge(selection, view.prices)) {
                    totalBlock.append(el('small', 'sel-note', copy.SELECTION_NOTE_SURCHARGE));
                }
                sum.append(totalBlock);
                const pay = el('button', 'buy pay-btn sel-pay', copy.SELECTION_PAY);
                pay.type = 'button';
                pay.setAttribute('data-role', 'pay-several-open');
                pay.setAttribute('data-focus-key', 'pay-several-open');
                pay.addEventListener('click', () => handlers.onOpenPaySeveral?.());
                sum.append(pay);
            }
            trayIn.append(sum);
            if (selection.size >= MAX_SELECTION_ENTRIES) {
                trayIn.append(el('p', 'fine sel-full', copy.selectionFull(MAX_SELECTION_ENTRIES)));
            }
            if (view.selectionAsk?.kind === 'clear') {
                // Under the summary it is about, never in its place (D13).
                const ask = el('div', 'sel-ask');
                ask.setAttribute('data-role', 'selection-ask');
                ask.append(el('span', 'sel-q', copy.SELECTION_ASK_CLEAR));
                const yn = el('span', 'sel-yn');
                const yes = el('button', 'mini', copy.SELECTION_YES);
                yes.type = 'button';
                yes.setAttribute('data-role', 'selection-yes');
                yes.setAttribute('data-focus-key', 'selection-yes:clear');
                yes.addEventListener('click', () => handlers.onSelectionClear?.());
                const no = el('button', 'mini another', copy.SELECTION_NO);
                no.type = 'button';
                no.setAttribute('data-role', 'selection-no');
                no.setAttribute('data-focus-key', 'selection-no:clear');
                no.addEventListener('click', () => handlers.onSelectionAsk?.(undefined));
                yn.append(yes, no);
                ask.append(yn);
                trayIn.append(ask);
            }
        }
    }
    strip.append(toggle, hint, tray);
    return strip;
}

/**
 * The valve's verdict after a press-time refetch, shared by the two pay
 * sheets (`paySheet`'s `armValve` and its refresh control, and
 * `paySeveralSheet`'s) so they cannot disagree about what a fresh answer
 * means: a refused answer is its own outcome (the same collapse the mount
 * path refuses must not come back on the press), two feeds disagreeing
 * outranks a move (the stronger doubt about the one figure the buyer is
 * about to sign), and a move is measured against the stated tolerance — the
 * selection's tightest, the app's default counted for an item that states
 * none.
 */
/**
 * A sheet's own rate ask — the valve's or the refresh control's — with its
 * flag cleared however the ask ends (CRITIC-CARRYOVER-10 item 6): in a
 * `finally`, so an ask that rejects cannot leave the sheet asking for good,
 * its refresh control hidden and every Pay press over an aged rate sending
 * nothing. A rejection is a feed that did not answer — `undefined`, which
 * the tail then says as such — and never an unhandled one. `readPayRate`
 * does not reject today: this is the belt, not a road.
 */
async function askForRate(handlers: StallHandlers, done: () => void): Promise<PayRateAnswer | undefined> {
    try {
        return await handlers.onPayRate?.(PAY_RATE_TIMEOUT_MS);
    } catch {
        return undefined;
    } finally {
        done();
    }
}

function settleValve(
    fresh: PayRateAnswer | undefined,
    before: bigint | undefined,
    afterOf: (rate: bigint | undefined) => bigint | undefined,
    tolerancePct: number | undefined,
): { rate: StallView['payRate']; payWhy: PayRateWhy | undefined; outcome: PayRateOutcome } {
    const answered = fresh !== undefined && fresh.rate !== undefined ? fresh : undefined;
    const payWhy = answered !== undefined ? undefined : (fresh?.why ?? 'no-answer');
    const after = afterOf(answered?.rate);
    const outcome: PayRateOutcome =
        answered === undefined || after === undefined
            ? payWhy === 'implausible'
                ? 'implausible'
                : 'unavailable'
            : answered.check === 'disagree'
              ? 'disagree'
              : movedPastTolerance(before, after, tolerancePct)
                ? 'moved'
                : 'refreshed';
    return { rate: answered, payWhy, outcome };
}

/**
 * Several items, one payment (2026-09-21). The pay sheet's shape over the
 * chosen lines: the XEC figure the wallet signs, one line per item (the
 * count × the quote as written, and the record's own surcharge line
 * beside it), the total in the seller's unit, the rate row, the no-escrow
 * note, the valve, the two Pay controls, the code and the fine print. No
 * quantity row and no words row — the rows are where those were decided.
 * **One bigint**: `selectionSats` composes every item the way the single
 * sheet composes that item alone, and the figure, both links and the code
 * are that sum. **No memo yet** (`STLP`'s second shape is the build order's
 * step 5), and the fine print says so. Tolerances are per item and shown
 * on each item's own sheet (D4); the valve measures against the tightest.
 */
function paySeveralSheet(
    view: StallView,
    handlers: StallHandlers,
    at: PaySheetRoot,
): HTMLElement {
    const wrap = el('div', 'sheet');
    wrap.setAttribute('data-role', 'pay-several');
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-modal', 'true');
    /** The choice as it was painted; a re-read that took an item out of it takes it out here too, in place (`recompose`). */
    const openedChoice: ReadonlyMap<string, bigint> = view.selection ?? new Map<string, bigint>();
    let selection: ReadonlyMap<string, bigint> = openedChoice;
    /**
     * The records the sheet composes from. A re-read that moves what the
     * buyer pays for a chosen item recomposes the sheet in place from the
     * records as they stand (the owner, 2026-09-25); one that asks the same
     * payment is taken in place with no line: a margin the valve then
     * measures against, never a figure.
     */
    let prices = view.prices;
    const rows = (): QuotedItem[] =>
        quotedItems({ ...view, prices }).filter((item) => (selection.get(item.tokenId) ?? 0n) > 0n);
    const items = rows();
    const address = view.address ?? '';
    const count = Number(selectionCount(selection));
    wrap.setAttribute('aria-label', copy.paySeveralTitle(count));
    if (items.length === 0) {
        // No chosen item is a row. A choice the paint emptied after a press
        // found the records moved is the seller's change, said so, with that
        // no wallet was opened — but only a choice that is really empty
        // (the critic, 2026-09-25, item 2): an item still chosen that this
        // page could not read is our gap, said in the strip's own words, and
        // a live prune that emptied the choice under no press is the empty
        // choice's own line. Said once, in the box, never again under the
        // head (the window, 2026-09-25).
        const unread = unreadChosen(selection, view);
        const failed = unread.filter((u) => u.why === 'unread').length;
        const capped = unread.filter((u) => u.why === 'capped').length;
        const ours = [
            ...(failed > 0 ? [copy.selectionUnread(failed)] : []),
            ...(capped > 0 ? [copy.selectionCapped(capped)] : []),
        ].join(' ');
        // Once a press on this sheet opened a wallet, never "no wallet was
        // opened" (`payWalletWasOpened`; CRITIC-CARRYOVER-8 item 2).
        const empty =
            selection.size === 0
                ? view.payRecordMoved !== undefined
                    ? view.payWalletWasOpened === true
                        ? copy.PAY_SEVERAL_GONE_OPENED
                        : copy.PAY_SEVERAL_GONE
                    : copy.SELECTION_EMPTY
                : ours !== ''
                  ? ours
                  : copy.SELECTION_EMPTY;
        // The lost sheet's one head, the single sheet's (the critic,
        // CARRYOVER-3 item 6): "0 items · one payment" over a choice that
        // may still hold an item this page could not read said nothing
        // true.
        wrap.setAttribute('aria-label', copy.PAY_TITLE);
        wrap.append(sheetHead(copy.PAY_TITLE, '', handlers));
        const said = el('p', 'ctx', empty);
        said.setAttribute('data-role', 'pay-lost');
        wrap.append(said);
        const droppedLine = selectionDroppedLine(view);
        if (droppedLine !== undefined) {
            const dropped = el('p', 'fine', droppedLine);
            dropped.setAttribute('data-role', 'pay-several-dropped');
            wrap.append(dropped);
        }
        wrap.append(payFoot(handlers));
        return wrap;
    }
    /** The unit the choice was made in: a record that moved out of it leaves the choice, never the unit. */
    const unit = selectionUnit(selection, prices);
    const usesRate = unit !== XEC_PRICE_CODE;
    let rate = usesRate ? view.payRate : undefined;
    let payWhy: PayRateWhy | undefined = usesRate ? view.payRateWhy : undefined;
    let asking = usesRate && view.payRateAsking === true;
    /** The single sheet's `refreshAsking`: the refresh control's own ask is out (CRITIC-CARRYOVER-8 item 3). */
    let refreshAsking = false;
    /** The single sheet's `valveAsking`: the valve's own refetch is out (CRITIC-CARRYOVER-9 item 2). */
    let valveAsking = false;
    // The seller's own name when they set one; never the address in a
    // sentence, which `displayName` would fall back to.
    const stallName = view.stallName !== undefined && view.stallName !== '' ? view.stallName : undefined;
    const severalSub = stallName === undefined ? copy.PAY_SEVERAL_SUB_NO_NAME : copy.paySeveralSub(stallName);
    const head = sheetHead(copy.paySeveralTitle(count), severalSub, handlers);
    wrap.append(head);

    const card = el('div', 'pay-amt');
    const cap = el('div', 'pay-cap', copy.PAY_CAP_SIGNS);
    card.append(cap);
    const figureRow = el('div', 'pay-x');
    const figure = el('span', 'pay-x-n', '');
    figure.setAttribute('data-role', 'price');
    figureRow.append(figure, el('span', 'item-u', copy.XEC), lookMark('figure'));
    card.append(figureRow);
    const lines = el('dl', 'pay-lines');
    lines.setAttribute('data-role', 'pay-lines');
    /** One group per chosen row, from the records the sheet composes now. */
    const paintLines = (): void => {
        const groups: HTMLElement[] = [];
        for (const item of rows()) {
            const n = selection.get(item.tokenId)!;
            // One group per item: the name × count, the line's figure, then the
            // record's own lines as further `dd`s (a `dt` may carry several).
            // The sub-lines are NOT inside the figure's `dd`: a column sized by
            // "+5% surcharge · the seller's record" left the name 90px on Neo's
            // mono and "Roasted Beans × 2" broke onto three lines (measured at
            // 390, 2026-09-21); as their own row they span the whole line.
            const line = el('div', 'pay-line');
            line.append(el('dt', undefined, copy.paySeveralLine(quoteNaming(view, item.tokenId).title, n.toString())));
            const value = el('dd', 'pay-line-v');
            const lineFigure = quoteFigure({ ...item.price, amount: item.price.amount * n });
            const figureNode = el('span', 'pay-line-x');
            // A long line's figure takes a row of its own under the name, and
            // past the face's last ceiling it may break after a comma: a
            // 30-character figure beside the name left the name a column of
            // single letters at 360 (2026-10-13). Short lines are untouched.
            const lineTier = cardFigureTier(lineFigure);
            if (lineTier >= 2) {
                line.setAttribute('data-price-tier', String(lineTier));
            }
            moneyFigure(figureNode, lineFigure, lineTier === 3);
            value.append(figureNode);
            line.append(value);
            const surcharge = quoteSurchargeNode(item.price, 'dd', 'pay-line-s');
            if (surcharge !== null) {
                line.append(surcharge);
            }
            // The borrowed-id warning stays where a buyer decides, per item
            // (the single sheet's own rule): the genesis is another wallet's.
            if (view.genesis?.get(item.tokenId) === 'not-attributed') {
                const borrowed = el('dd', 'pay-line-s warn', copy.QUOTE_NOT_MINTED_HERE);
                borrowed.setAttribute('data-role', 'quote-not-minted');
                line.append(borrowed);
            }
            groups.push(line);
        }
        lines.replaceChildren(...groups);
    };
    paintLines();
    card.append(lines);
    // Which chosen item a re-read took out, under the lines it left: the
    // total below is over what stayed. The items this paint's prune took out
    // (`view.selectionDropped`), and any a re-read took out since, in place.
    const dropped = el('p', 'fine', '');
    dropped.setAttribute('data-role', 'pay-several-dropped');
    /** The items a re-read took out of the choice while the sheet was open (`recompose`). */
    let droppedHere: readonly string[] = [];
    /**
     * The dropped line. When taking items out is the whole of what changed
     * the total while this sheet was open — in place, or found on the sheet
     * this paint replaced (an item `payRecordMoved` names that this paint's
     * prune took out), and no chosen item that stayed changed, so no valve
     * line asks the buyer to look — it asks them to check the total (the
     * owner, 2026-09-25, CRITIC-CARRYOVER-3 item 2). The owner's pressed
     * form, "— check the total and press Pay again"
     * (`selectionDroppedCheckPressed`, approved 2026-09-25), only after a
     * PAY press this sheet absorbed, while a Pay control stands, and until
     * a press opens a wallet (`pressedLine`; CRITIC-CARRYOVER-4 item 4):
     * never over a remainder under the dust floor, never after the refresh
     * control.
     */
    const droppedNow = (linked: boolean): string | undefined => {
        const names = [...(view.selectionDropped ?? []), ...droppedHere.filter((t) => !(view.selectionDropped ?? []).includes(t))];
        if (names.length === 0) {
            return undefined;
        }
        const said = copy.itemNames(names.map((tokenId) => tokenName(view.tokens, tokenId)));
        // With every chosen item gone there is no total to check: the lost
        // box says what is left to say.
        if (lostAll) {
            return copy.selectionDroppedItems(said, names.length);
        }
        const tookOut =
            droppedHere.length > 0 || [...changedItems].some((tokenId) => (view.selectionDropped ?? []).includes(tokenId));
        if (tookOut && chosenChanged().length === 0) {
            return pressedLine && linked
                ? copy.selectionDroppedCheckPressed(said, names.length)
                : copy.selectionDroppedCheck(said, names.length);
        }
        return copy.selectionDroppedItems(said, names.length);
    };
    const total = el('div', 'pay-total', '');
    total.setAttribute('data-role', 'pay-total');
    card.append(total);
    const rateRow = el('div', 'pay-rate-row');
    const rateLabel = el('span', 'pay-rate', '');
    rateLabel.setAttribute('data-role', 'rate');
    const refreshRate = el('button', 'mini', copy.PAY_RATE_REFRESH);
    refreshRate.type = 'button';
    refreshRate.setAttribute('data-role', 'pay-refresh');
    refreshRate.setAttribute('data-focus-key', 'pay-refresh');
    rateRow.append(rateLabel, refreshRate);
    if (usesRate) {
        card.append(rateRow);
    }
    const why = roled(el('p', 'fine', ''), 'pay-why');
    why.hidden = true;
    card.append(why);
    card.append(roled(el('p', 'note pay-amt-note', copy.PAY_NOTE_DIRECT), 'pay-direct'));
    wrap.append(card);

    const valve = el('p', 'note', '');
    valve.setAttribute('data-role', 'pay-valve');
    valve.hidden = true;
    wrap.append(valve);

    const how = el('div');
    // Written by `refresh()`, because which of the three sentences is true
    // depends on the record this selection composes: it rides along, it did
    // not fit, or there is none at all.
    const memoLine = el('p', 'fine', copy.PAY_FINE_NO_MEMO);
    memoLine.setAttribute('data-role', 'pay-memo-line');
    how.append(memoLine);
    how.append(roled(el('p', 'fine', copy.PAY_FINE_TOLERANCES_PER_ITEM), 'pay-tolerances-per-item'));
    how.append(roled(el('p', 'fine', copy.PAY_FINE_DELIVERY_SEVERAL), 'pay-delivery'));
    const final = el('p', 'fine', copy.PAY_NOTE_FINAL);
    final.setAttribute('data-role', 'pay-final');

    const acts = el('div', 'acts');
    const web = el('button', 'buy', copy.PAY_CASHTAB);
    web.type = 'button';
    web.setAttribute('data-focus-key', 'pay-cashtab');
    const app = el('button', 'mini another', copy.PAY_OTHER_WALLET);
    app.type = 'button';
    app.setAttribute('data-focus-key', 'pay-wallet');
    let webUrl: string | undefined;
    let appUrl: string | undefined;
    acts.append(web, app);
    wrap.append(acts);

    const qrBody = el('div', 'publish-qr pay-qr-body');
    const qrFold = sheetFold('pay-qr-fold', copy.PAY_QR_FOLD, qrBody);
    (qrFold as HTMLDetailsElement).open = payQrFoldOpens();
    wrap.append(final);
    wrap.append(qrFold);
    const howFold = sheetFold('pay-how', copy.PAY_HOW_FOLD, how);
    wrap.append(howFold);
    wrap.append(payFoot(handlers));
    /** The sentence a choice that emptied under the sheet says, in the box the rebuilt sheet says it in. */
    const lostBox = el('p', 'ctx', copy.PAY_SEVERAL_GONE);
    lostBox.setAttribute('data-role', 'pay-lost');

    let outcome: StallView['payRateOutcome'] =
        view.payRateOutcome ?? (usesRate && rate?.check === 'disagree' ? 'disagree' : undefined);
    /**
     * Every item whose record changed while this sheet was open — a return
     * to the record it was opened on included (CRITIC-CARRYOVER-4 item 2)
     * — seeded from the paint (`payRecordMoved`: in place on the sheet this
     * one replaced, or found by a press or an ask's tail). The valve's line
     * names the ones still chosen, by the owner's per-item form (the critic,
     * 2026-09-25, item 6): one taken out is said by the dropped line and
     * never twice.
     */
    const changedItems = new Set<string>(view.payRecordMoved ?? []);
    /** The chosen items among them, in the choice's order. */
    const chosenChanged = (): string[] => [...selection.keys()].filter((tokenId) => changedItems.has(tokenId));
    const movedNames = (tokens: readonly string[]): string =>
        copy.itemNames(tokens.map((tokenId) => tokenName(view.tokens, tokenId)));
    /**
     * The line asks for the press again only after a PAY press this sheet
     * absorbed, while a Pay control stands, and until a press opens a wallet
     * (the single sheet's `pressedLine`; CRITIC-CARRYOVER-4 item 4).
     */
    let pressedLine = view.payRecordMoved !== undefined && view.payRecordMovedUnpressed !== true;
    /** The single sheet's `opened`: a wallet opened, so the valve's line asks for no press. */
    let opened = view.payWalletOpened === true;
    /** The single sheet's `walletWasOpened`: never taken off, so a lost choice never says no wallet was opened. */
    let walletWasOpened = view.payWalletWasOpened === true;
    /** The records this sheet composes from: every chosen item's, as painted. */
    const composed = new Map<string, TokenPrice>();
    for (const tokenId of selection.keys()) {
        const painted = prices?.get(tokenId);
        if (painted !== undefined) {
            composed.set(tokenId, painted);
        }
    }
    /**
     * Every chosen item's record as the sheet last SAW it (the critic,
     * CARRYOVER-3 item 1), for every item of the choice as it was opened —
     * `undefined` for one it saw leave. A re-read is judged against this and
     * never against `composed` alone, which holds nothing for an item a
     * re-read took out — so an item that comes back, at any figure, is
     * chosen again and composed, rather than left "taken out" while the code
     * paid the rest.
     */
    const seen = new Map<string, TokenPrice | undefined>(
        [...openedChoice.keys()].map((tokenId) => [tokenId, prices?.get(tokenId)]),
    );
    /**
     * Which of the valve's two lines is the newer, the single sheet's
     * `lineFrom` (CRITIC-CARRYOVER-6 item 4): a re-read that recomposed this
     * sheet in place leads with the chosen items that changed; a valve or
     * refresh answer after it leads with its own outcome; on a paint the
     * valve's outcome leads, as it always did.
     */
    let lineFrom: 'record' | 'rate' = 'rate';
    /** Every chosen item left under the sheet: nothing to compose, no figure, no code, no Pay. */
    let lostAll = false;
    /**
     * When the figure on screen last changed under the buyer (the single
     * sheet's `changedAtMs`; `PAY_RECOMPOSE_GRACE_MS`), seeded from the paint.
     */
    let changedAtMs: number | undefined = view.payChangedAt;
    /** The figure on screen changed under the buyer, now: stamped, and handed to the app for the next paint. */
    const stamp = (tokenIds: readonly string[]): void => {
        changedAtMs = performance.now();
        handlers.onPayFigureChanged?.(changedAtMs, tokenIds);
    };
    /** The figure the last `refresh()` painted: a rate answer that moves it is a change. */
    let shownSats: bigint | undefined;
    /**
     * The single sheet's `rateChangedAtMs` (CRITIC-CARRYOVER-5 item 1): when
     * the valve's answer or the refresh control's last moved the figure on
     * screen. Sheet-local, never `stamp()`, a Pay press inside its grace is
     * absorbed in place (`absorbRatePress`), and it rides a hand-back
     * (`handBack`).
     */
    let rateChangedAtMs: number | undefined;
    /**
     * The single sheet's `refreshAfterRate`, over the choice, focus kept in
     * the dialog: a figure where none stood is a change here, the sheet's
     * first having come with its open (`PAY_OPEN_GUARD_MS`).
     */
    const refreshAfterRate = (): void => {
        const focused = focusedIn(wrap);
        const before = shownSats;
        refresh();
        if (shownSats !== undefined && shownSats !== before) {
            rateChangedAtMs = performance.now();
        }
        keepFocusIn(wrap, [valve, why], focused, head);
    };
    /** The single sheet's `handBack`, over the choice: the outcome rides it while its line stands. */
    const handBack = (pressed: boolean): void => {
        const standing = lineFrom === 'rate' || chosenChanged().length === 0 ? outcome : undefined;
        handlers.onPayRecordMoved?.(undefined, pressed, {
            rate: rate?.rate,
            changedAtMs: laterStamp(changedAtMs, rateChangedAtMs),
            ...(standing === undefined ? {} : { outcome: standing, ...(opened ? { opened } : {}) }),
            ...(valveAsking || refreshAsking ? { asking: true as const } : {}),
        });
    };
    let composedAt = 0;

    /**
     * The sheet recomposed in place from the records as they stand (the
     * owner, 2026-09-25): the choice pruned as a paint prunes it
     * (`pruneSelection`, in the unit it was chosen in) — an item removed or
     * moved to another unit leaves it and is named on the dropped line —
     * and the lines, the total, the figure, both links, the code and the
     * restated figure composed from what stayed. An item that comes back —
     * to its figure or the record the sheet was opened on — is chosen and
     * composed again, and that is a change like any other
     * (CRITIC-CARRYOVER-4 item 2). Every change is stamped, spoken and
     * opens the grace (`PAY_RECOMPOSE_GRACE_MS`). A re-read that moved only
     * an item already out of the choice changed nothing on screen: it
     * starts no grace, says nothing and answers false, so a press over it
     * goes on (CRITIC-CARRYOVER-4 item 4).
     */
    const recompose = (now: RecordsNow, movedSince: readonly string[]): boolean => {
        const focused = focusedIn(wrap);
        const before = { selection, composed: new Map(composed), lostAll, dropped: droppedHere };
        const nowPrices = now.prices ?? new Map<string, TokenPrice>();
        const pruned = pruneSelection(openedChoice, nowPrices, now.complete, now.decided, unit);
        // An item the prune keeps with no record in this read is our gap —
        // a walk that stopped at our page cap before it — and composes at the
        // record the sheet last SAW (`seen`), never at the one it was opened
        // on: that could be older than a move the sheet already took. An
        // item the sheet SAW leave is never put back by a read that did not
        // reach it (the critic, CRITIC-CARRYOVER-4 item 3): it stays out,
        // named on the dropped line, until a read shows its record again.
        const sawLeave = [...pruned.selection.keys()].filter(
            (tokenId) => !nowPrices.has(tokenId) && seen.get(tokenId) === undefined,
        );
        selection = new Map([...pruned.selection].filter(([tokenId]) => !sawLeave.includes(tokenId)));
        droppedHere = [...openedChoice.keys()].filter(
            (tokenId) => pruned.dropped.includes(tokenId) || sawLeave.includes(tokenId),
        );
        composed.clear();
        for (const tokenId of selection.keys()) {
            const record = nowPrices.get(tokenId) ?? seen.get(tokenId);
            if (record !== undefined) {
                composed.set(tokenId, record);
            }
        }
        prices = new Map([...(prices ?? []), ...composed]);
        lostAll = selection.size === 0;
        const unchanged =
            lostAll === before.lostAll &&
            selection.size === before.selection.size &&
            [...selection].every(([tokenId, n]) => before.selection.get(tokenId) === n) &&
            [...composed].every(([tokenId, record]) => samePayment(before.composed.get(tokenId), record));
        if (unchanged) {
            return false;
        }
        // Only a recompose that changed something on screen tells an ask's
        // tail its answer is stale (the single sheet's `composedAt`).
        composedAt += 1;
        for (const tokenId of movedSince) {
            changedItems.add(tokenId);
        }
        lineFrom = 'record';
        // In place, no press was made: the line asks for none.
        pressedLine = false;
        paintLines();
        refresh();
        stamp(movedSince);
        // What THIS change did, and nothing older standing beside it: the
        // chosen items that changed (a return included), the items it took
        // out, or the whole choice gone.
        const tookOutNow = droppedHere.some((tokenId) => !before.dropped.includes(tokenId));
        const changedChosenNow = movedSince.some((tokenId) => selection.has(tokenId));
        speakRecompose(
            wrap,
            lostAll ? [lostBox] : [...(changedChosenNow ? [valve] : []), ...(tookOutNow ? [dropped] : [])],
            focused,
            head,
        );
        return true;
    };

    /**
     * The single sheet's `recheck`, over every chosen item: true when a
     * chosen item's record moved what the buyer pays since the sheet last
     * saw it (`seen`: a record gone that came back included,
     * `movedRecords`) and the sheet was recomposed in place, a change on
     * screen (`recompose`); a record that changed only its margin is taken
     * in place, and the valve measures against it. A read that stopped at
     * our cap before an item has not moved it, so an item the sheet saw
     * leave stays out.
     */
    const recheck = (): boolean => {
        const now = handlers.onPayRecords?.();
        if (now === undefined) {
            return false;
        }
        const movedSince = movedRecords(seen, now);
        if (movedSince.length > 0) {
            for (const tokenId of movedSince) {
                seen.set(tokenId, now.prices?.get(tokenId));
            }
            return recompose(now, movedSince);
        }
        if (!now.known) {
            return false;
        }
        let redraw = false;
        for (const [tokenId, painted] of composed) {
            const current = now.prices?.get(tokenId);
            if (current !== undefined && !samePrice(painted, current)) {
                composed.set(tokenId, current);
                redraw = true;
            }
        }
        if (redraw) {
            prices = new Map([...(prices ?? []), ...composed]);
            refresh();
        }
        return false;
    };
    at.registerCheck((): void => {
        recheck();
    });

    const refresh = (): void => {
        at.clearQrTimer();
        const sats = lostAll ? undefined : selectionSats(selection, prices, rate?.rate);
        shownSats = sats;
        const subDust = sats !== undefined && sats < DUST_SATS;
        const n = Number(selectionCount(selection));
        wrap.setAttribute('aria-label', lostAll ? copy.PAY_TITLE : copy.paySeveralTitle(n));
        paintHead(head, lostAll ? undefined : { title: copy.paySeveralTitle(n), sub: severalSub });
        // Every chosen item left: the head, one sentence, who left, the way
        // out — the shape the rebuilt sheet has.
        if (lostAll && lostBox.parentNode === null) {
            head.after(lostBox);
        } else if (!lostAll) {
            lostBox.remove();
        }
        lostBox.textContent = walletWasOpened ? copy.PAY_SEVERAL_GONE_OPENED : copy.PAY_SEVERAL_GONE;
        card.hidden = lostAll;
        acts.hidden = lostAll;
        final.hidden = lostAll;
        howFold.hidden = lostAll;
        const glance = selectionGlance(selection, prices);
        const glanceFigure = glance === undefined ? '' : quoteFigure(glance);
        // Past the face's last ceiling the total's figure may break after a
        // comma too (`moneySentence`); the sentence around it wraps at its
        // spaces as it always did.
        moneySentence(
            total,
            glance === undefined
                ? ''
                : selectionHasSurcharge(selection, prices)
                  ? copy.paySeveralTotalSurcharged(glanceFigure)
                  : copy.paySeveralTotal(glanceFigure),
            glanceFigure,
            cardFigureTier(glanceFigure) === 3,
        );
        /*
         * The memo names the items this payment covers (`STLP`'s second
         * shape). **One item composes the shape that already exists**, which
         * every un-updated reader understands; two or more compose the list.
         * A record the encoder refuses — too many bytes once the counts grow
         * — costs the memo and never the payment: the figure, the links and
         * the code are composed without it and the fold says which happened.
         */
        const entries = [...selection].map(([tokenId, quantity]) => ({ tokenId, quantity }));
        const encoded =
            entries.length === 0
                ? undefined
                : entries.length === 1
                  ? encodePaymentMemoHex(entries[0]!.tokenId, entries[0]!.quantity)
                  : encodeMultiPaymentMemoHex(entries);
        // **The reason comes from the encoder, never from a second reading of
        // the same entries here.** "Too many items" names a cause, and the
        // encoder refuses for more than one (a prefix clash, a quantity it
        // cannot write) — the meter's own "one count, from the call that
        // produced the record" rule, applied to a sentence.
        const memo =
            typeof encoded === 'string'
                ? encoded
                : encoded !== undefined && 'hex' in encoded
                  ? encoded.hex
                  : undefined;
        const refusal =
            typeof encoded === 'string' || encoded === undefined || 'hex' in encoded
                ? undefined
                : encoded.why;
        const bip21 = sats === undefined ? undefined : payBip21(address, sats, memo);
        const cashtab = sats === undefined ? undefined : cashtabPayUrl(address, sats, memo);
        const pay = sats === undefined ? undefined : payECashPayUrl(address, sats, memo);
        /*
         * **A sentence about this payment is said only where there is one.**
         * With no rate, an implausible one or a sum under the dust floor the
         * sheet composes nothing and says so on the card — and "this payment
         * carries the items in its memo" over that is the
         * empty-versus-unreachable collapse on a new surface (the critic).
         */
        memoLine.hidden = bip21 === undefined;
        memoLine.textContent =
            memo !== undefined
                ? copy.PAY_FINE_MEMO_NAMES
                : refusal === 'too-big'
                  ? copy.PAY_FINE_MEMO_TOO_MANY
                  : copy.PAY_FINE_NO_MEMO;
        figureRow.hidden = sats === undefined;
        // The figure and its row's step on the ladder, one call (`paintCardFigure`).
        paintCardFigure(figureRow, figure, sats === undefined ? '' : formatXec(sats));
        cap.textContent = sats === undefined ? copy.PAY_CAP_QUOTES : copy.PAY_CAP_SIGNS;
        // Any ask out, the refresh control's own included: the single sheet's rule.
        const askingNow = asking || refreshAsking || valveAsking;
        if (usesRate && unit !== undefined) {
            const glanceRate = formatXecRate(rate?.rate, unit);
            // The single sheet's rule: no rate and no ask out keeps the
            // refresh control (CRITIC-CARRYOVER-7 item 3), and while an ask
            // is out the control is hidden (CRITIC-CARRYOVER-8 item 3).
            rateRow.hidden = glanceRate === undefined && (rate !== undefined || askingNow);
            refreshRate.hidden = askingNow;
            rateLabel.textContent =
                glanceRate === undefined || rate === undefined
                    ? ''
                    : copy.payRateLine(
                          glanceRate,
                          formatTriedAt(rate.atMs),
                          copy.rateSources(rate.check, unit === DEFAULT_FIAT_CODE),
                      );
        }
        why.hidden = sats !== undefined && !subDust;
        why.textContent = subDust
            ? copy.PAY_SUB_DUST_SEVERAL
            : sats === undefined
              ? askingNow
                  ? copy.PAY_RATE_ASKING
                  : copy.PAY_RATE_WHY_TEXT[payWhy ?? 'no-answer']
              : '';
        const linked = cashtab !== undefined && pay !== undefined;
        webUrl = cashtab;
        appUrl = pay;
        web.hidden = !linked;
        app.hidden = !linked;
        const droppedText = droppedNow(linked);
        dropped.textContent = droppedText ?? '';
        if (droppedText === undefined) {
            dropped.remove();
        } else if (lostAll) {
            lostBox.after(dropped);
        } else {
            lines.after(dropped);
        }
        // Restated whenever the figure is a recomposed one: the rate moved,
        // two feeds disagree, or a chosen item changed or was taken out while
        // the sheet was open — in place or on the sheet this paint replaced;
        // an item that left changes the total as surely as one that moved,
        // and is named on the dropped line alone. Once the figure has
        // changed it never goes back to the plain control, whatever the
        // valve says after (CRITIC-CARRYOVER-4 item 2).
        web.textContent =
            (changedItems.size > 0 ||
                droppedHere.length > 0 ||
                changedAtMs !== undefined ||
                outcome === 'moved' ||
                outcome === 'disagree') &&
            sats !== undefined
                ? copy.payFigure(formatXec(sats))
                : copy.PAY_CASHTAB;
        // In place, no press was made: the first clause alone, the single
        // sheet's rule (the owner, 2026-09-25, CRITIC-CARRYOVER-3 item 2);
        // the owner's whole sentence only after a PAY press this sheet
        // absorbed, while a Pay control stands (CRITIC-CARRYOVER-4 item 4).
        const changedNames = chosenChanged();
        const changedLine =
            changedNames.length === 0
                ? undefined
                : pressedLine && linked
                  ? copy.payItemsChanged(movedNames(changedNames))
                  : copy.payItemsChangedUnpressed(movedNames(changedNames));
        // Asking for the Pay press only where a Pay control stands (`valveLine`).
        const outcomeLine = outcome !== undefined ? valveLine(outcome, linked, opened) : undefined;
        const line = lineFrom === 'record' ? (changedLine ?? outcomeLine) : (outcomeLine ?? changedLine);
        valve.hidden = lostAll || line === undefined;
        valve.textContent = line ?? '';
        if (linked) {
            web.setAttribute('data-role', 'pay-cashtab');
            app.setAttribute('data-role', 'pay-wallet');
        } else {
            web.removeAttribute('data-role');
            app.removeAttribute('data-role');
        }
        const aged =
            usesRate && rate !== undefined && Date.now() - rate.atMs >= PAY_RATE_MAX_AGE_MS;
        qrFold.hidden = bip21 === undefined;
        /*
         * **The gate is the composed string, never an item count.** A memo
         * grows with the counts as well as the items, so twenty-six items
         * draw at 5.18px a module at small counts and 4.73 at large ones —
         * below the one density a phone has read here — while the count says
         * twenty-six either way (`qrScansInBox`, `CLAUDE.md` §9). The stale
         * sentence is about the rate and must not answer for size: that was
         * the branch a too-long link fell into before this shipped. A
         * record that moved under the sheet is recomposed into the code
         * (`recompose`), so what a phone reads is the choice as it stands.
         */
        const scans = bip21 !== undefined && qrScansInBox(bip21, PAY_QR_NARROWEST_PX);
        if (bip21 !== undefined && !aged && scans) {
            const box = el('div', 'pay-qr');
            box.setAttribute('data-role', 'pay-qr');
            box.append(qrSvg(bip21, copy.PAY_QR_ALT), roled(el('p', 'fine', copy.PAY_QR_LEDE), 'pay-qr-lede'));
            qrBody.replaceChildren(box);
            if (usesRate && rate !== undefined) {
                const left = rate.atMs + PAY_RATE_MAX_AGE_MS - Date.now();
                at.armQrTimer(refresh, Math.max(left, 0));
            }
        } else if (bip21 !== undefined) {
            const line = el('p', 'fine', aged ? copy.PAY_QR_STALE : copy.PAY_QR_TOO_MANY);
            line.setAttribute('data-role', 'pay-qr-why');
            qrBody.replaceChildren(line);
        } else {
            qrBody.replaceChildren();
        }
    };

    /** The single sheet's `absorbPress`, over the choice: said, spoken, handed back with the grace. */
    const absorbPress = (): void => {
        pressedLine = true;
        opened = false;
        refresh();
        speakRecompose(wrap, lostAll ? [lostBox] : [valve, dropped], undefined, head);
        handBack(true);
    };
    /** The single sheet's `absorbRatePress`: the valve's line spoken again, in place, nothing handed back. */
    const absorbRatePress = (): void => {
        // A Pay press that opened nothing: after an open, its line may ask
        // for the press again.
        if (opened) {
            opened = false;
            refresh();
        }
        speakRecompose(wrap, [valve], undefined, head);
    };
    // The press-time valve, the single sheet's (its docblock says why a
    // second press is always required), over the selection's arithmetic.
    const armValve = (control: HTMLButtonElement, destination: () => string | undefined): void => {
        control.addEventListener('click', (event) => {
            if (control.hidden) {
                return;
            }
            // The second tap of the double tap that opened this sheet, the
            // single sheet's rule (`PAY_OPEN_GUARD_MS`): ignored silently.
            if (insideOpenGuard(event, view.payOpenedAt)) {
                return;
            }
            // The records first, the single sheet's rule: a chosen item's
            // record that moved sends nothing and hands the sheet back, and
            // so does every press inside the grace of a change on screen
            // (`insideGrace`, on the press's own time), a double tap
            // included; a press after the grace opens.
            if (recheck() || insideGrace(event, changedAtMs)) {
                absorbPress();
                return;
            }
            // And inside the grace of a rate answer that moved the figure,
            // the single sheet's rule (CRITIC-CARRYOVER-5 item 1).
            if (insideGrace(event, rateChangedAtMs)) {
                absorbRatePress();
                return;
            }
            // Read AFTER the record check (CRITIC-CARRYOVER-4 item 7).
            const url = destination();
            if (url === undefined) {
                return;
            }
            if (!usesRate || rate === undefined || Date.now() - rate.atMs <= PAY_RATE_MAX_AGE_MS) {
                window.open(url, '_blank', 'noopener,noreferrer');
                // A wallet opened: there is no "again" left to ask for, on
                // the record's line or the valve's (CRITIC-CARRYOVER-7 item 2).
                const asked = pressedLine || (outcome !== undefined && !opened);
                pressedLine = false;
                opened = true;
                walletWasOpened = true;
                if (asked) {
                    refresh();
                }
                handlers.onPayWalletOpened?.();
                return;
            }
            // One ask at a time (CRITIC-CARRYOVER-9 item 2): while any ask is
            // out — the open's, a moved unit's, the refresh control's or this
            // valve's own — a Pay press over an aged rate sends nothing, and
            // the answer lands with a line that asks for the press again.
            if (asking || refreshAsking || valveAsking) {
                return;
            }
            // The valve's refetch counts as asking: the refresh control
            // leaves until the answer. Painted before `opened` drops, so the
            // line on screen does not change while the feeds are asked.
            valveAsking = true;
            refresh();
            // A Pay press that opens nothing: the valve's answer below may
            // ask for the press again.
            opened = false;
            const before = selectionSats(selection, prices, rate.rate);
            const at = composedAt;
            void (async () => {
                const fresh = await askForRate(handlers, () => {
                    valveAsking = false;
                });
                // A sheet a repaint replaced while the feeds were asked marks
                // nothing and composes nothing: a fresh sheet on the same item
                // is not this one (the critic, 2026-09-25, item 7).
                if (!wrap.isConnected) {
                    return;
                }
                if (recheck() || composedAt !== at) {
                    // A later press opened a wallet: the single sheet's rule
                    // (CRITIC-CARRYOVER-10 item 1) — no "again", `opened`
                    // kept, handed back as no Pay press would hand it.
                    if (opened) {
                        refresh();
                        handBack(false);
                        return;
                    }
                    absorbPress();
                    return;
                }
                const settled = settleValve(
                    fresh,
                    before,
                    (fresh) => selectionSats(selection, prices, fresh),
                    selectionTolerance(selection, prices, PAY_VALVE_DEFAULT_PCT),
                );
                rate = settled.rate;
                asking = false;
                payWhy = settled.payWhy;
                outcome = settled.outcome;
                // Newer than any change in place: its line stands.
                lineFrom = 'rate';
                // The answer's figure is a change on screen: the grace
                // starts when it is painted (`rateChangedAtMs`).
                refreshAfterRate();
            })();
        });
    };
    armValve(web, () => webUrl);
    armValve(app, () => appUrl);
    // No Pay press: a move it finds is handed back with a line that asks
    // for no press (CRITIC-CARRYOVER-4 item 4).
    refreshRate.addEventListener('click', () => {
        // One ask at a time, the single sheet's rule (CRITIC-CARRYOVER-8 item 3;
        // the valve's ask included, CRITIC-CARRYOVER-9 item 2).
        if (refreshAsking || asking || valveAsking) {
            return;
        }
        if (recheck()) {
            handBack(false);
            return;
        }
        const at = composedAt;
        const focused = focusedIn(wrap);
        refreshAsking = true;
        refresh();
        keepFocusIn(wrap, [why], focused, head);
        const parked = focused === refreshRate ? focusedIn(wrap) : undefined;
        void (async () => {
            const fresh = await askForRate(handlers, () => {
                refreshAsking = false;
            });
            // A sheet a repaint replaced while the feeds were asked marks
            // nothing and composes nothing: a fresh sheet on the same item
            // is not this one (the critic, 2026-09-25, item 7).
            if (!wrap.isConnected) {
                return;
            }
            if (recheck() || composedAt !== at) {
                // The ask is no longer out, on the sheet handed back too.
                refresh();
                handBack(false);
                return;
            }
            const settled = settleValve(fresh, undefined, (r) => selectionSats(selection, prices, r), undefined);
            rate = settled.rate;
            asking = false;
            payWhy = settled.payWhy;
            // A refresh is never a "move": there was no figure to move from.
            outcome = settled.outcome === 'moved' ? 'refreshed' : settled.outcome;
            lineFrom = 'rate';
            refreshAfterRate();
            giveFocusBack(wrap, refreshRate, parked);
        })();
    });

    refresh();
    return wrap;
}

/** happy-dom ships no `matchMedia`, and the honest fallback is the closed one. */
function payQrFoldOpens(): boolean {
    const mq = (window as { matchMedia?: (query: string) => { matches: boolean } })
        .matchMedia;
    if (typeof mq !== 'function') {
        return false;
    }
    try {
        return mq.call(window, PAY_QR_OPEN_QUERY).matches === true;
    } catch {
        return false;
    }
}

/**
 * Did the figure move by more than the seller's stated margin? The app's own
 * default stands in when they stated none — and the sheet says that in words
 * rather than printing this number as theirs.
 */
function movedPastTolerance(
    before: bigint | undefined,
    after: bigint,
    tolerancePct: number | undefined,
): boolean {
    if (before === undefined || before <= 0n) {
        return true;
    }
    const pct = BigInt(tolerancePct ?? PAY_VALVE_DEFAULT_PCT);
    const drift = after > before ? after - before : before - after;
    return drift * 100n > before * pct;
}

/** The pay sheet's foot: one way out, and no record to go looking for. */
function payFoot(handlers: StallHandlers): HTMLElement {
    const foot = el('div', 'sheet-foot');
    const close = el('button', 'mini another', copy.PUBLISH_CLOSE);
    close.type = 'button';
    close.setAttribute('data-role', 'pay-close');
    close.setAttribute('data-focus-key', 'pay-close');
    if (handlers.onClosePublish !== undefined) {
        close.addEventListener('click', handlers.onClosePublish);
    }
    foot.append(close);
    return foot;
}

/**
 * Focus given back to the refresh control when its answer brings it back
 * (CRITIC-CARRYOVER-8 item 3): its own ask hid it, and focus was parked in
 * the dialog (`parked`) meanwhile. Only while focus is still where it was
 * parked — never over a place the buyer moved to, or the line an answer
 * moved it to so it would be read.
 */
function giveFocusBack(wrap: HTMLElement, control: HTMLElement, parked: HTMLElement | undefined): void {
    if (parked !== undefined && onSheet(wrap, control) && focusedIn(wrap) === parked) {
        control.focus();
    }
}

/** The element focus is on, when it is inside `wrap` — read before a recompose moves anything. */
function focusedIn(wrap: HTMLElement): HTMLElement | undefined {
    const active = wrap.ownerDocument.activeElement;
    return active instanceof HTMLElement && wrap.contains(active) ? active : undefined;
}

/**
 * What an in-place change says beyond the page (the critic, CARRYOVER-3
 * item 7; CRITIC-CARRYOVER-4 item 5). The sheet is rebuilt for nobody, so a
 * screen reader heard nothing: the lines that now say what changed are
 * spoken through the one live region (`announce`) — those lines and no
 * other, so a return never speaks an older sentence that still stands
 * beside them. And a change that takes away the element the buyer was on
 * — hidden (the Pay controls leave with a record that left, or with a unit
 * whose rate is not in yet), removed (the rate row, when the quote moves to
 * XEC), or a line focus was moved to that a return takes off — would drop
 * focus out of the dialog, onto the page behind it: focus moves to the
 * first line spoken, or to the sheet's head when none is.
 */
function speakRecompose(
    wrap: HTMLElement,
    lines: readonly HTMLElement[],
    focused: HTMLElement | undefined,
    head: HTMLElement,
): void {
    const said = shownLines(wrap, lines)
        .map((line) => line.textContent ?? '')
        .join(' ');
    if (said !== '') {
        announce(wrap.ownerDocument, said);
    }
    keepFocusIn(wrap, lines, focused, head);
}

/** The lines among `lines` that are on the sheet, shown, and say something. */
function shownLines(wrap: HTMLElement, lines: readonly HTMLElement[]): HTMLElement[] {
    return lines.filter(
        (line) =>
            line.isConnected && wrap.contains(line) && line.closest('[hidden]') === null && (line.textContent ?? '') !== '',
    );
}

/**
 * Focus kept inside a sheet whose change took away the element it was on
 * (`focused`, read before the change): hidden, removed, or left under a
 * hidden ancestor. It moves to the first of `lines` shown — the line that
 * now says what happened — or to the sheet's head, never onto the page
 * behind the dialog. Every change a sheet makes in place goes through it:
 * a recompose (`speakRecompose`), and a rate answer that hid the control
 * focus was on — a valve answer with no rate, which takes the Pay controls
 * (CRITIC-CARRYOVER-5 item 7). A refresh the feed did not answer keeps its
 * control since CRITIC-CARRYOVER-7 item 3, so focus stays on it.
 */
function keepFocusIn(
    wrap: HTMLElement,
    lines: readonly HTMLElement[],
    focused: HTMLElement | undefined,
    head: HTMLElement,
): void {
    if (focused === undefined || (wrap.contains(focused) && focused.closest('[hidden]') === null)) {
        return;
    }
    const target = shownLines(wrap, lines)[0] ?? head.querySelector<HTMLElement>('.sheet-head-t > .item-n') ?? head;
    target.setAttribute('tabindex', '-1');
    target.focus();
}

/**
 * A pay sheet's head, written in place: its title over its second line, or
 * — `undefined`, a sheet whose record (or whole choice) left under it — the
 * lost sheet's one head, `PAY_TITLE` over no second line, the head the
 * rebuilt lost sheet paints (the critic, CARRYOVER-3 item 6).
 */
function paintHead(head: HTMLElement, words: { readonly title: string; readonly sub: string } | undefined): void {
    const title = head.querySelector('.sheet-head-t > .item-n');
    const sub = head.querySelector('.sheet-head-t > .fine');
    if (title !== null) {
        title.textContent = words === undefined ? copy.PAY_TITLE : words.title;
    }
    if (sub !== null) {
        sub.textContent = words === undefined ? '' : words.sub;
    }
}

/**
 * The head both sheets wear: the title, what the record is, and a close the
 * seller can reach without scrolling. In flow, never positioned — an
 * absolutely placed control would land in the probe's decoration sweep for
 * nothing.
 */
function sheetHead(title: string, sub: string, handlers: StallHandlers): HTMLElement {
    const head = el('div', 'sheet-head');
    const words = el('div', 'sheet-head-t');
    words.append(el('div', 'item-n', title));
    words.append(el('p', 'fine', sub));
    head.append(words);
    if (handlers.onClosePublish !== undefined) {
        const x = el('button', 'mini another sheet-x');
        x.append(glyph('close'));
        x.type = 'button';
        x.setAttribute('data-role', 'publish-close-top');
        x.setAttribute('data-focus-key', 'publish-close-top');
        x.setAttribute('aria-label', copy.PUBLISH_CLOSE);
        x.addEventListener('click', handlers.onClosePublish);
        head.append(x);
    }
    return head;
}

/**
 * The foot both sheets wear: one quiet close.
 *
 * It carried a second control until 2026-09-17 — "Check for it now", a full
 * refresh whose whole answer was the sheet closing onto a re-read stall. The
 * owner had it removed, on their own reading of what the socket does: a
 * record this page's link composed is signed by the stall's own wallet, pays
 * the stall's own script, arrives on the script subscription and is finalized
 * by avalanche in a couple of seconds, so the stall repaints itself before a
 * seller can reach for a button.
 *
 * What it cost, stated rather than waived: the sentence above still says
 * "while this page still has a connection", and a socket that is down
 * delivers nothing — the seller's way through is now closing the sheet or
 * reopening the page, which is what most of them did anyway. Nothing was lost
 * for the cases the control could never fix: a record signed by another
 * wallet, or one that does not pay its own stall, is nobody's record and no
 * amount of asking makes it arrive. The name was also the trap — the owner
 * read "Check for it now" as "look at my shop", which is what a *refresh*
 * lands you on.
 */
function sheetFoot(handlers: StallHandlers): HTMLElement {
    const foot = el('div', 'sheet-foot');
    const close = el('button', 'mini another', copy.PUBLISH_CLOSE);
    close.type = 'button';
    close.setAttribute('data-role', 'publish-close');
    close.setAttribute('data-focus-key', 'publish-close');
    if (handlers.onClosePublish !== undefined) {
        close.addEventListener('click', handlers.onClosePublish);
    }
    foot.append(close);
    return foot;
}

/**
 * Whether this view actually puts a sheet in the DOM.
 *
 * **One predicate, two callers.** `renderStall` mounts a sheet only for a
 * resolved stall with an address (and, for the poster, a link short enough to
 * scan), and `livePaint` holds an unsolicited paint back while a sheet is
 * open — so an overlay kind the render gate refuses but the paint gate honours
 * is a stall that silently stops updating, with nothing on screen to say why.
 * That was two lists of kinds in two files, kept in step by hand.
 *
 * The broadcast branch returns early before any sheet mounts, so a stream
 * overlay never waits either.
 */
/**
 * One table, per overlay kind: whether it mounts at all, and whether an
 * unsolicited paint waits for it. The four sheets hold a half-written record
 * or a buyer's own state in the DOM, so a paint nobody asked for waits. The
 * item face mounts and never holds: nothing on it is typed, a listing's
 * figure is the chain's, and a quote face repainting costs nothing. Two
 * lists kept in step by hand is how an overlay that mounts nothing stops a
 * stall updating for good — so both predicates read this one table.
 */
const OVERLAY_TABLE: Record<Overlay['kind'], { mounts: boolean; holds: boolean }> = {
    idle: { mounts: false, holds: false },
    item: { mounts: true, holds: false },
    'publish-name': { mounts: true, holds: true },
    describe: { mounts: true, holds: true },
    pay: { mounts: true, holds: true },
    // Several items, one payment: the pay sheet's reason — a frozen rate
    // and a buyer's own state on a surface a socket tick must not rebuild.
    'pay-several': { mounts: true, holds: true },
    poster: { mounts: true, holds: true },
    'shop-window': { mounts: true, holds: true },
    // Neither holds anything typed: the recipe's pickers are module state
    // (`obsGuide.ts`) and the embed code is readonly — the item face's rule.
    // A copy field carries a focus key so a tick under a seller's finger
    // puts the focus back.
    stream: { mounts: true, holds: false },
    embed: { mounts: true, holds: false },
};

/** This app's one breakpoint, and the shop window's own floor. */
export const WINDOW_MIN_PX = 680;

/**
 * Whether the shop window's screen is what this view paints.
 *
 * **One predicate, three readers** (2026-09-20). The render gate grew a
 * width term on 2026-09-18 — a phone is not a wall — and `overlayAllowed`
 * kept the width-blind clause it had, so below the floor a link fell back
 * to the ordinary stall AND refused every sheet at the same time: measured
 * at 390px, controls on screen and not one of them opening anything, while
 * a Pay press still asked two third parties for a rate before mounting
 * nothing. `syncWindow` was blind the same way.
 *
 * **The width is not asked here.** `boot` reads it once at load — on the
 * axis the FRAME paints on, so a turned screen is measured across the
 * viewport's height — and `settled` writes the answer onto the view every
 * reader gets. Once, because a predicate reading a live measurement flips
 * under a rotation: `holdsLivePaint` would answer false the moment a
 * viewport crossed the floor with a sheet open, and the next socket tick
 * would throw away a half-written record. And onto the VIEW, because the
 * first attempt stripped it for the painter alone and left `livePaint`
 * reading the raw one — the two gates then disagreed and the record went
 * anyway. This asks only what the view already settled.
 */
export function shopWindowPaints(
    view: StallView,
): view is StallView & { window: WindowParams } {
    return (
        view.window !== undefined &&
        view.route.kind !== 'invalid' &&
        view.route.kind !== 'home'
    );
}

function overlayAllowed(view: StallView): boolean {
    if (
        view.broadcast !== undefined &&
        view.route.kind !== 'invalid' &&
        view.route.kind !== 'home'
    ) {
        return false;
    }
    /*
     * A shop window mounts no overlay either, and for a sharper reason than
     * the broadcast's: the four sheets HOLD the live paint, so one opened on
     * an unattended screen would stop the stall updating with nobody there to
     * close it and nothing on screen to say why. The options sheet is the
     * seller's, on the ordinary stall, and never on the wall.
     */
    if (shopWindowPaints(view)) {
        return false;
    }
    if (view.route.kind !== 'pubkey') {
        return false;
    }
    if (view.address === undefined || view.address === '') {
        return false;
    }
    if (view.overlay.kind === 'poster') {
        return fitsQr(shareUrl());
    }
    return true;
}

/** Whether the overlay on the view mounts at all — the render gate. */
export function overlayMounts(view: StallView): boolean {
    return overlayAllowed(view) && OVERLAY_TABLE[view.overlay.kind].mounts;
}

/** Whether a paint nobody asked for waits for the overlay on the view. */
export function holdsLivePaint(view: StallView): boolean {
    return overlayAllowed(view) && OVERLAY_TABLE[view.overlay.kind].holds;
}

/**
 * The sheet sits over the shop, docked to the bottom edge on a phone and
 * centred on a desktop. It is a disclosure the seller opened deliberately, so
 * covering the stall behind it is the point — but it scrolls and is never
 * taller than the screen, so it cannot strand an asked amount out of reach.
 * A click on the scrim closes it; a click inside it does not.
 */
function sheetOverlay(sheet: HTMLElement, focusKey: string, handlers: StallHandlers): HTMLElement {
    const scrim = el('div', 'sheet-scrim');
    scrim.setAttribute('data-role', 'sheet-scrim');
    scrim.append(sheet);
    const close = handlers.onClosePublish;
    if (close !== undefined) {
        scrim.addEventListener('click', (ev) => {
            if (ev.target !== scrim) {
                return;
            }
            close();
        });
        // Escape is the other way out. Without it `aria-modal` was a claim the
        // markup did not honour — a dialog a keyboard user could not dismiss.
        // Bound on the sheet, which takes focus when it opens, so it hears the
        // key without the document growing a listener that outlives the paint.
        scrim.addEventListener('keydown', (ev) => {
            if ((ev as KeyboardEvent).key === 'Escape') {
                ev.preventDefault();
                close();
            }
        });
    }
    // Focus enters the sheet on open, so the next Tab is inside it and Escape
    // reaches the handler above. `tabindex="-1"` makes the panel itself a
    // target without putting it in the tab order.
    sheet.tabIndex = -1;
    sheet.setAttribute('data-focus-key', focusKey);
    trapTab(sheet);
    queueMicrotask(() => {
        if (sheet.isConnected) {
            sheet.focus();
        }
    });
    return scrim;
}

/**
 * The stall's own record: name, tagline, announcement, look, decorations.
 *
 * One record and one fee, which is what the subtitle says — the token
 * descriptions moved to their own sheet precisely so that sentence is true.
 * No removal road here: `STL1` has no tombstone, a stall cannot unset its
 * record, and a control that cannot do what it says is worse than none.
 */
function nameSheet(view: StallView, handlers: StallHandlers): HTMLElement {
    const wrap = el('div', 'sheet');
    wrap.setAttribute('data-role', 'publish');
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-modal', 'true');
    wrap.setAttribute('aria-label', copy.PUBLISH_TITLE);
    wrap.append(sheetHead(copy.PUBLISH_TITLE, copy.PUBLISH_SUB, handlers));

    const address = view.address;
    if (address === undefined || address === '') {
        wrap.append(el('p', 'ctx', copy.PUBLISH_UNAVAILABLE));
        return wrap;
    }

    const form = el('form', 'paste');
    const label = el('label', 'paste-label', copy.PUBLISH_NAME_LABEL);
    const input = el('input', 'paste-in');
    input.type = 'text';
    input.name = 'stall-name';
    input.autocomplete = 'off';
    input.spellcheck = false;
    // A phone keyboard capitalises the first character, and cashaddr is
    // case-strict: `Ecash:qq…` fails validation for an address that is correct.
    // Not fixed by lowercasing in the parser — mixed case is a real cashaddr
    // signal, and swallowing it is the leniency AGENTS.md §5 warns about.
    input.setAttribute('autocapitalize', 'none');
    input.setAttribute('autocorrect', 'off');
    /*
     * The draft outranks the record, and only for the stall and the record it
     * was started against. `draftFor` retires it otherwise, so a reader who
     * walks to another shop — or a seller whose publish has landed — opens
     * the sheet on what is true rather than on what they typed an hour ago.
     */
    const draft = draftFor(view);
    input.value = draft?.name ?? view.stallName ?? '';
    input.setAttribute('data-role', 'publish-name');
    input.setAttribute('data-focus-key', 'publish-name');
    input.setAttribute('aria-label', copy.PUBLISH_NAME_LABEL);
    label.append(input);

    /*
     * The look, as a segmented control rather than a menu: three shipped rows,
     * always visible, and the pressed one is the look on screen.
     *
     * A stall with no manifest is painted in the shipped default, which is also
     * the first row — so leaving the choice to a `<select>`'s first-option rule
     * happened to be right and read as nothing being chosen: a seller who never
     * touched the picker published the look they already had and saw no change.
     * `painted` is what the note below compares against, and the marker stays
     * `theme-picker` because that is what the sheet's other controls are keyed
     * against.
     */
    /*
     * Round 11: the sheet opens on what is PAINTED, which is the try-on when
     * one is live, and only the record when it is not. It used to read the
     * record either way — so after Change → try Neo → Close → Shop → Studio →
     * Change the sheet showed Modern's picker and Modern's chips over a Neo
     * stall, the "Publishes:" line named the look that was not on screen, and
     * the next chip press silently reverted the try-on. `painted` is still
     * what the same-look note compares against, and `reportPreview` still
     * compares against the RECORD — as it paints (`recordAsPainted`), which
     * under a paid look not unlocked is the default — which is what decides
     * whether a preview is active at all.
     */
    const painted = view.previewLook?.themeId ?? recordAsPainted(view).themeId;
    let chosenTheme = painted;
    const themeGroup = sheetGroup(copy.PUBLISH_THEME_LABEL);
    themeGroup.setAttribute('data-role', 'theme-picker');
    const seg = el('div', 'seg');
    seg.setAttribute('role', 'group');
    seg.setAttribute('aria-label', copy.PUBLISH_THEME_LABEL);
    const lookButtons: HTMLButtonElement[] = [];
    const paintLooks = (): void => {
        for (const button of lookButtons) {
            button.setAttribute(
                'aria-pressed',
                button.getAttribute('data-theme-id') === String(chosenTheme) ? 'true' : 'false',
            );
        }
    };
    for (const row of LOOK_ROWS) {
        const button = el('button', 'seg-b', row.label);
        button.type = 'button';
        button.setAttribute('data-theme-id', String(row.id));
        button.setAttribute('data-role', `look-${row.id}`);
        button.setAttribute('data-focus-key', `look-${row.id}`);
        button.addEventListener('click', () => chooseLook(row.id));
        lookButtons.push(button);
        seg.append(button);
    }
    themeGroup.append(seg);
    /*
     * A look whose sheet is its own file is tried on once that sheet has
     * arrived, never before (8d2's hold; `a-try-on-waits-for-its-sheet-and-
     * the-latest-press-wins`): the press asks for it and this line says it is
     * loading, the stall behind keeps the look it had, and when the sheet
     * lands the look goes on — if this press is still the latest and the
     * picker is still on screen. A sheet that does not load leaves the look
     * the stall had and says so; opened over a record whose own look did not
     * load, the line says that too.
     */
    let lookStatus: HTMLElement | undefined;
    let lookPress = 0;
    if (CARRIES_WORN_ONLY_LOOKS) {
        lookStatus = el('p', 'fine');
        lookStatus.setAttribute('data-role', 'look-status');
        const failed = sheetOnPage(view, decodeLook(chosenTheme)) === 'failed';
        lookStatus.hidden = !failed;
        lookStatus.textContent = failed ? copy.PUBLISH_LOOK_UNLOADED : '';
        themeGroup.append(lookStatus);
    }
    const sayLook = (text: string | undefined): void => {
        if (lookStatus !== undefined) {
            lookStatus.hidden = text === undefined;
            lookStatus.textContent = text ?? '';
        }
        for (const button of lookButtons) {
            if (text === copy.PUBLISH_LOOK_LOADING && button.getAttribute('aria-pressed') === 'true') {
                button.setAttribute('aria-busy', 'true');
            } else {
                button.removeAttribute('aria-busy');
            }
        }
    };
    /*
     * Put look `themeId` with `chosen` flags on the stall behind the sheet,
     * and remember it (`reportPreview`) — at once when it needs no sheet of
     * its own or its sheet is ready, after the sheet lands when it is on its
     * way. Every press is numbered; an answer for any press but the latest,
     * or for a picker no longer on screen, changes nothing. The paint the
     * look goes on with measures the rows' cut lines again, under its own
     * sheet (`a-try-on-measures-its-marquees-under-its-own-sheet`).
     */
    const showLook = (anchor: Element, themeId: number, chosen: number): void => {
        const press = ++lookPress;
        const theme = decodeLook(themeId);
        const sheet = lookSheetOf(theme);
        const put = (): void => {
            sayLook(undefined);
            previewLook(anchor, themeId, chosen);
            reportPreview(themeId, chosen);
            const behind = anchor.closest('.frame')?.parentElement;
            if (behind !== null && behind !== undefined) {
                // The name's ladder is the look's own sheet's (`lookHooks.ts`):
                // chosen again under the look now on, which also takes the
                // rung of a look tried on before it off.
                applyNameTiers(behind);
                if (sheet !== undefined) {
                    applyMarquees(behind, ROW_MARQUEE);
                    // A worn-only look may bring its own face, which lands
                    // after this: the ladder and the lines are measured again
                    // then, as both paint paths do (the 8f1 critic's item 6).
                    remeasureWhenFontsReady(
                        behind,
                        () => press === lookPress && anchor.isConnected,
                        ROW_MARQUEE,
                        undefined,
                        applyNameTiers,
                    );
                }
            }
        };
        if (sheet === undefined) {
            put();
            return;
        }
        const settle = (state: 'ready' | 'failed'): void => {
            if (press !== lookPress || !anchor.isConnected) {
                return;
            }
            if (state === 'ready') {
                put();
            } else {
                sayLook(copy.PUBLISH_LOOK_UNLOADED);
                announce(anchor.ownerDocument, copy.PUBLISH_LOOK_UNLOADED);
            }
        };
        const now = lookSheetState(sheet.url, anchor.ownerDocument);
        if (now === 'ready' || now === 'failed') {
            settle(now);
            return;
        }
        sayLook(copy.PUBLISH_LOOK_LOADING);
        void waitForLookSheet(sheet, anchor.ownerDocument).then(settle);
    };

    /*
     * The three P5 fields, each a tagged push the reader already skips when
     * absent. The meter and the summary below are the shared 222-byte ceiling
     * made visible before anything is signed.
     */
    const taglineLabel = el('label', 'paste-label', copy.PUBLISH_TAGLINE_LABEL);
    const taglineInput = el('input', 'paste-in');
    taglineInput.type = 'text';
    taglineInput.name = 'tagline';
    taglineInput.autocomplete = 'off';
    taglineInput.spellcheck = false;
    taglineInput.setAttribute('data-role', 'publish-tagline');
    taglineInput.setAttribute('data-focus-key', 'publish-tagline');
    taglineInput.setAttribute('aria-label', copy.PUBLISH_TAGLINE_LABEL);
    taglineInput.value = draft?.tagline ?? view.tagline ?? '';
    taglineLabel.append(taglineInput);

    // The announcement (tag 0x05): the seller's dated sentence, painted
    // above the shelves with a "from the seller" chip. Same screen, same
    // budget, same record as everything else on this sheet.
    const announceLabel = el('label', 'paste-label', copy.PUBLISH_ANNOUNCEMENT_LABEL);
    const announceInput = el('input', 'paste-in');
    announceInput.type = 'text';
    announceInput.name = 'announcement';
    announceInput.autocomplete = 'off';
    announceInput.spellcheck = false;
    announceInput.setAttribute('data-role', 'publish-announcement');
    announceInput.setAttribute('data-focus-key', 'publish-announcement');
    announceInput.setAttribute('aria-label', copy.PUBLISH_ANNOUNCEMENT_LABEL);
    announceInput.value = draft?.announcement ?? view.announcement ?? '';
    announceLabel.append(announceInput);

    /*
     * Tag 0x04, the seller's display-currency suggestion, has **no control
     * here**: one currency above the table (CLAUDE §8), so a suggestion has
     * nothing to suggest. It is still carried forward untouched — a republish
     * restates the whole document, and erasing a field this app merely stopped
     * editing would take it off the chain as a side effect of renaming a stall.
     * The summary names it, because a record carrying a field the line does not
     * mention is a line that under-reports what is being signed.
     * Any three lowercase letters, not only a code this build's display table
     * knows: the record's field is wider than the table, and narrowing it here
     * would drop a code somebody signed.
     */
    const carriedFiatHint =
        view.fiatHint !== undefined && /^[a-z]{3}$/.test(view.fiatHint)
            ? view.fiatHint
            : undefined;

    const meter = sheetMeter();
    const summary = el('p', 'pub', '');
    summary.setAttribute('data-role', 'publish-summary');

    const err = el('p', 'ctx', '');
    err.hidden = true;
    err.setAttribute('data-role', 'publish-invalid');
    const sameLook = el('p', 'fine', copy.PUBLISH_SAME_LOOK);
    sameLook.hidden = true;
    sameLook.setAttribute('data-role', 'publish-same-look');
    const bytes = el('p', 'fine publish-hex', '');
    bytes.setAttribute('data-role', 'publish-hex');
    const hexFold = sheetFold('publish-hex-fold', copy.RECORD_BYTES_FOLD, bytes);
    const qrBox = el('div', 'publish-qr');
    qrBox.setAttribute('data-role', 'publish-qr');
    qrBox.hidden = true;
    const qrFold = sheetFold(
        'publish-qr-fold',
        copy.SCAN_WITH_PHONE_FOLD,
        qrBox,
        'sheet-qr-fold',
    );
    const acts = el('div', 'acts');
    const web = el('a', 'buy', copy.PUBLISH_OPEN_CASHTAB);
    web.setAttribute('data-role', 'publish-cashtab');
    web.setAttribute('data-focus-key', 'publish-cashtab');
    const app = el('a', 'mini another', copy.PUBLISH_OPEN_PAY);
    app.setAttribute('data-role', 'publish-pay');
    app.setAttribute('data-focus-key', 'publish-pay');
    for (const link of [web, app]) {
        link.rel = 'noopener noreferrer';
        link.target = '_blank';
    }
    acts.append(web, app);

    // Rebuilt in place rather than by repainting: a repaint would take the
    // focus out of the field on every keystroke.
    const refresh = (): void => {
        const extras = {
            tagline: taglineInput.value === '' ? undefined : taglineInput.value,
            fiatHint: carriedFiatHint,
            announcement: announceInput.value === '' ? undefined : announceInput.value,
        };
        // The record never names an unminted row's bit — previewing one is
        // free, signing it would pin a row nothing can hold yet (§6).
        const signable = publishableLookFlags(chosenTheme, flags);
        // Nor a paid look this stall holds no licence for: trying it on is
        // free, and the sheet composes no record naming it — no bytes, no
        // link, no code — and says why in the refusal's own slot
        // (`a-paid-look-composes-no-record-until-it-can-be-bought`). The gate
        // decides, as it decides what a record paints.
        const locked = paintableLook(decodeLook(chosenTheme), signable, NO_HOLDINGS).why === 'not-unlocked';
        const hex = locked ? undefined : encodeManifestHex(input.value, chosenTheme, signable, extras);
        const cashtab = hex === undefined ? undefined : cashtabPublishUrl(address, hex);
        const pay = hex === undefined ? undefined : payECashPublishUrl(address, hex);
        const ready = cashtab !== undefined && pay !== undefined;
        // Which field refused: the name's own rules first, then the
        // announcement's, then the tagline's and the shared ceiling — the
        // seller is told the one that bit.
        const nameAlone = encodeManifestHex(input.value, chosenTheme, signable);
        const sansAnnouncement = encodeManifestHex(input.value, chosenTheme, signable, {
            ...extras,
            announcement: undefined,
        });
        err.hidden = !locked && (ready || input.value === '');
        err.textContent = locked
            ? copy.PUBLISH_LOOK_NOT_UNLOCKED
            : ready
              ? ''
              : nameAlone === undefined
                ? copy.PUBLISH_NAME_TOO_LONG
                : sansAnnouncement !== undefined
                  ? copy.PUBLISH_ANNOUNCEMENT_INVALID
                  : copy.PUBLISH_TAGLINE_INVALID;
        /*
         * The meter and the "Publishes:" line, over the record the encoder
         * just built: the size is that record's own byte length and every part
         * named is an argument of the same call — the name, the look, the
         * signable flags and the three extras. Nothing recounts anything,
         * so the line cannot describe a record nobody signed.
         */
        const parts: copy.SummaryPart[] = [];
        if (input.value !== '') {
            parts.push({ label: copy.SUMMARY_NAME, value: input.value });
        }
        parts.push({ label: copy.SUMMARY_LOOK, value: lookLabelOf(view, chosenTheme) });
        if (extras.tagline !== undefined) {
            parts.push({ label: copy.SUMMARY_TAGLINE });
        }
        if (extras.announcement !== undefined) {
            parts.push({ label: copy.SUMMARY_ANNOUNCEMENT });
        }
        if (extras.fiatHint !== undefined) {
            parts.push({ label: copy.SUMMARY_FIAT_HINT, value: extras.fiatHint.toUpperCase() });
        }
        const worn = wornForLook(chosenTheme, signable);
        if (worn.length > 0) {
            parts.push({
                label: copy.SUMMARY_DECOR,
                value: worn.map((row) => row.label).join(' + '),
            });
        }
        summary.hidden = hex === undefined;
        summary.textContent =
            hex === undefined ? '' : copy.summaryLine(parts, hex.length / 2, OP_RETURN_BUDGET);
        meter.set(hex === undefined ? 0 : hex.length / 2, OP_RETURN_BUDGET);
        // Say when the record will not change the look. Publishing the look
        // already on screen is a legitimate thing to do — it is how a name gets
        // set — but a seller who does it unaware reads the unchanged stall as
        // the publish having failed.
        sameLook.hidden = chosenTheme !== painted;
        bytes.textContent = ready ? hex! : '';
        bytes.hidden = !ready;
        hexFold.hidden = !ready;
        // The bare BIP21 as a QR: the same record, for a phone wallet to scan
        // rather than a desktop link to follow. Rebuilt because its content is
        // the record, which changes with the name and the look.
        const bip21 = hex === undefined ? undefined : publishBip21(address, hex);
        // Bounded by the manifest grammar — a 32-byte name and a one-byte id —
        // so this never reaches the cap today. Asked anyway: the share QR was
        // also "obviously short enough" until a forwarded query string proved
        // otherwise, and a throw here lands inside a live rebuild.
        if (ready && bip21 !== undefined && fitsQr(bip21)) {
            qrBox.replaceChildren(
                qrSvg(bip21, copy.PUBLISH_QR_ALT),
                roled(el('p', 'fine', copy.PUBLISH_QR_LEDE), 'publish-qr-lede'),
            );
            qrBox.hidden = false;
        } else {
            qrBox.replaceChildren();
            qrBox.hidden = true;
        }
        for (const [link, href] of [
            [web, cashtab],
            [app, pay],
        ] as const) {
            if (href === undefined) {
                link.removeAttribute('href');
                link.setAttribute('aria-disabled', 'true');
            } else {
                link.href = href;
                link.removeAttribute('aria-disabled');
            }
        }
    };
    /*
     * Every keystroke updates the record on screen AND the draft behind it,
     * so closing the sheet costs nothing. `keep` writes all three fields
     * rather than the one that changed: they are one record, and three
     * separate half-drafts is a state nobody can reason about.
     */
    const keep = (): void => {
        nameDraft = {
            key: identityOf(view) ?? '',
            record: recordFingerprint(view),
            name: input.value,
            tagline: taglineInput.value,
            announcement: announceInput.value,
        };
    };
    const typed = (): void => {
        keep();
        refresh();
    };
    input.addEventListener('input', typed);
    taglineInput.addEventListener('input', typed);
    announceInput.addEventListener('input', typed);

    const reportPreview = (themeId: number, chosenFlags: number): void => {
        // Against what the record paints (`recordAsPainted`), as the paint
        // compares: under a locked look that is the default.
        const painted = recordAsPainted(view);
        handlers.onPreviewLook?.(
            themeId === painted.themeId && chosenFlags === painted.attachmentFlags
                ? undefined
                : { themeId, attachmentFlags: chosenFlags },
        );
    };
    function chooseLook(themeId: number): void {
        chosenTheme = themeId;
        paintLooks();
        // Paint the chosen look on the seller's own stall straight away and
        // remember it in view state: the DOM patch keeps the picker's focus
        // (a repaint would rebuild this sheet), and the remembered preview is
        // what every LATER paint applies — so walking to the Shop tab shows
        // the candidate storefront instead of snapping back. No record is
        // signed here; a reload still brings back whatever the chain says.
        //
        // Flags do not travel across a look. Bit N means row N of *this*
        // theme's table, so carrying them over would hand the seller a
        // decoration they never chose — which is the thing "holding is not
        // consent" exists to prevent, arriving through the front door.
        flags = 0;
        renderDecor(themeId);
        if (CARRIES_WORN_ONLY_LOOKS) {
            showLook(seg, themeId, flags);
        } else {
            previewLook(seg, themeId, flags);
            reportPreview(themeId, flags);
        }
        refresh();
    }
    form.addEventListener('submit', (event) => event.preventDefault());
    /*
     * Decoration, chips grouped per place rather than one control per row.
     * Exclusive within a place — pressing one turns its neighbours off, and
     * pressing the pressed one takes the place back to bare — which makes two
     * bits in one slot unrepresentable, a better answer than resolving them
     * quietly after the record is signed.
     *
     * Every row of the painted look is offered, held or not: looking is free
     * (§6/§7), and `heldTokens` is **absent** whenever the holdings read has
     * not answered — a chip list built from an absent set would tell a seller
     * they own nothing. What holding decides is what actually paints, and the
     * note under the chips says which of the three states this choice is in.
     */
    let flags = view.previewLook?.attachmentFlags ?? recordAsPainted(view).attachmentFlags;
    const decorWrap = el('div', 'decor');
    decorWrap.setAttribute('data-role', 'decor');

    const renderDecor = (themeId: number): void => {
        decorWrap.replaceChildren();
        const rows = attachmentsForLook(themeId);
        if (rows.length === 0) {
            return;
        }
        /*
         * What this stall can do about a row, said on the row it is about.
         * `undefined` is the read that did not answer, which is our own fact
         * and not a claim about the seller (§4). A row the flags turn on
         * that would not paint — a lower bit holds its place, or excludes it
         * (a record composed elsewhere can carry both sides) — says so
         * first, so the picker never shows as worn a row that is not
         * (`a-row-that-excludes-slots-is-worn-and-picked-by-its-bit`). The
         * bit stays set: a republish never strips what the seller signed.
         */
        const rowState = (row: ShippedAttachment): string => {
            if ((flags & (1 << row.bit)) !== 0) {
                const wearing = wornForLook(themeId, flags);
                if (!wearing.includes(row)) {
                    const beside = wearing.find(
                        (other) =>
                            other.slot === row.slot ||
                            other.excludes?.includes(row.slot) === true ||
                            row.excludes?.includes(other.slot) === true,
                    );
                    if (beside !== undefined) {
                        return copy.decorRowNotWorn(beside.label);
                    }
                }
            }
            const held = view.heldTokens;
            return row.tokenId === undefined
                ? copy.DECOR_ROW_UNMINTED
                : held === undefined
                  ? copy.DECOR_ROW_UNKNOWN
                  : held.has(row.tokenId)
                    ? copy.DECOR_ROW_HELD
                    : copy.DECOR_ROW_NOT_HELD;
        };
        decorWrap.append(el('p', 'fine', copy.DECOR_LEDE));
        for (const slot of [...new Set(rows.map((r) => r.slot))]) {
            /*
             * The group says where its rows paint, in the catalogue's own
             * words, not the slot key. `yard` is the ground under Rural's
             * stall and the floor inside Neo's sign — one key, two places —
             * so printing the key told a Neo seller their screen-floor was
             * a yard and their whole ground was a trim (owner, 2026-09-18).
             */
            const here = rows.filter((r) => r.slot === slot);
            const place = sheetGroup(`${copy.DECOR_LABEL} · ${here[0]!.place}`);
            place.classList.add('decor-place');
            // The place is the marker, one per slot the look ships; the rows
            // inside carry the bit. Nothing at runtime reads `theme-picker`
            // off a decoration group — the look's group keeps that name for
            // the tests keyed to it, and this one is named for what it is.
            place.setAttribute('data-role', `decor-${slot}`);
            const list = el('div', 'dec');
            list.setAttribute('role', 'group');
            list.setAttribute('aria-label', `${copy.DECOR_LABEL} — ${here[0]!.place}`);
            // Every place's ticks, not only this one's: a row that excludes
            // another place's rows turns them off too (`chooseAttachment`) —
            // and every row's state line, since a set row may not paint.
            const paintTicks = (): void => {
                for (const tick of decorWrap.querySelectorAll('[data-bit]')) {
                    const bit = Number(tick.getAttribute('data-bit'));
                    tick.setAttribute(
                        'aria-pressed',
                        (flags & (1 << bit)) !== 0 ? 'true' : 'false',
                    );
                }
                for (const other of rows) {
                    const line = decorWrap.querySelector(`[data-role="decor-state-${other.slot}-${other.bit}"]`);
                    if (line !== null) {
                        line.textContent = rowState(other);
                    }
                }
            };
            for (const row of here) {
                /*
                 * A row, not a chip (round 12). The chip said one thing —
                 * its name — and the three facts a seller needs to decide
                 * were elsewhere: whether it is on (the chip's own pressed
                 * state), whether this stall holds the token (one sentence
                 * under ALL the chips, so it never said which), and where to
                 * buy it (a link at the foot of a closed fold). They sit on
                 * one line now, per row.
                 */
                const line = el('div', 'dec-row');
                line.setAttribute('data-role', `decor-row-${slot}-${row.bit}`);
                const tick = el('button', 'dec-chip', '');
                tick.type = 'button';
                tick.setAttribute('data-bit', String(row.bit));
                tick.setAttribute('data-role', `decor-${slot}-${row.bit}`);
                tick.setAttribute('data-focus-key', `decor-${slot}-${row.bit}`);
                tick.setAttribute('aria-pressed', (flags & (1 << row.bit)) !== 0 ? 'true' : 'false');
                tick.setAttribute('aria-label', row.label);
                tick.append(glyph('check', 'dec-tick'), el('span', 'dec-name', row.label));
                tick.addEventListener('click', () => {
                    // One occupant per place, and no two rows that exclude
                    // each other, enforced where the choice is made: every
                    // other bit here, and every row on the other side of an
                    // exclusion, goes off before this one on.
                    flags = chooseAttachment(rows, flags, row.bit);
                    paintTicks();
                    if (CARRIES_WORN_ONLY_LOOKS) {
                        showLook(list, themeId, flags);
                    } else {
                        previewLook(list, themeId, flags);
                        reportPreview(themeId, flags);
                    }
                    refresh();
                });
                line.append(tick);
                const held = view.heldTokens;
                const why = el('span', 'fine dec-state', rowState(row));
                why.setAttribute('data-role', `decor-state-${slot}-${row.bit}`);
                line.append(why);
                // The way to get one, on the row that wants it: the shop's
                // own page for this token, the same landing link the credit
                // line on every decorated stall now carries. Not on a row
                // this stall already holds, and not on one nothing can hold.
                // `?item=`, which opens the token's LISTING face: a decoration
                // is sold as an Agora listing, and `?pay=` resolves against
                // quotes alone, so it printed "does not quote" (2026-11-22).
                const shop = copy.FITTINGS_STALL;
                const href =
                    row.tokenId === undefined || shop === undefined || held?.has(row.tokenId) === true
                        ? undefined
                        : itemLandingUrl(stallPath(shop), row.tokenId);
                if (href !== undefined) {
                    const buy = el('a', 'mini dec-buy', copy.DECOR_ROW_BUY);
                    buy.setAttribute('data-role', `decor-buy-${slot}-${row.bit}`);
                    buy.setAttribute('href', href);
                    buy.setAttribute('target', '_blank');
                    buy.setAttribute('rel', 'noopener noreferrer');
                    line.append(buy);
                }
                list.append(line);
            }
            place.append(list);
            decorWrap.append(place);
        }
    };

    renderDecor(painted);
    paintLooks();
    // Name, tagline, the "Publishes:" line and the sentence that refused a
    // field stand before the sign controls, then one line: the condition that
    // decides whether the publish lands at all (a record signed by any other
    // wallet is never this stall's — a silent failure, so it is not folded
    // below the controls; owner, 2026-09-07). Nothing else. The look, the
    // announcement, the decorations, the meter, the bytes and the phone QR
    // fold under "More": the record carries them, a seller renaming a stall
    // does not read them. The pay.e.cash road never folds.
    form.append(label, taglineLabel, summary, err, sameLook);
    wrap.append(form);
    const mustSign = el('p', 'fine', copy.PUBLISH_MUST_SIGN);
    mustSign.setAttribute('data-role', 'publish-must-sign');
    wrap.append(mustSign);
    wrap.append(acts);
    const more = el('div', 'sheet-more');
    more.append(roled(el('p', 'fine', copy.PUBLISH_LEDE), 'publish-lede'));
    more.append(themeGroup, announceLabel, decorWrap, meter.wrap);
    more.append(roled(el('p', 'fine', copy.PUBLISH_WALLET_SHOWS_HEX), 'publish-wallet-hex'));
    more.append(hexFold, qrFold);
    wrap.append(sheetFold('publish-more', copy.SHEET_MORE, more));
    wrap.append(roled(el('p', 'fine', copy.PUBLISH_AFTER_SIGNING), 'publish-after-signing'));
    wrap.append(sheetFoot(handlers));
    refresh();
    return wrap;
}

/**
 * One run of rows, `div.items`, with the shelf's mark as its first child
 * (`lookHooks.ts`): a look that lays a ground behind a shelf paints it under the rows in
 * document order, and every other look hides it. The rows follow it, so a
 * rule that counts rows counts them `of .item` (Rural's tilt). Exported for
 * the wall's strip, which is a shelf of the same rows.
 */
export function shelf(extraClass?: string): HTMLElement {
    const items = el('div', extraClass === undefined ? 'items' : `items ${extraClass}`);
    items.append(lookMark('shelf'));
    return items;
}

function offerRow(
    listing: TokenListing,
    view: StallView,
    handlers: StallHandlers,
): HTMLElement {
    // The card speaks for its cheapest buyable row; the detail shows them all.
    const offer = cheapestOf(listing);
    const card = el('div', 'item');
    // One-shot: set only by a message-triggered re-read with proven book
    // movement, and cleared by this very paint's caller — see StallView.
    if (view.justChanged?.has(listing.tokenId) === true) {
        card.classList.add('just-changed');
    }
    const name = tokenName(view.tokens, offer.tokenId);

    const head = el('button', 'item-head');
    head.type = 'button';
    // Keyed by the outpoint: a partial fill re-creates the remainder as a new
    // UTXO, so a row that changed identity correctly loses focus rather than
    // handing it to whatever took its place in the list.
    head.setAttribute(
        'data-focus-key',
        `offer:${offer.outpoint.txid}:${offer.outpoint.outIdx}`,
    );
    head.append(itemIcon(offer.tokenId, name));
    // Spans, not divs: `<button>` takes phrasing content, and these are grid
    // items either way. The invalid markup also meant the button's accessible
    // name was one unbroken run of name, ticker, stock, "from", figure and rate.
    const info = el('span', 'item-b');
    info.append(marqueeNode(el('span', 'item-n', name), 'name', offer.tokenId));
    // Which rail this row is on. The ticker and the stock moved to the face,
    // where the fold has room to say what each means.
    const rail = el('span', 'item-q rail-label', copy.ROW_LABEL_AGORA);
    rail.setAttribute('data-role', 'rail-label');
    info.append(rail);
    head.append(info);
    // A touch device gets no cursor and no hover, so nothing said these rows
    // open; the caret tells a thumb.
    // The design's own fourth column — a named grid area now, so it can sit
    // at the row's right edge instead of dangling under the name.
    const caret = glyph('chevron', 'item-caret');
    const price = el('span', 'item-p');
    if (isUnbuyable(offer)) {
        // The price we hold is for a take the covenant will refuse. Printing
        // it would advertise a purchase that cannot happen, and a dash in its
        // place read as a figure too (the owner, 2026-09-24): the cell says
        // "Not buyable" and nothing else. Probe:
        // `an-unbuyable-offer-paints-no-figure-and-says-so`.
        price.append(unbuyableLabel('item-u'));
    } else {
        const amount = el('span', 'item-a');
        const hasFrom = offer.askedAtoms < offer.atoms;
        if (hasFrom) {
            amount.append(el('span', 'item-from', copy.PRICE_FROM));
        }
        const figure = formatXec(offer.askedSats);
        // The figure's dress for the width it has — set on the head, which
        // owns the grid the tier rules re-cut, per the look actually being
        // painted (a try-on included). Desktop never reads it.
        const tier = priceTier(figure, hasFrom, paintedTheme(view).tierCeilings);
        if (tier > 0) {
            head.setAttribute('data-price-tier', String(tier));
        }
        const asked = el('span', 'item-x');
        asked.setAttribute('data-role', 'price');
        rowFigure(amount, asked, figure, tier, ROW_REFLOW_LISTING_CHARS);
        amount.append(asked);
        // The unit rides the amount's own baseline row — "from 1,200 XEC"
        // is one line in every design; a block unit under the number was
        // what stretched every card on every look.
        amount.append(el('span', 'item-u', copy.XEC));
        // The figure's mark: a sibling of the money, never inside it
        // (`lookHooks.ts`).
        amount.append(lookMark('figure'));
        price.append(amount);
    }
    // Fiat sits beside the rate, at rate size, in its own node — never inside
    // `[data-role="price"]`. It is supplementary: the covenant encodes
    // `askedSats`, and a figure large enough to be comfortable is a second
    // price. Absent whenever the feed did not answer.
    // The rate, the fiat glance and "lowest of N" live on the face, where the
    // fold explains them: a row is icon, name, rail label, from and figure.
    head.append(price);
    head.append(caret);
    head.addEventListener('click', () => {
        handlers.onOpenItem(listing.tokenId, 'listings');
    });
    card.append(head);
    const pointer = payPointer(listing.tokenId, view, handlers);
    if (pointer !== null) {
        card.append(pointer);
    }
    return card;
}

/**
 * Which dress the asked figure wears for the width it has, on a phone. The
 * price column is an `auto` track, so it grows to the figure — which cannot
 * wrap (§8: the number the covenant encodes, whole) — and the name column
 * is the one that pays. Tiers 1–2 step the type down; each look states its
 * own tier sizes in its own sheet, at its own scale. Tier 3 concedes that
 * no legible size fits and gives the tag a row of its own (`--s-areas-m3`).
 * The supplementary lines never join this arithmetic: rate, fiat and lots
 * carry a `max-width` in stall.css and wrap, because a glance-line two rows
 * tall is fine and a name two letters wide is not.
 *
 * Character count, not measurement — render never reads layout. The
 * ceilings are per look (`DecodedTheme.tierCeilings`, data on the look's row:
 * Rural's tag chrome seats one character fewer), and the probe's
 * name-floor rule is what holds them true on every shipped look; `from`
 * rides the figure's own line, so it counts as two characters. Desktop has
 * the width and none of the rules read the attribute there.
 */
/**
 * What the Pay pill costs the quote row in price characters. The listing's
 * fourth column is a 16px caret; the quote's is the Pay pill, 57–59px wide
 * on the three looks at 390px (measured 2026-09-15), so the same ceilings
 * would let a quote figure crush the name the listing's would not. The
 * extra 43px is 2.4 characters of a 30px tabular figure and 3.4 of a 21px
 * one; three is the middle, and it puts every USD quote (`$5.00` is five
 * characters) on the 21px rung — where the old 20px quote figure sat — with
 * the 30px rung kept for a figure of four characters or fewer. Five was
 * tried first and pushed `$5.00` to 17px. The name-floor probe rule is the
 * judge, on `plugin-missing-quotes`.
 */
export const PAY_PILL_CHARS = 3;

/**
 * What the apart row's pill costs — `PAY_OPEN_APART`, "Pay on its own",
 * in the same 14px pill. Measured at 390px on 2026-09-21: 132px on
 * Modern, 152 on Neo's mono, 121 on Rural, against Pay's 57–59 — so the
 * three characters above counted a pill less than half this one's width,
 * and the probe found a `$5.00` apart row with 40–53px of name beside it.
 * At the 21px rung Pay's 59px is three characters, so 152 is eight, Neo
 * being the widest and the one that must fit. Eight puts every apart USD
 * quote past the last ceiling on a phone (`$5.00` is thirteen), where the
 * figure takes its own row under `ic name pay` and the name keeps
 * 120–130px beside the pill — which is what the strip fixture already
 * measured for its apart XEC row. Desk width reads none of it.
 */
export const PAY_APART_PILL_CHARS = 8;

export function priceTier(
    figure: string,
    hasFrom: boolean,
    ceilings: readonly [number, number, number],
    extraChars = 0,
): 0 | 1 | 2 | 3 {
    const chars = figure.length + (hasFrom ? 2 : 0) + extraChars;
    if (chars <= ceilings[0]) return 0;
    if (chars <= ceilings[1]) return 1;
    if (chars <= ceilings[2]) return 2;
    return 3;
}

/**
 * How many characters of figure the item face and the two pay sheets seat at
 * each step of their own ladder on a phone (the 8g1 critic's P2-3, the
 * owner's D-2026-10-13-02): the design size, then 26, 21 and 18px, the floor
 * stall.css paints (`.face-x` and `.pay-x` with `data-price-tier`). Measured
 * at **360px**, the narrowest phone the probe measures, against a row of 298px
 * on Neo's face and 304 on its pay card (Rural 286 and 294, Modern 286 and
 * 302; `layout/PROBE-RULES.md`, "The narrow phone"), on the widest figure
 * each step can hold in every unit `QUOTE_UNITS` writes: Neo's mono is 0.62em
 * a character, and a sign its face does not draw (`元`, `₩`) is drawn by the
 * machine's fallback at about 1em, so `元9,999,999,999.99` is the face's
 * widest 17 characters. One table for every look, because no look sizes these
 * figures: what paints them is the floor, the same on all three.
 *
 * - **14** at the design size, so no figure of 14 characters or fewer moves
 *   on any look. The cost, stated: at 360 a 14-character figure still runs
 *   into its card's padding where it is widest — 8.5px of the pay card's 14
 *   on Neo (312 of 304), and on the face 13.3px of 18 on Neo for
 *   `₩9,999,999,999` and 2.5px on Rural — cut by nothing, and the probe
 *   reads this step against the card's padding box rather than the row's
 *   content box (`a-card-figure-stands-inside-its-row`). The face's "You
 *   pay" figure rides the same steps at its own sizes (`sheetRow`).
 * - **17** at 26px and **21** at 21px — each 13px or more inside the row on
 *   every look for the widest figure the step holds (`元` on Neo's face: 285
 *   and 282 of 298), a margin for a fallback glyph measured on one machine.
 *   The most XEC a payment could ever carry, the whole supply with its cents,
 *   stands on one line.
 * - Past 21, 18px, and the figure may break **after a comma and nowhere
 *   else** (`moneyFigure`): an eight-byte asked amount is 26 characters, 290px
 *   of Neo's 298 at 18px with `from` still to seat beside it, and the longest
 *   quote the editor writes is 30 (an XEC quote), which no legible size seats
 *   on one line at 360.
 *
 * Character count, like the rows' ladder: render never reads layout. `from`
 * does not count, because it wraps above the figure on the face rather than
 * taking room beside it, and counting it would move a figure of fewer than
 * 14 characters. A fourth look that sizes these figures in its own sheet
 * owns its whole ladder (`every-look-that-sizes-its-figure-sizes-every-price-tier`)
 * and is held to these cuts by the probe's narrow pass, never the other way
 * round.
 */
export const CARD_FIGURE_CEILINGS = [14, 17, 21] as const;

/** The dress a face or pay-sheet figure wears for its length (`CARD_FIGURE_CEILINGS`). */
export function cardFigureTier(figure: string): 0 | 1 | 2 | 3 {
    return priceTier(figure, false, CARD_FIGURE_CEILINGS);
}

/**
 * A figure's length step, for a look's own sheet (step 8g3-pre, the window's
 * D-2026-11-10-16): the card ladder's tier 0 holds every figure of 1 to 14
 * characters, so a look that sizes the face's, a pay sheet's or the strip
 * total's figure in its own sheet had to size it for 14 characters whatever
 * it held. `data-figure-step` tells it the band instead, from one table:
 *
 *   step 1: 1–9   step 2: 10–11   step 3: 12–14
 *   step 4: 15–17   step 5: 18–21   step 6: 22 and longer
 *
 * Steps 4, 5 and 6 are exactly the card ladder's tiers 1, 2 and 3 (the last
 * three cuts are `CARD_FIGURE_CEILINGS`), so a step never crosses a tier and
 * the floor's sizes and breaks are untouched; step 5 starts at 18,
 * `STRIP_BREAK_CHARS`, so on the strip every total of step 5 or 6 is the one
 * that breaks after its commas and no shorter one does. Counted as the card
 * ladder counts (`cardFigureTier`): the figure handed to the money node, its
 * sign or unit included where the node holds it, `from` and a listing's
 * ` XEC` not. A look sizes each band for its widest figure, so a shorter one
 * in it gives up width: at most 1/11 in step 2, 1/7 in steps 3 and 5 and
 * 2/17 in step 4, counted in characters (a comma or a point is narrower than
 * a digit, so this is not a width); step 1 holds everything up to 9, and a
 * pay sheet paints 4, so there a look caps the size rather than reading the
 * band's top; step 6 has no top.
 *
 * Written by `markFigureStep` alone, on the row a look compounds on:
 * `.face-x` and `.pay-x` (`paintCardFigure`), the face's "You pay"
 * `.row.big` (`sheetRow`) and the strip total's `.sel-totalblk`. A hook, not
 * a state: no base sheet reads it, a look may match a step and nothing else
 * (`LOOK_HOOK_ATTRIBUTES` in `scripts/workshop-css.mjs`), a first-party rule
 * under it may size the figure and do nothing more (`a-figure-step-only-sizes-a-figure`),
 * and the kit names it only once the workshop README does. Pinned by value
 * (`pins the figure steps by value`); a fourth look may not move it.
 */
export const FIGURE_STEP_CEILINGS = [9, 11, 14, 17, 21] as const;

/** Sets `data-figure-step` on a figure's row from its length (`FIGURE_STEP_CEILINGS`), or takes it off when the row holds no figure. */
export function markFigureStep(row: HTMLElement, figure: string): void {
    if (figure === '') {
        row.removeAttribute('data-figure-step');
        return;
    }
    let step = 1;
    for (const ceiling of FIGURE_STEP_CEILINGS) {
        if (figure.length <= ceiling) break;
        step += 1;
    }
    row.setAttribute('data-figure-step', String(step));
}

/**
 * A money figure written into its node — with, when `breaks`, a soft break
 * after each comma and nowhere else. A group of digits is never split (a
 * free wrap prints two numbers), and the last group stays on one line with
 * whatever follows it inside the figure, a trailing sign or ` XEC` (`fig-end`,
 * nowrap), so a unit is never left alone on a line. `<wbr>` is an element
 * with no text: the node's `textContent` is the figure exactly, which is what
 * every reader of a money node reads (`the-figure-on-screen-is-the-figure-in-the-link`).
 * The digits never change; only the dress does.
 *
 * **One name to a screen reader** (round 2, the critic's P3-1): each `<wbr>`
 * splits the text into its own node, and Chrome's accessibility tree held a
 * broken figure as six pieces a reader stepping by element could announce
 * as six numbers. So a broken figure is one `span.fig-say[role=img]` named
 * by the whole figure (`aria-label`) whose pieces sit in an `aria-hidden`
 * span: one node with one name, read whole, and the money node still holds
 * the figure in one element. Cost, stated: a reader announces it as an
 * image ("…, image"). `role="img"` is the role every reader honours a name
 * on; a name on a generic span is one NVDA ignores, which with the pieces
 * hidden would read nothing. Verified with Chrome's tree (CDP), not with a
 * reader. Test: `a-card-figure-steps-down-and-breaks-only-after-a-comma`.
 */
export function moneyFigure(node: HTMLElement, figure: string, breaks: boolean): void {
    const groups = breaks ? figure.split(/(?<=,)/) : [figure];
    if (groups.length < 2) {
        node.textContent = figure;
        return;
    }
    const pieces = el('span');
    pieces.setAttribute('aria-hidden', 'true');
    for (const group of groups.slice(0, -1)) {
        pieces.append(document.createTextNode(group), document.createElement('wbr'));
    }
    pieces.append(el('span', 'fig-end', groups[groups.length - 1]));
    const said = el('span', 'fig-say');
    said.setAttribute('role', 'img');
    said.setAttribute('aria-label', figure);
    said.append(pieces);
    node.replaceChildren(said);
}

/**
 * A sentence that carries a money figure — the Pay several total — with the
 * figure's breaks (`moneyFigure`) when `breaks`, and the sentence's own text
 * unchanged around it. `textContent` is the sentence exactly.
 */
function moneySentence(node: HTMLElement, sentence: string, figure: string, breaks: boolean): void {
    const at = breaks && figure !== '' ? sentence.indexOf(figure) : -1;
    if (at < 0) {
        node.textContent = sentence;
        return;
    }
    const inner = document.createElement('span');
    moneyFigure(inner, figure, true);
    node.replaceChildren(sentence.slice(0, at), ...inner.childNodes, sentence.slice(at + figure.length));
}

/**
 * Where the selection strip's total and the chosen line's figures break
 * after a comma (round 4, the critic's P3-4): **18** characters. Measured at
 * 360 on Neo and Rural (and at 390 from 20) a total of 18 to 21 characters
 * wrapped before its unit and left ` XEC` alone on its line; broken, the
 * last group and the unit stay together (`.fig-end`) and the wrap falls
 * after a comma. Under it a total fits its line at every width, and is the
 * text node it always was. Pinned by value in
 * `the-selection-strip-loses-a-long-totals-tail-never-its-head`.
 */
export const STRIP_BREAK_CHARS = 18;

/**
 * A line of words carrying several money figures — the selection line's
 * "2 × Q = L" (round 3, the critic's P2-2) — with each figure from
 * `STRIP_BREAK_CHARS` broken after its commas (`moneyFigure`), in order,
 * and the words around them unchanged. `textContent` is the sentence
 * exactly; a sentence whose figures are all short is one text node.
 */
function moneyLine(node: HTMLElement, sentence: string, figures: readonly string[]): void {
    const parts: Node[] = [];
    let from = 0;
    for (const figure of figures) {
        if (figure === '' || figure.length < STRIP_BREAK_CHARS) continue;
        const at = sentence.indexOf(figure, from);
        if (at < 0) continue;
        parts.push(document.createTextNode(sentence.slice(from, at)));
        const inner = document.createElement('span');
        moneyFigure(inner, figure, true);
        parts.push(...inner.childNodes);
        from = at + figure.length;
    }
    if (parts.length === 0) {
        node.textContent = sentence;
        return;
    }
    parts.push(document.createTextNode(sentence.slice(from)));
    node.replaceChildren(...parts);
}

/**
 * Where a row's figure starts to re-flow, counted the way the figure is
 * printed on the row: a listing's asked amount without `from` or ` XEC`, a
 * quote's figure with its sign or unit (`quoteFigure`). Measured on main at
 * 360, 390, 680 and 1280 on the shipped looks (the critic's re-review of
 * round 2, P1-1): a listing row first failed at **17** characters (Rural at
 * 680) and a quote row at **18** (`100,000,000.00 XEC`, Rural at 680), so
 * an ordinary price — a 1,000,000.00 XEC quote, a 1,000,000,000.5 XEC
 * listing — keeps the row it always had at every width. Pinned by value in
 * `an-ordinary-quote-row-keeps-its-desk-row`.
 */
export const ROW_REFLOW_LISTING_CHARS = 17;
export const ROW_REFLOW_QUOTE_CHARS = 18;
/**
 * Where a re-flowed row's figure may also break after a comma: 21
 * characters, where a listing row first failed at 360 on main (no break
 * opportunity in `from 20,999,061,032,863.85 XEC` otherwise). Only past it
 * does the figure carry `<wbr>`s and the one `role="img"` name they need
 * (`moneyFigure`), so a reader hears "image" on stress figures alone.
 */
export const ROW_BREAK_CHARS = 21;

/**
 * A row's figure on the rows' last rung (round 2, the critic's P2-6; the cut
 * moved in round 3, the critic's P1-1): a figure at or past its kind's cut
 * (`ROW_REFLOW_LISTING_CHARS`, `ROW_REFLOW_QUOTE_CHARS`) on a row that
 * already gave its tag a row of its own re-flows as text (`fig-wraps`: a
 * block, so a line that cannot fit loses its tail and never its head; at a
 * desk the tag takes its own row there too), and from `ROW_BREAK_CHARS` it
 * breaks after a comma like the face's. It used to grow to the left and cut
 * its most significant digits ("…,467,440,737,095,516.15", the `184` gone).
 * Every figure under the cut is the row it always was, at every width.
 * `rowTier` is the row's own (`priceTier` over the look's `tierCeilings`);
 * the wall, which reads no ladder, passes 3.
 */
export function rowFigure(amount: HTMLElement, node: HTMLElement, figure: string, rowTier: number, cut: number): void {
    const wraps = rowTier === 3 && figure.length >= cut;
    if (wraps) {
        amount.classList.add('fig-wraps');
    }
    moneyFigure(node, figure, wraps && figure.length >= ROW_BREAK_CHARS);
}

/**
 * A face or pay-sheet figure and its row's tier, painted together, so the
 * size the row wears and the breaks the figure carries can never disagree.
 * The row carries the attribute (the last rung re-flows the row, not only
 * the figure); none at tier 0.
 */
function paintCardFigure(row: HTMLElement, node: HTMLElement, figure: string): void {
    const tier = cardFigureTier(figure);
    if (tier > 0) {
        row.setAttribute('data-price-tier', String(tier));
    } else {
        row.removeAttribute('data-price-tier');
    }
    markFigureStep(row, figure);
    moneyFigure(node, figure, tier === 3);
}

/**
 * A labelled unit rate under the asked amount. Never written into the
 * price node: `askedSats` is what the covenant takes, and this is not it.
 */
function rateLine(offer: StallOffer, view: StallView): HTMLElement {
    const line = el('span', 'item-rate');
    line.setAttribute('data-role', 'rate');
    const decimals = knownDecimals(view.tokens, offer.tokenId);
    const formatted =
        decimals !== undefined && offer.priceNanoSatsPerAtom !== undefined
            ? formatTokenRate(offer.priceNanoSatsPerAtom, decimals)
            : undefined;
    if (formatted === undefined) {
        line.textContent = copy.DASHED_PRICE;
    } else if (formatted === RATE_TOO_SMALL) {
        line.textContent = copy.tokenRateBound(formatted);
    } else {
        line.textContent = copy.tokenRate(formatted);
    }
    return line;
}

/**
 * In-place detail. Lives next to the row button, never inside it: an `<a>`
 * nested in `button.item` would fire the row's own click.
 */
/**
 * One token's face, on one rail — the expander raised to a surface of its
 * own, in-flow under the sign where the rows were. A listing's face is name,
 * `from` and the figure, stock, one control to the token page, and the two
 * handoff sentences (two different truths, decided once); the rate, the fiat
 * glance, "lowest of N", the covenant rows, the token's facts and words fold
 * under "How this works". A quote's face is the seller's words as title, the
 * genesis name under it, the borrowed-id warning, the figure in the unit they
 * wrote, Pay, and one sentence — the mechanism folds. Neither composes a
 * BIP21: the pay sheet is where money is composed. The face never holds the
 * live paint (see `OVERLAY_TABLE`): a listing's figure is the chain's.
 */
function itemFace(
    view: StallView,
    tokenId: string,
    rail: 'listings' | 'quotes',
    handlers: StallHandlers,
): HTMLElement | null {
    const panel = el('div', 'item-face');
    panel.setAttribute('data-role', 'item-face');
    const back = el('button', 'item-back');
    back.append(
        glyph('back'),
        el('span', undefined, rail === 'quotes' ? copy.ITEM_BACK_QUOTES : copy.ITEM_BACK_LISTINGS),
    );
    back.type = 'button';
    back.setAttribute('data-role', 'item-back');
    back.setAttribute('data-focus-key', 'item-back');
    back.addEventListener('click', () => handlers.onCloseSheet());
    panel.append(back);
    const card = el('div', 'card face');
    panel.append(card);
    const how = el('div');

    if (rail === 'quotes') {
        const item = quotedItems(view).find((row) => row.tokenId === tokenId);
        if (item === undefined) {
            return null;
        }
        const named = quoteNaming(view, tokenId);
        const minted = view.genesis?.get(tokenId);
        const headRow = el('div', 'face-h');
        headRow.append(faceIcon(tokenId, named.title, minted !== 'not-attributed', handlers));
        const names = el('div');
        names.append(el('div', 'face-nm', named.title));
        if (named.words !== undefined) {
            // Whole, never cut: the row's one line opens here to read the rest.
            const under = el('div', 'face-words', named.words);
            under.setAttribute('data-role', 'quote-words');
            names.append(under);
        }
        if (named.note !== undefined) {
            const note = el('div', 'pay-sub', named.note);
            note.setAttribute('data-role', 'quote-no-words');
            names.append(note);
        }
        if (minted === 'not-attributed') {
            const borrowed = el('div', 'pay-sub warn', copy.QUOTE_NOT_MINTED_HERE);
            borrowed.setAttribute('data-role', 'quote-not-minted');
            names.append(borrowed);
        }
        headRow.append(names);
        card.append(headRow);
        const figure = el('div', 'face-x');
        const q = el('span', 'x pay-q');
        q.setAttribute('data-role', 'seller-price');
        paintCardFigure(figure, q, quoteFigure(item.price));
        figure.append(q, lookMark('figure'));
        card.append(figure);
        const surcharge = quoteSurchargeNode(item.price, 'div', 'pay-sub quote-surcharge face-surcharge');
        if (surcharge !== null) {
            card.append(surcharge);
        }
        const open = el('button', 'buy pay-btn', copy.PAY_OPEN);
        open.type = 'button';
        open.setAttribute('data-role', 'pay-open');
        open.setAttribute('data-focus-key', `pay-open:${tokenId}`);
        const onOpenPay = handlers.onOpenPay;
        if (onOpenPay !== undefined) {
            open.addEventListener('click', () => onOpenPay(tokenId));
        }
        card.append(open);
        card.append(el('p', 'fine', copy.QUOTE_PAID_DIRECT));
        how.append(el('p', 'fine', copy.PAY_NOTE_DIRECT));
        const tolerance = toleranceLine(item.price);
        if (tolerance !== null) {
            how.append(tolerance);
        }
        const age = quoteAgeNode(view, tokenId, 'p', 'fine');
        if (age !== null) {
            how.append(age);
        }
        if (minted === 'attributed') {
            const here = el('p', 'fine', copy.QUOTE_MINTED_HERE);
            here.setAttribute('data-role', 'quote-minted');
            how.append(here);
        }
        card.append(faceFold(view, how, handlers));
        if (offersOf(view).some((offer) => offer.tokenId === tokenId)) {
            const across = el('button', 'pay-pointer');
            across.append(el('span', undefined, copy.LISTED_POINTER), glyph('forward'));
            across.type = 'button';
            across.setAttribute('data-role', 'listed-pointer');
            across.addEventListener('click', () => {
                handlers.onOpenItem(tokenId, 'listings');
            });
            panel.append(across);
        }
        return panel;
    }

    const listing = listingsInShopOrder(view).find((row) => row.tokenId === tokenId);
    if (listing === undefined) {
        return null;
    }
    const offer = cheapestOf(listing);
    const ticker = tokenTicker(view.tokens, offer.tokenId);
    const meta = tokenMeta(view.tokens, offer.tokenId);
    const name = tokenName(view.tokens, offer.tokenId);
    const headRow = el('div', 'face-h');
    headRow.append(faceIcon(offer.tokenId, name, true, handlers));
    headRow.append(el('div', 'face-nm', name));
    card.append(headRow);

    const figure = el('div', 'face-x');
    if (isUnbuyable(offer)) {
        // No figure and no stand-in for one: the label alone, as on the row.
        figure.append(unbuyableLabel('item-u'));
        card.append(figure);
        // Both counts only when the genesis decimals are known: at 0,
        // `formatAtoms` prints atoms verbatim, and "less than 13000000000"
        // for 1.3 tokens is a wrong number, not a missing one (CLAUDE §8's
        // `knownDecimals` rule, which this sentence did not follow).
        const known = knownDecimals(view.tokens, offer.tokenId);
        card.append(
            el(
                'div',
                'ctx',
                known === undefined
                    ? copy.UNBUYABLE_LINE_UNCOUNTED
                    : copy.unbuyableLine(
                          formatAtoms(offer.minAcceptedAtoms!, known),
                          formatAtoms(offer.atoms, known),
                      ),
            ),
        );
        // The seller's words on the card, labelled as theirs (2026-09-09: a
        // description that was on the page could not be found under the
        // fold). The token's facts and the minter's link stay folded.
        const described = tokenDescription(view, offer.tokenId);
        if (described !== undefined) {
            card.append(described);
        }
        how.append(tokenFacts(offer, meta, ticker));
        const link = tokenLink(meta);
        if (link !== undefined) {
            how.append(link);
        }
        // No link out: Cashtab will not show this row either.
        how.append(el('p', 'fine', copy.HANDOFF_FINE_PRINT));
        card.append(faceFold(view, how, handlers));
        return panel;
    }
    if (offer.askedAtoms < offer.atoms) {
        figure.append(el('span', 'item-from from', copy.PRICE_FROM));
    }
    // `x` alone: the theme sheets size `.item-x` for the row's tag, and the
    // face's figure has its own size on every look.
    const asked = el('span', 'x');
    asked.setAttribute('data-role', 'price');
    paintCardFigure(figure, asked, formatXec(offer.askedSats));
    figure.append(asked);
    figure.append(el('span', 'item-u', copy.XEC), lookMark('figure'));
    card.append(figure);
    // The stock, summed across every listing of this token: each addend is a
    // UTXO's own remaining atoms, so the sum is chain truth. Omitted, not
    // guessed, when the genesis decimals never arrived.
    const known = knownDecimals(view.tokens, offer.tokenId);
    if (known !== undefined) {
        const totalAtoms = listing.offers.reduce((sum, o) => sum + o.atoms, 0n);
        const stock = el('div', 'face-stock', copy.remainingAtoms(formatAtoms(totalAtoms, known)));
        stock.setAttribute('data-role', 'item-stock');
        card.append(stock);
    }
    // The seller's words on the card, under the figure and before the
    // handoff, labelled as theirs — a signature proves who wrote a sentence,
    // not that it is true, and it sits beside the covenant's own figure. It
    // lived under the closed fold, three taps from the row, and a
    // description that was on the page could not be found (2026-09-09).
    const described = tokenDescription(view, offer.tokenId);
    if (described !== undefined) {
        card.append(described);
    }
    const href = cashtabTokenUrl(offer.tokenId);
    if (href !== undefined) {
        const cta = el('a', 'buy', copy.OPEN_IN_CASHTAB);
        cta.href = href;
        cta.target = '_blank';
        // No opener: Stall has no reason to reach into that tab, and leaving
        // the handle would let it reach back into this one.
        cta.rel = 'noopener noreferrer';
        card.append(cta);
    }
    // The two most load-bearing sentences on the buyer's path, and an
    // explanation, not an error: `.note`, never the danger colour.
    card.append(el('div', 'note', copy.HANDOFF_MAY_PRESELECT));
    card.append(el('div', 'note', copy.HANDOFF_PRICE_IS_NOT_THE_ROW));

    how.append(rateLine(offer, view));
    const fiat = formatFiat(offer.askedSats, view.fiatRate, view.fiatCode ?? '');
    if (fiat !== undefined) {
        // One line: the figure, then whose figure it is (owner, 2026-09-23 —
        // CoinGecko named beside every CoinGecko figure, never on a line of
        // its own). Two sibling spans, because `[data-role="fiat"]` holds the
        // converted figure and nothing else; the source mounts only here, so
        // it leaves with the figure when the feed did not answer.
        const row = el('span', 'item-fiat-row');
        const fiatLine = el('span', 'item-fiat', fiat);
        fiatLine.setAttribute('data-role', 'fiat');
        const source = el('span', 'item-fiat-src', copy.FIAT_SOURCE);
        source.setAttribute('data-role', 'fiat-source');
        row.append(fiatLine, source);
        how.append(row);
    }
    if (listing.offers.length > 1) {
        how.append(el('span', 'item-lots', copy.lowestOfListings(listing.offers.length)));
    }
    // Both token counts only when the genesis decimals are known: at 0,
    // `formatAtoms` prints atoms verbatim, and "1000000000 left" for one
    // token is not a missing number, it is a wrong one (CLAUDE §8).
    if (known !== undefined) {
        const minAtoms = formatAtoms(offer.askedAtoms, known);
        how.append(sheetRow(copy.MIN_PURCHASE, ticker !== undefined ? `${minAtoms} ${ticker}` : minAtoms));
    }
    // The face's other money figure, on the card ladder's every step (round
    // 2, the critic's P2-1): its row carries the figure's tier, stall.css
    // steps its size, and past the last ceiling it breaks after a comma.
    const youPay = formatXec(offer.askedSats);
    how.append(sheetRow(copy.YOU_PAY, copy.payAmount(youPay), true, cardFigureTier(youPay), youPay));
    if (known !== undefined) {
        how.append(sheetRow(copy.THIS_STALLS_STOCK, copy.remainingAtoms(formatAtoms(offer.atoms, known))));
    }
    if (listing.offers.length > 1) {
        how.append(listingsBlock(listing, view));
    }
    how.append(tokenFacts(offer, meta, ticker));
    const link = tokenLink(meta);
    if (link !== undefined) {
        how.append(link);
    }
    how.append(el('p', 'fine', copy.HANDOFF_FINE_PRINT));
    card.append(faceFold(view, how, handlers));
    // The other rail's face, not a tab switch: on a face there are no tabs,
    // so a switch would repaint the same face and leave "Listings" false.
    if (quotedItems(view).some((item) => item.tokenId === tokenId)) {
        const across = el('button', 'pay-pointer');
        across.append(el('span', undefined, copy.PAY_POINTER), glyph('forward'));
        across.type = 'button';
        across.setAttribute('data-role', 'pay-pointer');
        across.addEventListener('click', () => {
            handlers.onOpenItem(tokenId, 'quotes');
        });
        panel.append(across);
    }
    return panel;
}

/**
 * The face's fold. Its open state rides the overlay (`how`), because every
 * unsolicited paint rebuilds the face — a book tick, a stranger's dust, the
 * fiat answer — and a fold that shut itself under a reader is a regression
 * the old expander could not have. The summary carries a focus key for the
 * same reason: a repaint with focus on it must not land on `<body>`.
 */
function faceFold(view: StallView, how: HTMLElement, handlers: StallHandlers): HTMLElement {
    const fold = sheetFold('item-how', copy.PAY_HOW_FOLD, how) as HTMLDetailsElement;
    fold.open = view.overlay.kind === 'item' && view.overlay.how === true;
    fold.querySelector('summary')?.setAttribute('data-focus-key', 'item-how');
    fold.addEventListener('toggle', () => {
        handlers.onItemHow?.(fold.open);
    });
    return fold;
}

/**
 * The token's picture on the face, as a control that opens it at full size
 * (owner, 2026-09-18: "bấm vào icon để phóng to ảnh trong detail").
 *
 * A button around the tile rather than a listener on it: the tile is a `div`
 * that may hold an image or two letters, and a control a keyboard can reach
 * has to say so in the markup. The cue is a drawn glyph, like every other
 * mark in this chrome, and it is painted whether or not the picture has
 * loaded — the swap-in happens without a repaint, so a cue gated on the
 * image would be missing exactly when the reader arrived.
 *
 * What opens is 256px, the largest the icon Worker routes (§4). No claim of
 * magnification is made anywhere in the copy for that reason.
 */
function faceIcon(
    tokenId: string,
    name: string,
    attributed: boolean,
    handlers: StallHandlers,
): HTMLElement {
    const tile = itemIcon(tokenId, name, 'item-ic-lg', ICON_HERO_SIZE, attributed);
    if (handlers.onZoomIcon === undefined) {
        return tile;
    }
    const btn = el('button', 'face-ic');
    btn.type = 'button';
    btn.setAttribute('data-role', 'face-icon');
    btn.setAttribute('data-focus-key', 'face-icon');
    btn.setAttribute('aria-label', `${copy.ITEM_ICON_OPEN} — ${name}`);
    btn.append(tile);
    const cue = el('span', 'face-ic-cue');
    cue.setAttribute('aria-hidden', 'true');
    cue.append(glyph('expand'));
    btn.append(cue);
    btn.addEventListener('click', () => handlers.onZoomIcon!(true));
    return btn;
}

/**
 * The picture at full size over the face. Its own scrim, because it covers
 * the stall the way a sheet does and the layout probe measures inside the
 * scrim it finds (`data-role="zoom"` joins that list in `probe.ts`).
 *
 * Shown SQUARE and uncropped even where the look crops its tile round —
 * Rural's hero is a circle, and a circle is the shelf's framing, not the
 * seller's picture. What is enlarged is the artwork, not the frame.
 */
function zoomSheet(
    tokenId: string,
    name: string,
    attributed: boolean,
    handlers: StallHandlers,
): HTMLElement {
    const scrim = el('div', 'zoom-scrim');
    scrim.setAttribute('data-role', 'zoom');
    // One card inside the scrim, the way a sheet is one card inside its own:
    // the probe measures a modal's readable surface for being bounded and
    // scrollable, and a scrim whose content is loose children has no such
    // surface to measure.
    const card = el('div', 'zoom-card');
    const frame = el('div', 'zoom-frame');
    frame.append(itemIcon(tokenId, name, 'zoom-ic', ICON_HERO_SIZE, attributed));
    card.append(frame);
    card.append(el('p', 'zoom-name', name));
    scrim.append(card);
    const close = el('button', 'mini another zoom-close', copy.ITEM_ICON_CLOSE);
    close.type = 'button';
    close.setAttribute('data-role', 'zoom-close');
    close.setAttribute('data-focus-key', 'zoom-close');
    close.addEventListener('click', () => handlers.onZoomIcon?.(false));
    card.append(close);
    scrim.addEventListener('click', (ev) => {
        // The ground closes it; the picture and its words do not.
        if (ev.target === scrim) {
            handlers.onZoomIcon?.(false);
        }
    });
    // Escape, like every other surface that covers the stall — a thing a
    // keyboard cannot dismiss is not a dialog. Bound on the scrim, which
    // takes focus on open, so no listener outlives the paint.
    scrim.addEventListener('keydown', (ev) => {
        if ((ev as KeyboardEvent).key === 'Escape') {
            ev.preventDefault();
            handlers.onZoomIcon?.(false);
        }
    });
    scrim.tabIndex = -1;
    scrim.setAttribute('data-focus-key', 'zoom');
    scrim.setAttribute('role', 'dialog');
    scrim.setAttribute('aria-modal', 'true');
    trapTab(scrim);
    queueMicrotask(() => {
        if (scrim.isConnected && !scrim.contains(scrim.ownerDocument.activeElement)) {
            close.focus();
        }
    });
    return scrim;
}

/** The face for the overlay on the view, or null when it names nothing on that rail. */
function facePanel(view: StallView, handlers: StallHandlers): HTMLElement | null {
    if (view.overlay.kind !== 'item' || !overlayMounts(view)) {
        return null;
    }
    return itemFace(view, view.overlay.tokenId, view.overlay.rail, handlers);
}

/**
 * Every listing of one token in this stall, cheapest first. Each row's figure
 * is that offer's own `askedSats` — a real asked amount, so it wears
 * `data-role="price"` and the probe guards it like any other money figure.
 * The meta beside it is the row's own minimum take and remaining stock; an
 * unbuyable row says so instead of advertising a price its covenant refuses.
 */
function listingsBlock(listing: TokenListing, view: StallView): HTMLElement {
    const wrap = el('div', 'listings');
    wrap.setAttribute('data-role', 'listings');
    wrap.append(
        el('div', 'token-desc-label', copy.listingsAtThisStall(listing.offers.length)),
    );
    const d = decimalsOf(view.tokens, listing.tokenId);
    const known = knownDecimals(view.tokens, listing.tokenId);
    const ticker = tokenTicker(view.tokens, listing.tokenId);
    const sorted = [...listing.offers].sort((a, b) =>
        a.askedSats < b.askedSats ? -1 : a.askedSats > b.askedSats ? 1 : 0,
    );
    for (const offer of sorted) {
        const line = el('div', 'listing-line');
        if (isUnbuyable(offer)) {
            line.append(unbuyableLabel('listing-meta'));
        } else {
            const figure = el('span', 'listing-x', copy.payAmount(formatXec(offer.askedSats)));
            figure.setAttribute('data-role', 'price');
            line.append(figure);
            const minAtoms = formatAtoms(offer.askedAtoms, d);
            const parts = [
                copy.listingMin(ticker !== undefined ? `${minAtoms} ${ticker}` : minAtoms),
            ];
            if (known !== undefined) {
                parts.push(copy.remainingAtoms(formatAtoms(offer.atoms, known)));
            }
            line.append(el('span', 'listing-meta', parts.join(' · ')));
        }
        wrap.append(line);
    }
    return wrap;
}

/**
 * The homepage from the token's genesis, if it is one this app will offer to
 * open. Two clicks, never one: the string was written by whoever minted the
 * token, it is permanent, and nobody checked it. So the reader sees the label,
 * the warning and the full destination before anything is a link at all —
 * and what opens is the parsed URL that was displayed, not the raw field.
 *
 * `noopener noreferrer` because the opened page must not reach back into this
 * one and must not learn which stall sent it.
 */
/**
 * The seller's own words about this token, when they published any.
 *
 * **Nothing at all when there are none.** A card must never carry an empty
 * description slot: absent here means "the seller wrote none" *or* "our walk
 * did not reach it", and only one of those is a fact about them. Printing the
 * first while holding the second is the collapse §4 exists to prevent.
 *
 * Rendered as text through `textContent`, like everything else here, and
 * deliberately not linkified. Stall's whole product is a handoff to Cashtab; a
 * seller-supplied clickable URL sitting beside that handoff would be the best
 * phishing surface this origin could ship. The genesis link already has its
 * own armed, confirmed control — this is not that.
 */
function tokenDescription(view: StallView, tokenId: string): HTMLElement | undefined {
    const text = view.descriptions?.get(tokenId);
    if (text === undefined || text === '') {
        return undefined;
    }
    const wrap = el('div', 'token-desc');
    wrap.setAttribute('data-role', 'token-description');
    wrap.append(el('div', 'token-desc-label', copy.TOKEN_DESCRIPTION_LABEL));
    wrap.append(el('p', 'token-desc-text', text));
    return wrap;
}

/**
 * The homepage from the token's genesis, in two deliberate steps.
 *
 * The string was written by whoever minted the token, it is permanent on chain,
 * and nobody checked it — least of all this page, which reads the chain and
 * verifies no claim in it. So it does not arrive as a link. It arrives as text:
 * shortened, in the muted role, plainly inert. Touching it reveals who wrote it
 * and what that is worth, and only then does the same text become a link and
 * take the accent colour — the colour change *is* the signal that it is now
 * live, which is why the arming step does not also move it.
 *
 * And it is text all the way down: **this node holds no `href` until the
 * confirmation mounts.** The listener answered every click the same way, armed
 * or not, so an inline `href` served no road this page ever designed — the exit
 * is the `go` anchor below. What it did serve was middle-click, "open in new
 * tab", "copy link address" and a drag to the address bar: four ways to a
 * minter-written URL, none of which reaches a `click` listener, none of which
 * had seen the warning or the host. It stays an `<a>` — the ellipsis, the
 * shared `.token-link-url` dress the confirmation's own line wears — and stays
 * focusable and announced by `tabindex` and `role="link"`, with Enter and Space
 * doing what a press does. It is a control now, so it keeps the 44 px floor
 * every tappable control declares (§6, `every-tappable-control-keeps-a-44px-floor`);
 * the confirmation's copy of the URL is text, not a control, and wears
 * `token-link-full` to take the floor off again.
 *
 * Following it then asks once more, naming the host, because a link a reader
 * did not choose to follow, from a source nobody verified, on a page about
 * money, is a phishing surface. The confirm's `go` is the only `[href]` in the
 * block (`a-genesis-link-holds-no-destination-until-it-is-armed`), and it is an
 * anchor rather than `window.open`: the navigation stays a user gesture, so no
 * popup blocker eats it.
 */
function tokenLink(meta: TokenMeta | undefined): HTMLElement | undefined {
    const href = tokenUrl(meta?.url);
    if (href === undefined) {
        return undefined;
    }
    const wrap = el('div', 'token-link');
    wrap.setAttribute('data-role', 'token-link');
    wrap.append(el('div', 'token-link-label', copy.TOKEN_LINK_LABEL));

    // One node throughout, and it is the destination in full as *text*: read
    // whole, held nowhere. No `href`, `target` or `rel` until the reader has
    // confirmed, so there is nothing here to middle-click, copy or drag; the
    // `tabindex` and the role give back what the missing `href` took away.
    const link = el('a', 'token-link-url');
    link.textContent = href;
    link.tabIndex = 0;
    link.setAttribute('role', 'link');
    link.setAttribute('data-role', 'token-link-url');
    link.setAttribute('data-focus-key', `token-link:${meta?.tokenId ?? 'unknown'}`);
    link.setAttribute('aria-describedby', 'token-link-warning');

    const warning = el('p', 'note', copy.TOKEN_LINK_WARNING);
    warning.id = 'token-link-warning';
    warning.setAttribute('data-role', 'token-link-warning');
    warning.hidden = true;

    let armed = false;
    const activate = (): void => {
        if (!armed) {
            // First touch: say who wrote it, and let the colour say it is live.
            armed = true;
            warning.hidden = false;
            link.classList.add('token-link-live');
            return;
        }
        wrap.append(confirmLeaving(href));
    };
    // No `preventDefault` here: an anchor with no `href` has no navigation to
    // prevent, and that it has none is pinned by
    // `a-genesis-link-holds-no-destination-until-it-is-armed`.
    link.addEventListener('click', () => activate());
    // A `role="link"` is a promise to a keyboard, and this one is not a native
    // link any more: Enter and Space are the two strokes that keep it. Space
    // scrolls the page on anything that is not a button, so it is prevented.
    link.addEventListener('keydown', (ev) => {
        const key = (ev as KeyboardEvent).key;
        if (key !== 'Enter' && key !== ' ' && key !== 'Spacebar') {
            return;
        }
        ev.preventDefault();
        activate();
    });

    wrap.append(link);
    wrap.append(warning);
    return wrap;
}

/**
 * The last step before leaving. Names the host on its own line: a lookalike
 * domain is caught there and nowhere else in a long href.
 */
function confirmLeaving(href: string): HTMLElement {
    const scrim = el('div', 'sheet-scrim');
    scrim.setAttribute('data-role', 'leave-confirm');
    const box = el('div', 'sheet');
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', copy.TOKEN_LINK_CONFIRM_TITLE);
    box.tabIndex = -1;
    box.append(el('div', 'mid-t', copy.TOKEN_LINK_CONFIRM_TITLE));
    const host = tokenUrlHost(href);
    if (host !== undefined) {
        box.append(el('div', 'token-link-host', copy.tokenLinkHost(host)));
    }
    box.append(el('div', 'token-link-url token-link-full', href));
    box.append(el('p', 'note', copy.TOKEN_LINK_WARNING));

    const go = el('a', 'buy');
    go.textContent = copy.TOKEN_LINK_CONFIRM;
    go.href = href;
    go.target = '_blank';
    go.rel = 'noopener noreferrer';
    go.setAttribute('data-role', 'leave-confirm-go');
    const stay = el('button', 'mini', copy.TOKEN_LINK_CANCEL);
    stay.type = 'button';
    stay.setAttribute('data-role', 'leave-confirm-cancel');

    const close = (): void => scrim.remove();
    stay.addEventListener('click', close);
    go.addEventListener('click', close);
    scrim.addEventListener('click', (ev) => {
        if (ev.target === scrim) {
            close();
        }
    });
    scrim.addEventListener('keydown', (ev) => {
        if ((ev as KeyboardEvent).key === 'Escape') {
            ev.preventDefault();
            close();
        }
    });
    box.append(go);
    box.append(stay);
    scrim.append(box);
    trapTab(box);
    queueMicrotask(() => {
        if (box.isConnected) {
            box.focus();
        }
    });
    return scrim;
}

/**
 * Folded behind a native disclosure: the 64-character token id took two lines
 * in the middle of a card whose job is the price and the buy control. The
 * facts stay one tap away and fully rendered when open — and the layout probe
 * opens every <details> before it measures, so the fold cannot become a place
 * where a wrapped label or a covered figure hides (P0.5).
 */
function tokenFacts(
    offer: StallOffer,
    meta: TokenMeta | undefined,
    ticker: string | undefined,
): HTMLElement {
    const box = el('details', 'token-facts');
    box.append(el('summary', 'token-facts-summary', copy.TOKEN_FACTS_SUMMARY));
    if (ticker !== undefined) {
        box.append(sheetRow(copy.TOKEN_TICKER, ticker));
    }
    if (meta !== undefined) {
        box.append(sheetRow(copy.TOKEN_DECIMALS, String(meta.decimals)));
    }
    box.append(sheetRow(copy.TOKEN_ID, offer.tokenId));
    const type = meta?.tokenType;
    if (type !== undefined) {
        const label = copy.tokenTypeLabel(type.type, type.protocol);
        if (label !== undefined) {
            box.append(sheetRow(copy.TOKEN_TYPE, label));
        }
    }
    return box;
}

/**
 * A labelled fact in a sheet or a face's fold. The face's "You pay" passes
 * its figure's tier on the card ladder (`cardFigureTier`): the row carries
 * it from tier 1, stall.css steps the size on a phone, and tier 3 breaks
 * after a comma (`moneyFigure`). It passes the figure too, without its
 * ` XEC`, so the row carries its length step (`markFigureStep`). Every other
 * row is tier 0, carries no step, and is unchanged.
 */
function sheetRow(label: string, value: string, big = false, tier: 0 | 1 | 2 | 3 = 0, figure?: string): HTMLElement {
    const row = el('dl', big ? 'row big' : 'row');
    if (figure !== undefined) {
        markFigureStep(row, figure);
    }
    if (tier > 0) {
        row.setAttribute('data-price-tier', String(tier));
    }
    row.append(el('dt', undefined, label));
    const dd = el('dd');
    moneyFigure(dd, value, tier === 3);
    row.append(dd);
    return row;
}

/** The sign's pin control, when this screen offers one. */
type SignPin = { pinned: boolean; full: boolean; onToggle: () => void };

/**
 * The seller's name, with one letter marked as the sign's failing lamp.
 *
 * Round 13 (owner, 2026-09-17): "The sign hums" gains a flicker on ONE
 * letter, like a broken bulb — lit most of the time, guttering briefly, never
 * the other way round. The crest's own rule refused a flicker until now for a
 * reason that still holds: it paints on a text node, so the only thing it
 * could have animated was the whole seller's name, and dimming that on a
 * timer is the one thing this sign may not do. So the sign hands the crest a
 * single grapheme to fail on, and the name keeps standing.
 *
 * The span ships on every look and every screen, styled by nothing until the
 * root wears `att-hum`. That is the cheaper half of the trade: `header()`
 * would otherwise need to be told which decorations are worn, on every call
 * site, to place one `<span>`.
 *
 * **Graphemes, never code units.** A stall name is up to 32 bytes of
 * attacker-chosen legible text (§5) — Vietnamese stacks, emoji, combining
 * marks — and slicing by index would split a surrogate pair or tear a mark
 * off its base, painting a replacement character in the seller's own name.
 * `Intl.Segmenter` decides, and where it is missing the name is one text node
 * exactly as before: no lamp, no flicker, nothing broken.
 *
 * Which letter is the name's own, through a cheap deterministic hash, so it
 * is the same lamp on every repaint of a given stall rather than a new one
 * each time the socket ticks. Whitespace is skipped — a flickering space is
 * an effect nobody can see.
 */
function signName(name: string): HTMLElement {
    const h1 = el('h1', 'stall-name');
    const parts = graphemesOf(name);
    const lamp = parts === undefined ? undefined : lampAt(name, parts);
    if (parts === undefined || lamp === undefined) {
        h1.textContent = name;
        return h1;
    }
    const before = parts.slice(0, lamp).join('');
    const after = parts.slice(lamp + 1).join('');
    if (before !== '') {
        h1.append(document.createTextNode(before));
    }
    h1.append(el('span', 'sign-lamp', parts[lamp]!));
    if (after !== '') {
        h1.append(document.createTextNode(after));
    }
    return h1;
}

/** The name in user-perceived characters, or nothing when this runtime
 *  cannot tell where one ends — in which case the name is left whole. */
function graphemesOf(name: string): string[] | undefined {
    const seg = (Intl as { Segmenter?: typeof Intl.Segmenter }).Segmenter;
    if (seg === undefined) {
        return undefined;
    }
    return [...new seg(undefined, { granularity: 'grapheme' }).segment(name)].map(
        (part) => part.segment,
    );
}

/** A stable index into `parts`, skipping whitespace. FNV-1a over the name,
 *  because the lamp must not move between two paints of the same stall. */
function lampAt(name: string, parts: readonly string[]): number | undefined {
    const lit: number[] = [];
    parts.forEach((part, i) => {
        if (part.trim() !== '') {
            lit.push(i);
        }
    });
    if (lit.length === 0) {
        return undefined;
    }
    let hash = 0x811c9dc5;
    for (const unit of name) {
        hash = Math.imul(hash ^ unit.codePointAt(0)!, 0x01000193) >>> 0;
    }
    return lit[hash % lit.length];
}

/**
 * `data-script="cjk"` on a sign line written mostly in Han, kana or Hangul
 * (`scriptOf`, step 8f1): CSS cannot see a string's script, and a look may
 * set a CJK line differently from a Latin one. Each
 * line is judged on its own text. No shipped look reads the attribute, and a
 * line in any other script carries none. Test:
 * `the-sign-says-when-its-name-is-written-in-cjk`.
 */
function withScript(node: HTMLElement, text: string): HTMLElement {
    if (scriptOf(text) === 'cjk') {
        node.setAttribute('data-script', 'cjk');
    }
    return node;
}

export function header(
    name?: string,
    sub?: string,
    address?: string,
    tagline?: string,
    pin?: SignPin,
): HTMLElement {
    const hd = el('header', 'stall-head');
    // The sign is the seller's and carries no platform mark (round 9, owner
    // 2026-09-15). The mark stood here beside the seller's name from the
    // first build: a co-author on their shopfront, the one element no look or
    // decoration could dress, and a credential next to a name. Stall's own
    // surfaces keep it — the door, the stream plate, the share card, the
    // sparse-shop motif.
    const sign = el('div', 'stall-sign');
    const headings = el('div', 'stall-headings');
    if (name !== undefined && name !== '') {
        // The one <h1> on every screen. A screen reader needs an outline to
        // navigate by; the whole site was <div>s. `stall.css` selects on class,
        // so nothing restyles.
        headings.append(withScript(signName(name), name));
    }
    // The seller's own line, screened at decode like the name (tag 0x02) and
    // rendered as text through `textContent` like everything else. It is
    // their sign — the same surface class the name already is.
    if (tagline !== undefined && tagline !== '') {
        headings.append(withScript(el('div', 'stall-tagline', tagline), tagline));
    }
    if (sub !== undefined && sub !== '') {
        headings.append(el('div', 'stall-sub', sub));
    }
    sign.append(headings);
    if (pin !== undefined && name !== undefined && name !== '') {
        // The pin is one icon, not a sentence (owner's call 2026-08-30):
        // pinning is a visitor's flick, and the words live in the aria-label
        // where a reader needs them. It sits at the sign's top-right corner
        // (owner, 2026-09-16), the sign's last child positioned by CSS —
        // it shared the name's row until then and took 44px of it on every
        // screen. `has-pin` lets the headings keep clear of the corner.
        sign.classList.add('has-pin');
        sign.append(signPinButton(pin, name));
    }
    hd.append(sign);
    // The address belongs to the sign: it is what the shop is reachable at.
    // Never when it is already the name — an unnamed stall is titled by its own
    // route, and printing that twice says nothing the first line did not.
    if (address !== undefined && address !== '' && address !== name) {
        hd.append(addressLine(address));
    }
    return hd;
}

/**
 * The address on the sign is one compact control (round 9, owner 2026-09-16:
 * "bỏ nút copy, khung địa chỉ gọn lại, bấm vào để copy"). Round 8 painted it
 * as a row — a short-form toggle, the whole string and a separate Copy pill —
 * three things where a buyer needs one. The box is a `<button>`: the
 * payload's first and last eight characters on a phone, the whole string at
 * desk width (CSS swaps the two spans), a drawn copy glyph, and a tap that
 * writes the whole string and says "Copied" for `ADDR_COPIED_MS` before the
 * address comes back. When the clipboard refuses, the whole string is shown
 * instead, so the buyer can still read it. It keeps the `.addr` class the
 * probe protects and samples, and declares its own 44px floor.
 */
export const ADDR_COPIED_MS = 2500;

function addressLine(address: string): HTMLElement {
    const box = el('button', 'addr');
    box.type = 'button';
    box.setAttribute('data-role', 'addr-copy');
    box.setAttribute('aria-label', copy.addrCopyLabel(address));
    const said = el('span', 'addr-said', copy.EVENT_TXID_COPIED);
    box.append(el('span', 'addr-short', shortAddress(address)), el('span', 'addr-full', address), said, glyph('copy', 'addr-ic'));
    let timer: ReturnType<typeof setTimeout> | undefined;
    const shown = (): void => {
        box.setAttribute('data-copied', 'shown');
    };
    box.addEventListener('click', () => {
        const clipboard = navigator.clipboard;
        if (clipboard !== undefined && typeof clipboard.writeText === 'function') {
            void clipboard.writeText(address).then(() => {
                box.setAttribute('data-copied', 'true');
                if (timer !== undefined) {
                    clearTimeout(timer);
                }
                timer = setTimeout(() => {
                    box.removeAttribute('data-copied');
                }, ADDR_COPIED_MS);
            }, shown);
            return;
        }
        shown();
    });
    return box;
}

/**
 * The icon-only pin at the sign's corner. A thumbtack drawn through the DOM
 * (never markup strings), state on `aria-pressed`, words in the label. A
 * full door disables it and says which rule bit — the same refusal the
 * studio's text button used to carry, at a fraction of the room.
 */
function signPinButton(pin: SignPin, name: string): HTMLButtonElement {
    const btn = el('button', pin.pinned ? 'pin-btn pinned' : 'pin-btn');
    btn.type = 'button';
    btn.setAttribute('data-role', 'pin-stall');
    btn.setAttribute('data-focus-key', 'pin-stall');
    btn.setAttribute('aria-pressed', pin.pinned ? 'true' : 'false');
    const blocked = !pin.pinned && pin.full;
    btn.setAttribute(
        'aria-label',
        blocked ? copy.PIN_DOOR_FULL : pin.pinned ? copy.unpinLabel(name) : copy.PIN_TO_DOOR,
    );
    if (blocked) {
        btn.disabled = true;
        btn.title = copy.PIN_DOOR_FULL;
    } else {
        btn.title = pin.pinned ? copy.PINNED_ON_DOOR : copy.PIN_TO_DOOR;
        btn.addEventListener('click', pin.onToggle);
    }
    btn.append(glyph('pin', 'pin-ic'));
    return btn;
}

/** The sign pin for a resolved stall, when the app wired a toggle. */
function signPinOf(view: StallView, handlers: StallHandlers): SignPin | undefined {
    const raw = identityOf(view);
    const onPin = handlers.onTogglePin;
    if (raw === undefined || onPin === undefined) {
        return undefined;
    }
    return {
        pinned: view.isPinnedStall === true,
        full: view.pinnedDoorFull === true,
        onToggle: () => onPin(raw),
    };
}

/**
 * A per-theme header strip, above the sign. Its label and kind are theme data
 * (`domain/theme.ts`), so a theme carries its own ornament in its own row: this
 * function is written once and never grows when a theme is added — only a brand
 * new *kind* touches this file or the stylesheet. Modern ships none; the strip
 * simply does not appear. It decorates the top of the stall and is nowhere near
 * the price, which it must never cover.
 */
/**
 * `aria-modal="true"` is a promise that the rest of the page is not reachable,
 * and Escape plus initial focus is only half of keeping it. Without a Tab cycle
 * the third Tab is on the stall behind the scrim — a screen reader is told the
 * background is inert while the keyboard walks straight into it.
 *
 * Focus is cycled rather than the background made `inert`: the sheet is rebuilt
 * on every paint, and an `inert` attribute left on a stall that outlives its
 * overlay is a shop nobody can click.
 */
function trapTab(panel: HTMLElement): void {
    panel.addEventListener('keydown', (ev) => {
        const event = ev as KeyboardEvent;
        if (event.key !== 'Tab') {
            return;
        }
        const focusable = [...panel.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
            (node) => !node.hidden && node.getAttribute('aria-hidden') !== 'true',
        );
        if (focusable.length === 0) {
            // Nothing to move to, so the only honest answer is to stay put.
            event.preventDefault();
            return;
        }
        const first = focusable[0]!;
        const last = focusable[focusable.length - 1]!;
        const active = document.activeElement;
        if (event.shiftKey && (active === first || active === panel)) {
            event.preventDefault();
            last.focus();
        } else if (!event.shiftKey && active === last) {
            event.preventDefault();
            first.focus();
        }
    });
}

/**
 * `summary` is in the list because both sheets now fold the hex and the QR:
 * a `<summary>` is natively focusable, so a trap that did not count one let
 * Tab walk out of the dialog at the fold — the exact promise `aria-modal`
 * makes and the reason `trapTab` exists.
 */
const FOCUSABLE =
    'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"])';

/**
 * The elements a worn set needs, placed by mount rather than by row — so
 * adding a row to the catalogue is a table edit and never a change here. A
 * row's mount is the one it names, or the place its slot has always put a
 * node (`attachmentMount`, step 8f1): no shipped row names one, so every
 * shipped node stands where it did. `below-goods` and `above-dock` are the
 * two mounts a first-party look's row may name that no slot had; see the
 * loop.
 *
 * A `fringe` lives inside the ornament strip, which clips it, and is simply not
 * painted on a look that ships no strip: a decoration with nowhere to be is not
 * a decoration that goes somewhere else. A `yard` gets a reserved strip of its
 * own above the footer, so the sprite has a place that is not on top of
 * anything — the specimen's fixed offset from the bottom lands on whatever
 * happens to sit there, which in production is the share code.
 */
/**
 * Paint a look on the stall behind the sheet, decorations included.
 *
 * Applied to the live `.stall` rather than through a repaint, because a repaint
 * rebuilds the sheet and takes the focus out of the control being used. That is
 * the same reason the theme picker has always worked this way; decorations join
 * it because they are the other half of the same question.
 */
function previewLook(anchor: Element, themeId: number, flags: number): void {
    const stall = anchor.closest('.frame')?.querySelector('.stall');
    if (stall === null || stall === undefined || !Number.isInteger(themeId)) {
        return;
    }
    const worn = wornForLook(themeId, flags);
    applyTheme(stall as HTMLElement, decodeLook(themeId), worn);
    placeAttachmentNodes(stall as HTMLElement, worn);
}

function placeAttachmentNodes(
    stall: HTMLElement,
    worn: readonly ShippedAttachment[],
): void {
    for (const node of [...stall.querySelectorAll('[class^="att-"], [class*=" att-"]')]) {
        // A nested `.stall` — the door's deck — owns its own decorations:
        // the root's sweep must not strip a mini wearing `att-awning` as if
        // it were a stray node of this stall's.
        if (node.closest('.stall') !== stall) {
            continue;
        }
        if (node.parentElement !== null && !node.classList.contains('orn')) {
            node.remove();
        }
    }
    // The two mounts that stand outside the sign (step 8f1), each found
    // once per paint and filled in catalogue order: `below-goods` between a
    // panel's goods and its foot inside the scroller, `above-dock` between
    // the scroller and the dock. Neither exists until a row names it — no
    // shipped row does — and a screen with no scroller places nothing there.
    const childOf = (parent: Element | undefined, cls: string): Element | undefined =>
        parent === undefined ? undefined : [...parent.children].find((child) => child.classList.contains(cls));
    const scroller = childOf(stall, 'stall-scroll');
    let belowGoods = childOf(scroller, 'stall-body');
    let aboveDock = scroller;
    for (const row of attachmentNodesWanted(worn)) {
        const node = el('div', row.cls!);
        node.setAttribute('aria-hidden', 'true');
        const mount = attachmentMount(row);
        if (mount === 'below-goods' || mount === 'above-dock') {
            const after = mount === 'below-goods' ? belowGoods : aboveDock;
            if (after !== undefined) {
                after.after(node);
                if (mount === 'below-goods') {
                    belowGoods = node;
                } else {
                    aboveDock = node;
                }
            }
            continue;
        }
        if (mount === 'fringe') {
            stall.querySelector('.orn')?.append(node);
            continue;
        }
        if (mount === 'crest') {
            // Under the seller's own name — the signature stroke's home.
            const name = stall.querySelector('.stall-name-row') ?? stall.querySelector('.stall-name');
            name?.after(node);
            continue;
        }
        if (mount === 'badge') {
            // In flow INSIDE the headings column, under the chip — never a
            // sibling of the name row: a 50px badge beside the name wrapped
            // it at 390px. A real box the guard measures, jewellery rather
            // than a control.
            (stall.querySelector('.stall-headings') ?? stall.querySelector('.stall-sign'))?.append(
                node,
            );
            continue;
        }
        if (mount === 'trim') {
            // Behind the sign: a shallow stage before the head that paints
            // its own rays — one real box the guard can measure, folded out
            // of the flow by its own negative margin.
            stall.querySelector('.stall-head')?.before(node);
            continue;
        }
        if (mount === 'yard') {
            // The sprite is a second real node rather than a pseudo-element:
            // `::before` has no box, so the guard cannot measure it, and it is
            // refused outright for exactly that reason. The yard sits under
            // the sign now — a stage, not the footer's doormat: the first
            // billboard pass found the beetle below the fold on every screen.
            // Only the beetle carries a sprite; a yard row that is all stage
            // (the grid horizon) gets no empty child to style around.
            if (row.cls === 'att-beetle') {
                node.append(el('div', `${row.cls}-bug`));
            }
            const head = stall.querySelector('.stall-head');
            if (head === null) {
                stall.append(node);
            } else if (row.cls === 'att-beetle') {
                // The beetle's rail is a stage under the sign.
                head.after(node);
            } else {
                // A yard that is all floor (the grid horizon) belongs ABOVE
                // the sign: between the sign and the goods it read as a
                // divider band costing ~75px against the design's zero.
                head.before(node);
            }
        }
    }
}

function ornamentStrip(theme: DecodedTheme): HTMLElement | null {
    const orn = theme.ornament;
    if (orn === undefined) {
        return null;
    }
    // `kind` is a shipped enum, not chain bytes, so it is safe in a class name;
    // the label is set as text, never markup.
    return el('div', `orn orn-${orn.kind}`, orn.label);
}

/**
 * The footer every screen with a stall behind it shares. The default-stall
 * control is offered wherever an identity exists — including an unreachable
 * one, because wanting this stall back tomorrow does not depend on today's
 * index answering.
 */
/**
 * The shell's tab bar: Studio · Shop · Activity, our words leading. The
 * centre tab may carry the seller's manifest name **subordinate** to our
 * label (`Shop · <name>`) — never alone: a seller's 32 bytes styled as our
 * navigation is chrome in our voice, and a stall named "Settings" would read
 * as Stall speaking. Only the manifest name rides here, never the address.
 *
 * Sticky in flow, never `position: fixed`: the layout probe samples at
 * scroll 0, and a fixed bar sitting on the footer address at the bottom of a
 * long page would be invisible to it.
 */
function stallTabs(view: StallView, handlers: StallHandlers): HTMLElement {
    // A `<nav>` of buttons with `aria-current`, deliberately NOT
    // `role="tablist"`: these switch full panels, not in-page tabpanels,
    // and the half of the tab pattern this bar used to claim (`tablist` +
    // `tab` + `aria-selected`, with no `tabpanel`, no `aria-controls`, no
    // arrow keys) promises a screen reader keyboard behaviour that was
    // never there — worse than plain buttons that say where you are.
    const bar = el('nav', 'tabs');
    bar.setAttribute('aria-label', 'Stall panels');
    const active: PanelKind = view.panel ?? 'shop';
    const tabs: { key: PanelKind; label: string; name?: string }[] = [
        { key: 'studio', label: copy.TAB_STUDIO },
        { key: 'shop', label: copy.TAB_SHOP, name: view.stallName },
        { key: 'activity', label: copy.TAB_ACTIVITY },
    ];
    for (const tab of tabs) {
        const btn = el('button', tab.key === 'shop' ? 'tab tab-shop' : 'tab');
        btn.type = 'button';
        if (active === tab.key) {
            btn.setAttribute('aria-current', 'page');
        }
        btn.setAttribute('data-role', `tab-${tab.key}`);
        btn.setAttribute('data-focus-key', `tab-${tab.key}`);
        btn.append(el('span', 'tab-label', tab.label));
        if (tab.name !== undefined && tab.name !== '') {
            btn.append(el('span', 'tab-name', `· ${tab.name}`));
        }
        const go = handlers.onSwitchPanel;
        if (go !== undefined) {
            btn.addEventListener('click', () => go(tab.key));
        }
        bar.append(btn);
    }
    return bar;
}

/**
 * The seller studio: a launcher, not the sheet dismantled. It opens the same
 * modal publish sheet the footer control does, so the scrim, the tab trap,
 * and the mid-compose guard all keep their meaning (PLAN-REDESIGN P3).
 * Anyone can look — only this stall's wallet can sign, and the copy says so.
 *
 * Two titled sections — the record, then the share tools — wearing the shop's
 * own `.section-head` chrome so each look's section voice applies, but their
 * own data-role: `sectionHead` stamps `section-<category>`, and a studio head
 * answering a shop-category query would poison any test that walks them.
 * The browser preference trails with no heading of its own: one toggle is not
 * a section (the "single drawer" rule on `.section-head`'s own comment), and
 * it comes last because it is a preference of this browser, not a seller tool.
 */
/** One studio card: a head row with the title and one control, then rows. */
function studioCard(role: string, title: string): { card: HTMLElement; head: HTMLElement } {
    const card = el('section', 'card scard');
    card.setAttribute('data-role', `studio-card-${role}`);
    const head = el('div', 'scard-h');
    head.append(el('h2', 'scard-t', title));
    card.append(head);
    return { card, head };
}

/**
 * The stall's name over its tagline on the Name & look card (round 8, item
 * 3, owner 2026-09-15). It was one `kv` row — the tagline right-aligned and
 * muted beside the name — so a tagline of any length fought the name for one
 * line and wrapped ragged against the card's edge. Stacked, the name reads as
 * the sign does and the tagline runs under it; the role stays, so every
 * reader of `studio-name-row` finds the same block.
 */
function nameBlock(name: string, tagline: string): HTMLElement {
    const block = el('div', 'sname-block');
    block.setAttribute('data-role', 'studio-name-row');
    block.append(el('div', 'sname', name), el('div', 'stag', tagline));
    return block;
}

/** A label and a value on one line of a studio card. */
function kvRow(label: string, value: string, role?: string): HTMLElement {
    const row = el('div', 'kv');
    if (role !== undefined) {
        row.setAttribute('data-role', role);
    }
    row.append(el('span', undefined, label), el('span', undefined, value));
    return row;
}

/**
 * The studio: three cards and a preference. Name & look reads the stall
 * record back and carries the one control that changes it; Items & prices
 * lists the describe sheet's own set, one row per token with the two things
 * a seller does to one (a withheld token keeps its row and loses only the
 * price control, the sheet's own refusal); Share holds the link, the code,
 * the poster and the stream overlay's recipe under a fold. The browser
 * preference trails: it is this browser's, not the stall's. No count is
 * printed anywhere on it — a failed book leaves the items card listing what
 * the records still name, and a number would be a claim about the seller.
 */
function paintStudio(
    stall: HTMLElement,
    view: StallView,
    handlers: StallHandlers,
): void {
    stall.append(
        header(
            displayName(view),
            copy.STUDIO_SUB,
            view.address,
            view.tagline,
            signPinOf(view, handlers),
        ),
    );
    const body = el('main', 'stall-body studio');
    // The honest qualifier the dock label cannot carry.
    body.append(el('p', 'fine studio-lede', copy.STUDIO_LEDE));
    // The studio reads a record back to its author, so it says when it
    // could not: unreadable, unaddressed, truncated, an unknown look — the
    // same notes the shop paints (round 16; they were the shop's alone).
    settingsNotes(body, view);
    /*
     * Both launchers are gated on the address, and on nothing else:
     * `overlayMounts` refuses an overlay with no address, so a control offered
     * without one would set a state that paints nothing and holds `livePaint`
     * back forever.
     */
    const hasAddress = view.address !== undefined && view.address !== '';
    const openPublish = handlers.onOpenPublish;
    const openDescribe = handlers.onOpenDescribe;

    const name = studioCard('name', copy.STUDIO_CARD_NAME);
    if (hasAddress && openPublish !== undefined) {
        const change = el('button', 'mini', copy.STUDIO_CHANGE);
        change.type = 'button';
        change.setAttribute('data-role', 'studio-open-publish');
        change.setAttribute('data-focus-key', 'studio-open-publish');
        change.addEventListener('click', () => openPublish());
        name.head.append(change);
    }
    name.card.append(nameBlock(view.stallName ?? copy.STUDIO_NO_NAME, view.tagline ?? copy.STUDIO_NO_TAGLINE));
    // The rest of the record, read back (round 16): the announcement under
    // its chip, the look, and what is worn. One card, one record, one
    // "Change" — the rack stays inside the sheet that signs it.
    if (view.announcement !== undefined && view.announcement !== '') {
        const row = el('div', 'kv kv-top');
        row.setAttribute('data-role', 'studio-announcement-row');
        row.append(el('span', undefined, copy.STUDIO_ANNOUNCEMENT_ROW));
        const value = el('span', 'kv-ann');
        value.append(el('span', 'chip ann-chip', copy.ANNOUNCEMENT_CHIP));
        value.append(' ', view.announcement);
        row.append(value);
        name.card.append(row);
    }
    const look = kvRow(copy.STUDIO_LOOK_ROW, recordLookLabel(view), 'studio-look-row');
    look.classList.add('kv-top');
    name.card.append(look);
    name.card.append(wearingRow(view));
    name.card.append(el('p', 'fine', copy.DECOR_LEDE));
    if (!hasAddress || (openPublish === undefined && openDescribe === undefined)) {
        name.card.append(el('p', 'fine', copy.PUBLISH_UNAVAILABLE));
    }
    body.append(name.card);

    const items = studioCard('items', copy.STUDIO_CARD_ITEMS);
    if (hasAddress && openDescribe !== undefined) {
        const open = el('button', 'mini', copy.DESC_TITLE);
        open.type = 'button';
        open.setAttribute('data-role', 'studio-open-describe');
        open.setAttribute('data-focus-key', 'studio-open-describe');
        open.addEventListener('click', () => openDescribe());
        items.head.append(open);
    }
    const ids = describableTokenIds(view);
    if (ids.length === 0) {
        items.card.append(el('p', 'fine', copy.STUDIO_NO_ITEMS));
    }
    /*
     * The rows live in a box of their own, and the box has a ceiling (owner,
     * 2026-09-17: "làm dạng bảng cố định có thể vuốt được để không bị dài
     * ngoằn khi có nhiều token"). One row per token appended straight into
     * the card meant a seller with thirty tokens had a Studio thirty rows
     * long, with Share and the browser preference pushed off the end of a
     * scroll nobody finishes. The ceiling shows about five rows and scrolls
     * past them; under five it does nothing at all, because `max-height`
     * only bites when there is more.
     *
     * `overscroll-behavior: contain` keeps a flick inside the list from
     * carrying on into the page — the one thing that makes a nested scroller
     * feel broken on a phone. And no count is printed on it: the studio
     * prints none anywhere, because a number here is a claim about the
     * seller's inventory that a failed read cannot back (§5).
     */
    const rows = el('div', 'trows');
    rows.setAttribute('data-role', 'studio-items-scroll');
    for (const id of ids) {
        const row = el('div', 'trow');
        row.setAttribute('data-role', 'studio-item');
        row.setAttribute('data-token-id', id);
        const title = tokenName(view.tokens, id);
        // Initials for a withheld token: its record stays editable, its
        // artwork stays off every surface this page paints.
        row.append(itemIcon(id, title, undefined, undefined, !isWithheldToken(id, view.tokens.get(id))));
        const words = el('div', 'tbody');
        words.append(el('div', 'nm', title));
        const glance = tokenIdLine(view.tokens, id);
        if (glance !== undefined) {
            words.append(glance);
        }
        words.append(itemState(view, id));
        row.append(words);
        const acts = el('div', 'acts2');
        if (hasAddress && openDescribe !== undefined) {
            // One control: words, shelf and price are one record on one
            // sheet, and two buttons that opened the same sheet read as two
            // roads (owner, 2026-09-05).
            const describe = el('button', 'mini', copy.STUDIO_DESCRIBE_ROW);
            describe.type = 'button';
            describe.setAttribute('data-role', 'studio-item-describe');
            describe.setAttribute('data-focus-key', `studio-item-describe:${id}`);
            describe.addEventListener('click', () => openDescribe(id));
            acts.append(describe);
            // The describe sheet's own refusal, said where the row is: a
            // withheld token keeps its words and its shelf, and no quote.
            if (isWithheldToken(id, view.tokens.get(id))) {
                const why = el('span', 'fine', copy.DESC_QUOTE_WITHHELD);
                why.setAttribute('data-role', 'studio-item-withheld');
                acts.append(why);
            }
        }
        row.append(acts);
        rows.append(row);
    }
    if (ids.length > 0) {
        items.card.append(rows);
    }
    if (ids.length > 0 && hasAddress && openDescribe !== undefined) {
        // The set is listed ∪ described ∪ quoted, never a holdings read (the
        // studio is public), so a token minted and never listed is not here
        // until its seller names it — say where.
        const hint = el('p', 'fine', copy.STUDIO_ITEMS_HINT);
        hint.setAttribute('data-role', 'studio-items-hint');
        const guide = el('a', 'guide-link', copy.STUDIO_GUIDE_LINK);
        guide.setAttribute('href', '/guide#quotes');
        guide.setAttribute('data-role', 'studio-guide-link');
        hint.append(' ', guide);
        items.card.append(hint);
    }
    body.append(items.card);

    /*
     * Put it somewhere (round 16): the link first — the one thing used every
     * day — then four doors in one dress, each opening its own sheet. The
     * card used to hold the five tools stacked, in four control dresses,
     * with the embed code open for every seller; every door now says what
     * it opens in two lines and nothing on the card composes anything.
     */
    const share = studioCard('share', copy.STUDIO_CARD_SHARE);
    share.card.append(shareControl());
    const tools = el('div', 'tools');
    tools.setAttribute('data-role', 'studio-tools');
    const url = shareUrl();
    // The doors paint whether or not a handler is wired — the showroom wires
    // none, and a door the probe never measured is a door that ships
    // unmeasured; a press with no handler does nothing. Two gates only, the
    // poster's: the address (without one the sheet does not mount, and
    // `onOpenPoster` must not set an overlay `livePaint` then waits on
    // forever) and `fitsQr` (past the library's ceiling the poster would be
    // a sheet of text; the share control already explains the long link).
    if (hasAddress && fitsQr(url)) {
        tools.append(toolDoor('poster', copy.POSTER_OPEN, copy.POSTER_LEDE, 'open-poster', handlers.onOpenPoster));
    }
    // Desk-only by width, in CSS (`.tool[data-tool='window']`), never a
    // render gate: a link already composed must open at whatever width it is
    // opened at; what is desk-only is COMPOSING one.
    tools.append(toolDoor('window', copy.WINDOW_OPEN, copy.WINDOW_LEDE, 'studio-open-window', handlers.onOpenShopWindow));
    tools.append(
        toolDoor('stream', OBS_GUIDE_TITLE, copy.STUDIO_TOOL_STREAM_LEDE, 'studio-open-stream', handlers.onOpenStream),
    );
    tools.append(
        toolDoor('embed', copy.STUDIO_TOOL_EMBED, copy.STUDIO_TOOL_EMBED_LEDE, 'studio-open-embed', handlers.onOpenEmbed),
    );
    share.card.append(tools);
    body.append(share.card);

    const raw = identityOf(view);
    const onToggle = handlers.onToggleDefault;
    if (raw !== undefined && onToggle !== undefined) {
        const pref = el('div', 'pref studio-browser');
        const isDefault = view.isDefaultStall === true;
        const btn = el(
            'button',
            'mini another',
            isDefault ? copy.OPENING_BY_DEFAULT : copy.OPEN_BY_DEFAULT,
        );
        btn.type = 'button';
        btn.setAttribute('data-role', 'studio-default-stall');
        btn.setAttribute('data-focus-key', 'studio-default-stall');
        btn.setAttribute('aria-pressed', isDefault ? 'true' : 'false');
        if (isDefault) {
            // The pressed state carries the check; the words still say it.
            btn.prepend(glyph('check'));
        }
        btn.addEventListener('click', () => onToggle(raw));
        pref.append(btn);
        pref.append(el('p', 'fine', copy.STUDIO_DEFAULT_HINT));
        // The other thing this browser holds for this stall (§2's second
        // named exception): what the describe sheet's surcharge field opens
        // with, said in words, with the one control that forgets it.
        const remembered = view.rememberedSurcharge;
        const onForget = handlers.onForgetSurcharge;
        if (remembered !== undefined && onForget !== undefined) {
            const memory = el(
                'p',
                'fine',
                remembered === 'none' ? copy.STUDIO_SURCHARGE_MEMORY_NONE : copy.studioSurchargeMemory(remembered),
            );
            memory.setAttribute('data-role', 'studio-surcharge-memory');
            const forget = el('button', 'mini another', copy.STUDIO_FORGET_SURCHARGE);
            forget.type = 'button';
            forget.setAttribute('aria-label', copy.STUDIO_FORGET_SURCHARGE_LABEL);
            forget.setAttribute('data-role', 'studio-forget-surcharge');
            forget.setAttribute('data-focus-key', 'studio-forget-surcharge');
            forget.addEventListener('click', () => onForget());
            pref.append(memory, forget);
        }
        body.append(pref);
    }
    stall.append(body);
}

/**
 * One door off the "Put it somewhere" card: a `<button>` holding its name,
 * one line about what it opens, and the chevron. Four of them wear one
 * dress (`.tool`), and none carries `mini` — every look re-states `.t-* .mini`
 * at a specificity that would out-rank the door's own class.
 */
function toolDoor(
    kind: 'poster' | 'window' | 'stream' | 'embed',
    title: string,
    lede: string,
    role: string,
    onPress: (() => void) | undefined,
): HTMLButtonElement {
    const door = el('button', 'tool');
    door.type = 'button';
    door.setAttribute('data-tool', kind);
    door.setAttribute('data-role', role);
    door.setAttribute('data-focus-key', role);
    door.append(el('b', 'tool-t', title));
    door.append(el('span', 'tool-lede', lede));
    door.append(glyph('chevron', 'tool-ic'));
    if (onPress !== undefined) {
        door.addEventListener('click', () => onPress());
    }
    return door;
}

/**
 * What the stall wears, as the footer credit prints it — and, unlike the
 * credit, said in three states: worn, nothing worn, and not known. `worn`
 * is empty both when the seller wears nothing and when the holdings read
 * never answered (`heldTokens` undefined → nothing is worn), so the row
 * reads the holdings' own answer first: the §4 rule that an empty answer
 * and no answer are two things, on the one card where it would be a claim
 * about the seller's settings.
 */
function wearingRow(view: StallView): HTMLElement {
    const row = el('div', 'kv kv-top');
    row.setAttribute('data-role', 'studio-wearing-row');
    row.append(el('span', undefined, copy.STUDIO_WEARING_ROW));
    const value = el('span', 'kv-chips');
    if (CARRIES_WORN_ONLY_LOOKS && recordHeld(view) !== undefined) {
        // Held back for its sheet (8d2): nothing is worn because of this
        // page, and the record still names what was chosen.
        value.append(copy.STUDIO_WEARING_NOT_LOADED);
    } else if (recordLook(view).why === 'not-unlocked') {
        // Nothing is worn because the look is locked, not because the
        // seller chose nothing: "Nothing worn" here would be our refusal
        // reported as their choice.
        value.append(copy.STUDIO_WEARING_NOT_UNLOCKED);
    } else if (view.heldTokens === undefined) {
        value.append(copy.DECOR_ROW_UNKNOWN);
    } else if ((view.worn ?? []).length === 0) {
        value.append(copy.STUDIO_WEARING_NONE);
    } else {
        for (const worn of view.worn ?? []) {
            value.append(el('span', 'wchip', worn.label));
        }
    }
    row.append(value);
    return row;
}

/**
 * A token row's state, from what this load read and nothing else.
 *
 * Listed: from the book, and only when the book answered — every other
 * outcome (`empty`, `unreachable`, `plugin-missing`, `unreadable`, opening)
 * says NOTHING about a listing, never "not listed", because that would be
 * our failure printed as the seller's inventory (§4). The raw book, not
 * `offersOf`: a withheld token is listed on chain whatever the shop paints.
 * Quote: the figure as `quoteFigure` prints it under `seller-price` — the
 * one formatter, the one role — for a quote this page paints; a quote it
 * cannot (a unit it does not write, a genesis it could not read) is said
 * as that and never dropped. Words and shelf from the records. No kind is
 * named: `isPriceable` refuses, it does not classify.
 */
function itemState(view: StallView, tokenId: string): HTMLElement {
    const state = el('div', 'tstate');
    state.setAttribute('data-role', 'studio-item-state');
    const fetch = view.fetch;
    if (fetch !== undefined && fetch.kind === 'offers' && fetch.offers.some((offer) => offer.tokenId === tokenId)) {
        state.append(el('span', undefined, copy.STUDIO_STATE_LISTED));
    }
    const price = view.prices?.get(tokenId);
    if (price !== undefined) {
        if (quotedItems(view).some((item) => item.tokenId === tokenId)) {
            const quote = el('span');
            quote.append(copy.STUDIO_STATE_QUOTE, ' ');
            const figure = el('span', 'sp', quoteFigure(price));
            figure.setAttribute('data-role', 'seller-price');
            quote.append(figure);
            state.append(quote);
            const surcharge = quoteSurchargeNode(price, 'span', 'quote-surcharge');
            if (surcharge !== null) {
                state.append(surcharge);
            }
        } else {
            state.append(el('span', undefined, copy.STUDIO_STATE_QUOTE_UNSHOWN));
        }
    }
    if (view.descriptions?.has(tokenId) === true) {
        state.append(el('span', undefined, copy.STUDIO_STATE_WORDS));
    } else {
        state.append(el('span', 'no', copy.STUDIO_STATE_NO_WORDS));
    }
    const shelf = view.shelves?.get(tokenId);
    if (shelf !== undefined && shelf !== '') {
        state.append(el('span', undefined, `${copy.STUDIO_STATE_SHELF}: ${shelf}`));
    }
    return state;
}

/**
 * The stream recipe as its own sheet (round 16). The recipe is
 * `paintObsGuide`'s, unchanged — its pickers keep their state in module
 * scope, which is why this sheet holds nothing and the stall keeps updating
 * behind it. The head carries the lede, so the guide's own lead line is
 * hidden by the sheet's stylesheet rather than painted twice.
 */
function streamSheet(view: StallView, handlers: StallHandlers): HTMLElement {
    const sheet = el('div', 'sheet stream-sheet');
    sheet.setAttribute('data-role', 'stream-sheet');
    sheet.setAttribute('role', 'dialog');
    sheet.setAttribute('aria-modal', 'true');
    sheet.setAttribute('aria-label', OBS_GUIDE_TITLE);
    sheet.append(sheetHead(OBS_GUIDE_TITLE, OBS_GUIDE_LEDE, handlers));
    const body = el('div', 'sheet-body');
    paintObsGuide(body, view, handlers);
    sheet.append(body);
    sheet.append(sheetFoot(handlers));
    return sheet;
}

/**
 * The embed code as its own sheet (round 16): first the picture a visitor
 * sees — this look's own card at this origin, the same file the snippet
 * names — with the sentence that it is a still and never a shop; then the
 * code, readonly, with its copy control. The one line of HTML is the whole
 * of it, and the foot says so.
 */
function embedSheet(view: StallView, handlers: StallHandlers): HTMLElement {
    const sheet = el('div', 'sheet embed-sheet');
    sheet.setAttribute('data-role', 'embed-sheet');
    sheet.setAttribute('role', 'dialog');
    sheet.setAttribute('aria-modal', 'true');
    sheet.setAttribute('aria-label', copy.STUDIO_TOOL_EMBED);
    sheet.append(sheetHead(copy.STUDIO_TOOL_EMBED, copy.SHARE_EMBED_LEDE, handlers));
    const body = el('div', 'sheet-body embed-body');
    const picture = el('div', 'embed-pic');
    picture.append(el('p', 'pub', copy.EMBED_PICTURE));
    const img = el('img');
    img.src = embedImagePath(paintedThemeId(view));
    img.alt = copy.embedAlt(view.stallName);
    img.width = 600;
    img.height = 315;
    img.decoding = 'async';
    img.setAttribute('data-role', 'embed-picture');
    picture.append(img);
    picture.append(el('p', 'fine', copy.EMBED_PICTURE_NOTE));
    body.append(picture);
    const code = el('div', 'embed-codebox');
    code.append(el('p', 'pub', copy.EMBED_CODE));
    code.append(embedControl(view, false));
    code.append(el('p', 'fine', copy.EMBED_FINE));
    body.append(code);
    sheet.append(body);
    sheet.append(sheetFoot(handlers));
    return sheet;
}

function posterPaintFromStall(
    stall: HTMLElement,
    view: StallView,
    url: string,
    item?: PosterItem,
): PosterPaint {
    const fallbackFont = FONT_STACKS[0] ?? 'sans-serif';
    const bg = stall.style.getPropertyValue('--s-bg');
    const surface = stall.style.getPropertyValue('--s-surface');
    const text = stall.style.getPropertyValue('--s-text');
    const muted = stall.style.getPropertyValue('--s-muted');
    const accent = stall.style.getPropertyValue('--s-accent');
    const accentTwo = stall.style.getPropertyValue('--s-accent-2');
    const font = stall.style.getPropertyValue('--s-font');
    const radius = Number.parseFloat(stall.style.getPropertyValue('--s-radius'));
    const signCase = stall.style.getPropertyValue('--s-sign-case').trim();
    const tagline = view.tagline !== undefined && view.tagline !== '' ? view.tagline : undefined;
    const neo = stall.classList.contains('t-neo');
    const rural = stall.classList.contains('t-rural');
    const ink = accent === '' ? '#000000' : accent;
    const quiet = muted === '' ? '#555555' : muted;
    return {
        bg: bg === '' ? '#ffffff' : bg,
        surface: surface === '' ? '#ffffff' : surface,
        text: text === '' ? '#000000' : text,
        muted: quiet,
        accent: ink,
        accent2: accentTwo === '' ? ink : accentTwo,
        border: neo ? ink : rural ? quiet : undefined,
        radius: Number.isFinite(radius) ? radius : 0,
        font: font === '' ? fallbackFont : font,
        name: displayName(view) ?? url,
        nameCase: signCase === 'uppercase' ? 'uppercase' : 'none',
        nameWeight: rural ? '700' : '800',
        tagline,
        url,
        matrix: qrMatrix(url),
        nameLines: neo ? 3 : 2,
        item,
    };
}

/**
 * The quoted item a tag is about, or nothing. An unnamed tag is the first
 * quoted item (the Share card's control re-selected to the tag format); a
 * named token that is no longer quoted — removed, withheld, or dropped by a
 * re-read — is **nothing**, never another item: a tag for item B printed
 * under the seller's own name when they asked for A is paper, and "the item
 * you named is not quoted" and "here is an item" are two sentences.
 */
function posterItemOf(view: StallView): QuotedItem | undefined {
    const items = quotedItems(view);
    const asked = view.overlay.kind === 'poster' ? view.overlay.tokenId : undefined;
    if (asked === undefined) {
        return items[0];
    }
    return items.find((item) => item.tokenId === asked);
}

/** The tag's strings, resolved here so the canvas reads no view. */
function tagItemOf(view: StallView, item: QuotedItem): PosterItem {
    const named = quoteNaming(view, item.tokenId);
    return {
        name: named.title,
        ticker: tokenTicker(view.tokens, item.tokenId),
        words: named.words,
        figure: quoteFigure(item.price),
        initials: initials(named.title),
        borrowed: view.genesis?.get(item.tokenId) === 'not-attributed',
        stall: displayName(view) ?? '',
        // Resolved here, like the figure: the canvas paints strings.
        ...(item.price.surchargePct === undefined
            ? {}
            : { surcharge: copy.quoteSurchargeLine(item.price.surchargePct) }),
    };
}

/**
 * The tag's print page. Node order is the printed order, and it is the
 * stream quote card's content with the two truths paper needs added: the
 * icon (a real one — the print road is a plain `<img>`, no canvas and no
 * CORS), the token's name and ticker, the chip, the figure under the
 * seller's own role, the words, the borrowed-id line where the genesis is
 * another wallet's, the stall's name, the code that opens this page at the
 * item, the caption, the line about what paying does, the snapshot line,
 * and the whole link. Ink on white by its own classes — a browser prints
 * background graphics off by default, so `.item-ic`'s reversed-out letters
 * would print white on white; `.tag-ic` carries its own literals.
 */
function tagPage(item: QuotedItem, paintItem: PosterItem, landing: string): HTMLElement {
    const page = el('div', 'poster-page poster-tag');
    page.append(el('div', 'poster-rule'));
    page.append(el('p', 'poster-brand', copy.BROADCAST_BRAND));
    const tile = itemIcon(item.tokenId, paintItem.name, undefined, ICON_HERO_SIZE, !paintItem.borrowed);
    tile.className = 'tag-ic';
    // Paper is Stall's, never a look's: the tile's mark stays off the tag,
    // and its letters stand in the tile as they did before the mark had a
    // sibling to stand beside (every class on the page is styled ink on
    // white, `the-printed-tag-is-ink-on-white`).
    tile.querySelector('[data-look-mark]')?.remove();
    const letters = tile.querySelector('.ic-initials');
    letters?.replaceWith(...letters.childNodes);
    page.append(tile);
    page.append(el('div', 'tag-name', paintItem.name));
    if (paintItem.ticker !== undefined && paintItem.ticker !== '') {
        page.append(el('p', 'tag-ticker', paintItem.ticker));
    }
    page.append(el('span', 'tag-chip', copy.SELLER_QUOTE_CHIP));
    const figure = el('div', 'tag-figure', paintItem.figure);
    figure.setAttribute('data-role', 'seller-price');
    page.append(figure);
    // Right after the figure, the way the canvas paints it: a fact about the
    // figure, never a line that yields.
    if (paintItem.surcharge !== undefined) {
        const surcharge = el('p', 'tag-surcharge', paintItem.surcharge);
        surcharge.setAttribute('data-role', 'quote-surcharge');
        page.append(surcharge);
    }
    page.append(el('p', 'tag-words', paintItem.words ?? copy.QUOTE_NO_WORDS_LINE));
    if (paintItem.borrowed) {
        page.append(el('p', 'tag-borrowed', copy.QUOTE_NOT_MINTED_HERE));
    }
    if (paintItem.stall !== '') {
        page.append(el('p', 'tag-stall', paintItem.stall));
    }
    const qr = qrSvg(landing, copy.BROADCAST_QUOTE_QR_ALT);
    qr.classList.add('poster-qr');
    page.append(qr);
    page.append(el('p', 'poster-scan', copy.TAG_SCAN));
    page.append(el('p', 'tag-line', copy.BROADCAST_QUOTE_LINE));
    page.append(el('p', 'tag-snapshot', copy.TAG_SNAPSHOT));
    page.append(el('p', 'poster-url', landing));
    return page;
}

/** The stall's own print page: rule, brand, name, tagline, QR, caption, link. */
function stallPage(view: StallView, url: string): HTMLElement {
    // The page itself — the print stylesheet shows exactly this subtree. Node
    // order is the printed order: rule, brand, name, tagline, QR, caption,
    // link. The rule is the one themed mark on a black-on-white sheet, and the
    // brand line says whose window this is before the name says whose stall.
    const page = el('div', 'poster-page');
    page.append(el('div', 'poster-rule'));
    page.append(el('p', 'poster-brand', copy.BROADCAST_BRAND));
    const name = displayName(view);
    if (name !== undefined) {
        page.append(el('div', 'poster-name', name));
    }
    if (view.tagline !== undefined && view.tagline !== '') {
        page.append(el('p', 'poster-tagline', view.tagline));
    }
    const qr = qrSvg(url, copy.SHARE_QR_ALT);
    qr.classList.add('poster-qr');
    page.append(qr);
    page.append(el('p', 'poster-scan', copy.POSTER_SCAN));
    page.append(el('p', 'poster-url', url));
    return page;
}

function posterSheet(
    view: StallView,
    url: string,
    stall: HTMLElement,
    handlers: StallHandlers,
): HTMLElement {
    const asked: PosterFormat =
        view.overlay.kind === 'poster' ? view.overlay.format : 'print';
    const items = quotedItems(view);
    // A tag with nothing to draw is the stall poster, never a throw and never
    // another item: the state may say `tag` after the quote it named was
    // removed under it. One binding decides the select, the page, the
    // canvas, the CSS hook and the filename, so they cannot disagree.
    const item = asked === 'tag' ? posterItemOf(view) : undefined;
    const landing = item === undefined ? undefined : payLandingUrl(stallBaseUrl(), item.tokenId);
    const tagReady = item !== undefined && landing !== undefined && fitsQr(landing);
    const format: PosterFormat = asked === 'tag' && !tagReady ? 'print' : asked;
    const tagItem = format === 'tag' && item !== undefined ? tagItemOf(view, item) : undefined;
    const paint =
        format === 'tag' && landing !== undefined
            ? posterPaintFromStall(stall, view, landing, tagItem)
            : posterPaintFromStall(stall, view, url);
    const scrim = el('div', 'sheet-scrim poster-scrim');
    scrim.setAttribute('data-role', 'poster');
    const box = el('div', 'sheet poster-box');
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', copy.POSTER_TITLE);
    box.setAttribute('data-format', format);
    box.tabIndex = -1;

    const chooser = el('div', 'poster-chooser');
    chooser.append(el('p', 'pub', copy.POSTER_GROUP_FORMAT));
    /*
     * The formats as a strip of buttons with their shapes (round 16): a
     * `<select>` named five formats a seller could not tell apart. Each is
     * pressed or not (`aria-pressed`), and the choice is the app's state —
     * `onChoosePosterFormat` repaints the sheet — so the strip is rebuilt
     * with the format it shows and cannot disagree with the page.
     */
    const strip = el('div', 'fmts');
    strip.setAttribute('role', 'group');
    strip.setAttribute('aria-label', copy.POSTER_TITLE);
    strip.setAttribute('data-role', 'poster-formats');
    const formats: Array<[PosterFormat, string]> = [
        ['print', copy.POSTER_FORMAT_PRINT],
        ['square', copy.POSTER_FORMAT_SQUARE],
        ['story', copy.POSTER_FORMAT_STORY],
        ['stream', copy.POSTER_FORMAT_STREAM],
    ];
    // The tag is offered only where there is an item to tag.
    if (items.length > 0) {
        formats.push(['tag', copy.POSTER_FORMAT_TAG]);
    }
    const choose = handlers.onChoosePosterFormat;
    for (const [value, text] of formats) {
        const button = el('button', 'fmt');
        button.type = 'button';
        button.setAttribute('data-role', `poster-format-${value}`);
        button.setAttribute('data-focus-key', `poster-format-${value}`);
        button.setAttribute('aria-pressed', String(value === format));
        const shape = el('i', `fmt-shape fmt-${value}`);
        shape.setAttribute('aria-hidden', 'true');
        button.append(shape);
        button.append(el('span', undefined, text));
        if (choose !== undefined) {
            button.addEventListener('click', () => choose(value));
        }
        strip.append(button);
    }
    chooser.append(strip);
    chooser.append(el('p', 'fine', copy.POSTER_FORMAT_WHY));
    if (format === 'tag' && item !== undefined) {
        const pick = el('select', 'paste-in');
        pick.setAttribute('data-role', 'poster-item');
        pick.setAttribute('aria-label', copy.POSTER_ITEM_LABEL);
        for (const quoted of items) {
            const opt = el('option', undefined, tokenName(view.tokens, quoted.tokenId));
            opt.value = quoted.tokenId;
            pick.append(opt);
        }
        pick.value = item.tokenId;
        const chooseItem = handlers.onChoosePosterItem;
        if (chooseItem !== undefined) {
            pick.addEventListener('change', () => {
                chooseItem(pick.value);
            });
        }
        chooser.append(pick);
        const lede = el('p', 'fine', copy.TAG_LEDE);
        lede.setAttribute('data-role', 'tag-lede');
        chooser.append(lede);
    }
    box.append(chooser);

    // One page at a time: the tag's or the stall's, never both — two
    // `.poster-page`s print two sheets. The page and its one control side by
    // side from 680px (round 16), the page first in the DOM either way.
    const pair = el('div', 'poster-pair');
    pair.append(
        format === 'tag' && item !== undefined && tagItem !== undefined && landing !== undefined
            ? tagPage(item, tagItem, landing)
            : stallPage(view, url),
    );
    const side = el('div', 'poster-side');
    side.append(el('p', 'pub', copy.POSTER_GROUP_PAGE));
    if (format === 'print') {
        side.append(el('p', 'fine', copy.POSTER_PAGE_WHY));
    }
    pair.append(side);
    box.append(pair);

    const png = el('div', 'poster-png');
    png.setAttribute('data-role', 'poster-png');
    const canvas = document.createElement('canvas');
    canvas.setAttribute('data-role', 'poster-canvas');
    png.append(canvas);
    png.append(el('p', 'fine', copy.POSTER_PNG_LEDE));
    const save = el('button', 'buy', copy.POSTER_SAVE);
    save.type = 'button';
    save.setAttribute('data-role', 'poster-save');
    png.append(save);
    side.append(png);

    const pngKind: PosterKind = format === 'print' ? 'square' : format;
    // A tag's file names its item by the landing link's own prefix — a
    // ticker is chain text and not a filename, and three tags saved as one
    // name overwrite each other.
    const filename =
        format === 'tag' && item !== undefined
            ? `stall-tag-${item.tokenId.slice(0, PAY_PARAM_PREFIX)}.png`
            : `stall-${pngKind}.png`;
    save.addEventListener('click', () => {
        if (save.disabled) {
            return;
        }
        save.disabled = true;
        savePng(canvas, filename, () => {
            save.disabled = false;
        });
    });
    // PNG formats draw on every mount — the canvas is cheap. Print keeps
    // the page DOM and does not touch the canvas.
    if (format !== 'print') {
        drawPosterWhenFontsLoad(canvas, posterSpec(format, paint));
    }
    const controls = el('div', 'poster-controls');
    const print = el('button', 'buy', copy.POSTER_PRINT);
    print.type = 'button';
    print.setAttribute('data-role', 'poster-print');
    print.addEventListener('click', () => {
        window.print();
    });
    const close = el('button', 'mini', copy.POSTER_CLOSE);
    close.type = 'button';
    close.setAttribute('data-role', 'poster-close');
    const done = handlers.onClosePoster;
    if (done !== undefined) {
        close.addEventListener('click', done);
        scrim.addEventListener('click', (ev) => {
            if (ev.target === scrim) {
                done();
            }
        });
        scrim.addEventListener('keydown', (ev) => {
            if ((ev as KeyboardEvent).key === 'Escape') {
                ev.preventDefault();
                done();
            }
        });
    }
    side.append(print);
    if (format === 'print') {
        side.append(el('p', 'fine', copy.POSTER_PRINT_TIP));
    }
    controls.append(close);
    box.append(controls);
    scrim.append(box);
    trapTab(box);
    queueMicrotask(() => {
        if (box.isConnected) {
            box.focus();
        }
    });
    return scrim;
}

/**
 * Where the reader was in the Activity panel, per stall, for this page load.
 *
 * `renderStall` starts with `replaceChildren()`, so every unsolicited paint —
 * a stranger's dust on the script subscription is enough — used to throw a
 * reader halfway down the history straight back to the top. Module state
 * rather than view state on purpose: a scroll offset is not a fact about the
 * stall, and routing it through the app would repaint on every scroll event,
 * which is the thing this exists to survive. Keyed by identity so switching
 * stalls does not restore somebody else's place, and never persisted.
 */
/**
 * Where the reader was, for every panel. `renderStall` rebuilds the tree on
 * every paint — a reconnect, a book tick, the fiat answer — and a scroll
 * region rebuilt from scratch starts at the top: a visitor who reopened the
 * tab halfway down a shop or the studio was thrown to the sign (owner,
 * 2026-09-05). The old scroller's offset is read at the moment of the
 * repaint and put back on the new one when the screen is the same screen —
 * same stall, same panel, same overlay — and dropped when it is not: a face
 * just opened or a tab just pressed starts at its top on purpose. Never
 * persisted.
 */
let lastScreenKey: string | undefined;

/** Which paint is current, for the marquee's late re-measure: a paint since replaced measures nothing. */
let paintSerial = 0;

function screenKey(view: StallView): string {
    const item = view.overlay.kind === 'item' ? `${view.overlay.tokenId}/${view.overlay.rail}` : '';
    return `${identityOf(view) ?? ''}|${view.panel ?? 'shop'}|${view.overlay.kind}|${item}`;
}

/**
 * The activity panel: what this page watched arrive, and what a reader asked
 * the address's history for.
 *
 * **Two lists, two clocks, two caps** — mixing them is the same collapse §4
 * warns about wearing a clock. "Watching" is the live ring on the page clock,
 * capped at `MAX_STALL_EVENTS`; "History" is a walk on the chain's clock,
 * capped at `MAX_ACTIVITY_PAGES` round trips. One list holding both would
 * truncate the walk to fifty rows and date them from a clock that never saw
 * them.
 *
 * Neither list stands in for coverage it does not have: screens with no live
 * socket say "not watching" instead of showing an empty feed (an empty list
 * there would be a statement about us painted as one about the seller); a
 * known gap says activity may be missing; the caption dates from the last full
 * load, because `refresh()` empties the ring; and the history is walked only
 * when a reader asks, because it is round trips against somebody's index.
 */
function paintActivity(
    // The shell's scroll region, which is what a reader's place is measured
    // in: the panel paints into it and `historyControl` observes it.
    scroller: HTMLElement,
    view: StallView,
    handlers: StallHandlers,
): void {
    scroller.append(
        header(
            displayName(view),
            copy.ACTIVITY_SUB,
            view.address,
            view.tagline,
            signPinOf(view, handlers),
        ),
    );
    const body = el('main', 'stall-body');
    const watching = view.fetch?.kind === 'offers' || view.fetch?.kind === 'empty';
    if (!watching) {
        body.append(el('p', 'note', copy.ACTIVITY_NOT_WATCHING));
        scroller.append(body);
        return;
    }
    // The panel's notes fold under one press, closed, so the rows lead
    // (owner, 2026-09-08 — six blocks of copy stood above the first row on a
    // phone, then five, then this): what this panel is (a ring on the page
    // clock and a capped walk on the chain's, public, never a ledger), the
    // gap warning when a gap happened, the empty line while nothing has
    // arrived, and the walk's lede. Every fact stays; none of it leads.
    const about = el('div', 'activity-about');
    const note = el('p', 'fine', copy.STUDIO_ACTIVITY_NOTE);
    note.setAttribute('data-role', 'studio-activity-note');
    about.append(note);
    if ((view.activityGaps ?? 0) > 0) {
        const gaps = el('p', 'note', copy.ACTIVITY_GAPS);
        gaps.setAttribute('data-role', 'activity-gaps');
        about.append(gaps);
    }
    if ((view.events ?? []).length === 0) {
        const quiet = el('p', 'fine', copy.ACTIVITY_QUIET);
        quiet.setAttribute('data-role', 'activity-quiet');
        about.append(quiet);
    }
    const lede = el('p', 'fine', copy.ACTIVITY_HISTORY_LEDE);
    lede.setAttribute('data-role', 'activity-history-lede');
    about.append(lede);
    body.append(sheetFold('activity-about', copy.ACTIVITY_ABOUT_FOLD, about));
    body.append(watchingSection(view));
    body.append(historySection(view, handlers, scroller));
    scroller.append(body);

}

/**
 * The live ring: what this page watched arrive, on this page's clock. The
 * panel is one visual strip over two sections — this one and the walk under
 * it — with no heading on either: the live line leads, the walk's own lede
 * says the clock changes, and the rows wear one treatment. Two `<ol>`s
 * because they are two lists with two clocks and two caps; one strip because
 * a reader scrolls one feed.
 */
function watchingSection(view: StallView): HTMLElement {
    const wrap = el('section', 'activity-sec');
    wrap.setAttribute('data-role', 'activity-watching');
    // No "watching since" line (owner, 2026-09-08): each row's fold names
    // the clock it is dated by, and the gap warning and the empty line sit
    // under the panel's one fold. An empty ring is an empty section.
    const events = view.events ?? [];
    if (events.length === 0) {
        return wrap;
    }
    // An <ol>, because the feed IS an ordered list — a reader hears
    // "list, N items" instead of a run of unrelated lines.
    const list = el('ol', 'events');
    list.setAttribute('data-role', 'events');
    for (const event of events) {
        list.append(eventRow(event, view));
    }
    wrap.append(list);
    if (events.length >= MAX_STALL_EVENTS) {
        // A full ring has already dropped its oldest rows in silence.
        // The lede promises "what this page has seen arrive", and a
        // rolled ring has seen more than it shows — say so.
        wrap.append(el('p', 'fine', copy.activityCapped(MAX_STALL_EVENTS)));
    }
    return wrap;
}

/**
 * The walk: what a reader asked this address's history for.
 *
 * Every state it can be in says which it is, because they are four different
 * things and three of them are about us: a page in flight, a page that did not
 * answer, the end of the address's history, and our own page ceiling. Only the
 * third is a fact about the seller, and it is the only one worded as one.
 */
function historySection(
    view: StallView,
    handlers: StallHandlers,
    scroller: HTMLElement,
): HTMLElement {
    const wrap = el('section', 'activity-sec');
    wrap.setAttribute('data-role', 'activity-history');
    // The lede is under the panel's fold with the other notes.
    const history: StallHistory = view.history ?? { rows: [], pagesRead: 0 };
    // A transaction is painted once. The ring above already shows what arrived
    // while this page was open, on the page clock; a walked page holding the
    // same txid says nothing the reader needs twice, and the same payment
    // printed under two clocks read as two payments (owner, 2026-09-07). The
    // walk still holds the row — `mergeWithRing` carries the ring's facts into
    // it — so once the ring drops it (its cap) it is painted here from then on.
    const inRing = new Set((view.events ?? []).map((event) => event.txid));
    const rows = history.rows.filter((row) => !inRing.has(row.txid));
    if (rows.length > 0) {
        const list = el('ol', 'events');
        list.setAttribute('data-role', 'history');
        for (const row of rows) {
            list.append(eventRow(row, view));
        }
        wrap.append(list);
        // Only where a row could carry the label: a note about decorations on
        // a list holding none is chrome explaining a case that is not there.
        if (rows.some((row) => row.kind === 'token-move')) {
            wrap.append(el('p', 'fine', copy.ACTIVITY_HISTORY_DECOR_NOTE));
        }
    }
    if (history.failed === true) {
        wrap.append(el('p', 'note', copy.ACTIVITY_HISTORY_FAILED));
    }
    if (history.loading === true) {
        wrap.append(el('p', 'fine', copy.ACTIVITY_HISTORY_LOADING));
    }
    if (history.done === true) {
        wrap.append(el('p', 'fine', copy.ACTIVITY_HISTORY_END));
    } else if (history.capped === true) {
        wrap.append(el('p', 'note', copy.activityHistoryCapped(MAX_ACTIVITY_PAGES)));
    } else {
        wrap.append(historyControl(history, handlers, scroller));
    }
    return wrap;
}

/**
 * The one control that reads a page, and the sentinel that also calls it.
 *
 * A control rather than an automatic walk: this is up to ten round trips
 * against somebody's chronik index, any visitor can start one, and the cost is
 * theirs to spend. It is also the keyboard path — an observer-only trigger is
 * unreachable without a pointer, which would be a paging list nobody using a
 * keyboard could page.
 *
 * The observer **only calls the same handler**, and only after a scroll that
 * followed the last paint: a repaint rebuilds this subtree, so a sentinel that
 * armed itself on mount would fire a page read for every stranger's dust that
 * landed while the panel was open.
 */
function historyControl(
    history: StallHistory,
    handlers: StallHandlers,
    scroller: HTMLElement,
): HTMLElement {
    const wrap = el('div', 'history-foot');
    const retry = history.failed === true;
    const button = el(
        'button',
        'mini',
        retry
            ? copy.ACTIVITY_HISTORY_RETRY
            : history.loading === true
              ? copy.ACTIVITY_HISTORY_LOADING
              : history.pagesRead === 0
                ? copy.ACTIVITY_HISTORY_READ
                : copy.ACTIVITY_HISTORY_MORE,
    );
    button.type = 'button';
    button.setAttribute('data-role', retry ? 'history-retry' : 'history-more');
    button.setAttribute('data-focus-key', 'history-page');
    // One page in flight. A fast reader pressing four times would otherwise
    // spend four round trips to be told the same page four times.
    button.disabled = history.loading === true;
    const ask = (): void => {
        if (history.loading === true) {
            return;
        }
        handlers.onReadHistoryPage?.();
    };
    button.addEventListener('click', ask);
    wrap.append(button);

    // In flow and empty: a sentinel the probe can measure, never a positioned
    // pseudo-element.
    const sentinel = el('div', 'history-sentinel');
    sentinel.setAttribute('data-role', 'history-sentinel');
    sentinel.setAttribute('aria-hidden', 'true');
    wrap.append(sentinel);

    if (typeof IntersectionObserver === 'function') {
        let armed = false;
        const onScroll = (): void => {
            armed = true;
        };
        scroller.addEventListener('scroll', onScroll, { passive: true });
        const observer = new IntersectionObserver(
            (entries) => {
                if (!armed || !entries.some((entry) => entry.isIntersecting)) {
                    return;
                }
                // Disarmed before the ask, so one gesture buys one page even
                // if the observer fires again before the paint lands.
                armed = false;
                ask();
            },
            { root: scroller },
        );
        observer.observe(sentinel);
    }
    return wrap;
}

/**
 * One transaction at this stall: a glance line that is data, and a fold that
 * is the record.
 *
 * The kind label says only what the classifier proves — `book` never says
 * "sold": a cancel and a fully-taken offer are the same shape on the wire.
 *
 * **The glance line carries no control, and the fold carries all of them.**
 * The txid used to be shortened text and nothing else, with a standing comment
 * saying this page links out to a market rather than to an explorer. That
 * sentence was about `action=BUY` (§2), which takes the cheapest affordable
 * offer and can quietly sell a competitor's tokens from a seller's own stall.
 * A link to the public record of *this* transaction is the opposite kind of
 * thing: a citation of a fact the row already states, on a page anyone can
 * read, that cannot transact. What the old comment was really defending is
 * kept and made stricter — a row must not grow a control the visitor did not
 * ask for, so every control lives behind the disclosure they opened.
 */
/**
 * Which token a row wears on its glance, and whether it may wear the token's
 * picture. A description names its token and a token move moved it — facts
 * of the transaction, so the icon paints. A payment's token is the payer's
 * own memo, and a logo is louder than the word "claim" beside it: the
 * picture paints only where the seller's own record names that token (a
 * quote or a description), and letters otherwise. Book and other rows name
 * no token at all.
 *
 * **A withheld token's picture never paints, whatever the row** (2026-09-14).
 * The name is a citation of the transaction and stays (CLAUDE §4: Activity
 * is not filtered); the picture is this origin fetching an impersonator's
 * bytes on its own initiative, and on a row a logo is louder than the word
 * "claim" beside it. The `token-move` branch does not ask, because a moved
 * token is one this app ships — `no-shipped-decoration-is-a-withheld-token`
 * pins that no shipped row is on the list, where a runtime gate would hide
 * the day it stopped holding.
 */
function eventIcon(event: StallEvent, view: StallView): { tokenId: string; picture: boolean } | undefined {
    if (event.kind === 'description') {
        // The picture only for a record this stall applied: a stranger's
        // record-shaped dust names any 32 bytes, and a picture for it is our
        // origin fetching a third party's bytes on a stranger's instruction
        // (2026-09-09). A refused record wears letters, as its label already
        // says whose it is not.
        return event.tokenId === undefined
            ? undefined
            : {
                  tokenId: event.tokenId,
                  picture:
                      event.recordAuthority === 'stalls' &&
                      !isWithheldToken(event.tokenId, view.tokens.get(event.tokenId)),
              };
    }
    if (event.kind === 'token-move') {
        // A moved token is one this app ships in the decorations table
        // (`wantedTokenIds`); a stranger cannot name one.
        return event.tokenId === undefined ? undefined : { tokenId: event.tokenId, picture: true };
    }
    if (event.kind === 'payment' && event.payment?.kind === 'item') {
        const id = event.payment.tokenId;
        const named = view.prices?.has(id) === true || view.descriptions?.has(id) === true;
        return { tokenId: id, picture: named && !isWithheldToken(id, view.tokens.get(id)) };
    }
    // A memo naming several items wears the empty tile, like every row that
    // names no one token: two hex characters of an id are not initials, and
    // picking one of the several to wear would be this page choosing which
    // item a payment "was".
    return undefined;
}

/**
 * The one token this stall quotes whose id starts with `prefix`, or nothing.
 *
 * **Against `view.prices`, the seller's own records** — not `quotedItems`,
 * which `applyPayHint` resolves against: a `?pay=` link decides which sheet
 * to OPEN and must refuse a token this page would not paint, while this is a
 * citation of what a payer wrote, and §4 already lets a withheld token's
 * name be cited on this panel. Ambiguity names nothing: two matching quotes
 * mean the payer's four bytes do not pick one, and guessing would put a name
 * nobody wrote under the label that says the payer wrote it.
 */
function quotedByPrefix(view: StallView, prefix: string): string | undefined {
    const prices = view.prices;
    if (prices === undefined) {
        return undefined;
    }
    let found: string | undefined;
    for (const id of prices.keys()) {
        if (!id.startsWith(prefix)) {
            continue;
        }
        if (found !== undefined) {
            return undefined;
        }
        found = id;
    }
    return found;
}

function eventRow(event: StallEvent, view: StallView): HTMLElement {
    const row = el('li', 'event');
    const fold = el('details', 'event-fold');
    fold.setAttribute('data-role', 'event-detail');
    const glance = el('summary', 'event-sum');
    const icon = eventIcon(event, view);
    if (icon !== undefined) {
        // Letters from the genesis name when this page read it; an empty tile
        // otherwise — two hex characters of an id are not initials.
        const name = view.tokens.has(icon.tokenId) ? tokenName(view.tokens, icon.tokenId) : '';
        const tile = itemIcon(icon.tokenId, name, 'event-ic', ICON_ROW_SIZE, icon.picture);
        tile.setAttribute('data-role', 'event-icon');
        glance.append(tile);
    } else {
        // A row that names no token keeps the column (round 8, 2026-09-15):
        // an empty tile, the same 24px in the same track, so the kind and the
        // time of every row start on one line. No role, no token id, no
        // `itemIcon` and so no request — nothing is claimed about a row that
        // has nothing to wear, and assistive tech is not told about a box.
        const blank = el('div', 'item-ic event-ic event-ic-empty');
        blank.setAttribute('aria-hidden', 'true');
        glance.append(blank);
    }
    const at = eventTime(event);
    if (at !== undefined) {
        glance.append(el('span', 'event-time', at.text));
    }
    glance.append(el('span', 'event-kind', eventLabel(event)));
    glance.append(el('span', 'event-txid', `${event.txid.slice(0, 10)}…`));
    // A real node, because `summary { display: grid }` drops the browser's own
    // marker and a fold with nothing saying it opens is a fold nobody opens.
    const caret = el('span', 'event-caret');
    caret.setAttribute('aria-hidden', 'true');
    caret.append(glyph('chevron'));
    glance.append(caret);
    fold.append(glance);

    const body = el('div', 'event-body');
    body.setAttribute('data-role', 'event-body');
    const dl = el('dl', 'event-fields');
    // The txid takes a row of its own: 64 characters beside a label at 390px
    // is exactly the incident the probe's label rule was written for, and this
    // one is longer than the token id that caused it.
    const txidKey = el('dt', 'event-dt wide', copy.EVENT_TXID_LABEL);
    const txidValue = el('dd', 'event-dd wide');
    const full = el('code', 'event-txid-full', event.txid);
    full.setAttribute('data-role', 'event-txid-full');
    txidValue.append(full);
    txidValue.append(copyControl(event.txid, 'event-copy'));
    dl.append(txidKey, txidValue);

    if (at !== undefined) {
        const key = el('dt', 'event-dt', at.label);
        key.setAttribute('data-role', 'event-time-label');
        dl.append(key, el('dd', 'event-dd', at.text));
    }
    dl.append(el('dt', 'event-dt', copy.EVENT_KIND_LABEL));
    dl.append(el('dd', 'event-dd', eventLabel(event)));
    // A record-shaped row the stall did not sign: say what that means and what
    // to do, because the failure is silent — the record never lands, and the
    // seller who signed from a second wallet sees nothing else.
    if (
        (event.kind === 'settings' || event.kind === 'description') &&
        event.recordAuthority === 'unsigned'
    ) {
        const hint = el('dd', 'event-dd fine', copy.EVENT_STRANGER_HINT);
        hint.setAttribute('data-role', 'event-stranger-hint');
        dl.append(el('dt', 'event-dt', ''), hint);
    }

    // Only when every output to the stall carried a figure and the stall was
    // not on the input side. Absent is absent: a zero here would be a number,
    // and a wrong one.
    if (event.sats !== undefined) {
        dl.append(el('dt', 'event-dt', copy.EVENT_AMOUNT_LABEL));
        const amount = el('dd', 'event-dd', copy.eventReceived(formatXec(event.sats)));
        amount.setAttribute('data-role', 'receipt-amount');
        dl.append(amount);
    }

    // The memo, in three parts and with no verdict between them: what the
    // payer said the money was for, what they said the quantity was, and the
    // sentence that neither is a proof of delivery. Nothing signed it and
    // nothing checks it against the amount above.
    if (event.payment !== undefined) {
        const claimed = event.payment;
        dl.append(el('dt', 'event-dt', copy.EVENT_PAYMENT_CLAIM_LABEL));
        if (claimed.kind === 'item') {
            const name = view.tokens.has(claimed.tokenId)
                ? tokenName(view.tokens, claimed.tokenId)
                : claimed.tokenId;
            const claim = el(
                'dd',
                'event-dd',
                copy.paymentClaim(
                    name,
                    claimed.quantity === undefined
                        ? copy.PAYMENT_QUANTITY_UNSTATED
                        : copy.paymentQuantity(claimed.quantity.toString()),
                ),
            );
            claim.setAttribute('data-role', 'payment-claim');
            dl.append(claim);
        } else {
            /*
             * One line per entry, and **each prints what the payer wrote
             * beside whatever this page made of it**: the memo's second shape
             * names an item by four bytes, so the name is this page's reading
             * of the payer's bytes and the label above says the payer wrote
             * the line. Printing the name alone would attribute our
             * resolution to them — and it can change under the same row, when
             * the seller republishes. No total: the record carries no amount,
             * and one summed from quotes would be our arithmetic under their
             * claim.
             */
            for (const item of claimed.items) {
                const id = quotedByPrefix(view, item.prefix);
                const name =
                    id !== undefined && view.tokens.has(id)
                        ? tokenName(view.tokens, id)
                        : undefined;
                const line = el(
                    'dd',
                    'event-dd',
                    name === undefined
                        ? copy.paymentClaimPart(
                              item.prefix,
                              copy.paymentQuantity(item.quantity.toString()),
                          )
                        : copy.paymentClaimNamedPart(
                              name,
                              item.prefix,
                              copy.paymentQuantity(item.quantity.toString()),
                          ),
                );
                line.setAttribute('data-role', 'payment-claim');
                dl.append(line);
            }
        }
        /*
         * Where the money came from, for a seller who wants to send some of it
         * back by hand. **A citation and nothing else**: this panel is public
         * (the line at its head says so) and this app has no seller session at
         * all, so a control here is a control every visitor gets — one that
         * composed a payment to an address read off the chain would pay
         * whoever last sent this stall money. Absent, rather than empty or
         * disabled, whenever the inputs do not name exactly one address.
         */
        if (event.payerAddress !== undefined) {
            // The same shape the txid takes, and for the same measured
            // reason: an address beside a label at 390px is the wrap the
            // probe's label rule exists to refuse, so the value gets both
            // tracks and the copy sits under it.
            const fromKey = el('dt', 'event-dt wide', copy.EVENT_PAYER_LABEL);
            const fromValue = el('dd', 'event-dd wide');
            const payer = el('code', 'event-txid-full', event.payerAddress);
            payer.setAttribute('data-role', 'payer-address');
            fromValue.append(payer, copyControl(event.payerAddress, 'payer-copy'));
            dl.append(fromKey, fromValue);
        }
    }

    dl.append(el('dt', 'event-dt', copy.EVENT_STATUS_LABEL));
    const status = el('dd', 'event-dd', eventStatusLabel(event.status));
    status.setAttribute('data-role', 'event-status');
    dl.append(status);

    // Gated at 64 lowercase hex, so the burst's `UNKNOWN_TXID` stand-in — a
    // message that named no transaction — never becomes an href.
    body.append(dl);
    if (event.payment !== undefined) {
        body.append(el('p', 'fine', copy.EVENT_PAYMENT_NOT_PROOF));
        if (event.payerAddress !== undefined) {
            body.append(el('p', 'fine', copy.EVENT_PAYER_NOTE));
        }
    }
    const url = EXPLORER_TX_URL(event.txid);
    if (url !== undefined) {
        const link = el('a', 'mini another event-out');
        glyphLabel(link, 'external', copy.EVENT_OPEN_EXPLORER, 'after');
        link.href = url;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.setAttribute('data-role', 'event-explorer');
        body.append(link);
    }
    fold.append(body);
    row.append(fold);
    return row;
}

/** Copy one txid, with the same clipboard-then-select fallback the link uses. */
/**
 * Put one value on the clipboard, and say what happened.
 *
 * Shared by the two things a row hands over — the transaction's own id and the
 * address a payment came from — because both are the same gesture: a string
 * this page already painted, copied. Neither opens anything.
 */
function copyControl(value: string, role: string): HTMLElement {
    const btn = el('button', 'mini event-copy');
    const say = glyphLabel(btn, 'copy', copy.EVENT_COPY_TXID);
    btn.type = 'button';
    btn.setAttribute('data-role', role);
    btn.addEventListener('click', () => {
        const clipboard = navigator.clipboard;
        if (clipboard !== undefined && typeof clipboard.writeText === 'function') {
            void clipboard.writeText(value).then(
                () => {
                    say(copy.EVENT_TXID_COPIED, 'check');
                },
                () => {
                    say(copy.EVENT_TXID_SELECT);
                },
            );
            return;
        }
        say(copy.EVENT_TXID_SELECT);
    });
    return btn;
}

/**
 * Which clock a row is entitled to print, and what to call it.
 *
 * The page clock when this page watched it arrive; the chain's when it did
 * not. **Never a fallback to `Date.now()`** — a walked row dated "just now"
 * would be the panel claiming to have seen something it read out of history
 * long afterwards. A row with neither clock prints no time at all.
 */
function eventTime(event: StallEvent): { label: string; text: string } | undefined {
    if (event.seenAtMs !== undefined) {
        return {
            label: copy.EVENT_TIME_PAGE_LABEL,
            text: formatTriedAt(event.seenAtMs),
        };
    }
    if (event.chainTimeS !== undefined) {
        return {
            label: copy.EVENT_TIME_CHAIN_LABEL,
            text: formatTriedAt(event.chainTimeS * 1000),
        };
    }
    return undefined;
}

function eventStatusLabel(status: EventStatus | undefined): string {
    // Absent and `unknown` are the same sentence, and it is the honest one: a
    // missing flag is this page not knowing, never a mempool sighting.
    if (status === undefined || status.kind === 'unknown') {
        return copy.EVENT_STATUS_UNKNOWN;
    }
    if (status.kind === 'finalized') {
        return status.avalanche
            ? copy.EVENT_STATUS_FINALIZED_AVALANCHE
            : copy.EVENT_STATUS_FINALIZED;
    }
    return status.height === undefined
        ? copy.EVENT_STATUS_IN_BLOCK
        : copy.eventStatusInBlock(status.height);
}

function eventLabel(event: StallEvent): string {
    switch (event.kind) {
        case 'payment':
            // Paid, never bought or sold: the chain proves money arrived at
            // the seller's address and says nothing about delivery. The
            // amount joins the line only when every output to the stall
            // carried a figure — omitted, never zero.
            return event.sats === undefined
                ? copy.EVENT_PAYMENT
                : copy.eventPayment(formatXec(event.sats));
        case 'book':
            // Only what the plugin entries proved. `consumed` covers a take
            // and a cancel alike — the wire cannot tell them apart, so the
            // row never says "sold".
            if (event.book === 'consumed') {
                return copy.EVENT_BOOK_CONSUMED;
            }
            if (event.book === 'appeared') {
                return copy.EVENT_BOOK_APPEARED;
            }
            if (event.book === 'both') {
                return copy.EVENT_BOOK_BOTH;
            }
            return copy.EVENT_BOOK;
        case 'settings':
            // One three-valued field set by `historyEventOf` on both clocks;
            // absent (an unverified row) must not read as a stranger's.
            return event.recordAuthority === 'unsigned'
                ? copy.EVENT_SETTINGS_STRANGER
                : event.recordAuthority === 'unaddressed'
                  ? copy.EVENT_SETTINGS_UNADDRESSED
                  : copy.EVENT_SETTINGS;
        case 'description':
            return event.recordAuthority === 'unsigned'
                ? copy.EVENT_DESCRIPTION_STRANGER
                : event.recordAuthority === 'unaddressed'
                  ? copy.EVENT_DESCRIPTION_UNADDRESSED
                  : copy.EVENT_DESCRIPTION;
        case 'token-move':
            return copy.EVENT_TOKEN_MOVE;
        case 'other':
            return copy.EVENT_OTHER;
    }
}

function stallFooter(
    identity: string | undefined,
    view: StallView,
    handlers: StallHandlers,
    opts: { share?: boolean } = {},
): HTMLElement {
    const raw = identityOf(view);
    const onToggle = handlers.onToggleDefault;
    /*
     * A resolved stall has the Studio tab, and the seller's tools live
     * there now (owner's call, 2026-08-30): the shop tab is pure
     * storefront, so its footer keeps only what a visitor uses — the way
     * out and the currency. Every pubkey screen has the tab bar, failure
     * states included, so "the studio has it" holds on all of them. The
     * unresolved routes have no tabs and keep the fuller footer: a seller
     * stranded there still deserves the default toggle, and there is no
     * studio to send them to.
     */
    const hasStudio = view.route.kind === 'pubkey';
    const ft = footer(identity, {
        // A stall that never resolved is not a shareable shop: its link opens a
        // page that says the address has never sent. The caller drops share
        // there. Everywhere else the link belongs to the studio's share block.
        share: hasStudio ? false : (opts.share ?? true),
        goHome: handlers.onGoHome,
        defaultStall:
            !hasStudio && raw !== undefined && onToggle !== undefined
                ? { raw, isDefault: view.isDefaultStall === true, onToggle }
                : undefined,
    });
    /*
     * The credit line: every worn decoration named, in our words. It is the
     * catalogue's own billboard — a visitor who likes what a stall wears is
     * told what it is called, and, once the fittings stall exists, where it
     * came from.
     */
    const worn = view.worn ?? [];
    if (worn.length > 0) {
        /*
         * Round 12 (owner, 2026-09-17). The line has named what a stall wears
         * since the catalogue shipped, and its own docblock above promised
         * "once the fittings stall exists, where it came from". The shop has
         * existed since 2026-09-17 and the line was still inert text.
         *
         * This is the one surface in the product where a stranger sees a
         * decoration **in situ** — full size, on a real shop, with real goods
         * beside it — which is the moment a want is created. Everywhere else
         * a decoration is only ever seen by the person who already owns it.
         *
         * Each name is a link to that row's own page in the fittings stall,
         * not to the shop's front door: `itemLandingUrl` names one listing by
         * a prefix of its token id and opens that token's listing face. It
         * was `payLandingUrl` until 2026-11-22, which resolves against quotes
         * alone, and a decoration is sold as a listing: every such link
         * landed on "this stall does not quote". A row with no token is not
         * a link, because there is nothing to open.
         *
         * A new tab, so a visitor reading a stall does not lose it — and this
         * anchor may hold its destination, unlike the Pay controls: it points
         * at this origin's own path, which is the same reason the explorer
         * link is allowed to be an anchor and the minter's link is not.
         */
        const line = el('p', 'fine wearing');
        line.setAttribute('data-role', 'wearing');
        line.append(`${copy.WEARING_LEAD} `);
        worn.forEach((row, i) => {
            if (i > 0) {
                line.append(copy.WEARING_SEP);
            }
            const shop = copy.FITTINGS_STALL;
            // `itemLandingUrl` answers `undefined` rather than guessing when
            // the id is not one it can vouch for, and an anchor with no
            // destination is a control that does not do what it says — so a
            // row without a usable link stays the words it always was.
            const href =
                row.tokenId === undefined || shop === undefined
                    ? undefined
                    : itemLandingUrl(stallPath(shop), row.tokenId);
            if (href === undefined) {
                line.append(row.label);
                return;
            }
            const a = el('a', 'wearing-link', row.label);
            a.setAttribute('data-role', 'wearing-link');
            a.setAttribute('href', href);
            a.setAttribute('target', '_blank');
            a.setAttribute('rel', 'noopener noreferrer');
            line.append(a);
        });
        ft.append(line);
    }
    return ft;
}

function footer(
    address: string | undefined,
    extra?: {
        share?: boolean;
        goHome?: () => void;
        defaultStall?: { raw: string; isDefault: boolean; onToggle: (raw: string) => void };
    },
): HTMLElement {
    // The address is the sign's now, not the footer's: it names the shop, so it
    // belongs beside the name rather than under the controls. The parameter
    // stays because every caller still identifies the stall it is footing.
    void address;
    const ft = el('footer', 'stall-foot');
    const pin = extra?.defaultStall;
    if (pin !== undefined) {
        const label = pin.isDefault ? copy.OPENING_BY_DEFAULT : copy.OPEN_BY_DEFAULT;
        const btn = el('button', 'mini another', label);
        btn.type = 'button';
        btn.setAttribute('data-role', 'default-stall');
        btn.setAttribute('data-focus-key', 'default-stall');
        btn.setAttribute('aria-pressed', pin.isDefault ? 'true' : 'false');
        if (pin.isDefault) {
            btn.prepend(glyph('check'));
        }
        btn.addEventListener('click', () => pin.onToggle(pin.raw));
        ft.append(btn);
    }
    if (extra?.goHome !== undefined) {
        const back = el('button', 'mini another', copy.OPEN_ANOTHER_STALL);
        back.type = 'button';
        back.setAttribute('data-role', 'open-another');
    back.setAttribute('data-focus-key', 'open-another');
        back.addEventListener('click', extra.goHome);
        ft.append(back);
    }
    if (extra?.share === true) {
        ft.append(shareControl());
    }
    /*
     * No currency control. One currency above the table (CLAUDE §8): the
     * glance beside a covenant is `usd` for every visitor, and a picker here
     * would let one browser read a seller's shop in a unit nothing on it was
     * written in. `FIAT_CURRENCIES` and `onChangeFiat` both stay for the day
     * that changes. Test:
     * `the-visitor-has-no-currency-control-and-the-glance-is-usd`.
     */
    return ft;
}

function mid(title: string, paragraphs: string[]): HTMLElement {
    const wrap = el('div', 'mid');
    // An empty heading is worse than none: it lands in the outline carrying no
    // text. The apex calls this with no title on purpose.
    if (title !== '') {
        wrap.append(el('h2', 'mid-t', title));
    }
    for (const p of paragraphs) {
        wrap.append(el('p', 'mid-p', p));
    }
    return wrap;
}

function hostsBox(triedAtMs: number, hosts: HostAttempt[]): HTMLElement {
    const box = el('div', 'hosts');
    const line = el('div');
    line.append(document.createTextNode(`${copy.TRIED} `));
    line.append(el('span', 'hosts-time', formatTriedAt(triedAtMs)));
    box.append(line);
    if (hosts.length === 0) {
        // Nothing to attribute: `hostAttempts` answers an empty list for
        // everything but the exhaustion error — a node that answered with a
        // proto error, and equally a throw that was never a node's answer at
        // all. The sentence states the mechanism and draws no conclusion
        // about what answered, because this box also paints on the screen
        // whose headline is "No index answered"; the rows would have had to
        // invent one.
        const said = el('div', 'hosts-said', copy.HOSTS_NOT_ATTRIBUTED);
        said.setAttribute('data-role', 'hosts-not-attributed');
        box.append(said);
        return box;
    }
    for (const host of hosts) {
        box.append(el('div', undefined, `${host.host} · ${host.result}`));
    }
    return box;
}

/** Manifest name when present; otherwise the stall's own address or pubkey. */
function displayName(view: StallView): string | undefined {
    if (view.stallName !== undefined && view.stallName !== '') {
        return view.stallName;
    }
    return identityOf(view);
}

/**
 * The route token this stall answers to — an address when one is known, else
 * whatever the route carried. Exported because `app.ts` needs the same answer
 * to decide whether this is the browser's default stall, and two copies of the
 * rule would drift.
 */
export function identityOf(view: StallView): string | undefined {
    if (view.address !== undefined && view.address !== '') {
        return view.address;
    }
    switch (view.route.kind) {
        case 'invalid':
            return view.route.raw;
        case 'unresolvable':
            return view.route.address;
        case 'unresolved':
            return view.route.address;
        case 'pubkey':
            return view.route.address ?? view.route.pubkeyHex;
    }
}

function tokenMeta(
    tokens: StallView['tokens'],
    tokenId: string,
): TokenMeta | undefined {
    return tokens.get(tokenId);
}

/**
 * A token's name, screened.
 *
 * **A genesis string is chain-supplied free text on the paint path**, exactly
 * like a stall name or a description, and for a long time it was the only one
 * `isLegibleText` never saw: a minter could put an unterminated bidi override
 * or a stack of combining marks in a token name and this app painted it beside
 * an asked amount on every surface it has.
 *
 * Name, then ticker, then the **token id** — 64 hex, which needs no screen.
 * Never `initials`: that is an icon treatment, and a two-letter title is
 * wrong where a name goes.
 */
export function tokenName(tokens: StallView['tokens'], tokenId: string): string {
    const meta = tokenMeta(tokens, tokenId);
    if (!meta) {
        return tokenId;
    }
    // Cut by code points after the screen: a genesis string has no wire cap
    // and the screen is not a length rule.
    if (isLegibleText(meta.name)) {
        return cutAtCodePoints(meta.name, TOKEN_NAME_MAX_CHARS);
    }
    if (isLegibleText(meta.ticker)) {
        return cutAtCodePoints(meta.ticker, TOKEN_NAME_MAX_CHARS);
    }
    return tokenId;
}

/**
 * Genesis ticker, screened on its own, omitted when missing, unreadable, or
 * when it would duplicate the name. Its own screen rather than a fall-through
 * from the name: a token with a clean name and a hostile ticker painted both.
 */
export function tokenTicker(tokens: StallView['tokens'], tokenId: string): string | undefined {
    const ticker = tokenMeta(tokens, tokenId)?.ticker;
    if (ticker === undefined || !isLegibleText(ticker)) {
        return undefined;
    }
    const cut = cutAtCodePoints(ticker, TOKEN_NAME_MAX_CHARS);
    // Compared in cut form: a ticker the name repeats is dropped, and a long
    // ticker reaches the same row as a long name.
    if (cut === tokenName(tokens, tokenId)) {
        return undefined;
    }
    return cut;
}

/**
 * The Studio item row's second line (owner, 2026-09-25): the screened ticker
 * and a glance at the id, so two tokens that share a name or a ticker can be
 * told apart. The id alone when there is no ticker; nothing at all when the
 * name already fell back to the id, which is then the title. The full id is
 * the line's `title` — a citation, never a destination; nothing here is a
 * control, and every control on the row keeps carrying the full id.
 */
function tokenIdLine(tokens: StallView['tokens'], tokenId: string): HTMLElement | undefined {
    if (tokenName(tokens, tokenId) === tokenId) {
        return undefined;
    }
    const line = el('div', 'tid');
    line.setAttribute('data-role', 'studio-item-id');
    line.setAttribute('title', tokenId);
    const ticker = tokenTicker(tokens, tokenId);
    if (ticker !== undefined) {
        line.append(ticker, ' · ');
    }
    const hex = el('span', 'tid-hex', shortTokenId(tokenId));
    hex.setAttribute('translate', 'no');
    line.append(hex);
    return line;
}

/**
 * A describe picker option's label: `abcdef…wxyz · Name (TICKER)`, or
 * `abcdef…wxyz · Name` with no ticker — both screened through `tokenName` and
 * `tokenTicker`. A name that fell back to the id keeps the id alone. The
 * option's value stays the full id.
 *
 * **The short id leads** (the critic, 2026-09-26): a closed `<select>` cuts
 * its label at the right edge, ~350px on a phone, and a name may run to 64
 * code points, so an id at the end was the part cut — two same-name tokens
 * looked identical in the one control a seller chooses from before signing,
 * and a stranger's gift listing could carry a fake `abcdef…wxyz` in its name
 * where the real one should be. First, the real one is never cut, and it
 * sits in a directional isolate (U+2066 … U+2069, our own characters, never
 * chain bytes) so a right-to-left name cannot pull its digits apart.
 */
function pickerLabel(tokens: StallView['tokens'], tokenId: string): string {
    const name = tokenName(tokens, tokenId);
    if (name === tokenId) {
        return name;
    }
    const ticker = tokenTicker(tokens, tokenId);
    return `\u2066${shortTokenId(tokenId)}\u2069 · ${name}${ticker !== undefined ? ` (${ticker})` : ''}`;
}

function decimalsOf(tokens: StallView['tokens'], tokenId: string): number {
    return tokenMeta(tokens, tokenId)?.decimals ?? 0;
}

/**
 * Genesis decimals, or undefined when metadata did not load. Distinct from
 * `decimalsOf`, which defaults to 0 and would throw a rate off by 10^decimals.
 */
export function knownDecimals(tokens: StallView['tokens'], tokenId: string): number | undefined {
    const decimals = tokenMeta(tokens, tokenId)?.decimals;
    if (decimals === undefined || !Number.isInteger(decimals) || decimals < 0) {
        return undefined;
    }
    return decimals;
}

function initials(name: string): string {
    const parts = name.trim().split(/\s+/).filter((p) => p.length > 0);
    if (parts.length >= 2) {
        return (parts[0]!.slice(0, 1) + parts[1]!.slice(0, 1)).toUpperCase();
    }
    // Code points, not UTF-16 units: `slice` splits a surrogate pair, so an
    // emoji or astral-plane token name put a lone surrogate in the tile.
    return [...name].slice(0, 2).join('').toUpperCase();
}

const MONTHS = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
] as const;

/**
 * A clock time alone is a claim the stamp is from today. An activity row and
 * a cached failure both outlive midnight in a tab left open, so a stamp from
 * another day names that day.
 */
export function formatTriedAt(ms: number): string {
    const d = new Date(ms);
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    const ss = String(d.getSeconds()).padStart(2, '0');
    const time = `${hh}:${mm}:${ss}`;
    const now = new Date();
    const sameDay =
        d.getFullYear() === now.getFullYear() &&
        d.getMonth() === now.getMonth() &&
        d.getDate() === now.getDate();
    return sameDay ? time : `${MONTHS[d.getMonth()]} ${d.getDate()}, ${time}`;
}

function applyTitle(view: StallView): void {
    switch (view.route.kind) {
        case 'home':
            document.title = copy.HOME_TITLE;
            return;
        case 'invalid':
            // The title is what an unfurled link and a tab strip show, so it
            // carries the same distinction the screen does: "unreadable" about
            // a valid address is a false claim wherever it is printed.
            document.title =
                view.route.why === 'script-address'
                    ? copy.SCRIPT_ADDRESS_TITLE
                    : copy.LINK_UNREADABLE_TITLE;
            return;
        case 'unresolvable':
            document.title = view.pasted === true ? copy.FIRST_STALL_HEADER : copy.NEVER_SPENT_HEADER;
            return;
        default: {
            // A stall's own address, not the site name. stallName only exists
            // once a manifest has been published, and nothing can publish one
            // yet — so without this every real stall shares the apex's title,
            // which is exactly what an unfurled link shows.
            const name = displayName(view);
            document.title =
                name === undefined || name === '' ? copy.HOME_TITLE : name;
        }
    }
}

/**
 * The hero paste box (Stall Design, direction D): the label is the page's
 * display line, the `s/` prefix shows the shape of the link being built, the
 * button lives inside the box, and the hint sits on the counter slab under
 * it. Same control contract as ever — same input attributes, same
 * `paste-invalid` line, same submit path into `onOpenStall`.
 */
/**
 * What the visitor has typed into the door's paste box. Module state, like
 * the activity scroll offset: `renderStall` rebuilds the door on every paint
 * — a pin toggle, the fiat answer landing — and a box that came back empty
 * mid-address was the door's own way of refusing an address.
 */
/**
 * What a seller has typed into the name sheet but not signed.
 *
 * The three fields lived in the DOM and nowhere else, so closing the sheet
 * destroyed them — which is why the sheet had to cover the stall: stepping
 * out to look at what you were composing cost you the composition. The
 * owner's 2026-08-30 ruling ("the shell has tabs, so the way to review a
 * look is to walk to the Shop tab") only works if the walk is free.
 *
 * Module state, exactly as `doorDraft` is and for the same reason
 * (`renderStall` rebuilds the tree on every paint), and deliberately NOT
 * storage: §2 lets `localStorage` hold display preferences and nothing else,
 * and half a permanent record is not a display preference. So it dies with
 * the tab, which is the honest life for it.
 *
 * It also dies when the stall changes — a draft must not follow a reader to
 * somebody else's shop — and when the painted record changes, which is what
 * a landed publish looks like from here: keeping it then would paint stale
 * text over a record the chain has already accepted.
 */
type NameDraft = {
    /** The stall it belongs to. */
    readonly key: string;
    /** The record it was started against, so a new one can retire it. */
    readonly record: string;
    name: string;
    tagline: string;
    announcement: string;
};
let nameDraft: NameDraft | undefined;

/** The record the sheet is composing against, as one comparable string. */
function recordFingerprint(view: StallView): string {
    return [
        view.stallName ?? '',
        view.tagline ?? '',
        view.announcement ?? '',
        String(view.recordTheme?.id ?? ''),
        String(view.recordFlags ?? 0),
    ].join('\u0000');
}

/**
 * The draft for this stall and this record, or nothing — and it retires the
 * one it refuses, so a draft cannot outlive the screen it belongs to.
 */
function draftFor(view: StallView): NameDraft | undefined {
    if (nameDraft === undefined) {
        return undefined;
    }
    if (nameDraft.key !== (identityOf(view) ?? '') || nameDraft.record !== recordFingerprint(view)) {
        nameDraft = undefined;
        return undefined;
    }
    return nameDraft;
}

let doorDraft = '';

function pasteForm(handlers: StallHandlers, lede?: HTMLElement): HTMLFormElement {
    const form = el('form', 'paste door-paste');
    const label = el('label', 'door-display', copy.HOME_PASTE_LABEL);
    label.htmlFor = 'seller-input';
    const unit = el('div', 'door-unit');
    const pfx = el('span', 'door-pfx', 's/');
    pfx.setAttribute('aria-hidden', 'true');
    const input = el('input', 'paste-in door-paste-in');
    input.type = 'text';
    input.id = 'seller-input';
    input.name = 'seller';
    input.autocomplete = 'off';
    input.spellcheck = false;
    // A phone keyboard capitalises the first character, and cashaddr is
    // case-strict: `Ecash:qq…` fails validation for an address that is correct.
    // Not fixed by lowercasing in the parser — mixed case is a real cashaddr
    // signal, and swallowing it is the leniency AGENTS.md §5 warns about.
    input.setAttribute('autocapitalize', 'none');
    input.setAttribute('autocorrect', 'off');
    input.setAttribute('aria-label', copy.HOME_PASTE_LABEL);
    input.setAttribute('data-focus-key', 'seller-input');
    input.value = doorDraft;
    input.addEventListener('input', () => {
        doorDraft = input.value;
    });
    // What goes in the box, shown by typing it (`doorTyping.ts`): three
    // example addresses, then the instruction, which it rests on. The
    // placeholder and never the value; still under reduced motion; stopped
    // the moment the box is touched.
    armDoorTyping(input, copy.HOME_PASTE_SAMPLES, copy.HOME_PASTE_PLACEHOLDER);
    const submit = el('button', 'buy door-open', copy.HOME_PASTE_SUBMIT);
    submit.type = 'submit';
    unit.append(pfx, input, submit);
    const slab = el('div', 'door-slab');
    // The counter's legs are a real node, not a positioned ::after: the
    // layout probe refuses positioned pseudo-elements outright — no box to
    // measure against the protected ones — and the door is measured
    // decorated like every screen.
    const legs = el('div', 'door-legs');
    legs.setAttribute('aria-hidden', 'true');
    slab.append(legs);
    const hint = el('p', 'fine door-hint', copy.HOME_PASTE_HINT);
    const err = el('p', 'ctx', '');
    err.hidden = true;
    err.setAttribute('data-role', 'paste-invalid');
    slab.append(hint, err);
    form.addEventListener('submit', (event) => {
        event.preventDefault();
        const raw = input.value.trim();
        const parsed = parseSellerParam(raw);
        if (parsed.kind === 'invalid') {
            err.textContent =
                parsed.why === 'script-address'
                    ? copy.HOME_PASTE_SCRIPT_ADDRESS
                    : copy.HOME_PASTE_INVALID;
            err.hidden = false;
            return;
        }
        err.hidden = true;
        doorDraft = '';
        // The one road that stamps the navigation: the seller invites paint
        // on a stall reached from here and on no other (see `view.pasted`).
        handlers.onOpenStall?.(raw, true);
    });
    form.append(label);
    if (lede !== undefined) {
        form.append(lede);
    }
    form.append(unit, slab);
    return form;
}

/**
 * The link this stall is shared as: the origin, the path, and `?m=` when the
 * URL carries a well-formed manifest hint — **and nothing else**.
 *
 * It used to pass `location.search` through whole. That put whatever URL a
 * seller happened to open their stall from into the copy field, the share
 * code and the printed poster: a stall reached through its own
 * `?view=broadcast` link produced a poster whose code opened the stream
 * overlay, a screen with no control on it (§4's DOM contract), and a few
 * kilobytes of junk query took the poster control away with no sentence
 * (`fitsQr` refused the whole thing). A share link is a claim about where
 * this stall lives; only the hint this app honours rides on it, and the
 * hint is gated the way `loadManifest` gates it — 64 hex, or dropped.
 * Test: `a-shared-link-carries-only-the-params-this-app-honours`.
 */
function shareUrl(): string {
    const m = new URLSearchParams(location.search).get('m');
    const hint = m !== null && /^[0-9a-fA-F]{64}$/.test(m) ? `?m=${m}` : '';
    return `${location.origin}${location.pathname}${hint}`;
}

/**
 * The stall's own page, with the **search dropped**.
 *
 * `shareUrl()` keeps only a well-formed `?m=`, so a printed link carrying the
 * hint still points at the settings record when somebody shares it. A
 * landing link must not carry even that: on a
 * `?view=broadcast&cards=quotes` URL that would compose
 * `…&cards=quotes?pay=…`, which is a link into the stream overlay rather than
 * to the page with the note on it.
 *
 * Here rather than in `src/domain` because it reads `location`, which that
 * layer has no business touching (§9's directory walls); `payLandingUrl` takes
 * the base and stays pure.
 */
export function stallBaseUrl(): string {
    return `${location.origin}${location.pathname}`;
}

/**
 * The embed box: one line of HTML, a picture that opens the stall. The
 * picture is the painted look's card (the try-on outranks the record, as
 * everywhere in the studio) at this origin, and the link is the stall's
 * bare address — `stallBaseUrl()`, the search dropped. Readonly field,
 * copy control with the same fallback the link's has.
 */
function embedControl(view: StallView, withLede = true): HTMLElement {
    const wrap = el('div', 'share-embed-box');
    wrap.setAttribute('data-role', 'embed');
    if (withLede) {
        wrap.append(el('p', 'fine', copy.SHARE_EMBED_LEDE));
    }
    const code = embedSnippet({
        stallUrl: stallBaseUrl(),
        imageUrl: `${location.origin}${embedImagePath(paintedThemeId(view))}`,
        alt: copy.embedAlt(view.stallName),
    });
    const row = el('div', 'share-row');
    const field = el('textarea', 'share-embed');
    field.readOnly = true;
    field.rows = 3;
    field.value = code;
    field.setAttribute('aria-label', copy.COPY_EMBED);
    field.setAttribute('data-role', 'embed-code');
    const btn = el('button', 'mini');
    const say = glyphLabel(btn, 'copy', copy.COPY_EMBED);
    btn.type = 'button';
    btn.setAttribute('data-role', 'embed-copy');
    // The embed sheet holds nothing (`OVERLAY_TABLE`), so a live tick rebuilds
    // it: the key is what puts a seller's focus back on this control.
    btn.setAttribute('data-focus-key', 'embed-copy');
    const fallback = (): void => {
        field.focus();
        field.select();
        say(copy.COPY_EMBED_FALLBACK);
    };
    btn.addEventListener('click', () => {
        const clipboard = navigator.clipboard;
        if (clipboard !== undefined && typeof clipboard.writeText === 'function') {
            void clipboard.writeText(code).then(
                () => {
                    say(copy.EMBED_COPIED, 'check');
                },
                () => {
                    fallback();
                },
            );
            return;
        }
        fallback();
    });
    row.append(field, btn);
    wrap.append(row);
    return wrap;
}

function shareControl(): HTMLElement {
    const wrap = el('div', 'share');
    wrap.setAttribute('data-role', 'copy-link');
    // The link is what this page exists to produce, so it says what it is for
    // rather than sitting unlabelled at the foot.
    wrap.append(el('p', 'fine', copy.SHARE_LEDE));
    const url = shareUrl();
    const row = el('div', 'share-row');
    const field = el('input', 'share-url');
    field.type = 'text';
    field.readOnly = true;
    field.value = url;
    field.setAttribute('aria-label', copy.COPY_LINK);
    const btn = el('button', 'mini');
    const say = glyphLabel(btn, 'copy', copy.COPY_LINK);
    btn.type = 'button';
    const fallback = (): void => {
        field.focus();
        field.select();
        say(copy.COPY_LINK_FALLBACK);
    };
    btn.addEventListener('click', () => {
        const clipboard = navigator.clipboard;
        if (clipboard !== undefined && typeof clipboard.writeText === 'function') {
            void clipboard.writeText(url).then(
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
    // The copy action before the code: the field and its button share a
    // wrapping row (the fallback label more than doubles the button — wrap,
    // never crush the field it tells the reader to select), and the QR comes
    // after IN THE DOM — keyboard and reader order — while the ticket's CSS
    // may seat the code first visually (owner's design, 2026-09-01).
    row.append(field, btn);
    // The ticket: the scannable pair boxed together, the lede outside it.
    const ticket = el('div', 'share-ticket');
    ticket.append(row);
    // A link too long to scan gets the copy field and a line saying why. Never
    // a code: past ~2,300 characters the library throws, and this runs inside
    // the footer of a tree `renderStall` has already emptied — so the throw
    // took the whole page down and every repaint took it down again.
    if (fitsQr(url)) {
        const qr = qrSvg(url, copy.SHARE_QR_ALT);
        qr.classList.add('share-qr');
        ticket.append(qr);
    } else {
        const note = el('p', 'fine', copy.SHARE_QR_TOO_LONG);
        note.setAttribute('data-role', 'qr-too-long');
        ticket.append(note);
    }
    wrap.append(ticket);
    return wrap;
}

function el<K extends keyof HTMLElementTagNameMap>(
    tag: K,
    className?: string,
    text?: string,
): HTMLElementTagNameMap[K] {
    const node = document.createElement(tag);
    if (className !== undefined && className !== '') {
        node.className = className;
    }
    if (text !== undefined) {
        node.textContent = text;
    }
    return node;
}
