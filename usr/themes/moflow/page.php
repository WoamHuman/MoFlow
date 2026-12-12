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
      <span class="meta-cat">PAGE · <?php _e('独立页面'); ?></span>
      <span class="meta-sep" aria-hidden="true">/</span>
      <time datetime="<?php $this->date('c'); ?>"><?php $this->date('Y.m.d'); ?></time>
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
    </div>
  </header>

  <div class="post-content md" id="postContent">
    <?php $this->content(); ?>
  </div>
</article>

<?php if ($this->allow('comment')): $this->need('comments.php'); endif; ?>
<?php $this->need('footer.php'); ?>
