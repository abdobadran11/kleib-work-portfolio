// أي مفتاح في films.json يظهر له زر تشغيل على الغلاف الذي يحمل data-film بنفس الاسم
(() => {
  const dialog = document.querySelector('#film-dialog');
  if (!dialog) return;
  const frame = dialog.querySelector('.film-frame');
  function open(title, src) {
    document.querySelector('#film-title').textContent = title;
    const v = document.createElement('video');
    v.controls = true; v.autoplay = true; v.playsInline = true; v.preload = 'metadata';
    v.setAttribute('controlslist', 'nodownload');
    v.addEventListener('contextmenu', e => e.preventDefault());
    v.addEventListener('error', () => {
      const p = document.createElement('p'); p.className = 'film-error';
      p.textContent = 'تعذر تشغيل الفيديو. تأكد من الاتصال بالإنترنت، ثم أغلق النافذة وافتحه مرة أخرى.';
      frame.replaceChildren(p);
    });
    v.src = src; frame.replaceChildren(v); dialog.showModal();
  }
  dialog.addEventListener('close', () => { frame.querySelector('video')?.pause(); frame.replaceChildren(); });
  document.querySelector('#film-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
  fetch('assets/films.json').then(r => r.json()).then(films => {
    document.querySelectorAll('[data-play]').forEach(b => b.addEventListener('click', () => open(b.dataset.title, films[b.dataset.play])));
    document.querySelectorAll('[data-film]').forEach(cover => {
      const src = films[cover.dataset.film]; if (!src) { cover.classList.add('film-off'); return; }
      const title = cover.dataset.title || cover.closest('article').querySelector('h2,h3').textContent;
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'film-play'; b.setAttribute('aria-label', 'تشغيل ' + title);
      b.innerHTML = '<svg viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="26" fill="#fff"/><path d="M21 16v20l16-10z" fill="#10233f"/></svg>';
      b.addEventListener('click', () => open(title, src)); cover.append(b);
    });
  }).catch(() => {});
})();
