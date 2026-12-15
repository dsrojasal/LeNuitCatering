import type { ImageMetadata } from "astro";

import img1 from "../assets/portfolio/img1.jpg";
import img2 from "../assets/portfolio/img2.jpg";
import img3 from "../assets/portfolio/img3.jpg";
import img4 from "../assets/portfolio/img4.jpg";
import img5 from "../assets/portfolio/img5.jpg";
import img6 from "../assets/portfolio/img6.jpg";
import img7 from "../assets/portfolio/img7.jpg";
import img8 from "../assets/portfolio/img8.jpg";
import img9 from "../assets/portfolio/img9.jpg";
import img10 from "../assets/portfolio/img10.jpg";
import img11 from "../assets/portfolio/img11.jpg";
import img13 from "../assets/portfolio/img13.jpg";
import img14 from "../assets/portfolio/img14.jpg";
import img15 from "../assets/portfolio/img15.jpg";
import img16 from "../assets/portfolio/img16.jpg";
import img17 from "../assets/portfolio/img17.jpg";
import img18 from "../assets/portfolio/img18.jpg";
import img19 from "../assets/portfolio/img19.jpg";
import img20 from "../assets/portfolio/img20.jpg";
import img22 from "../assets/portfolio/img22.jpg";
import img23 from "../assets/portfolio/img23.jpg";
import img24 from "../assets/portfolio/img24.jpg";
import img25 from "../assets/portfolio/img25.jpg";

export type Category =
  | "Entradas"
  | "Fuertes"
  | "Postres"
  | "Pasabocas"
  | "Bebidas"
  | "Desayunos"
  | "Estaciones";

export type Dish = {
  id: string;
  title: string;
  category: Category;
  description: string;
  image: ImageMetadata;
  alt: string;
};

export const categories: Category[] = [
  "Entradas",
  "Fuertes",
  "Postres",
  "Pasabocas",
  "Bebidas",
  "Desayunos",
  "Estaciones",
];

export const dishes: Dish[] = [
  {
    id: "mousse-maracuya",
    title: "Mousse de maracuyá",
    category: "Postres",
    description:
      "Tartaletas individuales con crema de maracuyá y un acabado delicado.",
    image: img1,
    alt: "Mousse de maracuyá en tartaletas individuales de La Nuit Catering",
  },
  {
    id: "alfajores",
    title: "Alfajores",
    category: "Postres",
    description:
      "Bocados dulces de textura suave, pensados para compartir al final de la noche.",
    image: img2,
    alt: "Alfajores artesanales de La Nuit Catering",
  },
  {
    id: "parfait-quiche",
    title: "Parfait de frutos rojos y quiche lorraine",
    category: "Desayunos",
    description:
      "Contraste de fruta fresca y una quiche de sabor profundo para empezar el día.",
    image: img3,
    alt: "Parfait de frutos rojos y quiche lorraine de La Nuit Catering",
  },
  {
    id: "mousse-chocolate",
    title: "Mousse de chocolate semiamargo y blanco",
    category: "Postres",
    description:
      "Dos chocolates, dos texturas y un final limpio, sin exceso de dulce.",
    image: img4,
    alt: "Mousse de chocolate semiamargo y chocolate blanco de La Nuit Catering",
  },
  {
    id: "mousse-amargo",
    title: "Mousse de chocolate amargo",
    category: "Postres",
    description:
      "Chocolate amargo montado a mano, con una presentación sobria y precisa.",
    image: img5,
    alt: "Mousse de chocolate amargo de La Nuit Catering",
  },
  {
    id: "ceviche-tilapia",
    title: "Ceviche de tilapia y leche de tigre",
    category: "Entradas",
    description:
      "Leche de tigre de limón mandarino, hierbas frescas y un toque cítrico que abre el apetito.",
    image: img6,
    alt: "Ceviche de tilapia con leche de tigre de limón mandarino de La Nuit Catering",
  },
  {
    id: "arroz-coco",
    title: "Arroz de coco y plátanos tentación",
    category: "Entradas",
    description:
      "Arroz cremoso de coco con plátano caramelizado y especias cálidas.",
    image: img7,
    alt: "Arroz de coco con plátanos tentación de La Nuit Catering",
  },
  {
    id: "mini-bowl-oriental",
    title: "Mini bowl oriental",
    category: "Pasabocas",
    description:
      "Una entrada pequeña de inspiración oriental, fresca y fácil de comer de pie.",
    image: img8,
    alt: "Mini bowl oriental de La Nuit Catering",
  },
  {
    id: "calamar-acevichado",
    title: "Deditos de calamar con acevichado",
    category: "Pasabocas",
    description:
      "Calamar crujiente con una salsa acevichada para un bocado salado y luminoso.",
    image: img9,
    alt: "Deditos de calamar con acevichado de La Nuit Catering",
  },
  {
    id: "pie-limon",
    title: "Pie de limón",
    category: "Postres",
    description:
      "Base crocante, crema de limón y un merengue ligero para cerrar con frescura.",
    image: img10,
    alt: "Pie de limón de La Nuit Catering",
  },
  {
    id: "arepa-verduras",
    title: "Arepa de maíz con verduras al wok",
    category: "Pasabocas",
    description:
      "Versión vegana de un clásico colombiano, con verduras salteadas y hierbas.",
    image: img11,
    alt: "Arepa de maíz con verduras al wok de La Nuit Catering",
  },
  {
    id: "flor-jamaica",
    title: "Flor de Jamaica",
    category: "Bebidas",
    description:
      "Bebida de flor de Jamaica, servida bien fría y con un final floral.",
    image: img13,
    alt: "Bebida de flor de Jamaica de La Nuit Catering",
  },
  {
    id: "cordon-blue",
    title: "Cordón blue con milhojas de papa",
    category: "Fuertes",
    description:
      "Salsa de champiñones, milhojas de papa y un atado de verduras para un plato de cena.",
    image: img14,
    alt: "Cordón blue con salsa de champiñones y milhojas de papa de La Nuit Catering",
  },
  {
    id: "orzo-salmon",
    title: "Orzo cremoso con salmón y espárragos",
    category: "Fuertes",
    description:
      "Salmón, orzo cremoso y espárragos salteados en una combinación de color y textura.",
    image: img15,
    alt: "Orzo cremoso con salmón y espárragos de La Nuit Catering",
  },
  {
    id: "lomo-panela",
    title: "Lomo en salsa de panela y croqueta de queso",
    category: "Fuertes",
    description:
      "Salsa de panela, croqueta de queso y verduras al wok con acentos colombianos.",
    image: img16,
    alt: "Lomo en salsa de panela con croqueta de queso de La Nuit Catering",
  },
  {
    id: "orzo-alcaparras",
    title: "Orzo en salsa de alcaparras con salmón",
    category: "Fuertes",
    description:
      "Salmón al horno sobre orzo en salsa de alcaparras, con un perfil salino y fresco.",
    image: img17,
    alt: "Orzo en salsa de alcaparras con salmón al horno de La Nuit Catering",
  },
  {
    id: "lomo-trapo",
    title: "Lomo al trapo con ensalada de mazorca",
    category: "Fuertes",
    description:
      "Lomo al trapo, milhojas de papa trufada y ensalada de mazorca asada.",
    image: img18,
    alt: "Lomo al trapo con ensalada de mazorca asada de La Nuit Catering",
  },
  {
    id: "estacion-cafe",
    title: "Estación de café",
    category: "Estaciones",
    description:
      "Café sencillo o VIP para acompañar la sobremesa y alargar la conversación.",
    image: img19,
    alt: "Estación de café de La Nuit Catering",
  },
  {
    id: "tostada-aguacate",
    title: "Tostada de masa madre con huevo y aguacate",
    category: "Desayunos",
    description:
      "Pan de masa madre, huevo revuelto, aguacate y una reducción de balsámico.",
    image: img20,
    alt: "Tostada de pan de masa madre con huevo, aguacate y balsámico de La Nuit Catering",
  },
  {
    id: "tilapia-aji",
    title: "Láminas de tilapia con leche de tigre de ajíes",
    category: "Entradas",
    description:
      "Tilapia en láminas finas con leche de tigre de ajíes y un toque acevichado.",
    image: img22,
    alt: "Láminas de tilapia con leche de tigre de ajíes de La Nuit Catering",
  },
  {
    id: "sodas-frutos",
    title: "Sodas de frutos amarillos y rojos",
    category: "Bebidas",
    description:
      "Sodas de fruta, servidas en cristalería para recibir a los invitados.",
    image: img23,
    alt: "Sodas de frutos amarillos y rojos de La Nuit Catering",
  },
  {
    id: "duo-lomo",
    title: "Dúo de lomo de res con funghi porcini",
    category: "Fuertes",
    description:
      "Dúo de lomo, cowboy butter, funghi porcini y milhojas de papa trufada.",
    image: img24,
    alt: "Dúo de lomo de res con funghi porcini de La Nuit Catering",
  },
  {
    id: "crema-casa",
    title: "Crema de la casa",
    category: "Entradas",
    description:
      "Una crema suave para abrir la cena, con aceite de hierbas y pan de la casa.",
    image: img25,
    alt: "Crema de la casa de La Nuit Catering",
  },
];

export const featuredImage = img15;

/**
 * Curated showcase order: strong plates first, alternating categories.
 * Filters keep this order within each category.
 */
const showcaseOrder = [
  "lomo-trapo",
  "orzo-salmon",
  "pie-limon",
  "tilapia-aji",
  "flor-jamaica",
  "lomo-panela",
  "ceviche-tilapia",
  "duo-lomo",
  "sodas-frutos",
  "arepa-verduras",
  "tostada-aguacate",
  "cordon-blue",
  "arroz-coco",
  "parfait-quiche",
  "calamar-acevichado",
  "estacion-cafe",
  "orzo-alcaparras",
  "crema-casa",
  "alfajores",
  "mousse-chocolate",
  "mini-bowl-oriental",
  "mousse-maracuya",
  "mousse-amargo",
];

dishes.sort((a, b) => {
  const indexA = showcaseOrder.indexOf(a.id);
  const indexB = showcaseOrder.indexOf(b.id);
  return (
    (indexA === -1 ? showcaseOrder.length : indexA) -
    (indexB === -1 ? showcaseOrder.length : indexB)
  );
});
