export interface ColorOption {
  id: string;
  name: string;
  hex: string;
}

export interface Spec {
  label: string;
  value: string;
}

export interface Product {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  price: number;
  oldPrice?: number;
  currency: string;
  objPath: string;
  mtlPath: string;
  /** Имя материала из .mtl (строка newmtl), который перекрашивается кнопками цвета */
  recolorMaterial: string;
  /** Длина самой большой стороны модели в метрах */
  modelSize: number;
  /** Декор, который можно скрыть кнопкой (имена объектов «o ...» из .obj) */
  decorParts: string[];
  colors: ColorOption[];
  specs: Spec[];
  features: string[];
}

export const product: Product = {
  id: 'leeds-sofa-bed',
  title: 'Диван-кровать LEEDS',
  subtitle: 'Коллекция Scandi Living · 2026',
  description:
    'Трёхместный диван-кровать с мягкими подлокотниками и глубокой посадкой. ' +
    'Легко раскладывается в полноценное спальное место. Каркас из массива сосны и фанеры, ' +
    'ножки из бука. Обивка из износостойкой рогожки, в комплекте плед и две декоративные подушки.',
  price: 89900,
  oldPrice: 104500,
  currency: 'сом',
  objPath: '/models/sofa/sofa.obj',
  mtlPath: '/models/sofa/sofa.mtl',
  recolorMaterial: 'Fabric',
  modelSize: 2.56,
  decorParts: ['Blanket', 'Pillow_1', 'Pillow_2'],
  colors: [
    { id: 'grey', name: 'Светло-серый', hex: '#8c8a85' },
    { id: 'sand', name: 'Песочный', hex: '#c4ae8c' },
    { id: 'teal', name: 'Морская волна', hex: '#3f6b66' },
    { id: 'graphite', name: 'Графит', hex: '#45474d' },
    { id: 'terracotta', name: 'Терракота', hex: '#a9583a' },
    { id: 'navy', name: 'Тёмно-синий', hex: '#2c3a5c' },
  ],
  specs: [
    { label: 'Габариты (Ш×Г×В)', value: '256 × 111 × 90 см' },
    { label: 'Спальное место', value: '160 × 200 см' },
    { label: 'Механизм', value: 'Еврокнижка' },
    { label: 'Каркас', value: 'Массив сосны, фанера' },
    { label: 'Ножки', value: 'Бук' },
    { label: 'Обивка', value: 'Рогожка, 60 000 циклов Мартиндейла' },
    { label: 'Наполнитель', value: 'Пружинный блок + ППУ' },
    { label: 'Гарантия', value: '24 месяца' },
  ],
  features: ['Ящик для белья', 'Съёмные чехлы', 'Доставка за 3 дня'],
};
