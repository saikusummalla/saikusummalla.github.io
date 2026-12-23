// Small message at the bottom of the page
const say = (() => {
  const t = document.createElement('div');
  t.className = 'toast'; t.setAttribute('role', 'status');
  document.body.append(t);
  let off;
  return (text, link) => {
    t.textContent = text;
    if (link) t.append(link);
    t.classList.add('on');
    clearTimeout(off); off = setTimeout(() => t.classList.remove('on'), 4500);
  };
})();

// Email logo: copies the address, with a link to write straight away
document.querySelectorAll('a[href^="mailto:"]').forEach(a => a.addEventListener('click', e => {
  if (!navigator.clipboard) return;
  e.preventDefault();
  navigator.clipboard.writeText(a.href.slice(7)).then(() => {
    const w = document.createElement('a');
    w.href = a.href; w.textContent = 'Write an email';
    say('Email address copied', w);
  }, () => { location.href = a.href; });
}));

// Share one collection: share menu on phones, copied link on computers
document.querySelectorAll('.share:not(.play)').forEach(b => b.addEventListener('click', async () => {
  const url = document.querySelector('meta[property="og:url"]').content;
  if (navigator.share && matchMedia('(pointer:coarse)').matches) {
    try { await navigator.share({ title: document.title, url }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  try { await navigator.clipboard.writeText(url); say('Link copied'); } catch (e) { say(url); }
}));

// Back to top, on long pages only
{
  const b = document.querySelector('.top');
  const see = () => b.classList.toggle('on', scrollY > innerHeight * 1.5 && document.documentElement.scrollHeight > innerHeight * 3);
  addEventListener('scroll', see, { passive: true });
  b.addEventListener('click', () => { scrollTo({ top: 0 }); document.querySelector('.name a').focus({ preventScroll: true }); });
}

// Photo viewer: a magnifier follows the mouse; on phones pinch, double tap or swipe
{
  const all = [...document.querySelectorAll('.z')];
  if (all.length) {
    const box = document.createElement('dialog');
    box.setAttribute('aria-label', 'Photo viewer');
    box.innerHTML = '<div class="bar"><button type="button" data-go="-1">Previous</button><button type="button" data-go="1">Next</button><button type="button" class="run">Play</button><button type="button" class="shut">Close</button></div><div class="stage"><img alt="" draggable="false"><div class="lens"></div></div><p><b></b><span class="count"></span><span class="tip mouse">Move over the photo to see the fabric up close</span><span class="tip touch">Pinch or double tap to zoom, swipe for the next photo</span></p>';
    document.body.append(box);
    const pic = box.querySelector('img'), stage = box.querySelector('.stage'), lens = box.querySelector('.lens');
    let at = 0, zoom = 1, x = 0, y = 0;
    const draw = () => {
      const mx = stage.clientWidth * (zoom - 1) / 2, my = stage.clientHeight * (zoom - 1) / 2;
      x = Math.max(-mx, Math.min(mx, x)); y = Math.max(-my, Math.min(my, y));
      pic.style.transform = zoom === 1 ? '' : `translate(${x}px,${y}px) scale(${zoom})`;
    };
    const flat = () => { zoom = 1; x = y = 0; draw(); lens.classList.remove('on'); };
    const run = box.querySelector('.run');
    let playing = false, timer, hush, turn = 0, lock;
    const wake = () => { box.classList.remove('quiet'); clearTimeout(hush); if (playing) hush = setTimeout(() => box.classList.add('quiet'), 2200); };
    const wait = () => { clearTimeout(timer); if (playing) timer = setTimeout(() => show(at + 1), 4000); };
    const play = yes => {
      playing = yes; run.textContent = yes ? 'Pause' : 'Play';
      box.classList.toggle('playing', yes); lens.classList.remove('on');
      if (yes) navigator.wakeLock?.request('screen').then(l => { playing ? lock = l : l.release(); }, () => {});
      else { lock?.release(); lock = null; }
      wait(); wake();
    };
    const show = async n => {
      const mine = ++turn; clearTimeout(timer);
      at = (n + all.length) % all.length;
      if (playing) { pic.classList.add('fade'); await new Promise(r => setTimeout(r, 350)); if (mine !== turn) return; }
      flat();
      const from = all[at].querySelector('img');
      pic.src = from.dataset.full; pic.alt = from.alt;
      lens.style.backgroundImage = `url("${pic.src}")`;
      box.querySelector('b').textContent = all[at].dataset.cap || '';
      box.querySelector('.count').textContent = `${at + 1} of ${all.length}`;
      new Image().src = all[(at + 1) % all.length].querySelector('img').dataset.full;
      await pic.decode().catch(() => {});
      if (mine === turn) { pic.classList.remove('fade'); wait(); }
    };
    all.forEach((b, n) => {
      b.setAttribute('aria-label', 'Enlarge photo: ' + b.querySelector('img').alt);
      b.addEventListener('click', () => { box.showModal(); show(n); });
    });
    box.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (b) b.dataset.go ? show(at + Number(b.dataset.go)) : b === run ? play(!playing) : box.close();
    });
    box.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight') show(at + 1);
      if (e.key === 'ArrowLeft') show(at - 1);
    });
    box.addEventListener('pointermove', wake);
    box.addEventListener('pointerdown', wake);
    box.addEventListener('keydown', e => {
      wake();
      if (e.key === ' ' && !e.target.closest('button')) { e.preventDefault(); play(!playing); }
    });
    box.addEventListener('close', () => {
      play(false); turn++; pic.classList.remove('fade'); all[at].focus();
      if (document.fullscreenElement) document.exitFullscreen();
    });

    // slideshow, full screen where the browser allows it
    const go = document.querySelector('.play');
    if (go) go.addEventListener('click', async () => {
      try { await document.documentElement.requestFullscreen(); } catch (e) {}
      box.showModal(); run.focus(); await show(0); play(true);
    });
    document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && box.open && playing) box.close(); });

    // magnifier
    const glass = e => {
      const s = stage.getBoundingClientRect(), nw = pic.naturalWidth, nh = pic.naturalHeight;
      if (!nw || playing) return;
      const k = Math.min(s.width / nw, s.height / nh), w = nw * k, h = nh * k;
      const px = e.clientX - s.left - (s.width - w) / 2, py = e.clientY - s.top - (s.height - h) / 2;
      const inside = px >= 0 && py >= 0 && px <= w && py <= h;
      lens.classList.toggle('on', inside);
      if (!inside) return;
      const m = Math.max(2, Math.min(3.5, 1 / k)), r = lens.offsetWidth / 2;
      lens.style.transform = `translate(${e.clientX - s.left - r}px,${e.clientY - s.top - r}px)`;
      lens.style.backgroundSize = `${w * m}px ${h * m}px`;
      lens.style.backgroundPosition = `${r - px * m}px ${r - py * m}px`;
    };
    stage.addEventListener('pointerleave', () => lens.classList.remove('on'));

    // fingers
    const on = new Map();
    let start = null, tapped = 0;
    const gap = () => { const [a, b] = [...on.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
    const begin = () => { const p = [...on.values()][0]; start = p && { px: p.x, py: p.y, x, y, zoom, gap: on.size > 1 ? gap() : 0, many: on.size > 1 || (start && start.many) }; };
    stage.addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse') return;
      if (!on.size) start = null;
      stage.setPointerCapture(e.pointerId);
      on.set(e.pointerId, { x: e.clientX, y: e.clientY }); begin();
    });
    stage.addEventListener('pointermove', e => {
      if (e.pointerType === 'mouse') return glass(e);
      if (!on.has(e.pointerId)) return;
      on.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (on.size > 1 && playing) play(false);
      if (on.size > 1) zoom = Math.max(1, Math.min(5, start.zoom * gap() / start.gap));
      else if (zoom > 1) { x = start.x + e.clientX - start.px; y = start.y + e.clientY - start.py; }
      else if (!start.many) { pic.style.transform = `translateX(${e.clientX - start.px}px)`; return; }
      draw();
    });
    const lift = e => {
      if (!on.delete(e.pointerId)) return;
      if (on.size) return begin();
      const dx = e.clientX - start.px, dy = e.clientY - start.py, still = Math.hypot(dx, dy) < 10;
      if (e.type === 'pointerup' && !start.many) {
        if (still) {
          if (e.timeStamp - tapped < 320) {
            tapped = 0;
            if (zoom > 1) return flat();
            if (playing) play(false);
            const s = stage.getBoundingClientRect();
            zoom = 2.5; x = (s.left + s.width / 2 - e.clientX) * 1.5; y = (s.top + s.height / 2 - e.clientY) * 1.5;
          } else tapped = e.timeStamp;
        } else if (zoom === 1 && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) return show(at + (dx < 0 ? 1 : -1));
      }
      draw();
    };
    stage.addEventListener('pointerup', lift);
    stage.addEventListener('pointercancel', lift);
  }
}
