/**
 * Has a new build been deployed? (step 9a-2; STEP-9-PLAN §5 and §13)
 *
 * Asked only by the screens nobody reloads: the shop window and the stream
 * overlay (`app.ts`, `BUILD_CHECK_BEATS`). It fetches the document at `/`
 * with `cache: 'no-store'` and reads every `/assets/` reference in it — the
 * module script and the stylesheet(s), so a deploy that changes only CSS is a
 * new build too. **It says "reload" only when all of these hold:**
 * - a 200 answer names a set of `/assets/` references other than the first
 *   answer's (the baseline);
 * - **the same new set is seen on two checks in a row**, about ten minutes
 *   apart, so a bad deploy that is rolled back is never followed (a check
 *   that sees the old set again forgets the candidate);
 * - **each new reference was fetched first** and answered 200 with the right
 *   content type (JavaScript for a script or a module preload, CSS for a
 *   stylesheet): a reload never lands on assets the edge cannot serve, and
 *   the fetch warms the immutable cache.
 *
 * A network error, a non-200, a page it cannot read, a failed prefetch: "no
 * news", and nothing changes — an origin we cannot reach never swaps a
 * self-healing paint for the browser's error page. **No storage of any
 * kind, and it cannot loop**: after the reload the running set is the new
 * one. The candidate lives in the closure of one running page.
 *
 * Pure but for the fetch it is handed; no `document` here (`src/net/` never
 * touches it). The running set is the first read of `/` itself (below).
 */

/** A deadline on each request: an unattended screen must not wait on one for ever. */
export const BUILD_CHECK_TIMEOUT_MS = 30_000;

type Fetch = (input: string, init?: RequestInit) => Promise<Response>;

/**
 * Every `/assets/` reference a document names in a `<script src>` or a
 * `<link rel="stylesheet|modulepreload" href>`: sorted, de-duplicated, the
 * query and fragment dropped. Comments are stripped first. Not a DOM parse:
 * it reads the text the network answered, and nothing else.
 */
export function assetRefs(html: string): readonly string[] {
    const found = new Set<string>();
    const text = html.replace(/<!--[\s\S]*?-->/g, '');
    for (const tag of text.match(/<(?:script|link)\b[^>]*>/gi) ?? []) {
        const isScript = /^<script/i.test(tag);
        const attr = (name: string): string | undefined => new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i').exec(tag)?.slice(1).find((v) => v !== undefined);
        const target = isScript ? attr('src') : attr('href');
        if (target === undefined || !target.startsWith('/assets/')) {
            continue;
        }
        if (!isScript && !/^(?:stylesheet|modulepreload)$/i.test(attr('rel') ?? '')) {
            continue;
        }
        found.add(target.split(/[?#]/)[0]!);
    }
    return [...found].sort();
}

const key = (refs: readonly string[]): string => refs.join('\n');

/** The content type a reference must answer with, by its extension; undefined for one we cannot judge. */
function wantedType(ref: string): RegExp | undefined {
    if (/\.m?js$/i.test(ref)) {
        return /(?:java|ecma)script/i;
    }
    if (/\.css$/i.test(ref)) {
        return /^text\/css/i;
    }
    return undefined;
}

/**
 * One request under a deadline of our own: an AbortController and a timer,
 * never `AbortSignal.timeout`, which an older browser (an old TV) lacks —
 * there one hung request would leave the page checking for ever.
 */
async function bounded(fetchFn: Fetch, url: string, init: RequestInit): Promise<Response> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), BUILD_CHECK_TIMEOUT_MS);
    try {
        return await fetchFn(url, { ...init, signal: controller.signal });
    } finally {
        clearTimeout(timer);
    }
}

async function prefetched(fetchFn: Fetch, ref: string): Promise<boolean> {
    const want = wantedType(ref);
    if (want === undefined) {
        return false;
    }
    const res = await bounded(fetchFn, ref, {});
    if (res.status !== 200 || !want.test(res.headers.get('content-type') ?? '')) {
        return false;
    }
    // Read to the end: the cache holds the file only once it has all arrived.
    await res.arrayBuffer();
    return true;
}

export type BuildCheck = {
    /** One check: `reload` only on the conditions above, else `wait`. Never throws. */
    check(): Promise<'reload' | 'wait'>;
};

/**
 * `fetchFn` defaults to the page's own `fetch`. **The baseline is the first
 * network read of `/`, never the page's own DOM** (the critic's P3-6): a
 * script rewriting tags in the document (an edge transform, a kiosk
 * extension) would make every later read a "new build" and reload the screen
 * for ever. Both sides of the comparison are then the wire's. Until a read
 * has answered there is no baseline and no reload.
 */
export function createBuildCheck(fetchFn: Fetch = (input, init) => fetch(input, init)): BuildCheck {
    /** The set the first answer named. */
    let baseline: string | undefined;
    let baselineRefs: readonly string[] = [];
    /** The set that differed from the baseline on the last check, if any. */
    let candidate: string | undefined;
    return {
        async check() {
            try {
                const res = await bounded(fetchFn, '/', { cache: 'no-store' });
                if (res.status !== 200) {
                    return 'wait';
                }
                const seen = assetRefs(await res.text());
                if (seen.length === 0) {
                    return 'wait';
                }
                if (baseline === undefined) {
                    baseline = key(seen);
                    baselineRefs = seen;
                    return 'wait';
                }
                if (key(seen) === baseline) {
                    // The old set again: a rollback, or nothing new. Forget any candidate.
                    candidate = undefined;
                    return 'wait';
                }
                if (candidate !== key(seen)) {
                    candidate = key(seen);
                    return 'wait';
                }
                for (const ref of seen.filter((r) => !baselineRefs.includes(r))) {
                    if (!(await prefetched(fetchFn, ref))) {
                        return 'wait';
                    }
                }
                return 'reload';
            } catch {
                return 'wait';
            }
        },
    };
}
