import type { ImageMetadata } from 'astro';
import homeJson from '../content/home.json';
import portfolioJson from '../content/portfolio.json';
import siteJson from '../content/site.json';

export const site = siteJson;
export const home = homeJson;

export type Dish = {
  title: string;
  category: string;
  description: string;
  image: ImageMetadata;
  alt: string;
};

/**
 * Every image inside src/assets/portfolio is available without touching code.
 * Images uploaded from Pages CMS land in the same folder.
 */
const imageModules = import.meta.glob('../assets/portfolio/*.{jpg,jpeg,png,webp,avif}', {
  eager: true,
  import: 'default',
}) as Record<string, ImageMetadata>;

const imagesByName = new Map<string, ImageMetadata>();
for (const [path, image] of Object.entries(imageModules)) {
  const name = path.split('/').pop();
  if (!name) continue;
  imagesByName.set(name, image);
  imagesByName.set(name.toLowerCase(), image);
}

function resolveDishImage(value: string, title: string): ImageMetadata {
  const fileName = decodeURIComponent(value.split('/').pop() ?? '').trim();
  const image =
    imagesByName.get(fileName) ?? imagesByName.get(fileName.toLowerCase()) ?? undefined;

  if (!image) {
    throw new Error(
      `[La carta] No se encontró la imagen "${value || '(vacía)'}" del plato "${title}". ` +
        'Revisa que la foto exista en src/assets/portfolio.',
    );
  }

  return image;
}

const configuredCategories = Array.isArray(portfolioJson.categories)
  ? portfolioJson.categories.map((category) => String(category).trim()).filter(Boolean)
  : [];

export const dishes: Dish[] = portfolioJson.dishes.map((dish) => {
  const title = String(dish.title ?? '').trim();
  const rawCategory = String(dish.category ?? '').trim();

  if (!title) {
    throw new Error('[La carta] Hay un plato sin título. Completa el campo "Título".');
  }

  if (!rawCategory) {
    throw new Error(`[La carta] El plato "${title}" no tiene categoría.`);
  }

  const category =
    configuredCategories.find(
      (configured) => configured.toLocaleLowerCase('es') === rawCategory.toLocaleLowerCase('es'),
    ) ?? rawCategory;

  return {
    title,
    category,
    description: String(dish.description ?? '').trim(),
    image: resolveDishImage(String(dish.image ?? ''), title),
    alt: String(dish.alt ?? '').trim() || title,
  };
});

const usedCategories = [...new Set(dishes.map((dish) => dish.category))];

/** Configured order first; any brand new category is appended automatically. */
export const categories = [
  ...configuredCategories.filter(
    (category, index) =>
      usedCategories.includes(category) && configuredCategories.indexOf(category) === index,
  ),
  ...usedCategories.filter((category) => !configuredCategories.includes(category)),
];

export const categoryCounts: Record<string, number> = Object.fromEntries(
  categories.map((category) => [
    category,
    dishes.filter((dish) => dish.category === category).length,
  ]),
);
