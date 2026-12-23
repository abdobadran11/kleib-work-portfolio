/* Portal batch 3 — tabs, theme, print, meeting mode, gallery, charts. */
(function () {
  'use strict';

  var root = document.documentElement;
  var themeToggle = document.getElementById('theme-toggle');
  var panels = Array.prototype.slice.call(document.querySelectorAll('.portal-panel'));
  var tabs = Array.prototype.slice.call(document.querySelectorAll('[data-tab]'));
  var panelByName = {};
  panels.forEach(function (p) {
    panelByName[p.id.replace(/^panel-/, '')] = p;
    p.tabIndex = -1;
  });

  function setTheme(theme) {
    root.setAttribute('data-theme', theme);
    if (themeToggle) themeToggle.textContent = theme === 'dark' ? 'الوضع الفاتح' : 'الوضع الداكن';
    try { localStorage.setItem('portal-theme', theme); } catch (e) { /* private mode */ }
  }

  var savedTheme = 'dark';
  try { savedTheme = localStorage.getItem('portal-theme') || 'dark'; } catch (e) { /* ignore */ }
  setTheme(savedTheme);

  if (themeToggle) {
    themeToggle.addEventListener('click', function () {
      setTheme(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
    });
  }

  function activate(name, options) {
    options = options || {};
    if (!panelByName[name]) name = 'home';
    tabs.forEach(function (tab) {
      var on = tab.getAttribute('data-tab') === name;
      tab.setAttribute('aria-selected', on ? 'true' : 'false');
      tab.tabIndex = on ? 0 : -1;
    });
    panels.forEach(function (panel) {
      var on = panel.id === 'panel-' + name;
      panel.hidden = !on;
      panel.classList.toggle('active-panel', on);
      if (on) panel.removeAttribute('aria-hidden');
      else panel.setAttribute('aria-hidden', 'true');
    });
    if (options.updateHash !== false) {
      try { history.replaceState(null, '', '#' + name); } catch (e) { /* ignore */ }
    }
    if (options.focus !== false) {
      var panel = panelByName[name];
      if (panel) panel.focus({ preventScroll: true });
      if (panel && panel.scrollIntoView) panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function activateFromHash() {
    var name = (window.location.hash || '').replace(/^#/, '');
    activate(panelByName[name] ? name : 'home', { updateHash: false, focus: false });
  }

  tabs.forEach(function (tab, index) {
    tab.addEventListener('click', function () { activate(tab.getAttribute('data-tab')); });
    tab.addEventListener('keydown', function (event) {
      var keys = { ArrowRight: 1, ArrowLeft: -1, Home: 'home', End: 'last' };
      if (!(event.key in keys)) return;
      event.preventDefault();
      var next;
      if (keys[event.key] === 'home') next = 0;
      else if (keys[event.key] === 'last') next = tabs.length - 1;
      else next = (index + keys[event.key] + tabs.length) % tabs.length;
      tabs[next].focus();
      activate(tabs[next].getAttribute('data-tab'));
    });
  });

  document.addEventListener('click', function (event) {
    var button = event.target && event.target.closest ? event.target.closest('[data-goto-tab]') : null;
    if (button) activate(button.getAttribute('data-goto-tab'));
  });

  activateFromHash();
  window.addEventListener('hashchange', activateFromHash);

  /* Meeting mode: native dialog, 8 questions, evidence/return, focus. */
  var meeting = document.getElementById('meeting');
  var meetingDetail = document.getElementById('meeting-detail');
  var meetingQuestions = meeting ? Array.prototype.slice.call(meeting.querySelectorAll('[data-meeting]')) : [];

  var MEETING = {
    1: {
      title: 'س1 · الوضع عند الاستلام',
      body: 'ملف أعمال/معاينة/دفعتان سابقتان/دفعة ثالثة قيد التنفيذ/9 تبابات/تحليل/حصر/معاينات/اختبار/تقرير/التزام/لا نشر إنتاجي/لا دمج. المتبقي: مراجعة/قرارات/صلاحيات/مسار/تحقق/تنفيذ/مراجعة.',
      links: '<a class="ghost-btn" href="report.html">التقرير التفصيلي</a><button type="button" class="ghost-btn" data-meeting-close>إغلاق/عودة</button>'
    },
    2: {
      title: 'س2 · نقاط القوة',
      body: '24 صفحة/موقع معلوماتي V1 Beta؛ 17 مشروعًا/مسار عمل؛ 60 تصميمًا/59 صورة/35 وثيقة/13 فيديو خاص؛ أرشيف محلي/فهارس/319/78/80/9؛ سجل تنفيذ 9؛ تقرير/معاينة/تحقق/هوية Cairo/كحلي/ذهبي/فاتح/داكن؛ صفحات/روابط/معاينات.',
      links: '<button type="button" class="ghost-btn" data-goto-tab="projects">مشروعات المكتب</button><button type="button" class="ghost-btn" data-goto-tab="packages">الحزم الإعلامية</button>'
    },
    3: {
      title: 'س3 · نقاط الضعف/المخاطر/التحقق',
      body: 'بيانات Meta/الملفات الخام/اللقطات/بيانات المواطنين/معلومات الحسابات/روابط المستودعات الخاصة لا تُنشر؛ لا معاينة/داخل نشر؛ 220 مكررة/حقوق/EXIF/مسار دائم/صلاحيات/منصة/تبعية؛ فروق 294/297/112.6k/80/84/31-28/355-352؛ لا نشر إنتاجي/لا دمج قبل الاعتماد.',
      links: '<button type="button" class="ghost-btn" data-goto-tab="events">أرشيف الفعاليات</button><button type="button" class="ghost-btn" data-goto-tab="vision">الرؤية/القرارات</button>'
    },
    4: {
      title: 'س4 · ما يحتاج تطويرًا',
      body: '9 تبابات/لوحة بيانات/رسوم/معرض/سجل/مشروعات/رؤية/وضع اجتماع/طباعة؛ إعادة هيكلة دون حذف العمل السابق؛ صور/تقرير/مخرجات على مسار معاينة منفصل؛ اختبارات/تحقق/مراجعة/صور/التزام.',
      links: '<button type="button" class="ghost-btn" data-goto-tab="facebook">تقييم فيسبوك</button><button type="button" class="ghost-btn" data-goto-tab="packages">الحزم</button>'
    },
    5: {
      title: 'س5 · الأعمال التي نفذها عبد الرحمن بدران',
      body: 'تقارير/صفحات/معرض/مشروعات/وسائط/أرشيف/دفعتان/دفعة ثالثة/منفذ/معاينة/تحليل/حصر/سجل/9 إجراءات/13 فيديو/60 تصميمًا/35 وثيقة. التفاصيل/الأدلة/الالتزام في نسخة محمية.',
      links: '<a class="ghost-btn" href="report.html">التقرير</a><a class="ghost-btn" href="gallery.html">المعرض</a>'
    },
    6: {
      title: 'س6 · الإمكانيات/الحلول/القيمة',
      body: 'حزم/أدوات/منصات/مشروعات/خدمات/استمرارية/فصل/صلاحيات/مسار/حقوق/اختبار/قرار/مؤشرات/استخدام. القيمة/الفصل/قرار/مؤشر/استخدام/استمرارية.',
      links: '<button type="button" class="ghost-btn" data-goto-tab="packages">الحزم</button><button type="button" class="ghost-btn" data-goto-tab="projects">المشروعات</button>'
    },
    7: {
      title: 'س7 · القيمة الإدارية/الإعلامية لكل حل',
      body: 'قيمة/فصل/قرار/مؤشر/استخدام/استمرارية/تنظيم/شفافية/استرجاع/أمان/إتاحة/استمرارية. لكل حل/مشروع/حزمة/فيسبوك/أرشيف/وسائط/مشروعات/رؤية.',
      links: '<button type="button" class="ghost-btn" data-goto-tab="facebook">فيسبوك</button><button type="button" class="ghost-btn" data-goto-tab="vision">الرؤية</button>'
    },
    8: {
      title: 'س8 · الصلاحيات/الموارد/القرارات',
      body: 'صلاحيات/مسار/حقوق/اختبار/قرار/موارد/شراكة/مسؤول/دوران/سجل/مراجعة/استمرارية/تدريب/تحديث. القرارات/الصلاحيات/المخاطر/البدائل/المؤشرات/الخطوات بدون مدد/تكاليف/التزامات.',
      links: '<button type="button" class="ghost-btn" data-goto-tab="vision">الرؤية</button><a class="ghost-btn" href="report.html">التقرير</a>'
    }
  };

  function fillMeeting(number) {
    if (!meetingDetail) return;
    var item = MEETING[number];
    if (!item) return;
    meetingDetail.innerHTML = '<h3>' + item.title + '</h3><p>' + item.body + '</p><div class="meeting-actions">' + item.links + '</div>';
  }

  if (meeting) {
    meetingQuestions.forEach(function (button) {
      button.addEventListener('click', function () {
        fillMeeting(Number(button.getAttribute('data-meeting')));
        button.setAttribute('aria-pressed', 'true');
      });
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-meeting-open]'), function (button) {
      button.addEventListener('click', function () {
        if (!meeting.open) meeting.showModal();
        fillMeeting(1);
      });
    });
    var closeMeeting = function () { if (meeting.open) meeting.close(); };
    Array.prototype.forEach.call(meeting.querySelectorAll('[data-meeting-close]'), function (button) {
      button.addEventListener('click', closeMeeting);
    });
    meeting.addEventListener('close', function () {
      meetingQuestions.forEach(function (button) { button.removeAttribute('aria-pressed'); });
    });
  }

  document.addEventListener('click', function (event) {
    if (event.target && event.target.closest && event.target.closest('[data-meeting-close]') && meeting && meeting.open) meeting.close();
  });

  /* Gallery: search/category/date/count/lightbox. */
  var galleryGrid = document.getElementById('gallery-grid');
  var galleryCards = galleryGrid ? Array.prototype.slice.call(galleryGrid.querySelectorAll('.art-card')) : [];
  var gallerySearch = document.getElementById('gallery-search');
  var galleryDate = document.getElementById('gallery-date');
  var galleryCount = document.getElementById('gallery-count');
  var galleryEmpty = document.getElementById('gallery-empty');
  var galleryFilters = Array.prototype.slice.call(document.querySelectorAll('[data-gallery-filter]'));

  function applyGallery() {
    if (!galleryGrid) return;
    var query = (gallerySearch && gallerySearch.value || '').trim().toLowerCase();
    var activeFilter = galleryFilters.filter(function (b) { return b.getAttribute('aria-pressed') === 'true'; })[0];
    var category = activeFilter ? activeFilter.getAttribute('data-gallery-filter') : 'الكل';
    var date = galleryDate ? galleryDate.value : 'all';
    var visible = 0;
    galleryCards.forEach(function (card) {
      var title = card.querySelector('h3') ? card.querySelector('h3').textContent : '';
      var hay = ((card.getAttribute('data-search') || '') + ' ' + (card.getAttribute('data-category') || '') + ' ' + title).toLowerCase();
      var okQuery = !query || hay.indexOf(query) !== -1;
      var okCategory = category === 'الكل' || card.getAttribute('data-category') === category;
      var okDate = date === 'all' || card.getAttribute('data-date') === date;
      var ok = okQuery && okCategory && okDate;
      card.hidden = !ok;
      if (ok) visible += 1;
    });
    if (galleryCount) galleryCount.textContent = visible + '/' + galleryCards.length;
    if (galleryEmpty) galleryEmpty.hidden = visible !== 0;
  }

  galleryFilters.forEach(function (button) {
    button.addEventListener('click', function () {
      galleryFilters.forEach(function (b) { b.setAttribute('aria-pressed', b === button ? 'true' : 'false'); });
      applyGallery();
    });
  });
  if (gallerySearch) gallerySearch.addEventListener('input', applyGallery);
  if (galleryDate) galleryDate.addEventListener('change', applyGallery);

  var lightbox = document.getElementById('lightbox');
  var lightboxImg = document.getElementById('lightbox-img');
  var lightboxTitle = document.getElementById('lightbox-title');
  var lightboxDesc = document.getElementById('lightbox-desc');
  if (lightbox && galleryGrid) {
    Array.prototype.forEach.call(galleryGrid.querySelectorAll('.art-open'), function (button) {
      button.addEventListener('click', function () {
        var img = button.querySelector('img');
        if (lightboxImg) {
          lightboxImg.src = img ? img.getAttribute('src') : '';
          lightboxImg.alt = img ? img.getAttribute('alt') || '' : '';
        }
        if (lightboxTitle) lightboxTitle.textContent = button.getAttribute('data-title') || '';
        if (lightboxDesc) lightboxDesc.textContent = button.getAttribute('data-description') || '';
        if (!lightbox.open) lightbox.showModal();
      });
    });
    var closeLightbox = function () { if (lightbox.open) lightbox.close(); };
    Array.prototype.forEach.call(lightbox.querySelectorAll('[data-lightbox-close]'), function (button) {
      button.addEventListener('click', closeLightbox);
    });
  }

  /* Chart tooltips. */
  Array.prototype.forEach.call(document.querySelectorAll('.chart-wrap'), function (wrap) {
    var tip = document.createElement('div');
    tip.className = 'chart-tooltip';
    wrap.appendChild(tip);
    Array.prototype.forEach.call(wrap.querySelectorAll('[data-tip]'), function (shape) {
      function show() {
        tip.textContent = shape.getAttribute('data-tip') || '';
        tip.style.display = 'block';
        var sr = shape.getBoundingClientRect();
        var wr = wrap.getBoundingClientRect();
        var left = sr.left - wr.left + 10;
        var top = sr.top - wr.top - 46;
        if (left > wr.width - 210) left = wr.width - 210;
        if (top < 4) top = 4;
        tip.style.left = Math.max(4, left) + 'px';
        tip.style.top = Math.max(4, top) + 'px';
      }
      function hide() { tip.style.display = 'none'; }
      shape.addEventListener('mouseenter', show);
      shape.addEventListener('mouseleave', hide);
    });
  });

  /* Print: current active panel only; white/concise via CSS. */
  function markActivePanel() {
    panels.forEach(function (panel) { panel.classList.toggle('active-panel', !panel.hidden); });
  }
  Array.prototype.forEach.call(document.querySelectorAll('[data-print]'), function (button) {
    button.addEventListener('click', function () { markActivePanel(); window.print(); });
  });
  window.addEventListener('beforeprint', markActivePanel);

  /* Initial state. */
  activateFromHash();
})();