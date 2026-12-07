import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { parseSize, sizeKey } from '../lib/size.ts';

describe('quantity and unit normalization', () => {
  it('turns 0.5 kg into 500 g', () => {
    const s = parseSize('Šećer u prahu 0,5 kg')!;
    assert.equal(s.label, '500 g');
    assert.equal(s.each, 500);
    assert.equal(s.eachUnit, 'g');
    assert.equal(sizeKey(s), '1x500g');
  });

  it('gives the same key for the same amount written differently', () => {
    assert.equal(sizeKey(parseSize('Šećer 0.5kg')), sizeKey(parseSize('Šećer 500 g')));
    assert.equal(sizeKey(parseSize('Voda 1,5 l')), sizeKey(parseSize('Voda 1500ml')));
    assert.equal(sizeKey(parseSize('Mlijeko 1l')), sizeKey(parseSize('Mlijeko 10 dl')));
  });

  it('keeps multipacks apart from single items', () => {
    const s = parseSize('Voda 6 x 1,5 l')!;
    assert.equal(s.label, '6 × 1.5 l');
    assert.equal(s.qty, 9); // total litres, used for the price per litre
    assert.equal(sizeKey(s), '6x1500ml');
    assert.notEqual(sizeKey(s), sizeKey(parseSize('Voda 1,5 l')));
  });

  it('reads pieces ("10/1", "30 kom")', () => {
    assert.equal(parseSize('Jaja M mase 53-63 g 10/1')!.label, '10 kom');
    assert.equal(sizeKey(parseSize('Jaja Biram "L" 30 kom folija')), '1x30kom');
  });

  it('ignores fat percentages', () => {
    assert.equal(sizeKey(parseSize('Mlijeko 2.8%m.m. 1 l')), '1x1000ml');
  });

  it('marks goods sold by weight', () => {
    const s = parseSize('Američka salata, kg')!;
    assert.equal(s.variableWeight, true);
    assert.equal(sizeKey(s), 'per-kg');
  });

  it('returns undefined when there is no size', () => {
    assert.equal(parseSize('Hljeb Manja mix'), undefined);
    assert.equal(sizeKey(undefined), null);
  });
});
