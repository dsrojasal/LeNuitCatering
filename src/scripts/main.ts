import { layoutGallery } from '../data/gallery-layout';

type ViewTransitionDocument = Document & {
  startViewTransition?: (callback: () => void) => { finished: Promise<void> };
};

declare global {
  interface Window {
    __lnReady?: boolean;
  }
}

window.__lnReady = true;

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function qs<T extends Element>(selector: string, parent: ParentNode = document): T | null {
  return parent.querySelector<T>(selector);
}

function qsa<T extends Element>(selector: string, parent: ParentNode = document): T[] {
  return Array.from(parent.querySelectorAll<T>(selector));
}

/* Header state */
const header = qs<HTMLElement>('#site-header');
const sentinel = qs<HTMLElement>('#top-sentinel');

if (header && sentinel && 'IntersectionObserver' in window) {
  const headerObserver = new IntersectionObserver(
    ([entry]) => {
      header.classList.toggle('is-scrolled', !entry.isIntersecting);
    },
    { rootMargin: '-1px 0px 0px 0px' },
  );

  headerObserver.observe(sentinel);
}

/* Mobile menu */
const mobileMenu = qs<HTMLDialogElement>('#mobile-menu');
const menuOpenButtons = qsa<HTMLButtonElement>('[data-menu-open]');
let menuTrigger: HTMLButtonElement | null = null;

function openMenu(trigger: HTMLButtonElement) {
  if (!mobileMenu) return;
  menuTrigger = trigger;
  trigger.setAttribute('aria-expanded', 'true');
  mobileMenu.showModal();
}

function closeMenu() {
  if (!mobileMenu?.open) return;
  mobileMenu.close();
}

menuOpenButtons.forEach((button) => {
  button.addEventListener('click', () => openMenu(button));
});

qsa<HTMLElement>('[data-menu-close]', mobileMenu ?? document).forEach((element) => {
  element.addEventListener('click', () => {
    closeMenu();
  });
});

mobileMenu?.addEventListener('click', (event) => {
  if (event.target === mobileMenu) closeMenu();
});

mobileMenu?.addEventListener('close', () => {
  menuOpenButtons.forEach((button) => button.setAttribute('aria-expanded', 'false'));
  menuTrigger?.focus();
});

/* Reveal sections and gallery cards */
const revealNodes = qsa<HTMLElement>('[data-reveal]');

if (revealNodes.length > 0) {
  if ('IntersectionObserver' in window && !reduceMotion) {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-inview');
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.05, rootMargin: '0px 0px -4% 0px' },
    );

    revealNodes.forEach((node) => revealObserver.observe(node));
  } else {
    revealNodes.forEach((node) => node.classList.add('is-inview'));
  }
}

/* Gallery filtering + progressive loading */
const gallery = qs<HTMLElement>('[data-gallery]');
const galleryItems = qsa<HTMLButtonElement>('[data-gallery-item]', gallery ?? document);
const filterButtons = qsa<HTMLButtonElement>('[data-filter]');
const galleryStatus = qs<HTMLElement>('[data-gallery-status]');
const galleryMore = qs<HTMLElement>('[data-gallery-more]');
const galleryLoadButton = qs<HTMLButtonElement>('[data-gallery-load]');
const galleryLessButton = qs<HTMLButtonElement>('[data-gallery-less]');
const GALLERY_PAGE_SIZE = 12;
let activeFilter = 'all';
let loadedCount = GALLERY_PAGE_SIZE;

function filteredGalleryItems(): HTMLButtonElement[] {
  return galleryItems.filter(
    (item) => activeFilter === 'all' || item.dataset.category === activeFilter,
  );
}

function visibleGalleryItems(): HTMLButtonElement[] {
  return galleryItems.filter((item) => !item.hidden);
}

function applyGalleryLayout(items: HTMLButtonElement[]) {
  const layouts = layoutGallery(items.length);

  items.forEach((item, index) => {
    const layout = layouts[index];
    if (!layout) return;
    item.style.setProperty('--span', String(layout.span));
    item.style.setProperty('--ratio', String(layout.ratio));
  });
}

function updateGalleryControls() {
  const total = filteredGalleryItems().length;
  const hasMore = loadedCount < total;
  const canCollapse = loadedCount > GALLERY_PAGE_SIZE;

  if (galleryMore) galleryMore.hidden = !hasMore && !canCollapse;
  if (galleryLoadButton) galleryLoadButton.hidden = !hasMore;
  if (galleryLessButton) galleryLessButton.hidden = !canCollapse;
}

function applyGalleryVisibility() {
  const items = filteredGalleryItems();
  const shown = new Set(items.slice(0, loadedCount));

  /* Se recorre la lista completa para ocultar tanto las fotos fuera del filtro
     como las que aún no se han cargado. */
  galleryItems.forEach((item) => {
    item.hidden = !shown.has(item);
  });

  applyGalleryLayout(visibleGalleryItems());
  updateGalleryControls();

  if (galleryStatus) {
    const label = activeFilter === 'all' ? 'Todo' : activeFilter;
    galleryStatus.textContent = `${items.length} platos en ${label.toLowerCase()}.`;
  }
}

function setGalleryFilter(filter: string) {
  activeFilter = filter;
  loadedCount = GALLERY_PAGE_SIZE;

  filterButtons.forEach((button) => {
    const isActive = button.dataset.filter === filter;
    button.setAttribute('aria-pressed', String(isActive));
  });

  applyGalleryVisibility();
}

filterButtons.forEach((button) => {
  button.addEventListener('click', () => {
    const filter = button.dataset.filter ?? 'all';
    if (filter === activeFilter) return;

    const update = () => setGalleryFilter(filter);
    const viewDocument = document as ViewTransitionDocument;

    if (viewDocument.startViewTransition && !reduceMotion) {
      viewDocument.startViewTransition(update);
    } else {
      update();
    }
  });
});

galleryLoadButton?.addEventListener('click', () => {
  loadedCount = Math.min(loadedCount + GALLERY_PAGE_SIZE, filteredGalleryItems().length);
  applyGalleryVisibility();
});

galleryLessButton?.addEventListener('click', () => {
  loadedCount = GALLERY_PAGE_SIZE;

  const scrollToPortfolio = () => {
    qs<HTMLElement>('#carta')?.scrollIntoView({
      behavior: reduceMotion ? 'auto' : 'smooth',
      block: 'start',
    });
  };

  /* El colapso se desvanece con una transición de vista (igual que los
     filtros) y la subida suave ocurre al terminar, no durante: así el
     «Ver menos» deja de sentirse brusco. */
  const viewDocument = document as ViewTransitionDocument;
  if (viewDocument.startViewTransition && !reduceMotion) {
    const transition = viewDocument.startViewTransition(applyGalleryVisibility);
    transition.finished.finally(scrollToPortfolio).catch(() => undefined);
  } else {
    applyGalleryVisibility();
    scrollToPortfolio();
  }
});

/* Lightbox */
const lightbox = qs<HTMLDialogElement>('#lightbox');
const lightboxImage = qs<HTMLImageElement>('[data-lightbox-image]');
const lightboxCount = qs<HTMLElement>('[data-lightbox-count]');
const lightboxCategory = qs<HTMLElement>('[data-lightbox-category]');
const lightboxTitle = qs<HTMLElement>('[data-lightbox-title]');
const lightboxDescription = qs<HTMLElement>('[data-lightbox-description]');
const lightboxPrev = qs<HTMLButtonElement>('[data-lightbox-prev]');
const lightboxNext = qs<HTMLButtonElement>('[data-lightbox-next]');
const lightboxClose = qs<HTMLButtonElement>('[data-lightbox-close]');
const lightboxFigure = qs<HTMLElement>('.lightbox-figure');

if (lightboxImage) {
  const clearLightboxLoading = () => lightboxFigure?.classList.remove('is-loading');
  lightboxImage.addEventListener('load', clearLightboxLoading);
  lightboxImage.addEventListener('error', clearLightboxLoading);
}

let activeCards: HTMLButtonElement[] = [];
let activeIndex = 0;
let lightboxTrigger: HTMLButtonElement | null = null;

function bestImageSource(card: HTMLButtonElement): string | null {
  const image = qs<HTMLImageElement>('img', card);
  if (!image) return null;

  const avif = qs<HTMLSourceElement>('source[type="image/avif"]', card);
  const srcset = avif?.getAttribute('srcset') ?? '';
  const lastCandidate = srcset
    .split(',')
    .map((candidate) => candidate.trim())
    .filter(Boolean)
    .pop();
  const largest = lastCandidate?.split(/\s+/)[0];

  return largest ?? image.currentSrc ?? image.src;
}

/* Precarga acotada: en segundo plano se descargan la foto anterior y las
   PRELOAD_AHEAD siguientes en la dirección del recorrido, nunca la galería
   completa. Al pulsar «siguiente», la imagen ya suele estar en la caché y
   aparece al instante; cada URL se precarga una sola vez. */
const PRELOAD_AHEAD = 5;
const preloadedSources = new Set<string>();

function preloadLightboxSource(card: HTMLButtonElement | null | undefined) {
  if (!card) return;

  const url = bestImageSource(card);
  if (!url || preloadedSources.has(url)) return;

  preloadedSources.add(url);
  const loader = new Image();
  loader.decoding = 'async';
  /* Prioridad baja: la precarga nunca compite con la foto que se está
     viendo en el visor en ese momento. */
  loader.fetchPriority = 'low';
  loader.src = url;
}

function preloadNeighborhood(direction: 1 | -1 = 1) {
  const total = activeCards.length;
  if (total === 0) return;

  const at = (offset: number) => activeCards[(activeIndex + offset + total * 4) % total];

  /* La anterior, por si el usuario vuelve atrás. */
  preloadLightboxSource(at(-1));

  /* El visor va siempre varios pasos por delante: «siguiente» casi nunca
     tiene que esperar una descarga. */
  for (let step = 1; step <= PRELOAD_AHEAD; step += 1) {
    preloadLightboxSource(at(direction * step));
  }
}

function updateLightbox(card: HTMLButtonElement, index: number) {
  const image = qs<HTMLImageElement>('img', card);
  const source = bestImageSource(card);
  if (!image || !lightboxImage || !source) return;

  lightboxImage.removeAttribute('srcset');
  lightboxImage.removeAttribute('sizes');

  /* El spinner solo aparece cuando la foto va a cambiar de verdad; si la
     imagen ya está cargada no parpadea. */
  const sameSource = lightboxImage.getAttribute('src') === source;
  lightboxFigure?.classList.toggle('is-loading', !sameSource);
  lightboxImage.src = source;
  lightboxImage.alt = card.dataset.alt ?? image.alt;
  lightboxImage.width = image.width || 1200;
  lightboxImage.height = image.height || 1600;

  if (lightboxCount) {
    lightboxCount.textContent = `${String(index + 1).padStart(2, '0')} / ${String(
      activeCards.length,
    ).padStart(2, '0')}`;
  }

  if (lightboxCategory) {
    lightboxCategory.textContent = card.dataset.category ?? '';
    lightboxCategory.hidden = !lightboxCategory.textContent;
  }
  if (lightboxTitle) lightboxTitle.textContent = card.dataset.title ?? '';
  if (lightboxDescription) {
    lightboxDescription.textContent = card.dataset.description ?? '';
    lightboxDescription.hidden = !lightboxDescription.textContent;
  }
}

function showLightbox(card: HTMLButtonElement) {
  if (!lightbox) return;

  /* Todas las fotos del filtro activo, aunque la galería aún no las haya cargado:
     el visor las va cargando solo al llegar a ellas. */
  activeCards = filteredGalleryItems();
  activeIndex = Math.max(0, activeCards.indexOf(card));
  lightboxTrigger = card;

  updateLightbox(card, activeIndex);
  preloadNeighborhood();
  lightbox.showModal();
}

function stepLightbox(direction: 1 | -1) {
  if (!lightbox?.open || activeCards.length === 0) return;

  let nextIndex = activeIndex + direction;

  if (nextIndex >= activeCards.length) nextIndex = 0;
  if (nextIndex < 0) nextIndex = activeCards.length - 1;

  /* Si la foto todavía no está cargada en la galería, carga más para poder verla. */
  if (nextIndex >= loadedCount) {
    loadedCount = Math.min(activeCards.length, nextIndex + GALLERY_PAGE_SIZE);
    applyGalleryVisibility();
  }

  activeIndex = nextIndex;
  const nextCard = activeCards[activeIndex];
  if (!nextCard) return;

  updateLightbox(nextCard, activeIndex);
  preloadNeighborhood(direction);
}

galleryItems.forEach((card) => {
  card.addEventListener('click', () => showLightbox(card));
});

lightboxPrev?.addEventListener('click', () => stepLightbox(-1));
lightboxNext?.addEventListener('click', () => stepLightbox(1));
lightboxClose?.addEventListener('click', () => lightbox?.close());

lightbox?.addEventListener('click', (event) => {
  if (event.target === lightbox) lightbox.close();
});

lightbox?.addEventListener('keydown', (event) => {
  if (event.key === 'ArrowLeft') {
    event.preventDefault();
    stepLightbox(-1);
  }

  if (event.key === 'ArrowRight') {
    event.preventDefault();
    stepLightbox(1);
  }
});

/* Swipe para pasar de foto en el celular */
let swipeStartX = 0;
let swipeStartY = 0;

lightbox?.addEventListener(
  'touchstart',
  (event) => {
    const touch = event.touches[0];
    if (!touch) return;
    swipeStartX = touch.clientX;
    swipeStartY = touch.clientY;
  },
  { passive: true },
);

lightbox?.addEventListener(
  'touchend',
  (event) => {
    const touch = event.changedTouches[0];
    if (!touch) return;

    const deltaX = touch.clientX - swipeStartX;
    const deltaY = touch.clientY - swipeStartY;

    if (Math.abs(deltaX) > 48 && Math.abs(deltaX) > Math.abs(deltaY) * 1.4) {
      stepLightbox(deltaX < 0 ? 1 : -1);
    }
  },
  { passive: true },
);

lightbox?.addEventListener('close', () => {
  lightboxTrigger?.focus();
  lightboxFigure?.classList.remove('is-loading');
  if (lightboxImage) {
    lightboxImage.removeAttribute('srcset');
    lightboxImage.src = 'data:image/gif;base64,R0lGODlhAQABAAAAACw=';
    lightboxImage.alt = '';
  }
});

/* Contact form */
const contactForm = qs<HTMLFormElement>('[data-contact-form]');
const formStatus = qs<HTMLElement>('[data-form-status]');
const dateField = qs<HTMLInputElement>('#fecha');

if (dateField) {
  const today = new Date();
  const localDate = new Date(today.getTime() - today.getTimezoneOffset() * 60_000)
    .toISOString()
    .split('T')[0];
  if (localDate) dateField.min = localDate;
}

contactForm?.addEventListener('submit', (event) => {
  event.preventDefault();

  const formData = new FormData(contactForm);
  const value = (name: string) => String(formData.get(name) ?? '').trim();

  const name = value('nombre');
  const phone = value('telefono');
  const eventType = value('evento');
  const date = value('fecha');
  const guests = value('invitados');
  const place = value('lugar');
  const message = value('mensaje');

  const lines = [
    'Hola, quiero cotizar un evento con La Nuit Catering.',
    '',
    `Nombre: ${name}`,
    `Teléfono: ${phone}`,
    `Tipo de evento: ${eventType}`,
  ];

  if (date) lines.push(`Fecha aproximada: ${date}`);
  if (guests) lines.push(`Invitados: ${guests}`);
  if (place) lines.push(`Lugar: ${place}`);
  if (message) lines.push('', `Cuéntanos: ${message}`);

  const whatsappBase =
    contactForm.dataset.whatsapp?.split('?')[0] || 'https://wa.me/573007666642';
  const whatsappUrl = `${whatsappBase}?text=${encodeURIComponent(lines.join('\n'))}`;
  const opened = window.open(whatsappUrl, '_blank', 'noopener,noreferrer');

  if (formStatus) {
    formStatus.textContent = opened
      ? 'Abriendo WhatsApp con tu mensaje.'
      : 'No pudimos abrir WhatsApp automáticamente. Usa el enlace directo que aparece abajo.';
  }
});

/* Filter status initial */
setGalleryFilter(activeFilter);

/* Hero background video */
const hero = qs<HTMLElement>('[data-hero]');
const heroVideo = qs<HTMLVideoElement>('[data-hero-video]');
const heroVideoToggle = qs<HTMLButtonElement>('[data-hero-video-toggle]');

if (hero && heroVideo && heroVideoToggle) {
  const network = (
    navigator as Navigator & {
      connection?: { saveData?: boolean; effectiveType?: string };
    }
  ).connection;
  const slowNetwork =
    Boolean(network?.saveData) ||
    network?.effectiveType === 'slow-2g' ||
    network?.effectiveType === '2g';
  const canLoadVideo = !reduceMotion && !slowNetwork;
  let userPaused = false;
  let loaded = false;

  const pauseLabel = heroVideoToggle.dataset.pauseLabel || 'Pausar video de fondo';
  const playLabel = heroVideoToggle.dataset.playLabel || 'Reproducir video de fondo';

  const setToggleState = (paused: boolean) => {
    heroVideoToggle.dataset.paused = String(paused);
    heroVideoToggle.setAttribute('aria-label', paused ? playLabel : pauseLabel);
  };

  const playVideo = () => {
    const attempt = heroVideo.play();
    if (attempt) {
      attempt.catch(() => setToggleState(true));
    }
  };

  const loadVideo = () => {
    if (loaded) return;
    loaded = true;

    const base = window.matchMedia('(min-width: 900px)').matches
      ? '/videos/hero-1440'
      : '/videos/hero-mobile';

    for (const item of [
      { src: `${base}.webm`, type: 'video/webm' },
      { src: `${base}.mp4`, type: 'video/mp4' },
    ]) {
      const source = document.createElement('source');
      source.src = item.src;
      source.type = item.type;
      heroVideo.append(source);
    }

    heroVideo.addEventListener(
      'canplay',
      () => {
        hero.classList.add('has-video');
        heroVideoToggle.hidden = false;
        setToggleState(false);
        playVideo();
      },
      { once: true },
    );

    heroVideo.addEventListener('error', () => {
      heroVideoToggle.hidden = true;
    });

    heroVideo.load();
  };

  heroVideo.addEventListener('play', () => {
    hero.classList.add('has-video');
    setToggleState(false);
  });

  heroVideo.addEventListener('pause', () => setToggleState(true));

  heroVideoToggle.addEventListener('click', () => {
    if (heroVideo.paused) {
      userPaused = false;
      playVideo();
    } else {
      userPaused = true;
      heroVideo.pause();
    }
  });

  if (!canLoadVideo) {
    heroVideoToggle.hidden = true;
  } else {
    window.addEventListener(
      'load',
      () => {
        const requestIdle = (
          window as Window & {
            requestIdleCallback?: (callback: () => void, options?: { timeout: number }) => number;
          }
        ).requestIdleCallback;

        if (requestIdle) {
          requestIdle(loadVideo, { timeout: 2500 });
        } else {
          setTimeout(loadVideo, 1000);
        }
      },
      { once: true },
    );
  }

  if ('IntersectionObserver' in window) {
    const heroObserver = new IntersectionObserver(
      ([entry]) => {
        if (!loaded) return;
        if (!entry.isIntersecting) {
          heroVideo.pause();
        } else if (!userPaused && !document.hidden) {
          playVideo();
        }
      },
      { threshold: 0.12 },
    );

    heroObserver.observe(hero);
  }

  document.addEventListener('visibilitychange', () => {
    if (!loaded) return;
    if (document.hidden) {
      heroVideo.pause();
    } else if (!userPaused) {
      playVideo();
    }
  });
}
