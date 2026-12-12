/* MoFlow：首屏、换页、界面交互与播放器 */
(function () {
  'use strict';

  var doc = document, root = doc.documentElement;
  var motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var desktop = window.matchMedia('(min-width: 900px)');

  /* ================= 顶部进度条（CSS transition 驱动） ================= */
  var loader = doc.getElementById('loader');
  var loaderBar = loader && loader.querySelector('.loader-bar');
  var loaderHideTimer = 0;

  function loaderStart() {
    if (!loader || !loaderBar) return;
    clearTimeout(loaderHideTimer);
    loader.classList.add('is-loading');
    loaderBar.style.transition = 'none';
    loaderBar.style.width = '8%';
    void loaderBar.offsetWidth;
    loaderBar.style.transition = 'width 6s cubic-bezier(.15, .6, .35, 1)';
    loaderBar.style.width = '85%';
  }
  function loaderFinish() {
    if (!loader || !loaderBar || !loader.classList.contains('is-loading')) return;
    loaderBar.style.transition = 'width .25s ease-out';
    loaderBar.style.width = '100%';
    loaderHideTimer = setTimeout(function () {
      loader.classList.remove('is-loading');
    }, 320);
  }

  /* 顶栏进度条只在 pjax 时出现：本脚本 defer 执行时 readyState 已过 loading，
     首载分支永不触发（2.5.1 审计确认），已删；loaderStart/Finish 留给 pjax 用 */

  /* ================= 暗色模式（「墨染」圆形扩散切换，与路由 wipe 完全隔离） ================= */
  var themeTimer = 0;
  /* 主题过渡的序号：收尾清理只允许最新一次执行（连点/与 wipe 交错时，
     旧过渡的 finally 会晚一帧，不能让它改掉新过渡的规则）。 */
  var themeSeq = 0;
  function setScheme(mode, persist) {
    root.dataset.scheme = mode;
    if (persist) {
      try { localStorage.setItem('moflow-scheme', mode); } catch (e) {}
    }
  }
  function toggleScheme(trigger) {
    var next = root.dataset.scheme === 'dark' ? 'light' : 'dark';
    var seq = ++themeSeq;
    if (trigger && trigger.blur) trigger.blur();
    /* 切换期间摘掉按钮的按压/焦点底色：个别浏览器会把 :active 高亮
       留到快照/下一帧，表现为页眉闪一下。CSP 无关，纯 class 覆盖。 */
    if (trigger && trigger.classList) {
      trigger.classList.add('is-theme-switching');
      setTimeout(function () { trigger.classList.remove('is-theme-switching'); }, 520);
    }
    if (motion.matches) {
      setScheme(next, true);
      return;
    }
    if (!doc.startViewTransition || activeTransition) {
      clearTimeout(themeTimer);
      root.classList.add('is-theming');
      setScheme(next, true);
      themeTimer = setTimeout(function () { root.classList.remove('is-theming'); }, 320);
      return;
    }
    var x = window.innerWidth / 2, y = window.innerHeight / 2;
    if (trigger && trigger.getBoundingClientRect) {
      var r = trigger.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        x = r.left + r.width / 2;
        y = r.top + r.height / 2;
      }
    }
    var maxR = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
    var run = function () {
      if (seq !== themeSeq) return; // 已被下一次切换接管
      root.dataset.vt = 'theme';
      /* 先写初始 0 圈裁剪，保证伪元素创建的第一帧新快照不可见；
         动画在 vt.ready 后才挂，否则中间那一帧会整屏闪新主题（深→浅时是白）。 */
      root.style.setProperty('--vt-theme-clip', 'circle(0px at ' + x + 'px ' + y + 'px)');
      var vt = doc.startViewTransition(function () { setScheme(next, true); });
      vt.ready.then(function () {
        root.animate(
          { clipPath: ['circle(0px at ' + x + 'px ' + y + 'px)', 'circle(' + maxR + 'px at ' + x + 'px ' + y + 'px)'] },
          {
            duration: 420, easing: 'cubic-bezier(.22, 1, .36, 1)',
            /* fill forwards：动画结束后继续停在满圈。默认 fill:none 会在
               420ms 结束的瞬间把 clip-path 弹回 CSS 的 0 圈，露出旧快照
               → 切换完成时整页闪一下（2.9.8 修）。 */
            fill: 'forwards',
            pseudoElement: '::view-transition-new(root)'
          }
        );
      }).catch(function () {});
      vt.finished.then(function () {
        if (seq !== themeSeq) return;
        /* 过渡结束时浏览器会把伪元素动画一起移除（fill:forwards 也留不住），
           而 CSS 兜底裁剪还是 0 圈；在伪元素真正销毁前的最后一帧会露出
           旧快照（切换完成时整页闪一下）。先把兜底值同步推到满圈。 */
        root.style.setProperty('--vt-theme-clip', 'circle(' + maxR + 'px at ' + x + 'px ' + y + 'px)');
      }).catch(function () {}).finally(function () {
        if (seq !== themeSeq) return;
        /* finished 的微任务可能早于伪元素从渲染树移除。若此刻就摘
           data-vt，伪元素会切回默认 wipe 规则（mask/animation）而跳变。
           延后一帧再清；清理时也不再移除裁剪变量（保留满圈兜底）。 */
        var cleanup = function () {
          if (seq !== themeSeq) return;
          if (root.dataset.vt === 'theme') delete root.dataset.vt;
        };
        /* 双 rAF：伪元素销毁可能晚于 finished 一帧；期间保持 data-vt 规则
           （裁剪已是满圈）比提前切回 wipe 规则安全。 */
        if (window.requestAnimationFrame) {
          requestAnimationFrame(function () { requestAnimationFrame(cleanup); });
        } else setTimeout(cleanup, 32);
      });
    };
    if (trigger && window.requestAnimationFrame) requestAnimationFrame(run);
    else run();
  }
  try {
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function (ev) {
      if (!localStorage.getItem('moflow-scheme')) setScheme(ev.matches ? 'dark' : 'light', false);
    });
  } catch (e) {}

  /* ================= 首屏转场（照抄 blogs.mtcacg.top 的参数） =================
   * 深幕 + 朱砂幕先后上滑，站名逐字 42ms 升起；
   * 点击 / 按键 / 滚轮 / 触摸可跳过。每次进入页面都播（不再做会话门控）。
   */
  function playIntro() {
    var intro = doc.getElementById('intro');
    if (!intro) return;

    /* 评论提交成功会 302 回本页 #comment-N：这是动作反馈而不是"进入网站"，
       再播一遍幕布会盖住刚发出的评论，所以带评论锚点时直接跳过 */
    if (motion.matches || root.classList.contains('no-intro') || /^#comment-\d+$/.test(location.hash)) {
      intro.remove();
      return;
    }

    var nameEl = doc.getElementById('introName');
    var brand = (doc.body.getAttribute('data-brand') || '').trim();
    if (!brand) brand = (doc.title.split(/[-–|]/)[0] || '').trim() || 'MoFlow';

    /* 逐字建 span；末尾补一个朱砂点 */
    var frag = doc.createDocumentFragment();
    Array.from(brand).forEach(function (ch) {
      var s = doc.createElement('span');
      s.className = 'il';
      s.textContent = ch === ' ' ? '\u00a0' : ch;
      frag.appendChild(s);
    });
    var dot = doc.createElement('span');
    dot.className = 'il il-dot';
    dot.textContent = '.';
    frag.appendChild(dot);
    nameEl.innerHTML = '';
    nameEl.appendChild(frag);

    var letters = Array.prototype.slice.call(nameEl.querySelectorAll('.il'));
    var base = intro.querySelector('.intro-sweep-base');
    var accent = intro.querySelector('.intro-sweep-accent');
    var EASE = 'cubic-bezier(.76, 0, .24, 1)';
    var STEP = 42;
    var START = 80;
    var HOLD = 270;
    var SWEEP = 640;
    var END_LAG = 105;

    doc.body.style.overflow = 'hidden';

    letters.forEach(function (el, i) {
      el.animate(
        [{ opacity: 0, transform: 'translateY(.5em)' }, { opacity: 1, transform: 'translateY(0)' }],
        { duration: 460, delay: START + i * STEP, easing: EASE, fill: 'forwards' }
      );
    });

    var curtainAt = START + letters.length * STEP + HOLD;
    var up = [{ transform: 'translateY(0)' }, { transform: 'translateY(-100%)' }];
    if (base) base.animate(up, { duration: SWEEP, delay: curtainAt, easing: EASE, fill: 'forwards' });
    var last = accent && accent.animate(up, { duration: SWEEP, delay: curtainAt + END_LAG, easing: EASE, fill: 'forwards' });

    var done = false;
    function finish() {
      if (done) return;
      done = true;
      clearTimeout(introTimer);
      window.removeEventListener('keydown', skip);
      window.removeEventListener('wheel', skip);
      window.removeEventListener('touchmove', skip);
      doc.body.style.overflow = '';
      intro.remove();
      /* intro 锁滚动期间刷新恢复无效，解锁后校正一次 */
      restoreBootScroll();
    }

    if (last && last.addEventListener) last.addEventListener('finish', finish);
    /* 动画事件丢失时也要收掉幕布。 */
    var introTimer = setTimeout(finish, curtainAt + END_LAG + SWEEP + 250);

    function skip() {
      try {
        intro.getAnimations({ subtree: true }).forEach(function (a) {
          try { a.finish(); } catch (e) {}
        });
      } catch (e) {}
      finish();
    }
    intro.addEventListener('click', skip);
    window.addEventListener('keydown', skip, { once: true });
    window.addEventListener('wheel', skip, { once: true, passive: true });
    window.addEventListener('touchmove', skip, { once: true, passive: true });
  }

  /* ================= 页面壳（顶栏/搜索/抽屉）可重入初始化 ================= */
  var closeTimers = new WeakMap();

  /* 绑定哨兵放在内存里而不是 dataset：dataset 会被序列化进
     backSnapCache 的 outerHTML 快照，快照恢复后新节点「看起来已绑定」
     却没有任何监听器（移动端菜单点不动、刷新才好，2.9.7 修）。
     WeakSet 随节点销毁自动失效，pjax 重建的元素会重新绑定。 */
  var boundEls = new WeakSet();
  function onceBound(el) {
    if (!el || boundEls.has(el)) return false;
    boundEls.add(el);
    return true;
  }

  function isOpen(panel) {
    return !!panel && panel.classList.contains('is-open');
  }

  function setPanel(panel, open) {
    if (!panel) return;
    clearTimeout(closeTimers.get(panel));
    panel.classList.toggle('is-open', open);
    panel.classList.remove('is-closing');
    if (open) panel.hidden = false;
    else if (!motion.matches) panel.classList.add('is-closing');

    if (!open) {
      var finish = function () {
        panel.classList.remove('is-closing');
        panel.hidden = true;
        closeTimers.delete(panel);
      };
      if (motion.matches) finish();
      else closeTimers.set(panel, setTimeout(finish, 280));
    }
  }

  function focusControl(control) {
    if (control) control.focus({ preventScroll: true });
  }

  var topbarTy = 0;
  function syncTopbarViewport() {
    var topbar = doc.getElementById('topbar');
    if (!topbar) return;
    var panel = doc.getElementById('searchPanel');
    var vv = window.visualViewport;
    /* 用扣除已加 transform 的原始 top 判吸顶，防止设完 translateY 后下一帧误判脱顶导致抖动 */
    var rawTop = topbar.getBoundingClientRect().top - topbarTy;
    if (!desktop.matches && isOpen(panel) && vv && vv.offsetTop > 0 && rawTop <= 1) {
      topbarTy = Math.round(vv.offsetTop);
      topbar.style.transform = 'translateY(' + topbarTy + 'px)';
    } else if (topbarTy || topbar.style.transform) {
      topbarTy = 0;
      topbar.style.transform = '';
    }
  }

  function openSearch() {
    var panel = doc.getElementById('searchPanel');
    var trigger = doc.getElementById('searchBtn');
    if (!panel || !trigger) return;
    toggleDrawer(false, false);
    closePlayerLists(false);
    /* 移动端首页若上方有头图，点开搜索时先把顶栏滚到视口顶部吸顶，确保滑动信息流时搜索栏始终跟随 */
    if (!desktop.matches) {
      var topbar = doc.getElementById('topbar');
      if (topbar) {
        var topGap = topbar.getBoundingClientRect().top;
        if (topGap > 1) window.scrollTo({ top: Math.max(0, window.scrollY + topGap), behavior: 'instant' });
      }
    }
    root.classList.add('is-search-open');
    panel.inert = false;
    setPanel(panel, true);
    trigger.setAttribute('aria-expanded', 'true');
    syncTopbarViewport();
    var input = doc.getElementById('searchInput');
    if (input) input.focus({ preventScroll: true });
  }

  function closeSearch(restoreFocus) {
    var panel = doc.getElementById('searchPanel');
    if (!isOpen(panel)) return false;
    var trigger = doc.getElementById('searchBtn');
    if (restoreFocus) focusControl(trigger);
    root.classList.remove('is-search-open');
    panel.inert = true;
    setPanel(panel, false);
    if (trigger) trigger.setAttribute('aria-expanded', 'false');
    syncTopbarViewport();
    return true;
  }

  function toggleDrawer(open, restoreFocus) {
    var drawer = doc.getElementById('drawer');
    var burger = doc.getElementById('navBurger');
    if (!drawer || open === isOpen(drawer) || (open && desktop.matches)) return false;
    var mask = doc.getElementById('drawerMask');
    var layout = doc.getElementById('layout');
    var footer = doc.querySelector('.footer');
    var toTop = doc.getElementById('toTop');
    if (open) {
      closeSearch(false);
      closePlayerLists(false);
    } else closePlayerLists(false);
    if (burger) burger.setAttribute('aria-expanded', String(open));
    /* 背景的 inert 只在打开时置位；关闭时保持到动画收尾再复位，
       否则 is-closing 的 200+ms 里 Tab 会落回背后内容 */
    if (open) {
      if (layout) layout.inert = true;
      if (footer) footer.inert = true;
      if (toTop) toTop.inert = true;
    }
    if (!open && restoreFocus) focusControl(burger);
    drawer.inert = !open;
    drawer.setAttribute('aria-hidden', String(!open));
    setPanel(drawer, open);
    setPanel(mask, open);
    doc.body.style.overflow = open ? 'hidden' : '';
    if (open) focusControl(doc.getElementById('drawerClose'));
    if (!open) {
      if (motion.matches) releaseDrawerInert();
      else setTimeout(releaseDrawerInert, 300);
    }
    return true;
  }

  function releaseDrawerInert() {
    if (isOpen(doc.getElementById('drawer'))) return;
    var layout = doc.getElementById('layout');
    var footer = doc.querySelector('.footer');
    var toTop = doc.getElementById('toTop');
    if (layout) layout.inert = false;
    if (footer) footer.inert = false;
    if (toTop) toTop.inert = false;
  }

  function initChrome() {
    /* 深浅色按钮：桌面左栏一个、移动顶栏一个 */
    Array.prototype.forEach.call(doc.querySelectorAll('.js-scheme'), function (btn) {
      if (!onceBound(btn)) return;
      btn.addEventListener('click', function () {
        toggleScheme(btn);
      });
    });

    var searchBtn = doc.getElementById('searchBtn');
    if (searchBtn && onceBound(searchBtn)) {
      searchBtn.addEventListener('click', function () {
        var panel = doc.getElementById('searchPanel');
        if (isOpen(panel)) closeSearch(true); else openSearch();
      });
      var searchClose = doc.getElementById('searchClose');
      if (searchClose && onceBound(searchClose)) searchClose.addEventListener('click', function () { closeSearch(true); });
      var searchForm = doc.getElementById('searchForm');
      if (searchForm && onceBound(searchForm)) {
        searchForm.addEventListener('submit', function (e) {
          e.preventDefault();
          var input = doc.getElementById('searchInput');
          /* Typecho Request::getPathInfo() 先 urldecode 再匹配 [^/]+，把 / 替为空格避免 404 */
          var q = (input && input.value || '').replace(/\//g, ' ').trim();
          if (!q) return;
          closeSearch(false);
          var tmpl = searchForm.dataset.url || '';
          var targetUrl = tmpl.indexOf('__KW__') !== -1
            ? tmpl.replace('__KW__', encodeURIComponent(q))
            : tmpl + encodeURIComponent(q);
          pjaxGo(targetUrl);
        });
      }
    }

    var burger = doc.getElementById('navBurger');
    if (burger && onceBound(burger)) {
      burger.addEventListener('click', function () { toggleDrawer(true); });
    }
  }

  function bindChromeEvents() {
    var drawer = doc.getElementById('drawer');
    ['drawerMask', 'drawerClose'].forEach(function (id) {
      var control = doc.getElementById(id);
      if (control) control.addEventListener('click', function () { toggleDrawer(false, true); });
    });
    if (drawer) drawer.addEventListener('click', function (e) {
      if (e.target.closest('a[href]')) toggleDrawer(false, false);
    });
    /* 旧 Safari 无 addEventListener（要 addListener），异常会中断后续全局绑定，必须包住 */
    function onDesktopChange() {
      if (desktop.matches) toggleDrawer(false, false);
      else closePlayerLists(false);
    }
    try { desktop.addEventListener('change', onDesktopChange); }
    catch (e) { try { desktop.addListener(onDesktopChange); } catch (e2) {} }

    doc.addEventListener('click', function (e) {
      if (!e.target.closest('#searchPanel, #searchBtn')) closeSearch(false);
      if (!e.target.closest('.player-list, .player-list-toggle')) closePlayerLists(false);
    });
    /* 移动端打开搜索栏后滑动信息流时收起输入焦点（键盘），避免 visualViewport 偏移把顶栏顶出视野 */
    doc.addEventListener('touchmove', function (e) {
      if (desktop.matches) return;
      var panel = doc.getElementById('searchPanel');
      if (!isOpen(panel) || e.target.closest('#searchPanel')) return;
      var input = doc.getElementById('searchInput');
      if (input && doc.activeElement === input) input.blur();
    }, { passive: true });
    doc.addEventListener('keydown', function (e) {
      if (e.defaultPrevented) return;
      if (e.key === 'Escape') {
        if (doc.querySelector('.lightbox.is-open')) return;
        if (closePlayerLists(true) || closeSearch(true) || toggleDrawer(false, true)) {
          e.preventDefault();
        }
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        /* 在输入框里打字时不劫持（浏览器默认的地址栏聚焦等） */
        if (e.target && e.target.matches && e.target.matches('input, textarea, select, [contenteditable]')) return;
        e.preventDefault();
        if (!closeSearch(true)) openSearch();
      } else if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        if (e.target && e.target.matches && e.target.matches('input, textarea, select, [contenteditable]')) return;
        if (!isOpen(doc.getElementById('searchPanel')) && !doc.querySelector('.lightbox.is-open')) {
          e.preventDefault();
          openSearch();
        }
      } else if (e.key === 'Tab' && isOpen(drawer)) {
        var controls = Array.prototype.filter.call(drawer.querySelectorAll('a[href], button, input'), function (el) {
          return !el.disabled && !el.closest('[inert], [hidden]') && el.getClientRects().length > 0;
        });
        var edge = e.shiftKey ? controls[0] : controls[controls.length - 1];
        if (edge && (doc.activeElement === edge || !drawer.contains(doc.activeElement))) {
          e.preventDefault();
          focusControl(e.shiftKey ? controls[controls.length - 1] : controls[0]);
        }
      }
    });
  }

  /* ================= 本地音乐播放器（右下角常驻条 + 移动抽屉） =================
   * UI 有两份（右下角常驻条 / 抽屉），全部 class 寻址、状态逐实例同步；
   * <audio> 与常驻条都常驻在 #layout 之外（footer.php），pjax 两份 UI 都不重建；
   * 当前曲目索引存在 window.__moPlayerState，新 UI 从 audio 读回进度与播放状态。
   */
  var PKEY = '__moPlayerState';

  function fmtTime(sec) {
    if (!isFinite(sec) || sec < 0) return '0:00';
    var m = Math.floor(sec / 60), s = Math.floor(sec % 60);
    return m + ':' + (s < 10 ? '0' : '') + s;
  }

  function playerRoots() {
    return Array.prototype.slice.call(doc.querySelectorAll('.mo-player'));
  }
  function playerAudio() { return doc.getElementById('moAudio'); }
  /* 歌单单一数据源：footer.php 的 <template id="moPlaylistData">（与 <audio>、
     抽屉那份列表 DOM 同寿命），不再依赖「第一份 .mo-player」的 DOM 属性。 */
  var playlistData = null;
  function playerData() {
    if (playlistData) return playlistData;
    playlistData = [];
    var t = doc.getElementById('moPlaylistData');
    if (t) {
      /* template 的子节点在 content fragment 里，textContent 必须从 content 取 */
      var text = t.content ? t.content.textContent : t.innerHTML;
      try {
        var list = JSON.parse(text || '[]');
        if (Array.isArray(list)) playlistData = list;
      } catch (e) {}
    }
    return playlistData;
  }

  /* 拖拽进度条期间挂起 timeupdate 对 value 的抢写，否则拇指会被拉回实际播放位置 */
  var playerSeeking = false;

  /* 拖拽预览：只更新 UI 显示目标时间，不 seek 不写回 audio */
  function playerPreviewSeek(bar) {
    var a = playerAudio();
    if (!a || !isFinite(a.duration) || a.duration <= 0) return;
    var ratio = bar.valueAsNumber / Number(bar.max);
    var t = ratio * a.duration;
    playerRoots().forEach(function (r) {
      var b = r.querySelector('.player-bar');
      if (b) {
        b.style.setProperty('--player-progress', ratio * 100 + '%');
        b.setAttribute('aria-valuetext', fmtTime(t) + ' / ' + fmtTime(a.duration));
      }
      var c = r.querySelector('.player-cur');
      if (c) c.textContent = fmtTime(t);
    });
  }

  function paintProgress() {
    var a = playerAudio();
    if (!a || playerSeeking) return;
    var d = isFinite(a.duration) ? a.duration : 0;
    var t = a.currentTime || 0;
    var ratio = d ? Math.min(t / d, 1) : 0;
    var cur = fmtTime(t), dur = fmtTime(d);
    playerRoots().forEach(function (r) {
      var bar = r.querySelector('.player-bar');
      if (bar) {
        bar.disabled = d <= 0;
        bar.value = Math.round(ratio * 1000);
        bar.style.setProperty('--player-progress', ratio * 100 + '%');
        bar.setAttribute('aria-valuetext', cur + ' / ' + dur);
      }
      var c = r.querySelector('.player-cur');
      if (c) c.textContent = cur;
      var u = r.querySelector('.player-dur');
      if (u) u.textContent = dur;
    });
  }

  function paintPlayState() {
    var a = playerAudio();
    var playing = !!(a && !a.paused && a.src);
    playerRoots().forEach(function (r) {
      var p = r.querySelector('.player-play');
      if (p) {
        p.classList.toggle('is-playing', playing);
        p.setAttribute('aria-label', playing ? '暂停' : '播放');
      }
      r.classList.toggle('is-playing', playing);
    });
  }

  /* 播放失败（坏 URL / iOS 低电量模式拦自动播放）：给出可感知反馈，paintTrack 在切歌时覆盖自愈 */
  function playerFail() {
    paintPlayState();
    playerRoots().forEach(function (r) {
      var t = r.querySelector('.player-title');
      if (t) t.textContent = '播放失败，试试其他曲目';
    });
  }

  function paintTrack() {
    var st = window[PKEY];
    var data = playerData();
    if (!data.length || !st) return;
    if (st.idx >= data.length || st.idx < 0) st.idx = 0;
    var cur = data[st.idx] || {};
    var title = cur.title || '';
    var artist = cur.artist || '';
    var cover = cur.cover || '';
    playerRoots().forEach(function (r) {
      var t = r.querySelector('.player-title');
      if (t) t.textContent = title;
      var ar = r.querySelector('.player-artist');
      if (ar) ar.textContent = artist;
      var cv = r.querySelector('.player-cover');
      if (cv) {
        cv.style.backgroundImage = cover ? 'url("' + cover + '")' : '';
        cv.classList.toggle('has-img', !!cover);
      }
      Array.prototype.forEach.call(r.querySelectorAll('.player-item'), function (el, i) {
        var active = i === st.idx && i < data.length;
        el.classList.toggle('is-current', active);
        var control = el.querySelector('.player-track-button');
        if (!control) return;
        if (active) control.setAttribute('aria-current', 'true');
        else control.removeAttribute('aria-current');
      });
    });
    /* 标题/歌手换行会改变常驻条高度，右栏让位量要跟着重算 */
    placePlayerFloat();
  }

  var switchTimer = 0;
  function paintVolume() {
    var a = playerAudio();
    if (!a) return;
    var v = a.muted ? 0 : Math.round((a.volume || 0) * 100);
    playerRoots().forEach(function (r) {
      var m = r.querySelector('.player-mute');
      if (m) {
        m.classList.toggle('is-muted', !!a.muted || a.volume === 0);
        m.setAttribute('aria-label', a.muted ? '取消静音' : '静音');
      }
      var vb = r.querySelector('.player-vol-bar');
      if (vb) {
        vb.value = v;
        vb.style.setProperty('--vol-progress', v + '%');
      }
    });
  }

  function playerLoad(i, autoplay) {
    var data = playerData();
    var a = playerAudio();
    var st = window[PKEY] || (window[PKEY] = { idx: 0 });
    if (!a || !data.length) return;
    if (i < 0) i = data.length - 1;
    if (i >= data.length) i = 0;
    var changed = st.idx !== i && !!a.src;
    st.idx = i;
    a.src = data[i].src || '';
    a.load();
    if (changed && !motion.matches) {
      clearTimeout(switchTimer);
      playerRoots().forEach(function (r) { r.classList.add('is-switching'); });
      switchTimer = setTimeout(function () {
        playerRoots().forEach(function (r) { r.classList.remove('is-switching'); });
      }, 170);
    }
    paintTrack();
    paintPlayState();
    paintProgress();
    if (autoplay) {
      var p = a.play();
      if (p && p.catch) p.catch(playerFail);
    }
  }

  function bindPlayerAudio() {
    if (window.__moAudioBound) return;
    var a = playerAudio();
    if (!a) return;
    window.__moAudioBound = true;
    try {
      var savedVol = parseFloat(localStorage.getItem('moflow-volume'));
      if (!isNaN(savedVol) && savedVol >= 0 && savedVol <= 1) a.volume = savedVol;
      else a.volume = 0.8;
    } catch (e) { a.volume = 0.8; }
    a.addEventListener('timeupdate', paintProgress);
    a.addEventListener('durationchange', paintProgress);
    a.addEventListener('play', paintPlayState);
    a.addEventListener('pause', paintPlayState);
    a.addEventListener('volumechange', paintVolume);
    a.addEventListener('error', playerFail);
    a.addEventListener('ended', function () {
      var data = playerData();
      var st = window[PKEY];
      if (!data.length || !st) return;
      /* 顺序播到最后一首就停住，不循环骚扰 */
      if (st.idx + 1 < data.length) playerLoad(st.idx + 1, true);
      else paintPlayState();
    });
  }

  /* 外置歌单各自收起，Esc 优先关内层。 */
  function closePlayerLists(restoreFocus) {
    var closed = false;
    playerRoots().forEach(function (r) {
      var list = r.querySelector('.player-list');
      var toggle = r.querySelector('.player-list-toggle');
      if (!isOpen(list)) return;
      if (restoreFocus) focusControl(toggle);
      list.inert = true;
      setPanel(list, false);
      if (toggle) toggle.setAttribute('aria-expanded', 'false');
      closed = true;
    });
    return closed;
  }

  function sizePlayerList(r) {
    var inDrawer = r.closest('#drawer');
    var inFloat = r.closest('.player-float');
    var box = inFloat || r;
    var rect = box.getBoundingClientRect();
    var viewport = window.visualViewport;
    var top = viewport ? viewport.offsetTop : 0;
    var bottom = top + (viewport ? viewport.height : window.innerHeight);
    /* 抽屉与右下角常驻条的列表统一从卡片正上方弹出，算「卡片顶边到视口顶边」的可用空间（扣 8px 间距 + 12px 顶边距） */
    var available = (inDrawer || inFloat) ? rect.top - top - 20
                 : bottom - rect.bottom - 20;
    r.style.setProperty('--player-list-max', Math.max(0, Math.floor(available)) + 'px');
  }

  function togglePlayerList(r) {
    var list = r.querySelector('.player-list');
    var toggle = r.querySelector('.player-list-toggle');
    if (!list || !toggle) return;
    var open = !isOpen(list);
    closePlayerLists(false);
    if (!open) return;
    sizePlayerList(r);
    /* 可用高度不足（极矮视口/键盘弹起）时不开，避免弹个 14px 空壳 */
    var maxH = parseInt(r.style.getPropertyValue('--player-list-max'), 10) || 0;
    if (maxH < 60) return;
    list.inert = false;
    setPanel(list, true);
    toggle.setAttribute('aria-expanded', 'true');
    var curItem = list.querySelector('.player-item.is-current');
    if (curItem) curItem.scrollIntoView({ block: 'nearest' });
  }

  function syncSidebarOverflow(sb) {
    if (!sb) return;
    var more = sb.scrollHeight - sb.clientHeight > 2 &&
      sb.scrollTop + sb.clientHeight < sb.scrollHeight - 2;
    sb.classList.toggle('is-overflow', more);
  }

  /* 右下角常驻条与右栏同宽、并且在纸面里左右等距：fixed 定位引用不到 grid 列宽，按 sidebar 实测设置。
     宽度取列内容盒（扣除列 padding），水平位置取左右 padding 的中点——直接贴内容盒的话
     左 padding 24 / 右 padding 28 会让卡片看起来偏左 2px（「左窄右宽」）。
     sidebar 在 #layout 内、pjax 会被重建，所以 initPage 每次都要重跑 */
  function placePlayerFloat() {
    var f = doc.querySelector('.player-float');
    if (!f) return;
    var s = doc.querySelector('.sidebar-column');
    var sb = s ? s.querySelector('.sidebar-body') : null;
    if (!s || !desktop.matches) {
      f.style.left = ''; f.style.right = ''; f.style.width = '';
      doc.body.style.removeProperty('--player-space');
      if (sb) sb.classList.remove('is-overflow');
      return;
    }
    var r = s.getBoundingClientRect();
    var cs = doc.defaultView.getComputedStyle(s);
    var padL = parseFloat(cs.paddingLeft) || 0;
    var padR = parseFloat(cs.paddingRight) || 0;
    var w = r.width - padL - padR;
    if (!r.width || w <= 0) {
      f.style.left = ''; f.style.right = ''; f.style.width = '';
      doc.body.style.removeProperty('--player-space');
      if (sb) sb.classList.remove('is-overflow');
      return;
    }
    var padC = (padL + padR) / 2;
    /* 用 left 而非 right 定位：左侧永远没有滚动条沟槽，intro/lightbox 锁 body overflow 时
       不会受 clientWidth 波动影响（配合 html { scrollbar-gutter: stable } 零跳动） */
    f.style.left = Math.max(0, r.left + padC) + 'px';
    f.style.right = 'auto';
    f.style.width = w + 'px';
    /* 严格把 .sidebar-body 停在播放器上沿上方 16px：padding-bottom 写死按实测高度 */
    var fr = f.getBoundingClientRect();
    var space = fr.height + 18 + 16;
    doc.body.style.setProperty('--player-space', Math.round(space) + 'px');
    /* 900–1000px 换行后静音钮可能落到卡片左缘或右缘，把悬浮音量条水平夹在卡片内边距内 */
    var vb = f.querySelector('.player-vol-bar');
    var vm = f.querySelector('.player-mute');
    if (vb && vm) {
      var mr = vm.getBoundingClientRect();
      var mc = mr.left + mr.width / 2;
      var half = (vb.offsetWidth || 82) / 2;
      var dx = Math.max(fr.left + 8 - (mc - half), Math.min(0, fr.right - 8 - (mc + half)));
      vb.style.setProperty('--vol-shift', Math.round(dx) + 'px');
    }
    if (sb) {
      if (onceBound(sb)) {
        sb.addEventListener('scroll', function () { syncSidebarOverflow(sb); }, { passive: true });
      }
      syncSidebarOverflow(sb);
    }
  }

  function initPlayer() {
    var roots = playerRoots();
    if (!roots.length || !playerAudio()) return;
    var st = window[PKEY] || (window[PKEY] = { idx: 0 });

    bindPlayerAudio();
    paintTrack();
    paintPlayState();
    paintProgress();
    paintVolume();

    roots.forEach(function (r) {
      if (!onceBound(r)) return;

      var play = r.querySelector('.player-play');
      if (play) play.addEventListener('click', function () {
        var a = playerAudio();
        if (!a) return;
        if (!a.src) { playerLoad(st.idx, true); return; }
        if (a.paused) {
          var p = a.play();
          if (p && p.catch) p.catch(playerFail);
        } else {
          a.pause();
        }
      });

      var prev = r.querySelector('.player-prev');
      if (prev) prev.addEventListener('click', function () { playerLoad(st.idx - 1, true); });
      var next = r.querySelector('.player-next');
      if (next) next.addEventListener('click', function () { playerLoad(st.idx + 1, true); });

      var muteBtn = r.querySelector('.player-mute');
      if (muteBtn) muteBtn.addEventListener('click', function () {
        var a = playerAudio();
        if (!a) return;
        a.muted = !a.muted;
        paintVolume();
      });
      var volBar = r.querySelector('.player-vol-bar');
      if (volBar) volBar.addEventListener('input', function () {
        var a = playerAudio();
        if (!a) return;
        var val = Math.max(0, Math.min(1, volBar.valueAsNumber / 100));
        a.volume = val;
        if (val > 0 && a.muted) a.muted = false;
        try { localStorage.setItem('moflow-volume', String(val)); } catch (e) {}
        paintVolume();
      });

      Array.prototype.forEach.call(r.querySelectorAll('.player-item'), function (el, i) {
        el.addEventListener('click', function () {
          playerLoad(i, true);
          closePlayerLists(true);
        });
      });

      var listToggle = r.querySelector('.player-list-toggle');
      if (listToggle) listToggle.addEventListener('click', function () { togglePlayerList(r); });

      var bar = r.querySelector('.player-bar');
      if (bar) {
        bar.addEventListener('input', function () {
          playerSeeking = true;
          playerPreviewSeek(bar);
        });
        bar.addEventListener('change', function () {
          playerSeeking = false;
          var a = playerAudio();
          if (!a || !isFinite(a.duration) || a.duration <= 0) return;
          a.currentTime = bar.valueAsNumber / Number(bar.max) * a.duration;
          paintProgress();
        });
        /* 拖拽中途元素被 pjax 换掉时 change 不会来，pointerup 兜底解除挂起 */
        bar.addEventListener('pointerdown', function () {
          playerSeeking = true;
          window.addEventListener('pointerup', function () { playerSeeking = false; }, { once: true });
        });
      }
    });
  }

  /* ================= 首页头图轮播（roysgen：24:9 淡入 + 底部细条段） ================= */
  var bannerElement, disposeBanner;

  function initBanner() {
    var banner = doc.getElementById('moBanner');
    if (banner === bannerElement) return;
    if (disposeBanner) disposeBanner();
    disposeBanner = null;
    bannerElement = banner;
    if (!banner) return;
    var slides = Array.prototype.slice.call(banner.querySelectorAll('.banner-slide'));
    var segs = Array.prototype.slice.call(banner.querySelectorAll('.banner-seg'));
    if (slides.length < 2) return;
    var idx = 0, timer = 0;
    var hovered = false;
    var interval = parseInt(banner.getAttribute('data-interval'), 10) || 8000;
    var events = new AbortController();
    var options = { signal: events.signal };

    function show(i) {
      idx = (i + slides.length) % slides.length;
      slides.forEach(function (slide, k) { slide.classList.toggle('is-active', k === idx); });
      segs.forEach(function (seg, k) {
        seg.classList.remove('is-active');
        if (k === idx) {
          void seg.offsetWidth;
          seg.classList.add('is-active');
          seg.setAttribute('aria-current', 'true');
        } else {
          seg.removeAttribute('aria-current');
        }
      });
    }
    function syncPaused() {
      banner.classList.toggle('is-paused', hovered || doc.hidden || banner.contains(doc.activeElement));
    }
    function schedule() {
      clearTimeout(timer);
      syncPaused();
      if (motion.matches || doc.hidden || hovered || banner.contains(doc.activeElement)) return;
      timer = setTimeout(function () { show(idx + 1); schedule(); }, interval);
    }
    segs.forEach(function (seg, i) {
      seg.addEventListener('click', function () { show(i); schedule(); }, options);
    });
    var prevBtn = banner.querySelector('.banner-prev');
    var nextBtn = banner.querySelector('.banner-next');
    if (prevBtn) prevBtn.addEventListener('click', function () { show(idx - 1); schedule(); }, options);
    if (nextBtn) nextBtn.addEventListener('click', function () { show(idx + 1); schedule(); }, options);
    banner.addEventListener('pointerenter', function (e) {
      if (e.pointerType !== 'touch') { hovered = true; schedule(); }
    }, options);
    banner.addEventListener('pointerleave', function () { hovered = false; schedule(); }, options);
    banner.addEventListener('focusin', schedule, options);
    banner.addEventListener('focusout', function () { queueMicrotask(function () {
      if (!events.signal.aborted) schedule();
    }); }, options);
    doc.addEventListener('visibilitychange', schedule, options);
    /* 旧 Safari 无 addEventListener：包住以免中断 initBanner 剩余步骤；
       addListener 降级监听无法随 AbortController 撤除，旧浏览器上属可忽略的小泄漏 */
    try { motion.addEventListener('change', schedule, options); }
    catch (e) { try { motion.addListener(schedule); } catch (e2) {} }
    disposeBanner = function () { clearTimeout(timer); events.abort(); };
    schedule();
  }

  /* ================= 页面级（滚动/回顶/头像/天数）可重入初始化 ================= */
  var AVATAR_FALLBACK = 'data:image/svg+xml;utf8,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">' +
    '<rect width="48" height="48" fill="#2a2622"/>' +
    '<circle cx="24" cy="18.5" r="7.5" fill="rgba(232,227,218,.7)"/>' +
    '<path d="M10 44c2-9 8-13 14-13s12 4 14 13z" fill="rgba(232,227,218,.7)"/>' +
    '</svg>');

  /* ================= 阅读进度条（文章页） ================= */
  var progressBar = null;
  function initReadingProgress() {
    if (!doc.body.classList.contains('page-post')) {
      if (progressBar) progressBar.style.width = '0%';
      return;
    }
    if (!progressBar) {
      progressBar = doc.createElement('div');
      progressBar.className = 'reading-progress';
      progressBar.setAttribute('aria-hidden', 'true');
      doc.body.appendChild(progressBar);
    }
    updateReadingProgress();
  }

  function updateReadingProgress() {
    if (!progressBar || !doc.body.classList.contains('page-post')) return;
    var content = doc.getElementById('postContent');
    if (!content) { progressBar.style.width = '0%'; return; }
    var rect = content.getBoundingClientRect();
    var total = content.scrollHeight;
    var scrolled = -rect.top;
    var maxScroll = total - window.innerHeight;
    var pct = maxScroll > 0 ? Math.min(100, Math.max(0, (scrolled / maxScroll) * 100)) : 0;
    progressBar.style.width = pct.toFixed(2) + '%';
  }

  /* ================= 懒加载显现动效 ================= */
  function initImageReveal() {
    var skipFade = root.classList.contains('no-reveal') || root.classList.contains('is-wiping');
    Array.prototype.forEach.call(doc.querySelectorAll('.feed-thumb img, .feed-gallery-item img'), function (img) {
      if (skipFade || (img.complete && img.naturalWidth > 0)) {
        img.classList.add('is-loaded');
        return;
      }
      img.addEventListener('load', function () { img.classList.add('is-loaded'); }, { once: true });
      img.addEventListener('error', function () { img.classList.add('is-loaded'); }, { once: true });
    });
  }

  function paintScroll() {
    var topbar = doc.getElementById('topbar');
    if (topbar) {
      var stuck = (topbar.getBoundingClientRect().top - topbarTy) <= 1;
      topbar.classList.toggle('is-scrolled', stuck && window.scrollY > 8);
      syncTopbarViewport();
    }
    var toTop = doc.getElementById('toTop');
    var h = root.scrollHeight - window.innerHeight;
    var p = h > 0 ? Math.min(window.scrollY / h, 1) : 0;
    root.style.setProperty('--scroll-progress', p.toFixed(4));
    if (toTop) {
      toTop.hidden = false;
      toTop.classList.toggle('is-visible', window.scrollY > 420);
    }
    updateReadingProgress();
  }

  function bindViewportEvents() {
    var frame = 0;
    var scrollSaveTimer = 0;
    function update() {
      if (frame) return;
      frame = requestAnimationFrame(function () {
        frame = 0;
        paintScroll();
        syncWipeClip();
        Array.prototype.forEach.call(doc.querySelectorAll('.player-list.is-open'), function (list) {
          sizePlayerList(list.closest('.mo-player'));
        });
      });
    }
    window.addEventListener('scroll', function () {
      update();
      /* E3：300ms 节流保存当前滚动位置，F5 刷新恢复更准确 */
      if (!scrollSaveTimer) {
        scrollSaveTimer = setTimeout(function () {
          scrollSaveTimer = 0;
          saveScroll();
        }, 300);
      }
    }, { passive: true });
    window.addEventListener('resize', update);
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', update);
      window.visualViewport.addEventListener('scroll', syncTopbarViewport);
    }
  }

  /* ================= 评论「回复」：写 parent，跳回页面已有的表单 ================= */
  /* Typecho 1.3 核心的 reply() 会把整个 .respond append 进被回复的 li.comment，
     而 li.comment 是 flex 行——表单和头像/正文并排挤成一团（移动端直接重叠）。
     这里换成：设 parent → 显示取消回复 → 滚到下方的评论表单并聚焦，表单原地不动。 */
  function initCommentReply() {
    var TC = window.TypechoComment;
    if (!TC || TC.__moflowJumpReply) return;
    TC.__moflowJumpReply = true;

    TC.reply = function (htmlId, coid) {
      var respond = doc.querySelector('.respond');
      var form = respond && respond.querySelector('form');
      if (!respond || !form) return true; // 没有评论区时交回默认行为

      TC.inputParent(respond, coid);

      var cancel = doc.getElementById('cancel-comment-reply-link');
      if (cancel) {
        /* 滚到页面底部后上下文丢了，把「取消回复」补成「取消回复 @某人」 */
        if (!cancel.dataset.moflowWord) cancel.dataset.moflowWord = cancel.textContent;
        var comment = doc.getElementById(htmlId);
        var who = comment && comment.querySelector('.fn');
        cancel.textContent = who ? '取消回复 @' + who.textContent.trim() : cancel.dataset.moflowWord;
        cancel.style.display = '';
      }

      respond.scrollIntoView({ behavior: motion.matches ? 'instant' : 'smooth', block: 'start' });
      var textarea = form.querySelector('textarea[name=text]');
      if (textarea) {
        /* preventScroll：别让 focus 把刚滚到的位置再拽一下 */
        if (motion.matches) textarea.focus({ preventScroll: true });
        else setTimeout(function () { textarea.focus({ preventScroll: true }); }, 360);
      }
      return false;
    };

    /* 核心的 cancelReply 只在表单被移动过（有 holder）时才隐藏链接；
       我们从不移动表单，所以这里自己收尾 */
    TC.cancelReply = function () {
      var respond = doc.querySelector('.respond');
      if (respond) TC.inputParent(respond, false);
      var cancel = doc.getElementById('cancel-comment-reply-link');
      if (cancel) {
        cancel.style.display = 'none';
        if (cancel.dataset.moflowWord) cancel.textContent = cancel.dataset.moflowWord;
      }
      return false;
    };
  }

  function initCommentShortcut() {
    /* 评论文本框支持 Ctrl/Cmd + Enter 快捷提交（每次 initPage 重绑） */
    var commentTa = doc.querySelector('#comment-form textarea[name="text"]');
    if (commentTa && onceBound(commentTa)) {
      commentTa.addEventListener('keydown', function (e) {
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
          var form = commentTa.form;
          if (!form) return;
          e.preventDefault();
          if (form.requestSubmit) form.requestSubmit();
          else form.submit();
        }
      });
    }
  }

  function initPage() {
    paintScroll();
    initCommentReply();
    initCommentShortcut();

    /* 回顶按钮：桌面左栏 + 移动浮层 */
    Array.prototype.forEach.call(doc.querySelectorAll('#toTop, #railTop'), function (btn) {
      if (!onceBound(btn)) return;
      btn.addEventListener('click', function () {
        window.scrollTo({ top: 0, behavior: motion.matches ? 'instant' : 'smooth' });
      });
    });

    /* 评论头像兜底 */
    var failedAvatars = new WeakSet();
    Array.prototype.forEach.call(doc.querySelectorAll('.comment-avatar img'), function (img) {
      if (!onceBound(img)) return;
      img.addEventListener('error', function () {
        if (!failedAvatars.has(img)) { failedAvatars.add(img); img.src = AVATAR_FALLBACK; }
      });
      if (img.complete && img.naturalWidth === 0 && !failedAvatars.has(img)) {
        failedAvatars.add(img); img.src = AVATAR_FALLBACK;
      }
    });

    /* 建站天数 */
    var running = doc.getElementById('siteRunning');
    if (running && running.dataset.start) {
      var start = new Date(running.dataset.start);
      if (!isNaN(start.getTime())) {
        var days = Math.max(1, Math.ceil((Date.now() - start.getTime()) / 86400000));
        running.textContent = '已运行 ' + days + ' 天';
      }
    }

    initPlayer();
    initBanner();
    placePlayerFloat();
    initReadingProgress();
    initImageReveal();
  }

  /* ================= pjax + View Transition wipe ================= */
  function shouldPjax(a) {
    if (!a || a.target === '_blank' || a.hasAttribute('download') || a.hasAttribute('data-no-pjax')) return false;
    var href = a.getAttribute('href') || '';
    if (href.charAt(0) === '#' || href.indexOf('javascript:') === 0 || href.indexOf('mailto:') === 0) return false;
    return a.origin === location.origin;
  }

  /* 把当前滚动位置写进当前 history entry，供后退恢复 */
  function saveScroll() {
    try {
      var st = history.state || {};
      st.scrollY = window.scrollY;
      history.replaceState(st, '', location.href);
    } catch (e) {}
  }

  /* wipe 只在「后退/前进」时启用：点进文章靠标题区浮现就够了，
     两套动画叠在一起反而糊。opts.wipe 由 popstate 传入。 */
  var pendingNavigation, activeTransition;
  /* 每次 wipe 递增的序号：只允许「最新」那次 transition 收尾时清 is-wiping。
     连续后退/前进或 wipe 途中点站内链接时，旧 transition 的 finally 晚一拍
     执行，若无归属校验会把新动画的 is-wiping 摘掉（2.9.7 修）。 */
  var wipeSeq = 0;
  function abortActiveWipe() {
    wipeSeq++;
    var old = activeTransition;
    activeTransition = null;
    if (old && old.skipTransition) {
      try { old.skipTransition(); } catch (e) {}
    }
    root.classList.remove('is-wiping');
  }
  /* 本页「真实换页」的 pathname+search。hash 锚点跳转（评论时间/目录项/
     取消回复）不产生换页，popstate 时据此区分，避免 hash 后退触发全量重取。 */
  var lastPjaxPath = location.pathname + location.search;

  function restoreScroll(y) {
    window.scrollTo({ top: y, behavior: 'instant' });
  }

  /* 返回 wipe 的快照挂在 root 上（视口尺寸恒定，不会像 main.content 那样
     被按新页面矩形重定位、拉伸），再用 clip-path 只保留中栏参与横扫。
     中栏左右边界随断点/窗口变化，实测写进 CSS 变量。 */
  function syncWipeClip() {
    var col = doc.querySelector('.main-col');
    if (!col) return;
    var r = col.getBoundingClientRect();
    var vw = window.innerWidth || root.clientWidth;
    root.style.setProperty('--vt-clip-left', Math.round(Math.max(0, r.left)) + 'px');
    root.style.setProperty('--vt-clip-right', Math.round(Math.max(0, vw - r.right)) + 'px');
  }

  /* 刷新恢复：scrollRestoration=manual 关掉了浏览器原生恢复，
     从 history.state 里拿回上次的滚动位置。intro 锁滚动期间滚不了，
     finish 后会再校正一次。 */
  var bootScrollY = history.state && typeof history.state.scrollY === 'number' ? history.state.scrollY : null;
  function restoreBootScroll() {
    if (typeof bootScrollY === 'number' && bootScrollY > 0) restoreScroll(bootScrollY);
  }

  function syncDrawerActive(parsed, cachedFlags) {
    var curLinks = doc.querySelectorAll('#drawer .drawer-link');
    if (!curLinks.length) return;
    if (Array.isArray(cachedFlags) && cachedFlags.length === curLinks.length) {
      for (var k = 0; k < curLinks.length; k++) {
        var on = !!cachedFlags[k];
        curLinks[k].classList.toggle('is-active', on);
        if (on) curLinks[k].setAttribute('aria-current', 'page');
        else curLinks[k].removeAttribute('aria-current');
      }
      return;
    }
    var parsedLinks = parsed ? parsed.querySelectorAll('#drawer .drawer-link') : null;
    if (parsedLinks && parsedLinks.length === curLinks.length) {
      for (var i = 0; i < curLinks.length; i++) {
        var active = parsedLinks[i].classList.contains('is-active');
        curLinks[i].classList.toggle('is-active', active);
        if (active) curLinks[i].setAttribute('aria-current', 'page');
        else curLinks[i].removeAttribute('aria-current');
      }
      return;
    }
    var curPath = location.pathname + location.search;
    Array.prototype.forEach.call(curLinks, function (el) {
      var active = false;
      try {
        var u = new URL(el.href, location.href);
        active = u.origin === location.origin && (u.pathname + u.search) === curPath;
      } catch (e) {}
      el.classList.toggle('is-active', active);
      if (active) el.setAttribute('aria-current', 'page');
      else el.removeAttribute('aria-current');
    });
  }

  /* 列表页内存快照（仅用于后退/前进瞬时恢复，不触发“重新加载”与浮出动画） */
  var backSnapCache = new Map();

  /* 快照是 outerHTML，会把「运行时状态」一起冻进去：
     - data-bound 等绑定哨兵 → 恢复后新节点自带哨兵、监听器却没跟着序列化；
     - #layout 在抽屉打开时被置 inert（点抽屉链接跳页，快照在 300ms 解锁前拍下）
       → 恢复后整页不可点，只能刷新；
     - #searchPanel 的 is-closing/hidden 过渡态。
     这些都必须剔除，只留 SSR 语义 + 内容。绑定哨兵现在已改内存 WeakSet，
     这里的清理仍保留，兼容旧缓存与 inert 这类平台属性。 */
  var SNAP_RUNTIME_ATTRS = ['data-bound', 'data-bound-shortcut', 'data-moflow-avatar',
    'data-moflow-failed', 'data-sb-bound'];
  function snapshotLayoutHtml(layout) {
    var clone = layout.cloneNode(true);
    clone.removeAttribute('inert');
    Array.prototype.forEach.call(
      clone.querySelectorAll('[' + SNAP_RUNTIME_ATTRS.join('],[') + '], [tabindex="-1"]'),
      function (el) {
        SNAP_RUNTIME_ATTRS.forEach(function (a) { el.removeAttribute(a); });
        el.removeAttribute('tabindex');
      });
    /* 换页时抽屉/搜索必然已关闭：清掉过渡态，别把半开半关带进下一帧 */
    Array.prototype.forEach.call(clone.querySelectorAll('.is-open, .is-closing'), function (el) {
      el.classList.remove('is-open', 'is-closing');
    });
    var panel = clone.querySelector('#searchPanel');
    if (panel) {
      panel.hidden = true;
      panel.removeAttribute('inert');
    }
    /* 顶栏吸顶补偿是视口相关的临时 transform，恢复后由 paintScroll 重算 */
    var topbar = clone.querySelector('#topbar');
    if (topbar) {
      topbar.style.transform = '';
      if (!topbar.getAttribute('style')) topbar.removeAttribute('style');
      topbar.classList.remove('is-scrolled');
    }
    return clone.outerHTML;
  }

  function saveBackSnapshot() {
    var curLayout = doc.getElementById('layout');
    if (!curLayout || doc.body.classList.contains('page-post')) return;
    if (backSnapCache.size >= 6) {
      var oldest = backSnapCache.keys().next().value;
      if (oldest) backSnapCache.delete(oldest);
    }
    var drawerActive = Array.prototype.map.call(doc.querySelectorAll('#drawer .drawer-link'), function (el) {
      return el.classList.contains('is-active');
    });
    backSnapCache.set(location.href, {
      layoutHtml: snapshotLayoutHtml(curLayout),
      title: doc.title,
      bodyClass: doc.body.className,
      drawerActive: drawerActive
    });
  }

  function scrollToUrlHash(url) {
    try {
      var h = new URL(url, location.href).hash;
      if (!h || h.length < 2) return false;
      var id = decodeURIComponent(h.slice(1));
      var target = doc.getElementById(id) || doc.getElementsByName(id)[0];
      if (!target) return false;
      target.scrollIntoView({ behavior: 'instant', block: 'start' });
      return true;
    } catch (e) {
      return false;
    }
  }

  function applyPagePayload(payload, url, restoreY, wipe, request) {
    var parsed = null, newLayout = null, newTitle = '', newBodyClass = '', cachedDrawer = null;
    if (typeof payload === 'string') {
      parsed = new DOMParser().parseFromString(payload, 'text/html');
      newLayout = parsed.getElementById('layout');
      newTitle = parsed.title;
      newBodyClass = parsed.body.getAttribute('class') || '';
    } else if (payload && payload.layoutHtml) {
      var docWrap = new DOMParser().parseFromString(payload.layoutHtml, 'text/html');
      newLayout = docWrap.getElementById('layout');
      newTitle = payload.title || doc.title;
      newBodyClass = payload.bodyClass || '';
      cachedDrawer = payload.drawerActive || null;
    }
    var curLayout = doc.getElementById('layout');
    if (!newLayout || !curLayout) return false; // 结构不匹配，走原生跳转

    var hasRestoreY = typeof restoreY === 'number';
    var targetY = hasRestoreY ? restoreY : 0;

    var swap = function () {
      if (request.signal.aborted) return;
      /* 仅浏览器后退/前进（wipe）保留 no-reveal，避免 wipe 结束后重新播放浮出动画；
         主动点击「首页」/站名/页脚页码等非 wipe 导航照常播放信息流浮出动画 */
      root.classList.toggle('no-reveal', !!wipe);
      toggleDrawer(false, false);
      closeSearch(false);
      curLayout.replaceWith(newLayout);
      doc.title = newTitle;
      doc.body.className = newBodyClass;
      if (url !== location.href) {
        try { history.pushState({ scrollY: 0 }, '', url); } catch (e) {}
      }
      lastPjaxPath = location.pathname + location.search;
      syncDrawerActive(parsed, cachedDrawer);
      if (hasRestoreY || !scrollToUrlHash(url)) restoreScroll(targetY);
      syncWipeClip();
      /* pjax 只换 #layout，新文档 head 里的脚本不会执行；这里补执行
         核心输出的 TypechoComment 定义（评论回复/取消回复的 onclick 依赖它，
         仅文章页输出）。首载即文章页时它已在 window 上，跳过。 */
      if (parsed && !window.TypechoComment) {
        Array.prototype.forEach.call(parsed.querySelectorAll('head script'), function (s) {
          var t = s.textContent || '';
          if (t.indexOf('window.TypechoComment') !== -1) {
            try { (new Function(t))(); } catch (e) {}
          }
        });
      }
      /* View Transition 的回调是异步的，必须在 DOM 换完之后重新绑定。 */
      initChrome();
      initPage();
      /* post.js 只在文章/独立页面的整页渲染时挂载（列表页省一份加载）；
         pjax 进文章页时若还没加载过，按 app.js 的 URL 推导补载一次 */
      if (doc.getElementById('postContent') && !window.MoFlowPost) {
        var appScript = doc.querySelector('script[src*="app.js"]');
        if (appScript) {
          /* 代码高亮同上：Prism 的 script 标签在文章页 footer 里，pjax 不执行。
             按新文档里的原始顺序补载（async=false 让核心先于 components、
             markup-templating 先于 php），最后再起 post.js（它内部会调 highlightAll）。 */
          if (parsed && !window.Prism) {
            var prismSrcs = [];
            Array.prototype.forEach.call(parsed.querySelectorAll('script[src*="/assets/vendor/prism/"]'), function (s) {
              prismSrcs.push(s.getAttribute('src'));
            });
            Array.prototype.forEach.call(prismSrcs, function (src) {
              var ps = doc.createElement('script');
              ps.src = src;
              ps.async = false;
              doc.head.appendChild(ps);
            });
          }
          var postScript = doc.createElement('script');
          postScript.src = appScript.src.replace('app.js', 'post.js');
          postScript.async = false;
          postScript.onload = function () { window.MoFlowPost && window.MoFlowPost.init(); };
          doc.head.appendChild(postScript);
        }
      } else if (window.MoFlowPost) {
        window.MoFlowPost.init();
      }
      /* pjax 后原触发链接已被移除，焦点落回 body；交给中栏，
         键盘/读屏用户才不会丢上下文（preventScroll 不干扰滚动恢复）。 */
      var content = doc.getElementById('content');
      if (content) {
        content.setAttribute('tabindex', '-1');
        content.focus({ preventScroll: true });
      }
      /* 换页完成广播：统计类脚本（customHead/customFoot 里的）监听它补计 PV，
         如 window.addEventListener('moflow:pjax', function (e) { tracker.trackPv(e.detail.url); }) */
      try { doc.dispatchEvent(new CustomEvent('moflow:pjax', { detail: { url: url } })); } catch (e) {}
      loaderFinish();
    };

    if (wipe && !motion.matches && doc.startViewTransition) {
      /* 导航已被后一次 popstate 取代就别再起一次过渡，否则会白播一遍横扫 */
      if (request.signal.aborted) return false;
      delete root.dataset.vt;
      var seq = ++wipeSeq;
      var vt = doc.startViewTransition(function () {
        /* 被更新的导航接管 / 请求已取消：跳过这次过渡，不做 DOM 替换 */
        if (seq !== wipeSeq || request.signal.aborted) {
          try { vt.skipTransition(); } catch (e) {}
          return;
        }
        root.classList.add('is-wiping', 'no-reveal');
        swap();
      });
      activeTransition = vt;
      /* finished 在页面隐藏/浏览器异常时可能永不 settle，兜底 1.2s 清状态，
         否则 is-wiping 会永久残留、后续主题切换也会一直走降级分支 */
      var guard = setTimeout(function () {
        if (seq !== wipeSeq) return;
        root.classList.remove('is-wiping');
        if (activeTransition === vt) activeTransition = null;
      }, 1200);
      if (vt && vt.finished) vt.finished.then(function () {
        if (seq === wipeSeq && !request.signal.aborted && window.scrollY !== targetY) restoreScroll(targetY);
      }).catch(function () {}).finally(function () {
        clearTimeout(guard);
        /* 只清最新那次动画的 class：旧 transition 收尾时新动画可能已经挂在 root 上 */
        if (seq === wipeSeq) root.classList.remove('is-wiping');
        if (activeTransition === vt) activeTransition = null;
      });
    } else swap();
    return true;
  }

  function applyNewPage(html, url, restoreY, wipe, request) {
    return applyPagePayload(html, url, restoreY, wipe, request);
  }

  /* E1：站内链接悬停预取（65ms 意图阈值 + 30s 短缓存） */
  var prefetchCache = new Map();
  var prefetchTimers = new WeakMap();
  var PREFETCH_TTL = 30000;
  function getPrefetched(url) {
    var hit = prefetchCache.get(url);
    if (!hit) return null;
    if (Date.now() - hit.at > PREFETCH_TTL) { prefetchCache.delete(url); return null; }
    return hit.html;
  }
  function prefetchUrl(url) {
    if (getPrefetched(url)) return;
    if (prefetchCache.size >= 6) {
      var oldest = prefetchCache.keys().next().value;
      if (oldest) prefetchCache.delete(oldest);
    }
    fetch(url, { headers: { 'X-MoFlow-Pjax': '1' } })
      .then(function (res) { return res.ok ? res.text() : ''; })
      .then(function (html) {
        if (html) prefetchCache.set(url, { html: html, at: Date.now() });
      })
      .catch(function () {});
  }

  function pjaxGo(url, opts) {
    opts = opts || {};
    if (!opts.force && location.href === url) return;
    if (!opts.force) {
      saveScroll();
      saveBackSnapshot();
    }
    if (pendingNavigation) pendingNavigation.abort();
    /* 旧 wipe 先作废并立刻收掉 is-wiping，再起新的一次；
       否则两次过渡的全局状态会互相踩 */
    abortActiveWipe();
    var request = pendingNavigation = new AbortController();
    if (opts.wipe) {
      var snap = backSnapCache.get(url);
      if (snap) {
        backSnapCache.delete(url);
        if (!applyPagePayload(snap, url, opts.restoreY, true, request)) location.href = url;
        return;
      }
    }
    var cached = !opts.force ? getPrefetched(url) : null;
    if (cached) {
      prefetchCache.delete(url);
      if (!applyNewPage(cached, url, opts.restoreY, !!opts.wipe, request)) location.href = url;
      return;
    }
    loaderStart();
    fetch(url, { signal: request.signal, headers: { 'X-MoFlow-Pjax': '1' } })
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.text();
      })
      .then(function (html) {
        if (!request.signal.aborted && !applyNewPage(html, url, opts.restoreY, !!opts.wipe, request)) location.href = url;
      })
      .catch(function () { if (!request.signal.aborted) location.href = url; });
  }

  function initPjax() {
    doc.addEventListener('pointerover', function (e) {
      if (e.pointerType === 'touch') return;
      var a = e.target.closest && e.target.closest('a[href]');
      if (!shouldPjax(a) || a.pathname + a.search === location.pathname + location.search) return;
      if (/\/(admin|action|logout)/i.test(a.pathname + a.search)) return;
      if (prefetchTimers.has(a)) return;
      var t = setTimeout(function () {
        prefetchTimers.delete(a);
        prefetchUrl(a.href);
      }, 65);
      prefetchTimers.set(a, t);
    });
    doc.addEventListener('pointerout', function (e) {
      var a = e.target.closest && e.target.closest('a[href]');
      if (!a || (e.relatedTarget && a.contains(e.relatedTarget))) return;
      var t = prefetchTimers.get(a);
      if (t) { clearTimeout(t); prefetchTimers.delete(a); }
    });
    doc.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target.closest && e.target.closest('a[href]');
      if (!shouldPjax(a)) return;
      if (a.origin === location.origin && a.pathname + a.search !== location.pathname + location.search) {
        e.preventDefault();
        pjaxGo(a.href);
      }
    });

    /* 后退/前进：地址栏已是目标 URL，必须 force 才不会被短路。
       只有这条路径走内容区 wipe——点链接进入页面时直接切换。 */
    window.addEventListener('popstate', function (ev) {
      var cur = location.pathname + location.search;
      if (cur === lastPjaxPath) {
        /* hash-only 历史（评论时间锚/正文锚/取消回复）：不换页不重取，
           只恢复该条目记住的滚动位置（hashchange 里实时补写）。 */
        var hy = ev.state && typeof ev.state.scrollY === 'number' ? ev.state.scrollY : 0;
        restoreScroll(hy);
        return;
      }
      lastPjaxPath = cur;
      var y = ev.state && typeof ev.state.scrollY === 'number' ? ev.state.scrollY : 0;
      pjaxGo(location.href, { force: true, restoreY: y, wipe: true });
    });

    /* 原生 hash 锚点跳转由浏览器 pushState，state 为 null；滚动到位后
       把位置补写进该条目，后退时 popstate 才有位置可恢复。 */
    window.addEventListener('hashchange', function () {
      setTimeout(function () {
        if (location.pathname + location.search !== lastPjaxPath) return;
        try {
          var st = history.state || {};
          if (typeof st.scrollY !== 'number') {
            st.scrollY = window.scrollY;
            history.replaceState(st, '', location.href);
          }
        } catch (e) {}
      }, 0);
    });
  }

  /* ================= 启动 ================= */
  try { if ('scrollRestoration' in history) history.scrollRestoration = 'manual'; } catch (e) {}
  restoreBootScroll();
  window.addEventListener('load', restoreBootScroll, { once: true });
  playIntro();
  bindChromeEvents();
  bindViewportEvents();
  window.addEventListener('resize', placePlayerFloat);
  initChrome();
  initPage();
  initPjax();
  syncWipeClip();
  window.MoFlowApp = { initPage: initPage, pjaxGo: pjaxGo };
})();
