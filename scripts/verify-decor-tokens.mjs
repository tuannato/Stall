/**
 * Read the shipped decoration catalogue against live chronik — and, when a
 * private-look selection is named, that selection's rows too.
 *
 * A row's `tokenId` is pasted in by hand from a wallet after a mint, and the
 * table's own tests can only prove it is 64 hex and unique — every wrong id is
 * 64 hex too. This asks the chain what each one actually is: the genesis
 * exists, what it is called, how much was minted, and whether a mint baton is
 * still live (nothing on a screen may call a decoration scarce while one is).
 *
 * **Private rows** (a selection: `STALL_LOOKS_TARGET`, `STALL_LOOKS_DIR`,
 * optional `STALL_LOOKS_COMMIT`): every row of an included look that names a
 * `tokenId` is read from git at the selection's commit (`token-rows.mjs`, the
 * build's own reader) and printed under its own heading. Each is held to the
 * shape a mint gives: ALP standard, decimals 0, supply above zero, and the
 * same `authPubkey` as the shipped rows. A difference is said and counted.
 *
 * The table and the host list are read as TEXT, not imported: `src/domain`
 * uses extensionless specifiers that Node's type stripping will not resolve,
 * and a verification tool that needs a bundler is a tool nobody runs.
 *
 * Read-only, and network, so it is a command somebody runs on purpose rather
 * than part of `pnpm test`:
 *
 *   node scripts/verify-decor-tokens.mjs
 *   STALL_LOOKS_TARGET=preview STALL_LOOKS_DIR=~/stall-private/looks-ink-wash \
 *     STALL_LOOKS_COMMIT=<40 hex> node scripts/verify-decor-tokens.mjs
 */
import { readFileSync } from 'node:fs';
import { ChronikClient } from 'chronik-client';
import { privateRowsOfSelection, shippedRowsFromText } from './token-rows.mjs';
import { runAsScript } from './run-as-script.mjs';

const root = new URL('..', import.meta.url).pathname;
const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');

async function main() {
    const hosts = [...read('../src/net/hosts.ts').matchAll(/'(https:\/\/chronik[^']+)'/g)].map((m) => m[1]);
    const rows = shippedRowsFromText(read('../src/domain/attachments.ts'));
    const priv = await privateRowsOfSelection({ root });

    console.log(`hosts: ${hosts.join(', ')}`);
    console.log(`catalogue: ${rows.length} rows with a token\n`);
    const chronik = new ChronikClient(hosts);
    let bad = 0;
    const shippedAuth = new Set();

    async function look(row) {
        const meta = await chronik.token(row.tokenId);
        const gi = meta.genesisInfo ?? {};
        const tx = await chronik.tx(row.tokenId);
        const batons = tx.outputs.filter((o) => o.token?.isMintBaton === true).length;
        const supply = tx.outputs
            .filter((o) => o.token?.isMintBaton === false && o.token?.atoms !== undefined)
            .reduce((a, o) => a + BigInt(o.token.atoms), 0n);
        const line =
            `${row.label.padEnd(14)} "${gi.tokenName ?? '?'}" / ${gi.tokenTicker ?? '?'}  ` +
            `${meta.tokenType?.protocol ?? '?'} ${meta.tokenType?.type ?? ''}  ` +
            `decimals=${gi.decimals ?? '?'} supply=${supply} batons=${batons}` +
            `${gi.authPubkey ? ' auth=' + gi.authPubkey.slice(0, 10) + '…' : ''}`;
        return { meta, gi, batons, supply, line };
    }

    for (const row of rows) {
        try {
            const r = await look(row);
            if (r.gi.authPubkey) shippedAuth.add(r.gi.authPubkey);
            console.log(r.line);
        } catch (err) {
            bad += 1;
            console.log(`${row.label.padEnd(14)} READ FAILED ${row.tokenId}: ${err instanceof Error ? err.message : err}`);
        }
    }

    if (priv !== undefined) {
        console.log(`\nprivate rows: ${priv.rows.length} with a token (selection at ${priv.commit.slice(0, 12)}; shipped authPubkey set: ${shippedAuth.size})\n`);
        for (const row of priv.rows) {
            try {
                const r = await look(row);
                const notes = [];
                if (r.meta.tokenType?.protocol !== 'ALP' || r.meta.tokenType?.type !== 'ALP_TOKEN_TYPE_STANDARD') notes.push('not ALP standard');
                if (r.gi.decimals !== 0) notes.push('decimals is not 0');
                if (r.supply <= 0n) notes.push('no supply');
                if (!r.gi.authPubkey || !shippedAuth.has(r.gi.authPubkey)) notes.push('authPubkey DIFFERS from the shipped rows');
                if (notes.length > 0) bad += 1;
                console.log(`bit ${String(row.bit).padEnd(2)} ${r.line}${notes.length > 0 ? '  <-- ' + notes.join('; ') : '  ok'}`);
            } catch (err) {
                bad += 1;
                console.log(`bit ${String(row.bit).padEnd(2)} ${row.label.padEnd(14)} READ FAILED ${row.tokenId}: ${err instanceof Error ? err.message : err}`);
            }
        }
    }
    console.log(bad === 0 ? '\nevery row read back' : `\n${bad} row(s) need a look`);
}

if (runAsScript(import.meta.url)) {
    await main();
}
