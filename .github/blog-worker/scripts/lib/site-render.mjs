import fs from 'node:fs';
import path from 'node:path';
import { decodeHtml, stripTags } from './article-extractor.mjs';
import { escapeHtml, studioRoot } from './post.mjs';

export const SITE_ORIGIN = 'https://joyeequip.com';
const detailTemplate = path.join(studioRoot, 'templates', 'blog-detail.html');

function cleanInline(html = '') {
  return stripTags(html).replace(/\s+/g, ' ').trim();
}

export function parseBlogCards(blogHtml) {
  const cards = [];
  const blockRe = /<div class="col-lg-4">\s*<article[\s\S]*?<\/article>\s*<\/div><!-- End post list item -->/g;
  for (const match of blogHtml.matchAll(blockRe)) {
    const block = match[0];
    const link = block.match(/<a href="(blogs\/blog-details-\d+\.html)"\s+class="readmore/);
    if (!link) continue;
    const image = block.match(/<img[^>]+src="([^"]+)"/);
    const date = block.match(/<span class="post-date">([\s\S]*?)<\/span>/);
    const title = block.match(/<h3 class="post-title">([\s\S]*?)<\/h3>/);
    const excerpt = block.match(/<p>\s*([\s\S]*?)\s*<\/p>/);
    cards.push({
      link: link[1],
      blogId: path.basename(link[1], '.html'),
      image: image?.[1] ?? '',
      date: cleanInline(date?.[1] ?? ''),
      title: cleanInline(title?.[1] ?? ''),
      excerpt: cleanInline(excerpt?.[1] ?? ''),
    });
  }
  return cards;
}

export function renderRecentPostsWidget(cards, currentBlogId) {
  const chosen = cards.filter((card) => card.blogId !== currentBlogId).slice(0, 3);
  if (!chosen.length) return '';
  const items = chosen
    .map((card) => {
      const imageSrc = card.image.startsWith('../') ? card.image : `../${card.image.replace(/^\.\//, '')}`;
      const link = card.link.replace(/^blogs\//, '');
      return `              <div class="post-item">
                <img decoding="async" loading="lazy" src="${escapeHtml(imageSrc)}" alt="" class="flex-shrink-0">
                <div>
                  <h4><a href="${escapeHtml(link)}">${escapeHtml(card.title)}</a></h4>
                  <time>${escapeHtml(card.date)}</time>
                </div>
              </div><!-- End recent post item-->`;
    })
    .join('\n\n');
  return `            <div class="recent-posts-widget widget-item">

              <h3 class="widget-title">Recent Posts</h3>

${items}

            </div><!--/Recent Posts Widget -->`;
}

function renderPublishedBlocks(post) {
  const claims = new Map(post.claims.map((claim) => [claim.id, claim]));
  const sourceNumbers = new Map(post.sources.map((source, index) => [source.id, index + 1]));
  const blocks = [];
  for (const block of post.article.blocks) {
    if (block.type === 'h3') {
      blocks.push(`                  <h3>${escapeHtml(block.text)}</h3>`);
    } else if (block.type === 'ul') {
      const items = (block.items ?? [])
        .map((item) => `                    <li>${escapeHtml(typeof item === 'string' ? item : item.text)}</li>`)
        .join('\n');
      blocks.push(`                  <ul>\n${items}\n                  </ul>`);
    } else if (block.type === 'p') {
      const inner = (block.segments ?? [])
        .map((segment) => {
          if (segment.href) {
            return `<a href="${escapeHtml(segment.href)}" style="color:inherit;text-decoration:underline">${escapeHtml(segment.text)}</a>`;
          }
          const text = escapeHtml(segment.text);
          const sourceId = claims.get(segment.claim)?.sourceId;
          if (!sourceNumbers.has(sourceId)) return text;
          return `${text} <sup><a href="#source-${escapeHtml(sourceId)}" aria-label="Source ${sourceNumbers.get(sourceId)}">[${sourceNumbers.get(sourceId)}]</a></sup>`;
        })
        .join('');
      blocks.push(`                  <p>${inner}</p>`);
    }
  }
  return blocks.join('\n\n');
}

function renderSources(post) {
  if (!post.sources.length) return '';
  const items = post.sources
    .map((source) => {
      const title = escapeHtml(source.title);
      const outlet = escapeHtml(source.outlet);
      const date = escapeHtml(source.published);
      return `                    <li id="source-${escapeHtml(source.id)}"><a href="${escapeHtml(source.url)}" target="_blank" rel="noopener noreferrer">${outlet}, “${title}” (${date})</a></li>`;
    })
    .join('\n');
  return `

                <h3>${escapeHtml(post.meta.sourcesHeading ?? 'Sources & further reading')}</h3>
                <ul>
${items}
                </ul>`;
}

function buildArticleInner(post, recentCards) {
  const site = post.meta.site;
  const image = `../${site.image.replace(/^\.\//, '')}`;
  const body = renderPublishedBlocks(post);
  const sources = renderSources(post);
  return `                <div class="post-img">
                  <img decoding="async" loading="lazy" src="${escapeHtml(image)}"
                    alt="${escapeHtml(site.imageAlt)}" class="img-fluid"
                    style="aspect-ratio:16/9;object-fit:cover;">
                </div>

                <h2 class="title">${escapeHtml(post.meta.title)}</h2>

                <div class="meta-top">
                  <ul>
                    <li class="d-flex align-items-center"><i class="bi bi-person"></i> <a href="#">${escapeHtml(site.author)}</a></li>
                    <li class="d-flex align-items-center"><i class="bi bi-clock"></i> <a href="#"><time
                          datetime="${escapeHtml(site.publishedDate)}">${escapeHtml(site.displayDate)}</time></a></li>
                    ${site.readingMinutes ? `<li class="d-flex align-items-center">${site.readingMinutes} min read</li>` : ''}
                  </ul>
                </div><!-- End meta top -->

                <div class="content">
${body}${sources}
                </div><!-- End post content -->`;
}

export function renderDetailPage(post, { blogHtml }) {
  const site = post.meta.site;
  const template = fs.readFileSync(detailTemplate, 'utf8');
  const cards = parseBlogCards(blogHtml);
  const articleInner = buildArticleInner(post, cards);
  const recentWidget = renderRecentPostsWidget(cards, site.blogId);
  const canonical = `${SITE_ORIGIN}/blogs/${site.blogId}.html`;
  const keywords =
    post.meta.keywords?.join(', ') ||
    `HDPE pipe, water and sewer pipe, fusion-welded joints, trenchless pipe installation, building materials, JOYEE International`;
  const replacements = {
    '{{TITLE}}': escapeHtml(post.meta.title),
    '{{META_DESCRIPTION}}': escapeHtml(post.meta.excerpt),
    '{{KEYWORDS}}': escapeHtml(keywords),
    '{{CANONICAL}}': canonical,
    '{{OG_TITLE}}': escapeHtml(post.meta.title),
    '{{OG_IMAGE}}': `${SITE_ORIGIN}/${site.image}`,
    '{{PUBLISHED_ISO}}': escapeHtml(site.publishedDate),
    '{{ARTICLE_INNER}}': articleInner,
    '{{RECENT_POSTS_WIDGET}}': recentWidget,
  };
  let html = template;
  for (const [key, value] of Object.entries(replacements)) {
    html = html.replaceAll(key, value);
  }
  const legal = post.article.blocks.filter((block) => block.type === 'p');
  if (!legal.length) throw new Error('Refusing to render a post with no article paragraphs');
  return html;
}

export function renderBlogCard(post) {
  const site = post.meta.site;
  return `          <div class="col-lg-4">
            <article class="position-relative h-100">

              <div class="post-img position-relative overflow-hidden">
                <img decoding="async" loading="lazy" src="${escapeHtml(site.image)}" class="img-fluid" alt="${escapeHtml(site.imageAlt)}" style="aspect-ratio:16/9;object-fit:cover;">
                <span class="post-date">${escapeHtml(site.cardDate)}</span>
              </div>

              <div class="post-content d-flex flex-column">

                <h3 class="post-title">${escapeHtml(post.meta.title)}</h3>

                <div class="meta d-flex align-items-center">
                  <div class="d-flex align-items-center">
                    <i class="bi bi-person"></i> <span class="ps-2">${escapeHtml(site.author)}</span>
                  </div>
                  <span class="px-3 text-black-50">/</span>
                  <div class="d-flex align-items-center">
                    <i class="bi bi-folder2"></i> <span class="ps-2">${escapeHtml(site.category)}</span>
                  </div>
                </div>

                <p>
                  ${escapeHtml(post.meta.excerpt)}
                </p>

                <hr>

                <a href="blogs/${site.blogId}.html" class="readmore stretched-link"><span>Read More</span><i class="bi bi-arrow-right"></i></a>

              </div>

            </article>
          </div><!-- End post list item -->`;
}

export function renderHomeCard(post) {
  const site = post.meta.site;
  return `          <div class="col-xl-4 col-md-6">
            <div class="post-item position-relative h-100" data-aos="fade-up" data-aos-delay="200">

              <div class="post-img position-relative overflow-hidden">
                <img decoding="async" loading="lazy" src="${escapeHtml(site.image)}" class="img-fluid" alt="${escapeHtml(site.imageAlt)}" style="aspect-ratio:16/9;object-fit:cover;">
                <span class="post-date">${escapeHtml(site.cardDate)}</span>
              </div>

              <div class="post-content d-flex flex-column">

                <h3 class="post-title">${escapeHtml(post.meta.title)}</h3>

                <div class="meta d-flex align-items-center">
                  <div class="d-flex align-items-center">
                    <i class="bi bi-person"></i> <span class="ps-2">${escapeHtml(site.author)}</span>
                  </div>
                  <span class="px-3 text-black-50">/</span>
                  <div class="d-flex align-items-center">
                    <i class="bi bi-folder2"></i> <span class="ps-2">${escapeHtml(site.category)}</span>
                  </div>
                </div>

                <hr>

                <a href="blogs/${site.blogId}.html" class="readmore stretched-link"><span>Read More</span><i class="bi bi-arrow-right"></i></a>

              </div>

            </div>
          </div><!-- End post item -->`;
}

function insertCard(html, sectionStartMarker, rowMarker, cardHtml, siteBlogId) {
  if (html.includes(`blogs/${siteBlogId}.html`)) {
    throw new Error(`Site HTML already links to blogs/${siteBlogId}.html; refusing to double-insert the card`);
  }
  const section = html.indexOf(sectionStartMarker);
  if (section < 0) throw new Error(`Section marker not found: ${sectionStartMarker}`);
  const row = html.indexOf(rowMarker, section);
  if (row < 0) throw new Error(`Row marker not found after section: ${rowMarker}`);
  const insertionPoint = row + rowMarker.length;
  return `${html.slice(0, insertionPoint)}\n\n${cardHtml}${html.slice(insertionPoint)}`;
}

export function insertBlogCard(blogHtml, post) {
  return insertCard(blogHtml, 'id="blog-posts"', '        <div class="row gy-4">', renderBlogCard(post), post.meta.site.blogId);
}

export function insertHomeCard(indexHtml, post) {
  return insertCard(indexHtml, 'id="recent-blog-posts"', '        <div class="row gy-5">', renderHomeCard(post), post.meta.site.blogId);
}

export function insertSitemapEntry(sitemapXml, post) {
  const url = `${SITE_ORIGIN}/blogs/${post.meta.site.blogId}.html`;
  if (sitemapXml.includes(`<loc>${url}</loc>`)) return sitemapXml;
  const entry = `<url>
  <loc>${url}</loc>
  <lastmod>${new Date().toISOString()}</lastmod>
  <priority>0.80</priority>
</url>
`;
  return sitemapXml.replace('</urlset>', `${entry}</urlset>`);
}
