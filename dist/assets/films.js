// ضع رابط كل فيديو في films.json: رابط YouTube غير مدرج أو رابط Google Drive
(() => {
  const dialog = document.querySelector('#film-dialog');
  const frame = dialog.querySelector('.film-frame');
  function embed(link) {
    let u; try { u = new URL(link); } catch { return null; }
    if (u.protocol !== 'https:') return null;
    const host = u.hostname.replace(/^(www|m)\./, '');
    if (host === 'drive.google.com') {
      const id = (u.pathname.match(/\/d\/([\w-]+)/) || [])[1] || u.searchParams.get('id');
      return id && /^[\w-]+$/.test(id) ? `https://drive.google.com/file/d/${id}/preview` : null;
    }
    let id = null;
    if (host === 'youtu.be') id = u.pathname.slice(1);
    if (host === 'youtube.com') id = u.searchParams.get('v') || (u.pathname.match(/^\/(?:shorts|embed)\/([\w-]+)/) || [])[1];
    return id && /^[\w-]{11}$/.test(id) ? `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1` : null;
  }
  function open(title, src) {
    document.querySelector('#film-title').textContent = title;
    const f = document.createElement('iframe');
    f.src = src; f.title = title; f.allow = 'autoplay; fullscreen; encrypted-media'; f.allowFullscreen = true;
    f.referrerPolicy = 'strict-origin-when-cross-origin';
    frame.replaceChildren(f); dialog.showModal();
  }
  dialog.addEventListener('close', () => frame.replaceChildren());
  document.querySelector('#film-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
  fetch('assets/films.json').then(r => r.json()).then(films => {
    document.querySelectorAll('[data-film]').forEach(cover => {
      const src = embed(films[cover.dataset.film] || ''); if (!src) return;
      const title = cover.closest('.film-card').querySelector('h3').textContent;
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'film-play'; b.setAttribute('aria-label', 'تشغيل ' + title); b.textContent = '▶';
      b.addEventListener('click', () => open(title, src)); cover.append(b);
    });
  }).catch(() => {});
})();
