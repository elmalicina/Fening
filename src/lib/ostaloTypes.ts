// Product types inside the "Ostalo" category, recognised by words in the name.
// Used only for showing groups in the app; nothing is saved in the database.
//
// The patterns are matched against the folded name (see foldSearch): lowercase,
// no č ć š ž, and "đ"/"dj" written as "d".
//
// The FIRST matching rule wins, so the order matters: for example "keks" comes
// before "cokolada", so a chocolate biscuit is a biscuit.
const RULES: [type: string, pattern: RegExp][] = [
  ['Hrana za ljubimce', /hrana za (pse|mack)/],
  ['Dječija hrana', /^ka.ica|kasa djecij|djecij[ai] (desert|kasa)/],
  ['Neprehrambeni proizvodi', /^aparat|blender|\bfen za|pegla|toster|trimer|usisivac|stilizator|sjeckalica|mjerac|ispitivac|lampice|maska za|dozer|secernica|^sito|kutija za|^set (za|kutija)|piling|depilacij|posipac|kasika|\blego\b|anthurium|kalanchoa|bozicna zvijezda/],
  ['Bombone i žvake', /bombon|pastile|zvake/],
  ['Pahuljice i musli', /pahuljice|corn ?flakes|musli/],
  ['Keksi, kolači i peciva', /\bkeks\b|kolac|kroasan|pecivo|dvopek|hurmasica|brownie/],
  // before "Čokolada", so "cokolada vruca" (hot chocolate) is a drink, not a bar
  ['Kakao i topla čokolada', /topla cokolada|cokolada vruca|napitak kakao|kakao napitak|instant napitak|boni quick|quick milk|nesqu|^kakao/],
  ['Čokolada', /^(mlijecna )?cokolada/],
  ['Biljni napici', /biljni napitak|bio napitak|napitak (badem|od kokos|sojin|zobeni)|(bademovo|kokosovo|zobeno) mlijeko|mlijeko (zob|biljno)|prahu biljno/],
  ['Vrhnje i kondenzovano mlijeko', /vrhnje|kondenzovano/],
  ['Dodaci za kafu', /bjelilo|dodatak za kafu|zamjena za kafu|cikorij/],
  ['Proteinski i mliječni napici', /milk ?shake|protein shake|napitak (mlije|protein|ledeni)|proteinski napitak|mlijecni napitak/],
  ['Jogurt, kefir i surutka', /jogurt|kefir|skyr|surutka|b[.-]aktiv/],
  ['Kafa i kafeni napici', /\bkafa\b|nescafe|doncafe|omcafe|grand gold|black.?n.?easy|instagrand|frappuccino|cappuc+ino|doubleshot/],
  ['Kukuruz šećerac', /^(prelazna )?kukuruz secerac/],
  ['Vanilin šećer i limuntos', /vanilin|vanilija burbon|burbon vanilij?n?a?|limuntos/],
  ['Med i voćni namazi', /^med |vocni namaz/],
  ['Namazi i margarin', /namaz|margarin|^margo |^biljna mrs|maslac|hummus/],
  ['Griz, palenta i žitarice', /^griz|palenta|gerslo|rizaclassic/],
  ['Tjestenina i gotova jela', /tjestenina|^rezanci|^supa|tarhana|krompir pire|cufte|salata/],
  ['Ocat', /^ocat/],
  ['Sokovi i sirupi', /^sok |^sirup|caj ledeni/],
  ['Meso i riba', /juneca|^pureci|^purece|girice|patelina/],
  ['Voće, povrće i sjemenke', /^banane|krompir|sjemenke bundeve/],
]

export const OTHER_TYPE = 'Razno' // no rule matched

// Every type a product in "Ostalo" can get (used to check the category tree).
export const OSTALO_TYPES = [...RULES.map(([type]) => type), OTHER_TYPE]

export function ostaloType(foldedName: string): string {
  return RULES.find(([, pattern]) => pattern.test(foldedName))?.[0] ?? OTHER_TYPE
}
