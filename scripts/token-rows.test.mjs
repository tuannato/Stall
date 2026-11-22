import { strict as assert } from 'node:assert';
import { after, describe, it } from 'node:test';
import { readFileSync } from 'node:fs';
import { ROOT } from './harness-looks.mjs';
import { FIXTURE_LOOKS_DIR, SELECTION_ENV } from './looks-selection.mjs';
import { plantLooks, removePlants } from './private-looks-plant.mjs';
import { privateRowsFromLookText, privateRowsOfSelection, shippedRowsFromText } from './token-rows.mjs';

/**
 * `the-verify-script-reads-its-rows-offline` (8k): which rows
 * `scripts/verify-decor-tokens.mjs` will ask the chain about, shipped and
 * private, read with no network. The chain half is a command somebody runs
 * on purpose and has no test.
 */
describe('the-verify-script-reads-its-rows-offline', () => {
    after(() => removePlants());

    it('reads the shipped catalogue as it always did: twelve rows, each 64 hex', () => {
        const rows = shippedRowsFromText(readFileSync(new URL('../src/domain/attachments.ts', import.meta.url), 'utf8'));
        assert.equal(rows.length, 12);
        for (const row of rows) assert.match(row.tokenId, /^[0-9a-f]{64}$/);
    });

    it('reads no private row with no selection', async () => {
        assert.equal(await privateRowsOfSelection({ root: ROOT, env: {} }), undefined);
    });

    it('reads the tracked fixture at HEAD: the rows that name a token, moods then decorations', async () => {
        const read = await privateRowsOfSelection({
            root: ROOT,
            env: { [SELECTION_ENV.target]: 'preview', [SELECTION_ENV.dir]: FIXTURE_LOOKS_DIR },
        });
        assert.ok(read.rows.length >= 2);
        for (const row of read.rows) {
            assert.match(row.tokenId, /^[0-9a-f]{64}$/);
            assert.equal(typeof row.bit, 'number');
        }
    });

    it('reads the commit git holds, never the disk beside it', async () => {
        const plant = plantLooks();
        const before = await privateRowsOfSelection({ root: ROOT, env: plant.selection });
        const text = readFileSync(`${plant.dir}/fixture/look.json`, 'utf8');
        const edited = text.replace(/"tokenId":\s*"[0-9a-f]{64}"/, `"tokenId":"${'a'.repeat(64)}"`);
        assert.notEqual(edited, text);
        const { writeFileSync } = await import('node:fs');
        writeFileSync(`${plant.dir}/fixture/look.json`, edited);
        const after = await privateRowsOfSelection({ root: ROOT, env: plant.selection });
        assert.deepEqual(after.rows, before.rows);
    });

    it('refuses a token id that is not 64 lower-case hex, and text that is not JSON', () => {
        const look = { slug: 'x', cls: 't-x' };
        assert.throws(() => privateRowsFromLookText('{"moods":[{"bit":1,"tokenId":"abc"}]}', look), /not 64 lower-case hex/);
        assert.throws(() => privateRowsFromLookText('nope', look));
        assert.deepEqual(privateRowsFromLookText('{"decorations":[{"bit":0,"label":"A"}]}', look), []);
    });
});
