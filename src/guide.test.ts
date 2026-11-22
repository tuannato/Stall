import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { DUST_SATS } from './domain/money';
import {
    DECOR_LEDE,
    DESC_PRICE_LEDE,
    DESC_TITLE,
    HOME_WORKSHOP_NEXT,
    POSTER_LEDE,
    SHARE_EMBED_LEDE,
    STUDIO_CARD_SHARE,
    WINDOW_LEDE,
    HANDOFF_FINE_PRINT,
    HOME_DECK_CAP,
    HANDOFF_MAY_PRESELECT,
    HANDOFF_PRICE_IS_NOT_THE_ROW,
    PAY_NOTE_DIRECT,
    PAY_NOTE_FINAL,
    PAY_TOLERANCE_NONE,
    QUOTE_MINTED_CHIP,
    QUOTE_NOT_MINTED_HERE,
    STUDIO_CARD_ITEMS,
    STUDIO_DESCRIBE_ROW,
    quoteSurchargeLine,
} from './ui/copy';
import { PAY_RATE_MAX_AGE_MS } from './ui/render';

const ROOT = join(import.meta.dirname, '..');

function read(...parts: string[]): string {
    return readFileSync(join(ROOT, ...parts), 'utf8');
}

/** Source formatting wraps sentences; the page's words are what is compared. */
function flat(text: string): string {
    return text.replace(/\s+/g, ' ');
}

describe('the-guide-carries-no-script-and-no-inline-style', () => {
    /**
     * A static document under `style-src 'self'`, the same rule as the
     * stream guide. The one foreign host it may name is Cashtab's, where a
     * seller lists a token — the app links there from the first-stall
     * screen already.
     */
    it('ships no script, no inline style, and no host but stall.cash and cashtab.com', () => {
        const html = read('public', 'guide.html');
        expect(html).toContain('<!doctype html>');
        expect(html).not.toMatch(/<script/i);
        expect(html).not.toMatch(/ style="/);
        expect(html).not.toMatch(/<style[\s>]/i);
        expect(html).not.toMatch(/http:\/\//i);
        const https = html.match(/https:\/\/[^\s"'<>]+/gi) ?? [];
        for (const url of https) {
            expect(
                url.startsWith('https://stall.cash') || url.startsWith('https://cashtab.com'),
                url,
            ).toBe(true);
        }
        expect(html).toMatch(/<link rel="stylesheet" href="\/stream\.css"/);
        expect(html).toMatch(/<link rel="stylesheet" href="\/guide\.css"/);
        expect(html).toContain('href="/"');
        expect(html).toContain('href="/stream"');
        expect(html).not.toContain('href="/guide.html"');
        expect(html).not.toContain('href="/stream.html"');
        expect(read('public', 'guide.css')).not.toMatch(/url\(|@import/);
    });
});

describe('the-guide-quotes-the-apps-own-sentences', () => {
    /**
     * The guide describes screens the app paints, in the app's own words:
     * a second phrasing of the handoff or the no-escrow line would be a
     * second truth on a page nobody re-reads when the app's copy moves.
     */
    it('carries the two Cashtab lines, the direct-pay lines, the price lede and the studio names verbatim', () => {
        const html = flat(read('public', 'guide.html'));
        for (const sentence of [
            HANDOFF_MAY_PRESELECT,
            HANDOFF_PRICE_IS_NOT_THE_ROW,
            HANDOFF_FINE_PRINT,
            PAY_NOTE_DIRECT,
            PAY_NOTE_FINAL,
            DESC_PRICE_LEDE,
            // The quote chapter's own three: the provenance chip, the
            // borrowed-id warning and the missing-tolerance line, so a copy
            // move in the app turns this page red rather than leaving a
            // second truth standing.
            QUOTE_MINTED_CHIP,
            QUOTE_NOT_MINTED_HERE,
            PAY_TOLERANCE_NONE,
            // The surcharge line, as the app prints it beside a quote
            // (2026-09-21), at the example percent the chapter uses.
            quoteSurchargeLine(5),
            // The two chapters of round 16 quote the app's own sentences: the
            // decorations' rule, the three doors' ledes, the workshop line.
            DECOR_LEDE,
            POSTER_LEDE,
            WINDOW_LEDE,
            SHARE_EMBED_LEDE,
            HOME_WORKSHOP_NEXT,
        ]) {
            expect(html, sentence).toContain(flat(sentence));
        }
        expect(html).toContain(flat(`Studio → ${STUDIO_CARD_ITEMS.replace('&', '&amp;')}`));
        expect(html).toContain(flat(`Studio → ${STUDIO_CARD_SHARE}`));
        expect(html).toContain(flat(`“${DESC_TITLE}”`));
        expect(html).toContain(flat(STUDIO_DESCRIBE_ROW.replace('&', '&amp;')));
    });

    it('quotes the dust floor and the rate window from the code, not from memory', () => {
        const html = flat(read('public', 'guide.html'));
        const dustXec = (Number(DUST_SATS) / 100).toFixed(2);
        expect(html).toContain(`${dustXec} XEC`);
        expect(PAY_RATE_MAX_AGE_MS).toBe(2 * 60_000);
        expect(html).toContain('older than two minutes');
        for (const name of ['Firma', 'fCHF', 'fEUR', 'XECX']) {
            expect(html).toContain(name);
        }
    });
});

/*
 * The tolerance is the seller's published byte. The page prints it and
 * never rules on whether a payment covered a quote — PLAN § D: "the
 * seller's stated tolerance informs, and the seller decides". A guide that
 * said a payment "counts as paid in full" in its own voice was this page
 * adjudicating, on the one sentence a dispute would quote.
 */
describe('the-guide-does-not-say-a-payment-counts-as-paid-in-full', () => {
    it('attributes the tolerance to the seller and leaves the verdict to them', () => {
        const html = flat(read('public', 'guide.html'));
        expect(html).not.toMatch(/a payment within it counts as paid in full/i);
        expect(html).toContain('the seller decides');
        expect(html).toContain('record says');
    });
});

/*
 * The rate a USD quote is converted through comes from one host the policy
 * allows and nothing else; the guide names it, read from the same policy
 * file the app ships, so a change of feed turns this page red.
 */
describe('the-guide-names-every-rate-source-the-csp-allows', () => {
    /**
     * Derived from the policy, not from memory: every non-chronik host in
     * `connect-src` is a price feed the money path may consult, and the guide
     * must name each one — a host added to the policy with the guide left
     * alone turns this red, where "contains CoinGecko" stayed green.
     */
    it('names each price feed the policy lets the page reach, and none it does not', () => {
        const headers = read('public', '_headers');
        const csp = headers.split('\n').find((line) => line.includes('Content-Security-Policy'))!;
        const connect = csp.split(';').find((part) => part.trim().startsWith('connect-src'))!;
        const names: Record<string, string> = {
            'https://api.coingecko.com': 'CoinGecko',
            'https://api.coinpaprika.com': 'CoinPaprika',
        };
        const feeds = connect
            .trim()
            .split(/\s+/)
            .slice(1)
            .filter((src) => src.startsWith('https://') && !src.includes('chronik'));
        // One since 2026-09-23: the second feed is paused (`SECOND_FEED`).
        expect(feeds.length).toBeGreaterThanOrEqual(1);
        const guide = flat(read('public', 'guide.html'));
        for (const host of feeds) {
            const name = names[host];
            expect(name, `a price feed this test has no name for: ${host}`).toBeDefined();
            expect(guide, host).toContain(name!);
        }
        // The other direction: a feed the page cannot reach is not one the
        // guide may say it consults — a paused check named here would be a
        // sentence about a request nobody makes.
        for (const [host, name] of Object.entries(names)) {
            if (!feeds.includes(host)) {
                expect(guide, `${name} is named but the policy does not allow ${host}`).not.toContain(name);
            }
        }
    });
});

/*
 * The third-party notices (`public/licenses.txt`, written by
 * `scripts/notices.mjs` and held to the bundle by `scripts/notices.test.mjs`)
 * are served, and a file nobody links is a file nobody reads: the guide's
 * foot carries the one anchor to it — same origin, no script, plain text.
 */
describe('the-guide-links-the-licences', () => {
    it('carries one anchor in its foot to the notices this origin serves', () => {
        const html = read('public', 'guide.html');
        const foot = html.match(/<footer class="foot">([\s\S]*?)<\/footer>/);
        expect(foot, 'the guide has a foot').not.toBeNull();
        const anchors = [...html.matchAll(/<a\b[^>]*\bhref="\/licenses\.txt"[^>]*>([\s\S]*?)<\/a>/g)];
        expect(anchors, 'exactly one link to the notices').toHaveLength(1);
        expect(foot![1]).toContain(anchors[0]![0]);
        expect(anchors[0]![0]).toContain('data-role="licenses-link"');
        expect(flat(anchors[0]![1]!).trim()).toBe('Open-source licences');
        // Where it points is a file this origin ships, and it is the notices.
        const notices = read('public', 'licenses.txt');
        expect(notices).toContain('third-party software and fonts');
        expect(notices).toContain('== Software under the MIT License ==');
    });
});

describe('the-guide-promises-nothing', () => {
    it('does not promise safety, a guarantee or a refund', () => {
        const html = read('public', 'guide.html');
        expect(html).not.toMatch(/guarantee|secure|refund|risk-free/i);
    });
});

describe('the-guide-figures-are-small-renders-captioned-as-examples', () => {
    /**
     * Two figures (round 16, Q5): renders of the app's own screens from the
     * showroom, as JPEG under 60 KB each so `public/` keeps room for the
     * fourth look's og card, and each captioned as an example — a picture is
     * pinned by nothing, so a drifted figure in it must never read as this
     * page's own number. Three pictures since 2026-09-21 (owner): phone-sized
     * viewport captures — the stall at its top and scrolled to its rows, and
     * the pay sheet cut to its card and controls — never the whole page in
     * one strip inside a phone frame.
     */
    it('ships three JPEGs under 60 KB, referenced with their size and captioned as examples', () => {
        const html = read('public', 'guide.html');
        for (const name of ['offers-a-390.jpg', 'offers-b-390.jpg', 'pay-390.jpg']) {
            const buf = readFileSync(join(ROOT, 'public', 'guide', name));
            expect(buf.subarray(0, 2).equals(Buffer.from([0xff, 0xd8])), `${name} is a JPEG`).toBe(true);
            expect(buf.byteLength, `${name} bytes`).toBeLessThanOrEqual(60 * 1024);
            expect(html).toContain(`src="/guide/${name}"`);
        }
        const captions = [...html.matchAll(/<figcaption>([\s\S]*?)<\/figcaption>/g)].map((m) => flat(m[1]!));
        expect(captions).toHaveLength(2);
        for (const caption of captions) {
            expect(caption).toMatch(/example/i);
        }
    });
});

describe('no-copy-promises-a-look-is-free-for-ever', () => {
    /**
     * Step 9a-2 (STEP-9-PLAN §6 and §13). The look copy never promises a look
     * is free, for ever, always or new: no badge, no announcement, no
     * condition a later release could break. Scoped to the look copy alone —
     * `HOME_DECK_CAP`, the guide's Looks & decorations chapter and the
     * README's looks bullet — and to whole words, case-blind, so "freedom" or
     * "newspaper" is no hit. The copy itself is not changed here: "Three
     * looks" becomes "Four looks" in 9b.
     */
    const WORDS = /\b(?:free|for\s+ever|forever|always|new)\b/gi;

    /** Every banned word in `text`, tags stripped and whitespace folded. */
    const promises = (text: string): string[] =>
        [...flat(text.replace(/<[^>]*>/g, ' ')).matchAll(WORDS)].map((match) => match[0].toLowerCase());

    const guideLooks = (html: string): string => {
        const start = html.indexOf('<section class="chapter" id="looks">');
        expect(start, 'the guide has a Looks chapter').toBeGreaterThan(-1);
        return html.slice(start, html.indexOf('</section>', start));
    };
    const readmeLooks = (md: string): string => {
        const start = md.search(/^- \*\*(?:Three|Four) looks\*\*/m);
        expect(start, 'the README has a looks bullet').toBeGreaterThan(-1);
        const rest = md.slice(start);
        const end = rest.search(/\n(?:\n|- )/);
        return end < 0 ? rest : rest.slice(0, end);
    };

    it('holds on the look copy as it stands', () => {
        const scoped: Array<[string, string]> = [
            ['HOME_DECK_CAP', HOME_DECK_CAP],
            ['/guide, Looks & decorations', guideLooks(read('public', 'guide.html'))],
            ['README, the looks bullet', readmeLooks(read('README.md'))],
        ];
        for (const [where, text] of scoped) {
            expect(text.length, `${where} was found`).toBeGreaterThan(40);
            expect(promises(text), where).toEqual([]);
        }
    });

    it('reads whole words, case-blind, and goes red on a plant', () => {
        for (const planted of [
            'Four looks, free to wear.',
            'FREE for every stall',
            'It will stay that way for ever.',
            'Forever yours',
            'Always on the rack',
            'A New look has landed',
        ]) {
            expect(promises(planted), planted).not.toEqual([]);
        }
        for (const clean of ['Freedom of choice', 'a newspaper', 'forevermore', 'alwaysafe', 'renewal']) {
            expect(promises(clean), clean).toEqual([]);
        }
        // A plant in the guide chapter and in the README bullet is found by the scoping.
        const html = read('public', 'guide.html').replace('Three looks ship', 'Three looks ship, free for ever,');
        expect(promises(guideLooks(html))).toEqual(['free', 'for ever']);
        const md = read('README.md').replace('- **Three looks**,', '- **Three looks**, always new,');
        expect(promises(readmeLooks(md))).toEqual(['always', 'new']);
        // And the scope stops at the chapter: a word elsewhere in the guide is not this rule's.
        expect(promises(guideLooks(read('public', 'guide.html').replace('<h2>Share &amp; print</h2>', '<h2>Share, always</h2>')))).toEqual([]);
    });
});
