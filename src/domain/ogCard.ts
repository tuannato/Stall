/**
 * The one card table (step 9a-2; STEP-9-PLAN §4). `ogImageFor` (the edge,
 * `functions/lib/unfurl.ts`) and `embedImagePath` (`src/domain/embed.ts`)
 * both answer through `cardPathFor`, so the unfurl and the Studio's embed
 * cannot name two pictures for one look.
 *
 * **An id maps to its own card only when it is both free and released**
 * (`FREE_PRIVATE_LOOK_IDS` and `RELEASED_LOOK_IDS`): a paid look paints the
 * default on a stall that holds no licence for it, so advertising its card
 * there would show a look the page does not wear. Keyed this way the table
 * fails closed the day a look turns paid. Every other id keeps the shipped
 * mapping (Neo, Rural, and Modern for everything else, as `decodeTheme`
 * falls back). With both lists empty, as they are, nothing maps differently.
 *
 * The path is `/og/look-<id as two lower-case hex digits>.png`, the one
 * `scripts/og-card.mjs` (`ogCardPath`) builds the file at; the dist check
 * holds the two together. **A permanent URL**: once released, it sits in
 * every widget a seller pastes.
 *
 * Pure, imports only the public id lists (`theme.ts` imports nothing), so
 * the edge reaches nothing private through it
 * (`the-edge-closure-reaches-nothing-private-and-no-wasm-barrel`).
 */
import { FREE_PRIVATE_LOOK_IDS, RELEASED_LOOK_IDS } from './theme';

/** The two lists the table is keyed on; a seam so a test can plant them. */
export type CardLists = {
    readonly free: readonly number[];
    readonly released: readonly number[];
};

/** The lists as the build ships them. */
export const LIVE_CARD_LISTS: CardLists = Object.freeze({ free: FREE_PRIVATE_LOOK_IDS, released: RELEASED_LOOK_IDS });

/** A look's own card file path (no leading slash), as the build emits it. */
export function lookCardFile(themeId: number): string {
    return `og/look-${themeId.toString(16).padStart(2, '0')}.png`;
}

/** The card for a look id; the shipped three keep their stills. */
export function cardPathFor(themeId: number, lists: CardLists = LIVE_CARD_LISTS): string {
    if (themeId === 0x02) {
        return '/og/stall-neo.png';
    }
    if (themeId === 0x03) {
        return '/og/stall-rural.png';
    }
    if (Number.isInteger(themeId) && themeId > 0x03 && themeId <= 0xff && lists.free.includes(themeId) && lists.released.includes(themeId)) {
        return `/${lookCardFile(themeId)}`;
    }
    return '/og/stall-modern.png';
}
