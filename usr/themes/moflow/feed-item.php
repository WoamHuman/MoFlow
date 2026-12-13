<?php
if (!defined('__TYPECHO_ROOT_DIR__')) exit;
/* 单条信息流标记：index.php / archive.php 共用（在 while ($this->next()) 循环内 need） */
$showThumb = $this->options->showThumb !== '0';
$imgs = $showThumb ? moflow_images($this, 3) : array();
$many = count($imgs) > 1;
ob_start();
?>
<div class="feed-meta">
  <?php foreach (moflow_categories($this, 1) as $cat): ?>
  <a class="meta-cat" href="<?php echo $cat['permalink']; ?>"><span class="meta-hash" aria-hidden="true">#</span><?php echo htmlspecialchars($cat['name']); ?></a>
  <span class="meta-sep" aria-hidden="true">·</span>
  <?php endforeach; ?>
  <time class="meta-item" datetime="<?php $this->date('c'); ?>"><?php $this->date('Y.m.d'); ?></time>
  <span class="meta-extra">
    <span class="meta-sep" aria-hidden="true">·</span>
    <span class="meta-item"><?php printf(_t('阅读 %s 分钟'), moflow_reading_time($this)); ?></span>
    <span class="meta-sep" aria-hidden="true">·</span>
    <span class="meta-item"><?php printf(_t('%s 次浏览'), moflow_views($this)); ?></span>
    <?php if ($this->commentsNum): ?>
    <span class="meta-sep" aria-hidden="true">·</span>
    <span class="meta-item"><?php printf(_t('%s 条评论'), $this->commentsNum); ?></span>
    <?php endif; ?>
  </span>
</div>
<?php $metaHtml = ob_get_clean(); ?>
<article class="feed-item<?php echo $many ? ' feed-item-gallery' : (count($imgs) ? '' : ' feed-item-plain'); ?>">
  <div class="feed-main">
    <h2 class="feed-title">
      <a href="<?php $this->permalink(); ?>"><?php $this->title(); ?></a>
    </h2>
    <p class="feed-excerpt"><?php echo moflow_excerpt($this, max(40, intval($this->options->excerptLen) ?: 96)); ?></p>
    <?php if (!$many) echo $metaHtml; ?>
  </div>
  <?php if (count($imgs) === 1): ?>
  <a class="feed-thumb" href="<?php $this->permalink(); ?>" tabindex="-1" aria-hidden="true">
    <img src="<?php echo htmlspecialchars($imgs[0], ENT_QUOTES, 'UTF-8'); ?>" alt="" loading="lazy">
  </a>
  <?php elseif ($many): ?>
  <div class="feed-gallery" aria-hidden="true">
    <?php foreach ($imgs as $g): ?>
    <a class="feed-gallery-item" href="<?php $this->permalink(); ?>" tabindex="-1"><img src="<?php echo htmlspecialchars($g, ENT_QUOTES, 'UTF-8'); ?>" alt="" loading="lazy"></a>
    <?php endforeach; ?>
  </div>
  <?php echo $metaHtml; ?>
  <?php endif; ?>
</article>
