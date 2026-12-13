// The product categories shown in the app.
// The ids must match the ones the scraper uses (scrapers/basket.ts):
// when a category is added there, add it here too.
export const CATEGORIES = [
  { id: 'mlijeko', name: 'Mlijeko' },
  { id: 'jogurt', name: 'Jogurt' },
  { id: 'jaja', name: 'Jaja' },
  { id: 'hljeb', name: 'Hljeb' },
  { id: 'brasno', name: 'Brašno' },
  { id: 'secer', name: 'Šećer' },
  { id: 'so', name: 'So' },
  { id: 'ulje', name: 'Ulje' },
  { id: 'riza', name: 'Riža' },
  { id: 'tjestenina', name: 'Tjestenina' },
  { id: 'kafa', name: 'Kafa' },
  { id: 'maslac', name: 'Maslac' },
  { id: 'voda', name: 'Voda' },
  { id: 'ostalo', name: 'Nekategorizirano' }, // products that fit none of the above
]

export function categoryName(id: string): string {
  return CATEGORIES.find((category) => category.id === id)?.name ?? id
}
