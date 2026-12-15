export type Service = {
  title: string;
  description: string;
};

export const services: Service[] = [
  {
    title: 'Bodas y celebraciones',
    description:
      'Un menú pensado para el día que estabas imaginando: desde la recepción hasta el último café.',
  },
  {
    title: 'Eventos corporativos',
    description:
      'Desayunos, almuerzos y recepciones con montaje impecable y un servicio que no interrumpe.',
  },
  {
    title: 'Cumpleaños y fiestas privadas',
    description:
      'Una mesa generosa, hecha a la medida de tus invitados, tu casa y tu forma de celebrar.',
  },
  {
    title: 'Chef a domicilio',
    description:
      'La experiencia de una cena de autor sin salir de casa, con cocina y servicio incluidos.',
  },
  {
    title: 'Asesoría y planificación',
    description:
      'Te ayudamos a ordenar el menú, los tiempos y los detalles para que disfrutes tu propio evento.',
  },
  {
    title: 'Menús especiales',
    description:
      'Opciones vegetarianas, veganas, sin gluten y adaptaciones para necesidades alimentarias.',
  },
];

export type ProcessStep = {
  number: string;
  title: string;
  description: string;
};

export const processSteps: ProcessStep[] = [
  {
    number: '01',
    title: 'Conversamos',
    description:
      'Nos cuentas qué celebras, cuántos invitados esperas y qué te gustaría que sintieran al sentarse a la mesa.',
  },
  {
    number: '02',
    title: 'Diseñamos el menú',
    description:
      'Armamos una propuesta a tu medida, con tiempos, restricciones alimentarias y un montaje que converse con el lugar.',
  },
  {
    number: '03',
    title: 'Montamos',
    description:
      'Llegamos con la cocina, la vajilla y el equipo necesario para que todo esté listo antes de recibir a tus invitados.',
  },
  {
    number: '04',
    title: 'Servimos',
    description:
      'Cuidamos el ritmo de la noche, la temperatura de cada plato y cada detalle del servicio hasta la sobremesa.',
  },
];
