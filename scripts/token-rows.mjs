/**
 * The rows `scripts/verify-decor-tokens.mjs` asks the chain about, read
 * offline: the shipped catalogue's (text of `src/domain/attachments.ts`) and,
 * when a private-look selection is named, that selection's — every mood and
 * decoration row of an included look that carries a `tokenId`, read from
 * git at the selection's commit exactly as the build reads it
 * (`selectedIndex`, `gitTextAt`), never from the disk beside it.
 *
 * No network here. A label is read and returned, and printed only by the
 * command at run time; nothing about a look's design is written in this file.
 */
import { resolve } from 'node:path';
import { selectionFromEnv } from './looks-selection.mjs';
import { gitTextAt, publicLookFacts } from './private-looks.mjs';
import { includedEntries, selectedIndex } from './private-looks-build.mjs';

/**
 * The shipped rows with a token, in table order: `{ tokenId, label }`. A
 * row's label is the first one after its token and before the next token —
 * never a fixed window: a long comment between the two (the Grid horizon
 * row's) put its label out of a 400-character window, and the script
 * skipped that row, saying "11 rows" over twelve.
 */
export function shippedRowsFromText(tableText) {
    return [...tableText.matchAll(/tokenId: '([0-9a-f]{64})',(?:(?!tokenId: ')[\s\S])*?label: '([^']+)'/g)].map((m) => ({ tokenId: m[1], label: m[2] }));
}

const TOKEN_ID = /^[0-9a-f]{64}$/;

/** The rows of one `look.json` text that name a token: moods, then decorations. Throws on text that is not JSON. */
export function privateRowsFromLookText(text, look) {
    const json = JSON.parse(text);
    const rows = [...(json.moods ?? []), ...(json.decorations ?? [])];
    return rows
        .filter((row) => row.tokenId !== undefined)
        .map((row) => {
            if (typeof row.tokenId !== 'string' || !TOKEN_ID.test(row.tokenId)) {
                throw new Error(`private looks: ${look.slug} bit ${row.bit} names a token id that is not 64 lower-case hex`);
            }
            return { tokenId: row.tokenId, label: String(row.label ?? '?').replaceAll(' ', ' '), bit: row.bit, look: look.cls };
        });
}

/**
 * The selection `env` names, read at its commit: `{ commit, rows }`, or
 * `undefined` with none. Every included look's `look.json` comes from git.
 */
export async function privateRowsOfSelection({ root, env = process.env, facts, git, gitEnv = process.env } = {}) {
    const selection = selectionFromEnv(env);
    if (selection === undefined) {
        return undefined;
    }
    const known = facts ?? (await publicLookFacts());
    const { commit, read, index } = selectedIndex({ root, selection, facts: known, git, env: gitEnv });
    const rows = [];
    for (const entry of includedEntries(index, selection.target, known)) {
        rows.push(...privateRowsFromLookText(gitTextAt({ ...read, path: `${entry.slug}/look.json` }), entry));
    }
    return { commit, dir: resolve(root, selection.dir), rows };
}
