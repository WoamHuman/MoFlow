<?php
if (!defined('__TYPECHO_ROOT_DIR__')) exit;
$this->need('header.php');
?>
<h1 class="visually-hidden"><?php $this->options->title(); ?></h1>
<div class="feed" id="feedList">
  <?php while ($this->next()): ?>
  <?php $this->need('feed-item.php'); ?>
  <?php endwhile; ?>
</div>

<nav class="pagination" aria-label="<?php _e('分页导航'); ?>">
  <?php $this->pageNav('&laquo;', '&raquo;', 2, '…', array('wrapTag' => 'ol', 'wrapClass' => 'pagination-inner', 'itemTag' => 'li', 'textTag' => 'span', 'currentClass' => 'is-current', 'prevClass' => 'is-prev', 'nextClass' => 'is-next')); ?>
</nav>
<?php $this->need('footer.php'); ?>
