import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { loadPost, validatePost, listPostIds } from './lib/post.mjs';

export function reportFor(post) {
  return {
    id: post.id,
    title: post.meta.title,
    category: post.meta.cycleCategory,
    generatedAt: new Date().toISOString(),
    ...validatePost(post),
  };
}

async function main() {
  const args = process.argv.slice(2);
  const ids = args.length ? args : listPostIds();
  let failed = false;

  for (const id of ids) {
    const post = loadPost(id);
    const report = reportFor(post);
    const out = path.join(post.dir, 'validation.json');
    fs.writeFileSync(out, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
    console.log(`\n${id}`);
    console.log(`  claims: ${report.stats.claims} | sources: ${report.stats.sources} | words: ${report.stats.wordCount}`);
    for (const error of report.errors) console.log(`  ERROR: ${error}`);
    for (const warning of report.warnings) console.log(`  WARN: ${warning}`);
    if (report.ok) console.log('  OK');
    else failed = true;
  }

  if (failed) process.exit(1);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main();
}
