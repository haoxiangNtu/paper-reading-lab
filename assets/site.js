// Paper Reading Lab — shared editorial chrome:
// 1. Light/dark theme persistence + header toggle button + same-origin iframe sync
// 2. Desktop sticky margin TOC active-section scroll-spy
(function () {
  'use strict';
  var root = document.documentElement;
  var KEY = 'prl-theme';

  function effectiveDark() {
    var t = root.getAttribute('data-theme');
    if (t === 'dark') return true;
    if (t === 'light') return false;
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  }

  function syncIframes(theme) {
    document.querySelectorAll('iframe').forEach(function (fr) {
      try {
        var doc = fr.contentDocument;
        if (doc && doc.documentElement) {
          if (theme) doc.documentElement.setAttribute('data-theme', theme);
          else doc.documentElement.removeAttribute('data-theme');
        }
      } catch (e) {}
    });
  }

  function applySaved() {
    try {
      var saved = localStorage.getItem(KEY);
      if (saved === 'light' || saved === 'dark') {
        root.setAttribute('data-theme', saved);
        return saved;
      }
    } catch (e) {}
    return null;
  }

  function initTheme() {
    var saved = applySaved();
    var nav = document.querySelector('header.top nav');
    var btn = document.getElementById('theme-btn');
    if (!btn && nav) {
      btn = document.createElement('button');
      btn.id = 'theme-btn';
      btn.type = 'button';
      btn.className = 'theme-toggle';
      nav.appendChild(btn);
    }
    if (!btn) return;

    function syncLabel() {
      var dark = effectiveDark();
      btn.textContent = dark ? '切换浅色' : '切换深色';
      btn.setAttribute('aria-pressed', dark ? 'true' : 'false');
    }
    syncLabel();

    if (!btn._prlBound) {
      btn._prlBound = true;
      btn.addEventListener('click', function () {
        var next = effectiveDark() ? 'light' : 'dark';
        root.setAttribute('data-theme', next);
        try { localStorage.setItem(KEY, next); } catch (e) {}
        syncLabel();
        syncIframes(next);
        window.dispatchEvent(new Event('resize'));
      });
    }

    document.querySelectorAll('iframe').forEach(function (fr) {
      fr.addEventListener('load', function () {
        syncIframes(root.getAttribute('data-theme'));
      });
    });
    if (saved) syncIframes(saved);

    if (window.matchMedia) {
      var mq = window.matchMedia('(prefers-color-scheme: dark)');
      if (mq.addEventListener) mq.addEventListener('change', syncLabel);
    }
  }

  function initTocSpy() {
    var toc = document.getElementById('toc') || document.querySelector('.wrap > .toc');
    if (!toc || !('IntersectionObserver' in window)) return;
    var links = Array.prototype.slice.call(toc.querySelectorAll('a[href^="#"]'));
    var items = [];
    links.forEach(function (a) {
      var id = a.getAttribute('href').slice(1);
      var target = document.getElementById(id);
      if (target) items.push({ a: a, el: target });
    });
    if (!items.length) return;
    function setActive(a) {
      links.forEach(function (x) { x.classList.toggle('is-active', x === a); });
    }
    var visible = new Map();
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) visible.set(en.target, en.boundingClientRect.top);
        else visible.delete(en.target);
      });
      if (visible.size) {
        var best = null, bestTop = 1e9;
        items.forEach(function (it) {
          if (visible.has(it.el)) {
            var top = Math.abs(visible.get(it.el));
            if (top < bestTop) { bestTop = top; best = it.a; }
          }
        });
        if (best) setActive(best);
      }
    }, { rootMargin: '-8% 0px -72% 0px', threshold: 0 });
    items.forEach(function (it) { io.observe(it.el); });
  }

  function init() {
    initTheme();
    initTocSpy();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
