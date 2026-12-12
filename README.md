# MoFlow 墨流

一个 Typecho 主题：奶油纸面、墨色文字、朱砂强调，信息流式首页；另附一套同语言的**后台皮肤**，把 Typecho 原生后台换成与前台一致的纸墨体系，并重做了编辑器与列表交互。

- 演示站：<https://demo.baicat.me>
- 作者博客：<https://blog.baicat.me>
- 版本：2.9.11（后台皮肤同号；基于 BooAdmin 1.3.8 改写）

<p align="center">
<img src="docs/screenshots/home.jpg" width="230" alt="前台首页">
<img src="docs/screenshots/admin-dashboard.jpg" width="230" alt="后台仪表盘">
<img src="docs/screenshots/admin-editor.jpg" width="230" alt="后台撰写页">
</p>

## 包含什么

| 目录 | 内容 | 是否必需 |
| --- | --- | --- |
| `usr/themes/moflow/` | 前台主题 | 是 |
| `admin/` | 后台皮肤（整目录替换 Typecho 的 `admin/`） | 否，可只用主题 |

后台皮肤单独发在 [MoFlow-Admin](https://github.com/WoamHuman/MoFlow-Admin)，那个仓库只包含 `admin/`，适合已经装了主题、只想换后台的情况。

## 安装

先备份：线上 `admin/`、`usr/themes/moflow/` 与数据库各留一份。

1. **主题**：把 `usr/themes/moflow` 放到站点 `usr/themes/moflow`，后台 → 外观 → 启用 MoFlow。
2. **后台皮肤（可选）**：把站点原来的 `admin` 改名为 `admin.orig`，再把本仓库的 `admin` 放进去。
   皮肤是**整目录替换**，只适配 Typecho 1.3.0；升级 Typecho 核心后需要重新合并，不要直接覆盖。
3. 后台 → 设置 → 基本设置，把站点地址改成真实域名。
4. 后台 → 外观 → 设置，配置 logo、头像、头图、歌单、社交链接等。

## 环境与依赖

- Typecho 1.3.0（皮肤）；主题本身兼容 1.2 / 1.3
- PHP 8.1 以上，MySQL 或 SQLite
- 浏览器：Chrome / Edge 105+、Safari 15.4+（设置页对齐用了 `:has()`，更老的 WebView 只是有 4px 偏移）
- 外部资源（仅后台皮肤）：
  - Font Awesome 7.2.0、ECharts 5.5.0 —— `cdn.garfieldtom.cool`
  - KaTeX 0.16.38 —— `cdn.jsdelivr.net`
  - Google Fonts（Inter / Noto Sans SC / JetBrains Mono / Cascadia Code）—— `fonts.googleapis.com`
  - 前台主题不依赖外部 CDN（代码高亮自带 Prism 1.29）
- 服务器访问不到上面几个域名时：把资源下到本地，替换 `admin/header.php`（Font Awesome、ECharts、字体）与 `admin/editor-js.php`、`admin/preview.php`（KaTeX）里的地址前缀即可，逻辑不变。

## 相比上游 BooAdmin 1.3.8 改了什么

- **全屏统一到 zen**：隐藏两个原生全屏按钮，zen 开关占工具栏第 14 格，`Ctrl+J` 改接 zen，`Esc` 顺序为「弹层 → zen → 上游全屏兜底」。原来两套全屏机制能同时激活、进了出不来。
- **编辑器**：操作条吸顶、正文随内容增高、抓手可拖拽且拖出的高度在输入与进出全屏后保留。
- **列表**：计数徽章改为纯数字；标签页不抢焦点；评论页邮箱/IP 去掉打码虚线；卡片勾选框对齐。
- **配色**：浅/深强调色对比度过 AA（浅色 5.54 / 5.64 / 4.81，深色 5.06 / 5.00）；补齐深色 loader 图。
- **品牌**：页脚、登录页、关于弹层共用 `admin/common.php` 里的常量；去掉上游捐助入口。
- **前台**：分页字号字重、320 窄屏站名截断、深色强调色同步。

逐条改动与实测数据见 [CHANGELOG.md](CHANGELOG.md)；前台的版式、交互与目录结构见 [`usr/themes/moflow/README.md`](usr/themes/moflow/README.md)。

## 已知限制

- 后台皮肤是整目录替换，跟随 Typecho 核心升级需要手工合并；不保证兼容 1.3.0 以外的版本。
- Safari 与微信 WebView 未做实机测试。
- 横屏 844×390、200% 缩放只覆盖了仪表盘；管理评论/用户与部分设置页的 390 溢出未逐页取证。
- zen 按钮靠轮询挂载到工具栏；若第三方插件重建编辑器按钮行，按钮可能消失（刷新恢复）。
- 「分类页不显示分类描述」是刻意规避 Typecho 1.3 + PHP 8.2 下的 TypeError，不是漏做。
- 浏览量基于文章自定义字段 `views`，同一 cookie 当天去重，不是精确 UV。

## 许可与致谢

整体按 **GPL-3.0** 分发，全文见 [LICENSE](LICENSE)。

后台皮肤基于 [little-gt/BooAdmin](https://github.com/little-gt/BooAdmin) 1.3.8 改写（上游为 GPL-3.0）。视觉体系、移动端布局、编辑器交互与列表组件做了较大调整，但仍属衍生作品，保留同一许可与上游署名。`admin/common.php` 里 `BOOADMIN_VERSION` 保留上游版本号作为合并基线，界面显示用 `MOFLOW_ADMIN_VERSION`。

## 目录

```
admin/                  后台皮肤（替换站点 admin/）
usr/themes/moflow/      前台主题
LICENSE                 GPL-3.0
CHANGELOG.md            改动记录
```
