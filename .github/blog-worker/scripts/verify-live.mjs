import { setTimeout as pause } from 'node:timers/promises';

const origin = 'https://joyeequip.com/';
const post = process.env.BLOG_PUBLIC_POST;
if (!/^blogs\/blog-details-\d{8}\.html$/.test(post ?? '')) throw new Error('A dated blog path is required');
const url = origin + post;
const paths = [post, 'blog.html', 'sitemap.xml'];

for (let attempt = 0; attempt < 20; attempt += 1) {
  try {
    const version = '?verify=' + Date.now();
    const [article, listing, sitemap] = await Promise.all(paths.map(async (name) => {
      const response = await fetch(origin + name + version, { signal: AbortSignal.timeout(10000) });
      return response.ok ? response.text() : '';
    }));
    if (article.includes('href="' + url + '"') && listing.includes('href="' + post + '"')
        && sitemap.includes('<loc>' + url + '</loc>')) {
      console.log('Public article, blog listing and sitemap verified:', url);
      process.exit(0);
    }
  } catch {
    // Wait for GitHub Pages and its cache to serve the new commit.
  }
  if (attempt < 19) await pause(10000);
}
throw new Error('Pages has not made the article and its links public: ' + url);
