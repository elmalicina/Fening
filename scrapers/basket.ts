// The staple basket: what to fetch from each store, and how to recognise
// and sub-classify products once they're scraped.
//
// sources:  per-store query (Tropic: WooCommerce category id or search term,
//           Amko: merchandise group code). Bingo has no search – all its
//           online items are scraped and classified by name.
// match:    product name must match this ...
// exclude:  ... and must not match this.
// attrs:    attribute extractors -> value string (or undefined = unknown).
//           category + attrs together form the variant key (the comparison group:
//           similar/interchangeable products, NOT the exact product identity).
// A product the store itself files under a source *category/group* (not a search)
// is accepted even if its name lacks the keyword (e.g. "Knjaz Milos 1,5 l"), unless excluded.

/** Reads one attribute (e.g. fat %) from a product name; undefined = unknown. */
export type AttrFn = (name: string) => string | undefined;

/** How one store is queried for one category. */
export interface StoreSource {
  category?: number; // Tropic: WooCommerce category id
  search?: string; // Tropic: search term
  group?: string; // Amko: merchandise group code
}

export interface Category {
  id: string;
  name: string;
  sources: Partial<Record<string, StoreSource>>;
  match: RegExp;
  exclude?: RegExp;
  attrs: Record<string, AttrFn>;
}

const has = (re: RegExp, yes: string, no: string): AttrFn => (n) => (re.test(n) ? yes : no);
const pick = (pairs: [RegExp, string][], fallback?: string): AttrFn => (n) => {
  for (const [re, v] of pairs) if (re.test(n)) return v;
  return fallback;
};
const percent: AttrFn = (n) => {
  const m = n.match(/(\d{1,2}(?:[.,]\d{1,2})?)\s*%/);
  return m ? `${parseFloat(m[1].replace(',', '.'))}%` : undefined;
};
const bio = has(/\b(bio|organsk\w*|eko)\b/i, 'bio', 'obično');

// Flavoured milk ("Čokoladno mlijeko", "Mlijeko sa ukusom jagode") is milk.
// A flavour word anywhere else means another product, e.g. a chocolate bar.
// (\s+ because some shop names have double spaces)
const flavouredMilk = /([čc]okoladno|cok)\s+mlijeko|mlijeko\s+([čc]okoladno|sa\s+(u|o)kusom)/;
const flavourWord = /[čc]okolad|kakao|kokos|vanil|jagod|banan/;
const notMilk = /zob|riž|riz|soj|badem|kiselo|kondenz|biljn|[šs]e[ćc]ernic|^set\s|kafa|cappuc|desert|puding|tijelo|čišćenj|ciscenj|losion|sir\b|vrhnj|frappuc|starbucks/;

// Fruit, protein and B.Aktiv yogurts are yogurt. Their words are only accepted
// when the name starts as a yogurt, so a "jagoda jogurt" sweet stays out.
const yogurtStart = /^\s*((gr[čc]ki(\s+tip)?|vo[ćc]ni|sutas)\s+)?(mojjogurt|jogurt|skyr|b[.-]?\s?aktiv)/;
const yogurtExtra = /vo[ćc]n|voocn|jagod|bor[eo]|vanil|čokolad|cokolad|breskv|[šs]umsk|banan|protein|aktiv|drink/;
const notYogurt = /griz|musli|piće|pice|kefir|surutk|keks|bombon|sladoled|[šs]ampon|namaz/;

export const CATEGORIES: Category[] = [
  {
    id: 'mlijeko', name: 'Mlijeko',
    sources: { tropic: { category: 12953 }, amko: { group: '04.01.01.' } },
    match: /\bmlijeko\b/i,
    // not milk, or: a flavour word in a name that does not say flavoured milk
    exclude: new RegExp(`${notMilk.source}|^(?!.*(${flavouredMilk.source})).*(${flavourWord.source})`, 'i'),
    attrs: {
      // keeps flavoured milk out of the comparison groups of plain milk
      'okus': pick([
        [/[čc]okolad|cok\s+mlijeko|kakao/i, 'čokoladno'],
        [/jagod/i, 'jagoda'],
        [/vanil/i, 'vanilija'],
        [/banan/i, 'banana'],
      ], 'obično'),
      'masnoća': percent,
      'vrsta': pick([
        [/bez laktoze|lacto ?free|laktoze/i, 'bez laktoze'],
        [/svje[žz]|pasteriz/i, 'svježe'],
        [/trajno|uht|dugotraj/i, 'trajno (UHT)'],
      ], 'trajno (UHT)'),
      // powdered milk is not compared with liquid milk
      'oblik': has(/u\s+prahu/i, 'u prahu', 'obično'),
      'bio': bio,
    },
  },
  {
    id: 'jogurt', name: 'Jogurt',
    sources: { tropic: { category: 12873 }, amko: { group: '04.01.02.' } },
    match: /jogurt/i,
    exclude: new RegExp(`${notYogurt.source}|^(?!${yogurtStart.source.slice(1)}).*(${yogurtExtra.source})`, 'i'),
    attrs: {
      'masnoća': percent,
      'vrsta': has(/gr[čc]k/i, 'grčki', 'obični'),
      // keeps these out of the comparison groups of plain yogurt
      'dodaci': pick([
        [/protein|skyr/i, 'proteinski'],
        [/aktiv/i, 'B.Aktiv'],
        [/vo[ćc]n|voocn|jagod|bor[eo]|vanil|čokolad|cokolad|breskv|[šs]umsk|banan/i, 'voćni'],
      ], 'obično'),
      'bio': bio,
    },
  },
  {
    id: 'jaja', name: 'Jaja',
    sources: { tropic: { category: 13365 }, amko: { group: '04.01.03.' } },
    match: /\bjaj(a|e)\b/i,
    exclude: /čokolad|cokolad|kinder|tjestenin|rezanc|boja|ukras/i,
    attrs: {
      'klasa': (n: string) => (n.match(/\b(S|M|L|XL)\b/) || [])[1],
      'uzgoj': pick([[/slobodn|free ?range/i, 'slobodni uzgoj'], [/bio|organsk/i, 'bio']], 'kavezni / nepoznato'),
    },
  },
  {
    id: 'hljeb', name: 'Hljeb',
    sources: { tropic: { category: 12367 }, amko: { group: '07.01.01.' } },
    match: /hljeb|kruh|tost|vekn|baget|lepinj/i,
    exclude: /mrvice|prezl|toster/i,
    attrs: {
      'vrsta': pick([
        [/tost/i, 'tost'],
        [/baget/i, 'baget'],
        [/lepinj/i, 'lepinja'],
        [/integral/i, 'integralni'],
        [/ra[žz]/i, 'raženi'],
        [/kukuruz/i, 'kukuruzni'],
        [/crni/i, 'crni'],
        [/polubij/i, 'polubijeli'],
        [/bijel/i, 'bijeli'],
      ], 'ostalo'),
    },
  },
  {
    id: 'brasno', name: 'Brašno',
    sources: { tropic: { category: 12542 }, amko: { group: '03.01.05.' } },
    match: /bra[šs]no/i,
    exclude: /palent|griz|^sito|posipa[čc]/i,
    attrs: {
      'tip': (n: string) => { const m = n.match(/\b(?:T|tip)\s*[-.]?\s*(\d{3,4})\b/i); return m ? `T-${m[1]}` : (/integral/i.test(n) ? 'integralno' : undefined); },
      'vrsta': pick([[/kukuruz/i, 'kukuruzno'], [/ra[žz]/i, 'raženo'], [/heljd/i, 'heljdino'], [/spelt|pir/i, 'pirovo'], [/zob/i, 'zobeno']], 'pšenično'),
    },
  },
  {
    id: 'secer', name: 'Šećer',
    sources: { tropic: { search: 'secer' }, amko: { group: '03.01.03.' } },
    match: /[šs]e[ćc]er/i,
    // The name has to START as sugar: dispensers, coffee "sa šećerom" and
    // products "bez šećera" only mention it.
    exclude: /vanil|kukuruz|limunt|bombon|čokolad|cokolad|arom|^(?!\s*((bijeli|sme[đd]i|kokosov|organski|prirodni|vo[ćc]ni|imperijal|bosanska)\s+)*([šs]e[ćc]er(?![a-z])|kocka))/i,
    attrs: {
      'vrsta': pick([[/sme[đd]/i, 'smeđi'], [/prah/i, 'u prahu'], [/kock/i, 'kocke'], [/kokos/i, 'kokosov']], 'bijeli kristal'),
    },
  },
  {
    id: 'so', name: 'So',
    sources: { tropic: { search: 'kuhinjska so' }, amko: { group: '03.01.04.' } },
    match: /\b(so|sol)\b/i,
    exclude: /kašik|kasik|sos\b|soja/i,
    attrs: {
      'vrsta': pick([[/morsk/i, 'morska'], [/himalaj|kamen/i, 'kamena / himalajska']], 'kuhinjska'),
      'zrno': pick([[/krupn/i, 'krupna']], 'sitna'),
    },
  },
  {
    id: 'ulje', name: 'Ulje',
    sources: { tropic: { search: 'ulje suncokretovo' }, amko: { group: '03.01.06.' } },
    match: /\bulje\b/i,
    exclude: /motorn|masa[žz]|kos[ae]|tijel|ko[žz]|bebi|baby|sprej za|ocat|sir[ćc]e|aceto|šampon|sampon/i,
    attrs: {
      'vrsta': pick([
        [/suncokret/i, 'suncokretovo'],
        [/maslin/i, 'maslinovo'],
        [/repi/i, 'repičino'],
        [/bu[čc]|bundev/i, 'bučino'],
        [/kokos/i, 'kokosovo'],
      ], 'ostalo / biljno'),
    },
  },
  {
    id: 'riza', name: 'Riža',
    sources: { tropic: { search: 'riza' }, amko: { group: '03.01.02.' } },
    match: /\bri[žz]a\b|\bri[žz]e\b/i,
    exclude: /krompir|pire|geršl|gersl|mlijek|kre[kc]|wafl|galet|ulje|brašno|brasno|pahulj|^bar\s|napitak|desert|[čc]okolad|flips|ka[šs]i?[cčk]?a\b|ka\[ica|dje[čc]ij|hrana za|lampice|maska|kapsul|\bkrem\b/i,
    attrs: {
      'vrsta': pick([
        [/basmati/i, 'basmati'],
        [/jasmin/i, 'jasmin'],
        [/parboil/i, 'parboiled'],
        [/sme[đd]|integral/i, 'smeđa'],
        [/okrugl|arborio|rižot|rizot/i, 'okruglo zrno'],
        [/dug/i, 'dugo zrno'],
      ], 'ostalo'),
    },
  },
  {
    id: 'tjestenina', name: 'Tjestenina',
    sources: { tropic: { search: 'tjestenina' }, amko: { group: '03.01.01.' } },
    match: /tjestenin|testenin|[šs]pag|penne|pene|fusil|makaron|rezanc|farfal|tagliatel|lazanj|lasagn|tortel|svrdl|pu[žz]i[cć]/i,
    exclude: /fant|dodatak|sos|umak|nudle|instant|tarhan|dje[čc]ij|^ka[šs]ica|bebivita|\bhipp\b/i,
    attrs: {
      'oblik': pick([
        [/[šs]pag/i, 'špageti'],
        [/penne|pene|pera/i, 'penne'],
        [/fusil|svrdl/i, 'fusilli'],
        [/makaron/i, 'makaroni'],
        [/rezanc|tagliatel/i, 'rezanci'],
        [/farfal|leptir/i, 'farfalle'],
        [/lazanj|lasagn/i, 'lazanje'],
      ], 'ostalo'),
      'integralna': has(/integral/i, 'da', 'ne'),
    },
  },
  {
    id: 'kafa', name: 'Kafa',
    sources: { tropic: { category: 12743 }, amko: { group: '01.03.01.' } },
    match: /kaf[ae]|coffee|espresso|kapsul|dolce gusto|cappuc/i,
    // also out: whitener, coffee substitutes, cocoa and children's drinks
    exclude: /aparat|šolj|solj|filter za|mlin|bjelilo|dodatak za kafu|zamjena za kafu|cikorij|topla [čc]okolada|[čc]okolada vru[ćc]a|^napitak (kakao|topla)|^(instant )?napitak \d|instant napitak|kakao \d|nesqu|boni quick|dje[čc]ij|pahuljice|set (kutija|za)|gugul/i,
    attrs: {
      'oblik': pick([
        // ready to drink (sold in ml); iced coffee powder stays "instant"
        [/hladna kafa|kafa hladna|ledena kafa|kafa ledena|\d\s?ml\b|flert/i, 'hladna'],
        [/kapsul|caps|pod/i, 'kapsule'],
        [/instant|3 ?u ?1|2 ?u ?1|cappuc|nes/i, 'instant'],
        [/zrn|beans/i, 'zrno'],
      ], 'mljevena'),
    },
  },
  {
    id: 'maslac', name: 'Maslac',
    sources: { tropic: { category: 13088 }, amko: { group: '04.02.03.' } },
    match: /maslac|puter|butter/i,
    exclude: /margarin|margo|kikiriki|biljn|keks|kakao|humm?us|namaz/i,
    attrs: { 'masnoća': percent, 'bio': bio },
  },
  {
    id: 'voda', name: 'Voda',
    sources: { tropic: { category: 12486 }, amko: { group: '01.02.02.' } },
    match: /\bvoda\b/i,
    // juices and iced tea are sold next to water, but are not water
    exclude: /toaletn|parfem|micel|kolonj|destil|oksidan|za pegl|^sok |[čc]aj ledeni/i,
    attrs: {
      // the first match wins: "prirodna gazirana" is sparkling, "prirodna mineralna" is still
      'vrsta': pick([
        [/negazir|still/i, 'negazirana'],
        [/gazir/i, 'gazirana / mineralna'],
        [/prirodn|izvorsk/i, 'negazirana'],
        [/mineral|soda|kiseljak|knjaz/i, 'gazirana / mineralna'],
        // a water that says nothing is still, so it shares a group with 'negazirana'
      ], 'negazirana'),
      // flavoured water and vitamin / functional drinks
      'okus': has(
        /aroma|okus|vitamin|napitak|funkcional|detox|kolagen|b\.c\.a\.a|aloe|antiox|immun|imuno|aquarius|cedevita go|exotic|remix|tonic|limun|limet|\blim\b|lemon|menta|marakuj|jagod|breskv|\bnar\b|naran[džcč]|bazg|zova|kru[šs]k|jabuk|ananas|mango|ribizl|borovnic|kupin|dunja|smokv|kokos/i,
        'aromatizirana', 'bez okusa'),
    },
  },
];

/** Basket categories this store has a source for, optionally limited to `onlyIds`. */
export function categoriesForStore(store: string, onlyIds?: string[]): Category[] {
  return CATEGORIES.filter((c) => c.sources[store] && (!onlyIds || onlyIds.includes(c.id)));
}
