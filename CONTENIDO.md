# Cómo editar el contenido de la web

La web está preparada para editar textos, platos y fotos sin tocar código, usando
**Pages CMS** (gratis). La configuración ya está en el repositorio; solo falta
publicarla en GitHub para poder entrar al panel.

## 1. Activación (una sola vez)

Estos cambios todavía están en tu computador, sin commit. Cuando decidas publicarlos:

1. Haz commit y sube los cambios a la rama `main`.
2. Espera 1–2 minutos a que GitHub Actions publique la web.
3. Entra a <https://app.pagescms.org/> e inicia sesión con tu cuenta de GitHub.
4. Autoriza el acceso y elige el repositorio `LeNuitCatering` (rama `main`).

En el menú lateral verás:

- **Datos generales:** marca, Google/redes, contacto, WhatsApp, Instagram, TikTok, menú y textos de accesibilidad.
- **Página de inicio:** portada, Sobre Luna, textos de La carta, Experiencias, Cómo trabajamos, Contacto/formulario y pie de página.
- **La carta (platos y fotos):** lista de platos y orden de las categorías.
- **Fotos de la carta:** biblioteca de imágenes de los platos.

## 2. Uso diario

1. Entra a Pages CMS, abre la sección que quieras cambiar.
2. Edita el texto o abre un plato. Los campos con `*` son obligatorios.
3. Pulsa guardar. Pages CMS crea un commit en tu repositorio y GitHub publica el cambio en 1–2 minutos.
4. La página pública no tiene botón de edición: solo puedes editar tú (o quien invites desde Pages CMS).

### Agregar un plato o una foto de evento

1. Ve a **La carta (platos y fotos)** → **Platos**.
2. Pulsa el botón de agregar elemento.
3. Escribe el **Título**, la **Categoría**, la **Descripción**, sube la **Foto** y escribe la **Descripción de la foto** (texto alternativo).
4. Guarda.

- Puedes reordenar, quitar o agregar platos libremente; la galería y el contador se recalculan solos.
- Si escribes una categoría nueva (por ejemplo `Bodas`), el filtro aparece automáticamente.
- La foto debe ser `jpg`, `jpeg`, `png`, `webp` o `avif` y pesar menos de 8 MB. Pages CMS le pone un nombre seguro y Astro la optimiza.
- Si dejas vacío el texto alternativo, se usa el título del plato.

### Textos que se adaptan

- Los títulos aceptan saltos de línea con Enter (por ejemplo, para separar dos líneas de un título grande).
- Si un título, párrafo o descripción es más largo, el diseño crece y acomoda el texto; no se corta ni genera scroll horizontal.
- Los párrafos de **Sobre Luna**, los servicios, las etapas y las opciones del formulario se pueden agregar, quitar o reordenar.
- Si quitas todos los servicios o todas las etapas, su bloque se oculta y el resto se acomoda a una columna.
- Si quitas todos los platos, la carta muestra un mensaje editable.
- En el menú de navegación conviene mantener textos cortos para que quepan en el encabezado.

## 3. Lo que todavía requiere código

- Crear una sección nueva con un diseño distinto.
- Cambiar la foto de Sobre Luna o la portada/video del inicio.
- Cambiar colores, tipografías o el diseño en general.
- Cambiar el orden de las secciones de la página.

## 4. Si algo falla

- Si falta un título, una categoría o una foto, la publicación se detiene y **la versión anterior de la web sigue en línea**.
- Revisa el campo indicado en la sección de errores de GitHub Actions o pregúntame.
- Todos los cambios quedan en el historial de Git; se pueden revertir.

## 5. Archivos importantes

| Archivo | Qué contiene |
|---|---|
| `.pages.yml` | Formularios y biblioteca de imágenes de Pages CMS |
| `src/content/site.json` | Marca, contacto, redes, menú y textos de accesibilidad |
| `src/content/home.json` | Textos de todas las secciones de la página |
| `src/content/portfolio.json` | Platos, categorías y fotos de la carta |
| `src/assets/portfolio/` | Fotos originales de los platos |
| `src/lib/content.ts` | Carga y valida el contenido; asigna las fotos |
| `src/components/` | Diseño de cada sección |
| `src/styles/global.css` | Estilos generales |
