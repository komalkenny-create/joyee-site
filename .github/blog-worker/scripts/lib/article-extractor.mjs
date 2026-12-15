// Read-only article extraction helpers used by the JOYEE editorial pipeline.
// The extractor deliberately keeps the original wording intact so that every
// published claim can be checked against a saved paragraph.

import { pathToFileURL } from 'node:url';

const NAMED_ENTITIES = {
  amp: '&',
  apos: "'",
  quot: '"',
  lt: '<',
  gt: '>',
  nbsp: ' ',
  ndash: '–',
  mdash: '—',
  hellip: '…',
  bull: '•',
  lsquo: '‘',
  rsquo: '’',
  ldquo: '“',
  rdquo: '”',
  copy: '©',
  reg: '®',
  trade: '™',
  frac12: '½',
};

export function decodeHtml(input = '') {
  return String(input)
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(Number(dec)))
    .replace(/&([a-z][a-z0-9]+);/gi, (m, name) => NAMED_ENTITIES[name.toLowerCase()] ?? m);
}

export function stripTags(html = '') {
  return decodeHtml(
    String(html)
      .replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, ' ')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/(p|div|li|h[1-6])>/gi, '\n')
      .replace(/<[^>]+>/g, ' '),
  )
    .replace(/\u00a0/g, ' ')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

function normaliseBlockText(text = '') {
  return stripTags(text)
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function htmlToBlocks(html = '') {
  const blocks = [];
  const re = /<(p|h2|h3|li|blockquote)(\s[^>]*)?>([\s\S]*?)<\/\1>/gi;
  let match;
  while ((match = re.exec(html))) {
    const kind = match[1].toLowerCase();
    const text = normaliseBlockText(match[3]);
    if (text) {
      blocks.push({ type: kind === 'p' ? 'paragraph' : kind, text });
    }
  }
  return blocks;
}

function extractGlobalContent(pageHtml) {
  const marker = 'Fusion.globalContent=';
  const markerIndex = pageHtml.indexOf(marker);
  if (markerIndex < 0) return null;
  const start = pageHtml.indexOf('{', markerIndex);
  if (start < 0) return null;

  let depth = 0;
  let inString = false;
  let escaped = false;
  let end = -1;
  for (let i = start; i < pageHtml.length; i += 1) {
    const char = pageHtml[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (char === '\\') escaped = true;
      else if (char === '"') inString = false;
    } else if (char === '"') {
      inString = true;
    } else if (char === '{') {
      depth += 1;
    } else if (char === '}') {
      depth -= 1;
      if (depth === 0) {
        end = i + 1;
        break;
      }
    }
  }
  if (end < 0) return null;
  try {
    return JSON.parse(pageHtml.slice(start, end));
  } catch {
    return null;
  }
}

function firstMatch(html, re) {
  const match = html.match(re);
  return match ? match[1] : '';
}

function getMeta(html, key) {
  return (
    firstMatch(
      html,
      new RegExp(
        `<meta[^>]+(?:property|name)=["']${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}["'][^>]+content=["']([^"']*)["']`,
        'i',
      ),
    ) ||
    firstMatch(
      html,
      new RegExp(
        `<meta[^>]+content=["']([^"']*)["'][^>]+(?:property|name)=["']${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}["']`,
        'i',
      ),
    )
  );
}

function fromPlasticsNews(html, url) {
  const content = extractGlobalContent(html);
  if (!content || !Array.isArray(content.content_elements)) return null;
  const blocks = [];
  for (const element of content.content_elements) {
    if (element.type === 'text') {
      const text = normaliseBlockText(element.content || '');
      if (text) blocks.push({ type: 'paragraph', text });
    } else if (element.type === 'header') {
      const text = normaliseBlockText(element.content || '');
      if (text) blocks.push({ type: 'heading', text });
    } else if (element.type === 'list' && Array.isArray(element.items)) {
      for (const item of element.items) {
        const text = normaliseBlockText(item?.content || '');
        if (text) blocks.push({ type: 'paragraph', text });
      }
    } else if (element.type === 'raw_html') {
      // Some legacy opinion pieces keep their body in raw HTML fragments
      // rather than structured text elements. Preserve paragraph order.
      const parsed = htmlToBlocks(element.content || '');
      if (parsed.length) blocks.push(...parsed);
      else {
        const text = normaliseBlockText(element.content || '');
        if (text) blocks.push({ type: 'paragraph', text });
      }
    } else if (element.type === 'text' || element.type === 'paragraph') {
      const text = normaliseBlockText(element.content || '');
      if (text) blocks.push({ type: 'paragraph', text });
    }
  }
  return {
    extractor: 'plastics-news-fusion',
    title: normaliseBlockText(firstMatch(html, /<h1[^>]*>([\s\S]*?)<\/h1>/i) || getMeta(html, 'og:title')),
    byline: normaliseBlockText(content.author ?? content.authors ?? ''),
    published: content.first_publish_date || content.display_date || null,
    description: normaliseBlockText(content.description?.basic || content.description || getMeta(html, 'description')),
    blocks,
    url,
  };
}

const NOISE_LINE = [
  /^The Journal of Petroleum Technology\s*, the Society of Petroleum Engineers/i,
  /^ISSN:\s*\d{4}-\d{3}[\dX]\s*\(Online\)/i,
  /^ISSN:\s*\d{4}-\d{3}[\dX]\s*\(Print\)/i,
  /^Sign up for our weekly newsletter\b/i,
];

function dropNoise(blocks) {
  return blocks.filter((block) => !NOISE_LINE.some((pattern) => pattern.test(block.text)));
}

function fromJsonLdArticle(html, url) {
  const scripts = [...html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)];
  for (const script of scripts) {
    let data;
    try {
      data = JSON.parse(script[1]);
    } catch {
      continue;
    }
    const nodes = Array.isArray(data) ? data : data['@graph'] ? data['@graph'] : [data];
    for (const node of nodes) {
      if (node['@type'] !== 'Article' && node['@type'] !== 'NewsArticle') continue;
      if (node.articleBody) {
        const lines = String(node.articleBody)
          .replace(/\r\n/g, '\n')
          .split(/\n+/)
          .map((text) => normaliseBlockText(text))
          .filter(Boolean);
        // Drilling Contractor's JSON-LD starts with a "By ..." line. It is
        // useful metadata, not a source paragraph.
        if (lines.length && /^By\s+.{2,80}$/.test(lines[0])) lines.shift();
        return {
          extractor: 'json-ld-articleBody',
          title: normaliseBlockText(node.headline || getMeta(html, 'og:title')),
          byline: normaliseBlockText(node.author?.name || node.author || ''),
          published: node.datePublished || null,
          description: normaliseBlockText(node.description || ''),
          blocks: dropNoise(lines.map((text) => ({ type: 'paragraph', text }))),
          url,
        };
      }
    }
  }
  return null;
}

function findElementInnerHtml(html, tagName, className) {
  const openRe = new RegExp(`<${tagName}\\b[^>]*class=["'][^"']*\\b${className}\\b[^"']*["'][^>]*>`, 'i');
  const match = openRe.exec(html);
  if (!match) return null;
  const openEnd = match.index + match[0].length;
  const tagRe = new RegExp(`<\\/?${tagName}\\b[^>]*>`, 'gi');
  tagRe.lastIndex = openEnd;
  let depth = 1;
  let token;
  while ((token = tagRe.exec(html))) {
    if (token[0].startsWith('</')) depth -= 1;
    else depth += 1;
    if (depth === 0) return html.slice(openEnd, token.index);
  }
  return null;
}

function firstTextByClass(html, className) {
  const block = findElementInnerHtml(html, 'div', className) ?? findElementInnerHtml(html, 'span', className);
  return block ? normaliseBlockText(block) : '';
}

function fromWordPressArticle(html, url, host) {
  const config = {
    'constructionspecifier.com': {
      bodyClass: 'article-content',
      outlet: 'The Construction Specifier',
      bylineClass: 'auth-name',
      dateClass: 'article-date',
    },
    'metalarchitecture.com': {
      bodyClass: 'entry-content',
      outlet: 'Metal Architecture',
      bylineClass: 'byline',
      dateClass: 'post-date',
    },
  }[host];
  if (!config) return null;
  const body = findElementInnerHtml(html, 'div', config.bodyClass);
  if (!body) return null;
  const blocks = dropNoise(htmlToBlocks(body));
  if (!blocks.length) return null;
  const byline = firstTextByClass(html, config.bylineClass);
  const dateText = firstTextByClass(html, config.dateClass);
  return {
    extractor: 'wordpress-article-content',
    title: normaliseBlockText(
      firstMatch(html, /<h1[^>]*class=["'][^"']*article-title-content[^"']*["'][^>]*>([\s\S]*?)<\/h1>/i) ||
        firstMatch(html, /<h1[^>]*>([\s\S]*?)<\/h1>/i) ||
        getMeta(html, 'og:title'),
    ),
    byline: byline.replace(/^By\s+/i, ''),
    published: dateText || getMeta(html, 'article:published_time') || null,
    description: normaliseBlockText(getMeta(html, 'description')),
    blocks,
    url,
  };
}

function fromJptBody(html, url) {
  const marker = 'ArticlePage-articleBody';
  const markerIndex = html.indexOf(marker);
  if (markerIndex < 0) return null;
  const start = html.indexOf('>', markerIndex);
  if (start < 0) return null;
  // The article body is closed by the end of its wrapper. Looking for the
  // first rich-text-body closing tag is sufficient for JPT's template.
  const bodyHtml = html.slice(start + 1);
  const blocks = [];
  const footerAt = bodyHtml.indexOf('ArticlePage-articleFooter');
  const re = /<(p|h2|h3|li|blockquote)(\s[^>]*)?>([\s\S]*?)<\/\1>/gi;
  let match;
  while ((match = re.exec(bodyHtml))) {
    // Stop once the article's own container has ended.
    if (footerAt >= 0 && match.index > footerAt) break;
    const text = normaliseBlockText(match[3]);
    if (text) blocks.push({ type: match[1].toLowerCase() === 'p' ? 'paragraph' : match[1].toLowerCase(), text });
  }
  const ld = fromJsonLdArticle(html, url);
  return {
    extractor: 'jpt-article-body',
    title: ld?.title || normaliseBlockText(getMeta(html, 'og:title')),
    byline: ld?.byline || '',
    published: ld?.published || null,
    description: ld?.description || '',
    blocks: dropNoise(blocks),
    url,
  };
}

export function extractArticle(html, url) {
  const host = new URL(url).hostname.replace(/^www\./, '');
  let result = null;
  if (host === 'plasticsnews.com') result = fromPlasticsNews(html, url);
  if (!result && host === 'jpt.spe.org') result = fromJptBody(html, url);
  if (!result && ['constructionspecifier.com', 'metalarchitecture.com'].includes(host)) {
    result = fromWordPressArticle(html, url, host);
  }
  if (!result && host === 'drillingcontractor.org') result = fromJsonLdArticle(html, url);
  if (!result) result = fromJsonLdArticle(html, url);
  if (!result) return null;
  result.paragraphs = result.blocks
    .filter((block) => block.type === 'paragraph')
    .map((block, index) => ({ n: index + 1, text: block.text }));
  return result;
}

export async function fetchArticle(url) {
  const response = await fetch(url, {
    headers: {
      'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36',
      accept: 'text/html,application/xhtml+xml',
    },
    redirect: 'follow',
  });
  if (!response.ok) throw new Error(`Fetch failed (${response.status}) for ${url}`);
  const html = await response.text();
  const article = extractArticle(html, url);
  if (!article) throw new Error(`No article body found for ${url}`);
  if (!article.blocks.length) throw new Error(`Article body was empty for ${url}`);
  return article;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const url = process.argv[2];
  if (!url) {
    console.error('Usage: node scripts/lib/article-extractor.mjs <url>');
    process.exit(1);
  }
  try {
    const article = await fetchArticle(url);
    console.log(JSON.stringify(article, null, 2));
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
}
