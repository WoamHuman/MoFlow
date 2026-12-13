<?php
if (!defined('__TYPECHO_ROOT_DIR__')) exit;
$this->need('header.php');
$opt = $this->options;
$avatar = trim(strval($opt->authorAvatar));
$brandPlain = trim(strip_tags(strval($opt->brandName))) ?: strval($opt->title);
?>
<article class="post">
  <header class="post-head">
    <p class="post-kicker anim-head" style="--d:0ms">
      <?php foreach (moflow_categories($this, 1) as $cat): ?>
      <a class="meta-cat" href="<?php echo $cat['permalink']; ?>"><span class="meta-hash" aria-hidden="true">#</span><?php echo htmlspecialchars($cat['name']); ?></a>
      <?php endforeach; ?>
      <span class="meta-sep" aria-hidden="true">/</span>
      <time datetime="<?php $this->date('c'); ?>"><?php $this->date('Y.m.d'); ?></time>
      <span class="meta-sep" aria-hidden="true">/</span>
      <span><?php printf(_t('阅读 %s 分钟'), moflow_reading_time($this)); ?></span>
    </p>
    <h1 class="post-title anim-head" style="--d:80ms"><?php $this->title(); ?></h1>
    <div class="post-byline anim-head" style="--d:160ms">
      <span class="byline-avatar">
        <?php if ($avatar): ?>
        <img src="<?php echo htmlspecialchars($avatar, ENT_QUOTES, 'UTF-8'); ?>" alt="">
        <?php else: ?>
        <span><?php echo mb_substr($brandPlain, 0, 1); ?></span>
        <?php endif; ?>
      </span>
      <span class="byline-name"><?php $this->author(); ?></span>
      <span class="byline-sep" aria-hidden="true">·</span>
      <span class="byline-stats"><?php printf(_t('%s 次浏览'), moflow_views($this)); ?> <?php if ($this->commentsNum): ?>/ <?php $this->commentsNum(); ?> <?php _e('条评论'); endif; ?></span>
    </div>
  </header>

      <div class="post-content md" id="postContent">
        <?php $this->content(); ?>
      </div>

      <footer class="post-foot">
        <?php if (!empty($this->tags)): ?>
        <div class="post-tags">
          <?php foreach ($this->tags as $tag): ?>
          <a class="post-tag" href="<?php echo $tag['permalink']; ?>"><span class="tag-hash" aria-hidden="true">#</span><?php echo htmlspecialchars($tag['name']); ?></a>
          <?php endforeach; ?>
        </div>
        <?php endif; ?>

        <?php /* 信息流顺序是「新→旧」：箭头方向与首页列表一致，所以「上一篇」取更新的那篇
                （核心的 theNext），「下一篇」取更早的那篇（thePrev）。 */ ?>
        <nav class="post-nav">
          <div class="post-nav-cell">
            <span class="post-nav-label"><?php _e('← 上一篇'); ?></span>
            <?php $this->theNext('%s', '<span class="post-nav-empty">' . _t('已经是第一篇') . '</span>'); ?>
          </div>
          <div class="post-nav-cell post-nav-next">
            <span class="post-nav-label"><?php _e('下一篇 →'); ?></span>
            <?php $this->thePrev('%s', '<span class="post-nav-empty">' . _t('已经是最后一篇') . '</span>'); ?>
          </div>
        </nav>
      </footer>
</article>

<nav class="line-toc" id="lineToc" aria-label="<?php _e('文章目录'); ?>" hidden>
  <div class="line-toc-track" id="lineTocTrack"></div>
  <div class="line-toc-panel" id="lineTocPanel">
    <div class="line-toc-head">
      <span class="line-toc-title"><?php _e('文章目录'); ?></span>
      <span class="line-toc-count" id="lineTocCount"></span>
    </div>
    <ul class="line-toc-list" id="lineTocList"></ul>
  </div>
</nav>

<?php $this->need('comments.php'); ?>
<?php $this->need('footer.php'); ?>
