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

  const revealed = await page.evaluate(
    () => [...document.querySelectorAll('.plate-card')].filter((card) => card.classList.contains('is-inview')).length,
  );
  check(revealed > 15, `Tarjetas reveladas tras el scroll (${revealed})`);

  await page.evaluate(() => {
    const grid = document.querySelector('[data-gallery]');
    if (grid) window.scrollTo(0, grid.getBoundingClientRect().top + window.scrollY - 100);
  });
  await page.waitForTimeout(300);
  await page.click('[data-filter="Postres"]');
  await page.waitForTimeout(800);
  const filtered = await page.evaluate(() => ({
    visible: [...document.querySelectorAll('[data-gallery-item]')].filter((card) => !card.hidden).length,
    pressed: document.querySelector('[data-filter="Postres"]')?.getAttribute('aria-pressed'),
    status: document.querySelector('[data-gallery-status]')?.textContent,
  }));
  check(filtered.visible === 5, `Filtro Postres muestra 5 platos (${filtered.visible})`);
  check(filtered.pressed === 'true', 'Filtro activo con aria-pressed');
  check(Boolean(filtered.status?.includes('5')), 'Estado accesible del filtro');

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
  const secondTitle = await page.evaluate(
    () => document.querySelector('[data-lightbox-title]')?.textContent,
  );
  check(secondTitle !== lightbox.title, 'Navegación con flechas en el lightbox');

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
    document.querySelector('#evento').value = 'Boda';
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
