/**
 * Has a new build been deployed? (step 9a-2; STEP-9-PLAN §5 and §13)
 *
 * Asked only by the screens nobody reloads: the shop window and the stream
 * overlay (`app.ts`, `BUILD_CHECK_BEATS`). **The running build is the entry
 * script this page was loaded from** (`import.meta.url` of the entry module,
 * handed in by `app.ts`): no DOM read and no baseline read, so a deploy that
 * lands before the first check, or a first read that fails, cannot pin the
 * screen to the build it already runs. A running URL not under `/assets/`
 * (vitest, a dev server) means there is no build to follow: nothing is asked.
 *
 * A check fetches the document at `/` with `cache: 'no-store'` and reads its
 * entry script. **It says "reload" only when all of these hold:**
 * - a 200 answer names an entry script other than the running one;
 * - **the same new entry script is seen on two checks in a row**, about ten
 *   minutes apart, so a bad deploy that is rolled back is never followed (a
 *   check that sees the running script again forgets the candidate);
 * - **every `/assets/` file the new document names was fetched first** and
 *   answered 200 with the right content type (JavaScript or CSS): a reload
 *   never lands on assets the edge cannot serve, and the fetch warms the
 *   immutable cache.
 *
 * A network error, a non-200, a page it cannot read, a failed prefetch: "no
 * news", and nothing changes. **Each request's deadline covers its body**: a
 * response that stalls after its headers is aborted too. No storage of any
 * kind, and it cannot loop: after the reload the running script is the new
 * one.
 *
 * Pure but for the fetch it is handed; no `document` here.
 */

/** A deadline on each request, body included: an unattended screen must not wait on one for ever. */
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

/** The entry module's own script: the first `<script src>` under `/assets/`, or undefined. */
export function entryScript(html: string): string | undefined {
    const text = html.replace(/<!--[\s\S]*?-->/g, '');
    for (const tag of text.match(/<script\b[^>]*>/gi) ?? []) {
        const src = /\ssrc\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i.exec(tag)?.slice(1).find((v) => v !== undefined);
        if (src !== undefined && src.startsWith('/assets/')) {
            return src.split(/[?#]/)[0];
        }
    }
    return undefined;
}

/** The path of the running entry script when it is a built one (under `/assets/`), else undefined. */
export function runningEntry(moduleUrl: string): string | undefined {
    try {
        const path = new URL(moduleUrl, 'http://localhost').pathname;
        return path.startsWith('/assets/') ? path : undefined;
    } catch {
        return undefined;
    }
}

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
 * One request and the reading of its body under one deadline of our own: an
 * AbortController and a timer, never `AbortSignal.timeout` (an older browser,
 * an old TV, lacks it). The timer stays armed until `read` has the body and
 * is cleared after: a body that stalls after its headers is aborted, where
 * clearing at the headers left `buildChecking` set for the page's life.
 */
async function bounded<T>(fetchFn: Fetch, url: string, init: RequestInit, read: (res: Response) => Promise<T | undefined>): Promise<T | undefined> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), BUILD_CHECK_TIMEOUT_MS);
    try {
        return await read(await fetchFn(url, { ...init, signal: controller.signal }));
    } finally {
        clearTimeout(timer);
    }
}

async function prefetched(fetchFn: Fetch, ref: string): Promise<boolean> {
    const want = wantedType(ref);
    if (want === undefined) {
        return false;
    }
    return (
        (await bounded(fetchFn, ref, {}, async (res) => {
            if (res.status !== 200 || !want.test(res.headers.get('content-type') ?? '')) {
                return false;
            }
            // Read to the end: the cache holds the file only once it has all arrived.
            await res.arrayBuffer();
            return true;
        })) === true
    );
}

export type BuildCheck = {
    /** One check: `reload` only on the conditions above, else `wait`. Never throws. */
    check(): Promise<'reload' | 'wait'>;
};

/** `running` is the entry script's path (`runningEntry`); with none, no check asks anything. */
export function createBuildCheck(running: string | undefined, fetchFn: Fetch = (input, init) => fetch(input, init)): BuildCheck {
    /** The entry script a check saw last that is not the running one. */
    let candidate: string | undefined;
    return {
        async check() {
            if (running === undefined) {
                return 'wait';
            }
            try {
                const html = await bounded(fetchFn, '/', { cache: 'no-store' }, async (res) => (res.status === 200 ? await res.text() : undefined));
                if (html === undefined) {
                    return 'wait';
                }
                const entry = entryScript(html);
                if (entry === undefined) {
                    return 'wait';
                }
                if (entry === running) {
                    // The running build again: a rollback, or nothing new. Forget any candidate.
                    candidate = undefined;
                    return 'wait';
                }
                if (candidate !== entry) {
                    candidate = entry;
                    return 'wait';
                }
                for (const ref of assetRefs(html)) {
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
