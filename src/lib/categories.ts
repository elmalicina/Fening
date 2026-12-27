import type { Language } from './translate.ts'

export type Subcategory = {
  id: string
  name: string
  nameEn: string
  category: string
  legacyTypes: string[]
  scraped: boolean
  flatList: boolean
}

export type MainCategory = { id: string; name: string; nameEn: string; subcategories: Subcategory[] }

const SCRAPED = new Set([
  'mlijeko', 'jogurt', 'jaja', 'hljeb', 'brasno', 'secer', 'so', 'ulje',
  'riza', 'tjestenina', 'kafa', 'maslac', 'voda',
  'keksi', 'grickalice', 'bombone', 'cokolada', 'kefir', 'kajmak', 'vrhnje', 'sir',
])

const sub = (id: string, name: string, nameEn: string, legacyTypes: string[] = []): Subcategory => ({
  id,
  name,
  nameEn,
  category: id,
  legacyTypes,
  scraped: SCRAPED.has(id),
  flatList: true,
})

export const MAIN_CATEGORIES: MainCategory[] = [
  {
    id: 'mlijecni',
    name: 'Mliječni proizvodi',
    nameEn: 'Dairy',
    subcategories: [
      sub('mlijeko', 'Mlijeko', 'Milk'),
      sub('jogurt', 'Jogurt', 'Yogurt'),
      sub('kefir', 'Kefir i surutka', 'Kefir and whey', ['Jogurt, kefir i surutka']),
      sub('sir', 'Sir', 'Cheese'),
      sub('vrhnje', 'Pavlaka i vrhnje', 'Sour cream and cream', ['Vrhnje i kondenzovano mlijeko']),
      sub('kajmak', 'Kajmak', 'Clotted cream'),
      sub('maslac', 'Maslac', 'Butter'),
    ],
  },
  { id: 'jaja', name: 'Jaja', nameEn: 'Eggs', subcategories: [sub('jaja', 'Jaja', 'Eggs')] },
  {
    id: 'meso',
    name: 'Meso i mesne prerađevine',
    nameEn: 'Meat and meat products',
    subcategories: [
      sub('meso', 'Meso i perad', 'Meat and poultry', ['Meso i riba']),
      sub('mesnaprerada', 'Mesne prerađevine', 'Processed meat'),
      sub('riba', 'Riba i morski plodovi', 'Fish and seafood'),
    ],
  },
  {
    id: 'vocepovrce',
    name: 'Voće i povrće',
    nameEn: 'Fruit and vegetables',
    subcategories: [
      sub('voce', 'Voće', 'Fruit'),
      sub('povrce', 'Povrće', 'Vegetables', ['Voće, povrće i sjemenke']),
      sub('suhovoce', 'Suho voće i sjemenke', 'Dried fruit and seeds'),
    ],
  },
  {
    id: 'pekarski',
    name: 'Pekarski proizvodi i žitarice',
    nameEn: 'Bakery and grains',
    subcategories: [
      sub('hljeb', 'Hljeb', 'Bread'),
      sub('peciva', 'Peciva', 'Pastries'),
      sub('brasno', 'Brašno', 'Flour'),
      sub('riza', 'Riža', 'Rice'),
      sub('tjestenina', 'Tjestenina', 'Pasta'),
      sub('griz', 'Griz i palenta', 'Semolina and polenta', ['Griz, palenta i žitarice']),
      sub('pahuljice', 'Pahuljice i musli', 'Flakes and muesli', ['Pahuljice i musli']),
    ],
  },
  {
    id: 'osnovne',
    name: 'Osnovne namirnice',
    nameEn: 'Pantry staples',
    subcategories: [
      sub('secer', 'Šećer', 'Sugar'),
      sub('so', 'So', 'Salt'),
      sub('ulje', 'Ulje', 'Oil'),
      sub('sirce', 'Sirće', 'Vinegar', ['Ocat']),
      sub('zacini', 'Začini', 'Spices'),
      sub('namazi', 'Namazi i margarin', 'Spreads and margarine', ['Namazi i margarin']),
      sub('med', 'Med i džem', 'Honey and jam', ['Med i voćni namazi']),
      sub('konzerve', 'Konzervirana hrana', 'Canned food', ['Kukuruz šećerac']),
      sub('pecenje', 'Dodaci za pečenje', 'Baking supplies', ['Vanilin šećer i limuntos']),
      sub('gotovajela', 'Gotova jela', 'Ready meals', ['Tjestenina i gotova jela']),
    ],
  },
  {
    id: 'pica',
    name: 'Pića',
    nameEn: 'Drinks',
    subcategories: [
      sub('voda', 'Voda', 'Water'),
      sub('sokovi', 'Sokovi i sirupi', 'Juices and syrups', ['Sokovi i sirupi']),
      sub('gazirana', 'Gazirana pića', 'Soft drinks'),
      sub('kafa', 'Kafa', 'Coffee', ['Kafa i kafeni napici', 'Dodaci za kafu']),
      sub('caj', 'Čaj', 'Tea'),
      sub('kakao', 'Kakao i topla čokolada', 'Cocoa and hot chocolate', ['Kakao i topla čokolada']),
      sub('biljni', 'Biljni napici', 'Plant-based drinks', ['Biljni napici']),
      sub('proteinski', 'Proteinski i mliječni napici', 'Protein and milk drinks', ['Proteinski i mliječni napici']),
    ],
  },
  {
    id: 'slatkisi',
    name: 'Slatkiši i grickalice',
    nameEn: 'Sweets and snacks',
    subcategories: [
      sub('cokolada', 'Čokolada', 'Chocolate', ['Čokolada']),
      sub('bombone', 'Bombone i žvake', 'Candy and chewing gum', ['Bombone i žvake']),
      sub('keksi', 'Keksi i kolači', 'Biscuits and cakes', ['Keksi, kolači i peciva']),
      sub('grickalice', 'Slane grickalice', 'Salty snacks'),
    ],
  },
  {
    id: 'kucne',
    name: 'Kućne potrepštine',
    nameEn: 'Household',
    subcategories: [
      sub('ciscenje', 'Čišćenje', 'Cleaning'),
      sub('higijena', 'Higijena i njega', 'Hygiene and care'),
      sub('papirna', 'Papirna galanterija', 'Paper products'),
      sub('ljubimci', 'Hrana za ljubimce', 'Pet food', ['Hrana za ljubimce']),
      sub('kucanstvo', 'Ostalo za kuću', 'Other household', ['Neprehrambeni proizvodi']),
    ],
  },
  {
    id: 'ostalo',
    name: 'Ostalo',
    nameEn: 'Other',
    subcategories: [
      sub('djecija', 'Dječija hrana', 'Baby food', ['Dječija hrana']),
      { id: 'razno', name: 'Razno', nameEn: 'Miscellaneous', category: 'ostalo', legacyTypes: ['Razno'], scraped: false, flatList: false },
    ],
  },
]

const ALL_SUBCATEGORIES = MAIN_CATEGORIES.flatMap((main) => main.subcategories)

export const CATEGORIES: { id: string; name: string; nameEn: string }[] = [
  ...new Set(ALL_SUBCATEGORIES.map((item) => item.category)),
].map((id) => {
  const item = id === 'ostalo' ? MAIN_CATEGORIES.find((main) => main.id === 'ostalo') : ALL_SUBCATEGORIES.find((sub) => sub.id === id)
  return { id, name: item?.name ?? id, nameEn: item?.nameEn ?? id }
})

export function localName(item: { name: string; nameEn: string }, language: Language): string {
  return language === 'en' ? item.nameEn : item.name
}

export function categoryName(id: string, language: Language = 'bs'): string {
  const category = CATEGORIES.find((item) => item.id === id)
  return category ? localName(category, language) : id
}

export function findSubcategory(id: string): Subcategory | undefined {
  return ALL_SUBCATEGORIES.find((item) => item.id === id)
}

export function subcategoryOfCategory(categoryId: string): Subcategory | undefined {
  return ALL_SUBCATEGORIES.find((item) => item.id === categoryId && item.category === categoryId)
}

export function subcategoryOfOstaloType(type: string): Subcategory | undefined {
  return ALL_SUBCATEGORIES.find((item) => item.category !== 'ostalo' && item.legacyTypes.includes(type))
}

export function mainCategoryOf(subId: string): MainCategory | undefined {
  return MAIN_CATEGORIES.find((main) => main.subcategories.some((item) => item.id === subId))
}
