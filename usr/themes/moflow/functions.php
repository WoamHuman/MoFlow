<?php
/**
 * MoFlow —— 墨流：信息流 × 现代可爱 × 流畅动画 的 Typecho 主题
 *
 * @package MoFlow
 * @author moflow
 * @version 2.9.10
 * @link https://github.com/
 */

if (!defined('__TYPECHO_ROOT_DIR__')) exit;

define('MOFLOW_VERSION', '2.9.20');

/* -----------------------------------------------------------
 * 后台主题设置
 * ----------------------------------------------------------- */
function themeConfig($form)
{
    $sectionBrand = new Typecho\Widget\Helper\Form\Element\Text('brandName', null, 'MoFlow',
        _t('站点logo文字'), _t('不填则显示站点标题；也可填图片地址 <img src="...">'));
    $form->addInput($sectionBrand);

    $favicon = new Typecho\Widget\Helper\Form\Element\Text('faviconUrl', null, '',
        _t('Favicon 地址'), _t('留空默认使用主题内置 Q 版白猫站点图标'));
    $form->addInput($favicon);

    $authorAvatar = new Typecho\Widget\Helper\Form\Element\Text('authorAvatar', null, '',
        _t('侧栏头像地址'), _t('建议方形图片，留空显示站点logo文字首字'));
    $form->addInput($authorAvatar);

    $authorBio = new Typecho\Widget\Helper\Form\Element\Text('authorBio', null, '在这里写下站点的简介吧',
        _t('侧栏签名/简介'));
    $form->addInput($authorBio);

    $socials = new Typecho\Widget\Helper\Form\Element\Textarea('socialLinks', null,
        "github|https://github.com\nrss|",
        _t('左栏外链（每行：标识|地址 或 标识|显示名|地址；桌面在左栏、手机在抽屉显示。内置图标：probe/status/x/github/youtube/bilibili/image/weibo/telegram/mail/rss/twitter，其余显示通用图标）'));
    $form->addInput($socials);

    $showThumb = new Typecho\Widget\Helper\Form\Element\Radio('showThumb', array(
        '1' => _t('显示小缩略图'), '0' => _t('纯文字信息流'),
    ), '1', _t('首页信息流缩略图'), _t('开启后每条信息流右侧显示小尺寸缩略图（提取文章首图）'));
    $form->addInput($showThumb);

    $excerptLen = new Typecho\Widget\Helper\Form\Element\Text('excerptLen', null, '96',
        _t('摘要长度（字符数）'));
    $form->addInput($excerptLen);

    $bannerImages = new Typecho\Widget\Helper\Form\Element\Textarea('bannerImages', null, '',
        _t('首页头图（每行一个图片地址）'),
        _t('填了就在首页导航上方显示轮播头图（桌面 24:9、手机 21:9），留空则不显示。'));
    $form->addInput($bannerImages);

    $musicList = new Typecho\Widget\Helper\Form\Element\Textarea('musicList', null, '',
        _t('播放器歌单'),
        _t('每行一首：标题 | 艺术家 | 封面地址 | 音频地址<br>'
         . '也可以只写「标题 | 音频地址」。留空则不显示播放器。<br>'
         . '桌面端在顶栏右侧（音符按钮点开），移动端在抽屉菜单底部。<br>'
         . '音频支持 mp3 / m4a / ogg / wav，可填本站附件地址或外链。'));
    $form->addInput($musicList);

    $startDate = new Typecho\Widget\Helper\Form\Element\Text('startDate', null, '',
        _t('建站日期'), _t('如 2024-01-01，用于页脚运行天数'));
    $form->addInput($startDate);

    $icp = new Typecho\Widget\Helper\Form\Element\Text('icpText', null, '',
        _t('备案号'), _t('填了才显示'));
    $form->addInput($icp);

    $customHead = new Typecho\Widget\Helper\Form\Element\Textarea('customHead', null, '',
        _t('自定义 head 注入'), _t('统计代码等，输出在 </head> 前'));
    $form->addInput($customHead);

    $customFoot = new Typecho\Widget\Helper\Form\Element\Textarea('customFoot', null, '',
        _t('自定义 footer 注入'), _t('输出在 </body> 前'));
    $form->addInput($customFoot);
}

/* -----------------------------------------------------------
 * 全局初始化：浏览量计数
 * ----------------------------------------------------------- */
function themeInit($archive)
{
    // 文章页访问时浏览量 +1（cookie 去重，1 天内同 cid 不重复计数）。
    // feed 请求（RSS 阅读器轮询）不算浏览量：它不带 cookie，每次轮询都会 +1。
    if ($archive->is('single') && $archive->is('post') && !$archive->is('feed')) {
        moflow_count_views($archive);
    }
    // 搜索归档：用多词/中文关键词匹配替换 Typecho 原生单序列 LIKE 匹配
    if ($archive->is('search')) {
        static $searchHooked = false;
        if (!$searchHooked) {
            $searchHooked = true;
            $archive::pluginHandle()->query = 'moflow_search_query';
        }
    }
}

/* -----------------------------------------------------------
 * 工具函数（模板中调用）
 * ----------------------------------------------------------- */

/**
 * 浏览量：读 fields 里的 views 字段。
 * 首次调用时把 fields 的 views 行整表拉进请求级缓存——views 行数≈文章数
 * （几百行），一次全表查询 <1ms，把信息流的逐篇 N+1 收敛成 1 条查询。
 */
function moflow_views($widget)
{
    static $all = null;
    if ($all === null) {
        $all = array();
        $rows = moflow_db()->fetchAll(moflow_db()->select('cid', 'str_value')->from('table.fields')
            ->where('name = ?', 'views'));
        foreach ($rows as $r) $all[(int) $r['cid']] = (int) $r['str_value'];
    }
    return max(0, isset($all[(int) $widget->cid]) ? $all[(int) $widget->cid] : 0);
}

/**
 * URL 安全白名单：只放行 http(s):// 绝对地址、/ 或 // 开头的站内/协议相对路径、
 * 不含 scheme 冒号的纯相对路径；javascript:/data: 等一律拒绝（返回空串）。
 * 后台设置项均为管理员可改，这里主要防手滑与未来其他输入源。
 */
function moflow_safe_url($url)
{
    $url = trim(strval($url));
    if ($url === '') return '';
    if (stripos($url, 'http://') === 0 || stripos($url, 'https://') === 0 || stripos($url, 'mailto:') === 0) return $url;
    if ($url[0] === '/') return $url;
    if (strpos($url, ':') === false) return $url;
    return '';
}

function moflow_count_views($archive)
{
    if (empty($archive->cid)) return;
    // cookie 去重：一天内同 cid 只记一次（强转字符串：浏览器发 name[] 形式时 $_COOKIE 值是数组）
    $key = 'moflow_viewed';
    $viewed = isset($_COOKIE[$key]) ? explode(',', (string) $_COOKIE[$key]) : array();
    $cid = (string) $archive->cid;
    if (in_array($cid, $viewed)) return;

    $db = moflow_db();
    $exists = $db->fetchRow($db->select()->from('table.fields')
        ->where('cid = ? AND name = ?', $archive->cid, 'views'));
    if ($exists) {
        $db->query($db->update('table.fields')->rows(array('str_value' => (string) ((int) $exists['str_value'] + 1)))
            ->where('cid = ? AND name = ?', $archive->cid, 'views'));
    } else {
        $db->query($db->insert('table.fields')->rows(array(
            'cid' => $archive->cid, 'name' => 'views', 'type' => 'str', 'str_value' => '1', 'int_value' => 0,
        )));
    }
    $viewed[] = $cid;
    if (count($viewed) > 200) $viewed = array_slice($viewed, -200);
    setcookie($key, implode(',', $viewed), time() + 86400, '/', '', false, true);
}

/**
 * 搜索地址（跟随站点路由配置，无伪静态也能用）
 */
function moflow_search_url($keywords)
{
    $opt = Typecho_Widget::widget('Widget_Options');
    $sample = \Typecho\Router::url('search', array('keywords' => '__KW__'), $opt->index);
    if ($keywords === '__KW__') return $sample;
    return str_replace('__KW__', rawurlencode($keywords), $sample);
}

/**
 * 搜索查询接管（挂在 Widget_Archive::query）：
 * 支持多关键词乱序匹配、中文连续词二字切片模糊匹配，并同时检索标题、正文、分类与标签。
 */
function moflow_search_query($archive, $select)
{
    $db = moflow_db();
    if (!$archive->is('search')) {
        $db->fetchAll($select, array($archive, 'push'));
        return;
    }
    if ($archive->have()) {
        return;
    }

    /* Request::getPathInfo() 已做过一次 urldecode，这里不再二次 rawurldecode，以免误解字面 %XX */
    $rawKw = trim(strval($archive->request->get('keywords')));
    if ($rawKw === '') {
        $rawKw = trim(strval($archive->getArchiveKeywords()));
    }
    if ($rawKw === '') {
        $archive->setTotal(0);
        return;
    }

    $terms = preg_split('/[\s,，、。;；\/|+]+/u', $rawKw, -1, PREG_SPLIT_NO_EMPTY);
    if (!$terms) $terms = array($rawKw);

    $cjkBigrams = array();
    if (count($terms) === 1 && preg_match('/[\x{4e00}-\x{9fff}]/u', $terms[0])) {
        $chars = preg_split('//u', $terms[0], -1, PREG_SPLIT_NO_EMPTY);
        $charLen = count($chars);
        if ($charLen >= 3) {
            for ($i = 0; $i < $charLen - 1; $i++) {
                $bg = $chars[$i] . $chars[$i + 1];
                if (preg_match('/[\x{4e00}-\x{9fff}]/u', $bg)) {
                    $cjkBigrams[$bg] = true;
                }
            }
        }
    }
    $cjkBigrams = array_keys($cjkBigrams);

    $opt = Typecho_Widget::widget('Widget_Options');
    $q = $db->select()->from('table.contents')
        ->where('type = ?', 'post')
        ->where('created < ?', $opt->time);
    $user = Typecho_Widget::widget('Widget_User');
    if ($user && $user->hasLogin()) {
        $uid = (int) $user->uid;
        $q->where("(status = 'publish' OR (status = 'private' AND authorId = ?))", $uid)
          ->where("(password IS NULL OR password = '' OR authorId = ?)", $uid);
    } else {
        $q->where('status = ?', 'publish')
          ->where("(password IS NULL OR password = '')");
    }
    $q->order('created', \Typecho\Db::SORT_DESC);
    $rows = $db->fetchAll($q);

    $metaMap = array();
    if ($rows) {
        $relRows = $db->fetchAll(
            $db->select('table.relationships.cid', 'table.metas.name')
                ->from('table.relationships')
                ->join('table.metas', 'table.metas.mid = table.relationships.mid')
                ->where('table.metas.type IN ?', array('category', 'tag'))
        );
        foreach ($relRows as $rr) {
            $cid = (int) $rr['cid'];
            if (!isset($metaMap[$cid])) $metaMap[$cid] = '';
            $metaMap[$cid] .= ' ' . $rr['name'];
        }
    }

    $hasText = function ($haystack, $needle) {
        if ($needle === '' || $haystack === '') return false;
        return function_exists('mb_stripos')
            ? mb_stripos($haystack, $needle, 0, 'UTF-8') !== false
            : stripos($haystack, $needle) !== false;
    };

    $scored = array();
    $termCount = count($terms);
    $bigramCount = count($cjkBigrams);
    $minBigramHit = $bigramCount <= 2 ? 1 : (int) ceil($bigramCount * 0.5);

    foreach ($rows as $row) {
        $title = strval($row['title']);
        $body = strip_tags(str_replace('<!--markdown-->', '', strval($row['text'])));
        $meta = isset($metaMap[(int) $row['cid']]) ? $metaMap[(int) $row['cid']] : '';

        $score = 0;
        if ($hasText($title, $rawKw)) $score += 120;
        if ($hasText($meta, $rawKw))  $score += 90;
        if ($hasText($body, $rawKw))  $score += 50;

        $matchedTerms = 0;
        foreach ($terms as $t) {
            $hit = false;
            if ($hasText($title, $t)) { $score += 36; $hit = true; }
            if ($hasText($meta, $t))  { $score += 24; $hit = true; }
            if ($hasText($body, $t))  { $score += 14; $hit = true; }
            if ($hit) $matchedTerms++;
        }
        if ($termCount > 1 && $matchedTerms === $termCount) {
            $score += 45;
        }

        if ($score === 0 && $bigramCount > 0) {
            $all = $title . "\n" . $meta . "\n" . $body;
            $bgHit = 0;
            $bgTitleHit = 0;
            foreach ($cjkBigrams as $bg) {
                if ($hasText($all, $bg)) {
                    $bgHit++;
                    if ($hasText($title, $bg)) $bgTitleHit++;
                }
            }
            if ($bgHit >= $minBigramHit) {
                $score += $bgHit * 12 + $bgTitleHit * 10;
            }
        }

        if ($score > 0) {
            $row['_moflow_score'] = $score;
            $scored[] = $row;
        }
    }

    usort($scored, function ($a, $b) {
        if ($a['_moflow_score'] !== $b['_moflow_score']) {
            return $b['_moflow_score'] <=> $a['_moflow_score'];
        }
        return (int) $b['created'] <=> (int) $a['created'];
    });

    $total = count($scored);
    $archive->setTotal($total);

    $pageSize = max(1, (int) $opt->pageSize);
    $page = max(1, (int) $archive->getCurrentPage());
    $slice = array_slice($scored, ($page - 1) * $pageSize, $pageSize);
    foreach ($slice as $row) {
        unset($row['_moflow_score']);
        $archive->push($row);
    }
}

/**
 * 评论递归渲染（Typecho threadedComments 钩子，完全接管输出）
 */
function threadedComments($comments, $options)
{
    $byAuthor = $comments->authorId && $comments->ownerId && ($comments->authorId == $comments->ownerId);
?>
<li id="<?php $comments->theId(); ?>" class="comment<?php echo $comments->levels > 0 ? ' comment-child' : ' comment-parent'; ?><?php echo $byAuthor ? ' comment-by-author' : ''; ?>">
  <span class="comment-avatar"><?php $comments->gravatar(44); ?></span>
  <div class="comment-main">
    <div class="comment-head">
      <cite class="fn"><?php $comments->author(false); ?></cite>
      <?php if ('approved' !== $comments->status): ?><em class="comment-pending"><?php _e('待审核'); ?></em><?php endif; ?>
      <a class="comment-date" href="<?php $comments->permalink(); ?>"><time datetime="<?php $comments->date('c'); ?>"><?php $comments->date('Y-m-d'); ?></time></a>
    </div>
    <div class="comment-content"><?php $comments->content(); ?></div>
    <?php if ($comments->children): ?>
    <div class="comment-children"><?php $comments->threadedComments(); ?></div>
    <?php endif; ?>
  </div>
  <span class="comment-reply"><?php $comments->reply(); ?></span>
</li>
<?php
}

/**
 * 兼容 Typecho 1.1 / 1.2+ 的 DB 获取
 */
function moflow_db()
{
    if (class_exists('\Typecho\Db')) return \Typecho\Db::get();
    if (class_exists('Typecho_Db')) return Typecho_Db::get();
    throw new \Exception('MoFlow: unsupported Typecho version');
}

/**
 * 阅读时长（分钟）：正文纯文本 / 400 字每分钟，最少 1 分钟
 */
function moflow_reading_time($widget)
{
    $text = strip_tags(strval($widget->content));
    $text = preg_replace('/\s+/u', '', $text);
    $len = function_exists('mb_strlen') ? mb_strlen($text, 'UTF-8') : strlen($text);
    return max(1, (int) ceil($len / 400));
}

/**
 * 站点统计：文章 / 分类 / 标签
 */
function moflow_site_stats()
{
    static $stats = null;
    if ($stats !== null) return $stats;
    $db = moflow_db();
    $count = function ($type) use ($db) {
        if ($type === 'post') {
            $row = $db->fetchRow($db->select('COUNT(*) AS num')->from('table.contents')
                ->where('type = ? AND status = ?', 'post', 'publish'));
        } else {
            $row = $db->fetchRow($db->select('COUNT(*) AS num')->from('table.metas')
                ->where('type = ?', $type));
        }
        return $row ? (int) $row['num'] : 0;
    };
    $stats = array(
        'posts' => $count('post'),
        'cats'  => $count('category'),
        'tags'  => $count('tag'),
    );
    return $stats;
}

/**
 * 干净摘要：剥掉 Markdown 标记与 HTML，按字符截断
 */
function moflow_excerpt($widget, $length = 96)
{
    /* 密码保护文章不透出任何正文内容（核心 ___excerpt 的 hidden 分支返回的是密码表单 HTML） */
    if (!empty($widget->hidden)) return _t('内容已加密，输入密码后查看。');

    $text = trim(strval($widget->excerpt));
    if ($text === '') $text = strval($widget->content);
    $text = str_replace('<!--markdown-->', '', $text);
    $text = strip_tags($text);
    $text = html_entity_decode($text, ENT_QUOTES, 'UTF-8');
    /* 解码后才出现的注释：核心 ___excerpt() 用 explode('<!--more-->') 切摘要，
       而 Markdown 已把注释转义成 &lt;!--more--&gt;，切不到；strip_tags 也认不出转义形式。
       这里必须再清一遍，否则列表里会漏出 <!--more--> 原文（2.9.17） */
    $text = preg_replace('/<!--.*?-->/s', ' ', $text);
    $text = preg_replace('/!\[[^\]]*\]\([^)]*\)/u', '', $text);
    $text = preg_replace('/\[([^\]]*)\]\([^)]*\)/u', '$1', $text);
    $text = preg_replace('/^\s*#{1,6}\s*/mu', '', $text);
    $text = preg_replace('/^\s*>\s?/mu', '', $text);
    $text = preg_replace('/^\s*[-+*]\s+/mu', '', $text);
    $text = preg_replace('/(\*\*|__|~~|`)/u', '', $text);
    $text = preg_replace('/\|/u', ' ', $text);
    $text = preg_replace('/\s+/u', ' ', $text);
    $text = trim($text);
    $len = function_exists('mb_strlen') ? mb_strlen($text, 'UTF-8') : strlen($text);
    if ($len > $length) {
        $text = (function_exists('mb_substr') ? mb_substr($text, 0, $length, 'UTF-8') : substr($text, 0, $length)) . '…';
    }
    return htmlspecialchars($text, ENT_QUOTES, 'UTF-8');
}

/**
 * 提取文章内的图片（最多 $limit 张），用于信息流右侧缩略图 / 多图网格
 */
function moflow_images($widget, $limit = 3)
{
    /* 密码保护文章不透出内容图 */
    if (!empty($widget->hidden)) return array();

    $content = strval($widget->content);
    if ($content === '') return array();

    /* 代码块里的示例图片语法不是真实图片，先剥掉 pre 段再提取 */
    $clean = preg_replace('/<pre\b[^>]*>.*?<\/pre>/is', '', $content);
    if ($clean !== null) $content = $clean;

    $out = array();
    if (preg_match_all('/<img[^>]+src=["\']([^"\']+)["\']/i', $content, $m)) {
        $out = array_merge($out, $m[1]);
    }
    if (preg_match_all('/!\[[^\]]*\]\(([^)\s]+)/', $content, $m2)) {
        $out = array_merge($out, $m2[1]);
    }

    $out = array_values(array_unique(array_filter($out, function ($src) {
        $src = trim($src);
        return $src !== '' && stripos($src, 'data:') !== 0;
    })));

    return array_slice($out, 0, max(1, intval($limit)));
}

/**
 * 自定义分类元信息：返回分类 chip 列表
 */
function moflow_categories($widget, $limit = 2)
{
    $out = array();
    try {
        $cats = $widget->categories;
        if (is_array($cats)) {
            foreach ($cats as $c) {
                $out[] = array('name' => $c['name'], 'permalink' => $c['permalink']);
                if (count($out) >= $limit) break;
            }
        }
    } catch (\Throwable $e) {
        // 404 等无路由场景下不渲染
    }
    return $out;
}

/**
 * 左栏与移动端抽屉外链解析：
 * 每行支持 `标识|地址` 或 `标识|显示名|地址`（2.9.2 起用于桌面左栏与移动抽屉）
 */
function moflow_socials()
{
    static $cache = null;
    if ($cache !== null) return $cache;

    $opt = Typecho_Widget::widget('Widget_Options');
    $raw = strval($opt->socialLinks);
    $siteHost = parse_url(strval($opt->siteUrl), PHP_URL_HOST);

    $labels = array(
        'probe'    => _t('服务器探针'),
        'status'   => _t('服务器状态'),
        'server'   => _t('服务器状态'),
        'x'        => 'X',
        'twitter'  => 'Twitter',
        'github'   => 'GitHub',
        'youtube'  => 'YouTube',
        'bilibili' => _t('哔哩哔哩'),
        'weibo'    => _t('微博'),
        'image'    => _t('图床'),
        'img'      => _t('图床'),
        'gallery'  => _t('图床'),
        'photo'    => _t('相册'),
        'telegram' => 'Telegram',
        'mail'     => _t('邮箱'),
        'rss'      => 'RSS',
    );
    $icons = array(
        'probe'    => '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12h4l2.5-6 4 12 2.5-6H21"/></svg>',
        'x'        => '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>',
        'github'   => '<svg viewBox="0 0 24 24" width="19" height="19" fill="currentColor" aria-hidden="true"><path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.1.79-.25.79-.55v-2.17c-3.2.7-3.87-1.37-3.87-1.37-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.71.08-.71 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.23-1.28-5.23-5.68 0-1.26.45-2.29 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11 11 0 0 1 5.79 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.8 1.19 1.83 1.19 3.09 0 4.41-2.69 5.38-5.25 5.67.41.35.78 1.04.78 2.1v3.11c0 .3.2.66.8.55A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5z"/></svg>',
        'youtube'  => '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="5" width="19" height="14" rx="4"/><path d="m10 9.5 5 2.5-5 2.5Z" fill="currentColor" stroke="none"/></svg>',
        'bilibili' => '<svg viewBox="0 0 24 24" width="19" height="19" fill="currentColor" aria-hidden="true"><path d="M3.9 4.6 6 2.5a1 1 0 0 1 1.4 1.4l-.6.6h10.4l-.6-.6A1 1 0 0 1 18 2.5l2.1 2.1A4 4 0 0 1 22 8.4v7.2a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8.4a4 4 0 0 1 1.9-3.8zM6 10v5h2v-5H6zm10 0v5h2v-5h-2z"/></svg>',
        'weibo'    => '<svg viewBox="0 0 24 24" width="19" height="19" fill="currentColor" aria-hidden="true"><path d="M10.1 20.6c-4.2.4-7.8-1.5-8.1-4.3-.3-2.7 2.9-5.4 7-5.8 4.2-.4 7.8 1.5 8.1 4.3.3 2.8-2.8 5.4-7 5.8zm2.6-6.3c-1.6-.4-3.5.4-4.2 1.9-.7 1.5-.1 3 1.5 3.5 1.6.4 3.6-.4 4.3-2 .7-1.5 0-2.9-1.6-3.4zM20.8 10c-.3.1-.6 0-.8-.3-.2-.3-.2-.6.1-.9.8-.8 1.2-1.9 1-3-.2-1.1-1-2-2.1-2.3-.3-.1-.5-.4-.4-.7.1-.3.4-.5.7-.4 1.6.3 2.8 1.6 3.1 3.2.3 1.6-.4 3.3-1.6 4.4z"/></svg>',
        'twitter'  => '<svg viewBox="0 0 24 24" width="19" height="19" fill="currentColor" aria-hidden="true"><path d="M22 5.9c-.7.3-1.5.6-2.3.7a4 4 0 0 0 1.7-2.2c-.8.5-1.6.8-2.5 1a4 4 0 0 0-6.9 3.7A11.4 11.4 0 0 1 3.7 4.9a4 4 0 0 0 1.2 5.4c-.6 0-1.2-.2-1.8-.5 0 1.9 1.4 3.6 3.2 4a4 4 0 0 1-1.8.1 4 4 0 0 0 3.7 2.8A8 8 0 0 1 2 18.4a11.3 11.3 0 0 0 6.1 1.8c7.4 0 11.4-6.1 11.4-11.4v-.5c.8-.6 1.5-1.3 2-2.2z"/></svg>',
        'telegram' => '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21.5 4.5 2.5 11.8l6.8 2.4 2.6 5.8 3.2-3.4 4.1 3.1Z"/><path d="m9.3 14.2 8.7-6.7"/></svg>',
        'image'    => '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="m21 15-4.5-4.5a1.5 1.5 0 0 0-2.1 0L7 18"/></svg>',
        'mail'     => '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/></svg>',
        'rss'      => '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="M5 5a14 14 0 0 1 14 14M5 11a8 8 0 0 1 8 8"/><circle cx="6" cy="18" r="1.3" fill="currentColor" stroke="none"/></svg>',
        'globe'    => '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a13.5 13.5 0 0 1 0 18M12 3a13.5 13.5 0 0 0 0 18"/></svg>',
    );
    $aliases = array('status' => 'probe', 'server' => 'probe', 'yt' => 'youtube', 'bili' => 'bilibili', 'img' => 'image', 'gallery' => 'image', 'photo' => 'image', 'tg' => 'telegram', 'email' => 'mail');

    $out = array();
    foreach (preg_split('/\r\n|\r|\n/', $raw) as $line) {
        $line = trim($line);
        if ($line === '' || strpos($line, '|') === false) continue;
        $parts = array_map('trim', explode('|', $line, 3));
        if (count($parts) >= 3) {
            $rawName = $parts[0];
            $key = strtolower($rawName);
            $label = $parts[1] !== '' ? $parts[1] : (isset($labels[$key]) ? $labels[$key] : $rawName);
            $rawUrl = $parts[2];
        } else {
            $rawName = $parts[0];
            $key = strtolower($rawName);
            $label = isset($labels[$key]) ? $labels[$key] : $rawName;
            $rawUrl = $parts[1];
        }
        if ($label === '') continue;

        if ($key === 'rss' && $rawUrl === '') {
            $url = moflow_safe_url($opt->feedUrl);
        } else {
            $url = moflow_safe_url($rawUrl);
        }
        if ($url === '') continue;

        $iconKey = isset($aliases[$key]) ? $aliases[$key] : $key;
        $svg = isset($icons[$iconKey]) ? $icons[$iconKey] : $icons['globe'];
        $linkHost = parse_url($url, PHP_URL_HOST);
        $external = $linkHost && (!$siteHost || strcasecmp($linkHost, $siteHost) !== 0);

        $out[] = array(
            'name'     => $key,
            'label'    => $label,
            'url'      => $url,
            'svg'      => $svg,
            'external' => $external,
        );
    }
    $cache = $out;
    return $cache;
}

/**
 * 站点 logo：配置了 brandName 用之（支持 <img>，src 过协议白名单），否则站点标题
 */
function moflow_brand()
{
    $opt = Typecho_Widget::widget('Widget_Options');
    $brand = trim(strval($opt->brandName));
    if ($brand !== '') {
        if (strpos($brand, '<img') === false) return htmlspecialchars($brand);
        // <img> 直通输出的前提：src 协议合法；不合法则退回纯文本
        if (preg_match('/<img[^>]+src=["\']([^"\']+)["\']/i', $brand, $m) && moflow_safe_url($m[1]) !== '') {
            return $brand;
        }
        return htmlspecialchars(strip_tags($brand));
    }
    return htmlspecialchars($opt->title);
}

/**
 * 侧栏播放器歌单：每行 `标题 | 艺术家 | 封面地址 | 音频地址`
 * 少于四段时按后面的段数降级（标题 | 音频 / 标题 | 艺术家 | 音频）
 */
function moflow_playlist()
{
    static $list = null;
    if ($list !== null) return $list;

    $list = array();
    $opt = Typecho_Widget::widget('Widget_Options');
    $raw = strval($opt->musicList);
    if (trim($raw) === '') return $list;

    foreach (preg_split('/\r\n|\r|\n/', $raw) as $line) {
        $line = trim($line);
        if ($line === '' || strpos($line, '|') === false) continue;
        $p = array_map('trim', explode('|', $line));
        $n = count($p);
        if ($n >= 4) {
            list($title, $artist, $cover, $src) = $p;
        } elseif ($n === 3) {
            list($title, $artist, $src) = $p;
            $cover = '';
        } else {
            list($title, $src) = $p;
            $artist = '';
            $cover = '';
        }
        if ($title === '' || $src === '') continue;
        $src = moflow_safe_url($src);
        if ($src === '') continue;
        /* 相对路径按站点根转绝对：audio 常驻跨页，深层页面下相对解析会漂移
           （Common::url 会无条件拼接，绝对 URL 必须原样跳过）。用 siteUrl（站点根）而非 index（路由前缀，带 index.php/）*/
        if (stripos($src, 'http://') !== 0 && stripos($src, 'https://') !== 0) {
            $src = \Typecho\Common::url($src, $opt->siteUrl);
        }
        if ($cover !== '') {
            $cover = moflow_safe_url($cover);
            if ($cover !== '' && stripos($cover, 'http://') !== 0 && stripos($cover, 'https://') !== 0) {
                $cover = \Typecho\Common::url($cover, $opt->siteUrl);
            }
        }
        $list[] = array('title' => $title, 'artist' => $artist, 'cover' => $cover, 'src' => $src);
    }
    return $list;
}

/**
 * 首页头图列表：每行一个图片地址
 */
function moflow_banners()
{
    static $list = null;
    if ($list !== null) return $list;

    $list = array();
    $raw = strval(Typecho_Widget::widget('Widget_Options')->bannerImages);
    foreach (preg_split('/\r\n|\r|\n/', $raw) as $line) {
        $line = trim($line);
        if ($line === '') continue;
        $url = moflow_safe_url($line);
        if ($url !== '') $list[] = $url;
    }
    return $list;
}

/**
 * 热门文章：按 fields.views 排序
 */
function moflow_hot_posts($limit = 5)
{
    static $cache = null;
    if ($cache === null) $cache = array();
    if (isset($cache[$limit])) return $cache[$limit];

    $db = moflow_db();
    $opt = Typecho_Widget::widget('Widget_Options');
    $rows = $db->fetchAll(
        $db->select('table.contents.cid', 'table.contents.title', 'table.contents.slug',
            "CAST(COALESCE(table.fields.str_value, '0') AS SIGNED) AS views")
            ->from('table.contents')
            ->join('table.fields', "table.fields.cid = table.contents.cid AND table.fields.name = 'views'", \Typecho\Db::LEFT_JOIN)
            ->where('table.contents.type = ? AND table.contents.status = ?', 'post', 'publish')
            ->order("CAST(COALESCE(table.fields.str_value, '0') AS SIGNED)", \Typecho\Db::SORT_DESC)
            ->order('table.contents.created', \Typecho\Db::SORT_DESC)
            ->limit($limit)
    );

    $out = array();
    foreach ($rows as $r) {
        $out[] = array(
            'title' => $r['title'],
            'views' => max(0, (int) $r['views']),
            'permalink' => \Typecho\Router::url('post', array('cid' => $r['cid'], 'slug' => $r['slug']), $opt->index),
        );
    }
    $cache[$limit] = $out;
    return $out;
}

/**
 * 导航页面列表（独立页面）
 */
function moflow_nav_pages($widget)
{
    $out = array();
    $pages = $widget->widget('Widget_Contents_Page_List@nav');
    if ($pages->have()) {
        while ($pages->next()) {
            $out[] = array('title' => $pages->title, 'permalink' => $pages->permalink);
        }
    }
    return $out;
}

/**
 * 顶部导航补充标签（按文章数降序取前 $limit 个，排除与分类同名的项）
 */
function moflow_nav_tags($widget, $limit = 3, $excludeNames = array())
{
    $out = array();
    $lower = function ($s) {
        $s = trim(strval($s));
        return function_exists('mb_strtolower') ? mb_strtolower($s, 'UTF-8') : strtolower($s);
    };
    $skip = array();
    foreach ($excludeNames as $name) {
        $skip[$lower($name)] = true;
    }
    $tags = $widget->widget('Widget_Metas_Tag_Cloud@topnav', array(
        'sort' => 'count',
        'ignoreZeroCount' => true,
        'limit' => $limit + count($skip) + 2,
    ));
    if ($tags->have()) {
        while ($tags->next()) {
            $name = strval($tags->name);
            if (isset($skip[$lower($name)])) continue;
            $out[] = array(
                'name'      => $name,
                'slug'      => strval($tags->slug),
                'permalink' => $tags->permalink,
            );
            if (count($out) >= $limit) break;
        }
    }
    return $out;
}
