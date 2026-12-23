/* Portal batch 3 — tabs, theme, print, meeting mode, gallery, charts. */
(function () {
  'use strict';

  var root = document.documentElement;
  var themeToggle = document.getElementById('theme-toggle');
  var meeting = document.getElementById('meeting');
  var panels = Array.prototype.slice.call(document.querySelectorAll('.portal-panel'));
  var tabs = Array.prototype.slice.call(document.querySelectorAll('[data-tab]'));
  var tabBar = document.querySelector('.portal-tabbar');
  var panelByName = {};
  panels.forEach(function (p) {
    panelByName[p.id.replace(/^panel-/, '')] = p;
    p.tabIndex = -1;
  });

  function setTheme(theme) {
    root.setAttribute('data-theme', theme);
    if (themeToggle) themeToggle.textContent = theme === 'dark' ? 'الوضع الفاتح' : 'الوضع الداكن';
    try { localStorage.setItem('portal-theme-v2', theme); } catch (e) { /* private mode */ }
  }

  var savedTheme = 'light';
  try { savedTheme = localStorage.getItem('portal-theme-v2') || 'light'; } catch (e) { /* ignore */ }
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
      if (on && tabBar) {
        var barBounds = tabBar.getBoundingClientRect();
        var tabBounds = tab.getBoundingClientRect();
        if (tabBounds.left < barBounds.left) {
          tabBar.scrollBy({ left: tabBounds.left - barBounds.left, behavior: 'instant' });
        } else if (tabBounds.right > barBounds.right) {
          tabBar.scrollBy({ left: tabBounds.right - barBounds.right, behavior: 'instant' });
        }
      }
    });
    panels.forEach(function (panel) {
      var on = panel.id === 'panel-' + name;
      panel.hidden = !on;
      panel.classList.toggle('active-panel', on);
      if (on) panel.removeAttribute('aria-hidden');
      else panel.setAttribute('aria-hidden', 'true');
    });
    if (options.updateHash !== false) {
      var hash = '#' + name;
      try {
        if (!options.pushHash) history.replaceState(null, '', hash);
        else if (window.location.hash !== hash) history.pushState(null, '', hash);
      } catch (e) { /* ignore */ }
    }
    if (options.focus !== false) {
      var panel = panelByName[name];
      if (panel) panel.focus({ preventScroll: true });
      if (panel && panel.scrollIntoView) panel.scrollIntoView({ behavior: 'instant', block: 'start' });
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
    var control = event.target && event.target.closest ? event.target.closest('[data-goto-tab]') : null;
    if (!control || event.defaultPrevented) return;
    var isLink = control.tagName === 'A';
    if (isLink && (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)) return;
    if (isLink) event.preventDefault();
    if (meeting && meeting.open && meeting.contains(control)) meeting.close();
    activate(control.getAttribute('data-goto-tab'), { pushHash: isLink });
  });

  activateFromHash();
  window.addEventListener('hashchange', activateFromHash);

  /* Meeting mode: native dialog, 8 questions, evidence/return, focus. */
  var meetingDetail = document.getElementById('meeting-detail');
  var meetingQuestions = meeting ? Array.prototype.slice.call(meeting.querySelectorAll('[data-meeting]')) : [];

  var MEETING = {
    1: {
      title: 'س1 · الوضع عند الاستلام',
      body: 'بدأ العمل من ملف أعمال ومعاينات أُعدت في دفعتين سابقتين. أضافت الدفعة الحالية البوابة وتحليل الإحصائيات والجرد. تبقى المراجعة والصلاحيات ومسار الوسائط بانتظار قرار.',
      links: '<a class="ghost-btn" href="report.html">التقرير التفصيلي</a><button type="button" class="ghost-btn" data-meeting-close>العودة للبوابة</button>'
    },
    2: {
      title: 'س2 · نقاط القوة',
      body: 'يتوفر موقع معلوماتي تجريبي، و17 مشروعًا ومسار عمل، و60 تصميمًا منها 59 صورة، و35 وثيقة، و11 فيديو جاهزًا للمشاهدة. تدعم الفهارس وسجل الإجراءات متابعة العمل.',
      links: '<button type="button" class="ghost-btn" data-goto-tab="projects">مشروعات المكتب</button><button type="button" class="ghost-btn" data-goto-tab="packages">الحزم الإعلامية</button>'
    },
    3: {
      title: 'س3 · المخاطر وما يحتاج إلى تحقق',
      body: 'تحتاج فروق المصادر و220 مجموعة يُحتمل تكرارها إلى مراجعة، كما يلزم تحديد مسار الحفظ والحقوق وتبعية المنصة وصلاحيات الوصول.',
      links: '<button type="button" class="ghost-btn" data-goto-tab="events">أرشيف الفعاليات</button><button type="button" class="ghost-btn" data-goto-tab="vision">الرؤية والقرارات</button>'
    },
    4: {
      title: 'س4 · ما يحتاج تطويرًا',
      body: 'استكمل مراجعة مؤشرات فيسبوك ودليل الخدمات. اختبر الإتاحة والروابط، وراجع الأرشيف والمعرض والمشروعات قبل الاعتماد.',
      links: '<button type="button" class="ghost-btn" data-goto-tab="facebook">تقييم فيسبوك</button><button type="button" class="ghost-btn" data-goto-tab="packages">الحزم</button>'
    },
    5: {
      title: 'س5 · الأعمال التي نفذها عبد الرحمن بدران',
      body: 'تشمل الأعمال التقارير والصفحات ومعرض التصميمات ومعاينات المشروعات والوسائط، إلى جانب فهرس الأرشيف وسجل الإجراءات.',
      links: '<a class="ghost-btn" href="report.html">التقرير</a><a class="ghost-btn" href="gallery.html">المعرض</a>'
    },
    6: {
      title: 'س6 · الحلول المقترحة',
      body: 'تشمل الفرص تحسين متابعة المكتب، وتطوير الحزم والقوالب والبوابات، واختبار أدوات حفظ الأرشيف وتنظيم العمل الإعلامي.',
      links: '<button type="button" class="ghost-btn" data-goto-tab="packages">الحزم</button><button type="button" class="ghost-btn" data-goto-tab="projects">المشروعات</button>'
    },
    7: {
      title: 'س7 · القيمة الإدارية والإعلامية',
      body: 'تساعد الحلول على توزيع المسؤوليات وتسريع الوصول إلى الوثائق وتحسين متابعة الاستفسارات. يُربط كل حل بمؤشر يمكن مراجعته.',
      links: '<button type="button" class="ghost-btn" data-goto-tab="facebook">فيسبوك</button><button type="button" class="ghost-btn" data-goto-tab="vision">الرؤية</button>'
    },
    8: {
      title: 'س8 · الصلاحيات والموارد والقرارات',
      body: 'حدد المسؤوليات وصلاحيات الوصول والموارد، واعتمد مسار الحفظ وحقوق المواد. راجع نتائج الاختبار قبل اعتماد التنفيذ.',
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