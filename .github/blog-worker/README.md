# JOYEE GitHub Actions blog worker

这个 worker 在 GitHub Actions 中运行，不再依赖本机 DeepSeek Harness 会话。它使用：

- `DEEPSEEK_API_KEY`：仓库 Actions Secret，用于选题和写作；
- `GITHUB_TOKEN`：Actions 自动提供，用于推送分支和创建草稿 PR；
- 公开的编辑类垂直媒体 RSS / 栏目页作为信源。

## 每周流程

1. 每周六 09:30（Asia/Shanghai，cron `30 1 * * 6`）触发。
2. 按日期计算类别：以 2026-12-19 为第 2 类起点，依次 2 → 3 → 1。
3. 从允许的垂直媒体抓取候选文章，筛选、去重。
4. 用 DeepSeek 选题、读取原始段落、撰写英文初稿，并把每个事实句绑定到原文段落和逐字引用。
5. 运行本地校验器。引用无法逐字定位、字数不足、标题含数字、未标注数字等都会退回重写；最多重写两次。
6. 生成站点改动和一个自包含审校页 `review.html`。
7. 把审校页上传为 Actions artifact。
8. 推送分支并创建**草稿 PR**。不自动合并、不自动审批。

作者署名、图片、CTA 和站点分类在 `config/worker.json` 中维护。

## 人工审核与上线

1. 打开这次 Actions run 的 Artifacts 区域，下载 `editorial-review-<日期>.zip`。
2. 解压并打开 `review.html`。
3. 点击每条高亮事实句，对照右侧原文句子和完整段落。
4. 全部核对后，回到 GitHub：把这个草稿 PR 标为 **Ready for review** 并合并。
5. 合并到 `main` 是唯一的发布动作，GitHub Pages 会自动部署。不要带着未解决的审校问题合并。

审校页不会自动发布；云端模式下原先的“全部核对后发布”按钮被隐藏，改为“复制核对摘要”按钮。它记录的本地核对进度只供参考，真正的放行动作是合并 PR。合并后可用 `verify-live` 或直接打开站点确认。

## 手动触发

仓库 **Actions → Weekly blog draft → Run workflow**：

- `post_date`：可选，`YYYY-MM-DD`；留空使用当天（Asia/Shanghai）。用于重跑或补发时指定日期。
- `dry_run`：默认 **true**。为 true 时只生成并上传审校 artifact，不创建分支/PR。要生成草稿 PR，改成 false。

测试分支会用 `weekly-blog/<post_date>`。同一日期已经有分支时，不会创建重复 PR。

## 轮换与幂等

- 类别按日期决定，不依赖可变状态：锚点 `2026-12-19 = 2`，每 7 天在 2、3、1 之间轮换。
- 站点文件 ID 采用日期：`blog-details-YYYYMMDD.html`，避免周末并发时抢占序号。
- 同一日期已经存在文章页时，worker 会拒绝覆盖。需要重做某天时，请先关闭并删除对应的 PR/分支，再触发。
- 旧的本机 `joyee-blog-studio` 流程保留作人工备用；云端上线并验证后，本机 DSH 定时提醒已停用，避免同一周六产生两篇。

## 信源

类别 1（建材）目前读取：

- Plastics News RSS
- The Construction Specifier 的 Features feed
- Metal Architecture 的 Features / Articles feed

类别 2（石油新闻）目前读取：

- JPT Latest News
- Drilling Contractor feed

类别 3（设备）目前读取：

- Drilling Contractor Features feed
- JPT 的 coiled-tubing、artificial-lift、well-intervention、drilling-automation、sand-management-control、separation-treating 栏目页（排除 member-only / restricted 文章）

这些媒体都要求在 `config/source-policy.json` 中登记编辑门槛。默认每篇用一篇主信源，以便每个事实都能清晰回溯；后续需要多来源时，可以在 worker 里扩展为多个 `S*`。

GitHub runner 访问 Plastics News RSS 可能返回 403；worker 会记录该 feed 失败并继续使用其他合格信源，不会因为一个 feed 被拦截而让整个类别失败。

## 模型

- 默认模型：`deepseek-flash`。
- 切换模型：仓库 Settings → Secrets and variables → Actions → Variables 添加 `DEEPSEEK_MODEL`，例如 `deepseek-v4-pro`。
- API Key 只保存在 Actions Secret 中，不进入 worker 代码、PR、日志或站点文件。

## 常见失败

- `DEEPSEEK_API_KEY is not configured.`：仓库 Secret 缺失或名字错误。
- `No qualifying candidates...`：当天没有符合来源、关键词和时效的条目。检查是否 feeds 被改版或某周确实没有合适主题。
- `Draft did not pass validation...`：模型重写后仍无法通过引用/字数校验。查看 run 的日志；不会创建 PR。
- `Branch already exists`：该日期已有草稿。关掉旧 PR/分支后再重跑。
- PR 创建失败：检查 Actions 设置是否允许创建 pull request，以及 workflow 的 `pull-requests: write` 权限。
- `An article with site ID ... already exists`：该日期已经发布；不要覆盖。
