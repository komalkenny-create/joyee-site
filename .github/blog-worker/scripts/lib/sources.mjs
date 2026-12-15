import fs from 'node:fs';
import path from 'node:path';
import { decodeHtml, stripTags } from './article-extractor.mjs';
import { studioRoot } from './post.mjs';

const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const DAY = 86_400_000;

const FEEDS = {
  'plastics-news': {
    kind: 'rss',
    url: 'https://www.plasticsnews.com/arc/outboundfeeds/rss/',
    domain: 'plasticsnews.com',
  },
  'construction-specifier-features': {
    kind: 'rss',
    url: 'https://www.constructionspecifier.com/category/features/feed/',
    domain: 'constructionspecifier.com',
  },
  'metal-architecture-features': {
    kind: 'rss',
    url: 'https://www.metalarchitecture.com/category/features/feed/',
    domain: 'metalarchitecture.com',
  },
  'metal-architecture-articles': {
    kind: 'rss',
    url: 'https://www.metalarchitecture.com/category/articles/feed/',
    domain: 'metalarchitecture.com',
  },
  'jpt-latest': {
    kind: 'jpt',
    url: 'https://jpt.spe.org/latest-news',
    domain: 'jpt.spe.org',
  },
  'drilling-contractor-latest': {
    kind: 'rss',
    url: 'https://drillingcontractor.org/feed/',
    domain: 'drillingcontractor.org',
  },
  'drilling-contractor-features': {
    kind: 'rss',
    url: 'https://drillingcontractor.org/category/features/feed/',
    domain: 'drillingcontractor.org',
  },
};

const JPT_TOPIC_BASE = 'https://jpt.spe.org/topic/';

function clean(value = '') {
  return stripTags(decodeHtml(String(value))).replace(/\s+/g, ' ').trim();
}

function truncate(value = '', max = 520) {
  const text = String(value).replace(/\s+/g, ' ').trim();
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function daysOld(isoDate, asOfDate) {
  const a = Date.parse(`${isoDate}T00:00:00Z`);
  const b = Date.parse(`${asOfDate}T00:00:00Z`);
  if (Number.isNaN(a) || Number.isNaN(b)) return Number.POSITIVE_INFINITY;
  return Math.round((b - a) / DAY);
}

function toIsoDate(value) {
  if (!value) return null;
  const text = String(value).trim();
  const monthNames = {
    january: 1, february: 2, march: 3, april: 4, may: 5, june: 6,
    july: 7, august: 8, september: 9, october: 10, november: 11, december: 12,
  };
  const human = text.match(/^([A-Za-z]+)\s+(\d{1,2}),\s*(\d{4})$/);
  if (human) {
    const month = monthNames[human[1].toLowerCase()];
    if (month) {
      return `${human[3]}-${String(month).padStart(2, '0')}-${human[2].padStart(2, '0')}`;
    }
  }
  const parsed = new Date(text);
  if (!Number.isNaN(parsed.getTime())) return parsed.toISOString().slice(0, 10);
  const parsedUtc = new Date(`${text} UTC`);
  if (!Number.isNaN(parsedUtc.getTime())) return parsedUtc.toISOString().slice(0, 10);
  return null;
}

function getXmlText(block, tag) {
  const match = block.match(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, 'i'));
  return match ? decodeHtml(match[1].replace(/<!\[CDATA\[|\]\]>/g, '')) : '';
}

function parseRss(xml) {
  const items = [];
  for (const match of xml.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi)) {
    const block = match[1];
    const title = clean(getXmlText(block, 'title'));
    const link = clean(getXmlText(block, 'link')) || clean(getXmlText(block, 'guid'));
    if (!title || !link) continue;
    const creator = clean(getXmlText(block, 'dc:creator'));
    const categories = [...block.matchAll(/<category(?:\s[^>]*)?>([\s\S]*?)<\/category>/gi)].map((entry) =>
      clean(entry[1]),
    );
    items.push({
      title,
      url: link,
      published: toIsoDate(clean(getXmlText(block, 'pubDate'))) || null,
      description: truncate(clean(getXmlText(block, 'description')), 700),
      byline: creator,
      categories,
    });
  }
  return items;
}

function parseJpt(html) {
  const items = [];
  const re =
    /<div class="PromoB-title">\s*<a[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>[\s\S]*?<div class="PromoB-description">([\s\S]*?)<\/div>[\s\S]*?<div class="PromoB-by-line">([\s\S]*?)<\/div>/gi;
  for (const match of html.matchAll(re)) {
    const bylineRaw = clean(match[4]);
    const dateMatch = bylineRaw.match(/^([A-Z][a-z]+ \d{1,2}, \d{4})/);
    const date = toIsoDate(dateMatch?.[1] || '');
    if (!date) continue;
    const rest = bylineRaw.slice(dateMatch?.[0].length ?? 0).replace(/^\s*[•|]\s*/, '');
    const byline = rest.split(/\s*[•|]\s*/)[0] || '';
    items.push({
      title: clean(match[2]),
      url: clean(match[1]),
      published: date,
      description: truncate(clean(match[3]), 700),
      byline,
      categories: [],
    });
  }
  return items;
}

async function fetchText(url) {
  let lastError;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const response = await fetch(url, {
        headers: {
          'user-agent': USER_AGENT,
          accept: 'text/html,application/rss+xml,application/xml;q=0.9,*/*;q=0.8',
        },
        redirect: 'follow',
        signal: AbortSignal.timeout(60_000),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status} for ${url}`);
      return await response.text();
    } catch (error) {
      lastError = error;
      if (attempt < 2) await new Promise((resolve) => setTimeout(resolve, 1500 * (attempt + 1)));
    }
  }
  throw lastError;
}

async function fetchFeed(descriptor) {
  const html = await fetchText(descriptor.url);
  if (descriptor.kind === 'jpt') return parseJpt(html);
  return parseRss(html);
}

async function fetchJptTopic(topic) {
  const html = await fetchText(`${JPT_TOPIC_BASE}${topic}`);
  return parseJpt(html).map((item) => ({
    ...item,
    topic,
    // "restricted" marks a member-only technical article. We never use it.
    excluded: /-restricted(?:$|[?#])/.test(item.url) || /white-paper/i.test(item.url),
  }));
}

function sourceForDomain(policy, domain) {
  return policy.allowlist.find((entry) => entry.domain === domain);
}

export function candidateSummary(candidate) {
  return `[${candidate.id}] ${candidate.outlet} | ${candidate.published} | ${candidate.title}`;
}

export async function discoverCandidates(categoryNumber, config, asOfDate) {
  const discovery = config.discovery[String(categoryNumber)];
  if (!discovery) throw new Error(`No discovery config for category ${categoryNumber}`);
  const policy = JSON.parse(fs.readFileSync(path.join(studioRoot, 'config', 'source-policy.json'), 'utf8'));
  const includeRe = discovery.include?.length
    ? new RegExp(discovery.include.map(escapeRegExp).join('|'), 'i')
    : null;
  const excludeRe = discovery.exclude?.length
    ? new RegExp(discovery.exclude.map(escapeRegExp).join('|'), 'i')
    : null;

  const batches = [];
  const feedIssues = [];
  for (const feedKey of discovery.feeds ?? []) {
    const descriptor = FEEDS[feedKey];
    if (!descriptor) throw new Error(`Unknown feed ${feedKey}`);
    const source = sourceForDomain(policy, descriptor.domain);
    if (!source) throw new Error(`Feed domain ${descriptor.domain} is not on the source allowlist`);
    try {
      const items = await fetchFeed(descriptor);
      batches.push(
        items.map((item) => ({
          ...item,
          outlet: source.outlet,
          domain: descriptor.domain,
          editorialGate: source.editorial_gate,
          feed: feedKey,
        })),
      );
    } catch (error) {
      feedIssues.push(`${feedKey}: ${error.message}`);
      console.log(`Feed ${feedKey} skipped: ${error.message}`);
    }
  }

  for (const topic of discovery.jptTopics ?? []) {
    const source = sourceForDomain(policy, 'jpt.spe.org');
    if (!source) throw new Error('JPT must be on the source allowlist');
    try {
      const items = await fetchJptTopic(topic);
      batches.push(
        items
          .filter((item) => !item.excluded)
          .map((item) => ({
            ...item,
            outlet: source.outlet,
            domain: 'jpt.spe.org',
            editorialGate: source.editorial_gate,
            feed: `jpt-topic:${topic}`,
          })),
      );
    } catch (error) {
      feedIssues.push(`jpt-topic:${topic}: ${error.message}`);
      console.log(`JPT topic ${topic} skipped: ${error.message}`);
    }
  }

  if (!batches.length) {
    throw new Error(`Every discovery source failed:\n${feedIssues.join('\n')}`);
  }

  const seen = new Set();
  const merged = [];
  for (const batch of batches) {
    for (const candidate of batch) {
      const key = candidate.url.replace(/[?#].*$/, '').replace(/\/$/, '');
      if (seen.has(key)) continue;
      seen.add(key);
      const haystack = `${candidate.title} ${candidate.description} ${(candidate.categories ?? []).join(' ')}`;
      if (includeRe && !includeRe.test(haystack)) continue;
      if (excludeRe && excludeRe.test(haystack)) continue;
      if (!candidate.published) continue;
      const age = daysOld(candidate.published, asOfDate);
      if (age < 0 || age > discovery.maxAgeDays) continue;
      merged.push({
        ...candidate,
        description: truncate(candidate.description, 650),
        ageDays: age,
      });
    }
  }

  merged.sort((a, b) => b.published.localeCompare(a.published) || a.title.localeCompare(b.title));
  const byOutlet = new Map();
  for (const candidate of merged) {
    if (!byOutlet.has(candidate.outlet)) byOutlet.set(candidate.outlet, []);
    byOutlet.get(candidate.outlet).push(candidate);
  }
  const limited = [];
  for (let position = 0; limited.length < config.limits.candidateLimit; position += 1) {
    const round = [...byOutlet.values()].map((entries) => entries[position]).filter(Boolean);
    if (!round.length) break;
    limited.push(...round.slice(0, config.limits.candidateLimit - limited.length));
  }
  return limited.map((candidate, index) => ({
    ...candidate,
    id: `C${String(index + 1).padStart(2, '0')}`,
  }));
}

export function formatCandidates(candidates) {
  return candidates
    .map(
      (candidate) =>
        `[${candidate.id}] ${candidate.outlet} | ${candidate.published}\n${candidate.title}\n${candidate.description || '(no description)'}`,
    )
    .join('\n\n');
}
