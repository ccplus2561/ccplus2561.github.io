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
      tutorial: [
        '點「下載 {file}」，會開啟下載頁面，依頁面指示下載檔案。',
        '下載完成後，雙擊 {file} 開始安裝或執行。',
        '若出現「Windows 已保護您的電腦」，點「其他資訊」→「仍要執行」。',
        '完成後即可開啟 MiniHub 遊玩。'
      ]
    },
    android: {
      title: 'Android 版本',
      ext: 'apk',
      json: '/updates/minihub/android.json',
      icon: '/assets/images/android_logo.png',
      note: '需 Android 10 以上（含 10）才能安裝與使用',
      tutorial: [
        '點「下載 {file}」，會開啟下載頁面，依頁面指示下載檔案。',
        '下載完成後，開啟 {file} 進行安裝。',
        '若提示「不允許安裝未知應用程式」，依提示前往設定，允許目前使用的瀏覽器或檔案管理員安裝，再回來繼續。',
        '安裝完成後開啟 MiniHub 即可；之後啟動時會自動檢查版本更新。'
      ]
    }
  };

  var data = {};      // platform -> parsed json (or null on failure)
  var current = null; // platform currently shown in the modal
  var lastTrigger = null;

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

  function arrowSvg() {
    var wrap = el('span', 'dl-act-arrow');
    wrap.setAttribute('aria-hidden', 'true');
    wrap.textContent = '›';
    return wrap;
  }

  function actionRow(tag, icon, title, sub, primary) {
    var node = el(tag, 'dl-act' + (primary ? ' dl-act-primary' : ''));
    var ic = el('span', 'dl-act-icon', icon);
    ic.setAttribute('aria-hidden', 'true');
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
      body.appendChild(el('h3', 'dl-section-title', '下載安裝教學'));
      var ol = el('ol', 'dl-steps');
      var file = info ? fileName(key, info.latest_ver) : 'MiniHub.' + cfg.ext;
      cfg.tutorial.forEach(function (step) {
        ol.appendChild(el('li', null, step.replace(/\{file\}/g, file)));
      });
      body.appendChild(ol);
      return;
    }

    if (view === 'changelog') {
      body.appendChild(backButton());
      body.appendChild(el('h3', 'dl-section-title', '更新日誌'));
      var history = info && Array.isArray(info.history) ? info.history : [];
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
      return;
    }

    // home view: three actions
    if (cfg.note) body.appendChild(el('div', 'dl-note', '⚠ ' + cfg.note));
    var ready = info && isSafeUrl(info.download_url);
    var dl;
    if (ready) {
      dl = actionRow('a', '⬇', '下載 ' + fileName(key, info.latest_ver), '前往下載頁面', true);
      dl.href = info.download_url;
      dl.target = '_blank';
      dl.rel = 'noopener noreferrer';
    } else {
      dl = actionRow('div', '⬇', '下載 ' + (info ? fileName(key, info.latest_ver) : 'MiniHub.' + cfg.ext), '暫時無法取得下載連結，請稍後再試', true);
      dl.classList.add('is-disabled');
      dl.setAttribute('aria-disabled', 'true');
    }
    body.appendChild(dl);

    var tut = actionRow('button', '📖', '下載安裝教學', '安裝步驟說明');
    tut.type = 'button';
    tut.addEventListener('click', function () { render('tutorial'); });
    body.appendChild(tut);

    var log = actionRow('button', '📝', '更新日誌', info && info.history ? '共 ' + info.history.length + ' 個版本' : '查看版本紀錄');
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

  function close() {
    if (modal.open && typeof modal.close === 'function') modal.close();
    else modal.removeAttribute('open');
  }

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
      desc.textContent = PLATFORMS[key].note ? PLATFORMS[key].note + '。' : '最新版本 ' + info.latest_ver + '，點擊下載。';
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
