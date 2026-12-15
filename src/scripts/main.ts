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

/* Gallery filtering */
const gallery = qs<HTMLElement>('[data-gallery]');
const galleryItems = qsa<HTMLButtonElement>('[data-gallery-item]', gallery ?? document);
const filterButtons = qsa<HTMLButtonElement>('[data-filter]');
const galleryStatus = qs<HTMLElement>('[data-gallery-status]');
let activeFilter = 'all';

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

function setGalleryFilter(filter: string) {
  activeFilter = filter;

  filterButtons.forEach((button) => {
    const isActive = button.dataset.filter === filter;
    button.setAttribute('aria-pressed', String(isActive));
  });

  galleryItems.forEach((item) => {
    item.hidden = filter !== 'all' && item.dataset.category !== filter;
  });

  const currentItems = visibleGalleryItems();
  const label = filter === 'all' ? 'Todo' : filter;

  applyGalleryLayout(currentItems);

  if (galleryStatus) {
    galleryStatus.textContent = `${currentItems.length} platos en ${label.toLowerCase()}.`;
  }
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

function updateLightbox(card: HTMLButtonElement, index: number) {
  const image = qs<HTMLImageElement>('img', card);
  const source = bestImageSource(card);
  if (!image || !lightboxImage || !source) return;

  lightboxImage.removeAttribute('srcset');
  lightboxImage.removeAttribute('sizes');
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

  activeCards = visibleGalleryItems();
  activeIndex = Math.max(0, activeCards.indexOf(card));
  lightboxTrigger = card;

  updateLightbox(card, activeIndex);
  lightbox.showModal();
}

function stepLightbox(direction: 1 | -1) {
  if (!lightbox?.open || activeCards.length === 0) return;

  activeIndex = (activeIndex + direction + activeCards.length) % activeCards.length;
  const nextCard = activeCards[activeIndex];
  if (!nextCard) return;

  updateLightbox(nextCard, activeIndex);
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

lightbox?.addEventListener('close', () => {
  lightboxTrigger?.focus();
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
