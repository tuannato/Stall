import { encodeCashAddress } from 'ecashaddrjs';
import { describe, expect, it } from 'vitest';
import { shortAddress,
    ITEM_PARAM,
    MIN_ITEM_PARAM_CHARS,
    MAX_PAY_PARAM_CHARS,
    MIN_PAY_PARAM_CHARS,
    PAY_PARAM_PREFIX,
    itemLandingUrl,
    parseBroadcastParams,
    parseItemParam,
    parsePayParam,
    parseSellerParam,
    pathNamesStall,
    payLandingUrl,
    sellerFromPath,
    stallPath,
} from './route';

const SAMPLE_P2PKH = encodeCashAddress(
    'ecash',
    'p2pkh',
    '00'.repeat(20),
);
/** hash160 of nothing anyone holds — never a real shop's script. */
const SAMPLE_P2SH = encodeCashAddress('ecash', 'p2sh', '11'.repeat(20));

describe('parseSellerParam', () => {
    it('accepts compressed pubkey hex', () => {
        const pk =
            '03aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa';
        const parsed = parseSellerParam(pk);
        expect(parsed.kind).toBe('pubkey');
        if (parsed.kind === 'pubkey') {
            expect(parsed.pubkeyHex).toBe(pk);
        }
    });

    it('rejects uncompressed or wrong-length hex as invalid, not empty', () => {
        expect(parseSellerParam('04' + 'aa'.repeat(32)).kind).toBe('invalid');
        expect(parseSellerParam('02' + 'aa'.repeat(31)).kind).toBe('invalid');
        expect(parseSellerParam('').kind).toBe('invalid');
        expect(parseSellerParam('not-an-address').kind).toBe('invalid');
    });

    it('accepts a p2pkh cashaddr', () => {
        const parsed = parseSellerParam(SAMPLE_P2PKH);
        expect(parsed.kind).toBe('address');
        if (parsed.kind === 'address') {
            expect(parsed.type).toBe('p2pkh');
            expect(parsed.hash).toMatch(/^[0-9a-f]{40}$/);
        }
    });
});

describe('sellerFromPath', () => {
    it('reads /s/:seller and nothing else', () => {
        expect(sellerFromPath('/s/03aabb')).toBe('03aabb');
        expect(sellerFromPath('/s/ecash%3Aqabc')).toBe('ecash:qabc');
        expect(sellerFromPath('/')).toBeUndefined();
        expect(sellerFromPath('/s/')).toBeUndefined();
        expect(sellerFromPath('/stall/x')).toBeUndefined();
    });
});

describe('a-path-names-its-stall-by-pubkey-or-address', () => {
    /*
     * `refresh()` asks this to tell a wall's heartbeat (the same stall) from
     * a navigation (another one). A stall answers to two route forms, so the
     * path is compared with the name of the same form the view holds, never
     * with `stallPath(identityOf(view))` — the address, which a wall opened at
     * `/s/<pubkey>` never matched. The pairing of pubkey and address below is
     * the view's own claim; this function does not re-derive it.
     */
    const pk = `02${'44'.repeat(32)}`;
    const address = encodeCashAddress('ecash', 'p2pkh', '44'.repeat(20));
    const resolved = { route: { kind: 'pubkey' as const, pubkeyHex: pk, address }, address };

    it('matches a resolved stall by its pubkey path and by its address path, in any spelling', () => {
        for (const path of [
            stallPath(pk),
            `/s/${pk.toUpperCase()}`,
            stallPath(address),
            `/s/${encodeURIComponent(address)}`,
            `/s/${address.slice('ecash:'.length).toUpperCase()}`,
        ]) {
            expect(pathNamesStall(path, resolved), path).toBe(true);
        }
    });

    it('never matches another seller, the door, or an unreadable path', () => {
        const otherPk = `03${'44'.repeat(32)}`;
        const otherAddress = encodeCashAddress('ecash', 'p2pkh', '55'.repeat(20));
        for (const path of [stallPath(otherPk), stallPath(otherAddress), '/', '/s/', '/s/not-a-seller', stallPath(SAMPLE_P2SH)]) {
            expect(pathNamesStall(path, resolved), path).toBe(false);
        }
    });

    it('matches an address path on a view that only holds the address, and never a pubkey path there', () => {
        const unresolvable = { route: { kind: 'unresolvable' as const, address } };
        expect(pathNamesStall(stallPath(address), unresolvable)).toBe(true);
        expect(pathNamesStall(stallPath(address), { ...unresolvable, address })).toBe(true);
        // No pubkey was ever resolved, so a pubkey path names nothing here.
        expect(pathNamesStall(stallPath(pk), { ...unresolvable, address })).toBe(false);
        expect(pathNamesStall(stallPath(pk), { route: { kind: 'home' as const } })).toBe(false);
    });
});

describe('stallPath', () => {
    /*
     * Amended 2026-09-06: the round trip is a parse round trip, not a string
     * one — the canonical path carries the address without its prefix, and
     * the parse puts the prefix back.
     */
    it('stall-path-round-trips-cashaddr', () => {
        const path = stallPath(SAMPLE_P2PKH);
        const back = parseSellerParam(sellerFromPath(path)!);
        expect(back.kind).toBe('address');
        expect(back.kind === 'address' && back.address).toBe(SAMPLE_P2PKH);

        const prefixless = SAMPLE_P2PKH.replace(/^ecash:/, '');
        const prefixlessPath = stallPath(prefixless);
        expect(prefixlessPath).toBe(path);
        expect(parseSellerParam(sellerFromPath(prefixlessPath)!).kind).toBe(
            'address',
        );

        const pk =
            '03aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa';
        const pkPath = stallPath(pk);
        expect(sellerFromPath(pkPath)).toBe(pk);
        expect(parseSellerParam(sellerFromPath(pkPath)!).kind).toBe('pubkey');

        const invalid = 'not-an-address';
        expect(parseSellerParam(invalid).kind).toBe('invalid');
        expect(sellerFromPath(stallPath(invalid))).toBe(invalid);
        expect(parseSellerParam(sellerFromPath(stallPath(invalid))!).kind).toBe(
            'invalid',
        );
    });
});

/*
 * The canonical link carries an address bare: shorter to type, and the
 * landing code on a poster or a stream drops one QR version (41 → 37
 * modules, measured through `qrMatrix`). Old prefixed links keep opening,
 * and `view.address` keeps its prefix — only the path changed shape.
 */
describe('the-canonical-link-carries-no-prefix', () => {
    it('writes /s/<payload> and reads the prefixed link back to the same stall', () => {
        const bare = SAMPLE_P2PKH.slice('ecash:'.length);
        expect(stallPath(SAMPLE_P2PKH)).toBe(`/s/${bare}`);
        expect(stallPath(`ECASH:${bare.toUpperCase()}`)).toBe(`/s/${bare}`);
        for (const old of [`/s/ecash%3A${bare}`, `/s/ecash:${bare}`, `/s/${bare}`]) {
            const parsed = parseSellerParam(sellerFromPath(old)!);
            expect(parsed.kind === 'address' && parsed.address, old).toBe(SAMPLE_P2PKH);
        }
        // A pubkey link is what it was.
        const pk = `03${'aa'.repeat(32)}`;
        expect(stallPath(pk)).toBe(`/s/${pk}`);
    });
});

describe('p2sh-is-not-a-stall-address', () => {
    /**
     * Offers are grouped by public key, and the only thing that reveals one is
     * a p2pkh spend putting it in an input script. A p2sh input never does, and
     * `pubkeyFromSpends` skips those inputs outright — so admitting a script
     * address bought ten pages of history and then said "this address has never
     * sent" about an address that may have sent thousands of times.
     */
    it('is refused at the parse, with its own reason', () => {
        const parsed = parseSellerParam(SAMPLE_P2SH);
        expect(parsed.kind).toBe('invalid');
        if (parsed.kind === 'invalid') {
            expect(parsed.why).toBe('script-address');
        }
    });

    it('does not read as an ordinary unreadable string', () => {
        const notAnAddress = parseSellerParam('hello');
        expect(notAnAddress.kind).toBe('invalid');
        if (notAnAddress.kind === 'invalid') {
            expect(notAnAddress.why).toBeUndefined();
        }
    });

    it('leaves a p2pkh address alone', () => {
        const parsed = parseSellerParam(SAMPLE_P2PKH);
        expect(parsed.kind).toBe('address');
    });
});

describe('a-misspelled-view-param-is-the-ordinary-stall', () => {
    /**
     * `view=broadcast` is the gate. Absent, empty, or any other value is the
     * shop — including a near-miss, because a stream overlay that appeared
     * from a typo is as wrong as one that vanished from one.
     */
    it('absent or empty view is the ordinary stall', () => {
        expect(parseBroadcastParams('')).toBeUndefined();
        expect(parseBroadcastParams('?')).toBeUndefined();
        expect(parseBroadcastParams('?preset=corner&mode=fixed')).toBeUndefined();
        expect(parseBroadcastParams('?m=abc&bg=transparent')).toBeUndefined();
        expect(parseBroadcastParams('?view=')).toBeUndefined();
    });

    it('any other view value is the ordinary stall', () => {
        expect(parseBroadcastParams('?view=shop')).toBeUndefined();
        expect(parseBroadcastParams('?view=Broadcast')).toBeUndefined();
        expect(parseBroadcastParams('?view=broadcas')).toBeUndefined();
        expect(parseBroadcastParams('?view=broadcastt')).toBeUndefined();
        expect(parseBroadcastParams('?view=overlay')).toBeUndefined();
    });

    it('a long view value is not compared as broadcast', () => {
        expect(parseBroadcastParams(`?view=${'broadcast'.padEnd(64, 'x')}`)).toBeUndefined();
    });
});

describe('a-malformed-broadcast-option-falls-back-to-its-default', () => {
    /**
     * Once the gate is open, a bad option becomes that param's default and
     * the page stays a broadcast. Dropping to the shop from a typo in
     * `preset` or `mode` is the failure C1 named.
     */
    const defaults = {
        preset: 'corner',
        mode: 'rail',
        transparent: false,
        cards: 'listings', side: 'right', edge: 'bottom',
    } as const;

    it('view=broadcast with no options is the defaults', () => {
        expect(parseBroadcastParams('?view=broadcast')).toEqual(defaults);
        expect(parseBroadcastParams('view=broadcast')).toEqual(defaults);
    });

    it('unknown and reserved presets fall back to corner', () => {
        expect(parseBroadcastParams('?view=broadcast&preset=lower-third')).toEqual(
            defaults,
        );
        expect(parseBroadcastParams('?view=broadcast&preset=foo')).toEqual(defaults);
        expect(parseBroadcastParams('?view=broadcast&preset=')).toEqual(defaults);
        expect(parseBroadcastParams(`?view=broadcast&preset=${'rail'.padEnd(64, 'x')}`)).toEqual(
            defaults,
        );
    });

    it('unknown mode falls back to rail', () => {
        expect(parseBroadcastParams('?view=broadcast&mode=cycle')).toEqual(defaults);
        expect(parseBroadcastParams('?view=broadcast&mode=')).toEqual(defaults);
        expect(parseBroadcastParams('?view=broadcast&mode=Rail')).toEqual(defaults);
    });

    it('unknown bg is the theme ground, not transparent', () => {
        expect(parseBroadcastParams('?view=broadcast&bg=black')).toEqual(defaults);
        expect(parseBroadcastParams('?view=broadcast&bg=')).toEqual(defaults);
        expect(parseBroadcastParams('?view=broadcast&bg=Transparent')).toEqual(
            defaults,
        );
    });

    it('accepted values are kept', () => {
        expect(
            parseBroadcastParams('?view=broadcast&preset=corner&mode=fixed&bg=transparent'),
        ).toEqual({ ...defaults, mode: 'fixed', transparent: true });
        expect(parseBroadcastParams('?view=broadcast&preset=rail')).toEqual({
            ...defaults,
            preset: 'rail',
            mode: 'rail',
        });
        expect(parseBroadcastParams('?view=broadcast&mode=fixed')).toEqual({
            ...defaults,
            mode: 'fixed',
        });
        expect(parseBroadcastParams('?view=broadcast&bg=transparent')).toEqual({
            ...defaults,
            transparent: true,
        });
    });

    it('ignores mode when the preset is the rail', () => {
        expect(
            parseBroadcastParams('?view=broadcast&preset=rail&mode=fixed'),
        ).toEqual({ ...defaults, preset: 'rail', mode: 'rail' });
    });

    it('other search keys do not drop the overlay', () => {
        expect(
            parseBroadcastParams('?view=broadcast&m=ab&rows=8&fiat=usd&theme=2'),
        ).toEqual(defaults);
    });

    it('does not throw on garbage', () => {
        expect(() => parseBroadcastParams('%')).not.toThrow();
        expect(() => parseBroadcastParams('?view=broadcast&preset=%')).not.toThrow();
        expect(parseBroadcastParams('%')).toBeUndefined();
        expect(parseBroadcastParams('?view=broadcast&preset=%')).toEqual(defaults);
    });
});

describe('the-quote-cards-switch-is-opt-in-and-bounded', () => {
    /**
     * `cards=quotes` is the one switch that changes what the carousel indexes:
     * the seller's own quotes instead of the shop's listings. Absent is the
     * listings, and so is anything else — the same fallback every other
     * broadcast option has, because a stream that silently became a different
     * shop window is the failure C1 named.
     */
    it('is off unless the value is exactly quotes', () => {
        expect(parseBroadcastParams('?view=broadcast')?.cards).toBe('listings');
        expect(parseBroadcastParams('?view=broadcast&cards=quotes')?.cards).toBe(
            'quotes',
        );
        for (const raw of [
            'listings',
            'Quotes',
            'QUOTES',
            'quote',
            'quotess',
            '',
            '1',
            'quotes'.padEnd(64, 'x'),
        ]) {
            expect(
                parseBroadcastParams(`?view=broadcast&cards=${raw}`)?.cards,
                raw,
            ).toBe('listings');
        }
    });

    it('opens no overlay on its own', () => {
        expect(parseBroadcastParams('?cards=quotes')).toBeUndefined();
        expect(parseBroadcastParams('?view=shop&cards=quotes')).toBeUndefined();
    });
});

describe('a-malformed-pay-param-is-ignored', () => {
    /**
     * `?pay=` names an item by a prefix of its token id. Bounded and
     * lowercase-hex or nothing: the value is compared against this stall's own
     * records and never concatenated into a request, but a parser that
     * accepted anything would hand an unbounded search string to the matcher.
     */
    it('takes a bounded lowercase hex prefix and nothing else', () => {
        const id = 'cd'.repeat(32);
        expect(parsePayParam(`?pay=${id.slice(0, MIN_PAY_PARAM_CHARS)}`)).toBe(
            id.slice(0, MIN_PAY_PARAM_CHARS),
        );
        expect(parsePayParam(`?pay=${id}`)).toBe(id);
        expect(parsePayParam(`?view=broadcast&pay=${id}`)).toBe(id);
    });

    it('refuses short, long, uppercase, non-hex and absent', () => {
        const id = 'cd'.repeat(32);
        for (const raw of [
            id.slice(0, MIN_PAY_PARAM_CHARS - 1),
            `${id}c`,
            id.slice(0, 12).toUpperCase(),
            'zzzzzzzzzzzz',
            '',
        ]) {
            expect(parsePayParam(`?pay=${raw}`), raw).toBeUndefined();
        }
        expect(parsePayParam('')).toBeUndefined();
        expect(parsePayParam('?m=abc')).toBeUndefined();
        expect(MAX_PAY_PARAM_CHARS).toBe(64);
    });

    /**
     * Both by value, beside the ceiling that always was. Every other
     * assertion here derives its arrange AND its expectation from the symbol
     * it tests, so the floor could be set to four by accident and stay green
     * — the magnitude lesson `WINDOW_CARD_MS` earned. The two numbers are
     * decided apart (the owner, 2026-09-22): the parser accepts a memo's own
     * eight-hex prefix pasted back, and every link this app writes keeps 48
     * bits, because eight buys no QR modules on any route form.
     */
    it('pins the floor and the writer by value, and they are not one number', () => {
        expect(MIN_PAY_PARAM_CHARS).toBe(8);
        expect(PAY_PARAM_PREFIX).toBe(12);
        const id = 'cd'.repeat(32);
        expect(payLandingUrl('https://stall.cash/s/abc', id)).toContain(
            `?pay=${id.slice(0, 12)}`,
        );
        expect(parsePayParam(`?pay=${id.slice(0, 8)}`)).toBe(id.slice(0, 8));
        expect(parsePayParam(`?pay=${id.slice(0, 7)}`)).toBeUndefined();
    });
});

describe('a-malformed-item-param-is-ignored', () => {
    /**
     * `?item=` names a LISTING by a prefix of its token id (D-2026-11-22-03):
     * lower-case hex, twelve to sixty-four, or nothing. Twelve and not
     * `?pay=`'s eight (D-2026-11-22-04): the eight-hex floor exists so a
     * memo's four-byte prefix pastes back into a pay link, and no memo names
     * a listing. Pinned by value beside the derived cases, since a bound that
     * moved under its own symbol would leave every derived case green.
     */
    it('takes a bounded lowercase hex prefix and nothing else', () => {
        expect(ITEM_PARAM).toBe('item');
        expect(MIN_ITEM_PARAM_CHARS).toBe(12);
        expect(MIN_PAY_PARAM_CHARS, 'the pay floor is its own number').toBe(8);
        const id = 'cd'.repeat(32);
        expect(parseItemParam(`?item=${id.slice(0, 12)}`)).toBe(id.slice(0, 12));
        expect(parseItemParam(`?item=${id}`)).toBe(id);
        expect(parseItemParam(`?m=${'ab'.repeat(32)}&item=${id}`)).toBe(id);
    });

    it('refuses short, long, uppercase, non-hex and absent, and never reads ?pay=', () => {
        const id = 'cd'.repeat(32);
        for (const raw of [
            id.slice(0, 8),
            id.slice(0, 11),
            `${id}c`,
            id.slice(0, 12).toUpperCase(),
            'zzzzzzzzzzzz',
            '',
        ]) {
            expect(parseItemParam(`?item=${raw}`), raw).toBeUndefined();
        }
        expect(parseItemParam('')).toBeUndefined();
        expect(parseItemParam(`?pay=${id.slice(0, 12)}`)).toBeUndefined();
        expect(parsePayParam(`?item=${id.slice(0, 12)}`)).toBeUndefined();
        // The pay parse keeps its own floor.
        expect(parsePayParam(`?pay=${id.slice(0, 8)}`)).toBe(id.slice(0, 8));
    });
});

describe('a-stall-composed-item-link-names-the-whole-token-id', () => {
    /**
     * `?item=` resolves against the agora book, where anyone can plant a
     * listing in any stall's group (§10's gift listing), so a prefix is a
     * match a stranger can grind for: twelve hex let a planted token take
     * the link once the seller's had sold out, or turn it into "several"
     * while both stood (the critic, P2-1). The link writes the whole id,
     * which only the token itself matches. Pinned by literal; `?pay=` keeps
     * its twelve.
     */
    it('writes ?item= and all sixty-four hex onto the base it is handed', () => {
        const id = 'cd'.repeat(32);
        expect(itemLandingUrl('/s/abc', id)).toBe(`/s/abc?item=${'cd'.repeat(32)}`);
        expect(itemLandingUrl('https://stall.cash/s/abc', id.toUpperCase())).toBe(
            `https://stall.cash/s/abc?item=${'cd'.repeat(32)}`,
        );
        expect(payLandingUrl('/s/abc', id)).toBe(`/s/abc?pay=${'cd'.repeat(6)}`);
        // What it writes, the parser takes back whole.
        expect(parseItemParam(`?item=${id}`)).toBe(id);
    });

    it('refuses a token id it could not name', () => {
        expect(itemLandingUrl('/s/abc', 'not-a-token-id')).toBeUndefined();
        expect(itemLandingUrl('/s/abc', 'cd'.repeat(31))).toBeUndefined();
        expect(itemLandingUrl('', 'cd'.repeat(32))).toBeUndefined();
    });
});

describe('a-landing-link-names-an-item-by-a-prefix', () => {
    it('writes a shorter prefix only where the parse would read it back', () => {
        const id = 'cd'.repeat(32);
        expect(itemLandingUrl('/s/abc', id, 28)).toBe(`/s/abc?item=${'cd'.repeat(14)}`);
        expect(parseItemParam(`?item=${'cd'.repeat(14)}`)).toBe('cd'.repeat(14));
        expect(itemLandingUrl('/s/abc', id, 11)).toBeUndefined();
        expect(itemLandingUrl('/s/abc', id, 65)).toBeUndefined();
        expect(itemLandingUrl('/s/abc', id, 12.5)).toBeUndefined();
    });

    /**
     * The base is passed in, never read from `location`: this module is pure,
     * and a domain function reaching for the browser's URL is the wall §9
     * draws around `src/domain`.
     */
    it('appends the parameter to whatever base it is handed', () => {
        const id = 'cd'.repeat(32);
        const prefix = id.slice(0, PAY_PARAM_PREFIX);
        expect(payLandingUrl('https://stall.cash/s/abc', id)).toBe(
            `https://stall.cash/s/abc?pay=${prefix}`,
        );
        // The prefix is what the parser accepts back, so a scanned link
        // resolves rather than being dropped as malformed.
        expect(parsePayParam(`?pay=${prefix}`)).toBe(prefix);
    });

    it('refuses a token id it could not name', () => {
        expect(payLandingUrl('https://stall.cash/s/abc', 'not-a-token-id')).toBeUndefined();
        expect(payLandingUrl('', 'cd'.repeat(32))).toBeUndefined();
    });
});

describe('a-foreign-prefix-is-not-a-stall-address', () => {
    /**
     * `isValidCashAddress` accepts any prefix whose own checksum validates
     * unless told which one to demand. An `etoken:` or `bitcoincash:` string
     * then reached `view.address` and every composer refused it downstream
     * with no sentence — a figure on the pay sheet and no way to pay. The
     * prefix is demanded at the parse, where a refusal has a screen.
     */
    it('refuses etoken: and bitcoincash: forms of a valid hash', () => {
        for (const prefix of ['etoken', 'bitcoincash']) {
            const foreign = encodeCashAddress(prefix, 'p2pkh', '22'.repeat(20));
            expect(parseSellerParam(foreign).kind, foreign).toBe('invalid');
        }
    });

    it('still resolves the ecash: form and the bare form', () => {
        const own = encodeCashAddress('ecash', 'p2pkh', '22'.repeat(20));
        expect(parseSellerParam(own).kind).toBe('address');
        expect(parseSellerParam(own.slice('ecash:'.length)).kind).toBe('address');
    });
});

/*
 * Cashaddr is case-insensitive as long as it is single-case, and a QR code
 * or a wallet's copy often presents it in capitals. Measured live
 * 2026-09-06: `/s/QPJQ…` and `/s/ecash:QPJQ…` painted "This link is
 * unreadable" while the lower-case form opened the stall.
 */
describe('an-upper-case-address-is-the-same-stall', () => {
    const own = encodeCashAddress('ecash', 'p2pkh', '22'.repeat(20));

    it('resolves the bare and the prefixed capitals to the lower-case address', () => {
        for (const raw of [own.toUpperCase(), own.slice('ecash:'.length).toUpperCase(), `ecash:${own.slice('ecash:'.length).toUpperCase()}`]) {
            const parsed = parseSellerParam(raw);
            expect(parsed.kind, raw).toBe('address');
            expect(parsed.kind === 'address' && parsed.address).toBe(own);
        }
        expect(stallPath(own.toUpperCase())).toBe(stallPath(own));
    });

    it('still refuses a foreign prefix in capitals and a pubkey in capitals stays a pubkey', () => {
        const foreign = encodeCashAddress('etoken', 'p2pkh', '22'.repeat(20));
        expect(parseSellerParam(foreign.toUpperCase()).kind).toBe('invalid');
        const pk = `02${'ab'.repeat(32)}`;
        expect(parseSellerParam(pk.toUpperCase())).toEqual({ kind: 'pubkey', pubkeyHex: pk });
    });
});


describe('the-sign-shortens-the-address-to-a-glance', () => {
    it('keeps the first and last eight of the payload, prefix dropped; a short payload stays whole', () => {
        expect(shortAddress('ecash:qpjqjm0lasd3k54dmuczp20sr05tsykrlyc3j7hv09')).toBe('qpjqjm0l…c3j7hv09');
        expect(shortAddress('qpjqjm0lasd3k54dmuczp20sr05tsykrlyc3j7hv09')).toBe('qpjqjm0l…c3j7hv09');
        expect(shortAddress('ecash:short')).toBe('short');
    });
});

describe('the-ticker-preset-and-its-two-placements-are-bounded', () => {
    /**
     * The third preset (2026-09-21): `preset=ticker` forces `fixed` — a
     * resting ticker is a blank bar, which reads as a dead source — and
     * reads two placements, each one word, anything else the default.
     * `cards=all` is the third value of the existing switch and takes turns;
     * it is read on every preset, and the rail ignores it as it ignores the
     * other two (it mounts no card).
     */
    it('reads preset=ticker as fixed, and side/edge as one word each', () => {
        expect(parseBroadcastParams('?view=broadcast&preset=ticker')).toEqual({
            preset: 'ticker',
            mode: 'fixed',
            transparent: false,
            cards: 'listings',
            side: 'right',
            edge: 'bottom',
        });
        expect(parseBroadcastParams('?view=broadcast&preset=ticker&mode=rail&side=left&edge=top')).toEqual({
            preset: 'ticker',
            mode: 'fixed',
            transparent: false,
            cards: 'listings',
            side: 'left',
            edge: 'top',
        });
        expect(parseBroadcastParams('?view=broadcast&preset=ticker&side=Left&edge=TOP')?.side).toBe('right');
        expect(parseBroadcastParams('?view=broadcast&preset=ticker&side=Left&edge=TOP')?.edge).toBe('bottom');
        expect(parseBroadcastParams('?view=broadcast&preset=ticker&side=&edge=middle')).toMatchObject({
            side: 'right',
            edge: 'bottom',
        });
    });

    it('cards=all is bounded to the one word, on every preset', () => {
        expect(parseBroadcastParams('?view=broadcast&cards=all')?.cards).toBe('all');
        expect(parseBroadcastParams('?view=broadcast&preset=ticker&cards=all')?.cards).toBe('all');
        expect(parseBroadcastParams('?view=broadcast&cards=All')?.cards).toBe('listings');
        expect(parseBroadcastParams('?view=broadcast&cards=both')?.cards).toBe('listings');
    });
});
