// Product types inside the "Ostalo" category, recognised by words in the name.
// Used only for showing groups in the app; nothing is saved in the database.
//
// The patterns are matched against the folded name (see foldSearch): lowercase,
// no č ć š ž, and "đ"/"dj" written as "d".
//
// The FIRST matching rule wins, so the order matters: for example "keks" comes
// before "cokolada", so a chocolate biscuit is a biscuit.
const RULES: [type: string, pattern: RegExp][] = [
  ['Neprehrambeni proizvodi', /^aparat|blender|\bfen za|pegla|toster|trimer|usisivac|stilizator|sjeckalica|mjerac|ispitivac|kasika|\blego\b|anthurium|kalanchoa|bozicna zvijezda/],
  ['Bombone i žvake', /bombon|pastile|zvake/],
  ['Pahuljice i musli', /pahuljice|corn ?flakes|musli/],
  ['Keksi, kolači i peciva', /\bkeks\b|kolac|kroasan|pecivo|dvopek|hurmasica|brownie/],
  ['Čokoladno i aromatizirano mlijeko', /cokoladno mlijeko|mlijeko cokoladno|^cok mlijeko|mlijeko sa ukusom/],
  ['Čokolada', /^(mlijecna )?cokolada/],
  ['Biljni napici', /biljni napitak|bio napitak|napitak (badem|od kokos|sojin|zobeni)|(bademovo|kokosovo|zobeno) mlijeko|mlijeko (zob|biljno)|prahu biljno/],
  ['Vrhnje, kondenzovano i mlijeko u prahu', /vrhnje|kondenzovano|mlijeko u prahu/],
  ['Proteinski i mliječni napici', /milk ?shake|protein shake|napitak (mlije|protein|ledeni)|proteinski napitak|mlijecni napitak/],
  ['Jogurt, kefir i surutka', /jogurt|kefir|skyr|surutka|b[.-]aktiv/],
  ['Kafa i kafeni napici', /\bkafa\b|nescafe|doncafe|omcafe|grand gold|black.?n.?easy|instagrand|frappuccino|cappuc+ino|doubleshot/],
  ['Kukuruz šećerac', /^(prelazna )?kukuruz secerac/],
  ['Vanilin šećer i limuntos', /vanilin|vanilija burbon|burbon vanilij?n?a?|limuntos/],
  ['Med i voćni namazi', /^med |vocni namaz/],
  ['Namazi i margarin', /namaz|margarin|^margo |^biljna mrs|maslac|hummus/],
  ['Dječija hrana', /^kasica/],
  ['Griz, palenta i žitarice', /^griz|palenta|gerslo|rizaclassic/],
  ['Tjestenina i gotova jela', /tjestenina|^rezanci|^supa|tarhana|krompir pire|cufte|salata/],
  ['Ocat', /^ocat/],
  ['Sokovi', /^sok /],
  ['Meso i riba', /juneca|^pureci|^purece|girice|patelina/],
  ['Voće, povrće i sjemenke', /^banane|krompir|sjemenke bundeve/],
]

export const OTHER_TYPE = 'Razno' // no rule matched

export function ostaloType(foldedName: string): string {
  return RULES.find(([, pattern]) => pattern.test(foldedName))?.[0] ?? OTHER_TYPE
}
