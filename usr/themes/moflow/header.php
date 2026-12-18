<?php
if (!defined('__TYPECHO_ROOT_DIR__')) exit;

$opt = $this->options;
$themeUrl = rtrim($opt->themeUrl, '/');
$brandPlain = trim(strip_tags(strval($opt->brandName))) ?: strval($opt->title);
$brandMark = mb_substr($brandPlain, 0, 1);
$navPages = moflow_nav_pages($this);
$socials = moflow_socials();
$drawerExt = '<svg class="drawer-ext" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M9 7h8v8"/></svg>';
$isIndex = $this->is('index');
// Typecho 的 index 也匹配文章列表分页；只在首页第一页显示头图。
$banners = $isIndex && (int) $this->request->get('page', 1) <= 1 ? moflow_banners() : array();
$currentSlug = $this->is('category') ? (string) $this->getArchiveSlug() : '';
$currentTagSlug = $this->is('tag') ? (string) $this->getArchiveSlug() : '';

/* 分类读一次存数组，供抽屉和顶栏导航复用。 */
$topCats = array();
$catWidget = $this->widget('Widget_Metas_Category_List@topnav');
if ($catWidget->have()) {
    while ($catWidget->next()) {
        $topCats[] = array(
            'name'      => $catWidget->name,
            'slug'      => (string) $catWidget->slug,
            'count'     => (int) $catWidget->count,
            'permalink' => $catWidget->permalink,
        );
    }
}
$topTags = moflow_nav_tags($this, 2, array_column($topCats, 'name'));
?>
<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover, interactive-widget=resizes-content">
<title><?php $this->archiveTitle(array(
    'category' => _t('分类 %s'),
    'search'   => _t('搜索：%s'),
    'tag'      => _t('标签 %s'),
    'author'   => _t('%s 的文章'),
    'date'     => _t('%s 归档'),
), '', ' - '); $opt->title(); ?></title>
<?php if ($opt->faviconUrl): ?>
<link rel="icon" href="<?php echo htmlspecialchars(strval($opt->faviconUrl), ENT_QUOTES, 'UTF-8'); ?>">
<?php else: ?>
<link rel="icon" type="image/png" sizes="32x32" href="<?php echo $themeUrl; ?>/assets/img/favicon-32.png?v=<?php echo MOFLOW_VERSION, '-', @filemtime(__DIR__ . '/assets/img/favicon-32.png'); ?>">
<link rel="icon" type="image/png" sizes="192x192" href="<?php echo $themeUrl; ?>/assets/img/favicon.png?v=<?php echo MOFLOW_VERSION, '-', @filemtime(__DIR__ . '/assets/img/favicon.png'); ?>">
<link rel="apple-touch-icon" sizes="180x180" href="<?php echo $themeUrl; ?>/assets/img/apple-touch-icon.png?v=<?php echo MOFLOW_VERSION, '-', @filemtime(__DIR__ . '/assets/img/apple-touch-icon.png'); ?>">
<?php endif; ?>
<?php $this->header('generator=&template=&pingback=&xmlrpc=&rss1='); ?>
<link rel="stylesheet" href="<?php echo $themeUrl; ?>/assets/css/style.css?v=<?php echo MOFLOW_VERSION, '-', @filemtime(__DIR__ . '/assets/css/style.css'); ?>">
<link rel="stylesheet" href="<?php echo $themeUrl; ?>/assets/css/md.css?v=<?php echo MOFLOW_VERSION, '-', @filemtime(__DIR__ . '/assets/css/md.css'); ?>">
<link rel="stylesheet" href="<?php echo $themeUrl; ?>/assets/css/enhance.css?v=<?php echo MOFLOW_VERSION, '-', @filemtime(__DIR__ . '/assets/css/enhance.css'); ?>">
<!-- 代码高亮 token 配色（Prism 本体只在文章页由 footer.php 加载） -->
<link rel="stylesheet" href="<?php echo $themeUrl; ?>/assets/css/prism-moflow.css?v=<?php echo MOFLOW_VERSION, '-', @filemtime(__DIR__ . '/assets/css/prism-moflow.css'); ?>">
<script>
(function () {
    var d = document.documentElement;
    /* 暗色预置：默认深色编辑部气质；手动切过则记忆 */
    var saved = null;
    try { saved = localStorage.getItem('moflow-scheme'); } catch (e) {}
    d.dataset.scheme = (saved ? saved === 'dark' : true) ? 'dark' : 'light';

    /* 首屏幕布只在 JS 可用时出现，避免无 JS 白屏；reduced-motion 下不播 */
    d.classList.add('js');
    var skip = false;
    try { if (matchMedia('(prefers-reduced-motion: reduce)').matches) skip = true; } catch (e) {}
    if (skip) d.classList.add('no-intro');
})();
</script>
<?php if ($opt->customHead): echo $opt->customHead . "\n"; endif; ?>
</head>
<body class="<?php echo $isIndex ? 'page-home' : ($this->is('post') ? 'page-post' : 'page-archive'); ?><?php echo moflow_playlist() ? ' has-player' : ''; ?>"
      data-siteurl="<?php echo htmlspecialchars(strval($opt->siteUrl), ENT_QUOTES, 'UTF-8'); ?>"
      data-brand="<?php echo htmlspecialchars($brandPlain, ENT_QUOTES, 'UTF-8'); ?>">
<a class="skip-to-content" href="#content">跳转到内容</a>
<div class="loader" id="loader" aria-hidden="true"><span class="loader-bar"></span></div>

<!-- 首屏转场：深幕 + 朱砂幕先后上滑，站名逐字升起（参考 mtcacg） -->
<div class="intro" id="intro" aria-hidden="true">
  <div class="intro-sweep intro-sweep-accent"></div>
  <div class="intro-sweep intro-sweep-base">
    <div class="intro-name" id="introName"></div>
    <span class="intro-skip">点击任意处跳过</span>
  </div>
</div>

<!-- 移动端抽屉独立于 PJAX 换页的 layout -->
<div class="drawer" id="drawer" role="dialog" aria-label="<?php _e('站内菜单'); ?>" aria-modal="true" aria-hidden="true" inert hidden>
  <div class="drawer-head">
    <span class="drawer-title"><?php _e('站内菜单'); ?></span>
    <button class="icon-btn" id="drawerClose" type="button" aria-label="<?php _e('关闭菜单'); ?>" aria-controls="drawer">
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>
    </button>
  </div>
  <div class="drawer-scroll">
    <nav class="drawer-nav" aria-label="<?php _e('主导航'); ?>">
      <a class="drawer-link<?php if ($isIndex) echo ' is-active'; ?>" href="<?php $opt->siteUrl(); ?>"<?php if ($isIndex): ?> aria-current="page"<?php endif; ?>><?php _e('首页'); ?></a>
      <?php foreach ($navPages as $pg): $pgActive = $this->is('page') && $this->permalink === $pg['permalink']; ?>
      <a class="drawer-link<?php if ($pgActive) echo ' is-active'; ?>" href="<?php echo $pg['permalink']; ?>"<?php if ($pgActive): ?> aria-current="page"<?php endif; ?>><?php echo htmlspecialchars($pg['title'], ENT_QUOTES, 'UTF-8'); ?></a>
      <?php endforeach; ?>
    </nav>
    <?php if ($topCats): ?>
    <div class="drawer-section" id="drawerCategoryTitle"><?php _e('分类'); ?></div>
    <nav class="drawer-nav" aria-labelledby="drawerCategoryTitle">
      <?php foreach ($topCats as $cat): $catActive = $currentSlug === $cat['slug']; ?>
      <a class="drawer-link<?php if ($catActive) echo ' is-active'; ?>" href="<?php echo $cat['permalink']; ?>"<?php if ($catActive): ?> aria-current="page"<?php endif; ?>><?php echo htmlspecialchars($cat['name']); ?><span class="drawer-count"><?php echo $cat['count']; ?></span></a>
      <?php endforeach; ?>
    </nav>
    <?php endif; ?>
    <?php if ($socials): ?>
    <div class="drawer-section" id="drawerLinksTitle"><?php _e('外链'); ?></div>
    <nav class="drawer-nav drawer-socials" aria-labelledby="drawerLinksTitle">
      <?php foreach ($socials as $s): ?>
      <a class="drawer-link drawer-social-link" href="<?php echo htmlspecialchars($s['url'], ENT_QUOTES, 'UTF-8'); ?>"<?php if ($s['external']): ?> target="_blank" rel="noopener noreferrer"<?php endif; ?>>
        <span class="drawer-link-main"><span class="drawer-ico"><?php echo $s['svg']; ?></span><span class="drawer-link-text"><?php echo htmlspecialchars($s['label'], ENT_QUOTES, 'UTF-8'); ?></span></span>
        <?php if ($s['external']) echo $drawerExt; ?>
      </a>
      <?php endforeach; ?>
    </nav>
    <?php endif; ?>
  </div>
  <?php if (moflow_playlist()): ?>
  <!-- 导航可滚，播放器固定在抽屉底部。 -->
  <div class="drawer-player">
    <?php $this->need('player.php'); ?>
  </div>
  <?php endif; ?>
</div>
<div class="drawer-mask" id="drawerMask" aria-hidden="true" hidden></div>

<div class="layout" id="layout">

  <!-- 左图标导航条（照 blog.roysgensokyo.space：80px 图标块，悬停向右展开显示文字） -->
  <aside class="rail" id="rail">
    <a class="rail-brand" href="<?php $opt->siteUrl(); ?>" aria-label="<?php echo htmlspecialchars($brandPlain, ENT_QUOTES, 'UTF-8'); ?>">
      <span class="rail-ico rail-brand-mark">
        <?php if ($opt->faviconUrl): ?>
        <img src="<?php echo htmlspecialchars(strval($opt->faviconUrl), ENT_QUOTES, 'UTF-8'); ?>" alt="">
        <?php else: echo htmlspecialchars($brandMark); endif; ?>
      </span>
      <span class="rail-label rail-brand-text">
        <span class="rail-brand-name"><?php echo htmlspecialchars($brandPlain); ?></span><span class="brand-dot" aria-hidden="true"></span>
      </span>
    </a>

    <?php $siteStats = moflow_site_stats(); ?>
    <div class="rail-stats" aria-label="<?php _e('站点统计'); ?>">
      <div class="rail-stat-item">
        <span class="rail-stat-num"><?php echo $siteStats['posts']; ?></span>
        <span class="rail-stat-name"><?php _e('文章'); ?></span>
      </div>
      <div class="rail-stat-item">
        <span class="rail-stat-num"><?php echo $siteStats['cats']; ?></span>
        <span class="rail-stat-name"><?php _e('分类'); ?></span>
      </div>
      <div class="rail-stat-item">
        <span class="rail-stat-num"><?php echo $siteStats['tags']; ?></span>
        <span class="rail-stat-name"><?php _e('标签'); ?></span>
      </div>
    </div>

    <nav class="rail-nav" aria-label="站内导航">
      <a class="rail-link<?php if ($this->is('index')) echo ' is-active'; ?>" href="<?php $opt->siteUrl(); ?>">
        <span class="rail-ico"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1Z"/></svg></span>
        <span class="rail-label"><?php _e('首页'); ?></span>
      </a>

      <?php foreach ($navPages as $pg): ?>
      <a class="rail-link<?php if ($this->is('page') && $this->permalink === $pg['permalink']) echo ' is-active'; ?>" href="<?php echo $pg['permalink']; ?>">
        <span class="rail-ico"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H7a1.5 1.5 0 0 0-1.5 1.5v15A1.5 1.5 0 0 0 7 21h10a1.5 1.5 0 0 0 1.5-1.5V7.5Z"/><path d="M14 3v4.5h4.5M9.5 12h5M9.5 16h3.5"/></svg></span>
        <span class="rail-label"><?php echo htmlspecialchars($pg['title'], ENT_QUOTES, 'UTF-8'); ?></span>
      </a>
      <?php endforeach; ?>

      <?php if ($socials): ?>
      <div class="rail-divider" aria-hidden="true"></div>
      <?php foreach ($socials as $s): ?>
      <a class="rail-link is-sub" href="<?php echo htmlspecialchars($s['url'], ENT_QUOTES, 'UTF-8'); ?>"<?php if ($s['external']): ?> target="_blank" rel="noopener noreferrer"<?php endif; ?>>
        <span class="rail-ico"><?php echo $s['svg']; ?></span>
        <span class="rail-label"><?php echo htmlspecialchars($s['label'], ENT_QUOTES, 'UTF-8'); ?></span>
      </a>
      <?php endforeach; ?>
      <?php endif; ?>
    </nav>

    <div class="rail-foot">
      <button class="rail-link js-scheme" type="button" aria-label="<?php _e('切换深浅色'); ?>">
        <span class="rail-ico">
          <svg class="i-sun" viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>
          <svg class="i-moon" viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>
        </span>
        <span class="rail-label"><?php _e('深浅色'); ?></span>
      </button>
      <button class="rail-link" id="railTop" type="button" aria-label="<?php _e('回到顶部'); ?>">
        <span class="rail-ico"><svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5 12l7-7 7 7"/></svg></span>
        <span class="rail-label"><?php _e('回到顶部'); ?></span>
      </button>
    </div>
  </aside>

  <div class="main-col">

    <?php if ($banners): ?>
    <!-- 首页头图在吸顶导航之前，与中栏内容对齐。 -->
    <div class="banner" id="moBanner" data-interval="8000" style="--banner-dur:8000ms">
      <?php foreach ($banners as $bi => $src): ?>
      <img class="banner-slide<?php echo $bi === 0 ? ' is-active' : ''; ?>"
           src="<?php echo htmlspecialchars($src, ENT_QUOTES, 'UTF-8'); ?>" alt="<?php echo $bi === 0 ? _t('站点头图') : ''; ?>"
           <?php if ($bi > 0): ?>loading="lazy"<?php else: ?>fetchpriority="high"<?php endif; ?>>
      <?php endforeach; ?>
      <?php if (count($banners) > 1): ?>
      <button class="banner-nav banner-prev" type="button" aria-label="<?php _e('上一张头图'); ?>">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>
      </button>
      <button class="banner-nav banner-next" type="button" aria-label="<?php _e('下一张头图'); ?>">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>
      </button>
      <div class="banner-bar" role="group" aria-label="<?php _e('切换头图'); ?>">
        <?php foreach ($banners as $bi => $src): ?>
        <button class="banner-seg<?php echo $bi === 0 ? ' is-active' : ''; ?>" type="button" aria-label="<?php printf(_t('第 %d 张头图'), $bi + 1); ?>"<?php if ($bi === 0): ?> aria-current="true"<?php endif; ?>></button>
        <?php endforeach; ?>
      </div>
      <?php endif; ?>
    </div>
    <?php endif; ?>

    <header class="topbar" id="topbar">
      <button class="icon-btn topbar-burger" id="navBurger" type="button" aria-label="<?php _e('打开菜单'); ?>" aria-controls="drawer" aria-expanded="false">
        <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h10"/></svg>
      </button>

      <a class="brand" href="<?php $opt->siteUrl(); ?>">
        <span class="brand-text"><?php echo moflow_brand(); ?></span><span class="brand-dot" aria-hidden="true"></span>
      </a>

      <nav class="topnav" aria-label="<?php _e('主导航'); ?>">
        <?php foreach ($topCats as $cat): ?>
        <a class="topnav-link<?php if ($currentSlug === $cat['slug']) echo ' is-active'; ?>" href="<?php echo $cat['permalink']; ?>"><?php echo htmlspecialchars($cat['name']); ?></a>
        <?php endforeach; ?>
        <?php foreach ($topTags as $tg): ?>
        <a class="topnav-link<?php if ($currentTagSlug === $tg['slug']) echo ' is-active'; ?>" href="<?php echo $tg['permalink']; ?>"><?php echo htmlspecialchars($tg['name'], ENT_QUOTES, 'UTF-8'); ?></a>
        <?php endforeach; ?>
      </nav>

      <div class="topbar-actions">
        <!-- 桌面端播放器常驻右下角（footer.php 的 .player-float），顶栏不再放入口 -->
        <button class="icon-btn" id="searchBtn" type="button" aria-label="<?php _e('搜索'); ?>" aria-controls="searchPanel" aria-expanded="false">
          <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
        </button>
        <button class="icon-btn js-scheme topbar-scheme" type="button" aria-label="<?php _e('切换深浅色'); ?>">
          <svg class="i-sun" viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>
          <svg class="i-moon" viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>
        </button>
      </div>
      <div class="search-panel" id="searchPanel" hidden>
        <form class="search-form" id="searchForm" role="search" autocomplete="off"
              data-url="<?php echo htmlspecialchars(moflow_search_url('__KW__'), ENT_QUOTES, 'UTF-8'); ?>">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
          <input type="search" id="searchInput" name="q" aria-label="<?php _e('搜索文章'); ?>" placeholder="<?php _e('搜索文章，回车跳转…'); ?>">
          <span class="search-hint" aria-hidden="true"><kbd>Enter</kbd> / <kbd>Esc</kbd></span>
          <button type="button" class="icon-btn" id="searchClose" aria-label="<?php _e('关闭搜索'); ?>" aria-controls="searchPanel">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>
          </button>
        </form>
      </div>
    </header>

    <main class="content" id="content">
