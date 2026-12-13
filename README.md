# MoFlow 墨流

Typecho 主题，外加一套同风格的后台皮肤。米纸底、墨色字、一点朱砂。

前台是信息流：文章、图自然排版。后台把撰写页、列表和仪表盘重做了一遍——Typecho 原生后台还是桌面时代的布局，在手机上适配不足。

**[在线演示（免费鸡可能会慢一点）](https://demo.baicat.me)** · [更新记录](CHANGELOG.md) · [只要后台皮肤 → MoFlow-Admin](https://github.com/WoamHuman/MoFlow-Admin)

<sub>展示页里的截图可能落后于当前版本，实际界面以演示站为准。</sub>

后台也可以进去看：[demo.baicat.me/admin](https://demo.baicat.me/admin)，账号 `guest` / `moflow-guest`（贡献者权限：仪表盘、文章列表、撰写页都能看，改不了别人的文章与站点设置）。

<p>
  <a href="docs/preview-light.md"><img src="docs/assets/btn-light.svg" alt="浅色展示"></a>
  <a href="docs/preview-dark.md"><img src="docs/assets/btn-dark.svg" alt="深色展示"></a>
</p>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/home-dark-desktop.jpg">
  <source media="(prefers-color-scheme: light)" srcset="docs/screenshots/home-light-desktop.jpg">
  <img alt="MoFlow 首页，随系统深浅色切换" src="docs/screenshots/home-light-desktop.jpg">
</picture>

## 特性

<details>
<summary>完整功能清单</summary>

**前台**

- 桌面三栏：导航 / 信息流 / 侧栏；窄屏收成抽屉，播放器悬浮在右下，不遮正文。
- 信息流自动取正文首图做缩略图，连续多图成组，没有图就排成纯文字卡片。
- 文章页：章节导航点、图片灯箱、代码高亮加复制按钮、嵌套引用。
- 深浅两套配色，跟随系统，可手动切换。
- 侧栏自带热门文章、最新评论、标签云；另有服务器探针页、社交链接和简易播放器。

**后台**

- 仪表盘：文章、评论、待审、分类四张卡片，内容趋势柱状图与分布环图（ECharts）。
- 文章列表：表格 / 卡片两种视图，标题、分类、评论数徽章，窄屏下不出现横向滚动。
- 撰写 / 预览同页切换；标签页不再自动抢焦点；评论页邮箱、IP 直接显示，不打码。
- 撰写页工具栏吸顶、正文可拖高、zen 全屏写作，详见下节。

</details>

## 前台

<table>
  <tr>
    <td><img src="docs/screenshots/home-dark-desktop.jpg" alt="深色首页"></td>
    <td><img src="docs/screenshots/article-code-desktop.jpg" alt="文章页代码排版"></td>
  </tr>
  <tr>
    <td align="center">深色首页</td>
    <td align="center">文章页：代码高亮与复制按钮</td>
  </tr>
</table>

## 后台

撰写页是花功夫最多的地方：工具栏固定在顶部，正文随内容自动增高，也可以拖右下角的抓手定一个舒服的高度——拖出来的高度在切换预览、进出全屏之后都保留。

![后台撰写页](docs/screenshots/admin-editor-desktop.jpg)

**zen 全屏写作**：`Ctrl+J`，或工具栏最右一格。进入后只剩工具栏和正文，`Esc` 逐层退出（先关弹层，再退全屏）。

![zen 全屏写作](docs/screenshots/admin-zen-desktop.jpg)

<table>
  <tr>
    <td><img src="docs/screenshots/admin-dashboard-desktop.jpg" alt="后台仪表盘"></td>
    <td><img src="docs/screenshots/admin-posts-desktop.jpg" alt="文章列表"></td>
  </tr>
  <tr>
    <td align="center">仪表盘</td>
    <td align="center">文章列表</td>
  </tr>
</table>

手机上的前后台：

<p align="center">
  <img src="docs/screenshots/home-mobile.jpg" width="240" alt="手机首页">
  <img src="docs/screenshots/admin-editor-mobile.jpg" width="240" alt="手机撰写页">
</p>

## 可选内容

下面这些都不是必填项。不填就不渲染：不留空位、不占高度、不出现占位图或破图图标。

- **首页头图**（设置 → 首页头图）：每行一个图片地址，填了才在导航上方出轮播；留空首页直接从信息流开始。
- **播放器**（设置 → 播放器歌单）：留空则整套播放器不进页面——桌面右下角没有浮动条，抽屉底部留空，顶栏也没有音乐入口。
- **侧栏头像**：留空时显示站点 logo 文字的首字，不加载图片。
- **Favicon**：留空用主题内置的站点图标。
- **备案号**：填了才出现在页脚。
- **信息流缩略图**：可以整站关掉，变成纯文字列表；开着时某篇文章没有图，那一条也是纯文字卡片，不会留出图片位。

## 安装

先把线上的 `admin/`、`usr/themes/moflow/` 和数据库各备份一份。

```
usr/themes/moflow/   →   <站点>/usr/themes/moflow/     # 必需
admin/               →   <站点>/admin/                 # 可选，整目录替换
```

1. 主题：复制 `usr/themes/moflow`，后台 → 外观 → 启用 MoFlow。
2. 后台皮肤（可选）：把站点原有的 `admin` 改名为 `admin.orig`，再放入本仓库的 `admin`。
   皮肤是**整目录替换**，按 Typecho **1.3.0** 适配；升级 Typecho 核心后需要重新合并，不要直接覆盖。
3. 后台 → 外观 → 设置：logo、头像、头图、歌单、社交链接。
4. 后台 → 设置 → 基本设置：确认站点地址是真实域名。

只想要后台皮肤的话，用 [MoFlow-Admin](https://github.com/WoamHuman/MoFlow-Admin)，那个仓库只有 `admin/`。

## 运行环境

- Typecho 1.2 / 1.3（后台皮肤按 1.3.0 适配），PHP 8.1+，MySQL 或 SQLite。
- 前台不依赖外部 CDN，代码高亮用自带的 Prism 1.29。
- 后台用到公共 CDN：Font Awesome、ECharts、Google Fonts，以及 KaTeX（公式渲染）。服务器访问不到这些域名时，把资源下载到本地，替换 `admin/header.php`、`admin/editor-js.php`、`admin/preview.php` 里的地址前缀即可。
- 浏览器：Chrome / Edge 105+、Safari 15.4+（设置页对齐用了 `:has()`）。

## 已知限制

- 后台皮肤跟随 Typecho 核心升级需要手工合并，不保证兼容 1.3.0 以外的版本。
- Safari 与微信 WebView 未做实机测试。
- 浏览量基于文章自定义字段 `views`，同一 cookie 当天去重，不是精确 UV。
- 「分类页不显示分类描述」是刻意规避 Typecho 1.3 + PHP 8.2 下的 TypeError，不是漏做。

## 许可与致谢

**前台主题**（`usr/themes/moflow/`）按 [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/) 分发，全文见 [LICENSE](LICENSE)：可以复制、修改、再分发，需署名原作者与仓库链接、注明改动，并沿用同一许可；不得用于商业目的。

**后台皮肤**（`admin/`）基于 [little-gt/BooAdmin](https://github.com/little-gt/BooAdmin) 1.3.8 改写。上游是 **GPL-3.0**，衍生作品须保持同一许可，所以 `admin/` 仍按 GPL-3.0 分发（全文见 [`admin/LICENSE`](admin/LICENSE)），不受上面的非商业限制。只想要后台皮肤的话，用 [MoFlow-Admin](https://github.com/WoamHuman/MoFlow-Admin)。

主题内置的第三方组件保持各自许可：Prism.js（MIT）、jQuery（MIT）、DOMPurify（Apache-2.0 / MPL-2.0），版权头保留在原文件内。

`admin/common.php` 中的 `BOOADMIN_VERSION` 保留上游版本号作为合并基线，界面显示的是 `MOFLOW_ADMIN_VERSION`。

逐条改动与实测数据见 [CHANGELOG.md](CHANGELOG.md)，前台主题的模板与设置项说明见 [`usr/themes/moflow/README.md`](usr/themes/moflow/README.md)。
