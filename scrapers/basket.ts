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
  category?: number | number[]; // Tropic: WooCommerce category id (or several, joined with commas)
  search?: string; // Tropic: search term
  group?: string | string[]; // Amko: merchandise group code (or several; a parent code like "02.04." takes its children too)
}

/** One value, a list of values or nothing, always as a list. */
export function asList<T>(value: T | T[] | undefined): T[] {
  if (value === undefined) return [];
  return Array.isArray(value) ? value : [value];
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
const notYogurt = /griz|musli|piće|pice|kefir|surutk|keks|bombon|sladoled|[šs]ampon|namaz|[čc]ips|chips/;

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
    exclude: /čokolad|cokolad|kinder|tjestenin|rezanc|boja|ukras|iznena[đd]|slatki[šs]|igra[čc]k/i,
    attrs: {
      'klasa': (n: string) => (n.match(/\b(S|M|L|XL)\b/) || [])[1],
      'uzgoj': pick([[/slobodn|free ?range/i, 'slobodni uzgoj'], [/bio|organsk/i, 'bio']], 'kavezni / nepoznato'),
    },
  },
  {
    id: 'hljeb', name: 'Hljeb',
    sources: { tropic: { category: 12367 }, amko: { group: '07.01.01.' } },
    match: /hljeb|kruh|tost|vekn|baget|lepinj/i,
    exclude: /mrvice|prezl|toster|grickal|bake rolls/i,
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
    exclude: /kašik|kasik|sos\b|soja|[čc]ips|flips|krek|pereci|grisin|[šs]tapi[ćc]|bake rolls|koki[čc]|bruschett/i,
    attrs: {
      'vrsta': pick([[/morsk/i, 'morska'], [/himalaj|kamen/i, 'kamena / himalajska']], 'kuhinjska'),
      'zrno': pick([[/krupn/i, 'krupna']], 'sitna'),
    },
  },
  {
    id: 'ulje', name: 'Ulje',
    sources: { tropic: { search: 'ulje suncokretovo' }, amko: { group: '03.01.06.' } },
    match: /\bulje\b/i,
    exclude: /motorn|masa[žz]|kos[ae]|tijel|ko[žz]|bebi|baby|sprej za|ocat|sir[ćc]e|aceto|šampon|sampon|grisin|[čc]ips|krek|bruschett|bake rolls/i,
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
    exclude: /margarin|margo|kikiriki|biljn|keks|kakao|humm?us|namaz|peanut|koki[čc]|bruschett|[čc]ips|flips|krek|pereci/i,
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
  // ---- sweets and snacks, then dairy (order matters: when a name fits two categories and the
  // store's own category is not one of them, the first one in this list wins)
  {
    id: 'keksi', name: 'Keksi i kolači',
    sources: {
      tropic: { category: [12361, 12825] }, // Keks, Industrijski kolači
      amko: { group: ['02.01.01.', '02.01.02.', '02.01.03.', '02.01.04.', '02.01.05.', '02.01.06.', '02.01.07.'] },
    },
    match: /keks|biskvit|napolitan|kroasan|croissant|[šs]trudl|pi[šs]kot|rolat|medenjak|kola[čc]|vafl|wafer|oblatn|\bpetit\b|plazma|krofn|ma?fin|muffin|piti[cč]|cream pita|roler|stangl|lisnat/i,
    exclude: /[čc]ips|flips|smoki|krek|perec|slan[aeio]\b|slani\b|tarallin|napit|slavsk|mje[šs]avin|za kola[čc]|sladoled|smjes|kalup|ukras|boja za/i,
    attrs: {
      'vrsta': pick([
        [/napolitan|vafl|wafer|oblatn/i, 'napolitanke'],
        [/kroasan|croissant|[šs]trudl/i, 'kroasani i štrudle'],
        [/rolat|\brol[ae]?\b/i, 'rolati'],
        [/pi[šs]kot|savoiardi|biskvit/i, 'piškote i biskviti'],
        [/medenjak/i, 'medenjaci'],
        [/kola[čc]|brownie|muffin/i, 'kolači'],
      ], 'keks'),
    },
  },
  {
    id: 'grickalice', name: 'Slane grickalice',
    sources: { tropic: { category: 12491 }, amko: { group: '02.04.' } }, // Slani konditori; Grickalice
    match: /[čc]ips|chips|clipsy|flips|smoki|krek|perec|kikiriki|koki[čc]|grisin|tortilj|nachos|bruschett|tarallin|grickal|bake rolls|hljebn/i,
    exclude: /maslac\s+(od\s+)?kikiri|kikiri\w*\s+maslac|namaz|bra[šs]no|sirup|mlijeko/i,
    attrs: {
      'vrsta': pick([
        [/[čc]ips|chips|tortilj|nachos|pringles|doritos/i, 'čips'],
        [/flips|smoki|[šs]tapi[ćc]i|stapici|rolls|patos/i, 'flips i smoki'],
        [/koki[čc]/i, 'kokice'],
        [/kikiriki/i, 'kikiriki'],
        [/badem|orah|lje[šs]nj|indijsk|pista[ćc]|suncokret|bundev|sjemenk|jezgra|pe[čc]en/i, 'orašasti plodovi i sjemenke'],
        [/krek|pereci|grisin|bruschett|bake|hljebn/i, 'krekeri i pereci'],
      ], 'ostalo'),
    },
  },
  {
    id: 'bombone', name: 'Bombone i žvake',
    sources: {
      // Bombone, Žvake, Lizalice, Žele, Ratluk
      tropic: { category: [12356, 12723, 13427, 13868, 13937] },
      amko: { group: ['02.01.08.', '02.01.09.'] },
    },
    match: /bombon(?!jer)|[žz]vak|lizal|[žz]ele\b|gumen|jelibon|ratluk|jelly/i,
    exclude: /kola[čc]|sirup/i,
    attrs: {
      'vrsta': pick([
        [/[žz]vak|\bguma\b|chewing/i, 'žvakaće gume'],
        [/lizal|lollipop/i, 'lizala'],
        [/gumen|[žz]ele|jelly|jelibon|trolli|haribo/i, 'gumene i žele'],
      ], 'bombone'),
    },
  },
  {
    id: 'cokolada', name: 'Čokolada',
    sources: {
      // Čokolada, Praline, Bombonjera, Čoko dražeji i deserti
      tropic: { category: [12518, 12300, 12932, 12502] },
      // čokolade (three weights), bombonjere, čokoladna jaja, praline i pločice
      amko: { group: ['02.01.10.', '02.01.11.', '02.01.12.', '02.01.13.', '02.01.14.', '02.01.15.'] },
    },
    match: /[čc]okolad|[čc]oko\b|(^|[^a-zčćšžđ])[čc]ok(?![a-zčćšžđ])|choco|prali[nm]|bombonjer|dra[žz]e/i,
    // hot chocolate is a drink (Kakao i topla čokolada), not a bar
    exclude: /vru[ćc]a|topla|instant|cappuc|nescaf|napit|drink|shake|puding|sladoled|\bsok\b|sirup/i,
    attrs: {
      'vrsta': pick([
        [/prali[nm]|bombonjer/i, 'praline i bombonjere'],
        [/dra[žz]e/i, 'dražeje'],
        [/tamn|dark|crna|bitter/i, 'tamna'],
        [/bijel|white/i, 'bijela'],
      ], 'mliječna / ostala'),
      'secer': has(/bez\s+(dodanog\s+)?[šs]e[ćc]er|sugar free/i, 'bez šećera', 'sa šećerom'),
    },
  },
  {
    id: 'kefir', name: 'Kefir i surutka',
    // Amko files kefir under its yogurt group, so it is found there by name
    sources: { tropic: { category: [13285, 13196] } }, // Kefir, Surutka
    match: /kefir|surutk|acidophil|acidofil/i,
    exclude: /sladoled|kozmet|[šs]ampon|losion/i,
    attrs: {
      'vrsta': has(/surutk/i, 'surutka', 'kefir'),
      'okus': pick([[/vo[ćc]n|jagod|bor[eo]|malin|vanil|banan|\bokus/i, 'voćni']], 'obični'),
      'masnoća': percent,
    },
  },
  {
    id: 'kajmak', name: 'Kajmak',
    // Amko files kajmak with cream (04.02.02.), so it is found there by name
    sources: { tropic: { category: 13109 } },
    match: /kajmak/i,
    exclude: /punjen|paprik|burek|pita\b|[čc]evap|sendvi|pljeskav|lepinj/i,
    attrs: { 'vrsta': pick([[/zrel/i, 'zreli'], [/mlad/i, 'mladi']], 'obični') },
  },
  {
    id: 'vrhnje', name: 'Pavlaka i vrhnje',
    sources: {
      // Pavlaka, Vrhnje za kuvanje, Mileram, Šlagovi i kreme
      tropic: { category: [13033, 13210, 13375, 13628] },
      // cream, kajmak and cheese spreads: kajmak and cheese are sorted out by name
      amko: { group: '04.02.02.' },
    },
    match: /pavlak|vrhnj|mileram|vajkrem|creamy|[šs]lag|krem za kuh|krem za kuvan/i,
    exclude: /paprik|gljiv|pavlaci|supa|umak|tjestenin|sladoled|torta|keks|kola[čc]|bombon|[čc]okolad|nescaf|latte|kafa|cappuc/i,
    attrs: {
      'vrsta': pick([
        [/[šs]lag/i, 'šlag'],
        [/mileram|vajkrem|creamy/i, 'mileram'],
        [/za kuh|za kuvan|kuhanje/i, 'za kuhanje'],
      ], 'kisela pavlaka'),
      'masnoća': percent,
    },
  },
  {
    id: 'sir', name: 'Sir',
    sources: { tropic: { category: 12816 }, amko: { group: '04.02.01.' } },
    match: /\bsir\b|\bsira\b|\bsirn|ka[čc]kavalj|mozzarel|zottarel|\bfeta\b|ricott|gauda|gouda|edamer|parmezan|grana padano|ementaler|emmental|maasdam|camembert|brie\b|halloumi|cheddar|trapist|svje[žz]i krem|cream cheese|philadelphia|mascarpone|cottage/i,
    exclude: /sirup|sirov|sirnic|[čc]ips|chips|clipsy|flips|smoki|krek|perec|ribice|nacho|grickal|kroasan|keks|pita\b|burek|(?<!sir\s)pizza(?!\s+mozz)|tjestenin|makaron|rezanc|supa|juha|salata|sendvi|umak|okus(om)? sira|sa okusom/i,
    attrs: {
      'vrsta': pick([
        [/biljn\w*\s+sir|vegan/i, 'biljni'],
        [/namaz|krem sir|svje[žz]i krem|cream cheese|philadelphia|mascarpone/i, 'namaz'],
        [/toplj|trokuti/i, 'topljeni'],
        [/feta|bijel|sjeni[čc]|ricott|cottage|svje[žz]i sir|svijezi|mladi|halloumi|hellim|mozzarel|zottarel|kozj|ov[čc]ij/i, 'bijeli i svježi'],
      ], 'tvrdi i polutvrdi'),
    },
  },
];

/** Basket categories this store has a source for, optionally limited to `onlyIds`. */
export function categoriesForStore(store: string, onlyIds?: string[]): Category[] {
  return CATEGORIES.filter((c) => c.sources[store] && (!onlyIds || onlyIds.includes(c.id)));
}
