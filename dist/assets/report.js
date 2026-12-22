(function () {
  "use strict";

  var root = document.documentElement;
  var themeToggle = document.querySelector("[data-theme-toggle]");
  var themeLabel = document.querySelector("[data-theme-label]");
  var themeKey = "kleib-report-theme";

  function applyTheme(theme) {
    root.setAttribute("data-theme", theme);
    if (themeLabel) themeLabel.textContent = theme === "light" ? "الوضع الفاتح" : "الوضع الداكن";
    if (themeToggle) themeToggle.setAttribute("aria-label", theme === "light" ? "التبديل إلى الوضع الداكن" : "التبديل إلى الوضع الفاتح");
  }

  var savedTheme = null;
  try { savedTheme = localStorage.getItem(themeKey); } catch (e) { /* ignore */ }
  applyTheme(savedTheme === "light" ? "light" : "dark");

  if (themeToggle) {
    themeToggle.addEventListener("click", function () {
      var next = root.getAttribute("data-theme") === "light" ? "dark" : "light";
      applyTheme(next);
      try { localStorage.setItem(themeKey, next); } catch (e) { /* ignore */ }
    });
  }

  // Mobile sidebar
  var navToggle = document.querySelector("[data-nav-toggle]");
  var navClose = document.querySelector("[data-nav-close]");
  var sidebar = document.querySelector(".sidebar");

  function setNav(open) {
    document.body.classList.toggle("nav-open", open);
    if (navToggle) navToggle.setAttribute("aria-expanded", open ? "true" : "false");
  }

  if (navToggle) navToggle.addEventListener("click", function () { setNav(!document.body.classList.contains("nav-open")); });
  if (navClose) navClose.addEventListener("click", function () { setNav(false); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      setNav(false);
      if (document.body.classList.contains("presenting")) exitPresentation();
    }
  });
  document.addEventListener("click", function (e) {
    if (e.target && e.target.closest && e.target.closest(".sidebar a")) setNav(false);
  });

  // Scroll progress and active section
  var progress = document.querySelector("[data-progress]");
  var sections = Array.prototype.slice.call(document.querySelectorAll("main section[id]"));
  var navLinks = Array.prototype.slice.call(document.querySelectorAll(".sidebar-nav a[href^='#']"));

  function updateScrollUI() {
    var scroll = window.scrollY || document.documentElement.scrollTop;
    var height = document.documentElement.scrollHeight - window.innerHeight;
    var pct = height > 0 ? Math.min(100, Math.max(0, (scroll / height) * 100)) : 0;
    if (progress) progress.style.width = pct + "%";

    var active = sections[0];
    sections.forEach(function (section) {
      var rect = section.getBoundingClientRect();
      if (rect.top <= window.innerHeight * 0.35) active = section;
    });
    if (active) {
      navLinks.forEach(function (link) {
        link.classList.toggle("active", link.getAttribute("href") === "#" + active.id);
      });
    }
  }
  window.addEventListener("scroll", updateScrollUI, { passive: true });
  window.addEventListener("resize", updateScrollUI);
  updateScrollUI();

  // Media catalog filters
  var mediaCards = Array.prototype.slice.call(document.querySelectorAll("[data-media-card]"));
  var mediaFilter = document.querySelector("[data-media-filter]");
  var mediaSearch = document.getElementById("media-search");
  var mediaCount = document.getElementById("media-count");

  function applyMediaFilter() {
    var category = "all";
    if (mediaFilter) {
      var selected = mediaFilter.querySelector(".selected");
      category = selected ? selected.getAttribute("data-filter") : "all";
    }
    var q = mediaSearch ? mediaSearch.value.trim().toLowerCase() : "";
    var visible = 0;
    mediaCards.forEach(function (card) {
      var cardCategory = card.getAttribute("data-media-category") || "all";
      var text = (card.textContent || "").toLowerCase();
      var okCategory = category === "all" || cardCategory === category;
      var okText = !q || text.indexOf(q) !== -1;
      var show = okCategory && okText;
      card.hidden = !show;
      if (show) visible++;
    });
    if (mediaCount) mediaCount.textContent = visible + " من " + mediaCards.length;
  }

  if (mediaFilter) {
    mediaFilter.addEventListener("click", function (e) {
      var btn = e.target.closest("[data-filter]");
      if (!btn) return;
      mediaFilter.querySelectorAll(".filter").forEach(function (b) { b.classList.remove("selected"); });
      btn.classList.add("selected");
      applyMediaFilter();
    });
  }
  if (mediaSearch) mediaSearch.addEventListener("input", applyMediaFilter);
  applyMediaFilter();

  // Keyboard access for genuinely scrollable tables/navigation.
  document.querySelectorAll(".table-scroll").forEach(function (box) {
    box.setAttribute("tabindex", "0");
    if (!box.hasAttribute("role")) box.setAttribute("role", "region");
    if (!box.hasAttribute("aria-label")) box.setAttribute("aria-label", "جدول قابل للتمرير");
  });
  var execNav = document.querySelector(".exec-nav");
  if (execNav && !execNav.hasAttribute("tabindex")) execNav.setAttribute("tabindex", "0");

  // Executive/meeting view
  var execView = document.getElementById("exec-view");
  var execItems = Array.prototype.slice.call(document.querySelectorAll("[data-exec-item]"));
  var execPanels = Array.prototype.slice.call(document.querySelectorAll("[data-exec-panel]"));
  var execLastFocus = null;

  function selectExecItem(id) {
    execItems.forEach(function (btn) {
      var active = btn.getAttribute("data-exec-item") === id;
      btn.classList.toggle("selected", active);
      if (active) btn.setAttribute("aria-current", "true");
      else btn.removeAttribute("aria-current");
    });
    execPanels.forEach(function (panel) {
      var active = panel.getAttribute("data-exec-panel") === id;
      panel.hidden = !active;
      if (!active) return;
      panel.querySelectorAll(".exec-evidence").forEach(function (ev) { ev.hidden = true; });
      panel.querySelectorAll("[data-exec-details]").forEach(function (b) { b.hidden = false; });
      panel.querySelectorAll("[data-exec-back]").forEach(function (b) { b.hidden = true; });
    });
  }

  function openExec() {
    if (!execView) return;
    execLastFocus = document.activeElement;
    execView.classList.add("open");
    execView.setAttribute("aria-hidden", "false");
    document.body.classList.add("exec-open");
    selectExecItem("status");
    var first = execView.querySelector(".exec-item");
    if (first) first.focus({ preventScroll: true });
  }

  function closeExec() {
    if (!execView) return;
    execView.classList.remove("open");
    execView.setAttribute("aria-hidden", "true");
    document.body.classList.remove("exec-open");
    if (execLastFocus && execLastFocus.focus) execLastFocus.focus({ preventScroll: true });
    execLastFocus = null;
  }

  function toggleExecDetails(btn) {
    var panel = btn.closest(".exec-panel");
    if (!panel) return;
    var ev = panel.querySelector(".exec-evidence");
    if (ev) ev.hidden = false;
    btn.hidden = true;
    var back = panel.querySelector("[data-exec-back]");
    if (back) back.hidden = false;
  }

  function toggleExecBack(btn) {
    var panel = btn.closest(".exec-panel");
    if (!panel) return;
    var ev = panel.querySelector(".exec-evidence");
    if (ev) ev.hidden = true;
    var details = panel.querySelector("[data-exec-details]");
    if (details) details.hidden = false;
    btn.hidden = true;
  }

  document.querySelectorAll("[data-exec-open]").forEach(function (btn) {
    btn.addEventListener("click", openExec);
  });
  document.querySelectorAll("[data-exec-close]").forEach(function (btn) {
    btn.addEventListener("click", closeExec);
  });
  execItems.forEach(function (btn) {
    btn.addEventListener("click", function () { selectExecItem(btn.getAttribute("data-exec-item")); });
  });
  document.querySelectorAll("[data-exec-details]").forEach(function (btn) {
    btn.addEventListener("click", function () { toggleExecDetails(btn); });
  });
  document.querySelectorAll("[data-exec-back]").forEach(function (btn) {
    btn.addEventListener("click", function () { toggleExecBack(btn); });
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && execView && execView.classList.contains("open")) {
      e.preventDefault();
      closeExec();
      return;
    }
    if (e.key !== "Tab" || !execView || !execView.classList.contains("open")) return;
    var focusable = Array.prototype.slice.call(execView.querySelectorAll('button,[href],input,select,textarea,[tabindex]:not([tabindex="-1"])')).filter(function (el) {
      return !el.disabled && !el.hidden && el.offsetParent !== null;
    });
    if (!focusable.length) return;
    var first = focusable[0];
    var last = focusable[focusable.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });

  if (execView) {
    execView.addEventListener("click", function (e) {
      if (e.target === execView) closeExec();
    });
  }

  // Presentation mode
  var stage = document.getElementById("stage");
  var stageContent = document.getElementById("stage-content");
  var stageCounter = document.getElementById("stage-counter");
  var stageTitle = document.querySelector("[data-stage-title]");
  var stageProgress = document.getElementById("stage-progress-fill");
  var prevSlide = document.getElementById("stage-prev");
  var nextSlide = document.getElementById("stage-next");
  var exitSlide = document.getElementById("stage-exit");
  var fullscreenSlide = document.getElementById("stage-fullscreen");
  var slideIndex = 0;

  function cloneSection(section) {
    var clone = section.cloneNode(true);
    clone.removeAttribute("id");
    clone.classList.remove("section");
    clone.classList.add("stage-section", "active");
    clone.querySelectorAll("[id]").forEach(function (el) { el.removeAttribute("id"); });
    return clone;
  }

  function showSlide(index) {
    if (!sections.length) return;
    slideIndex = (index + sections.length) % sections.length;
    if (!stageContent) return;
    stageContent.replaceChildren(cloneSection(sections[slideIndex]));
    if (stageCounter) stageCounter.textContent = "شريحة " + (slideIndex + 1) + " من " + sections.length;
    if (stageTitle) {
      var heading = sections[slideIndex].querySelector("h2");
      stageTitle.textContent = "شريحة " + (slideIndex + 1) + " — " + (heading ? heading.textContent.trim() : "التقرير");
    }
    if (stageProgress) stageProgress.style.width = ((slideIndex + 1) / sections.length) * 100 + "%";
  }

  function enterPresentation() {
    if (!stage || !stageContent) return;
    document.body.classList.add("presenting");
    stage.setAttribute("aria-hidden", "false");
    showSlide(0);
    if (stage.requestFullscreen) {
      stage.requestFullscreen().catch(function () { /* fullscreen is optional */ });
    }
  }

  function exitPresentation() {
    document.body.classList.remove("presenting");
    stage.setAttribute("aria-hidden", "true");
    if (stageContent) stageContent.replaceChildren();
    if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(function () { /* ignore */ });
    }
  }

  if (stage) {
    if (prevSlide) prevSlide.addEventListener("click", function () { showSlide(slideIndex - 1); });
    if (nextSlide) nextSlide.addEventListener("click", function () { showSlide(slideIndex + 1); });
    if (exitSlide) exitSlide.addEventListener("click", exitPresentation);
    if (fullscreenSlide) fullscreenSlide.addEventListener("click", function () {
      if (!document.fullscreenElement && stage.requestFullscreen) stage.requestFullscreen().catch(function () {});
      else if (document.exitFullscreen) document.exitFullscreen().catch(function () {});
    });
  }

  document.addEventListener("keydown", function (e) {
    if (!document.body.classList.contains("presenting")) return;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") { e.preventDefault(); showSlide(slideIndex + 1); }
    if (e.key === "ArrowLeft" || e.key === "ArrowUp") { e.preventDefault(); showSlide(slideIndex - 1); }
    if (e.key === "Escape") { e.preventDefault(); exitPresentation(); }
  });

  document.querySelectorAll("[data-presentation]").forEach(function (btn) {
    btn.addEventListener("click", enterPresentation);
  });
  document.querySelectorAll("[data-print]").forEach(function (btn) {
    btn.addEventListener("click", function () { window.print(); });
  });
})();
