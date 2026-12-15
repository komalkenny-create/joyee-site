import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildReview } from './build-review.mjs';
import { fetchArticle } from './lib/article-extractor.mjs';
import { chatJson, llmConfig } from './lib/deepseek.mjs';
import { normalizeDraft, appendCta } from './lib/draft.mjs';
import { validatePost, loadPost, studioRoot } from './lib/post.mjs';
import { buildPlannerPrompt, buildWriterPrompt } from './lib/prompts.mjs';
import { discoverCandidates, formatCandidates } from './lib/sources.mjs';
import {
  SITE_ORIGIN,
  insertBlogCard,
  insertHomeCard,
  insertSitemapEntry,
  parseBlogCards,
  renderDetailPage,
} from './lib/site-render.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const workerRoot = path.resolve(here, '..');
const repoRoot = process.env.BLOG_SITE_ROOT
  ? path.resolve(process.env.BLOG_SITE_ROOT)
  : path.resolve(workerRoot, '..', '..');
const runDir = process.env.BLOG_RUN_DIR ? path.resolve(process.env.BLOG_RUN_DIR) : path.join(repoRoot, '.blog-run');
const config = readJson(path.join(workerRoot, 'config', 'worker.json'));
const rotation = readJson(path.join(workerRoot, 'config', 'rotation.json'));
const policy = readJson(path.join(workerRoot, 'config', 'source-policy.json'));
const dryRun = process.env.BLOG_DRY_RUN === 'true' || process.env.BLOG_DRY_RUN === '1';

const DAY = 86_400_000;

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function todayInZone(timeZone) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const value = (type) => parts.find((part) => part.type === type)?.value;
  return `${value('year')}-${value('month')}-${value('day')}`;
}

function assertDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error(`Invalid post date: ${value}`);
  const date = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    throw new Error(`Invalid post date: ${value}`);
  }
  return value;
}

function categoryForDate(date) {
  const anchor = config.cycleAnchor;
  const weeks = Math.floor(
    (Date.parse(`${date}T00:00:00Z`) - Date.parse(`${anchor.date}T00:00:00Z`)) / (7 * DAY),
  );
  const offset = ((weeks % 3) + 3) % 3;
  return ((anchor.category - 1 + offset) % 3) + 1;
}

function displayDates(date) {
  const day = new Date(`${date}T12:00:00Z`);
  const displayDate = new Intl.DateTimeFormat('en-US', {
    timeZone: 'UTC',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(day);
  const cardDate = new Intl.DateTimeFormat('en-US', {
    timeZone: 'UTC',
    month: 'short',
    day: 'numeric',
  }).format(day);
  return { displayDate, cardDate };
}

function cleanByline(value) {
  let byline = String(value ?? '')
    .replace(/\s+Posted\s+.*$/i, '')
    .replace(/\s+•\s+.*$/i, '')
    .replace(/\s+\|\s+.*$/i, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
  if (/^\[object /i.test(byline)) byline = '';
  return byline;
}

function normalizeForCompare(value) {
  return String(value ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function keepArticleParagraph(text) {
  const value = String(text ?? '').trim();
  if (!value) return false;
  if (/^(Click here to see|Read more|RELATED:|Sign up\b)/i.test(value)) return false;
  if (/^(The Journal of Petroleum Technology|ISSN:)/i.test(value)) return false;
  return true;
}

function normaliseSourceParagraphs(paragraphs) {
  const cleaned = [];
  for (const paragraph of paragraphs) {
    const text = String(paragraph.text ?? '').replace(/\s+/g, ' ').trim();
    if (!keepArticleParagraph(text)) continue;
    cleaned.push({ n: cleaned.length + 1, text });
  }
  return cleaned;
}

async function fetchFullArticleWithRetry(url) {
  let lastError;
  for (let attempt = 1; attempt <= 2; attempt += 1) {
    try {
      return await fetchArticle(url);
    } catch (error) {
      lastError = error;
      if (/\(403\)|\(404\)|No article body/.test(error.message)) break;
      if (attempt < 2) await new Promise((resolve) => setTimeout(resolve, 2000));
    }
  }
  throw lastError;
}

function sourceFromCandidate(candidate, article) {
  const paragraphs = normaliseSourceParagraphs(article.paragraphs);
  if (paragraphs.length < 6) {
    throw new Error(`Extracted article has only ${paragraphs.length} usable paragraphs.`);
  }
  const articleByline = cleanByline(article.byline);
  const candidateByline = cleanByline(candidate.byline);
  const byline = candidateByline || articleByline || candidate.outlet;
  return {
    id: 'S1',
    outlet: candidate.outlet,
    title: candidate.title || article.title,
    byline,
    published: candidate.published,
    url: candidate.url,
    editorialGate: candidate.editorialGate,
    fetchedAt: new Date().toISOString(),
    extractor: article.extractor,
    description: candidate.description || article.description || '',
    paragraphCount: paragraphs.length,
    paragraphs,
  };
}

async function chooseSource({ categoryNumber, categoryLabel, asOfDate, existingTitles }) {
  const candidates = await discoverCandidates(categoryNumber, config, asOfDate);
  if (!candidates.length) {
    throw new Error(`No qualifying candidates were found for category ${categoryNumber}.`);
  }
  console.log(`Found ${candidates.length} candidates for category ${categoryNumber}.`);
  const plannerPrompt = buildPlannerPrompt({
    categoryNumber,
    categoryLabel,
    candidateText: formatCandidates(candidates),
    existingTitles,
    asOfDate,
  });
  const plan = await chatJson({
    system: plannerPrompt.system,
    user: plannerPrompt.user,
    maxTokens: 6000,
    temperature: 0.1,
  });
  const candidateIds = [...new Set(
    (Array.isArray(plan.candidateIds) ? plan.candidateIds : [plan.candidateIds])
      .map((id) => String(id ?? '').trim().toUpperCase())
      .filter(Boolean)
      .map((id) => {
        const match = id.match(/^C(\d+)$/);
        return match ? `C${String(Number(match[1])).padStart(2, '0')}` : id;
      }),
  )].slice(0, 5);
  if (!candidateIds.length) throw new Error('Planner returned no candidate IDs.');
  console.log(`Planner ranked: ${candidateIds.join(', ')} — ${plan.reason ?? ''}`);

  const failures = [];
  for (const candidateId of candidateIds) {
    const candidate = candidates.find((entry) => entry.id === candidateId);
    if (!candidate) {
      failures.push(`${candidateId}: not in candidate list`);
      continue;
    }
    try {
      const article = await fetchFullArticleWithRetry(candidate.url);
      const source = sourceFromCandidate(candidate, article);
      console.log(`Selected ${candidate.id}: ${candidate.title} (${source.paragraphCount} paragraphs)`);
      return { candidate, source, plan };
    } catch (error) {
      failures.push(`${candidateId}: ${error.message}`);
      console.log(`Candidate ${candidateId} could not be used: ${error.message}`);
    }
  }
  throw new Error(`No ranked candidate could be used: ${failures.join('; ')}`);
}

function imageFor(categoryNumber, draft, source) {
  const categoryImages = config.images[String(categoryNumber)];
  if (!categoryImages) throw new Error(`No image configuration for category ${categoryNumber}`);
  const haystack = `${draft.title} ${draft.excerpt} ${source.title} ${source.description}`;
  for (const rule of categoryImages.rules ?? []) {
    if (new RegExp(rule.match, 'i').test(haystack)) {
      return { image: rule.image, imageAlt: rule.alt };
    }
  }
  return { image: categoryImages.default.image, imageAlt: categoryImages.default.alt };
}

function buildPost({ postId, postDate, categoryNumber, categoryLabel, draft, source, existingTitles }) {
  const siteCategory = config.siteCategories[String(categoryNumber)];
  const cycle = rotation.cycle.find((entry) => entry.number === categoryNumber);
  if (!cycle || !siteCategory) throw new Error(`Category ${categoryNumber} is not configured.`);
  const image = imageFor(categoryNumber, draft, source);
  const { displayDate, cardDate } = displayDates(postDate);
  const siteBlogId = `blog-details-${postDate.replace(/-/g, '')}`;
  const blocks = appendCta(draft.blocks, config.cta[String(categoryNumber)]);

  const meta = {
    id: postId,
    cycleCategory: categoryNumber,
    test: false,
    reviewMode: 'cloud',
    title: draft.title,
    excerpt: draft.excerpt,
    keywords: [
      siteCategory,
      source.outlet,
      'JOYEE International',
      ...(categoryNumber === 1 ? ['building materials'] : []),
      ...(categoryNumber === 2 ? ['oil and gas news'] : []),
      ...(categoryNumber === 3 ? ['oilfield equipment'] : []),
    ],
    sourceIds: [source.id],
    sourcesHeading: 'Sources & further reading',
    site: {
      blogId: siteBlogId,
      image: image.image,
      imageAlt: image.imageAlt,
      category: siteCategory,
      author: config.author,
      publishedDate: postDate,
      displayDate,
      cardDate,
    },
  };
  const article = { blocks };
  const claims = { claims: draft.claims };
  const sources = { sources: [source] };

  const duplicate = existingTitles.some(
    (title) => normalizeForCompare(title) === normalizeForCompare(draft.title),
  );
  if (duplicate) throw new Error(`Draft title duplicates an existing JOYEE article: ${draft.title}`);

  return { meta, article, claims, sources, cycle };
}

function constructPostObject({ meta, article, claims, sources }) {
  return {
    id: meta.id,
    meta,
    article,
    claims: claims.claims,
    sources: sources.sources,
    policy,
    rotation,
    reviewState: null,
    published: null,
  };
}

function hardenValidation(postObject, draft, existingTitles) {
  const report = validatePost(postObject);
  const errors = [...report.errors];
  for (const warning of report.warnings) {
    if (/^Non-annotated text contains/.test(warning)) errors.push(warning);
  }
  if (report.stats.claims < config.limits.claimMin) {
    errors.push(`Only ${report.stats.claims} claims; at least ${config.limits.claimMin} are required.`);
  }
  if (report.stats.claims > config.limits.claimMax) {
    errors.push(`Too many claims (${report.stats.claims}); maximum is ${config.limits.claimMax}.`);
  }
  if (report.stats.wordCount < config.limits.wordMin) {
    errors.push(`Draft is too short (${report.stats.wordCount} words); minimum is ${config.limits.wordMin}.`);
  }
  if (report.stats.wordCount > config.limits.wordMax) {
    errors.push(`Draft is too long (${report.stats.wordCount} words); maximum is ${config.limits.wordMax}.`);
  }
  const numberPattern = /[$€£¥]|\d/;
  if (numberPattern.test(draft.title)) errors.push('Title must be thematic and may not contain figures.');
  if (numberPattern.test(draft.excerpt)) errors.push('Excerpt must be thematic and may not contain figures.');
  for (const block of draft.blocks) {
    if (block.type === 'h3' && numberPattern.test(block.text)) {
      errors.push(`Heading may not contain figures without a claim: "${block.text}".`);
    }
  }
  if (existingTitles.some((title) => normalizeForCompare(title) === normalizeForCompare(draft.title))) {
    errors.push('Title duplicates an existing JOYEE article title.');
  }
  return { report, errors };
}

function writeJson(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
}

function sitemapWithTouchedDates(sitemap, timestamp) {
  let updated = sitemap;
  for (const url of ['https://joyeequip.com/blog.html', 'https://joyeequip.com/']) {
    const pattern = new RegExp(
      `(<loc>${url.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}</loc>\\s*<lastmod>)[^<]+`,
    );
    updated = updated.replace(pattern, `$1${timestamp}`);
  }
  return updated;
}

function buildSite({ post, blogId, blogHtml, indexHtml, sitemapXml }) {
  const target = `blogs/${blogId}.html`;
  const targetFile = path.join(repoRoot, target);
  if (fs.existsSync(targetFile)) {
    throw new Error(`Refusing to overwrite existing article page ${target}.`);
  }
  const detailHtml = renderDetailPage(post, { blogHtml });
  const newBlog = insertBlogCard(blogHtml, post);
  const newIndex = insertHomeCard(indexHtml, post);
  let newSitemap = insertSitemapEntry(sitemapXml, post);
  newSitemap = sitemapWithTouchedDates(newSitemap, new Date().toISOString());

  fs.writeFileSync(targetFile, detailHtml, 'utf8');
  fs.writeFileSync(path.join(repoRoot, 'blog.html'), newBlog, 'utf8');
  fs.writeFileSync(path.join(repoRoot, 'index.html'), newIndex, 'utf8');
  fs.writeFileSync(path.join(repoRoot, 'sitemap.xml'), newSitemap, 'utf8');
  return { detailHtml, changedFiles: [target, 'blog.html', 'index.html', 'sitemap.xml'] };
}

function buildPrBody({ post, postId, siteBlogId, source, report, artifactName, dryRunMode, branchName }) {
  const server = process.env.GITHUB_SERVER_URL || 'https://github.com';
  const repository = process.env.GITHUB_REPOSITORY || '';
  const runId = process.env.GITHUB_RUN_ID || '';
  const runUrl = repository && runId ? `${server}/${repository}/actions/runs/${runId}` : '';
  const artifactNote = runUrl
    ? `workflow run ${runUrl} (artifact: \`${artifactName}\`)`
    : `the workflow artifact \`${artifactName}\``;
  return `## Weekly blog draft

**Title:** ${post.meta.title}
**Category:** ${post.meta.cycleCategory} — ${post.meta.site.category}
**Post date:** ${post.meta.site.publishedDate}
**Words / cited claims:** ${report.stats.wordCount} / ${report.stats.claims}
**Source:** [${source.outlet}, "${source.title}" (${source.published})](${source.url})
**Site ID:** \`${siteBlogId}\`
**Branch:** \`${branchName}\`
**Dry run:** ${dryRunMode ? 'yes' : 'no'}

### How to review

1. Open the Actions artifact from ${artifactNote}.
2. Download and unzip it, then open \`review.html\` in a browser.
3. Verify every highlighted draft sentence against the quoted source paragraph. The review page records your progress locally; it does not publish.
4. If all claims check out and you are satisfied with the article, mark this PR **Ready for review** and merge it. **Merging publishes to joyeeequip.com.**
5. If anything is wrong, comment on the PR and do not merge. To regenerate a draft, delete this branch/PR and dispatch the workflow again.

This draft was generated automatically by the weekly blog worker. The human editorial check is still mandatory before merge.
`;
}

async function writeDraft({ postId, categoryNumber, siteBlogId, postDate, source, existingTitles }) {
  const basePrompt = buildWriterPrompt({
    categoryNumber,
    categoryLabel: rotation.cycle.find((entry) => entry.number === categoryNumber)?.label ?? '',
    config,
    source,
    existingTitles,
    asOfDate: postDate,
  });

  let previous = null;
  let errors = [];
  for (let attempt = 1; attempt <= 1 + config.limits.repairAttempts; attempt += 1) {
    let raw;
    if (previous && errors.length) {
      const prompt = buildWriterPrompt({
        categoryNumber,
        categoryLabel: rotation.cycle.find((entry) => entry.number === categoryNumber)?.label ?? '',
        config,
        source,
        existingTitles,
        asOfDate: postDate,
        previousDraft: previous,
        validationErrors: errors,
      });
      raw = await chatJson({
        system: prompt.system,
        user: prompt.user,
        maxTokens: config.limits.maxTokens,
        temperature: 0.2,
      });
    } else {
      raw = await chatJson({
        system: basePrompt.system,
        user: basePrompt.user,
        maxTokens: config.limits.maxTokens,
        temperature: 0.2,
      });
    }

    try {
      const draft = normalizeDraft(raw, source);
      const built = buildPost({
        postId,
        postDate,
        categoryNumber,
        categoryLabel: rotation.cycle.find((entry) => entry.number === categoryNumber)?.label ?? '',
        draft,
        source,
        existingTitles,
      });
      const postObject = constructPostObject(built);
      const check = hardenValidation(postObject, draft, existingTitles);
      if (!check.errors.length) {
        return {
          ...built,
          postObject,
          report: check.report,
          rawDraft: raw,
        };
      }
      previous = raw;
      errors = check.errors;
      console.log(`Writing attempt ${attempt} failed validation:\n${errors.map((entry) => `- ${entry}`).join('\n')}`);
    } catch (error) {
      previous = raw;
      errors = [error.message];
      console.log(`Writing attempt ${attempt} could not be normalised: ${error.message}`);
    }
  }
  throw new Error(`Draft did not pass validation after ${1 + config.limits.repairAttempts} attempts:\n${errors.join('\n')}`);
}

function writeArtifactReview({ postId, artifactName, dryRunMode, post, report }) {
  fs.rmSync(runDir, { recursive: true, force: true });
  fs.mkdirSync(path.join(runDir, 'artifact'), { recursive: true });
  const review = loadPost(postId);
  buildReview(review);
  const reviewFile = path.join(review.dir, 'review.html');
  fs.copyFileSync(reviewFile, path.join(runDir, 'artifact', 'review.html'));
  writeJson(path.join(runDir, 'artifact', 'validation.json'), report);
  const summary = {
    artifactName,
    dryRun: dryRunMode,
    postId,
    title: post.meta.title,
    source: post.sources[0]?.url ?? '',
    claimCount: report.stats.claims,
    wordCount: report.stats.wordCount,
  };
  writeJson(path.join(runDir, 'artifact', 'summary.json'), summary);
  return reviewFile;
}

async function main() {
  llmConfig();
  const postDate = assertDate(process.env.BLOG_POST_DATE || todayInZone(config.timeZone));
  const overrideCategory = process.env.BLOG_CATEGORY ? Number(process.env.BLOG_CATEGORY) : null;
  const categoryNumber = overrideCategory || categoryForDate(postDate);
  if (![1, 2, 3].includes(categoryNumber)) throw new Error(`Invalid category ${categoryNumber}.`);
  const cycle = rotation.cycle.find((entry) => entry.number === categoryNumber);
  if (!cycle) throw new Error(`Rotation has no category ${categoryNumber}.`);

  const postId = `${postDate}-${cycle.slug}`;
  const siteBlogId = `blog-details-${postDate.replace(/-/g, '')}`;
  const branchName = `weekly-blog/${postDate}`;
  const artifactName = `editorial-review-${postDate}`;

  if (!fs.existsSync(path.join(repoRoot, 'index.html')) || !fs.existsSync(path.join(repoRoot, 'blog.html'))) {
    throw new Error(`Site root does not look like the JOYEE site checkout: ${repoRoot}`);
  }
  if (fs.existsSync(path.join(repoRoot, 'blogs', `${siteBlogId}.html`))) {
    throw new Error(`An article with site ID ${siteBlogId} already exists. Refusing to overwrite it.`);
  }

  const blogHtml = fs.readFileSync(path.join(repoRoot, 'blog.html'), 'utf8');
  const indexHtml = fs.readFileSync(path.join(repoRoot, 'index.html'), 'utf8');
  const sitemapXml = fs.readFileSync(path.join(repoRoot, 'sitemap.xml'), 'utf8');
  const existingTitles = parseBlogCards(blogHtml).map((card) => card.title).filter(Boolean);

  const { source, plan } = await chooseSource({
    categoryNumber,
    categoryLabel: cycle.label,
    asOfDate: postDate,
    existingTitles,
  });

  const draft = await writeDraft({
    postId,
    categoryNumber,
    siteBlogId,
    postDate,
    source,
    existingTitles,
  });

  const postDir = path.join(studioRoot, 'posts', postId);
  fs.rmSync(postDir, { recursive: true, force: true });
  writeJson(path.join(postDir, 'meta.json'), draft.meta);
  writeJson(path.join(postDir, 'article.json'), draft.article);
  writeJson(path.join(postDir, 'claims.json'), draft.claims);
  writeJson(path.join(postDir, 'sources.json'), draft.sources);

  const saved = loadPost(postId);
  const build = buildSite({ post: saved, blogId: siteBlogId, blogHtml, indexHtml, sitemapXml });
  const reviewFile = writeArtifactReview({
    postId,
    artifactName,
    dryRunMode: dryRun,
    post: saved,
    report: draft.report,
  });

  const prBody = buildPrBody({
    post: saved,
    postId,
    siteBlogId,
    source,
    report: draft.report,
    artifactName,
    dryRunMode: dryRun,
    branchName,
  });
  fs.writeFileSync(path.join(runDir, 'pr-body.md'), prBody, 'utf8');

  const run = {
    postId,
    siteBlogId,
    postDate,
    categoryNumber,
    categoryLabel: cycle.label,
    siteCategory: saved.meta.site.category,
    title: saved.meta.title,
    excerpt: saved.meta.excerpt,
    source: {
      outlet: source.outlet,
      title: source.title,
      published: source.published,
      url: source.url,
    },
    sourceCount: 1,
    claimCount: draft.report.stats.claims,
    wordCount: draft.report.stats.wordCount,
    generatedAt: new Date().toISOString(),
    dryRun,
    branchName,
    branch: branchName,
    artifactName,
    changedFiles: build.changedFiles,
    planReason: plan.reason ?? '',
    reviewFile: path.relative(repoRoot, reviewFile),
    prTitle: `Weekly blog draft — ${saved.meta.site.displayDate}: ${saved.meta.title}`,
    reviewState: 'awaiting-human-review',
  };
  writeJson(path.join(runDir, 'run.json'), run);
  console.log(JSON.stringify({ ...run, prBody: undefined }, null, 2));
  console.log('Workflow dispatch is complete. A human must review the artifact and merge the PR.');
}

await main().catch((error) => {
  console.error(error.stack || error.message);
  process.exit(1);
});
