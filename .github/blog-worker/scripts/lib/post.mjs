import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const studioRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const postsRoot = path.join(studioRoot, 'posts');

export function listPostIds() {
  if (!fs.existsSync(postsRoot)) return [];
  return fs
    .readdirSync(postsRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .filter((id) => fs.existsSync(path.join(postsRoot, id, 'meta.json')))
    .sort()
    .reverse();
}

export function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

export function loadPost(id) {
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(id)) throw new Error(`Invalid post id: ${id}`);
  const dir = path.resolve(postsRoot, id);
  if (!dir.startsWith(path.resolve(postsRoot) + path.sep)) throw new Error(`Invalid post id: ${id}`);
  if (!fs.existsSync(dir)) throw new Error(`Post not found: ${id}`);
  const meta = readJson(path.join(dir, 'meta.json'));
  const article = readJson(path.join(dir, 'article.json'));
  const claimsDoc = readJson(path.join(dir, 'claims.json'));
  const sourcesDoc = readJson(path.join(dir, 'sources.json'));
  const policy = readJson(path.join(studioRoot, 'config', 'source-policy.json'));
  const rotation = readJson(path.join(studioRoot, 'config', 'rotation.json'));
  const reviewStatePath = path.join(dir, 'review-state.json');
  const reviewState = fs.existsSync(reviewStatePath) ? readJson(reviewStatePath) : null;
  const publishedPath = path.join(dir, 'published.json');
  const published = fs.existsSync(publishedPath) ? readJson(publishedPath) : null;
  return {
    id,
    dir,
    meta,
    article,
    claims: claimsDoc.claims ?? claimsDoc,
    sources: sourcesDoc.sources ?? sourcesDoc,
    policy,
    rotation,
    reviewState,
    published,
  };
}

function sentenceCandidates(text) {
  return (text.match(/[^.!?]+[.!?]+(?:\s|$)/g) ?? [])
    .map((sentence) => sentence.trim())
    .filter(Boolean);
}

export function validatePost(post) {
  const errors = [];
  const warnings = [];
  const { meta, article, claims, sources, policy } = post;

  for (const field of ['id', 'cycleCategory', 'title', 'excerpt']) {
    if (meta[field] === undefined || meta[field] === null || meta[field] === '') {
      errors.push(`meta.${field} is required`);
    }
  }

  const site = meta.site ?? {};
  for (const field of ['blogId', 'image', 'imageAlt', 'category', 'author', 'publishedDate', 'displayDate', 'cardDate']) {
    if (!site[field]) errors.push(`meta.site.${field} is required`);
  }

  const sourceMap = new Map(sources.map((source) => [source.id, source]));
  const claimMap = new Map(claims.map((claim) => [claim.id, claim]));
  if (sourceMap.size !== sources.length) errors.push('Duplicate source id');
  if (claimMap.size !== claims.length) errors.push('Duplicate claim id');

  if (sources.length < policy.min_sources) {
    errors.push(`Only ${sources.length} source(s); policy requires at least ${policy.min_sources}`);
  }

  for (const source of sources) {
    if (!/^https?:\/\//.test(source.url ?? '')) errors.push(`${source.id}: source URL is required`);
    if (!source.outlet || !source.title || !source.published) {
      errors.push(`${source.id}: outlet, title and published date are required`);
    }
    if (!source.editorialGate) errors.push(`${source.id}: editorialGate is required`);
    const allowed = policy.allowlist.find((entry) => {
      try {
        return new URL(source.url).hostname.replace(/^www\./, '') === entry.domain;
      } catch {
        return false;
      }
    });
    if (!allowed) errors.push(`${source.id}: domain is not on the editorial allowlist`);
    const categorySlug = post.rotation.cycle.find((entry) => entry.number === meta.cycleCategory)?.slug;
    if (allowed && categorySlug && !allowed.scopes.includes(categorySlug)) {
      errors.push(`${source.id}: ${allowed.domain} is not approved for the ${categorySlug} category`);
    }
    if (!Array.isArray(source.paragraphs) || source.paragraphs.length === 0) {
      errors.push(`${source.id}: saved source paragraphs are missing`);
    }
  }

  const used = new Map();
  let claimCount = 0;
  const factLikeUnmarked = [];

  for (let blockIndex = 0; blockIndex < article.blocks.length; blockIndex += 1) {
    const block = article.blocks[blockIndex];
    if (block.type === 'p') {
      for (const segment of block.segments ?? []) {
        if (segment.claim) {
          claimCount += 1;
          used.set(segment.claim, (used.get(segment.claim) ?? 0) + 1);
          const claim = claimMap.get(segment.claim);
          if (!claim) {
            errors.push(`Unknown claim ${segment.claim} in paragraph ${blockIndex + 1}`);
          } else if (claim.draftText !== segment.text) {
            errors.push(`${segment.claim}: draftText does not match the annotated segment exactly`);
          }
        } else if (segment.text) {
          for (const sentence of sentenceCandidates(segment.text)) {
            if (/[$€£¥]|\d+(?:\.\d+)?\s*%|\b(?:19|20)\d{2}\b/.test(sentence)) {
              factLikeUnmarked.push(sentence);
            }
          }
        }
      }
    } else if (block.type === 'ul') {
      for (const item of block.items ?? []) {
        const text = typeof item === 'string' ? item : item.text;
        for (const sentence of sentenceCandidates(text ?? '')) {
          if (/[$€£¥]|\d+(?:\.\d+)?\s*%|\b(?:19|20)\d{2}\b/.test(sentence)) {
            factLikeUnmarked.push(sentence);
          }
        }
      }
    } else if (!block.text) {
      errors.push(`Block ${blockIndex + 1} (${block.type}) has no text`);
    }
  }

  for (const claim of claims) {
    if (!claim.draftText) errors.push(`${claim.id}: draftText missing`);
    if ((used.get(claim.id) ?? 0) !== 1) {
      errors.push(`${claim.id}: must be used exactly once in the article; found ${used.get(claim.id) ?? 0}`);
    }
    const source = sourceMap.get(claim.sourceId);
    if (!source) {
      errors.push(`${claim.id}: unknown sourceId ${claim.sourceId}`);
      continue;
    }
    const paragraph = source.paragraphs.find((entry) => entry.n === claim.paragraph);
    if (!paragraph) {
      errors.push(`${claim.id}: ${source.id} paragraph ${claim.paragraph} was not saved`);
      continue;
    }
    if (!claim.quote) {
      errors.push(`${claim.id}: quote is required`);
    } else if (!paragraph.text.includes(claim.quote)) {
      errors.push(`${claim.id}: quote is not a verbatim substring of ${source.id} paragraph ${claim.paragraph}`);
    }
    if (!claim.evidenceType) warnings.push(`${claim.id}: evidenceType is not set`);
    if (!claim.note) warnings.push(`${claim.id}: short reviewer note is not set`);
  }

  for (const claimId of claimMap.keys()) {
    if (!used.has(claimId)) errors.push(`${claimId}: claim exists but is not used in the draft`);
  }

  if (factLikeUnmarked.length) {
    warnings.push(
      `Non-annotated text contains number/date/currency candidates that may need a claim tag:\n- ${factLikeUnmarked.join('\n- ')}`,
    );
  }

  const category = post.rotation.cycle.find((entry) => entry.number === meta.cycleCategory);
  if (!category) errors.push(`Unknown cycle category ${meta.cycleCategory}`);

  return {
    ok: errors.length === 0,
    errors,
    warnings,
    stats: {
      claims: claims.length,
      sources: sources.length,
      blocks: article.blocks.length,
      wordCount: countWords(post),
    },
  };
}

export function countWords(post) {
  const texts = [];
  for (const block of post.article.blocks) {
    if (block.type === 'p') {
      for (const segment of block.segments ?? []) texts.push(segment.text ?? '');
    } else if (block.type === 'ul') {
      for (const item of block.items ?? []) texts.push(typeof item === 'string' ? item : item.text);
    } else if (block.text) {
      texts.push(block.text);
    }
  }
  return (texts.join(' ').match(/\b[\p{L}\p{N}][\p{L}\p{N}'’-]*\b/gu) ?? []).length;
}

export function escapeHtml(value = '') {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function citeLabel(claim) {
  return `${claim.sourceId}¶${claim.paragraph}`;
}

export function reviewStatus(post) {
  const claims = post.claims.map((claim) => claim.id);
  const checked = new Set(post.reviewState?.checked ?? []);
  return {
    total: claims.length,
    checked: claims.filter((id) => checked.has(id)).length,
    allChecked: claims.length > 0 && claims.every((id) => checked.has(id)),
    rejected: post.reviewState?.rejected ?? false,
    decision: post.reviewState?.decision ?? null,
  };
}
