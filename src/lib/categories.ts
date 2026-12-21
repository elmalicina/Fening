// The product categories shown in the app, in two levels:
// a main category (e.g. "Mliječni proizvodi") holds subcategories (e.g. "Sir").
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
  name: string
  category: string // the category id saved on a Product ('ostalo' for "Razno")
  legacyTypes: string[] // types inside "ostalo" that belong here
  scraped: boolean // true = the scraper collects it (it is in scrapers/basket.ts)
}

export type MainCategory = { id: string; name: string; subcategories: Subcategory[] }

// The ids of scrapers/basket.ts. Every other subcategory is not scraped yet.
const SCRAPED = new Set([
  'mlijeko', 'jogurt', 'jaja', 'hljeb', 'brasno', 'secer', 'so', 'ulje',
  'riza', 'tjestenina', 'kafa', 'maslac', 'voda',
])

const sub = (id: string, name: string, legacyTypes: string[] = []): Subcategory => ({
  id,
  name,
  category: id,
  legacyTypes,
  scraped: SCRAPED.has(id),
})

export const MAIN_CATEGORIES: MainCategory[] = [
  {
    id: 'mlijecni',
    name: 'Mliječni proizvodi',
    subcategories: [
      sub('mlijeko', 'Mlijeko'),
      sub('jogurt', 'Jogurt'),
      sub('kefir', 'Kefir i surutka', ['Jogurt, kefir i surutka']),
      sub('sir', 'Sir'),
      sub('vrhnje', 'Pavlaka i vrhnje', ['Vrhnje i kondenzovano mlijeko']),
      sub('kajmak', 'Kajmak'),
      sub('maslac', 'Maslac'),
    ],
  },
  { id: 'jaja', name: 'Jaja', subcategories: [sub('jaja', 'Jaja')] },
  {
    id: 'meso',
    name: 'Meso i mesne prerađevine',
    subcategories: [
      sub('meso', 'Meso i perad', ['Meso i riba']),
      sub('mesnaprerada', 'Mesne prerađevine'),
      sub('riba', 'Riba i morski plodovi'),
    ],
  },
  {
    id: 'vocepovrce',
    name: 'Voće i povrće',
    subcategories: [
      sub('voce', 'Voće'),
      sub('povrce', 'Povrće', ['Voće, povrće i sjemenke']),
      sub('suhovoce', 'Suho voće i sjemenke'),
    ],
  },
  {
    id: 'pekarski',
    name: 'Pekarski proizvodi i žitarice',
    subcategories: [
      sub('hljeb', 'Hljeb'),
      sub('peciva', 'Peciva'),
      sub('brasno', 'Brašno'),
      sub('riza', 'Riža'),
      sub('tjestenina', 'Tjestenina'),
      sub('griz', 'Griz i palenta', ['Griz, palenta i žitarice']),
      sub('pahuljice', 'Pahuljice i musli', ['Pahuljice i musli']),
    ],
  },
  {
    id: 'osnovne',
    name: 'Osnovne namirnice',
    subcategories: [
      sub('secer', 'Šećer'),
      sub('so', 'So'),
      sub('ulje', 'Ulje'),
      sub('sirce', 'Sirće', ['Ocat']),
      sub('zacini', 'Začini'),
      sub('namazi', 'Namazi i margarin', ['Namazi i margarin']),
      sub('med', 'Med i džem', ['Med i voćni namazi']),
      sub('konzerve', 'Konzervirana hrana', ['Kukuruz šećerac']),
      sub('pecenje', 'Dodaci za pečenje', ['Vanilin šećer i limuntos']),
      sub('gotovajela', 'Gotova jela', ['Tjestenina i gotova jela']),
    ],
  },
  {
    id: 'pica',
    name: 'Pića',
    subcategories: [
      sub('voda', 'Voda'),
      sub('sokovi', 'Sokovi i sirupi', ['Sokovi i sirupi']),
      sub('gazirana', 'Gazirana pića'),
      sub('kafa', 'Kafa', ['Kafa i kafeni napici', 'Dodaci za kafu']),
      sub('caj', 'Čaj'),
      sub('kakao', 'Kakao i topla čokolada', ['Kakao i topla čokolada']),
      sub('biljni', 'Biljni napici', ['Biljni napici']),
      sub('proteinski', 'Proteinski i mliječni napici', ['Proteinski i mliječni napici']),
    ],
  },
  {
    id: 'slatkisi',
    name: 'Slatkiši i grickalice',
    subcategories: [
      sub('cokolada', 'Čokolada', ['Čokolada']),
      sub('bombone', 'Bombone i žvake', ['Bombone i žvake']),
      sub('keksi', 'Keksi i kolači', ['Keksi, kolači i peciva']),
      sub('grickalice', 'Slane grickalice'),
    ],
  },
  {
    id: 'kucne',
    name: 'Kućne potrepštine',
    subcategories: [
      sub('ciscenje', 'Čišćenje'),
      sub('higijena', 'Higijena i njega'),
      sub('papirna', 'Papirna galanterija'),
      sub('ljubimci', 'Hrana za ljubimce', ['Hrana za ljubimce']),
      sub('kucanstvo', 'Ostalo za kuću', ['Neprehrambeni proizvodi']),
    ],
  },
  {
    id: 'ostalo',
    name: 'Ostalo',
    subcategories: [
      sub('djecija', 'Dječija hrana', ['Dječija hrana']),
      // everything the word rules cannot place; saved as the category "ostalo"
      { id: 'razno', name: 'Razno', category: 'ostalo', legacyTypes: ['Razno'], scraped: false },
    ],
  },
]

const ALL_SUBCATEGORIES = MAIN_CATEGORIES.flatMap((main) => main.subcategories)

// Every category id a Product can have (the saved ids), with its name.
export const CATEGORIES: { id: string; name: string }[] = [
  ...new Set(ALL_SUBCATEGORIES.map((item) => item.category)),
].map((id) => ({
  id,
  name: id === 'ostalo' ? 'Ostalo' : (ALL_SUBCATEGORIES.find((item) => item.id === id)?.name ?? id),
}))

export function categoryName(id: string): string {
  return CATEGORIES.find((category) => category.id === id)?.name ?? id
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
