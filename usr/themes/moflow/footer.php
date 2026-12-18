<?php
if (!defined('__TYPECHO_ROOT_DIR__')) exit;
$opt = $this->options;
$themeUrl = rtrim($opt->themeUrl, '/');
$isSingle = $this->is('post') || $this->is('page');
?>
    </main><!-- /#content -->

    <!-- 页脚在中栏列内（不占满全宽）：.rail/.sidebar-column 的 sticky 吸附范围
         由此延伸到文档底，滚动到页脚时左右栏仍钉在视口两侧 -->
    <footer class="footer">
      <div class="footer-inner">
        <div class="footer-mark" aria-hidden="true"><span></span><i></i><span></span></div>
        <?php $startDate = trim(strval($opt->startDate)); ?>
        <p class="footer-line">
          &copy; <?php echo date('Y'); ?> <?php echo moflow_brand(); ?><?php if ($startDate !== ''): ?><span id="siteRunning" class="footer-running" data-start="<?php echo htmlspecialchars($startDate, ENT_QUOTES, 'UTF-8'); ?>"></span><?php endif; ?>
        </p>
        <?php if ($opt->icpText): ?>
        <p class="footer-line"><a href="https://beian.miit.gov.cn/" target="_blank" rel="noopener noreferrer"><?php echo htmlspecialchars(strval($opt->icpText), ENT_QUOTES, 'UTF-8'); ?></a></p>
        <?php endif; ?>
        <p class="footer-line footer-power">
          <a href="https://typecho.org" target="_blank" rel="noopener noreferrer">Typecho</a><?php _e('驱动'); ?>
          · MoFlow
        </p>
      </div>
    </footer>
  </div><!-- /.main-col -->
  <?php $this->need('sidebar.php'); ?>
</div><!-- /.layout -->

<?php if (moflow_playlist()): ?>
<!-- 播放器的 audio 常驻在 #layout 之外：pjax 只换顶栏那份 UI，音乐不会被切断。
     歌单数据也放这里（与抽屉那份列表 DOM 同寿命），app.js 从 template 读，不再依赖第一份 .mo-player 的 DOM。 -->
<audio id="moAudio" preload="none"></audio>
<template id="moPlaylistData"><?php echo json_encode(moflow_playlist(), JSON_HEX_TAG | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES); ?></template>
<!-- 桌面端播放器常驻右下角（≥900px 显示）：与 audio 同寿命，pjax 换页不断音不重建；
     移动端隐藏，入口在抽屉底部。左右缘由 app.js 按 sidebar 实测对齐 -->
<div class="player-float" role="region" aria-label="<?php _e('音乐播放器'); ?>">
  <?php $this->need('player.php'); ?>
</div>
<?php endif; ?>

<button class="to-top" id="toTop" aria-label="<?php _e('回到顶部'); ?>" hidden>
  <svg class="to-top-ring" viewBox="0 0 48 48" aria-hidden="true">
    <circle class="to-top-ring-bg" cx="24" cy="24" r="22"/>
    <circle class="to-top-ring-bar" cx="24" cy="24" r="22"/>
  </svg>
  <svg class="to-top-arrow" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 18V6M6 12l6-6 6 6"/></svg>
</button>

<script src="<?php echo $themeUrl; ?>/assets/js/app.js?v=<?php echo MOFLOW_VERSION, '-', @filemtime(__DIR__ . '/assets/js/app.js'); ?>" defer></script>
<?php if ($isSingle): ?>
<!-- TOC/复制/lightbox 只在文章与独立页面用到，列表页不加载 -->
<!-- 代码高亮：自托管 Prism（core 自带 markup/css/clike/js），按需加别的语言。
     defer 保证顺序：core → markup-templating → php → 其余。post.js 里会再调一次 highlightAll()，
     兼顾 pjax 换页（模块可重入）与首屏自动高亮。typescript 依赖 core 里的 javascript。 -->
<script src="<?php echo $themeUrl; ?>/assets/vendor/prism/prism.min.js?v=<?php echo MOFLOW_VERSION, '-', @filemtime(__DIR__ . '/assets/vendor/prism/prism.min.js'); ?>" defer></script>
<script src="<?php echo $themeUrl; ?>/assets/vendor/prism/components/prism-markup-templating.min.js?v=<?php echo MOFLOW_VERSION, '-', @filemtime(__DIR__ . '/assets/vendor/prism/components/prism-markup-templating.min.js'); ?>" defer></script>
<script src="<?php echo $themeUrl; ?>/assets/vendor/prism/components/prism-php.min.js?v=<?php echo MOFLOW_VERSION, '-', @filemtime(__DIR__ . '/assets/vendor/prism/components/prism-php.min.js'); ?>" defer></script>
<script src="<?php echo $themeUrl; ?>/assets/vendor/prism/components/prism-bash.min.js?v=<?php echo MOFLOW_VERSION, '-', @filemtime(__DIR__ . '/assets/vendor/prism/components/prism-bash.min.js'); ?>" defer></script>
<script src="<?php echo $themeUrl; ?>/assets/vendor/prism/components/prism-json.min.js?v=<?php echo MOFLOW_VERSION, '-', @filemtime(__DIR__ . '/assets/vendor/prism/components/prism-json.min.js'); ?>" defer></script>
<script src="<?php echo $themeUrl; ?>/assets/vendor/prism/components/prism-python.min.js?v=<?php echo MOFLOW_VERSION, '-', @filemtime(__DIR__ . '/assets/vendor/prism/components/prism-python.min.js'); ?>" defer></script>
<script src="<?php echo $themeUrl; ?>/assets/vendor/prism/components/prism-sql.min.js?v=<?php echo MOFLOW_VERSION, '-', @filemtime(__DIR__ . '/assets/vendor/prism/components/prism-sql.min.js'); ?>" defer></script>
<script src="<?php echo $themeUrl; ?>/assets/vendor/prism/components/prism-typescript.min.js?v=<?php echo MOFLOW_VERSION, '-', @filemtime(__DIR__ . '/assets/vendor/prism/components/prism-typescript.min.js'); ?>" defer></script>
<script src="<?php echo $themeUrl; ?>/assets/vendor/prism/components/prism-go.min.js?v=<?php echo MOFLOW_VERSION, '-', @filemtime(__DIR__ . '/assets/vendor/prism/components/prism-go.min.js'); ?>" defer></script>
<script src="<?php echo $themeUrl; ?>/assets/vendor/prism/components/prism-rust.min.js?v=<?php echo MOFLOW_VERSION, '-', @filemtime(__DIR__ . '/assets/vendor/prism/components/prism-rust.min.js'); ?>" defer></script>
<script src="<?php echo $themeUrl; ?>/assets/vendor/prism/components/prism-yaml.min.js?v=<?php echo MOFLOW_VERSION, '-', @filemtime(__DIR__ . '/assets/vendor/prism/components/prism-yaml.min.js'); ?>" defer></script>
<script src="<?php echo $themeUrl; ?>/assets/vendor/prism/components/prism-diff.min.js?v=<?php echo MOFLOW_VERSION, '-', @filemtime(__DIR__ . '/assets/vendor/prism/components/prism-diff.min.js'); ?>" defer></script>
<script src="<?php echo $themeUrl; ?>/assets/vendor/prism/components/prism-markdown.min.js?v=<?php echo MOFLOW_VERSION, '-', @filemtime(__DIR__ . '/assets/vendor/prism/components/prism-markdown.min.js'); ?>" defer></script>
<script src="<?php echo $themeUrl; ?>/assets/js/post.js?v=<?php echo MOFLOW_VERSION, '-', @filemtime(__DIR__ . '/assets/js/post.js'); ?>" defer></script>
<?php endif; ?>
<?php if ($opt->customFoot): echo $opt->customFoot . "\n"; endif; ?>
<?php $this->footer(); ?>
</body>
</html>
