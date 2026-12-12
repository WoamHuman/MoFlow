<?php
if (!defined('__TYPECHO_ROOT_DIR__')) exit;
$this->need('header.php');
?>
<div class="notfound">
  <div class="notfound-card">
    <div class="notfound-code">404</div>
    <h1 class="notfound-title"><?php _e('页面走丢了'); ?></h1>
    <p class="notfound-desc"><?php _e('这个页面不存在，或者已经被移到了别处。'); ?></p>
    <div class="notfound-actions">
      <a class="btn" href="<?php $this->options->siteUrl(); ?>"><?php _e('回到首页'); ?></a>
      <a class="btn btn-ghost" href="javascript:history.back()"><?php _e('返回上页'); ?></a>
    </div>
  </div>
</div>
<?php $this->need('footer.php'); ?>
