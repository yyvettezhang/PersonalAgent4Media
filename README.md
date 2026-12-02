# PersonalAgent4Media · TeaFlight 社媒运营工作台

多渠道、多账号的社媒运营 Demo，管理从选题到外部制作交接、审核、发布登记、数据回收与复盘的流程。

- [打开 Demo](https://yyvettezhang.github.io/PersonalAgent4Media/)
- [打开独立图文使用说明书](https://yyvettezhang.github.io/PersonalAgent4Media/guide/)
- [公开数据来源与口径](DATA-SOURCES.md)

## 当前能做什么

日常入口为工作总览、选题库、内容任务、排期日历、数据复盘。可以查看全团队或个人任务，筛选渠道和账号，沿同一内容任务完成选题要求、外部脚本审核、交付物登记、成片组合审核、人工发布登记与独立核验，再导入指标并创建下一条任务。

支持抖音、小红书、Instagram、Reddit 的演示账号。参考评分只用于记录判断，不设置发布分数门槛；脚本与成片在外部工具制作。

“找爆款参考”默认展示 2026-11-26 至 2026-12-02 发布的 12 条内容：8 条抖音线索、4 条 Instagram 第三方记录。其中 3 条达到本次高互动初筛（累计浏览 ≥ 10 万或点赞 ≥ 1 万），不代表官方爆款榜。每条均区分作品发布日期、采集时间、指标截止日和核验范围。小红书与 Reddit 本期没有可核验作品，不用旧内容补位。

原有 18 条内容保留在历史 / 日期未核验视图；另有 84 个英文维基百科逐日阅读数据点。详见[本期参考清单](WEEKLY-REFERENCES.md)和[数据口径](DATA-SOURCES.md)。这是一份人工核验快照，尚未接入定时采集。

## 分享与使用边界

这是静态演示应用，GitHub Pages 发布后，任何拿到网页地址的人都能访问和操作。GitHub 仓库页展示代码，在线体验应使用上面的 Demo 链接。

每位访问者的任务与记录保存在各自浏览器的 localStorage，上传文件保存在 IndexedDB。角色切换是权限流程演示，不是真实登录或服务端权限控制；不同同事之间不会自动共享任务和数据。更换设备、浏览器或清除站点数据会影响本地记录。

尚未接入真实平台发布、账号授权、平台自动数据回收、AI 自动评分或多人共享数据库。页面不会向平台真实发布内容。正式多人使用需要补充身份验证、服务端权限、共享数据库和文件存储。

从原 Demo 地址切换到 GitHub Pages 属于不同站点，浏览器不会自动迁移原地址中的任务和上传文件。

## 本地运行

无需安装依赖或构建，使用现代浏览器。

```bash
python3 -m http.server 8743 --bind 127.0.0.1 --directory docs
```

打开 `http://127.0.0.1:8743/`；说明书位于 `/guide/`，是独立页面，没有嵌入工作台。

## 修改与发布

GitHub Pages 发布源：`main` 分支的 `/docs` 目录，使用 GitHub 的分支发布流程。提交到 `main` 后，GitHub 会自动重新发布。

若重新配置，在仓库 **Settings → Pages** 中选择 **Deploy from a branch → main → /docs → Save**。发布执行情况可在仓库 Actions 查看。

目录结构：

```text
docs/                     可直接发布的 HTML、CSS、JavaScript
  index.html              Demo 入口
  model.mjs               任务、审核、发布和指标规则
  meeting.mjs             周期、脚本、评分与校准规则
  flow.mjs                状态与下一步
  public-data.mjs          公开参考及站外趋势
  data/                   带来源的公开数据快照
  guide/index.html        图片内嵌的独立使用说明书
DATA-SOURCES.md            数据来源及使用范围
*-tests.mjs / tests.mjs   验证脚本
```

使用 Node.js 22 或更新版本运行已有检查：

```bash
node tests.mjs
node meeting-tests.mjs
node flow-tests.mjs
node public-tests.mjs
node render-tests.mjs
```

`render-tests.mjs` 检查页面与事件衔接，不替代真实浏览器视觉验收。图文说明书内的截图来自 2026-12-02 当前版本在独立本地演示环境中的实际操作；文档内新增的任务、作品及指标为教学样例。

本仓库是独立的 GitHub 副本。修改这里不会自动同步到原来的 ChatGPT Site，后续以本仓库为入口维护和发布即可。
