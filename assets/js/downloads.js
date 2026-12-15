(function () {
  'use strict';

  // 版本資料來自 /updates/minihub/{platform}.json（latest_ver、download_url、history）。
  // 安裝教學文字在這裡修改即可。{file} 會自動換成實際檔名。
  var PLATFORMS = {
    windows: {
      title: 'Windows 版本',
      ext: 'exe',
      json: '/updates/minihub/windows.json',
      icon: '/assets/images/windows_logo.png',
      // 依瀏覽器分開的安裝教學（教學頁上方會出現切換按鈕）
      browsers: [
        {
          id: 'chrome',
          label: 'Chrome',
          tutorial: [
            '點「下載 MiniHub 應用程式」，會進入「MEGA 雲端硬碟」，點擊「下載」按鈕，依頁面指示選擇下載位置。',
            '若出現「Windows 已保護您的電腦」，點「其他資訊」→「仍要執行」。',
            '完成後即可開啟 MiniHub 遊玩。'
          ]
        },
        {
          id: 'edge',
          label: 'Edge',
          tutorial: [
            '點「下載 MiniHub 應用程式」，會進入「MEGA 雲端硬碟」，點擊「下載」按鈕，再點「另存新檔」按鈕，依頁面指示選擇下載位置。',
            '點「⋯」→「保留」→「⌵」→「仍要保留」。',
            '若出現「Windows 已保護您的電腦」，點「其他資訊」→「仍要執行」。',
            '完成後即可開啟 MiniHub 遊玩。'
          ]
        }
      ]
    },
    android: {
      title: 'Android 版本',
      ext: 'apk',
      json: '/updates/minihub/android.json',
      icon: '/assets/images/android_logo.png',
      note: { title: '系統需求', text: 'Android 10 以上（含 10）' },
      tutorial: [
        '點「下載 MiniHub 應用程式」，會開啟下載頁面，依頁面指示下載檔案。',
        '下載完成後，開啟 {file} 進行安裝。',
        '若提示「不允許安裝未知應用程式」，依提示前往設定，允許目前使用的瀏覽器或檔案管理員安裝，再回來繼續。',
        '安裝完成後開啟 MiniHub 即可；之後啟動時會自動檢查版本更新。'
      ]
    }
  };

  var MAX_LOG = 3;    // changelog shows only the latest N versions
  var data = {};      // platform -> parsed json (or null on failure)
  var current = null; // platform currently shown in the modal
  var lastTrigger = null;
  var browserId = 'chrome'; // 安裝教學目前選的瀏覽器

  var modal = document.getElementById('dl-modal');
  var body = document.getElementById('dl-body');
  var titleEl = document.getElementById('dl-title');
  var verEl = document.getElementById('dl-ver');
  var iconEl = document.getElementById('dl-icon');
  var closeBtn = document.getElementById('dl-close');
  var cards = Array.prototype.slice.call(document.querySelectorAll('[data-platform]'));
  if (!modal || !cards.length) return;

  function fileName(key, ver) {
    return 'MiniHub(' + ver + ').' + PLATFORMS[key].ext;
  }

  function isSafeUrl(url) {
    return typeof url === 'string' && /^https:\/\//i.test(url);
  }

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  var ICONS = {
    download: '<path d="M12 3v12m0 0-4.5-4.5M12 15l4.5-4.5"/><path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/>',
    guide: '<path d="M2.5 5.5C5 4 8.5 4 12 6c3.5-2 7-2 9.5-.5V19c-2.5-1.5-6-1.5-9.5.5-3.5-2-7-2-9.5-.5Z"/><path d="M12 6v13.5"/>',
    log: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.6h.01"/>'
  };

  function iconSvg(name) {
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = ICONS[name];
    return svg;
  }

  function arrowSvg() {
    var wrap = el('span', 'dl-act-arrow');
    wrap.setAttribute('aria-hidden', 'true');
    wrap.textContent = '›';
    return wrap;
  }

  function actionRow(tag, icon, title, sub, primary) {
    var node = el(tag, 'dl-act' + (primary ? ' dl-act-primary' : ''));
    var ic = el('span', 'dl-act-icon dl-ic-' + icon);
    ic.appendChild(iconSvg(icon));
    var copy = el('span', 'dl-act-copy');
    copy.appendChild(el('strong', null, title));
    if (sub) copy.appendChild(el('small', null, sub));
    node.appendChild(ic);
    node.appendChild(copy);
    node.appendChild(arrowSvg());
    return node;
  }

  function backButton() {
    var btn = el('button', 'dl-back', '← 返回');
    btn.type = 'button';
    btn.addEventListener('click', function () { render('home'); });
    return btn;
  }

  function render(view) {
    var key = current;
    var cfg = PLATFORMS[key];
    var info = data[key];
    body.textContent = '';
    body.scrollTop = 0;

    if (view === 'tutorial') {
      body.appendChild(backButton());
      body.appendChild(el('h3', 'dl-section-title', '安裝教學'));
      var steps = cfg.tutorial;
      if (cfg.browsers) {
        var tabs = el('div', 'dl-tabs');
        tabs.setAttribute('role', 'tablist');
        cfg.browsers.forEach(function (b) {
          var on = b.id === browserId;
          var t = el('button', 'dl-tab' + (on ? ' is-active' : ''), b.label);
          t.type = 'button';
          t.setAttribute('role', 'tab');
          t.setAttribute('aria-selected', on ? 'true' : 'false');
          t.addEventListener('click', function () { browserId = b.id; render('tutorial'); });
          tabs.appendChild(t);
          if (on) steps = b.tutorial;
        });
        body.appendChild(tabs);
      }
      var ol = el('ol', 'dl-steps');
      var file = info ? fileName(key, info.latest_ver) : 'MiniHub.' + cfg.ext;
      steps.forEach(function (step) {
        ol.appendChild(el('li', null, step.replace(/\{file\}/g, file)));
      });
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

    // home view: three actions
    if (cfg.note) {
      var note = el('div', 'dl-note');
      var nIc = el('span', 'dl-note-icon');
      nIc.appendChild(iconSvg('info'));
      var nCopy = el('span', 'dl-note-copy');
      nCopy.appendChild(el('small', null, cfg.note.title));
      nCopy.appendChild(el('strong', null, cfg.note.text));
      note.appendChild(nIc);
      note.appendChild(nCopy);
      body.appendChild(note);
    }
    var ready = info && isSafeUrl(info.download_url);
    var dl;
    if (ready) {
      dl = actionRow('a', 'download', '下載 MiniHub 應用程式', fileName(key, info.latest_ver), true);
      dl.href = info.download_url;
      dl.target = '_blank';
      dl.rel = 'noopener noreferrer';
    } else {
      dl = actionRow('div', 'download', '下載 MiniHub 應用程式', '暫時無法取得下載連結，請稍後再試', true);
      dl.classList.add('is-disabled');
      dl.setAttribute('aria-disabled', 'true');
    }
    body.appendChild(dl);

    var tut = actionRow('button', 'guide', '安裝教學', '一步一步安裝說明');
    tut.type = 'button';
    tut.addEventListener('click', function () { render('tutorial'); });
    body.appendChild(tut);

    var log = actionRow('button', 'log', '更新日誌', '查看最近更新內容');
    log.type = 'button';
    log.addEventListener('click', function () { render('changelog'); });
    body.appendChild(log);
  }

  function open(key, trigger) {
    current = key;
    lastTrigger = trigger || null;
    var cfg = PLATFORMS[key];
    var info = data[key];
    titleEl.textContent = 'MiniHub ' + cfg.title;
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

  // Esc key also plays the closing animation
  modal.addEventListener('cancel', function (event) {
    event.preventDefault();
    close();
  });

  modal.addEventListener('close', function () {
    if (lastTrigger) lastTrigger.focus();
  });
  closeBtn.addEventListener('click', close);
  // click on the dimmed backdrop closes
  modal.addEventListener('click', function (event) {
    if (event.target === modal) close();
  });

  function updateCard(card, key) {
    var info = data[key];
    var pill = card.querySelector('[data-role="pill"]');
    var desc = card.querySelector('[data-role="desc"]');
    if (info && info.latest_ver) {
      pill.className = 'status-pill status-live';
      pill.textContent = '';
      pill.appendChild(document.createElement('i'));
      pill.appendChild(document.createTextNode(' ' + info.latest_ver));
      desc.textContent = PLATFORMS[key].note ? '需 ' + PLATFORMS[key].note.text + '。' : '最新版本 ' + info.latest_ver + '，點擊下載。';
    } else {
      pill.className = 'status-pill status-planned';
      pill.textContent = '暫時無法取得';
      desc.textContent = '無法讀取版本資訊，請稍後再試。';
    }
  }

  cards.forEach(function (card) {
    var key = card.getAttribute('data-platform');
    if (!PLATFORMS[key]) return;
    card.addEventListener('click', function (event) {
      event.preventDefault();
      open(key, card);
    });
    card.addEventListener('keydown', function (event) {
      if (event.key === ' ') { event.preventDefault(); open(key, card); }
    });

    fetch(PLATFORMS[key].json, { cache: 'no-cache' })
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
        // refresh the modal if it is already open on this platform
        if (modal.open && current === key) open(key, lastTrigger);
      });
  });
})();
