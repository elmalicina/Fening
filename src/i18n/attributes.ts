// English for the product attributes in the titles of search groups, such as
// "Brašno pšenično T-500" → "Flour wheat T-500". The scraper writes them in
// Bosnian into variant_key (brasno|vrsta=pšenično|tip=T-500).
// Numbers and codes (2.8%, T-500, L) need no translation, and a value that is
// not listed here stays as it is, so a new value never breaks a title.
export const ATTRIBUTE_VALUES_EN: Record<string, string> = {
  // flour
  integralno: 'wholemeal',
  heljdino: 'buckwheat',
  kukuruzno: 'corn',
  pirovo: 'spelt',
  pšenično: 'wheat',
  raženo: 'rye',
  zobeno: 'oat',
  // bread
  baget: 'baguette',
  bijeli: 'white',
  crni: 'dark',
  integralni: 'wholemeal',
  kukuruzni: 'corn',
  lepinja: 'flatbread',
  polubijeli: 'semi-white',
  raženi: 'rye',
  tost: 'toast',
  ostalo: 'other',
  // yogurt
  proteinski: 'protein',
  voćni: 'fruit',
  grčki: 'Greek',
  obični: 'plain',
  // coffee
  hladna: 'iced',
  kapsule: 'capsules',
  mljevena: 'ground',
  zrno: 'beans',
  // milk
  bio: 'organic',
  'u prahu': 'powdered',
  čokoladno: 'chocolate',
  jagoda: 'strawberry',
  vanilija: 'vanilla',
  'bez laktoze': 'lactose-free',
  svježe: 'fresh',
  'trajno (UHT)': 'long-life (UHT)',
  // rice
  'dugo zrno': 'long grain',
  jasmin: 'jasmine',
  'okruglo zrno': 'round grain',
  smeđa: 'brown',
  // sugar
  'bijeli kristal': 'white crystal',
  kocke: 'cubes',
  kokosov: 'coconut',
  smeđi: 'brown',
  // salt
  kuhinjska: 'table',
  morska: 'sea',
  krupna: 'coarse',
  sitna: 'fine',
  // pasta ("integralna" is a yes/no attribute: its name is shown for yes)
  integralna: 'wholegrain',
  lazanje: 'lasagne',
  makaroni: 'macaroni',
  rezanci: 'noodles',
  špageti: 'spaghetti',
  // oil
  bučino: 'pumpkin seed',
  kokosovo: 'coconut',
  maslinovo: 'olive',
  'ostalo / biljno': 'other / vegetable',
  suncokretovo: 'sunflower',
  // water
  aromatizirana: 'flavoured',
  'bez okusa': 'unflavoured',
  'gazirana / mineralna': 'sparkling / mineral',
  negazirana: 'still',
  // cheese
  'bijeli i svježi': 'white and fresh',
  'tvrdi i polutvrdi': 'hard and semi-hard',
  topljeni: 'processed',
  namaz: 'spread',
  // kefir ("kefir" is the same in English)
  surutka: 'whey',
  // cream
  'kisela pavlaka': 'sour cream',
  šlag: 'whipped cream',
  'za kuhanje': 'cooking cream',
  mileram: 'mileram',
  // clotted cream
  mladi: 'young',
  zreli: 'aged',
  // chocolate
  'mliječna / ostala': 'milk / other',
  bijela: 'white',
  tamna: 'dark',
  'praline i bombonjere': 'pralines and boxed chocolates',
  dražeje: 'dragées',
  'sa šećerom': 'with sugar',
  'bez šećera': 'sugar-free',
  // biscuits
  keks: 'biscuits',
  kolači: 'cakes',
  'kroasani i štrudle': 'croissants and strudels',
  medenjaci: 'gingerbread',
  napolitanke: 'wafers',
  'piškote i biskviti': 'sponge fingers and biscuits',
  rolati: 'rolls',
  // salty snacks
  čips: 'crisps',
  'flips i smoki': 'puffs and corn snacks',
  kikiriki: 'peanuts',
  kokice: 'popcorn',
  'krekeri i pereci': 'crackers and pretzels',
  'orašasti plodovi i sjemenke': 'nuts and seeds',
  // candy
  bombone: 'candy',
  'gumene i žele': 'gummies and jellies',
  lizala: 'lollipops',
  'žvakaće gume': 'chewing gum',
}
