/**
 * Authoring helper: split a multi-document YAML stream into content/<type-dir>/<id>.yaml.
 * Usage: tsx scripts/split-seed.ts <file.yaml> [...more]   (refuses to overwrite unless --force)
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseAllDocuments } from 'yaml';
import { TYPES, type EntityType } from '../src/lib/model';

const force = process.argv.includes('--force');
const files = process.argv.slice(2).filter((a) => a !== '--force');
const root = join(import.meta.dirname, '..');
let n = 0;
for (const f of files) {
  for (const doc of parseAllDocuments(readFileSync(f, 'utf8'))) {
    const d = doc.toJS() as { id?: string; type?: EntityType } | null;
    if (!d) continue;
    if (!d.id || !d.type || !TYPES[d.type]) throw new Error(`${f}: record without valid id/type: ${JSON.stringify(d).slice(0, 80)}`);
    const dir = join(root, 'content', TYPES[d.type].dir);
    mkdirSync(dir, { recursive: true });
    const out = join(dir, `${d.id}.yaml`);
    if (existsSync(out) && !force) throw new Error(`${out} exists (use --force)`);
    writeFileSync(out, doc.toString({ lineWidth: 0 }));
    n++;
  }
}
console.log(`wrote ${n} records`);
