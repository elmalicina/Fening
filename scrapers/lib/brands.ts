// Known brands, so "Mlijeko Meggle 2.8% 1l" (Amko) and "Mlijeko 2.8%m.m. 1 l Meggle"
// (Tropic) are recognised as the same brand.
//
// `aliases` are written in normalized form (lowercase, no č/ć/š/ž/đ, see normalize.ts).
// Add spellings and typos the stores use (e.g. Amko writes "Agrald" for Agragold).
// A product whose brand is not in this list gets brand = null, and is then never
// matched across stores automatically (it can only go to manual review).

export interface Brand {
  name: string;
  aliases: string[];
}

export const BRANDS: Brand[] = [
  // dairy
  { name: 'Meggle', aliases: ['meggle'] },
  { name: 'Dukat', aliases: ['dukat', 'dukatos'] },
  { name: 'Vindija', aliases: ['vindija'] },
  { name: 'Z bregov', aliases: ['z bregov'] },
  { name: 'Imlek', aliases: ['imlek'] },
  { name: 'Moja Kravica', aliases: ['moja kravica'] },
  { name: 'Balans+', aliases: ['balans'] },
  { name: 'Vitalia', aliases: ['vitalia'] },
  { name: 'Milkos', aliases: ['milkos'] },
  { name: 'Natura', aliases: ['natura', 'natura milk'] },
  { name: 'Mik', aliases: ['mik'] },
  { name: 'Dodoni', aliases: ['dodoni'] },
  { name: 'Zelene doline', aliases: ['zelene doline', 'zelene dolin'] },
  { name: 'Zdenka', aliases: ['zdenka'] },
  { name: 'Lurpak', aliases: ['lurpak'] },
  // store / private labels
  { name: 'Volim', aliases: ['volim'] },
  { name: 'Biram', aliases: ['biram'] },
  { name: 'Tropic', aliases: ['tropic'] },
  // eggs
  { name: 'Agreks', aliases: ['agreks'] },
  { name: 'Dragojević', aliases: ['dragojevic', 'dragoj'] },
  { name: 'Agropartner', aliases: ['agropartner'] },
  { name: 'Farma Ratković', aliases: ['farma ratkovic'] },
  // bread, flour
  { name: 'Žitopeka', aliases: ['zitopeka'] },
  { name: 'Manja', aliases: ['manja'] },
  { name: 'Klas', aliases: ['klas'] },
  { name: 'Sentella', aliases: ['sentella'] },
  { name: 'Danubius', aliases: ['danubius'] },
  { name: 'Žito-Bačka', aliases: ['zito backa'] },
  { name: 'Mlin Nezić', aliases: ['mlin nezic'] },
  { name: 'Fine Food', aliases: ['fine food'] },
  // sugar, salt
  { name: 'Agragold', aliases: ['agragold', 'agrald'] },
  { name: 'Brazilas', aliases: ['brazilas'] },
  { name: 'Bonito', aliases: ['bonito'] },
  { name: 'Spektar', aliases: ['spektar'] },
  { name: 'TAK', aliases: ['tak'] },
  { name: 'Imperijal', aliases: ['imperijal'] },
  { name: 'Favorit', aliases: ['favorit'] },
  { name: 'Tuzlanska so', aliases: ['tuzlanska', 'tuzla'] },
  { name: 'Salbos', aliases: ['salbos'] },
  { name: 'Panonija', aliases: ['panonija'] },
  // oil
  { name: 'Floriol', aliases: ['floriol'] },
  { name: 'Iskon', aliases: ['iskon'] },
  { name: 'Zvijezda', aliases: ['zvijezda'] },
  { name: 'Biomedic', aliases: ['biomedic'] },
  { name: 'Bimal', aliases: ['bimal'] },
  { name: 'Oleum', aliases: ['oleum'] },
  // rice, pasta
  { name: 'Tomico', aliases: ['tomico'] },
  { name: 'Facile', aliases: ['facile'] },
  { name: "Uncle Ben's", aliases: ['uncle bens', 'uncle ben s'] },
  { name: 'Briž', aliases: ['briz'] },
  { name: 'Zlato polje', aliases: ['zlato polje'] },
  { name: 'Splendor', aliases: ['splendor'] },
  { name: 'Barilla', aliases: ['barilla'] },
  { name: 'Pasta Ricco', aliases: ['ricco', 'rico', 'pasta ricco', 'pasta rico'] },
  { name: 'Filiz', aliases: ['filiz'] },
  { name: 'Pasta Zara', aliases: ['pasta zara'] },
  { name: 'Arrighi', aliases: ['arrighi'] },
  // coffee
  { name: 'Omcafe', aliases: ['omcafe'] },
  { name: 'Grand Kafa', aliases: ['grand'] },
  { name: 'Franck', aliases: ['franck'] },
  { name: 'Nescafe', aliases: ['nescafe'] },
  { name: 'Jacobs', aliases: ['jacobs'] },
  { name: 'Zlatna džezva', aliases: ['zlatna dzezva'] },
  // water
  { name: 'Prolom', aliases: ['prolom'] },
  { name: 'Vlasinska rosa', aliases: ['vlasinska rosa'] },
  { name: 'Jana', aliases: ['jana'] },
  { name: 'Vitinka', aliases: ['vitinka'] },
  { name: 'Radenska', aliases: ['radenska'] },
  { name: 'Tešanjski kiseljak', aliases: ['tesanski kiseljak', 'tesanjski kiseljak'] },
  { name: 'Sarajevski kiseljak', aliases: ['sarajevski kiseljak'] },
  { name: 'Knjaz Miloš', aliases: ['knjaz milos'] },
  { name: 'Donat', aliases: ['donat'] },
];
