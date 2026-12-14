# JOYEE 官网 · 部署包说明

这个文件夹就是**可以直接上传的网站根目录**：把 `joyee-deploy/` 里的全部内容上传到主机根目录即可，
**不要**再多套一层 `en/`（原仓库的结构是 `en/` 作为站点根，这里已经把它拍平了）。

- 入口文件：`index.html`
- 页面数：58（8 个主页面 + 42 个产品详情 + 8 篇博客）
- 依赖：纯静态，无构建、无 Node、无后端
- 表单：走 Formspree（`https://formspree.io/f/xldljwzk`），不需要服务器
- 相对原仓库的改动：50 个内页（products/ + blogs/）的页脚 logo 死链 `href="index.html"` → `href="../index.html"`；
  新增 `netlify.toml` / `vercel.json` / `_redirects` / `_headers` / `.nojekyll` 五个部署配置

---

## 方式 A：Netlify Drop（最快，约 5 分钟）

1. 打开 https://app.netlify.com/drop
2. 把**本文件夹**整体拖进页面（或拖 `joyee-site.zip`）
3. 拿到临时域名 `https://xxxx.netlify.app`，先在里面点几个页面确认没问题
4. Site settings → Domain management → Add custom domain → 填 `www.joyeequipment.com`
5. 按页面提示去阿里云 DNS 添加记录（见下方 DNS 表）
6. 等 1–10 分钟，Netlify 自动签发 HTTPS 证书

## 方式 B：Cloudflare Pages / Vercel（连 Git，改一次自动发一次）

Cloudflare Pages：Workers & Pages → Create → Pages → Connect to Git →
选 `tangcundi/joyee`（私有仓库需授权）→ Framework 选 `None` →
**Build command 留空、Build output directory 填 `en`** → Deploy。

Vercel：Add New → Project → 选仓库 → Framework 选 `Other` →
Build Command 留空、Output Directory 填 `en` → Deploy。

> 两种方式都必须在仓库根目录之外补一个配置文件（本包里的 `netlify.toml` / `vercel.json` 已写好），
> 否则默认会去发布仓库根目录，页面会 404。
> 也可以先把仓库整理成「站点文件在根目录」，就不必配置输出目录了。

## 方式 C：阿里云 OSS + CDN（国内访问快，需要备案）

1. OSS 新建 Bucket（地域建议华东1/华北2，读写权限「公共读」，开启「静态网站托管」，
   默认首页 `index.html`，错误页可设 `index.html`）
2. 把本文件夹内容上传到 Bucket 根目录
3. 绑定自定义域名 `www.joyeequipment.com`，开启 HTTPS 证书
4. CDN 加速域名指向 OSS，回源 HOST 设为 `www.joyeequipment.com`
5. **国内节点必须完成 ICP 备案**；不想备案就把 CDN 节点选在境外

---

## DNS 记录（域名当前托管在阿里云：dns1/dns2.hichina.com）

| 主机记录 | 类型 | 值（示例） | 说明 |
|---|---|---|---|
| `www` | CNAME | `xxxx.netlify.app` / `项目.pages.dev` | 主站入口 |
| `@` | A | `192.0.2.1`（按主机商给的值） | 若主机商要求 A 记录 |
| `@` | URL 转发 | `https://www.joyeequipment.com` | 让裸域名 301 跳到 www |
| `_dmarc` / `TXT` | TXT | 按需 | 邮件送达率，建议补 SPF |

注意：**根域名（`@`）不能直接 CNAME**，所以要么用 A 记录，要么用阿里云的「显性 URL 转发」把
`joyeeequipment.com` 跳到 `www.joyeeequipment.com`。

---

## 上线后检查清单

- [ ] `https://www.joyeequipment.com/` 能打开，锁图标正常
- [ ] `http://` 自动跳 `https://`
- [ ] 裸域名 `joyeeequipment.com` 跳 `www`
- [ ] `/about.html`、`/product_oil_energy.html`、`/products/product_Gate_valves.html`、`/blog.html` 都能打开
- [ ] 联系页表单提交一次，确认 Formspree 后台能收到（`formspree.io` 控制台）
- [ ] GA4 实时报告能看到自己的访问（`G-BDZ67RDMYB`）
- [ ] `sitemap.xml` 里的域名与实际一致，提交到 Google Search Console / Bing Webmaster
- [ ] `robots.txt` 可访问，`Sitemap:` 指向正确
- [ ] 右下角 LiveChatAI 能弹出（目前只在 8 个主页面装了，商品详情页没有）
- [ ] 手机上打开首页、产品页各看一遍（当前无横向溢出）

## 建议顺手做的优化（不影响上线）

1. 删掉 `assets/img/hero-carousel - Copy/`、`assets/img/projects/`、`assets/img/team/`、`assets/img/blog/` 里
   未被引用的 55 张图（约 6.2 MB）
2. 首页目前 8.9 MB、博客 6.1 MB，图片全尺寸直出且没有 `loading="lazy"`；
   批量转 WebP + 加懒加载，可降到 1.5 MB 以内
3. 42 个产品详情页没有询价按钮/表单，建议加一个固定侧栏询价框（复用 Formspree 端点）
4. 替换模板遗留的假证言（Saul Goodman / Sara Wilson）
