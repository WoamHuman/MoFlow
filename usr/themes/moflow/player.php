<?php
if (!defined('__TYPECHO_ROOT_DIR__')) exit;
/* 播放器 UI 片段：右下角常驻条（桌面，footer.php 的 .player-float）与抽屉底部（移动端）各渲染一份。
 * 全部用 class 寻址（不用 id），app.js 以「多实例同步」方式驱动；
 * 真正的 <audio> 在 footer.php 的 #layout 之外，pjax 换页不会断。 */
$playlist = moflow_playlist();
if (!$playlist) return;
?>
<div class="mo-player">
  <div class="player-main">
    <span class="player-cover" aria-hidden="true"></span>
    <span class="player-meta">
      <span class="player-title-row">
        <span class="player-title">—</span>
        <span class="player-eq" aria-hidden="true"><i></i><i></i><i></i></span>
      </span>
      <span class="player-artist"></span>
    </span>
    <button class="player-play" type="button" aria-label="<?php _e('播放'); ?>">
      <svg class="i-play" viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M8 5.2v13.6L19 12z"/></svg>
      <svg class="i-pause" viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M7 5h3.6v14H7zm6.4 0H17v14h-3.6z"/></svg>
    </button>
  </div>

  <input class="player-bar" type="range" min="0" max="1000" step="1" value="0"
         aria-label="<?php _e('播放进度'); ?>" disabled>

  <div class="player-ctrl">
    <button class="player-skip player-prev" type="button" aria-label="<?php _e('上一首'); ?>">
      <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor"><path d="M7 5h2v14H7zm3 7 8-7v14z"/></svg>
    </button>
    <span class="player-time"><span class="player-cur">0:00</span> / <span class="player-dur">0:00</span></span>
    <button class="player-skip player-next" type="button" aria-label="<?php _e('下一首'); ?>">
      <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor"><path d="M15 5h2v14h-2zM6 5l8 7-8 7z"/></svg>
    </button>
    <span class="player-vol">
      <button class="player-mute" type="button" aria-label="<?php _e('静音'); ?>">
        <svg class="i-vol" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H2v6h4l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/></svg>
        <svg class="i-mute" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H2v6h4l5 4z"/><path d="m22 9-6 6m0-6 6 6"/></svg>
      </button>
      <input class="player-vol-bar" type="range" min="0" max="100" step="1" value="80" aria-label="<?php _e('音量'); ?>">
    </span>
    <!-- 播放列表默认收起，点击后在播放器外侧弹出 -->
    <button class="player-list-toggle" type="button" aria-expanded="false">
      <?php _e('播放列表'); ?><span class="player-count"><?php echo count($playlist); ?></span>
    </button>
  </div>

  <ol class="player-list" hidden>
    <?php foreach ($playlist as $i => $track): ?>
    <li class="player-item" data-src="<?php echo htmlspecialchars($track['src'], ENT_QUOTES, 'UTF-8'); ?>"
        data-title="<?php echo htmlspecialchars($track['title'], ENT_QUOTES, 'UTF-8'); ?>"
        data-artist="<?php echo htmlspecialchars($track['artist'], ENT_QUOTES, 'UTF-8'); ?>"
        data-cover="<?php echo htmlspecialchars($track['cover'], ENT_QUOTES, 'UTF-8'); ?>">
      <button class="player-track-button" type="button">
        <span class="player-item-idx" aria-hidden="true"><?php echo str_pad($i + 1, 2, '0', STR_PAD_LEFT); ?></span>
        <span class="player-item-title"><?php echo htmlspecialchars($track['title'], ENT_QUOTES, 'UTF-8'); ?></span>
      </button>
    </li>
    <?php endforeach; ?>
  </ol>
</div>
