# JOYEE INTERNATIONAL — 官网静态站

JOYEE（北京）外贸官网：油田钻采设备 / 建材 / 工业激光三条产品线。
纯静态站点，无构建步骤、无后端，58 个页面由 HTML + Bootstrap 模板手写而成。

## 目录结构

```
index.html                     首页
about.html                     关于我们
services.html                  服务
blog.html                      博客列表（8 篇）
contact.html                   联系我们（需联网，表单走 Formspree）
product_oil_energy.html        产品线一：油田装备（25 个产品）
product_building_materials.html 产品线二：建材（5 个产品）
product_laser.html             产品线三：激光设备（12 个产品）
products/                      42 个产品详情页
blogs/                         8 篇博客详情
assets/css/main.css            全站样式
assets/js/main.js              交互（导航、轮播、动画、计数器）
assets/img/                    图片
assets/vendor/                 Bootstrap / Swiper / AOS / GLightbox / Isotope 等本地依赖
404.html                       自定义 404 页
sitemap.xml / robots.txt       搜索引擎用，域名 joyeequip.com
CNAME                          GitHub Pages 自定义域名
netlify.toml / vercel.json     备用托管平台的配置（GitHub Pages 不使用）
_headers / _redirects          备用托管平台的缓存与跳转规则（GitHub Pages 不使用）
```

## 当前部署

- 线上地址：<https://joyeequip.com>
- 托管：GitHub Pages（仓库 `komalkenny-create/joyee-site`，分支 `main`，根目录发布）
- DNS（阿里云云解析）：`@` 4 条 A → `185.199.108-111.153`，`www` CNAME → `komalkenny-create.github.io`
- HTTPS：GitHub 自动签发（Let's Encrypt），已开启强制 HTTPS

## 如何更新

改完文件后提交到 `main` 分支，GitHub 会自动重新构建（约 30 秒）：

```bash
git add -A
git commit -m "描述你的修改"
git push
```

也可以在 GitHub 网页上直接编辑文件，效果一样。

## 迁移到阿里云 OSS（可选）

`netlify.toml` 等配置与本仓库无关；迁移时把整站文件上传到 OSS Bucket（中国香港地域免备案），
开启静态页面托管（默认首页 `index.html`），绑定 `joyeequip.com`，然后把云解析的 A 记录改指 OSS 的 CNAME。
详见同目录的 `README-deploy.md`。

## 已知待办

- 42 个产品详情页没有询价表单/按钮
- 首页模板遗留的客户证言（Saul Goodman / Sara Wilson）需替换为真实客户
- 首页约 8.9 MB，图片未压缩、无懒加载，建议转 WebP
- 站内邮箱仍为 `info@joyeequipment.com`，与 `joyeequip.com` 域名不一致
