import { decodeCashAddress, isValidCashAddress } from 'ecashaddrjs';
import type { BroadcastParams, RouteParse, StallView, WindowParams } from './state';

const PUBKEY_RE = /^(02|03)[0-9a-fA-F]{64}$/;

export function parseSellerParam(raw: string): RouteParse {
    // Lower-cased first: cashaddr is case-insensitive while single-case, and
    // a QR code or a wallet's copy presents it in capitals — measured live,
    // `/s/QPJQ…` read as "unreadable" while the same address in lower case
    // opened the stall. A pubkey is hex, which lowers the same way.
    const trimmed = raw.trim().toLowerCase();
    if (PUBKEY_RE.test(trimmed)) {
        return { kind: 'pubkey', pubkeyHex: trimmed };
    }
    const withPrefix = trimmed.includes(':') ? trimmed : `ecash:${trimmed}`;
    // The prefix is demanded here, where a refusal has a screen. Left
    // optional, any prefix whose own checksum validates — `etoken:`,
    // `bitcoincash:` — reached `view.address`, and every composer downstream
    // refused it with no sentence.
    if (!isValidCashAddress(withPrefix, 'ecash')) {
        return { kind: 'invalid', raw };
    }
    try {
        const decoded = decodeCashAddress(withPrefix);
        // A script address is refused here rather than walked. Offers are
        // grouped by public key, and the only way to recover one is a p2pkh
        // spend revealing it in an input script — a p2sh input never does, and
        // `pubkeyFromSpends` skips those inputs outright. So a p2sh route could
        // only ever spend ten pages of history to arrive at "this address has
        // never sent", which is false about an address that has sent thousands
        // of times. It carries `why` so the screen can say the true thing.
        if (decoded.type === 'p2sh') {
            return { kind: 'invalid', raw, why: 'script-address' };
        }
        if (decoded.type !== 'p2pkh') {
            return { kind: 'invalid', raw };
        }
        return {
            kind: 'address',
            address: withPrefix,
            type: decoded.type,
            hash: decoded.hash,
        };
    } catch {
        return { kind: 'invalid', raw };
    }
}

/** The apex and nothing else. `/s/...` is a stall; anything else is unreadable. */
export function isHomePath(pathname: string): boolean {
    return pathname === '/' || pathname === '';
}

export function sellerFromPath(pathname: string): string | undefined {
    const match = pathname.match(/^\/s\/([^/]+)\/?$/);
    if (!match) {
        return undefined;
    }
    try {
        return decodeURIComponent(match[1]!);
    } catch {
        return undefined;
    }
}

/**
 * The canonical link for one stall. An address travels **without** its
 * `ecash:` prefix (owner's call, 2026-09-06): the parse re-adds it, every old
 * prefixed link still opens, and the landing code a poster or a stream
 * carries drops one QR version — 41 modules to 37 in the 204px box, measured
 * through `qrMatrix`; the share code was 37 either way. `view.address` and
 * every composer keep the prefixed form — this is the path's shape only.
 */
export function stallPath(raw: string): string {
    const parsed = parseSellerParam(raw);
    const token =
        parsed.kind === 'pubkey'
            ? parsed.pubkeyHex
            : parsed.kind === 'address'
              ? parsed.address.slice('ecash:'.length)
              : raw.trim();
    return `/s/${encodeURIComponent(token)}`;
}

/**
 * Whether `pathname` names the stall `view` is of — the STALL, never two
 * spellings of it.
 *
 * A stall answers to two route forms, its pubkey and its address, and once
 * the route resolves the view holds both. Comparing `stallPath` of the view's
 * identity with the path compared spellings: the identity is the address, so
 * a wall opened at `/s/<pubkey>` never matched itself, and every heartbeat
 * repainted it as opening and threw away its cursor, its rail and its lock
 * set (2026-09-25). So a pubkey path is compared with the view's resolved
 * pubkey and an address path with the view's address, each side through
 * `parseSellerParam` — the one canonicaliser (lower case, `ecash:` put back).
 * Anything else — the door, an unreadable path, a pubkey path over a view
 * that never resolved one — names no stall this view is.
 */
export function pathNamesStall(pathname: string, view: Pick<StallView, 'route' | 'address'>): boolean {
    const raw = sellerFromPath(pathname);
    if (raw === undefined) {
        return false;
    }
    const asked = parseSellerParam(raw);
    const { route } = view;
    if (asked.kind === 'pubkey') {
        if (route.kind !== 'pubkey') {
            return false;
        }
        const held = parseSellerParam(route.pubkeyHex);
        return held.kind === 'pubkey' && held.pubkeyHex === asked.pubkeyHex;
    }
    if (asked.kind === 'address') {
        const address = view.address ?? ('address' in route ? route.address : undefined);
        if (address === undefined) {
            return false;
        }
        const held = parseSellerParam(address);
        return held.kind === 'address' && held.address === asked.address;
    }
    return false;
}

/**
 * `?pay=<hex>` on `/s/<seller>`: which item a scanned code was aimed at.
 *
 * A **prefix of a token id**, not the whole thing, because a QR that carries
 * this link has to stay at the module count the share link already scans at.
 * Twelve hex characters — what this app writes — is 48 bits inside one
 * stall's own price map, which cannot collide in practice. The PARSE accepts
 * from eight, which is 32 bits: measured over one stall's own quotes, the
 * odds that some pair shares an eight-hex prefix are ~0 at 30 quotes,
 * 0.0001% at 100 and 0.001% at 300 — and the ambiguous case is handled
 * anyway, by opening nothing. Eight is the memo's own width
 * (`MEMO_PREFIX_BYTES`), so an entry a reader could not resolve pastes back
 * into a link.
 *
 * **The floor and the writer are two numbers, decided apart** (owner,
 * 2026-09-22, over the measurement). The memo's second shape names its items
 * by four bytes (`MEMO_PREFIX_BYTES`), and an entry a reader cannot resolve
 * prints its eight hex for pasting back here — so the parser accepts from
 * eight. The writer stays at twelve: measured with the vendored
 * `qrcode-generator` at level M over every route form this app writes, eight
 * hex buys **no** modules at all — an address link is 37 either way, a
 * pubkey link and a pages.dev address link 41 — while 32 bits is a prefix a
 * stranger can grind, and a printed tag whose own quote is later removed
 * would then resolve to exactly one match that is somebody else's item. The
 * saving the shorter link was decided for does not exist; the cost does.
 *
 * Bounded and lowercase-hex or nothing. The value never reaches a request:
 * it is compared against records this page already holds, never looked up on
 * chain. The bound is here so an unbounded search string never becomes the
 * comparison in the first place.
 */
export const MIN_PAY_PARAM_CHARS = 8;
export const MAX_PAY_PARAM_CHARS = 64;

/** How much of an id a link this app writes carries. The parser accepts less. */
export const PAY_PARAM_PREFIX = 12;

/**
 * The query key a scanned link names its item under. One home, because the
 * close path deletes exactly what this parse reads (`dropPayParam` in
 * `app.ts`) and two spellings of it would leave a sheet reopening on a
 * reload with nothing to say why.
 */
export const PAY_PARAM = 'pay';

const PAY_PARAM_RE = new RegExp(
    `^[0-9a-f]{${MIN_PAY_PARAM_CHARS},${MAX_PAY_PARAM_CHARS}}$`,
);

/**
 * The item a scanned link named, or nothing. Pure and no-throw, beside
 * `parseBroadcastParams` and read where `?m=` is read.
 */
export function parsePayParam(search: string): string | undefined {
    return prefixParam(search, PAY_PARAM, PAY_PARAM_RE);
}

/** One parse for both landing params: a bounded lower-case hex prefix, or nothing. */
function prefixParam(search: string, key: string, shape: RegExp): string | undefined {
    let params: URLSearchParams;
    try {
        params = new URLSearchParams(search);
    } catch {
        return undefined;
    }
    const raw = params.get(key);
    if (raw === null || raw.length > MAX_PAY_PARAM_CHARS) {
        return undefined;
    }
    return shape.test(raw) ? raw : undefined;
}

/**
 * A link to this stall's page, at one item.
 *
 * **The base is handed in.** `src/domain` is pure — reading `location` here
 * would put the browser's URL inside the layer that has no browser, which the
 * directory walls exist to prevent — so the caller supplies origin and path
 * and this decides only what the parameter says.
 *
 * A link and not a payment URI, deliberately: a raw BIP21 drops a buyer into a
 * wallet holding an amount and a hex memo nobody explained to them. This opens
 * the page that explains it, with the Pay control on it.
 */
export function payLandingUrl(base: string, tokenId: string): string | undefined {
    return landingUrl(base, tokenId, PAY_PARAM, PAY_PARAM_PREFIX);
}

/** One writer for both landing links: the base, the key and the first `chars` hex. */
function landingUrl(base: string, tokenId: string, key: string, chars: number): string | undefined {
    if (typeof base !== 'string' || base === '') {
        return undefined;
    }
    const id = typeof tokenId === 'string' ? tokenId.toLowerCase() : '';
    if (!/^[0-9a-f]{64}$/.test(id)) {
        return undefined;
    }
    return `${base}?${key}=${id.slice(0, chars)}`;
}

/**
 * `?item=<hex>` on `/s/<seller>`: which **listing** a link was aimed at
 * (2026-11-22, D-2026-11-22-03).
 *
 * `?pay=` resolves against the seller's quotes alone, and a token sold as an
 * Agora listing is not a quote: every decoration's "Buy it" and Wearing link
 * pointed at the fittings stall with `?pay=` and landed on "this stall does
 * not quote". This names the listing instead, and the page opens that
 * token's listing face, the way `?pay=` opens a quote's pay sheet.
 *
 * What the face adds over linking to Cashtab's action-less token page, which
 * §2 prescribes for buying and which the face's own Buy control still opens:
 * the buyer first sees THIS stall's own covenant figure, its stock and the
 * two Cashtab lines, on the stall that sells it. Never `action=BUY`, which
 * takes the cheapest offer of the token and can sell another maker's.
 *
 * The value is resolved against listings this page already read and never
 * sent anywhere, so it is bounded and lower-case hex like `?pay=`'s; one
 * name, because the close deletes exactly what this parse reads.
 */
export const ITEM_PARAM = 'item';

/**
 * The parse's floor: twelve hex, the width every other landing link of this
 * app writes (`PAY_PARAM_PREFIX`), for a prefix someone types or copies by
 * hand. `?pay=` accepts eight so that a memo's own four-byte prefix pastes
 * back into a link; no memo names a listing, so that reason is `?pay=`'s
 * alone. Pinned by value beside `PAY_PARAM_PREFIX`, and not one number with
 * it: the writer's width may move on a decision about links, the floor only
 * on one about this parse.
 */
export const MIN_ITEM_PARAM_CHARS = 12;

const ITEM_PARAM_RE = new RegExp(
    `^[0-9a-f]{${MIN_ITEM_PARAM_CHARS},${MAX_PAY_PARAM_CHARS}}$`,
);

/** The listing a link named, or nothing. Pure and no-throw, like `parsePayParam`. */
export function parseItemParam(search: string): string | undefined {
    return prefixParam(search, ITEM_PARAM, ITEM_PARAM_RE);
}

/**
 * A link to this stall's page at one listing: `?item=` and the **whole**
 * token id. The base is handed in, as `payLandingUrl`'s is.
 *
 * Whole, where `?pay=` writes twelve hex, because the two resolve against
 * different things: `?pay=` against records the stall signed, which no
 * stranger can add to, and `?item=` against the agora book, where anyone can
 * plant a listing in any stall's group (§10's gift listing). A prefix is a
 * match a stranger can grind for — 48 bits — and then the link opens THEIR
 * token's face when the seller's has sold out, or "several" while both stand.
 * A 64-hex prefix is the token id itself, so neither can happen. These links
 * are hrefs, not printed codes, so the length costs no QR modules.
 *
 * `chars` is for the one writer that IS a printed code, the shop window's
 * (`WALL_ITEM_PREFIX_CHARS`, src/ui/window.ts, which says why 32): a width
 * the parse would not read (under `MIN_ITEM_PARAM_CHARS` or over 64) writes
 * no link.
 */
export function itemLandingUrl(
    base: string,
    tokenId: string,
    chars: number = 64,
): string | undefined {
    if (!Number.isInteger(chars) || chars < MIN_ITEM_PARAM_CHARS || chars > 64) {
        return undefined;
    }
    return landingUrl(base, tokenId, ITEM_PARAM, chars);
}

/** No accepted value is longer than `lower-third` / `transparent` / `listings`. */
const MAX_BROADCAST_PARAM = 16;

function broadcastParam(params: URLSearchParams, key: string): string | undefined {
    const raw = params.get(key);
    if (raw === null || raw.length > MAX_BROADCAST_PARAM) {
        return undefined;
    }
    return raw;
}

/**
 * Query params that turn `/s/<seller>` into the stream overlay.
 *
 * `view=broadcast` is the gate: anything else is the ordinary stall. A bad
 * option falls back to its default rather than dropping the overlay — a
 * stream that silently became a shop is the failure. Each raw value is
 * length-clamped before comparison so an unbounded search string never
 * becomes the lookup.
 */
export function parseBroadcastParams(search: string): BroadcastParams | undefined {
    let params: URLSearchParams;
    try {
        params = new URLSearchParams(search);
    } catch {
        return undefined;
    }
    if (broadcastParam(params, 'view') !== 'broadcast') {
        return undefined;
    }
    const presetWord = broadcastParam(params, 'preset');
    const preset = presetWord === 'rail' ? 'rail' : presetWord === 'ticker' ? 'ticker' : 'corner';
    // The rail has no card and the ticker has no rest, so neither reads
    // `mode`; a resting ticker would be a blank bar (a dead source).
    const mode =
        preset === 'rail'
            ? 'rail'
            : preset === 'ticker' || broadcastParam(params, 'mode') === 'fixed'
              ? 'fixed'
              : 'rail';
    const cardsWord = broadcastParam(params, 'cards');
    return {
        preset,
        mode,
        transparent: broadcastParam(params, 'bg') === 'transparent',
        // Opt-in, and off for anything but the two words: a streamer who
        // mistyped it gets the shop they already had rather than a screen
        // showing money from a different rail. `all` takes turns per pass
        // (owner, 2026-09-21) and never merges the rails.
        cards: cardsWord === 'quotes' ? 'quotes' : cardsWord === 'all' ? 'all' : 'listings',
        // The ticker's two placements, bounded to one word each; anything
        // else is the default, the rule every option on this wire follows.
        side: broadcastParam(params, 'side') === 'left' ? 'left' : 'right',
        edge: broadcastParam(params, 'edge') === 'top' ? 'top' : 'bottom',
    };
}

/**
 * The highest block height this parse will accept.
 *
 * eCash is around 870,000 and gains ~144 a day, so ten million is roughly two
 * centuries of headroom and still refuses a string long enough to be an
 * accident. A bound rather than no bound because the value reaches a
 * comparison against every offer on the page, and an unbounded digit string
 * from a URL is an unbounded digit string on the paint path.
 */
export const MAX_BLOCK_HEIGHT = 10_000_000;

/** Digits only: no sign, no separators, no exponent, and never empty. */
const BLOCK_HEIGHT_RE = /^[0-9]{1,8}$/;

/**
 * The block a shop window's listing set is frozen at, or `undefined`.
 *
 * Refuses rather than clamps. A clamp would turn "874,213" — which is what a
 * seller reads off a block explorer, commas and all — into some other height
 * silently, and the screen would then be locked to a block nobody chose. Zero
 * is refused too: it is a real height in the type but no stall's listing
 * predates it, so a `0` on the wire is a typo and not a freeze at genesis.
 */
export function parseBlockParam(raw: string | null): number | undefined {
    if (raw === null || !BLOCK_HEIGHT_RE.test(raw)) {
        return undefined;
    }
    const height = Number(raw);
    return height >= 1 && height <= MAX_BLOCK_HEIGHT ? height : undefined;
}

/**
 * Query params that turn `/s/<seller>` into the shop window.
 *
 * `view=window` is the gate; anything else is somebody else's screen. The same
 * shape as `parseBroadcastParams` and for the same reason: a malformed option
 * falls back to its default rather than dropping the window, because a shop
 * screen that silently became a shop PAGE — dock, tabs, footer and all — is
 * the failure a seller would not see until a customer did.
 *
 * The one option that does NOT fall back is the freeze: a malformed `upto` is
 * absent, never zero and never "everything up to now". Inventing a height
 * would either hide the whole shop or hide nothing while claiming to hide
 * something, and the status bar prints what it claims.
 */
/** The quarter-turn a link asks for, or none. */
function turnParam(said: string | undefined): 'none' | 'cw' | 'ccw' {
    return said === 'cw' || said === 'ccw' ? said : 'none';
}

export function parseWindowParams(search: string): WindowParams | undefined {
    let params: URLSearchParams;
    try {
        params = new URLSearchParams(search);
    } catch {
        return undefined;
    }
    if (broadcastParam(params, 'view') !== 'window') {
        return undefined;
    }
    const show = broadcastParam(params, 'show');
    const upto = parseBlockParam(broadcastParam(params, 'upto') ?? null);
    return {
        show: show === 'listings' || show === 'quotes' ? show : 'all',
        mode: broadcastParam(params, 'mode') === 'browse' ? 'browse' : 'cycle',
        // Opt-in and the exact word, the broadcast's rule: anything else is
        // the wall as it is today, which is the screen nobody touches.
        touch: broadcastParam(params, 'touch') === 'on',
        // Opt-OUT, and only the exact word: the code is what the quotes rail
        // is for, so anything malformed falls back to showing it — the
        // broadcast's rule, and here it errs towards the screen doing its job
        // rather than towards a silently mute wall.
        payCode: broadcastParam(params, 'paycode') !== 'off',
        // Two named turns and nothing else; anything malformed is no turn,
        // the broadcast's rule — a screen that turned itself on a typo would
        // be sideways with nobody able to read why.
        turn: turnParam(broadcastParam(params, 'turn')),
        ...(upto === undefined ? {} : { upto }),
    };
}

/**
 * The address as the sign shows it on a phone (round 8, 2026-09-15): the
 * payload's first and last eight characters around an ellipsis, the prefix
 * dropped — 17 characters where the whole string is 48. A glance, never what
 * a buyer compares against a wallet: the whole string stays in the DOM beside
 * it (opened by the same control) and the copy control copies the whole. A
 * payload short enough to show whole is shown whole.
 */
export function shortAddress(address: string): string {
    const payload = address.startsWith('ecash:') ? address.slice('ecash:'.length) : address;
    if (payload.length <= 20) {
        return payload;
    }
    return `${payload.slice(0, 8)}…${payload.slice(-8)}`;
}
