import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateMarqueeDuration,
  duplicateForInfiniteLoop,
  formatAzn,
  filterVillas,
  getStandaloneReactCode,
  getStandaloneVanillaHtmlCode,
} from './ticker';
import { VILLAS, SAMPLE_HOSTS, SAMPLE_CUSTOMERS } from '../data/villas';
import {
  validateAzerbaijaniPhone,
  formatAzerbaijaniPhoneInput,
  calculateLocalAvailabilityAndPrice,
} from '../services/api';

test('1. calculateMarqueeDuration scales with count and speed', () => {
  const normalDuration = calculateMarqueeDuration(6, 'normal');
  const fastDuration = calculateMarqueeDuration(6, 'fast');
  const slowDuration = calculateMarqueeDuration(6, 'slow');

  assert.equal(normalDuration, 36);
  assert.equal(fastDuration, 21);
  assert.equal(slowDuration, 54);
  assert.ok(slowDuration > normalDuration);
  assert.ok(normalDuration > fastDuration);
});

test('2. duplicateForInfiniteLoop correctly duplicates array for seamless loop', () => {
  const items = [1, 2, 3];
  const doubled = duplicateForInfiniteLoop(items, 2);
  assert.equal(doubled.length, 6);
  assert.deepEqual(doubled, [1, 2, 3, 1, 2, 3]);
  assert.deepEqual(duplicateForInfiniteLoop([]), []);
});

test('3. formatAzn formats currency with Manat symbol', () => {
  const formatted = formatAzn(450);
  assert.ok(formatted.includes('450'));
  assert.ok(formatted.includes('₼'));
});

test('4. filterVillas filters accurately by region, type, and pool', () => {
  const qabalaOnly = filterVillas(VILLAS, { region: 'Qəbələ' });
  assert.ok(qabalaOnly.length >= 1);
  assert.ok(qabalaOnly.every((v) => v.region === 'Qəbələ'));

  const saleOnly = filterVillas(VILLAS, { type: 'Satış' });
  assert.ok(saleOnly.every((v) => v.type === 'Satış'));

  const withPoolOnly = filterVillas(VILLAS, { hasPool: true });
  assert.ok(withPoolOnly.every((v) => v.hasPool));
});

test('5. 30 Hosts, 30 Customers, and 45 Villas dataset integrity (Kupça + 5 Gallery photos each)', () => {
  assert.equal(SAMPLE_HOSTS.length, 30, 'Must have exactly 30 sample Hosts');
  assert.equal(SAMPLE_CUSTOMERS.length, 30, 'Must have exactly 30 sample Customers');
  assert.equal(VILLAS.length, 45, 'Must have exactly 45 sample Villas');

  // Verify every host owns 1 or 2 villas
  for (const host of SAMPLE_HOSTS) {
    const owned = VILLAS.filter((v) => v.hostId === host.id);
    assert.ok(owned.length === 1 || owned.length === 2, `Host ${host.id} owns ${owned.length} villas`);
  }

  // Verify every villa has a unique Kupça code and 5 gallery photos
  const kupcaSet = new Set<string>();
  for (const villa of VILLAS) {
    assert.ok(villa.kupcaCode && villa.kupcaCode.startsWith('KUP-AZ-'), `Villa ${villa.id} missing Kupça`);
    kupcaSet.add(villa.kupcaCode);
    assert.equal(villa.galleryUrls?.length, 5, `Villa ${villa.id} must have 5 gallery photos`);
  }
  assert.equal(kupcaSet.size, 45, 'All 45 villas must have unique Kupça codes');
});

test('6. Azerbaijani mobile phone input formatter & validator (+994 and max 9 digits)', () => {
  const formattedInput = formatAzerbaijaniPhoneInput('+994 50 211 45 01 9999');
  assert.equal(formattedInput, '+994 50 211 45 01', 'Must truncate digits beyond 9');

  const validCheck = validateAzerbaijaniPhone('+994 50 211 45 01');
  assert.equal(validCheck.isValid, true);
  assert.equal(validCheck.normalized, '+994502114501');
  assert.equal(validCheck.subscriberDigitsCount, 9);

  const invalidOperator = validateAzerbaijaniPhone('+994 88 123 45 67');
  assert.equal(invalidOperator.isValid, false);

  const tooLong = validateAzerbaijaniPhone('+994 50 123 45 67 8');
  assert.equal(tooLong.isValid, false);
});

test('7. Interactive availability calendar & multi-night price calculator', () => {
  const villa = VILLAS[0]; // Qəbələ Tufandağ Chalet (350 AZN)
  const calc4Nights = calculateLocalAvailabilityAndPrice(villa, '2026-12-07', '2026-12-11'); // Mon-Fri (4 weekday nights)
  assert.equal(calc4Nights.nightsCount, 4);
  assert.equal(calc4Nights.discountPercent, 5);
  assert.equal(calc4Nights.subtotalAzn, 1400);
  assert.equal(calc4Nights.discountAzn, 70);
  assert.equal(calc4Nights.totalPriceAzn, 1330);
  assert.equal(calc4Nights.deposit20PercentAzn, 266);
});

test('8. code generator functions produce valid strings', () => {
  const reactCode = getStandaloneReactCode();
  const htmlCode = getStandaloneVanillaHtmlCode();
  assert.ok(reactCode.includes('marqueeScroll'));
  assert.ok(reactCode.includes('translate3d(-50%, 0, 0)'));
  assert.ok(htmlCode.includes('translate3d'));
});
