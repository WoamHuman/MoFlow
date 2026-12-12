<?php
if (!defined('__TYPECHO_ROOT_DIR__')) exit;
$this->comments()->to($comments);
?>
<div class="comments card" id="comments">
  <h3 class="comments-title">
    <?php $this->commentsNum(_t('抢个沙发'), _t('一条评论'), _t('%d 条评论')); ?>
  </h3>

  <?php if ($comments->have()): ?>
  <?php $comments->listComments(array(
      'before'     => '<ol class="comment-list">',
      'after'      => '</ol>',
      'replyWord'  => _t('回复'),
  )); ?>
  <?php $comments->pageNav('&laquo;', '&raquo;', 2, '…', array('wrapTag' => 'div', 'wrapClass' => 'pagination', 'itemClass' => 'page-num', 'currentClass' => 'is-current')); ?>
  <?php endif; ?>

  <?php if ($this->allow('comment')): ?>
  <div id="<?php $this->respondId(); ?>" class="respond">
    <div class="cancel-comment-reply"><?php $comments->cancelReply(); ?></div>
    <h4 class="respond-title"><?php _e('发表评论'); ?></h4>
    <form method="post" action="<?php $this->commentUrl(); ?>" id="comment-form">
      <?php /* Typecho 1.3 的 commentsAntiSpam 走 Security::protect() 校验 `_`；缺这个
              隐藏域时评论会被静默 goBack 丢掉（不报错、不写库）。token 后缀必须是当前页 URL
              —— protect() 比对的是提交请求的 Referer。 */ ?>
      <input type="hidden" name="_" value="<?php echo $this->security->getToken($this->request->getRequestUrl()); ?>">
      <?php if ($this->user->hasLogin()): ?>
      <p class="respond-identity">
        <?php _e('以'); ?> <strong><?php $this->user->screenName(); ?></strong> <?php _e('身份评论'); ?>
        <a href="<?php $this->options->logoutUrl(); ?>"><?php _e('退出'); ?></a>
      </p>
      <?php else: ?>
      <div class="respond-grid">
        <input type="text" name="author" id="author" class="input" placeholder="<?php _e('称呼 *'); ?>"
               value="<?php $this->remember('author'); ?>" required>
        <input type="email" name="mail" id="mail" class="input" placeholder="<?php _e('邮箱'); ?>"
               value="<?php $this->remember('mail'); ?>"<?php if ($this->options->commentsRequireMail): ?> required<?php endif; ?>>
        <input type="url" name="url" id="url" class="input" placeholder="<?php _e('网站'); ?>"
               value="<?php $this->remember('url'); ?>"<?php if ($this->options->commentsRequireUrl): ?> required<?php endif; ?>>
      </div>
      <?php endif; ?>
      <textarea rows="4" name="text" id="textarea" class="input respond-text" placeholder="<?php _e('说点什么吧…'); ?>" required><?php $this->remember('text'); ?></textarea>
      <div class="respond-actions">
        <span class="respond-hint" aria-hidden="true"><kbd>Ctrl</kbd> + <kbd>Enter</kbd> <?php _e('提交'); ?></span>
        <button type="submit" class="btn"><?php _e('提交评论'); ?></button>
      </div>
    </form>
  </div>
  <?php else: ?>
  <p class="comments-closed"><?php _e('评论已关闭'); ?></p>
  <?php endif; ?>
</div>
