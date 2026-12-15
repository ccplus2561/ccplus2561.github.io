(function () {
  'use strict';

  var root = document.documentElement;
  var menuButton = document.querySelector('.menu-toggle');
  var navigation = document.querySelector('#site-nav');
  var themeButton = document.querySelector('.theme-toggle');
  var searchInput = document.querySelector('#project-search');
  var projectCards = Array.prototype.slice.call(document.querySelectorAll('.project-card'));
  var searchEmpty = document.querySelector('#search-empty');
  var yearLabel = document.querySelector('#current-year');

  // Theme preference: use the saved choice, otherwise follow the device setting.
  try {
    var savedTheme = localStorage.getItem('ccplus-theme');
    if (savedTheme === 'dark' || savedTheme === 'light') {
      root.setAttribute('data-theme', savedTheme);
    } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      root.setAttribute('data-theme', 'dark');
    }
  } catch (error) {
    // The page remains usable when storage is unavailable.
  }

  if (themeButton) {
    themeButton.addEventListener('click', function () {
      var nextTheme = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', nextTheme);
      themeButton.setAttribute('aria-label', nextTheme === 'dark' ? '切換淺色模式' : '切換深色模式');
      themeButton.setAttribute('title', nextTheme === 'dark' ? '切換淺色模式' : '切換深色模式');
      try { localStorage.setItem('ccplus-theme', nextTheme); } catch (error) { /* Ignore storage errors. */ }
    });
  }

  if (menuButton && navigation) {
    var closeMenu = function () {
      menuButton.setAttribute('aria-expanded', 'false');
      menuButton.setAttribute('aria-label', '開啟導覽選單');
      navigation.classList.remove('is-open');
    };

    menuButton.addEventListener('click', function () {
      var isOpen = menuButton.getAttribute('aria-expanded') === 'true';
      menuButton.setAttribute('aria-expanded', String(!isOpen));
      menuButton.setAttribute('aria-label', isOpen ? '開啟導覽選單' : '關閉導覽選單');
      navigation.classList.toggle('is-open', !isOpen);
    });

    navigation.addEventListener('click', function (event) {
      if (event.target.closest('a')) closeMenu();
    });

    // 點選單以外的地方、按 Esc、或切換到電腦版寬度時，自動收合選單
    document.addEventListener('click', function (event) {
      if (!navigation.classList.contains('is-open')) return;
      if (event.target.closest('.site-nav, .menu-toggle')) return;
      closeMenu();
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') closeMenu();
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth > 700) closeMenu();
    });
  }

  // 手機版「回到大廳」浮動按鈕：捲到頁尾時停在頁尾上方，不蓋住 © 加加研究室
  var backButton = document.querySelector('.sub-page .back-lobby-btn');
  var siteFooter = document.querySelector('.site-footer');
  if (backButton && siteFooter) {
    var narrow = window.matchMedia ? window.matchMedia('(max-width: 700px)') : null;
    var liftTicking = false;
    var updateLift = function () {
      liftTicking = false;
      var lift = 0;
      if (narrow && narrow.matches) {
        lift = Math.max(0, window.innerHeight - siteFooter.getBoundingClientRect().top);
      }
      root.style.setProperty('--back-lift', Math.round(lift) + 'px');
    };
    var requestLift = function () {
      if (!liftTicking) { liftTicking = true; window.requestAnimationFrame(updateLift); }
    };
    window.addEventListener('scroll', requestLift, { passive: true });
    window.addEventListener('resize', requestLift);
    window.addEventListener('orientationchange', requestLift);
    window.addEventListener('load', requestLift);
    requestLift();
  }

  if (searchInput && projectCards.length) {
    searchInput.addEventListener('input', function () {
      var query = searchInput.value.trim().toLocaleLowerCase();
      var visibleCount = 0;
      projectCards.forEach(function (card) {
        var keywords = (card.getAttribute('data-search') || card.textContent).toLocaleLowerCase();
        var matches = !query || keywords.indexOf(query) !== -1;
        card.hidden = !matches;
        if (matches) visibleCount += 1;
      });
      if (searchEmpty) searchEmpty.hidden = visibleCount !== 0;
    });
  }

  if (yearLabel) yearLabel.textContent = String(new Date().getFullYear());
})();

// Disable text selection / copying (form fields stay usable).
(function () {
  'use strict';
  function isField(target) {
    return !!(target && target.closest && target.closest('input, textarea'));
  }
  ['copy', 'cut', 'contextmenu', 'dragstart'].forEach(function (name) {
    document.addEventListener(name, function (event) {
      if (!isField(event.target)) event.preventDefault();
    });
  });
  document.addEventListener('selectstart', function (event) {
    if (!isField(event.target)) event.preventDefault();
  });
  document.addEventListener('keydown', function (event) {
    if (!(event.ctrlKey || event.metaKey) || isField(event.target)) return;
    var key = String(event.key).toLowerCase();
    if (key === 'c' || key === 'x' || key === 'a') event.preventDefault();
  });
})();
