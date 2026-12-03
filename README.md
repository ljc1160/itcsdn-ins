# INS 技术雷达

`ins.itcsdn.com`：面向开发者的 AI 前沿、开源项目、技术资讯与工具发现站。主域名 `itcsdn.com` 承载「华夏长歌」品牌官网，此项目独立部署。

## 本地运行

```bash
npm ci
npm run dev -- --port 3002
```

也可以用本地入口脚本，上下键选择或直接带参数：

```bash
bash deploy/start.sh          # 菜单：本地调试 / 构建预览
bash deploy/start.sh dev      # Next.js 开发服务器（3002），原创内容直连 api.itcsdn.com
bash deploy/start.sh preview  # 构建并预览静态导出（4179，需要 Python 3）
```

## 构建和部署

```bash
npm run build
```

产物在 `out/`，包含完整页面正文、12 页归档（随内容数量自动变化）、RSS、robots 和站点地图。可部署到 Nginx、Pages 或其他静态托管。Nginx 示例见 `deploy/ins.nginx.conf`，HTTPS 和 DNS 由实际服务器环境配置。

服务器上只需执行一次：

```bash
cd /home/itcsdn-ins && git pull --ff-only && bash deploy/deploy.sh
```

脚本会自动把每日 05:00 的定时任务写入 crontab（已配置则跳过，旧的同名任务会被替换），随后立即部署一次。之后每天凌晨 5 点自动拉取源码、在本机重新抓取文章、校验数据新鲜度并构建。抓取结果写入 `.cache/` 临时文件，不修改 CI 维护的 `data/articles.json`；单个来源失败时沿用 `data/articles.json` 中该来源的旧数据，整体抓取或新鲜度校验失败时保留上一次成功构建。日志会输出成功刷新的来源数量与沿用旧数据的来源，写入 `deploy/deploy.log`。

cron 通过 `/bin/bash -lc` 加载登录环境的 PATH（nvm 安装的 node/npm 需要）；服务器时区需为北京时间，否则 5 点按服务器时区执行。

Next.js 14 开发模式对 export + 动态参数存在兼容问题，因此 `next.config.mjs` 在开发时使用普通路由渲染，生产构建使用 `output: export`。无需迁移框架或增加数据库。

## 内容与界面

- `data/`：采集任务维护的 JSON，本次改版未修改。
- `src/lib/articles.ts`：原数据读取机制。
- `src/lib/site.ts`：域名、页面元信息、分类和日期格式。
- `src/components/ArticleExplorer.tsx`：本地关键词搜索、信源筛选、排序、分批阅读和空状态。
- `src/app/archive/[page]/page.tsx`：每 36 条生成可通过普通链接遍历的完整归档。
- `src/app/feed.xml/route.ts`：最近 100 条内容的 RSS 订阅。
- `src/app/sitemap.ts`、`robots.ts`：自动生成爬虫入口。
- `src/app/fonts/`：仓库已有的本地 Geist，不依赖境外字体服务。
- `DESIGN.md`：设计规范与本次实施档；继续采用现有白色、slate、Indigo tokens。

GitHub Actions 仍作为每 6 小时的备用采集，并将数据提交到 `main`；ECS 每日部署不再依赖该定时任务是否准时触发。GitHub Trending 页面只有榜单日期，没有每篇文章的发布时间，因此列表使用北京时间当天零点排序，并单独记录实际抓取时间用于新鲜度判断。界面呈现每篇文章的发布日期。观点及内容版权归原作者。

## SEO 与迁移

每个页面独立维护 Title、Description、Canonical、Open Graph 与 Twitter。域名固定 `https://ins.itcsdn.com`，首页 WebSite、分类页 CollectionPage 与 BreadcrumbList 均为实际内容建模，不将外部文章标记为本站原创。

上线前配置 ins 域名和 HTTPS，提交 `https://ins.itcsdn.com/sitemap.xml`；验证原主站 `/ai`、`/opensource`、`/news`、`/about` 的路径对应关系后再配置精确 301/308。主域名 `/` 继续用于华夏长歌，不做全站重定向。DNS、证书、旧站迁移与上线发布未在本次本地改版中执行。

验证记录见 `docs/01-features/20261117-ins-redesign/06-ins-redesign-task.md`。


## 原创专栏

在 ITCSDN 管理平台的「原创专栏」维护文章。首页与 `/columns` 首屏使用构建时读取的数据，页面加载后由浏览器直接请求 `GET /api/public/ins/articles` 刷新，因此发布、下架或修改导读后刷新页面即可生效，不需要等待再次构建。

构建阶段可用 `PLATFORM_API_ORIGIN` 指定初始数据来源；浏览器运行阶段默认连接 `https://api.itcsdn.com`，可通过 `NEXT_PUBLIC_PLATFORM_API_ORIGIN` 覆盖。Console API 的公开只读 CORS 自动允许 `https://*.itcsdn.com`，本站及后续子站无需单独配置。接口不可达时保留首屏数据；首次构建没有数据时显示空状态。
