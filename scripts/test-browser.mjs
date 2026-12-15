import { readdirSync, existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright-core';

const siteUrl = process.env.SITE_URL ?? 'http://127.0.0.1:4321/';

function findChromium() {
  if (process.env.CHROME_PATH && existsSync(process.env.CHROME_PATH)) {
    return process.env.CHROME_PATH;
  }

  const cache = join(homedir(), '.cache', 'ms-playwright');
  if (!existsSync(cache)) return undefined;

  const builds = readdirSync(cache)
    .filter((name) => name.startsWith('chromium-'))
    .sort()
    .reverse();

  for (const build of builds) {
    for (const binary of ['chrome-linux64/chrome', 'chrome-linux/chrome']) {
      const candidate = join(cache, build, binary);
      if (existsSync(candidate)) return candidate;
    }
  }

  return undefined;
}

const failures = [];
const notes = [];

function check(condition, message) {
  if (condition) {
    notes.push(`ok   ${message}`);
  } else {
    failures.push(message);
  }
}

const executablePath = findChromium();
const browser = await chromium.launch({
  executablePath,
  args: ['--no-sandbox'],
});

try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const consoleErrors = [];
  page.on('pageerror', (error) => consoleErrors.push(String(error)));
  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push(message.text());
  });

  const response = await page.goto(siteUrl, { waitUntil: 'networkidle' });
  check(response?.status() === 200, `La página responde 200 (${response?.status()})`);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(1500);

  const meta = await page.evaluate(() => ({
    title: document.title,
    description: document.querySelector('meta[name="description"]')?.getAttribute('content'),
    canonical: document.querySelector('link[rel="canonical"]')?.getAttribute('href'),
    h1: document.querySelectorAll('h1').length,
    headings: [...document.querySelectorAll('h1,h2,h3')].map((node) => node.tagName),
    emptyAlts: [...document.querySelectorAll('img')].filter(
      (image) => !image.hasAttribute('alt') && !image.closest('[aria-hidden="true"]'),
    ).length,
    jsonLd: document.querySelector('script[type="application/ld+json"]')?.textContent?.length ?? 0,
  }));

  check(meta.title.length > 20, `Título con largo válido (${meta.title.length} caracteres)`);
  check((meta.description?.length ?? 0) > 80, 'Meta description presente');
  check(Boolean(meta.canonical?.startsWith('https://')), 'Canonical absoluta');
  check(meta.h1 === 1, `Un solo H1 (${meta.h1})`);
  check(meta.emptyAlts === 0, `Imágenes sin alt: ${meta.emptyAlts}`);
  check(meta.jsonLd > 200, 'JSON-LD LocalBusiness presente');

  await page.addStyleTag({ content: 'html{scroll-behavior:auto!important}' });
  const pageHeight = await page.evaluate(() => document.body.scrollHeight);
  for (let y = 0; y < pageHeight; y += 700) {
    await page.evaluate((top) => window.scrollTo(0, top), y);
    await page.waitForTimeout(120);
  }

  const revealed = await page.evaluate(() => ({
    inview: [...document.querySelectorAll('.plate-card.is-inview')].length,
    visible: [...document.querySelectorAll('[data-gallery-item]')].filter((card) => !card.hidden).length,
  }));
  check(
    revealed.visible > 0 && revealed.inview >= revealed.visible,
    `Tarjetas reveladas tras el scroll (${revealed.inview}/${revealed.visible})`,
  );

  await page.evaluate(() => {
    const grid = document.querySelector('[data-gallery]');
    if (grid) window.scrollTo(0, grid.getBoundingClientRect().top + window.scrollY - 100);
  });
  await page.waitForTimeout(300);

  /* Ver más / Ver menos */
  const galleryTotals = await page.evaluate(() => ({
    all: document.querySelectorAll('[data-gallery-item]').length,
    visible: [...document.querySelectorAll('[data-gallery-item]')].filter((card) => !card.hidden).length,
  }));
  check(galleryTotals.visible === 12, `La galería inicia con 12 fotos (${galleryTotals.visible})`);

  await page.click('[data-gallery-load]');
  await page.waitForTimeout(400);
  const afterMore = await page.evaluate(() => ({
    visible: [...document.querySelectorAll('[data-gallery-item]')].filter((card) => !card.hidden).length,
    lessShown: document.querySelector('[data-gallery-less]')?.hidden === false,
  }));
  const moreExpected = Math.min(24, galleryTotals.all);
  check(afterMore.visible === moreExpected, `Ver más muestra ${moreExpected} fotos (${afterMore.visible})`);
  check(afterMore.lessShown, 'Ver menos aparece al cargar más fotos');

  await page.click('[data-gallery-less]');
  /* Espera a que terminen la transición de vista y el scroll suave: el
     top de la sección debe quedar positivo (scroll-margin del header) y
     estable entre muestreos, no en la posición intermedia del colapso. */
  const collapsed = await page
    .waitForFunction(
      () => {
        const section = document.querySelector('#carta');
        if (!section) return false;
        const top = section.getBoundingClientRect().top;
        const stable =
          window.__lessTop !== undefined && Math.abs(top - window.__lessTop) < 2;
        window.__lessTop = top;
        return top > 0 && top < 160 && stable;
      },
      undefined,
      { timeout: 8000, polling: 300 },
    )
    .then(() => true)
    .catch(() => false);
  const afterLess = await page.evaluate(() => ({
    visible: [...document.querySelectorAll('[data-gallery-item]')].filter((card) => !card.hidden).length,
    top: Math.round(document.querySelector('#carta')?.getBoundingClientRect().top ?? -999),
  }));
  check(afterLess.visible === 12, `Ver menos colapsa a 12 fotos (${afterLess.visible})`);
  check(collapsed, `Ver menos vuelve al inicio de la sección (${afterLess.top}px)`);

  await page.click('[data-filter="Postres"]');
  await page.waitForTimeout(800);
  const filtered = await page.evaluate(() => ({
    visible: [...document.querySelectorAll('[data-gallery-item]')].filter((card) => !card.hidden).length,
    expected: Number(document.querySelector('[data-filter="Postres"] .filter-count')?.textContent),
    pressed: document.querySelector('[data-filter="Postres"]')?.getAttribute('aria-pressed'),
    status: document.querySelector('[data-gallery-status]')?.textContent,
  }));
  check(
    filtered.expected > 0 && filtered.visible === filtered.expected,
    `Filtro Postres muestra sus ${filtered.expected} platos (${filtered.visible})`,
  );
  check(filtered.pressed === 'true', 'Filtro activo con aria-pressed');
  check(Boolean(filtered.status?.includes(String(filtered.expected))), 'Estado accesible del filtro');

  await page.click('[data-gallery-item]:not([hidden])');
  await page.waitForTimeout(500);
  const lightbox = await page.evaluate(() => ({
    open: document.querySelector('#lightbox')?.hasAttribute('open'),
    title: document.querySelector('[data-lightbox-title]')?.textContent,
    image: document.querySelector('[data-lightbox-image]')?.getAttribute('src'),
    alt: document.querySelector('[data-lightbox-image]')?.getAttribute('alt'),
  }));
  check(lightbox.open === true, 'Lightbox se abre');
  check(Boolean(lightbox.title), 'Lightbox con título');
  check(Boolean(lightbox.image?.includes('_astro/')), 'Lightbox con imagen optimizada');
  check(Boolean(lightbox.alt), 'Lightbox con texto alternativo');

  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(300);
  const second = await page.evaluate(() => ({
    title: document.querySelector('[data-lightbox-title]')?.textContent,
    image: document.querySelector('[data-lightbox-image]')?.getAttribute('src'),
  }));
  check(second.title !== lightbox.title, 'Navegación con flechas en el lightbox');
  check(Boolean(second.image) && second.image !== lightbox.image, 'El visor cambia a la imagen de la siguiente foto');

  /* La imagen debe estar realmente descargada (no solo tener otro src):
     es la falla que el usuario reportó al pasar a la siguiente foto. */
  const imageReady = await page.evaluate(async () => {
    const img = document.querySelector('[data-lightbox-image]');
    if (!img) return false;
    if (!img.complete || img.naturalWidth === 0) {
      await new Promise((resolve) => {
        const timer = window.setTimeout(resolve, 8000);
        img.addEventListener('load', () => { window.clearTimeout(timer); resolve(null); }, { once: true });
        img.addEventListener('error', () => { window.clearTimeout(timer); resolve(null); }, { once: true });
      });
    }
    return img.complete && img.naturalWidth > 0;
  });
  check(imageReady, 'La imagen del visor queda cargada al pasar a la siguiente');

  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
  const closed = await page.evaluate(
    () => document.querySelector('#lightbox')?.hasAttribute('open') === false,
  );
  check(closed, 'Escape cierra el lightbox');

  const mobile = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
  });
  await mobile.goto(siteUrl, { waitUntil: 'networkidle' });
  await mobile.addStyleTag({ content: 'html{scroll-behavior:auto!important}' });
  await mobile.waitForTimeout(1200);

  const mobileState = await mobile.evaluate(() => ({
    overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    inputs: [...document.querySelectorAll('.contact-form input, .contact-form select, .contact-form textarea')]
      .filter((input) => !document.querySelector(`label[for="${input.id}"]`)).length,
    font: getComputedStyle(document.querySelector('#nombre')).fontSize,
  }));
  check(mobileState.overflow === 0, `Sin scroll horizontal en móvil (${mobileState.overflow}px)`);
  check(mobileState.inputs === 0, 'Todos los campos del formulario tienen etiqueta');
  check(mobileState.font === '16px', 'Campos a 16px en móvil (evita zoom en iOS)');

  await mobile.click('[data-menu-open]');
  await mobile.waitForTimeout(500);
  const menu = await mobile.evaluate(() => ({
    open: document.querySelector('#mobile-menu')?.hasAttribute('open'),
    expanded: document.querySelector('[data-menu-open]')?.getAttribute('aria-expanded'),
  }));
  check(menu.open === true && menu.expanded === 'true', 'Menú móvil accesible');

  await mobile.keyboard.press('Escape');
  await mobile.waitForTimeout(300);
  const menuClosed = await mobile.evaluate(
    () => document.querySelector('#mobile-menu')?.hasAttribute('open') === false,
  );
  check(menuClosed, 'Escape cierra el menú móvil');

  const formUrl = await mobile.evaluate(() => {
    let opened = null;
    window.open = (url) => {
      opened = url;
      return null;
    };
    document.querySelector('#nombre').value = 'Prueba';
    document.querySelector('#telefono').value = '3001234567';
    /* Elige la primera opción real del select: las opciones se editan desde
       Pages CMS y el test no debe depender de una opción fija. */
    const eventSelect = document.querySelector('#evento');
    if (eventSelect) {
      eventSelect.value = [...eventSelect.options].find((option) => option.value)?.value ?? '';
    }
    document.querySelector('#mensaje').value = 'Mensaje de prueba';
    document.querySelector('[data-contact-form]').requestSubmit();
    return opened;
  });
  check(Boolean(formUrl?.startsWith('https://wa.me/573007666642?text=')), 'Formulario arma el enlace de WhatsApp');

  check(consoleErrors.length === 0, `Sin errores de consola (${consoleErrors.length})`);
  if (consoleErrors.length > 0) notes.push(`     ${consoleErrors.join(' | ')}`);
} finally {
  await browser.close();
}

console.log(notes.join('\n'));
if (failures.length > 0) {
  console.error(`\nFallos (${failures.length}):\n- ${failures.join('\n- ')}`);
  process.exit(1);
}
console.log('\nTodas las comprobaciones pasaron.');
