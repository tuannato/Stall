// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';

/**
 * A carried FREE private look (step 9a-2, STEP-9-PLAN §9, the critic's
 * P3-13). No look is free today (the tracked fixture at 0xfc is paid), so
 * this plants the id into `FREE_PRIVATE_LOOK_IDS` — the way
 * `src/domain/lookTable.private.test.ts` plants theme lists — over the
 * fixture's module, and holds that the harness paints it the way production
 * does: through a record (`recordTheme`), not the try-on.
 */
vi.mock('virtual:stall-private-looks', async () =>
    (await import('./fixturePrivateLooks')).fixturePrivateLooksModule(),
);
vi.mock('../src/domain/theme', async (original) => ({
    ...(await original<typeof import('../src/domain/theme')>()),
    FREE_PRIVATE_LOOK_IDS: Object.freeze([0xfc]),
    PAID_LOOK_IDS: Object.freeze([0x04]),
}));
const sheetStates = new Map<string, 'pending' | 'ready' | 'failed'>();
vi.mock('../src/ui/lookSheets', async (original) => ({
    ...(await original<typeof import('../src/ui/lookSheets')>()),
    askForLookSheet: vi.fn(),
    lookSheetState: vi.fn((url: string) => sheetStates.get(url)),
}));

const { renderStall } = await import('../src/ui/render');
const { harnessGateFaults, lookById, paintView, wornOf, HARNESS_LICENCE } = await import('./looks');
const { SCREENS, handlers } = await import('./fixtures');

const FIXTURE_ID = 0xfc;

afterEach(() => {
    sheetStates.clear();
    document.body.replaceChildren();
});

describe('a-free-carried-look-is-painted-by-the-record-road-too', () => {
    const base = SCREENS['offers']!;

    it('paints a free carried look from a record, with its sheet as the loader holds it, and never as a try-on', () => {
        const fixture = lookById(FIXTURE_ID);
        const worn = wornOf(fixture, 0xffff);
        const view = paintView(base, fixture, worn);
        expect(view.recordTheme, 'the record names the look').toBe(fixture.theme);
        expect(view.previewLook, 'and nothing is tried on').toBe(base.previewLook);
        expect(view.worn).toEqual(worn);
        expect(view.lookSheets?.get(FIXTURE_ID), 'a sheet the loader does not hold is pending').toBe('pending');
        sheetStates.set(fixture.sheetUrl!, 'ready');
        expect(paintView(base, fixture, worn).lookSheets?.get(FIXTURE_ID)).toBe('ready');
    });

    it('the renderer wears its class from the record once the sheet is ready, and holds it back before', () => {
        const fixture = lookById(FIXTURE_ID);
        const paint = (): string[] => {
            const root = document.createElement('div');
            document.body.append(root);
            renderStall(root, paintView(base, fixture, []), handlers);
            return [...root.querySelector('.stall:not(.deck-stall)')!.classList].filter((cls) => cls.startsWith('t-'));
        };
        expect(paint(), 'sheet pending: the stall keeps its own look').not.toContain('t-fixture-private');
        sheetStates.set(fixture.sheetUrl!, 'ready');
        expect(paint(), 'sheet ready: the record road paints it').toContain('t-fixture-private');
    });

    it('is licensed by no harness licence (free needs none) and the gate answers it as free', () => {
        expect([...HARNESS_LICENCE], 'no paid look is carried').toEqual([]);
        expect(harnessGateFaults()).toEqual([]);
    });

    it('a paid look keeps the try-on while a free one takes the record road, in the same page', () => {
        // Here the lists are mocked: PAID is [0x04] and FREE is [0xfc] (not the shipped lists).
        const fixture = lookById(FIXTURE_ID);
        const paid = paintView(base, { ...fixture, id: 0x04 }, []);
        expect(paid.previewLook, 'a paid id: the try-on').toEqual({ themeId: 0x04, attachmentFlags: 0 });
        expect(paid.recordTheme, 'and no record').toBe(base.recordTheme);
        const free = paintView(base, fixture, []);
        expect(free.previewLook, 'a free id: no try-on').toBe(base.previewLook);
        expect(free.recordTheme, 'a record').toBe(fixture.theme);
    });
});
