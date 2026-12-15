# JOYEE 定时发布博客

GitHub Actions 在北京时间每周六 09:23 发布一篇英文博客。按日期轮换石油行业新闻、油田设备科普及建材科普，2026-12-19 从石油行业新闻开始。

工作流通过两个独立的合格媒体阅读原文，用 DeepSeek V4.1 Flash（`deepseek-flash`）的 `max` 推理级别选题、撰写及复核。正文为 1,200–1,600 词，使用 JOYEE 的文章模板、作者、图片和联系入口。正文标出两家出处，每条已标注的事实可在审校文件中追溯至原文段落。引用和事实复核均通过才提交并部署，部署后检查文章、博客列表和站点地图。

仓库 Actions Secret `DEEPSEEK_API_KEY` 仅注入写作步骤。定时任务使用 GitHub 为当次任务签发的令牌提交，Pages 由 Actions 部署。Actions Variable `BLOG_PUBLISH_WEEKLY` 设为 `true` 后开启定时发布。

在 **Actions → Weekly industry blog and Pages → Run workflow** 选择：

- **preview**。生成候选稿和 `editorial-review-<日期>` 审校下载项。可填写北京时间日期以使用当日类别。
- **deploy-current**。重新部署当前 `main` 内容，适用于已经提交但尚未公开的文章。

定时发布按 `blogs/blog-details-YYYYMMDD.html` 区分日期。重跑同一个周六会部署已提交的页面。怀疑事实或引用有误时，可查看审校文件和 Actions 日志。如果当周合格信源不足，工作流会失败并保留已有站点内容。

选题和图文样式分别维护在 `config/rotation.json`、`config/worker.json` 与 `templates/blog-detail.html`。信源范围、独立出处数量和时效规则在 `config/source-policy.json` 中维护。
