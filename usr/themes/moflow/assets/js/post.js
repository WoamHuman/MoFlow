/* MoFlow 文章页交互：TOC / 代码复制 / 图片查看（pjax 可重入） */
(function () {
  'use strict';

  var doc = document;
  /* 绑定哨兵放内存：dataset 会被序列化进 pjax 后退快照，快照恢复后
     新节点「自带哨兵」却没有对应构建/监听逻辑（TOC 高亮会失效）。 */
  var tocBound = new WeakSet();
  /* 减少动效偏好：折叠收起后的回滚、灯箱切换等程序化滚动都尊重它 */
  var reduceMotion = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };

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

  /* ---------- 阅读进度条（模块级单例） ----------
   * scroll/resize 只在模块级绑一次（passive + 16ms 节流），pjax 换文章只替换
   * progressUpdate 的计算目标，不会累积监听器；进度用 transform: scaleX 写，
   * 不触发布局，滚动时只有一行合成层变换。 */
  var progressBound = false, progressUpdate = null, progressLast = 0;
  function bindProgress() {
    if (progressBound) return;
    progressBound = true;
    /* 时间戳节流：同一帧内的连续 scroll 只算一次（16ms ≈ 一帧）。
       不用 rAF 排队：部分 WebView 在切后台/空闲时暂停 rAF，滚动时进度会卡住；
       滚动事件本身就按帧触发，这里再节流一次已经足够轻。 */
    var onMove = function () {
      var now = Date.now();
      if (now - progressLast < 16) return;
      progressLast = now;
      if (progressUpdate) progressUpdate();
    };
    window.addEventListener('scroll', onMove, { passive: true });
    window.addEventListener('resize', onMove, { passive: true });
  }

  /* 进度条：文章容器在视口中的位置 → 0~1；容器比视口还短时视为读完整篇 */
  function initReadProgress(content) {
    var host = content.parentNode;
    if (!host) return;
    var bar = host.querySelector('.read-progress');
    if (!bar) {
      bar = doc.createElement('div');
      bar.className = 'read-progress';
      bar.setAttribute('aria-hidden', 'true');
      bar.innerHTML = '<i class="read-progress-bar"></i>';
      host.insertBefore(bar, host.firstChild);
    }
    var fill = bar.querySelector('.read-progress-bar');
    if (!fill) return;
    var last = -1;
    progressUpdate = function () {
      if (!bar.isConnected) return;
      var r = content.getBoundingClientRect();
      var total = r.height - window.innerHeight;
      var pct = total > 8 ? (-r.top) / total : (r.top < 0 ? 1 : 0);
      if (pct < 0) pct = 0; else if (pct > 1) pct = 1;
      /* 变化小于 0.2% 不写样式：微小滚动不产生样式计算 */
      if (Math.abs(pct - last) < 0.002) return;
      last = pct;
      fill.style.transform = 'scaleX(' + pct.toFixed(4) + ')';
    };
    bindProgress();
    progressUpdate();
  }

  /* ---------- 轻量 lightbox（单例常驻） ---------- */
  var mask = null, maskImg = null, maskCap = null, maskCount = null, maskLastFocus = null, maskPrevOverflow = '';
  var lbList = [], lbIndex = 0, lbTouchX = 0;
  function ensureLightbox() {
    if (mask) return;
    mask = doc.createElement('div');
    mask.className = 'lightbox';
    mask.setAttribute('role', 'dialog');
    mask.setAttribute('aria-modal', 'true');
    mask.setAttribute('aria-label', '图片查看');
    mask.innerHTML =
      '<button type="button" class="lightbox-close" aria-label="关闭图片">×</button>' +
      '<button type="button" class="lightbox-nav is-prev" aria-label="上一张">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>' +
      '</button>' +
      '<button type="button" class="lightbox-nav is-next" aria-label="下一张">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>' +
      '</button>' +
      '<img alt="" tabindex="-1">' +
      '<div class="lightbox-cap" aria-live="polite"></div>' +
      '<div class="lightbox-count" aria-hidden="true"></div>';
    maskImg = mask.querySelector('img');
    maskImg.addEventListener('load', syncLightboxNav);
    window.addEventListener('resize', function () {
      if (mask && mask.classList.contains('is-open')) syncLightboxNav();
    });
    maskCap = mask.querySelector('.lightbox-cap');
    maskCount = mask.querySelector('.lightbox-count');
    doc.body.appendChild(mask);
    var prevBtn = mask.querySelector('.lightbox-nav.is-prev');
    var nextBtn = mask.querySelector('.lightbox-nav.is-next');
    if (prevBtn) prevBtn.addEventListener('click', function () { stepLightbox(-1); });
    if (nextBtn) nextBtn.addEventListener('click', function () { stepLightbox(1); });
    mask.addEventListener('click', function (e) {
      /* 点左右按钮不要顺手关掉灯箱；点背景/图片仍然关闭 */
      if (e.target.closest && e.target.closest('.lightbox-nav')) return;
      if (e.target !== maskCap) closeLightbox();
    });
    /* 触屏左右滑切换（阈值 46px，竖向滑不会误触） */
    mask.addEventListener('touchstart', function (e) {
      lbTouchX = e.touches && e.touches.length ? e.touches[0].clientX : 0;
    }, { passive: true });
    mask.addEventListener('touchend', function (e) {
      if (!lbTouchX || !e.changedTouches || !e.changedTouches.length) return;
      var dx = e.changedTouches[0].clientX - lbTouchX;
      lbTouchX = 0;
      if (Math.abs(dx) > 46) stepLightbox(dx > 0 ? -1 : 1);
    }, { passive: true });
    doc.addEventListener('keydown', function (e) {
      if (!mask.classList.contains('is-open')) return;
      if (e.key === 'Escape') { closeLightbox(); return; }
      if (e.key === 'ArrowLeft') { e.preventDefault(); stepLightbox(-1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); stepLightbox(1); }
    });
    doc.addEventListener('click', function (e) {
      var img = e.target.closest && e.target.closest('#postContent img');
      if (!img || img.closest('a')) return;
      openLightbox(img);
    });
  }
  /* 左右按钮的纵向位置对齐图片中心：灯箱是 flex 居中整组（图 + 标题 + 计数），
     视口 50% 会比图片中线低一截。image 的 load 与窗口变化时重算。 */
  function syncLightboxNav() {
    if (!mask || !maskImg) return;
    var r = maskImg.getBoundingClientRect();
    if (!r || !r.height) return;
    var top = Math.round(r.top + r.height / 2) + 'px';
    var navs = mask.querySelectorAll('.lightbox-nav');
    for (var i = 0; i < navs.length; i++) navs[i].style.top = top;
  }

  function paintLightbox() {
    var img = lbList[lbIndex];
    if (!img) return;
    maskImg.src = img.currentSrc || img.src;
    maskImg.alt = img.alt || '';
    var fig = img.closest && img.closest('figure');
    var capEl = fig && fig.querySelector('figcaption');
    var capText = (capEl && capEl.textContent || img.alt || '').trim();
    if (maskCap) maskCap.textContent = capText;
    if (maskCount) maskCount.textContent = (lbIndex + 1) + ' / ' + lbList.length;
    mask.classList.toggle('is-single', lbList.length < 2);
    syncLightboxNav();
  }

  function stepLightbox(dir) {
    if (lbList.length < 2) return;
    lbIndex = (lbIndex + dir + lbList.length) % lbList.length;
    paintLightbox();
  }

  function openLightbox(img) {
    ensureLightbox();
    /* 灯箱图集取自当前正文，与正文里「不加滤镜」的原图同源，切换图片不会闪 */
    lbList = Array.prototype.slice.call(doc.querySelectorAll('#postContent img')).filter(function (el) {
      return !el.closest('a') && (el.currentSrc || el.src);
    });
    var at = lbList.indexOf(img);
    if (at < 0) { lbList = [img]; at = 0; }
    lbIndex = at;
    paintLightbox();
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
    initReadProgress(content);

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

    /* 刻度点上的单行章节标题气泡：只用透明度 + 4px 位移出现，不遮挡面板 */
    var lineTocTip = null;
    function ensureTip() {
      if (lineTocTip) return lineTocTip;
      lineTocTip = doc.createElement('span');
      lineTocTip.className = 'line-toc-tip';
      lineTocTip.setAttribute('aria-hidden', 'true');
      lineToc.appendChild(lineTocTip);
      return lineTocTip;
    }
    function showTip(dot, text) {
      if (!lineToc || !dot) return;
      var dr = dot.getBoundingClientRect();
      var br = lineToc.getBoundingClientRect();
      if (!dr.width) return;
      var tip = ensureTip();
      tip.textContent = text;
      tip.style.top = Math.round(dr.top + dr.height / 2 - br.top) + 'px';
      tip.classList.add('is-visible');
      lineToc.classList.add('is-tip');
    }
    function hideTip() {
      if (lineTocTip) lineTocTip.classList.remove('is-visible');
      if (lineToc) lineToc.classList.remove('is-tip');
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

          /* 悬停：点旁边浮出单行章节标题（此时整块面板让位，避免两块浮层压在一起） */
          dot.addEventListener('mouseenter', function () { showTip(dot, titleText); });
          dot.addEventListener('mouseleave', hideTip);
          /* 键盘焦点：不弹气泡，改为让面板里的同名条目高亮并滚进可视区，
             这样 Tab 到第 N 个点就能读到第 N 节标题，且不破坏面板内的 Tab 顺序 */
          dot.addEventListener('focus', function () {
            hideTip();
            li.classList.add('is-preview');
            var box = lineList.parentElement;
            if (!box) return;
            var lr = li.getBoundingClientRect();
            var br = box.getBoundingClientRect();
            if (lr.top < br.top || lr.bottom > br.bottom) li.scrollIntoView({ block: 'nearest' });
          });
          dot.addEventListener('blur', function () { li.classList.remove('is-preview'); });
          /* 双向悬停高亮联动（面板条目 → 刻度点） */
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
              active.dot.removeAttribute('aria-current');
            }
            current.dot.classList.add('is-active');
            current.li.classList.add('is-active');
            current.dot.setAttribute('aria-current', 'true');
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

    /* 连续图片成组：>=2 张相邻的纯图片段落收进 .img-group（两列/三列网格），
       单图仍走原来的满宽；灯箱的图集在打开时整篇扫，包不包都不影响切换顺序。 */
    (function groupImages() {
      function isImgOnly(n) {
        if (n.tagName === 'IMG') return true;
        if (n.tagName !== 'P') return false;
        if (n.querySelectorAll('img').length !== 1) return false;
        return n.textContent.replace(/\s/g, '') === '';
      }
      function pickImg(n) { return n.tagName === 'IMG' ? n : n.querySelector('img'); }
      var kids = Array.prototype.slice.call(content.children);
      var i = 0;
      while (i < kids.length) {
        if (!isImgOnly(kids[i])) { i++; continue; }
        var run = [kids[i]], j = i + 1;
        while (j < kids.length && isImgOnly(kids[j])) { run.push(kids[j]); j++; }
        if (run.length >= 2) {
          var fig = doc.createElement('figure');
          fig.className = 'img-group';
          /* 列数只认 2 / 3 两档，4 张以上一律按三列排 */
          fig.setAttribute('data-count', String(run.length >= 3 ? 3 : 2));
          content.insertBefore(fig, run[0]);
          run.forEach(function (n) {
            fig.appendChild(pickImg(n));
            if (n !== fig && n.parentNode) n.parentNode.removeChild(n);
          });
        }
        i = j;
      }
    })();

    /* 代码块：外壳 + 顶部栏（左语言、右复制）+ pre。
       按钮挂在栏里，不再浮在首行上，pre 横向滚动也带不走 */
    content.querySelectorAll('pre').forEach(function (pre) {
      if (pre.dataset.moflowCopy) return;
      pre.dataset.moflowCopy = '1';
      var wrap = doc.createElement('div');
      wrap.className = 'code-block';
      pre.parentNode.insertBefore(wrap, pre);
      wrap.appendChild(pre);
      var head = doc.createElement('div');
      head.className = 'code-head';
      wrap.insertBefore(head, pre);
      var codeEl = pre.querySelector('code');
      var langMatch = codeEl && (codeEl.className || '').match(/(?:^|\s)(?:language|lang)-([a-z0-9_+-]+)/i);
      /* 没写语言的围栏块：Prism 只认 code[class*=language-*]，它们不会被分词（文本原色、
         本来也没什么可染的），但角标空着会让相邻两块看起来像漏了东西 —— 补一个 TEXT。
         注意不要给它们加 language-* 类：那会让 Prism 去查一个不存在的语法。 */
      var langTag = doc.createElement('span');
      langTag.className = 'code-lang';
      langTag.setAttribute('aria-hidden', 'true');
      langTag.textContent = langMatch ? langMatch[1] : 'TEXT';
      head.appendChild(langTag);
      /* 复制反馈：按钮本身换配色 + 文案，另配一条 role=status 的读屏播报 */
      var status = doc.createElement('span');
      status.className = 'code-status';
      status.setAttribute('role', 'status');
      status.setAttribute('aria-live', 'polite');
      wrap.appendChild(status);
      var copyTimer = 0;
      var btn = doc.createElement('button');
      btn.className = 'code-copy';
      btn.type = 'button';
      btn.textContent = '复制';
      btn.setAttribute('aria-label', '复制代码');
      btn.addEventListener('click', function () {
        var code = pre.querySelector('code');
        var text = code ? code.innerText : pre.innerText;
        function done(ok) {
          clearTimeout(copyTimer);
          btn.textContent = ok ? '已复制 ✓' : '复制失败';
          btn.classList.toggle('is-copied', ok);
          btn.classList.toggle('is-failed', !ok);
          if (status) status.textContent = ok ? '代码已复制到剪贴板' : '复制失败，请手动选择代码';
          copyTimer = setTimeout(function () {
            btn.textContent = '复制';
            btn.classList.remove('is-copied', 'is-failed');
            if (status) status.textContent = '';
          }, 1900);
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
      head.appendChild(btn);

      /* 长代码默认折叠：只裁「显示高度」（pre 的 max-height），复制仍取完整
         code.innerText，不受折叠影响；折叠后按钮固定在右下角。 */
      if (pre.scrollHeight > 420) {
        wrap.classList.add('is-collapsed');
        var fade = doc.createElement('span');
        fade.className = 'code-fade';
        fade.setAttribute('aria-hidden', 'true');
        wrap.appendChild(fade);
        var toggle = doc.createElement('button');
        toggle.type = 'button';
        toggle.className = 'code-toggle';
        toggle.setAttribute('aria-expanded', 'false');
        toggle.innerHTML = '<span class="code-toggle-text">展开全部</span>' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
        toggle.addEventListener('click', function () {
          var opened = wrap.classList.toggle('is-open');
          toggle.setAttribute('aria-expanded', opened ? 'true' : 'false');
          var label = toggle.querySelector('.code-toggle-text');
          if (label) label.textContent = opened ? '收起代码' : '展开全部';
          /* 收起时把视口带回块顶部，避免停在代码中间不知道该看哪 */
          if (!opened) {
            var top = wrap.getBoundingClientRect().top + window.pageYOffset - 92;
            if (window.pageYOffset > top) {
              window.scrollTo({ top: Math.max(0, top), behavior: reduceMotion.matches ? 'instant' : 'smooth' });
            }
          }
        });
        wrap.appendChild(toggle);
      }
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
