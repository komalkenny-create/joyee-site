import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { escapeHtml, listPostIds, loadPost, studioRoot, validatePost } from './lib/post.mjs';

const templatePath = path.join(studioRoot, 'templates', 'review.html');

export function buildPayload(post) {
  const category = post.rotation.cycle.find((entry) => entry.number === post.meta.cycleCategory);
  const sourceMap = new Map(post.sources.map((source) => [source.id, source]));
  const enrichedClaims = post.claims.map((claim) => {
    const source = sourceMap.get(claim.sourceId);
    const paragraph = source?.paragraphs.find((entry) => entry.n === claim.paragraph);
    return {
      ...claim,
      paragraphText: paragraph?.text ?? '',
      source: source
        ? {
            id: source.id,
            outlet: source.outlet,
            title: source.title,
            byline: source.byline,
            published: source.published,
            url: source.url,
            kind: source.kind ?? 'reported',
            editorialGate: source.editorialGate,
          }
        : null,
    };
  });
  return {
    post: {
      id: post.id,
      title: post.meta.title,
      excerpt: post.meta.excerpt,
      test: Boolean(post.meta.test),
      cycleCategory: post.meta.cycleCategory,
      site: post.meta.site,
    },
    categoryLabel: category?.label ?? '',
    mode: post.meta.reviewMode === 'cloud' ? 'cloud' : 'local',
    sourcesCount: new Set(post.claims.map((claim) => claim.sourceId)).size,
    article: post.article,
    claims: enrichedClaims,
    validation: validatePost(post),
    reviewState: post.reviewState,
    published: post.published,
    generatedAt: new Date().toISOString(),
  };
}

export function buildReview(post) {
  const payload = buildPayload(post);
  const template = fs.readFileSync(templatePath, 'utf8');
  const json = JSON.stringify(payload).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026');
  const html = template
    .replaceAll('{{PAGE_TITLE}}', escapeHtml(post.meta.title))
    .replace('{{POST_DATA}}', json);
  const out = path.join(post.dir, 'review.html');
  fs.writeFileSync(out, html, 'utf8');
  return { out, payload };
}

async function main() {
  const args = process.argv.slice(2);
  const ids = args.length ? args : listPostIds();
  for (const id of ids) {
    const post = loadPost(id);
    const { out, payload } = buildReview(post);
    console.log(`${id}: review.html (${payload.claims.length} claims, ${payload.sourcesCount} sources) -> ${out}`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main();
}
