<?php
/**
 * 归档页面
 *
 * 用法：新建独立页面，slug 填 archives，自定义模板选「归档页面」。
 * 全部文章按年月倒序排列，年份间一条细线分隔。
 *
 * @package custom
 */
if (!defined('__TYPECHO_ROOT_DIR__')) exit;
$this->need('header.php');

$byYear = array();
$total = 0;
$earliest = 0;
$posts = $this->widget('Widget_Contents_Post_Recent@archive', 'pageSize=9999');
if ($posts->have()) {
    while ($posts->next()) {
        $ts = intval($posts->created);
        if ($ts <= 0) continue;
        $y = date('Y', $ts);
        $m = date('m', $ts);
        $byYear[$y][$m][] = array(
            'ts' => $ts,
            'title' => strval($posts->title),
            'url' => strval($posts->permalink),
        );
        $total++;
        if ($earliest === 0 || $ts < $earliest) $earliest = $ts;
    }
}
?>
<header class="page-head">
  <p class="page-kicker"><span class="kicker-rule" aria-hidden="true"></span>ARCHIVE · <?php _e('归档'); ?></p>
  <h1 class="page-title anim-head" style="--d:60ms"><?php $this->title(); ?></h1>
  <p class="page-desc anim-head" style="--d:140ms">
    <span class="page-count"><?php printf(_t('共 %s 篇'), $total); ?></span>
    <?php if ($earliest): ?>
    <span class="page-note"><?php echo date('Y.m', $earliest); ?> — <?php echo date('Y.m'); ?></span>
    <?php endif; ?>
  </p>
</header>

<?php if ($total): ?>
<div class="arc" id="archiveList">
  <?php foreach ($byYear as $year => $months):
      $yearCount = 0;
      foreach ($months as $items) $yearCount += count($items);
  ?>
  <section class="arc-year">
    <h2 class="arc-year-head">
      <span class="arc-year-num"><?php echo $year; ?></span>
      <span class="arc-year-count"><?php echo $yearCount; ?> <?php _e('篇'); ?></span>
    </h2>
    <?php foreach ($months as $mon => $items): ?>
    <div class="arc-month">
      <h3 class="arc-month-head">
        <span class="arc-month-num"><?php echo intval($mon); ?> <span class="arc-month-unit"><?php _e('月'); ?></span></span>
      </h3>
      <ul class="arc-list">
        <?php foreach ($items as $it): ?>
        <li class="arc-item">
          <time class="arc-date" datetime="<?php echo date('c', $it['ts']); ?>"><?php echo date('m.d', $it['ts']); ?></time>
          <a class="arc-link" href="<?php echo htmlspecialchars($it['url'], ENT_QUOTES, 'UTF-8'); ?>"><?php echo htmlspecialchars($it['title'], ENT_QUOTES, 'UTF-8'); ?></a>
        </li>
        <?php endforeach; ?>
      </ul>
    </div>
    <?php endforeach; ?>
  </section>
  <?php endforeach; ?>
</div>
<?php else: ?>
<p class="feed-empty"><?php _e('这里还没有文章。'); ?></p>
<?php endif; ?>

<?php $this->need('footer.php'); ?>
