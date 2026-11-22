/**
 * Has a new build been deployed? (step 9a-2; STEP-9-PLAN §5 and §13)
 *
 * Asked only by the screens nobody reloads: the shop window and the stream
 * overlay (`app.ts`, `BUILD_CHECK_BEATS`). It fetches the document at `/`
 * with `cache: 'no-store'` and reads every `/assets/` reference in it — the
 * module script and the stylesheet(s), so a deploy that changes only CSS is a
 * new build too. **It says "reload" only when all of these hold:**
 * - a 200 answer names a set of `/assets/` references other than the running
 *   document's;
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
 * touches it): the caller reads the running document's text once at boot.
 */

/** A deadline on each request: an unattended screen must not wait on one for ever. */
export const BUILD_CHECK_TIMEOUT_MS = 30_000;

type Fetch = (input: string, init?: RequestInit) => Promise<Response>;

/**
 * Every `/assets/` reference a document names in a `<script src>` or a
 * `<link rel="stylesheet|modulepreload" href>`: sorted, de-duplicated, the
 * query and fragment dropped. Comments are stripped first. Not a DOM parse:
 * the running document is read once at boot as text, and a look's own sheet
 * link appended later never enters it.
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

async function bounded(fetchFn: Fetch, url: string, init: RequestInit): Promise<Response> {
    const signal = typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function' ? AbortSignal.timeout(BUILD_CHECK_TIMEOUT_MS) : undefined;
    return fetchFn(url, signal === undefined ? init : { ...init, signal });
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

/** `runningHtml` is the document this page booted from; `fetchFn` defaults to the page's own `fetch`. */
export function createBuildCheck(runningHtml: string, fetchFn: Fetch = (input, init) => fetch(input, init)): BuildCheck {
    const running = assetRefs(runningHtml);
    const runningKey = key(running);
    /** The new set seen on the last informative check, if any. */
    let candidate: string | undefined;
    return {
        async check() {
            // A document naming no hashed asset (a dev server, a bare page) has nothing to compare.
            if (running.length === 0) {
                return 'wait';
            }
            try {
                const res = await bounded(fetchFn, '/', { cache: 'no-store' });
                if (res.status !== 200) {
                    return 'wait';
                }
                const seen = assetRefs(await res.text());
                if (seen.length === 0) {
                    return 'wait';
                }
                if (key(seen) === runningKey) {
                    // The old set again: a rollback, or nothing new. Forget any candidate.
                    candidate = undefined;
                    return 'wait';
                }
                if (candidate !== key(seen)) {
                    candidate = key(seen);
                    return 'wait';
                }
                for (const ref of seen.filter((r) => !running.includes(r))) {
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
