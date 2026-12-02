/**
 * content/**\/*.yaml → Zod validation → graph build → exports.
 * Fails (exit 1) on any validation or referential-integrity error (spec §2.3).
 *
 * Outputs:
 *   src/generated/hub.json        full records + edges + routes (imported by pages)
 *   public/data/graph.json        nodes + edges for the explorer and API
 *   public/data/hub.jsonld, hub.ttl, <type>.csv
 *   public/llms.txt
 */
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { parse } from 'yaml';
import { SITE_NAME, SITE_TAGLINE, SITE_URL, VOCAB_NS } from '../site.config';
import { buildGraph, parseRecords } from '../src/lib/graph';
import { csvByType, jsonLd, llmsTxt, slimGraph, turtle } from '../src/lib/exports';

const root = join(import.meta.dirname, '..');
const contentDir = join(root, 'content');

function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((d) =>
    d.isDirectory() ? walk(join(dir, d.name)) : /\.ya?ml$/.test(d.name) ? [join(dir, d.name)] : [],
  );
}

const raw = walk(contentDir).map((file) => {
  const rel = relative(root, file);
  try {
    return { file: rel, data: parse(readFileSync(file, 'utf8')) };
  } catch (err) {
    return { file: rel, data: { __yamlError: String(err) } };
  }
});

const parsed = parseRecords(raw);
const built = buildGraph(parsed.entities);
const errors = [...parsed.errors, ...built.errors];

if (errors.length) {
  console.error(`\n✖ Content validation failed with ${errors.length} error(s):\n`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}

const data = { entities: built.entities, edges: built.edges, routes: built.routes };

const gen = join(root, 'src/generated');
const pub = join(root, 'public/data');
rmSync(pub, { recursive: true, force: true });
mkdirSync(gen, { recursive: true });
mkdirSync(pub, { recursive: true });

writeFileSync(join(gen, 'hub.json'), JSON.stringify(data));
writeFileSync(join(pub, 'graph.json'), JSON.stringify(slimGraph(data)));
writeFileSync(join(pub, 'hub.jsonld'), JSON.stringify(jsonLd(data, SITE_URL, VOCAB_NS), null, 1));
writeFileSync(join(pub, 'hub.ttl'), turtle(data, SITE_URL, VOCAB_NS));
const csvs = csvByType(data, SITE_URL);
for (const [name, csv] of Object.entries(csvs)) writeFileSync(join(pub, `${name}.csv`), csv);
writeFileSync(join(root, 'public/llms.txt'), llmsTxt(data, SITE_NAME, SITE_URL, SITE_TAGLINE, Object.keys(csvs)));

const verified = data.entities.filter((e) => e.verification === 'verified').length;
console.log(
  `✔ Graph built: ${data.entities.length} entities, ${data.edges.length} edges ` +
    `(${verified} verified, ${data.entities.length - verified} need verification).`,
);
