(function () {
  'use strict';

  // 開源作品庫：篩選（全部 / Windows / Android）＋ 下載彈出視窗。
  // 新增作品：在 APPS 加一筆，並在 opensource/index.html 加一張 data-app 卡片。
  // 版本資料來自各作品的 json（latest_ver、download_url、history）。
  var APPS = {
    screentoolkit: {
      title: ['ScreenToolkit', '螢幕工具組'],
      short: 'ScreenToolkit',
      json: '/updates/Windows/screentoolkit.json',
      icon: '/assets/images/screentoolkit_logo.png',
      tutorial: [
        '點「下載 ScreenToolkit 應用程式」，會開啟下載頁面，依頁面指示下載檔案。',
        '下載完成後，若是壓縮檔請先解壓縮，再雙擊 ScreenToolkit 開始執行或安裝。',
        '若出現「Windows 已保護您的電腦」，點「其他資訊」→「仍要執行」。',
        '完成後即可開啟 ScreenToolkit 使用。'
      ]
    }
  };

  var MAX_LOG = 3;
  var data = {};
  var current = null;
  var lastTrigger = null;

  var modal = document.getElementById('dl-modal');
  var body = document.getElementById('dl-body');
  var titleEl = document.getElementById('dl-title');
  var verEl = document.getElementById('dl-ver');
  var iconEl = document.getElementById('dl-icon');
  var closeBtn = document.getElementById('dl-close');
  var cards = Array.prototype.slice.call(document.querySelectorAll('[data-app]'));
  var filters = Array.prototype.slice.call(document.querySelectorAll('[data-filter]'));
  var emptyEl = document.getElementById('os-empty');

  // ---- filter + search（搜尋名稱、版本，比對寬鬆）----
  var searchInput = document.getElementById('os-search');
  var currentTag = 'all';

  function norm(str) { return String(str || '').toLowerCase().replace(/\s+/g, ''); }

  function haystack(card) {
    var ver = card.getAttribute('data-version') || '';
    return norm([card.getAttribute('data-search'), card.textContent, ver, ver.replace(/^v/i, '')].join(' '));
  }

  function applyFilter() {
    var q = searchInput ? searchInput.value.trim().toLowerCase() : '';
    var tokens = q ? q.split(/\s+/).map(norm).filter(Boolean) : [];
    var shown = 0;
    cards.forEach(function (card) {
      var tags = (card.getAttribute('data-tags') || '').split(' ');
      var okTag = currentTag === 'all' || tags.indexOf(currentTag) !== -1;
      var hay = haystack(card);
      var okQuery = tokens.every(function (t) { return hay.indexOf(t) !== -1 || hay.indexOf(t.replace(/^v/, '')) !== -1; });
      var show = okTag && okQuery;
      card.hidden = !show;
      if (show) shown++;
    });
    filters.forEach(function (btn) {
      var on = btn.getAttribute('data-filter') === currentTag;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    if (emptyEl) {
      emptyEl.hidden = shown !== 0;
      emptyEl.textContent = q ? '找不到符合「' + searchInput.value.trim() + '」的作品。' : '這個分類目前沒有作品，敬請期待。';
    }
  }
  filters.forEach(function (btn) {
    btn.addEventListener('click', function () { currentTag = btn.getAttribute('data-filter'); applyFilter(); });
  });
  if (searchInput) searchInput.addEventListener('input', applyFilter);

  if (!modal || !cards.length) return;

  // ---- modal ----
  function isSafeUrl(url) { return typeof url === 'string' && /^https:\/\//i.test(url); }

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  var ICONS = {
    download: '<path d="M12 3v12m0 0-4.5-4.5M12 15l4.5-4.5"/><path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/>',
    guide: '<path d="M2.5 5.5C5 4 8.5 4 12 6c3.5-2 7-2 9.5-.5V19c-2.5-1.5-6-1.5-9.5.5-3.5-2-7-2-9.5-.5Z"/><path d="M12 6v13.5"/>',
    log: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>'
  };

  function iconSvg(name) {
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = ICONS[name];
    return svg;
  }

  function actionRow(tag, icon, title, sub, primary) {
    var node = el(tag, 'dl-act' + (primary ? ' dl-act-primary' : ''));
    var ic = el('span', 'dl-act-icon dl-ic-' + icon);
    ic.appendChild(iconSvg(icon));
    var copy = el('span', 'dl-act-copy');
    copy.appendChild(el('strong', null, title));
    if (sub) copy.appendChild(el('small', null, sub));
    var arrow = el('span', 'dl-act-arrow', '›');
    arrow.setAttribute('aria-hidden', 'true');
    node.appendChild(ic);
    node.appendChild(copy);
    node.appendChild(arrow);
    return node;
  }

  function hasLog(info) {
    return !!(info && Array.isArray(info.history) && info.history.length);
  }

  function backButton() {
    var btn = el('button', 'dl-back', '← 返回');
    btn.type = 'button';
    btn.addEventListener('click', function () { render('home'); });
    return btn;
  }

  function render(view) {
    var cfg = APPS[current];
    var info = data[current];
    body.textContent = '';
    body.scrollTop = 0;

    if (view === 'tutorial') {
      body.appendChild(backButton());
      body.appendChild(el('h3', 'dl-section-title', '安裝教學'));
      var ol = el('ol', 'dl-steps');
      cfg.tutorial.forEach(function (step) { ol.appendChild(el('li', null, step)); });
      body.appendChild(ol);
      return;
    }

    if (view === 'changelog') {
      body.appendChild(backButton());
      body.appendChild(el('h3', 'dl-section-title', '更新日誌'));
      var all = info && Array.isArray(info.history) ? info.history : [];
      var history = all.slice(0, MAX_LOG);
      if (!history.length) {
        body.appendChild(el('p', 'dl-empty', '目前沒有更新紀錄。'));
        return;
      }
      var list = el('div', 'dl-log');
      history.forEach(function (entry) {
        var item = el('section', 'dl-log-item');
        var head = el('div', 'dl-log-head');
        head.appendChild(el('strong', null, entry.ver));
        if (info && entry.ver === info.latest_ver) head.appendChild(el('span', 'dl-badge', '最新'));
        item.appendChild(head);
        var ul = el('ul');
        (entry.notes || []).forEach(function (note) { ul.appendChild(el('li', null, note)); });
        item.appendChild(ul);
        list.appendChild(item);
      });
      body.appendChild(list);
      if (all.length > MAX_LOG) body.appendChild(el('p', 'dl-log-hint', '僅顯示最近 ' + MAX_LOG + ' 次更新'));
      return;
    }

    var ready = info && isSafeUrl(info.download_url);
    var dlTitle = '下載 ' + cfg.short + ' 應用程式';
    var dl;
    if (ready) {
      dl = actionRow('a', 'download', dlTitle, info.latest_ver, true);
      dl.href = info.download_url;
      dl.target = '_blank';
      dl.rel = 'noopener noreferrer';
    } else {
      dl = actionRow('div', 'download', dlTitle, '暫時無法取得下載連結，請稍後再試', true);
      dl.classList.add('is-disabled');
      dl.setAttribute('aria-disabled', 'true');
    }
    body.appendChild(dl);

    var tut = actionRow('button', 'guide', '安裝教學', '一步一步安裝說明');
    tut.type = 'button';
    tut.addEventListener('click', function () { render('tutorial'); });
    body.appendChild(tut);

    // 沒有更新紀錄（history 為空）時自動隱藏「更新日誌」
    if (hasLog(info)) {
      var log = actionRow('button', 'log', '更新日誌', '查看最近更新內容');
      log.type = 'button';
      log.addEventListener('click', function () { render('changelog'); });
      body.appendChild(log);
    }
  }

  function open(key, trigger) {
    current = key;
    lastTrigger = trigger || null;
    var cfg = APPS[key];
    var info = data[key];
    titleEl.textContent = '';
    cfg.title.forEach(function (t) { titleEl.appendChild(el('span', null, t)); });
    verEl.textContent = info ? info.latest_ver : '';
    verEl.hidden = !info;
    iconEl.src = cfg.icon;
    render('home');
    if (typeof modal.showModal === 'function') {
      if (!modal.open) modal.showModal();
    } else {
      modal.setAttribute('open', '');
    }
  }

  var closing = false;
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function close() {
    if (!modal.open || closing) return;
    function finish() {
      closing = false;
      modal.classList.remove('is-closing');
      if (typeof modal.close === 'function') modal.close();
      else modal.removeAttribute('open');
    }
    if (reduceMotion) { finish(); return; }
    closing = true;
    modal.classList.add('is-closing');
    setTimeout(finish, 200);
  }

  modal.addEventListener('cancel', function (event) { event.preventDefault(); close(); });
  modal.addEventListener('close', function () { if (lastTrigger) lastTrigger.focus(); });
  closeBtn.addEventListener('click', close);
  modal.addEventListener('click', function (event) { if (event.target === modal) close(); });

  function updateCard(card, key) {
    var info = data[key];
    var pill = card.querySelector('[data-role="pill"]');
    var bottom = card.querySelector('[data-role="bottom"]');
    if (bottom) bottom.textContent = hasLog(info) ? '下載・安裝教學・更新日誌' : '下載・安裝教學';
    if (info && info.latest_ver) card.setAttribute('data-version', info.latest_ver);
    if (info && info.latest_ver) {
      pill.className = 'status-pill status-live';
      pill.textContent = '';
      pill.appendChild(document.createElement('i'));
      pill.appendChild(document.createTextNode(' ' + info.latest_ver));
    } else {
      pill.className = 'status-pill status-planned';
      pill.textContent = '暫時無法取得';
    }
  }

  cards.forEach(function (card) {
    var key = card.getAttribute('data-app');
    if (!APPS[key]) return;
    card.addEventListener('click', function (event) {
      event.preventDefault();
      open(key, card);
    });
    card.addEventListener('keydown', function (event) {
      if (event.key === ' ') { event.preventDefault(); open(key, card); }
    });
    fetch(APPS[key].json, { cache: 'no-cache' })
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(function (json) {
        if (!json || !json.latest_ver) throw new Error('invalid json');
        data[key] = json;
      })
      .catch(function () { data[key] = null; })
      .then(function () {
        updateCard(card, key);
        applyFilter();
        if (modal.open && current === key) open(key, lastTrigger);
      });
  });
})();
