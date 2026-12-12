/* MoFlow 文章页交互：TOC / 代码复制 / 图片查看（pjax 可重入） */
(function () {
  'use strict';

  var doc = document;
  /* 绑定哨兵放内存：dataset 会被序列化进 pjax 后退快照，快照恢复后
     新节点「自带哨兵」却没有对应构建/监听逻辑（TOC 高亮会失效）。 */
  var tocBound = new WeakSet();

  /* ---------- TOC 滚动调度器（模块级单例） ----------
   * scroll 监听只绑一次，pjax 换文章只替换 __moflowTocUpdate 的指向；
   * 调度标志必须留在模块级——放在文章闭包里时，旧监听持有的标志
   * 会被新文章的 updateSpy 遗漏，第二次滚动起高亮就永久冻结。 */
  var spyBound = false;
  var spyScheduled = false;
  function bindTocSpy() {
    if (spyBound) return;
    spyBound = true;
    window.addEventListener('scroll', function () {
      if (spyScheduled) return;
      spyScheduled = true;
      requestAnimationFrame(function () {
        spyScheduled = false;
        if (window.__moflowTocUpdate) window.__moflowTocUpdate();
      });
    }, { passive: true });
  }

  /* ---------- 轻量 lightbox（单例常驻） ---------- */
  var mask = null, maskImg = null, maskCap = null, maskLastFocus = null, maskPrevOverflow = '';
  function ensureLightbox() {
    if (mask) return;
    mask = doc.createElement('div');
    mask.className = 'lightbox';
    mask.setAttribute('role', 'dialog');
    mask.setAttribute('aria-modal', 'true');
    mask.setAttribute('aria-label', '图片查看');
    mask.innerHTML =
      '<button type="button" class="lightbox-close" aria-label="关闭图片">×</button>' +
      '<img alt="" tabindex="-1">' +
      '<div class="lightbox-cap" aria-live="polite"></div>';
    maskImg = mask.querySelector('img');
    maskCap = mask.querySelector('.lightbox-cap');
    doc.body.appendChild(mask);
    mask.addEventListener('click', function (e) {
      if (e.target !== maskCap) closeLightbox();
    });
    doc.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeLightbox();
    });
    doc.addEventListener('click', function (e) {
      var img = e.target.closest && e.target.closest('#postContent img');
      if (!img || img.closest('a')) return;
      openLightbox(img);
    });
  }
  function openLightbox(img) {
    ensureLightbox();
    maskImg.src = img.currentSrc || img.src;
    maskImg.alt = img.alt || '';
    var fig = img.closest && img.closest('figure');
    var capEl = fig && fig.querySelector('figcaption');
    var capText = (capEl && capEl.textContent || img.alt || '').trim();
    if (maskCap) maskCap.textContent = capText;
    maskLastFocus = doc.activeElement;
    maskPrevOverflow = doc.body.style.overflow;
    doc.body.style.overflow = 'hidden';
    var layout = doc.getElementById('layout');
    var footer = doc.querySelector('.footer');
    var toTop = doc.getElementById('toTop');
    if (layout) layout.inert = true;
    if (footer) footer.inert = true;
    if (toTop) toTop.inert = true;
    mask.classList.add('is-open');
    /* click 的默认焦点行为（点击不可聚焦元素 → 焦点回 body）在本事件处理完才生效，
       下一 tick 再移焦点才能保住 */
    setTimeout(function () { maskImg.focus({ preventScroll: true }); }, 0);
  }
  function closeLightbox() {
    if (!mask || !mask.classList.contains('is-open')) return;
    mask.classList.remove('is-open');
    doc.body.style.overflow = maskPrevOverflow;
    var layout = doc.getElementById('layout');
    var footer = doc.querySelector('.footer');
    var toTop = doc.getElementById('toTop');
    if (layout) layout.inert = false;
    if (footer) footer.inert = false;
    if (toTop) toTop.inert = false;
    if (maskLastFocus && maskLastFocus.isConnected) maskLastFocus.focus({ preventScroll: true });
    maskLastFocus = null;
  }

  function init() {
    var content = doc.getElementById('postContent');
    if (!content) return;
    ensureLightbox();

    /* 刻度线目录（Dot Timeline TOC） */
    var lineToc = doc.getElementById('lineToc');
    var lineTrack = doc.getElementById('lineTocTrack');
    var lineList = doc.getElementById('lineTocList');
    var lineCount = doc.getElementById('lineTocCount');
    var desktop = window.matchMedia('(min-width: 900px)');

    function positionLineToc() {
      if (!lineToc || !desktop.matches) return;
      var sidebar = doc.getElementById('sidebar');
      if (sidebar) {
        var r = sidebar.getBoundingClientRect();
        /* track 宽 32px、按中心定位；贴着 sidebar 左缘会让右半个刻度点被纸面盖住，
           往左让出半个 track + 2px 间隙，整颗点落在中栏的右留白里 */
        lineToc.style.left = (r.left - 18) + 'px';
      }
    }

    if (lineToc && lineTrack && lineList && !tocBound.has(lineToc)) {
      tocBound.add(lineToc);
      var heads = content.querySelectorAll('h2, h3');
      if (heads.length) {
        lineToc.hidden = false;
        if (lineCount) lineCount.textContent = heads.length + ' 章节';
        var items = [];
        heads.forEach(function (h, idx) {
          if (!h.id) h.id = 'sec-' + idx;
          var isH3 = h.tagName === 'H3';
          var titleText = h.textContent.trim().replace(/^—\s*/, '');

          /* 1. 刻度小点 */
          var dot = doc.createElement('button');
          dot.type = 'button';
          dot.className = 'line-toc-dot' + (isH3 ? ' is-h3' : ' is-h2');
          dot.setAttribute('aria-label', titleText);
          lineTrack.appendChild(dot);

          /* 2. 左侧展开面板中的标题项 */
          var li = doc.createElement('li');
          li.className = 'line-toc-item' + (isH3 ? ' is-h3' : ' is-h2');
          var a = doc.createElement('a');
          a.href = '#' + h.id;
          a.textContent = titleText;
          li.appendChild(a);
          lineList.appendChild(li);

          /* 双向悬停高亮联动 */
          dot.addEventListener('mouseenter', function () { li.classList.add('is-preview'); });
          dot.addEventListener('mouseleave', function () { li.classList.remove('is-preview'); });
          li.addEventListener('mouseenter', function () { dot.classList.add('is-preview'); });
          li.addEventListener('mouseleave', function () { dot.classList.remove('is-preview'); });

          function jump(e) {
            e.preventDefault();
            var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            h.scrollIntoView({ behavior: reduce ? 'instant' : 'smooth', block: 'start' });
            history.replaceState(history.state, '', '#' + h.id);
          }
          dot.addEventListener('click', jump);
          a.addEventListener('click', jump);

          items.push({ dot: dot, li: li, head: h });
        });

        positionLineToc();
        window.addEventListener('resize', positionLineToc);

        /* 鼠标沿刻度轨道划过时做邻近轻放大（极简物理磁吸感） */
        lineTrack.addEventListener('mousemove', function (e) {
          var dots = items.map(function (it) { return it.dot; });
          dots.forEach(function (dot) {
            var r = dot.getBoundingClientRect();
            var dist = Math.abs(e.clientY - (r.top + r.height / 2));
            if (dist < 36) {
              var s = 1 + 0.35 * (1 - dist / 36);
              dot.style.setProperty('--dot-scale', s.toFixed(2));
              dot.classList.toggle('is-near', dist >= 10);
            } else {
              dot.style.removeProperty('--dot-scale');
              dot.classList.remove('is-near');
            }
          });
        });
        lineTrack.addEventListener('mouseleave', function () {
          items.forEach(function (it) {
            it.dot.style.removeProperty('--dot-scale');
            it.dot.classList.remove('is-near');
          });
        });

        var active = null;
        function updateSpy() {
          if (doc.getElementById('lineTocList') !== lineList) return; // pjax 换页后旧列表失效
          var fromTop = window.scrollY + 140;
          var current = items[0];
          for (var i = 0; i < items.length; i++) {
            if (items[i].head.isConnected && items[i].head.offsetTop <= fromTop) current = items[i];
          }
          if (current && current !== active) {
            if (active) {
              active.dot.classList.remove('is-active');
              active.li.classList.remove('is-active');
            }
            current.dot.classList.add('is-active');
            current.li.classList.add('is-active');
            active = current;
            var rect = current.li.getBoundingClientRect();
            var box = lineList.parentElement.getBoundingClientRect();
            if (rect.top < box.top || rect.bottom > box.bottom) {
              current.li.scrollIntoView({ block: 'nearest' });
            }
          }
          if (lineCount) {
            var cRect = content.getBoundingClientRect();
            var maxScroll = content.scrollHeight - window.innerHeight;
            var pct = maxScroll > 0 ? Math.min(100, Math.max(0, Math.round((-cRect.top / maxScroll) * 100))) : 100;
            lineCount.textContent = items.length + ' 章节 · ' + pct + '%';
          }
          /* 评论区进入视口下半段就收起刻度点：它的悬停感应区会压住评论表单的可点区域 */
          var commentsEl = doc.getElementById('comments');
          lineToc.classList.toggle(
            'is-off',
            !!commentsEl && commentsEl.getBoundingClientRect().top < window.innerHeight * 0.5
          );
        }
        window.__moflowTocUpdate = updateSpy;
        bindTocSpy();
        updateSpy();
      }
    }

    /* 代码块复制按钮：包一层 wrapper，按钮挂在 wrapper 上——
       absolute 定位基准从 pre 挪走后，pre 横向滚动按钮不再滚出视野 */
    content.querySelectorAll('pre').forEach(function (pre) {
      if (pre.dataset.moflowCopy) return;
      pre.dataset.moflowCopy = '1';
      var wrap = doc.createElement('div');
      wrap.className = 'code-block';
      pre.parentNode.insertBefore(wrap, pre);
      wrap.appendChild(pre);
      var codeEl = pre.querySelector('code');
      var langMatch = codeEl && (codeEl.className || '').match(/(?:^|\s)(?:language|lang)-([a-z0-9_+-]+)/i);
      /* 没写语言的围栏块：Prism 只认 code[class*=language-*]，它们不会被分词（文本原色、
         本来也没什么可染的），但角标空着会让相邻两块看起来像漏了东西 —— 补一个 TEXT。
         注意不要给它们加 language-* 类：那会让 Prism 去查一个不存在的语法。 */
      var langTag = doc.createElement('span');
      langTag.className = 'code-lang';
      langTag.setAttribute('aria-hidden', 'true');
      langTag.textContent = langMatch ? langMatch[1] : 'TEXT';
      wrap.appendChild(langTag);
      var btn = doc.createElement('button');
      btn.className = 'code-copy';
      btn.type = 'button';
      btn.textContent = '复制';
      btn.addEventListener('click', function () {
        var code = pre.querySelector('code');
        var text = code ? code.innerText : pre.innerText;
        function done(ok) {
          btn.textContent = ok ? '已复制 ✓' : '失败';
          if (ok) btn.classList.add('is-copied');
          setTimeout(function () {
            btn.textContent = '复制';
            btn.classList.remove('is-copied');
          }, 1600);
        }
        function fallback() {
          /* 非安全上下文（http 部署）没有 navigator.clipboard，走隐藏选区 */
          try {
            var ta = doc.createElement('textarea');
            ta.value = text;
            ta.style.cssText = 'position:fixed;opacity:0;left:-9999px;top:0';
            doc.body.appendChild(ta);
            ta.select();
            var ok = doc.execCommand('copy');
            doc.body.removeChild(ta);
            return ok;
          } catch (e) { return false; }
        }
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(
            function () { done(true); },
            function () { done(fallback()); }
          );
        } else {
          done(fallback());
        }
      });
      wrap.appendChild(btn);
    });

    /* 代码高亮：Prism 随文章页在 footer.php 加载；pjax 进文章页时脚本不会执行，
       由 app.js 从新文档里补载。这里调 highlightAll：首屏 Prism 要等 DOMContentLoaded
       才自己跑，我们更早；对已高亮的块幂等（重新读 textContent 再分词，不会二次转义）。 */
    if (window.Prism && typeof window.Prism.highlightAll === 'function') {
      try { window.Prism.highlightAll(); } catch (e) { /* 高亮失败不影响正文 */ }
    }
  }

  init();
  window.MoFlowPost = { init: init };
})();
