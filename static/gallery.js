(() => {
  const models = document.getElementById('models');
  const viewer = document.getElementById('photoViewer');
  const photo = viewer.querySelector('img');
  const name = viewer.querySelector('.viewer-name');
  const count = viewer.querySelector('.viewer-count');
  const close = viewer.querySelector('.viewer-close');
  const previous = viewer.querySelector('.viewer-prev');
  const next = viewer.querySelector('.viewer-next');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let gallery = [];
  let index = 0;
  let opener;
  let start;

  function showPhoto(position) {
    const direction = Math.sign(position - index);
    index = (position + gallery.length) % gallery.length;
    const thumbnail = gallery[index].querySelector('img');
    photo.alt = thumbnail.alt;
    photo.src = thumbnail.src;
    viewer.style.setProperty('--photo', `url("${thumbnail.src}")`);
    name.textContent = thumbnail.alt;
    count.textContent = gallery.length > 1 ? `${index + 1} / ${gallery.length}` : '';
    if (viewer.hasAttribute('open') && photo.animate && !reduceMotion.matches) {
      photo.animate([
        {transform: `translateX(${direction * 32}px)`, opacity: 0.5},
        {transform: 'translateX(0)', opacity: 1}
      ], {duration: 180, easing: 'ease-out'});
    }
  }

  models.addEventListener('click', event => {
    const button = event.target.closest('.photo-link');
    if (!button) return;
    opener = button;
    gallery = Array.from(models.querySelectorAll('article:not([hidden]) .photo-link'));
    previous.hidden = next.hidden = gallery.length < 2;
    showPhoto(gallery.indexOf(opener));
    document.documentElement.classList.add('viewing-photo');
    if (viewer.showModal) {
      viewer.showModal();
    } else {
      viewer.setAttribute('open', '');
      close.focus({preventScroll: true});
    }
  });

  function restoreCatalogue() {
    document.documentElement.classList.remove('viewing-photo');
    photo.removeAttribute('src');
    viewer.style.removeProperty('--photo');
    start = null;
    opener.focus({preventScroll: true});
  }

  function dismiss() {
    if (viewer.close) {
      viewer.close();
    } else {
      viewer.removeAttribute('open');
      restoreCatalogue();
    }
  }

  close.addEventListener('click', dismiss);
  viewer.addEventListener('close', restoreCatalogue);
  viewer.addEventListener('click', event => {
    if (event.target === viewer) dismiss();
  });
  previous.addEventListener('click', () => showPhoto(index - 1));
  next.addEventListener('click', () => showPhoto(index + 1));
  viewer.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !viewer.close) dismiss();
    if (gallery.length < 2 || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    showPhoto(index + (event.key === 'ArrowLeft' ? -1 : 1));
  });

  // Leave pinch zoom and vertical gestures alone.
  viewer.addEventListener('touchstart', event => {
    start = null;
    if (gallery.length < 2 || event.touches.length !== 1 || event.target.closest('button')) return;
    if (window.visualViewport && window.visualViewport.scale > 1) return;
    const {clientX, clientY} = event.touches[0];
    start = {clientX, clientY};
  }, {passive: true});
  viewer.addEventListener('touchmove', event => {
    if (!start || !event.cancelable) return;
    const current = event.touches[0];
    if (Math.abs(current.clientX - start.clientX) > Math.abs(current.clientY - start.clientY)) {
      event.preventDefault();
    }
  }, {passive: false});
  viewer.addEventListener('touchcancel', () => { start = null; });
  viewer.addEventListener('touchend', event => {
    if (!start) return;
    const end = event.changedTouches[0];
    const dx = end.clientX - start.clientX;
    const dy = end.clientY - start.clientY;
    start = null;
    if (Math.abs(dx) < 40 || Math.abs(dx) <= Math.abs(dy)) return;
    showPhoto(index + (dx < 0 ? 1 : -1));
  }, {passive: true});
})();
