// Sweets and snacks (cokolada, bombone, keksi, grickalice) and the dairy
// subcategories sir, vrhnje, kajmak and kefir. The names are real Tropic and
// Amko names. `query` is the category the store listed the product under ('' =
// no category, like Bingo). Run: npm run test:scrapers
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { asList } from '../basket.ts';
import { classify } from '../lib/catalog.ts';

const idOf = (name: string, query = '', store = 'tropic') => classify(name, store, query)?.id;
const attr = (name: string, key: string, query = '', store = 'tropic') => {
  const category = classify(name, store, query);
  return category?.attrs[key]?.(name);
};

describe('asList', () => {
  it('turns one id, a list of ids or nothing into a list', () => {
    assert.deepEqual(asList(12518), [12518]);
    assert.deepEqual(asList([12518, 12300]), [12518, 12300]);
    assert.deepEqual(asList('02.01.10.'), ['02.01.10.']);
    assert.deepEqual(asList(undefined), []);
  });
});

describe('chocolate', () => {
  it('finds bars, pralines, boxes and dragees', () => {
    assert.equal(idOf('ČOKOLADA EXTRA DARK NARANDŽA 77% 80GANTHON', 'cokolada'), 'cokolada');
    assert.equal(idOf('Cokolada kakao-mousse 100 g Ritter Sport', 'cokolada'), 'cokolada');
    assert.equal(idOf('PRALINE LOVE MINI VALENTINE 107g KINDER', 'cokolada'), 'cokolada');
    assert.equal(idOf('Bombonjera feelings 400 g Mauxion', 'cokolada'), 'cokolada');
    assert.equal(idOf('Coko drazeji Maltesers 37g', 'cokolada'), 'cokolada');
  });

  it('keeps sugar-free chocolate, found by the sugar and rice searches, in chocolate', () => {
    assert.equal(idOf('Cokolada mlijecna bez secera 80gr,Fran', 'secer'), 'cokolada');
    assert.equal(idOf('Cokolada riza 200 g Kandit', 'riza'), 'cokolada');
    assert.equal(attr('Cokolada mlijecna bez secera 80gr,Fran', 'secer', 'secer'), 'bez šećera');
    assert.equal(attr('Cokolada mlijecna 90g Banat', 'secer', 'cokolada'), 'sa šećerom');
  });

  it('tells dark, white and milk chocolate apart', () => {
    assert.equal(attr('COKOLADA TAMNA 50% KAKAA 100g,RITTE', 'vrsta', 'cokolada'), 'tamna');
    assert.equal(attr('ČOKOLADA BIJELA BEZ ŠEĆERA 100g TORRAS', 'vrsta', 'cokolada'), 'bijela');
    assert.equal(attr('MLIJEČNA ČOKOLADA 90g, BANAT', 'vrsta', 'cokolada'), 'mliječna / ostala');
    assert.equal(attr('PRALINE MENTA I ČOKOLADA 125g HALLOREN', 'vrsta', 'cokolada'), 'praline i bombonjere');
  });

  it('is chocolate even when the name says milk, and milk stays milk', () => {
    assert.equal(idOf('Čokolada Milka Alpsko mlijeko 100g'), 'cokolada');
    assert.equal(idOf('Čokoladno mlijeko Dukat 1l'), 'mlijeko');
  });

  it('is not coffee or ice cream', () => {
    assert.notEqual(idOf('Cappuccino čokolada Jacobs 500g', 'cokolada'), 'cokolada');
  });
});

describe('candy and chewing gum', () => {
  it('finds candy, gummies, lollipops and chewing gum', () => {
    assert.equal(idOf('Bomboni gumeni neon bears 100 g Fini', 'bombone'), 'bombone');
    assert.equal(idOf('Lizalo Chupa+Suprise 16/1', 'bombone'), 'bombone');
    assert.equal(idOf('Zele kocke 200g Zito', 'bombone'), 'bombone');
    assert.equal(idOf('BOMBONE KISELI LIMUN 200g C&#038;H', 'bombone'), 'bombone');
    assert.equal(idOf('ŽVAKE BLACKCURRANT BOTTLE 46 AIRWAVES', 'bombone'), 'bombone');
  });

  it('keeps chewing gum, lollipops and gummies in their own comparison groups', () => {
    assert.equal(attr('Zvakaca guma Black mint 60 kom.Airwaves', 'vrsta', 'bombone'), 'žvakaće gume');
    assert.equal(attr('Lizalo Chupa+Suprise 16/1', 'vrsta', 'bombone'), 'lizala');
    assert.equal(attr('Bomboni gumeni neon bears 100 g Fini', 'vrsta', 'bombone'), 'gumene i žele');
    assert.equal(attr('Bomboni 300 g Fruty', 'vrsta', 'bombone'), 'bombone');
  });
});

describe('biscuits and cakes', () => {
  it('finds biscuits, wafers, croissants, rolls and cakes', () => {
    assert.equal(idOf('Keks napolitanke okus bananice 180 g Stark', 'keksi'), 'keksi');
    assert.equal(idOf('KROASAN MARELICA 50g BALCONI', 'keksi'), 'keksi');
    assert.equal(idOf('Keks Piskote &#8211; Savoiardi 200g', 'keksi'), 'keksi');
    assert.equal(idOf('Rolat Milk role 350 g Klas', 'keksi'), 'keksi');
    assert.equal(idOf('KOLAČ BROWNIES 300g', 'keksi'), 'keksi');
  });

  it('is a biscuit, not chocolate, when it only has chocolate in it', () => {
    assert.equal(idOf('KEKS SA KOMADIĆIMA ČOKOLADE 120g PRESTIGE', 'keksi'), 'keksi');
    assert.equal(idOf('Keks sa čokoladom 120g'), 'keksi');
    assert.equal(idOf('Cokolada keks 250 g Najljepse Zelje', 'cokolada'), 'cokolada');
  });

  it('keeps wafers, croissants and plain biscuits apart', () => {
    assert.equal(attr('Keks napolitanke okus bananice 180 g Stark', 'vrsta', 'keksi'), 'napolitanke');
    assert.equal(attr('KROASAN MARELICA 50g BALCONI', 'vrsta', 'keksi'), 'kroasani i štrudle');
    assert.equal(attr('Keks domacica original 220 g Kras', 'vrsta', 'keksi'), 'keks');
  });
});

describe('salty snacks', () => {
  it('finds crisps, puffs, peanuts, nuts, popcorn and crackers', () => {
    assert.equal(idOf('ČIPS TORTILJA BBQ 90g DORITOS', 'grickalice'), 'grickalice');
    assert.equal(idOf('Flips smoki preliven cokoladom 40 g Stark', 'grickalice'), 'grickalice');
    assert.equal(idOf('Kikiriki marinirani ketchup 70 g Zigi', 'grickalice'), 'grickalice');
    assert.equal(idOf('BADEM JEZGRA 180g VOLIM', 'grickalice'), 'grickalice');
    assert.equal(idOf('Kukuruz kokicar 400 g Eurocompany', 'grickalice'), 'grickalice');
    assert.equal(idOf('KREKER SLANI 120g KVIKI', 'grickalice'), 'grickalice');
  });

  it('is not a spread or a cheese', () => {
    assert.notEqual(idOf('Maslac od kikirikija 350g'), 'grickalice');
    assert.notEqual(idOf('Maslac od kikirikija 350g'), 'maslac');
    assert.equal(idOf('Flips sir 40g Stark'), 'grickalice');
  });

  it('keeps crisps, puffs and nuts in their own comparison groups', () => {
    assert.equal(attr('ČIPS TORTILJA BBQ 90g DORITOS', 'vrsta', 'grickalice'), 'čips');
    assert.equal(attr('Smoki Fun majoneza- kecap 45g', 'vrsta', 'grickalice'), 'flips i smoki');
    assert.equal(attr('Kikiriki marinirani ketchup 70 g Zigi', 'vrsta', 'grickalice'), 'kikiriki');
    assert.equal(attr('BADEM JEZGRA 180g VOLIM', 'vrsta', 'grickalice'), 'orašasti plodovi i sjemenke');
    assert.equal(attr('Kukuruz kokicar 400 g Eurocompany', 'vrsta', 'grickalice'), 'kokice');
  });
});

describe('cheese', () => {
  it('finds hard, white, melted and spread cheese', () => {
    assert.equal(idOf('Sir Zottarela 250g Zott', 'sir'), 'sir');
    assert.equal(idOf('SIR FETA 150g DODONI', 'sir'), 'sir');
    assert.equal(idOf('Trokutići od topljenog sira i biljne masti', 'sir'), 'sir');
    assert.equal(idOf('SIR EMENTALER 1kg POMURSKE MLJEKARNE', 'sir'), 'sir');
    assert.equal(idOf('Topljeni sir Zdenka classic 35% m.m.', 'vrhnje', 'amko'), 'sir');
  });

  it('keeps spread, melted and plain cheese in their own comparison groups', () => {
    assert.equal(attr('SIRNI NAMAZ CLASSIC 200g GREKOS', 'vrsta', 'sir'), 'namaz');
    assert.equal(attr('Namaz svijezi krem sir 50g', 'vrsta', 'sir'), 'namaz');
    assert.equal(attr('Trokutići od topljenog sira i biljne masti', 'vrsta', 'sir'), 'topljeni');
    assert.equal(attr('SIR EMENTALER 1kg POMURSKE MLJEKARNE', 'vrsta', 'sir'), 'tvrdi i polutvrdi');
    assert.equal(attr('SIR FETA 150g DODONI', 'vrsta', 'sir'), 'bijeli i svježi');
  });

  it('is not syrup, pie or a snack with cheese flavour', () => {
    assert.notEqual(idOf('Sirup od jagode 1l'), 'sir');
    assert.notEqual(idOf('Pita sa sirom 500g'), 'sir');
    assert.notEqual(idOf('Tjestenina sa sirom 250g'), 'sir');
  });

  it('is a cream when the name says so, even in the cheese category', () => {
    assert.equal(idOf('Vajkrem 100g Vitalia', 'sir'), 'vrhnje');
  });
});

describe('cream, kajmak and kefir', () => {
  it('finds sour cream, mileram, cooking cream and whipping cream', () => {
    assert.equal(idOf('Pavlaka kisela 20%m.m 180 g Meggle', 'vrhnje'), 'vrhnje');
    assert.equal(idOf('Mileram 30%m.m  400g Meggle', 'vrhnje'), 'vrhnje');
    assert.equal(idOf('Vrhnje za kuhanje 200 g Lagano, Brzo i Fino', 'vrhnje'), 'vrhnje');
    assert.equal(idOf('Šlag u spreju biljni 250ml Bianca', 'vrhnje'), 'vrhnje');
    assert.equal(attr('Pavlaka kisela 20%m.m 180 g Meggle', 'masnoća', 'vrhnje'), '20%');
  });

  it('keeps sour cream, cooking cream and whipping cream apart', () => {
    assert.equal(attr('Pavlaka kisela 20%m.m 180 g Meggle', 'vrsta', 'vrhnje'), 'kisela pavlaka');
    assert.equal(attr('Mileram 30%m.m  400g Meggle', 'vrsta', 'vrhnje'), 'mileram');
    assert.equal(attr('Vrhnje za kuhanje 200 g Lagano, Brzo i Fino', 'vrsta', 'vrhnje'), 'za kuhanje');
    assert.equal(attr('Šlag u spreju biljni 250ml Bianca', 'vrsta', 'vrhnje'), 'šlag');
  });

  it('is not a dish made with cream', () => {
    assert.notEqual(idOf('PAPRIKA U PAVLACI 18%  800g MI99', 'vrhnje'), 'vrhnje');
  });

  it('sorts the Amko group of cream, kajmak and cheese by name', () => {
    assert.equal(idOf('Kajmak Poljorad 200g', 'vrhnje', 'amko'), 'kajmak');
    assert.equal(idOf('Sir Happy Cow 140g', 'vrhnje', 'amko'), 'sir');
    assert.equal(idOf('Pavlaka Milkos 20% m.m. 180g', 'vrhnje', 'amko'), 'vrhnje');
  });

  it('finds kajmak and tells young from ripe', () => {
    assert.equal(idOf('Kajmak zreli Milakovic 1 kg', 'kajmak'), 'kajmak');
    assert.equal(attr('Kajmak zreli Milakovic 1 kg', 'vrsta', 'kajmak'), 'zreli');
    assert.equal(attr('Kajmak mladi 100 g President', 'vrsta', 'kajmak'), 'mladi');
  });

  it('finds kefir and whey, also under the yogurt group of Amko', () => {
    assert.equal(idOf('Kefir Meggle 2,8% m.m. 330g', 'jogurt', 'amko'), 'kefir');
    assert.equal(idOf('Surutka Milkos 0,1%mm 1l', 'jogurt', 'amko'), 'kefir');
    assert.equal(attr('Surutka 1 l Mljekara Padjeni', 'vrsta', 'kefir'), 'surutka');
    assert.equal(attr('Kefir jagoda 330g  Meggle', 'okus', 'kefir'), 'voćni');
    assert.equal(attr('KEFIR 2.8% 1kg MEGGLE', 'okus', 'kefir'), 'obični');
  });

  it('keeps yogurt as yogurt', () => {
    assert.equal(idOf('Jogurt Dukat 2,8% mm 500g', 'jogurt', 'amko'), 'jogurt');
  });
});

// Names the first rules put in the wrong category when they were tried on every
// product of the new Tropic categories.
describe('corrections found with the real product lists', () => {
  it('keeps candy with chocolate in it, and toy eggs, with the candy', () => {
    assert.equal(idOf('BOMBONA PUNJENA MLIJEKOM MEDOM I ČOKOLADOM  I LOV', 'bombone'), 'bombone');
    assert.equal(idOf('BOMBONE KAFA DELUXE 175g C&#038;H', 'bombone'), 'bombone');
    assert.equal(idOf('Jaje iznenađenja sa slatkišima PP', 'bombone'), 'bombone');
    assert.equal(idOf('Jaja kokošja M 10/1 Koka-kik', 'jaja'), 'jaja');
  });

  it('keeps chocolate bars with a biscuit, coffee or a short name in chocolate', () => {
    assert.equal(idOf('COK.MLIJECNA SA KEKSOM 85G,STARK', 'cokolada'), 'cokolada');
    assert.equal(idOf('ČOKOLADA MLIJEČNA GRAND KAFA 184g NŽ', 'cokolada'), 'cokolada');
    assert.equal(idOf('ČOK. CRNOMORSKA SO, PEKAN I INDIJSKI ORAH 110g CHO', 'cokolada'), 'cokolada');
    assert.notEqual(idOf('Čokolada vruća Ciobar x5kom', 'cokolada'), 'cokolada');
  });

  it('keeps pastries with chocolate and salty biscuits in the right place', () => {
    assert.equal(idOf('ČOKO PITICE KAKAO SA MARSHMALLOW FILOM 138g MEDELA', 'keksi'), 'keksi');
    assert.equal(idOf('KROFNA PUNJENA ČOKOLADOM 210g RUGGERI 5/1', 'keksi'), 'keksi');
    assert.equal(idOf('KEKS PLAZMA SLANA MASLINA I SIR 140G', 'grickalice'), 'grickalice');
    assert.notEqual(idOf('Namaz masni 400g Apetito', 'sir'), 'keksi');
  });

  it('keeps snacks with butter, oil or cheese flavour in snacks, and spreads out', () => {
    assert.equal(idOf('Kukuruz kokicar maslac 100 g Mogyi', 'grickalice'), 'grickalice');
    assert.equal(idOf('Kukuruz micro pop kokičar maslac Mogyi 100g', 'grickalice'), 'grickalice');
    assert.notEqual(idOf("Reese'S Minis Unwrapped Peanut Butter Cups 90g", 'cokolada'), 'maslac');
    assert.equal(idOf('ČIPS SA MASLINOVIM ULJEM 130g,AMICA', 'grickalice'), 'grickalice');
    assert.equal(idOf('GRICKALICE OD SIRA 50g MEXICAN CHILLI', 'grickalice'), 'grickalice');
    assert.equal(idOf('Hljebne grickalice Bake Rolls BRAN Chilli 80g', 'grickalice'), 'grickalice');
    assert.equal(idOf('PERECE PRELIVENE ČOKOLADOM 80g PAKEL', 'grickalice'), 'grickalice');
    assert.equal(idOf('ČIPSI JOGURT &#038; TRAVE 70g MARBO', 'grickalice'), 'grickalice');
    assert.notEqual(idOf('Kikiriki maslac sa komadicima 227g', 'grickalice'), 'grickalice');
  });

  it('keeps drinks, instant coffee and baking mixes out of the sweets', () => {
    assert.notEqual(idOf('Mliječni napitak čokolada 400 g Muller'), 'cokolada');
    assert.equal(idOf('Napitak proteinski cok-ban 0,5l', 'mlijeko'), 'mlijeko');
    assert.equal(idOf('Napitak proteinski keks 0,5l', 'mlijeko'), 'mlijeko');
    assert.equal(idOf('NESCAFE 3U1 DARK CHOCO 16g, NESCAFE', 'kafa'), 'kafa');
    assert.equal(idOf('NESCAFE 3u1 CREAMY LATTE (10x15g) 150g N', 'kafa'), 'kafa');
    assert.equal(idOf('MJEŠAVINA ZA KOLAČE BEZ GLUTENA 1000g BA', 'brasno'), 'brasno');
    assert.equal(idOf('Kolac slavski Pekara Blagojevic', 'hljeb'), 'hljeb');
  });

  it('keeps pizza cheese as cheese, and sauces and peppers in cream out of both', () => {
    assert.equal(idOf('Sir pizza mozzarella 450g', 'sir'), 'sir');
    assert.equal(idOf('Sir Pizza 1kg Wime', 'sir'), 'sir');
    assert.notEqual(idOf('Pizza sa sirom 400g', 'sir'), 'sir');
    assert.equal(idOf('UMAK OD SIRA 250ml THOMY', 'vrhnje'), undefined);
  });
});
