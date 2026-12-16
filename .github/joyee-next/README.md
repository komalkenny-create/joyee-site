# JOYEE 采购服务网站预览

直接用浏览器打开 `site/index.html`。页面默认英文，右上角可切换中文。图片、字体、表单逻辑均在本地。联系按钮会打开邮件草稿，也可复制正文。页面本身没有表单后端，不会自动发送或存储买方资料。

## 页面结构

- 首页面向海外采购团队，说明 JOYEE 在中国为买方筛选供应商并协调定制和出口。
- 采购案例是主要内容，按供应商筛选、定制采购、质量检查、出口统筹进行筛选。点击案例可展开详情。
- 四个流程分别链接独立服务页。修改 `site/services.js` 的中英文内容后执行 `node build.mjs`。页尾保留公司简介和原站的联系渠道。
- 导航栏的 Insights 进入 `site/insights/index.html`。订阅入口供访客通过邮件申请，需人工确认，没有自动群发。单文件预览使用同一套内容，按链接在文件内部跳转。

## 周六采编与审核

GitHub 仓库中本项目位于 `.github/joyee-next`，工作流位于 `.github/workflows/joyee-insights.yml`。北京时间每周六 09:17 计划启动，实际开始时间受 GitHub 排队影响。日期检查按北京时间执行，逾日不再调用写作接口。周报覆盖上周六至本周五。过滤失效来源、重复链接和过期材料，尝试生成 5 至 8 则中英对照新闻，正文目标为英文 1200 至 1800 词。来源不足、数字或引文不符、复核未通过时停止。自动核对无法保证所有报道真实，需要编辑查看原文。

1. 打开 GitHub Actions 的 JOYEE Saturday sourcing weekly。选择当周运行，下载 weekly-review，打开 review.html。检查原文日期、单位、结论及中文译文，checks.json 供核对依据。仓库是公开的，审核产物有可能被其他 GitHub 用户下载。请勿在稿件中放入私密客户资料。
2. 通过后选择 Run workflow 的 approve。review_run 填运行页面地址中 runs 后面的数字，review_sha 填摘要所示的 64 位 SHA-256。归档会检查稿件是否与已审版本一致，提交到新版网站的 site/insights/issues.js，并输出 approved-preview。审核操作只处理已有稿件。首四期及之后均保留人工审核，后续可根据质量决定是否改为自动发布。
3. check 只用测试数据验证日期、引文、数字及离线构建。retry-saturday 仅供周六失败重试。采编仅使用既有的 GitHub Actions Secret，调用 deepseek-flash，思考强度 max。工作流不含 Pages 部署步骤，网站维护期间只生成和归档，不恢复旧站。正式上线时交付新版 site 目录，并衔接站点部署。

## 替换示例

六篇均为示例，配图只用于说明业务场景。每个项目在 `site/cases.js` 中维护一条记录。需要补充的内容见 `case-intake.md`。

1. 将可公开的项目图放入 `site/assets`。建议使用接近 5:3 的 WebP 或 PNG 图片，以小写英文、连字符和数字命名。修改记录的 `image` 文件名。
2. 按项目的主要采购需求填写 `category`。四个可选值分别是 `selection`、`custom`、`quality`、`export`。
3. 同步更新 `en` 和 `zh`。用 `title` 概括项目，`brief` 描述买方问题，`plan` 概述工作过程，`deliverable` 写明交付物，`result` 记录核实过的成果。
4. 客户确认文字、图片和实际结果可公开后，将该记录的 `sample` 改成 `false`。详情中会显示非空的成果，卡片会去掉示例标记。尚未核对的材料保留示例标记或先移出列表。
5. `site/app.js` 管理中英文界面文案及交互，`site/index.html` 管理页面结构与联系信息，`site/style.css` 管理布局和配色。

## 生成可转发的离线文件

在本目录中用 Node.js 运行 `node build.mjs`，输出 `JOYEE-preview.html`。无需安装依赖。仅需发送这个 HTML 文件即可预览。预览保留 noindex 标记，不包含任何发布任务。

## 素材

首页海运图为生成的说明性配图。标识和六张案例配图均取自 JOYEE 原站，未使用来访合影。各图不代表项目实绩。DM Sans 的字体许可见 `site/assets/OFL.txt`。
