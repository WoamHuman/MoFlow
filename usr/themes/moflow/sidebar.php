<?php
if (!defined('__TYPECHO_ROOT_DIR__')) exit;
$opt = $this->options;
$avatar = trim(strval($opt->authorAvatar));
$brandPlain = trim(strip_tags(strval($opt->brandName))) ?: strval($opt->title);
$stats = moflow_site_stats();
?>
<aside class="sidebar-column" id="sidebar">
  <div class="sidebar-body">

  <section class="side-block">
    <h3 class="side-title">
      <span class="side-ico"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.2l2.6 5.6 6 .7-4.5 4.1 1.2 5.9L12 16.6 6.7 19.5l1.2-5.9L3.4 9.5l6-.7z"/></svg></span>
      <span class="side-title-text"><?php _e('热门文章'); ?></span>
    </h3>
    <?php $hotPosts = moflow_hot_posts(3); ?>
    <ol class="side-hot">
      <?php foreach ($hotPosts as $idx => $hot): ?>
      <li class="side-hot-item">
        <span class="side-hot-rank"><?php echo str_pad($idx + 1, 2, '0', STR_PAD_LEFT); ?></span>
        <a class="side-hot-link" href="<?php echo $hot['permalink']; ?>"><?php echo htmlspecialchars($hot['title']); ?></a>
        <span class="side-hot-views"><?php echo $hot['views']; ?></span>
      </li>
      <?php endforeach; ?>
      <?php if (!count($hotPosts)): ?>
      <li class="side-empty">还没有文章数据</li>
      <?php endif; ?>
    </ol>
  </section>

  <?php /* Typecho Widget_Comments_Recent 认 pageSize 而非 limit；限制最新 3 条，配合热门 3 条让常规桌面一屏放得下且不被播放器遮挡 */ ?>
  <?php $recent = $this->widget('Widget_Comments_Recent@side', array('pageSize' => 3)); if ($recent->have()): ?>
  <section class="side-block">
    <h3 class="side-title">
      <span class="side-ico"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.5a2.5 2.5 0 0 1-2.5 2.5H9l-4 3.5V6.5A2.5 2.5 0 0 1 7.5 4h10A2.5 2.5 0 0 1 20 6.5z"/></svg></span>
      <span class="side-title-text"><?php _e('最新评论'); ?></span>
    </h3>
    <ul class="side-comments">
      <?php while ($recent->next()): ?>
      <li class="side-comment">
        <a class="side-comment-link" href="<?php $recent->permalink(); ?>">
          <span class="side-comment-author"><?php $recent->author(false); ?></span>
          <span class="side-comment-text"><?php $recent->excerpt(28, '…'); ?></span>
        </a>
      </li>
      <?php endwhile; ?>
    </ul>
  </section>
  <?php endif; ?>

  <?php $tags = $this->widget('Widget_Metas_Tag_Cloud@side', array('sort' => 'count', 'ignoreZeroCount' => true, 'limit' => 18)); if ($tags->have()): ?>
  <section class="side-block">
    <h3 class="side-title">
      <span class="side-ico"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 12.5v-8a1 1 0 0 1 1-1h8l8 8-9 9z"/><circle cx="8" cy="8" r="1.4"/></svg></span>
      <span class="side-title-text"><?php _e('标签'); ?></span>
    </h3>
    <div class="side-tags">
      <?php while ($tags->next()): ?>
      <a class="side-tag" href="<?php $tags->permalink(); ?>"><span class="tag-hash" aria-hidden="true">#</span><?php $tags->name(); ?></a>
      <?php endwhile; ?>
    </div>
  </section>
  <?php endif; ?>

  </div>
</aside>
