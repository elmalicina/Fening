import type { Language } from './translate.ts'

// The product categories shown in the app, in two levels:
// a main category (e.g. "Mliječni proizvodi") holds subcategories (e.g. "Sir").
// Every category has a Bosnian name and an English one (nameEn).
//
// A subcategory is a real category: its id is saved on the Product in the
// database (products.category) and is checked by the database for submitted
// products (see the migration that lists the allowed ids). Adding a
// subcategory therefore means: add it here, add its id to a migration, and,
// when the scraper should collect it, add the same id to scrapers/basket.ts
// (the test scrapers/test/categories.test.ts keeps both lists in step).
//
// "legacyTypes": products the scraper filed under "ostalo" before the
// subcategory existed are still found by the word rules in ostaloTypes.ts.
// When the scraper learns the category, the rule can be deleted.

export type Subcategory = {
  id: string // for the URL; for real categories it is also the category id
  name: string // Bosnian, the default
  nameEn: string // English, shown when the app is in English
  category: string // the category id saved on a Product ('ostalo' for "Razno")
  legacyTypes: string[] // types inside "ostalo" that belong here
  scraped: boolean // true = the scraper collects it (it is in scrapers/basket.ts)
  flatList: boolean // true = Search shows all its Products as one list, not in comparison groups
}

export type MainCategory = { id: string; name: string; nameEn: string; subcategories: Subcategory[] }

// The ids of scrapers/basket.ts. Every other subcategory is not scraped yet.
const SCRAPED = new Set([
  'mlijeko', 'jogurt', 'jaja', 'hljeb', 'brasno', 'secer', 'so', 'ulje',
  'riza', 'tjestenina', 'kafa', 'maslac', 'voda',
  'keksi', 'grickalice', 'bombone', 'cokolada', 'kefir', 'kajmak', 'vrhnje', 'sir',
])

// Subcategories whose Products are too varied to group: Search shows them as one list,
// the ones sold by more Stores first.
const FLAT_LIST = new Set(['cokolada', 'bombone', 'keksi', 'grickalice'])

const sub = (id: string, name: string, nameEn: string, legacyTypes: string[] = []): Subcategory => ({
  id,
  name,
  nameEn,
  category: id,
  legacyTypes,
  scraped: SCRAPED.has(id),
  flatList: FLAT_LIST.has(id),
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
      // everything the word rules cannot place; saved as the category "ostalo"
      { id: 'razno', name: 'Razno', nameEn: 'Miscellaneous', category: 'ostalo', legacyTypes: ['Razno'], scraped: false, flatList: false },
    ],
  },
]

const ALL_SUBCATEGORIES = MAIN_CATEGORIES.flatMap((main) => main.subcategories)

// Every category id a Product can have (the saved ids), with its name.
export const CATEGORIES: { id: string; name: string; nameEn: string }[] = [
  ...new Set(ALL_SUBCATEGORIES.map((item) => item.category)),
].map((id) => {
  const item = id === 'ostalo' ? MAIN_CATEGORIES.find((main) => main.id === 'ostalo') : ALL_SUBCATEGORIES.find((sub) => sub.id === id)
  return { id, name: item?.name ?? id, nameEn: item?.nameEn ?? id }
})

// The name of a category in the app's language. Product names from the
// Stores are never translated; only these category names are.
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

// The subcategory of a real category (for old links like /search?category=kafa).
// "ostalo" has none: it holds products of many subcategories.
export function subcategoryOfCategory(categoryId: string): Subcategory | undefined {
  return ALL_SUBCATEGORIES.find((item) => item.id === categoryId && item.category === categoryId)
}

// The subcategory that an "Ostalo" type (see ostaloTypes.ts) belongs to, or
// undefined for "Razno", which stays in Ostalo. Search uses it to put such
// a product in the same group as the Products Users submit to that subcategory.
export function subcategoryOfOstaloType(type: string): Subcategory | undefined {
  return ALL_SUBCATEGORIES.find((item) => item.category !== 'ostalo' && item.legacyTypes.includes(type))
}

export function mainCategoryOf(subId: string): MainCategory | undefined {
  return MAIN_CATEGORIES.find((main) => main.subcategories.some((item) => item.id === subId))
}
