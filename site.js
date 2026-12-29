// Progressive enhancement. Images and Bilibili links also work without JavaScript.
(() => {
  'use strict';
  const en = document.documentElement.lang === 'en';
  const el = id => document.getElementById(id);
  const modal = el('lightbox');
  const stage = el('stage');
  const choices = Array.from(document.querySelectorAll('.choices [data-key]'));
  const ships = Array.from(document.querySelectorAll('.ships li'));
  // The English page carries its own translated captions. Movie IDs, part
  // numbers and image paths still point at exactly the same original media.
  if (typeof screens === 'undefined' || typeof films === 'undefined') return;
  const gallery = en ? choices.map(link => {
    const {key, heading, description, alt} = link.dataset;
    return [key, link.textContent.trim(), heading, description, alt];
  }) : screens;
  const two = n => String(n).padStart(2, '0');
  const localClick = e => !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey && e.button === 0;
  const canOpen = typeof modal.showModal === 'function';
  let active = 0;

  function open(kind, title, node, url) {
    modal.dataset.kind = kind;
    el('media-title').textContent = title;
    el('external').textContent = kind === 'video'
      ? (en ? 'Open on Bilibili ↗' : '在 B 站打开 ↗')
      : (en ? 'View original ↗' : '查看原图 ↗');
    el('external').href = url;
    el('arrows').hidden = kind !== 'image';
    stage.replaceChildren(node);
    if (!modal.open) modal.showModal();
  }

  function imageDetail() {
    const picture = el('screen').cloneNode();
    picture.removeAttribute('id');
    open('image', gallery[active][2], picture, picture.src);
  }

  function select(index) {
    active = (index + gallery.length) % gallery.length;
    const [key, tag, heading, description, alt] = gallery[active];
    const src = 'media/' + key + '.webp';
    el('topic').textContent = heading;
    el('tag').textContent = tag;
    el('description').textContent = description;
    el('counter').textContent = two(active + 1) + '　/　' + two(gallery.length);
    el('screen').src = src;
    el('screen').alt = alt;
    el('zoom').href = src;
    el('zoom').setAttribute('aria-label', (en ? 'Enlarge ' : '放大') + alt);
    choices.forEach(link => {
      if (link.dataset.key === key) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    });
    if (modal.open && modal.dataset.kind === 'image') imageDetail();
  }

  choices.forEach((link, i) => link.addEventListener('click', e => {
    if (!localClick(e)) return;
    e.preventDefault();
    select(i);
  }));
  document.querySelectorAll('[data-dir]').forEach(button => button.addEventListener('click', () => {
    select(active + Number(button.dataset.dir));
  }));
  el('zoom').addEventListener('click', e => {
    if (!canOpen || !localClick(e)) return;
    e.preventDefault();
    imageDetail();
  });
  document.addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (modal.open ? modal.dataset.kind !== 'image' : !e.target.closest('.showcase')) return;
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    select(active + (e.key === 'ArrowLeft' ? -1 : 1));
    if (!modal.open && e.target.closest('.choices')) choices[active].focus({preventScroll:true});
  });
  document.querySelectorAll('a.watch').forEach(link => link.addEventListener('click', e => {
    const page = Number(link.dataset.part);
    const movie = films[page - 1];
    if (!movie || !canOpen || !localClick(e)) return;
    e.preventDefault();
    const frame = document.createElement('iframe');
    frame.title = link.dataset.title || movie[1];
    frame.allowFullscreen = true;
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    const params = new URLSearchParams({
      bvid: 'BV1Ba2WzaEKG', cid: String(movie[0]), page: String(page),
      high_quality: '1', autoplay: '0', danmaku: '0'
    });
    frame.src = 'https://player.bilibili.com/player.html?' + params;
    open('video', frame.title, frame, link.href);
  }));
  el('close').addEventListener('click', () => modal.close());
  modal.addEventListener('click', e => {
    if (e.target !== modal) return;
    const r = modal.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) modal.close();
  });
  modal.addEventListener('close', () => {
    // A queued close event may run after the next preview has already opened.
    if (!modal.open) stage.replaceChildren();
  });

  const clean = s => s.normalize('NFKC').toLowerCase().replace(/[\s-]/g, '');
  const filter = () => {
    const term = clean(el('find').value);
    let total = 0;
    ships.forEach(row => {
      row.hidden = !clean(row.dataset.search).includes(term);
      if (!row.hidden) total++;
    });
    el('total').textContent = total + (en ? (total === 1 ? ' ship' : ' ships') : ' 艘');
    el('no-results').hidden = total > 0;
  };
  el('find').addEventListener('input', filter);
  window.addEventListener('pageshow', filter);
  filter();
  select(0);
})();
