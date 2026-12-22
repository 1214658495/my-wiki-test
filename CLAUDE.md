# CLAUDE.md

本文件为 Claude Code 在本仓库中的长期参考, 记录技术栈, 目录结构, 关键模块, 常用命令, 开发约定和已知坑. 内容写在 Git 中以便团队共享.

> 本文件已合并 `AGENTS.md`(Codex 时期的接手指南, 被 `.gitignore` 忽略, 不进 Git) 的关键经验, 并按代码实际状态做了修正. 两份文件如有冲突, **以本文件为准**.

> 2026-11-04 接手复核：当前唯一开发目录为 `C:\Users\Lenovo\work\my-wiki-test`，旧 D 盘目录已弃用。Codex 和 Claude Code 均先读本文件；本机 `AGENTS.md` 只保留入口及本地约定。以下实测快照是本地代码状态，不代表线上部署或外部服务已验证。

## 一. 项目概况

- 类型: Docusaurus 3.7 静态文档站, 中英文双语
- 站点名: `SENSING WIKI`, tagline `Provide High-Quality Images for AI`
- 站点配置: `url: https://1214658495.github.io`, `baseUrl: '/'`, `trailingSlash: false`
- 自定义域名: `wiki.sensing-world.com`
  - ⚠️ `CNAME` 文件在**仓库根目录**, 不在 `static/`, 因此**不会被 `yarn build` 复制进 `build/`**. 线上域名实际由 GitHub Pages 仓库设置承载. 如果哪天域名掉了, 先查 Settings → Pages 的 Custom domain, 不要只看根目录 CNAME
- 部署: GitHub Actions, push 到 `main` 触发 `.github/workflows/deploy.yml`
  - 当前使用官方 Pages 流程: `actions/upload-pages-artifact@v3` + `actions/deploy-pages@v4`, Node 20
  - ⚠️ 文件顶部那段 `yarn deploy` + `GH_PAGES_DEPLOY` SSH key 的 workflow **已整段注释掉**, 是历史方案. 不要再按它排查部署问题
- 语言: 默认 `en`, 本地化 `zh-Hans`; 中文路径前缀 `/zh-Hans/`
- 运行要求: Node `>=18.0`(CI 用 20), 使用 `yarn`(仓库带 `yarn.lock`)
- 无单元测试, 验证依赖 build + serve + 浏览器交互

## 二. 技术栈

- 框架: `@docusaurus/core` 3.7.0 + `@docusaurus/preset-classic` 3.7.0
- React 19, MDX 3
- 搜索相关依赖: `docusaurus-theme-search-typesense` + Typesense DocSearch scraper；当前 `docusaurus.config.js` 未注册搜索主题或 Typesense 配置，不能视为已启用站内搜索
- PDF 预览: `pdfjs-dist` 4.10.38，客户端动态加载 legacy PDF.js 与 worker
- AI 集成: `@coze/api`, `jsonwebtoken`(Coze 聊天会话签名)
- 数据/交互: `papaparse`(解析 OSS CSV), `resend`(邮件), `typesense`(搜索客户端)
- 统计: footer 注入 `busuanzi.min.js`

## 三. 目录结构

```
.
├── docs/                          # 英文文档源(结构与排序的事实来源)
│   ├── *_category_.json           # 每个分类的 label / position / link / collapsed / customProps
│   ├── home.mdx                   # Wiki 首页, 仅挂载 WikiHome 组件
│   ├── 4_0_Resources.mdx          # 资源页, 挂载 DownloadCenter
│   └── 4_1_Product_Certifications.mdx # 产品认证清单页, 挂载 CertifiedProducts
├── i18n/zh-Hans/
│   ├── docusaurus-plugin-content-docs/
│   │   ├── current/               # 中文文档镜像, 结构与 docs/ 同构
│   │   ├── sidebars.js            # 生成产物, 勿手改
│   │   └── code.json              # i18n 翻译键
│   └── docusaurus-theme-classic/  # 主题文案翻译
├── src/
│   ├── data/
│   │   └── certifiedProducts.js   # 认证产品中英文单一数据源(静态兜底 + 搜索索引)
│   ├── components/
│   │   ├── WikiHome/              # 首页内容, PAGE_CONTENT 同时维护 en / zh-Hans
│   │   ├── DownloadCenter.js      # 资源页主组件, OSS CSV + lead API + SN 内参
│   │   ├── CertifiedProducts/     # 认证清单交互组件, 支持 OSS CSV/JSON 热更新与留资下载证书
│   │   ├── AIHomePanel/           # Wiki AI 聊天面板, 调 Coze
│   │   ├── AnnotatedImage/        # 百分比坐标图像标注，文字随 MDX 语言维护
│   │   └── HomepageFeatures/      # 备用 feature 卡组件
│   ├── pages/
│   │   ├── index.js               # 根路径按 locale 重定向
│   │   ├── ai-home.js             # Wiki AI 着陆页
│   │   └── pdf-viewer.js          # OSS PDF 站内预览页，支持中英文
│   ├── theme/
│   │   └── DocSidebarItem/Category/  # swizzle 自定义 linked category 行为
│   └── css/custom.css             # 站点样式, 品牌色, 导航图标(nav-icon-*)
├── static/                        # 静态资产(img/, .nojekyll) —— 注意: 这里没有 CNAME
├── CNAME                          # 根目录, 不进 build/, 见"项目概况"
├── api/                           # Vercel 风格 serverless 函数
│   ├── lead.js                    # 下载登记: 写飞书多维表 + Resend 邮件
│   └── coze.js                    # 签发 Coze 会话 JWT
├── scripts/
│   ├── translate-sync.js          # 中文翻译同步, 调 OpenAI GPT-4o
│   ├── product-visibility.cjs     # 产品下架: 扫描 hidden 分类, 产出 docs exclude 模式
│   ├── export-certifications-json.cjs # 从 certifiedProducts.js 导出 OSS certifications.json 并巡检 OSS 链接
│   ├── sync-certifications.py     # 旧飞书单表认证 diff 与单文件加水印工具
│   ├── wiki-base.config.json      # 飞书多维表格协同总表坐标(baseToken/tableIds, 不含密钥)
│   ├── sync-wiki-base.py          # 多人协同主同步引擎: 飞书多维表格 -> models.csv + certifications.csv + 增量水印 PDF(预留 OSS 直传)
│   ├── audit-models-csv.cjs       # 巡检线上/本地 configs/models.csv（重复、脏换行、非 HTTPS 与 404 死链）
│   ├── build-cert-manager.cjs     # 构建离线单文件可视化维护工具(models.csv + certifications.json + PDF 水印)
│   └── cache/file_hashes.json     # 翻译同步源文件哈希缓存
├── tools/
│   └── cert-manager/              # Wiki 资料可视化维护工具模板与离线 @cantoo/pdf-lib 引擎(不进入站点发布产物)
├── .github/workflows/deploy.yml   # GitHub Pages 部署
├── generate-sidebar.js            # 侧边栏生成主程序, 输出两份 sidebars.js
├── docusaurus.config.js           # 站点, 导航, i18n, 主题配置
├── sidebars.js                    # 英文侧边栏(生成产物)
├── typesense-scraper-config.json  # 搜索索引爬虫配置
├── .env.docsearch                 # Typesense scraper 凭据
├── AGENTS.md                      # 本机 Codex 接手笔记, 已被 .gitignore 忽略, 不进 Git
└── package.json
```

## 四. 关键模块职责

| 模块 | 职责 |
| --- | --- |
| `docusaurus.config.js` | 站点元信息, navbar(Wiki AI / Product Resources / GitHub / 语言切换), footer, i18n, Prism 主题; 顶部 import `scripts/product-visibility.cjs`, 在 `presets.docs.exclude` 注入隐藏产品目录 |
| `generate-sidebar.js` | 递归扫描 `docs/`, 根据 `_category_.json` 的 `position` / `link` / `collapsed` / `customProps.hidden` 和文档 frontmatter 的 `sidebar_position` 构建侧边栏; 合并中文 `_category_.json` 翻译标签; 分别写出英文和中文 `sidebars.js` |
| `scripts/product-visibility.cjs` | 递归扫描 `docs/`, 收集 `customProps.hidden === true` 的分类目录, 导出 `getHiddenProductDirectories()` 和 `getHiddenDocExcludePatterns()`; 被 `docusaurus.config.js` 消费 |
| `scripts/translate-sync.js` | 用文件哈希检测变更, 分批(默认 5 个/批)调用 OpenAI GPT-4o 翻译 `.md` / `.mdx` / `_category_.json`, 写入 `i18n/zh-Hans/.../current/`; 非 dry-run 末尾直接调用共享的 `generateSidebars()` |
| `src/pages/index.js` | 根路径按当前 locale 客户端重定向到对应文档首页(`/docs/home` 或 `/zh-Hans/docs/home`) |
| `src/components/WikiHome/index.js` | 首页内容唯一源, `PAGE_CONTENT.en` / `PAGE_CONTENT['zh-Hans']` 分别保存两套文案, CTA 和产品卡片入口 |
| `src/components/DownloadCenter.js` | 资源页: 从 Aliyun OSS CSV 取产品清单（同时兼容英文标准表头与飞书多维表格直出中文表头）, 登记打 lead API, 按 SN 取相机内参；支持 `?model=<型号>` 自动填充并搜索 |
| `src/components/CertifiedProducts/` | 产品认证清单: 使用 `src/data/certifiedProducts.js` 静态兜底 + 优先从 OSS `configs/certifications.csv` 热更新（同时兼容英文标准表头、飞书多维表格直出中文表头及旧 `configs/certifications.json`）；支持多认证/分类筛选、子型号反查及共享 `sensing_registered_user` 一次登记解锁水印证书 PDF 预览下载 |
| `src/pages/pdf-viewer.js` | `/pdf-viewer?file=<bucket 内相对 PDF 路径>`，中文 `/zh-Hans/pdf-viewer`；PDF.js canvas 逐页渲染、缩放、下载；依赖 OSS CORS 与 worker 加载 |
| `src/components/AnnotatedImage/index.js` | 图片上的区域框、编号和引线，坐标为百分比；`items` 和说明文字放在对应语言的 MDX 中，当前用于 EgoSense H6 用户手册 |
| `src/theme/DocSidebarItem/Category/index.js` | 自定义 linked category 行为, 点击文字进入入口文档, 独立 caret 控制折叠 |
| `api/lead.js` | 下载登记后端, 飞书多维表写入 + Resend 邮件通知 |
| `api/coze.js` | 使用环境变量签名 JWT，再向 Coze OAuth 接口换取 access token 返回前端；依赖 `COZE_CLIENT_ID` / `COZE_KEY_ID` / `COZE_PRIVATE_KEY` |

## 五. 常用命令

```powershell
# 开发预览(默认英文站点)
yarn start
# Windows 下遇到执行策略问题改用:
npm.cmd run start -- --host 127.0.0.1 --port 3000

# 构建静态站点(同时产出英文和中文)
yarn build

# 构建后预览(验证 en / zh-Hans 上线效果)
yarn serve

# 重新生成英文和中文侧边栏
node generate-sidebar.js

# 查看当前被下架(hidden)的产品目录
node -e "console.log(require('./scripts/product-visibility.cjs').getHiddenProductDirectories())"

# 只看中文需要同步的源文件, 不写盘
node scripts/translate-sync.js --dry-run

# 真正同步翻译(写中文文件 + 调 OpenAI, 需要 OPENAI_API_KEY)
node scripts/translate-sync.js

# 语法体检
node --check generate-sidebar.js
node --check scripts/translate-sync.js
node --check src/pages/index.js
node --check scripts/export-certifications-json.cjs

# 产品认证清单: 对比飞书最新总表差异(默认只读, 不改文件)
python scripts/sync-certifications.py --dry-run

# 产品认证清单: 增量下载缺失证书 PDF、加参考水印并导出 OSS JSON(输出在项目外 wiki_docs\Certifications\)
python scripts/sync-certifications.py --pack

# 产品认证清单: 从当前 certifiedProducts.js 导出 OSS certifications.json 并巡检线上 OSS 证书与 JSON 状态
node scripts/export-certifications-json.cjs --out "C:\Users\Lenovo\work\wiki_docs\Certifications\OSS_upload_latest\configs\certifications.json" --check-oss

# 多人协同主入口: 从飞书多维表格《SENSING Wiki 资料协同总表》只读预检 / 一键生成 OSS 上传包（models.csv + certifications.json + 增量水印 PDF）
python scripts/sync-wiki-base.py --dry-run
python scripts/sync-wiki-base.py --pack
# 可选: 同步回仓库静态兜底（准备发版提交时用）；未来拿到阿里云 RAM AK/SK 后可加 --upload-oss 直传 OSS
python scripts/sync-wiki-base.py --pack --sync-repo

# 产品资源清单: 巡检线上或本地 configs/models.csv（死链/非 HTTPS/脏换行/重复型号）
node scripts/audit-models-csv.cjs

# Wiki 资料维护工具: 重新生成面向非技术文员的单文件离线二合一工具 HTML（输出至项目外 wiki_docs\Certifications\SENSING-Wiki资料维护工具.html）
node scripts/build-cert-manager.cjs

# 搜索索引爬虫(容器, 需要 .env.docsearch)
yarn typesense-docsearch-scraper
```

无 `*.test.*` / `*.spec.*` 文件, 也没有 lint/typecheck 脚本. 主要验证手段是 `yarn build` + `yarn serve` + 浏览器交互检查.

⚠️ `node scripts/translate-sync.js`(不带 `--dry-run`) 会**真实写入中文翻译文件并消耗 OpenAI 额度**. 除非用户明确要求同步翻译, 一律只跑 `--dry-run`.

## 六. 开发约定

### 内容与结构

- **文档内容修改后自动同步与构建**：主动同步对应的中英文文档，并运行 `npm.cmd run build` 完成双语构建，无需用户重复提醒。同步按本次修改范围完成，不自动运行真实批量翻译；交付时报告构建结果。
- **分辨率与中文排版**：本批新一代产品及选型总览的像素尺寸统一写为 `1920(H) × 1200(V)`，明确水平 H / 垂直 V，并保留双目「每目」口径；正文、规格表、帧率和接入步骤保持一致。中文词语之间不留多余空格（如「与数据采集应用」），保留型号、英文术语及数学运算符所需的分隔。
- **规格数据核对**：修改或从其他型号复用产品页时，先按完整型号和镜头配置对照规格书或机械图，区分壳体尺寸、安装外廓与含镜头尺寸。检查同页概述、规格表、图示和选型入口，再同步中英文及同型号重复页面。构建只检查能否生成页面，不能验证规格值。
- **英文 `docs/` 是事实来源**: 新增, 改名, 调序优先在英文目录完成; 中文 `i18n/zh-Hans/.../current/` 跟随同构
- **不要手改生成产物**: 两份 `sidebars.js` 都是 `generate-sidebar.js` 的输出; 持久修复落在 `_category_.json`, frontmatter(`sidebar_position`), `generate-sidebar.js` 或 `scripts/translate-sync.js`
- **共享侧边栏生成逻辑**: `scripts/translate-sync.js` 已直接复用 `generate-sidebar.js` 导出的 `generateSidebars()`；修改生成逻辑应落在共享实现，不要重新复制一份到翻译脚本
- **侧边栏排序**以 `_category_.json` 的 `position` 和文档 frontmatter 的 `sidebar_position` 为准
- 侧边栏分组由 `generate-sidebar.js` 的 `buildSidebar()` 生成，中文构建的分类标签使用 `i18n/zh-Hans/docusaurus-plugin-content-docs/current.json`。Camera 直接显示 SerDes、MIPI CSI-2、全局曝光三个分类，其余现有五类在 Other Cameras 下。Embedded Vision 的四个 NVIDIA 入口放在同一个折叠分类下，Qualcomm 独立显示。
- 分类可通过英文 `_category_.json` 的 `customProps.sidebarRefs` 引用其他分类的文档。每项使用 `id` 与 `position`，与分类内文档的 `sidebar_position` 一起排序。生成器在中英文侧边栏均输出 Docusaurus `ref`，共用现有文档及 URL。
- **Linked category** 必须同时保留 `link.id` 和合理的 `items` 去重; 不要为了"修复"入口文档消失而删掉 `link`
- **首页改动**必须同时维护 `WikiHome` 的 `PAGE_CONTENT.en` 与 `PAGE_CONTENT['zh-Hans']` 两套内容
- 若将来接入飞书 FAQ 同步, 保持 "飞书为协作源, Markdown 为发布产物" 模式, 并在生成文件顶部加显式自动生成标记

### 首页与路由

- `/` 不渲染内容, 由 `src/pages/index.js` 按 locale 重定向: 英文 `/docs/home`, 中文 `/zh-Hans/docs/home`
- `docs/home.mdx` 及其中文镜像只负责挂载 `WikiHome`; 真正内容在组件里
- 首页稳定入口: `/docs/6_0_Robotics`, `/docs/1_0_Camera`, `/docs/intro`, `/docs/3_0_Data_collection_and_Playback`, `/docs/5_0_Vision_Core_SDK`, `/docs/4_0_Resources`, `/docs/ai`
- 首页链接统一走组件内的 locale-aware helper 处理中文前缀, **不要在中文分支手写一套独立路由**
- **中文术语**: Rolling Shutter 译为「卷帘曝光」, Global Shutter 译为「全局曝光」, 中文文档一律不用「快门」(含「卷帘快门 / 滚动快门 / 全局快门」); 表格行名用「曝光」或「曝光方式」. `scripts/translate-sync.js` 的翻译提示词已写入此约束
- **中文术语**: Camera 译为「摄像头」, 不用「相机」, 也不加「模组」(如「双目摄像头」而非「双目相机模组」); 仅固定术语保留「相机」: 事件相机, 深度相机, 相机标定, 相机内参 / 外参, 相机与 IMU 联合标定. 全站已统一
- **EGO 写法**: 对外文档中作为方案或产品名的 EGO 一律大写（如 `EGO Data Collection Solution`、HDC EGO H4 / H2）。URL、目录名、OSS 路径、文件名（如 `Ego-Foxglove-Layout.json`、`Ego-6/`）、设备热点名（如 `EgoH4-AP-XXXX`）、英文单词 egocentric 和品牌名 EgoSense 保持原样
- 中文内部链接使用 `/zh-Hans/docs/...`, **不要写 `.md` 后缀**; 硬编码 `/docs/...` 会跳回英文站点
- 导航项 `Wiki AI` / `Product Resources` 使用 `^/(zh-Hans/)?...` 形式的 `activeBaseRegex`, 修改 navbar 时保留中英文路径激活行为

### Product Resources 资源页

- 导航项名称已统一为 `Product Resources`(不是旧的 `Downloads`), 文案 / 侧边栏 / 中文翻译要一致
- 导航图标由 `src/css/custom.css` 的 `nav-icon-*` 类控制, 用 CSS mask + `currentColor`, 以保证 hover / active / 深色模式颜色一致. 改图标不要换成固定色 `background-image`
- 资源页依赖外部服务: OSS CSV（支持 `datasheetZhUrl` / `datasheetEnUrl` 中英文分列规格书与向后兼容 `datasheetUrl` 兜底，并同时兼容飞书多维表格直接导出的中文表头与短文件名自动补全；中文站优先中文规格书，英文站优先英文规格书，PDF 自动配对站内 `/pdf-viewer` 预览）, lead API, SN intrinsic 文件, `localStorage`
- ⚠️ `yarn build` 只能证明页面可构建, **不能证明 OSS / lead API / 下载 / 跨域链路可用**. 资源页改动必须补浏览器交互验证

### 产品认证清单维护（`4_1_Product_Certifications`）

- **结构与单一数据源**：中英文页面（`docs/4_1_Product_Certifications.mdx` 与中文镜像）位于侧边栏 `Product Resources` 下方（`sidebar_position: 51`），数据统一维护在 `src/data/certifiedProducts.js`，无需手改两份 Markdown 表格。
- **双模式热更新**：前端构建时将 `certifiedProducts.js` 打入静态 HTML（保证首屏秒开与本地站内搜索可索引全部主/子型号），运行时再静默优先拉取 OSS `configs/certifications.csv`（Excel 友好 UTF-8 BOM 格式，与 `models.csv` 统一；同时兼容脚本生成的英文标准表头与飞书多维表格直出的中文表头，即使飞书导出空白附件列也能通过 `高级元数据(勿手改)` 保留已有 OSS 水印证书路径；若 404 则兼容回退旧 `configs/certifications.json`，再回退静态打包数据）。
- **文员操作说明文档**：飞书文档《森云研发文员资料管理上传操作说明》（`https://autosensee.feishu.cn/docx/HPaPdQZpjotVuqxfxIycWVhOn1D`）已同步覆盖中英文独立规格书、水印证书规范、OSS 目录速查、`models.csv` 与 `certifications.csv` 的完整维护与上传步骤。
- **对外合规边界**：对外只上传经 `scripts/sync-certifications.py` 清洗命名并叠加 `FOR REFERENCE ONLY · SENSING TECH` 浅色水印的独立证书 PDF（`certifications/<Model>_<CERT>.pdf`）；严禁公开 `*_Report.pdf` 完整测试报告、`*_Photo lookup.pdf`、`*_Layout.pdf`、`*_Appearance Drawing.pdf`、代理商申请证书或内部飞书链接。RoHS 检测报告及无水印原件一律走 `support@sensing-world.com` 人工申请。
- **标准更新流程（推荐多人协同主路径）**：
  - **主路径（多人在线协同 · 飞书多维表格 → 一键同步 OSS，推荐）**：
    1. 业务/品质/技术支持多位同事直接在飞书多维表格《SENSING Wiki 资料协同总表》（`https://autosensee.feishu.cn/base/CXf1bHFoCawszEsy3pfcxi04nrL`，所在飞书云盘目录 `https://autosensee.feishu.cn/drive/folder/HJLHfGmDrlau4EdZ7OUcTOkkn0g`，配置位于 `scripts/wiki-base.config.json`）在线维护两张表：《产品资源总表》（`tblb65HLXwZqZFbW`）与《产品认证总表》（`tblak2SS6pZpXxWP`）；新证书直接把原版 `*_Cer.pdf` 拖进对应附件格即可，无需接触 OSS 或代码。
    2. 双击本机 `C:\Users\Lenovo\work\wiki_docs\Certifications\一键同步飞书到OSS上传包.bat`（或运行 `python scripts/sync-wiki-base.py --pack`），脚本自动读取两张表、清洗规范化 URL、对新增/替换的附件做增量下载与参考水印叠加、并发巡检全部资源链接，并在 `wiki_docs\Certifications\OSS_upload_base_<日期>\` 生成 `configs/models.csv`、`configs/certifications.csv`、增量 `certifications/*.pdf` 与中文上传指南。
    3. 将生成的上传包覆盖传到阿里云 OSS 对应目录即刻线上热生效；待以后开通受限阿里云 RAM 子账号 AK/SK 后，可直接在环境变量注入 `ALIYUN_OSS_ACCESS_KEY_ID` / `ALIYUN_OSS_ACCESS_KEY_SECRET` 并带 `--upload-oss`（或接入 GitHub Actions）实现全自动发布。
    4. 准备日常发版提交时，加 `--sync-repo` 同步更新 `src/data/certifiedProducts.js` 再 `npm.cmd run build`，保持站内静态搜索索引最新。
  - **备用离线路径（单人本地可视化工具）**：如遇无法访问飞书的离线应急场景，可双击 `C:\Users\Lenovo\work\wiki_docs\Certifications\SENSING-Wiki资料维护工具.html`（由 `node scripts/build-cert-manager.cjs` 生成）在浏览器本地完成编辑、加密证书加水印与导出。

### 产品临时下架

- 整个产品临时下架: **只**在**英文**产品目录的 `_category_.json` 加 `"customProps": {"hidden": true}`. 英文配置是中英文站点共同的可见性事实来源
- 生效链路: `scripts/product-visibility.cjs` 扫描 → `docusaurus.config.js` 的 `docs.exclude` 排除 → `generate-sidebar.js` 跳过该分类
- 下架后该目录不进中英文侧边栏, 也不进生产构建, 原 URL 返回 404
- **不要删除**英文文档, 中文翻译或图片资源
- 自然语言里的入口不会自动消失: 下架时用 `rg` 搜产品名, 手工清理总览页, 首页卡片, 导航和其他文档里的链接, 否则构建会报 broken link
- 恢复: 删掉 `hidden` 或设为 `false` → `node generate-sidebar.js` → 翻译 dry-run → 完整构建
- sDepth（`5_1_sDepth`）2026-12-01 重新上架：内容以 GitHub `SENSING-Technology/sDepth` 的 `readme.txt` / `readme_en.txt` 和飞书《sDepth介绍》为准，仅支持 Jetson AGX Thor（JetPack 7.2）+ S56C / S36（README 虽支持 S56，按用户 2026-12-01 要求页面不写 S56）；效果图与演示视频在 OSS `wiki-images/5_1_sDepth/sDepth/img|source`。页面写「已验证摄像头」并注明新一代 S56D / S56Y / S36A 适配验证中（用户 2026-12-01 确认）；Wiki 只保留介绍、性能、环境要求和压缩版快速开始，完整参数、标定、二次开发和 FAQ 链接到 GitHub `readme.txt` / `readme_en.txt`，不在 Wiki 重复抄写。产品名统一写 `sDepth`（不用 README 中的 `SDepth++`），小写的 `libsdepth.so`、`sdepth_api.h`、`sdepth_calib_convert` 是真实文件名，保持原样
- 当前已下架: `6_3_Data_Collection_Device` 下的 `EgoSense-H6`、`UMI-Camera`（2026-12-01 下架，2026-12-22 已将 `Ego-Stereo-Camera`、`Ego-Mono-Camera` 重新上架配合 `HDC EGO H4 / H2`）

### Robotics 文档

- `Robotic Camera`（中文「机器人摄像头」）下依次显示 `New Generation`（「新一代」）和 `Hot Products`（「热门产品」，2026-11-24 由 Existing Models / 原有型号改名）。两组各有双目和单目分类，新一代分组名称链接到选型指南，箭头展开型号分类。「热门产品」中的具体生命周期以型号说明为准。
- 新一代目录为 `docs/6_4_Robotic_Camera/`，`Overview.md` 是 linked category 入口；`Binocular_Camera/` 包含 `S56D.md`、`S56Y.md`、`S36A.md`，`Monocular_Camera/` 包含 `SYW2G_SYF2G.md` 和 `SYF3L.md`，以及新线束版 `M3A.md`，并复用原栏目中的 `SHW5G_SHF5G.md`。M3A 两版各有独立产品页，分别使用 OSS 的 `M3A/M3A.png`（新线束版）和 `M3A/M3A_Original.png`（原版）。中文保持同构；后续新增型号落在对应分类，不新增空白占位页，也不改动原有产品 URL。
- M3A 新线束版规格以 `飞书20261124-141349` 下的 `M3A规格书.pdf` / `M3A规格书-en.pdf`（2026 年 10 月 Rev1）为准。两份规格书有冲突，按用户 2026-11-27 确认：尺寸取 17 × 17 × 31.89mm（英文版首页的 25 × 25 × 27.9 是错的），帧率写 30fps（最高 60fps），不写触发延迟，防护等级写「前端 IP67；整机 IP54」，串行器仍为 MAX96717（规格书中的 Max9295A 不采用）。系统框图和新线束尺寸图分别为 OSS `M3A/M3A_System_Diagram.png`、`M3A/M3A_New_Harness_Dimensions.png`，上传包在 `飞书20261124-141349\OSS_M3A_20261127`。2026-11-27 用户反馈尺寸图有问题，中英文页面的「外形尺寸」章节已用 MDX 注释隐藏，图修正并上传后再取消注释（更新 `v=` 哈希）。原版 M3A 继续使用 `M3A_Dimensions.png` 和 `M3A_BlockDiagram.png`。
- SYF3L 对应规格书和驱动资料中的 SG3S11AFSK，规格采用 `SG3S11AFxK` 系列规格书 2026 年 9 月 Rev.3 的指定型号行与第 6 页机械图。该型号为 196° / 154°、MAX96717F GMSL2 3Gbps，规格书仅标注满足中心光学分辨率指标。
- 新一代规格以 `C:\Users\Lenovo\work\wiki_docs\huanghao\飞书20261124-141349` 下的 2026 年 10 月 Rev1 规格书为准（S56D / S56Y / S36A 双目及 SYW2G / SYF2G / SYF3L 单目，中英文各一份）。**对外页面不写传感器和 ISP 芯片型号**（如 VB1940、ISX031、AR0234、GW5200），只写规格书的通用描述：S56D / S56Y 为 5MP 2.25µm，S36A / SYF3L 为 2.95MP 3µm，SYW2G / SYF2G 为 2MP 3µm。串行器型号（MAX9295D / MAX96717 / MAX96717F）可保留。S56D 每目输出 2560 × 1984 @ 30fps RAW10，S56Y 为每目 2400 × 1800 @ 30fps YUV422。S36A 只有 1920 × 1536 @ 30fps 一种模式（旧版的 1080p60 已删除）。S56D 视场角 140° / 102°，S56Y 为 128° / 91°。防护等级写为「前端 IP67；整机 IP54」。SYW2G / SYF2G 温度为 -40～+85 / -40～+95℃。三款双目的 _B / _C 连接器为 SS-mini01，内置六轴 IMU，使用 Omni-Radtan 标定模型，不可直接复用旧款驱动与标定参数。SYF2G 视场按规格书 200°，不按素材目录名 H190 推断。
- 新一代图示统一使用 `https://sgword-service.oss-cn-heyuan.aliyuncs.com/wiki-images/1_0_Camera/1_10_Humanoid_Robotic_Camera/` 下的 OSS 图片，沿用 WebP 处理参数；三款双目的外形尺寸图按英文规格书维护，图片链接可使用内容哈希版本参数。按用户要求，项目内不再保留这批图片副本。外观共用图放 `New_Generation/`，其余按型号目录存放，尺寸图命名为 `<型号>_Dimensions.png`，机械图必须按型号核对。源资料及上传包保留在项目外的 `C:\Users\Lenovo\work\wiki_docs\huanghao\20261117`。新产品规格不代表目标平台驱动或整机集成已实测。
- 按用户 2026-11-24 要求，S56D、S56Y、S36A、SYW2G / SYF2G、SYF3L 页面加入规格书第 3 页的系统框图（System Diagram）。图片位于 OSS `<型号>/<型号>_System_Diagram.png`，SYW2G 与 SYF2G 共用 `SYW2G/` 下的同一张图，上传包放在 `飞书20261124-141349\OSS_System_Diagram_20261124`。双目页面保留 IMU 参数、出厂标定读取方法、外部接口和外形尺寸；Hardware Setting 中的 I2C 地址映射以及 IMU 相对 camera0 的设计位姿，暂不放入双目对外页面。
- Robotics 入口覆盖 Astra S56x 系列 / S36, 单目机器人相机, NRDCK, Jetson AGX Thor 机器人视觉方案, 人形机器人视觉方案
- **S56 命名坑**: `S56x` 是**系列名**, 系列下有两个型号 —— `S56`(130° HFOV, legacy, 正在淘汰) 和 `S56C`(140° HFOV, 新项目推荐). 写文档时不要把 S56x 当成单个型号
- 路由文件仍是 `docs/6_1_Camera/Binocular_Camera/S56.md`(title 为 `Astra S56x Series Stereo Camera`). **不要**因为显示名是 S56x/S56C 就重命名这个文件, 会断链
- 双目目录: `S36.md`, `S56.md`
- 单目目录 `docs/6_1_Camera/Monocular_Camera/`: `M3A.md`, `SHF3L.md`, `SHW3G_SHF3G.md`, `SHW3H.md`, `SHW5G_SHF5G.md`
- 中英文单目目录必须同构; 改英文目录时同步检查 `i18n/zh-Hans/docusaurus-plugin-content-docs/current/6_1_Camera/Monocular_Camera/`
- `docs/6_3_Data_Collection_Device/` 及中文镜像当前对外为 `HDC-EGO-H4/`、`HDC-EGO-H2/` 两个 linked category（各含产品页与独立的 `User_Manual.md`）以及配套的 `Ego-Stereo-Camera/`、`Ego-Mono-Camera/` 定制摄像头页（2026-12-22 恢复上架，按位置依次排在 H4、H2 之后，去除了 `EgoSense H6` 引用并统一 `EGO` 大写）；规格以 `wiki_docs/HDC_EGO/产品文档审核-202612010007` 的 V1.0 规格书为准，H4 / H2 用户手册分别参考飞书《HDC EGO H4 采集设备 · 用户手册》与《HDC EGO H2 Capture Device · User Manual》（后者附 EGO APP 使用说明书 PDF）。图片、规格书和上位机录屏放 OSS `6_3_Data_Collection_Device/HDC-EGO/img|source`，同步精度视频、EGOTool 安装包和 Foxglove 布局文件沿用 `Ego-6/source`。旧的 EgoSense H6 及 UMI 定制摄像头仍保持下架并保留文件。这部分也是 Robotics 的维护范围
- `docs/6_5_Portable_Robot_Data_Collection_Kit/`（中文「便携式机器人数采套件」，2026-12-01 新增）是与 EGO Data Collection Solution 并列的顶层 linked category（position 5），含 `Overview.md` 与 `User_Manual.md`。内容源为飞书《PC便捷数据采集方案》（wiki `XmsGwnVzmiFKJvkTsHvcxMq3nyc`）：PANDA PG2 × 2 + SHW5G-L × 2（一主一从）经外接供电 USB Hub 接 PC，Windows / Ubuntu 打开。图片与脚本在 OSS `6_5_Portable_Robot_Data_Collection_Kit/Portable-Kit/img|source`，上传包在 `wiki_docs\Portable_Robot_Data_Collection_Kit\OSS_upload_20261201`。飞书中带红框 / 箭头标注的截图未采用，上位机截图已裁掉含 ISP 型号的设备信息栏。2026-12-04 飞书截图更新为 1280 × 800 @ 60fps，页面帧率随之改为 60fps，4 张新图（上传包 `OSS_upload_20261204`）链接带 `?v=20261204`；但飞书附件 `panda_demo.zip` 中 `camera_viewer.py` 仍为 `TARGET_FPS = 50`，待更新附件
- Robotics 改动常同时牵涉 overview / 产品页 / 方案页 / 侧边栏. 改完至少检查中英文的 `6_0_Robotics`, `6_1_Camera`, `6_2_Vision_Solution`

### Windows 环境

- 推荐使用 `npm.cmd` / `yarn.cmd` / `.\node_modules\.bin\docusaurus.cmd`, 避免 PowerShell 执行策略阻断 `.ps1`
- 读取或写入中文文件显式使用 UTF-8, PowerShell 默认编码会乱码
- 搜索代码/文件优先使用 ripgrep 或 Grep 工具, 不要 `find`

### 验证流程

- `yarn start` 只能看英文开发站点, **无法完整代表双语上线效果**; 上线前必须 `yarn build` + `yarn serve` 检查 `/docs/...` 与 `/zh-Hans/docs/...`
- 涉及首页, 导航, 资源页, CSS 图标的改动, 必须补浏览器/DOM 可见性检查, 构建成功不等于功能正常; 只看 HTTP 200 不算验证
- 构建失败时优先排查顺序: Docusaurus broken link → MDX 语法 → 中文链接是否漏了 `/zh-Hans` 前缀 → 侧边栏生成结果 → 是否引用了已 hidden 的产品目录

### 提交前清单

1. `git status --short` 仅含预期文件
2. `node --check generate-sidebar.js`
3. `node --check scripts/translate-sync.js`
4. 改了路由/首页: `node --check src/pages/index.js`
5. `node scripts/translate-sync.js --dry-run` 看中文差异
6. `yarn build` 全量构建通过
7. 涉及多语言路由: `yarn serve` 检查 `/docs/...` 和 `/zh-Hans/docs/...`
8. 涉及首页/导航/资源页/CSS 图标: 补浏览器 DOM 可见性检查

## 七. 环境变量

| 名称 | 用途 | 用在 |
| --- | --- | --- |
| `OPENAI_API_KEY` | 调用 GPT-4o 翻译中文 | `scripts/translate-sync.js` |
| `COZE_CLIENT_ID` / `COZE_KEY_ID` / `COZE_PRIVATE_KEY` | 生成 Coze 会话 JWT | `api/coze.js` |
| 飞书多维表 + Resend 凭据 | 下载登记后端 | `api/lead.js` 当前存在硬编码，尚未完成环境变量迁移；不要复制其值到文档、日志或记忆 |
| `TYPESENSE_API_KEY` / `TYPESENSE_HOST` / `TYPESENSE_PORT` / `TYPESENSE_PROTOCOL` | 搜索 scraper 索引 | `.env.docsearch`(仅 scraper 容器使用) |

部署不再需要 `GH_PAGES_DEPLOY` SSH key —— 当前 workflow 走 GitHub Pages 官方 OIDC(`pages: write` + `id-token: write`), 旧的 SSH 方案在 `deploy.yml` 里已注释.

`.env.local`, `.env.development.local` 等已被 `.gitignore` 忽略, **不要把真实密钥提交进 Git**.

## 八. 外部依赖速查

- Aliyun OSS 产品清单: `https://sgword-service.oss-cn-heyuan.aliyuncs.com/configs/models.csv`
- Aliyun OSS 认证清单热更新配置: `https://sgword-service.oss-cn-heyuan.aliyuncs.com/configs/certifications.csv`（旧版 `configs/certifications.json` 保留兼容回退）
- Aliyun OSS 认证参考证书 PDF: `https://sgword-service.oss-cn-heyuan.aliyuncs.com/certifications/<Model>_<CERT>.pdf`
- Aliyun OSS SN 内参: `https://sgword-service.oss-cn-heyuan.aliyuncs.com/intrinsics/<SN>.txt`
- Lead API: `https://ai-api.sensing-world.com/api/lead`
- 浏览器 `localStorage` 键: `sensing_registered_user`
- 不蒜子统计: `//cdn.busuanzi.cc/busuanzi/3.6.9/busuanzi.min.js`

## 九. 已知非阻断构建警告

以下警告属于已知噪音, **不要误判为构建失败**, 但交付说明里应保留残余风险提示:

- `ws` 的可选依赖 `bufferutil` 缺失
- `ws` 的可选依赖 `utf-8-validate` 缺失
- Browserslist 数据过期(2026-11-04 本机提示 17 months old)
- 历史曾有 Docusaurus update check 无法写入 `C:\Users\Lenovo\.config`；本次未复现

另: 2026-11-04 翻译 dry-run 为新增 0 / 更新 48 / 未变 144。此结果按源文件与缓存哈希检测，不能直接等同于 48 份中文译文错误或过期；分类 JSON 和人工已同步但缓存未更新的文件需复核。

## 十. Agent 工作约定

- 动手前先 `git status --short`, 不要覆盖用户已有改动
- 搜索优先用 `rg` / `rg --files`, 不用 `find`
- 改任何文件前先判断它是**内容源**, **生成脚本**, **主题覆盖**还是**生成产物**; 改错层级的修复活不过下一次同步
- 中文文档改动注意 UTF-8 编码和 `/zh-Hans/` 链接形态
- 不要把 `--dry-run` 擅自改成真实同步
- 交付时如实说明: 哪些验证跑了, 哪些没跑, 残余风险是什么

## 十一. 2026-11-04 开发基线与后续入口

### 本次实测

- 分支 `main`，检查起点 `7f6169f`（2026-11-02，新增 PDF 阅读页及选型文档更新）；开始时工作树干净。本次只更新接手文档，没有改业务逻辑、执行真实翻译或部署。
- 本机 Node `v24.4.1`、npm `11.1.0`；CI 仍为 Node 20。这里只验证了本机已有依赖的构建，没有验证全新安装或 Node 20 的本地构建。
- `node --check`：`generate-sidebar.js`、`scripts/translate-sync.js`、`scripts/product-visibility.cjs`、`src/pages/index.js` 均通过。
- `npm.cmd run build` 退出码 0，中英文产物均成功。残余警告为 `ws` 两项可选依赖缺失、Browserslist 数据过期，并提示 Docusaurus 可升级；未进行依赖升级。
- `docs/` 有 116 份 Markdown/MDX、76 份分类 JSON；中文镜像有 117 份文档、77 份分类 JSON。数量含隐藏目录，数量差异需按路径复核，不能推断缺译。
- 当时隐藏产品为 `5_1_sDepth`（2026-12-01 已按 GitHub `SENSING-Technology/sDepth` README 与飞书介绍更新并重新上架）。已扫描 Git 跟踪的 JS/CJS/JSON/Markdown/YAML 文件，未发现 D 盘绝对路径引用。
- 本轮未运行 serve/浏览器交互，未验证 OSS、下载登记、邮件、Coze、Typesense、线上域名和部署状态。静态 Pages 构建不部署 `api/`，后端线上版本需单独确认。

### 已发现的维护点（代码静态分析，尚未修复）

| 维护点 | 证据与影响 | 后续落点 |
| --- | --- | --- |
| 凭据管理 | `api/lead.js` 存在字面量飞书 secret 和 Resend token；`.env.docsearch` 也在 Git 跟踪中，未读取或验证其中凭据有效性 | 单独迁移环境变量，并核实线上配置、凭据轮换及仓库历史处理范围 |
| PDF 参数与渲染 | `resolveFile()` 对文件名调用 `decodeURIComponent()` 未捕获异常；全页 canvas 渲染；容器变化未触发重新适配 | 输入校验与失败回退、长 PDF 性能和响应式复核 |
| 资源页可靠性 | `?model=` 在 `URLSearchParams` 解码后再次解码；本地登记 JSON 读取无容错；lead 请求未检查 `response.ok` | 参数/缓存容错与登记失败提示；避免无意改变登记和下载业务规则 |
| 翻译同步 | 分类 JSON 同步未更新哈希缓存；并发批次会分别读写共享缓存及 `current.json`，存在覆盖风险 | 专项梳理缓存提交与共享 JSON 写入；不要用真实批量翻译来做验证 |
| 语言与样式 | `DownloadCenter` 和 AI 面板仍有大量英文或固定色；`WikiHome` 中文仍有与术语约定不一致的“相机”用法 | 相关新功能同时补中英文、深色模式与交互验证 |
| 搜索与接手资料 | Typesense 尚未接入当前站点配置；README 仍为 Docusaurus 模板和旧部署说明 | 搜索作为独立功能确认；开发部署先遵循本文件与实际 workflow |

### 下一步功能开发的定位方式

- 产品选型、PDF 与下载：从中英文 `1_1_Serdes_Camera/GMSL_Camera/Camera_Selection.md` → `pdf-viewer.js` / `DownloadCenter.js` → OSS 或 lead API 梳理完整链路。
- Robotics / 采集设备：从 `6_0_Robotics`、`6_1_Camera`、`6_2_Vision_Solution`、`6_3_Data_Collection_Device` 及首页入口联合检查。
- Wiki AI：`docs/ai.mdx` 为导航主入口，`src/pages/ai-home.js` 为另一独立页面，两者复用 `AIHomePanel`；后端 access token 与浏览器会话需联合验证。
- 新功能按当前用户需求确定范围；上述维护点是分析结果，不代表已授权自动轮换凭据、升级依赖、重建搜索索引或批量翻译。
