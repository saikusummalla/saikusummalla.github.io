// Homepage header turns solid once the first photo scrolls away.
{
  const head = document.querySelector('.home .head');
  if (head) {
    const set = () => head.classList.toggle('solid', scrollY > innerHeight - 90);
    addEventListener('scroll', set, { passive: true });
    set();
  }
}
// Photo viewer: click a photo to enlarge it. Arrow keys move, Escape closes.
{
  const all = [...document.querySelectorAll('.z')];
  if (all.length) {
    const box = document.createElement('dialog');
    box.setAttribute('aria-label', 'Photo viewer');
    box.innerHTML = '<div class="bar"><button type="button" data-go="-1">Previous</button><button type="button" data-go="1">Next</button><button type="button">Close</button></div><img alt=""><p></p>';
    document.body.append(box);
    let at = 0;
    const show = n => {
      at = (n + all.length) % all.length;
      const from = all[at].querySelector('img'), to = box.querySelector('img');
      to.src = from.dataset.full; to.alt = from.alt;
      box.querySelector('p').textContent = all[at].dataset.cap || '';
    };
    all.forEach((b, n) => {
      b.setAttribute('aria-label', 'Enlarge photo: ' + b.querySelector('img').alt);
      b.addEventListener('click', () => { show(n); box.showModal(); });
    });
    box.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (b) b.dataset.go ? show(at + Number(b.dataset.go)) : box.close();
    });
    box.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight') show(at + 1);
      if (e.key === 'ArrowLeft') show(at - 1);
    });
    box.addEventListener('close', () => all[at].focus());
  }
}
