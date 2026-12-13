<?php
if (!defined('__TYPECHO_ROOT_DIR__')) exit;
$this->need('header.php');
$kicker = 'ARCHIVE · ' . _t('归档');
if ($this->is('category')) $kicker = 'CATEGORY · ' . _t('分类');
elseif ($this->is('tag')) $kicker = 'TAG · ' . _t('标签');
elseif ($this->is('search')) $kicker = 'SEARCH · ' . _t('搜索');
elseif ($this->is('author')) $kicker = 'AUTHOR · ' . _t('作者');
/* 注意：不要读 $this->description —— 空分类时它会走进 Contents::___text()，
   PHP 8.2 下先刷一串 Deprecated/Warning 再抛 TypeError，整页 500（2.2 起埋的雷） */
?>
<header class="page-head">
  <p class="page-kicker"><span class="kicker-rule" aria-hidden="true"></span><?php echo $kicker; ?></p>
  <h1 class="page-title anim-head" style="--d:60ms"><?php $this->archiveTitle('', ''); ?></h1>
  <p class="page-desc anim-head" style="--d:140ms">
    <span class="page-count"><?php printf(_t('共 %s 篇'), $this->getTotal()); ?></span>
  </p>
</header>

<div class="feed" id="feedList">
  <?php $i = 0; while ($this->next()): $i++; ?>
  <?php $this->need('feed-item.php'); ?>
  <?php endwhile; ?>
</div>
<?php if ($i === 0): ?>
<p class="feed-empty"><?php echo $this->is('search') ? _t('没有找到相关文章，换个关键词试试。') : _t('这里还没有文章。'); ?></p>
<?php endif; ?>

<nav class="pagination" aria-label="<?php _e('分页导航'); ?>">
  <?php $this->pageNav('&laquo;', '&raquo;', 2, '…', array('wrapTag' => 'ol', 'wrapClass' => 'pagination-inner', 'itemTag' => 'li', 'textTag' => 'span', 'currentClass' => 'is-current', 'prevClass' => 'is-prev', 'nextClass' => 'is-next')); ?>
</nav>
<?php $this->need('footer.php'); ?>
