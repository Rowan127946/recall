import test from 'node:test';
import assert from 'node:assert/strict';
import { markNumber, markPoints, markChoice } from '../js/marking.js';
import { convert } from '../js/units.js';

const mark = (value, unit, typed, typedUnit = '', tolerance = 2) => markNumber({ value, unit, tolerance }, typed, typedUnit).result;
const close = (a, b) => assert.ok(a !== null && Math.abs(a / b - 1) < 1e-3, `${a} is not ${b}`);

test('rounding is allowed up to the limit', () => {
  assert.equal(mark('412530', 'au', '412 000', 'au'), 'right');
  assert.equal(mark('100', 'K', '102', 'K'), 'right');
  assert.equal(mark('100', 'K', '102.1', 'K'), 'wrong');
  assert.equal(mark('100', 'K', '101', 'K', 0), 'wrong');
  assert.equal(mark('-5', 'K', '−5', 'K'), 'right');
  assert.equal(mark('0', '', '0'), 'right');
  assert.equal(mark('0', '', '0.1'), 'wrong');
});
test('other units of the same kind are accepted', () => {
  assert.equal(mark('1', 'pc', '3.26', 'ly'), 'right');
  assert.equal(mark('1', 'pc', '3.086e13', 'km'), 'right');
  assert.equal(mark('1', 'pc', '206265 au'), 'right');
  assert.equal(mark('300000', 'km/s', '3×10⁸', 'm s^-1'), 'right');
  assert.equal(mark('1.4', 'M_sun', '2.8e30', 'kg'), 'right');
});
test('missing and wrong units', () => {
  assert.equal(mark('1', 'pc', '1'), 'partly');
  assert.equal(mark('1', 'pc', '1', 'kg'), 'wrong');
  assert.equal(mark('1', 'pc', '5'), 'wrong');
  assert.equal(mark('2', '', '2', 'm'), 'partly');
  assert.equal(mark('1', 'pc', ''), 'wrong');
  assert.equal(mark('1', 'pc', 'one'), 'wrong');
});
test('units convert correctly', () => {
  close(convert('Jy', 'W m^-2 Hz^-1'), 1e-26);
  close(convert('Jy', 'W/m²/Hz'), 1e-26);
  close(convert('Mpc', 'light-years'), 3.2616e6);
  close(convert('km/s/Mpc', 's^-1'), 3.2408e-20);
  close(convert('km s⁻¹ Mpc⁻¹', '1/s'.slice(1)), 3.2408e-20);
  close(convert('J/(kg K)', 'm^2 s^-2 K^-1'), 1);
  close(convert('$M_\\odot$', 'solar masses'), 1);
  close(convert('erg/s', 'W'), 1e-7);
  close(convert('degrees', 'arcsec'), 3600);
  close(convert('Gyr', 'years'), 1e9);
  close(convert('kilometres per second', 'm/s'), 1000);
  close(convert('MeV', 'J'), 1.602e-13);
  close(convert('nm', 'Å'), 10);
  close(convert('widgets', 'Widgets'), 1);
  assert.equal(convert('m', 's'), null);
  assert.equal(convert('mK', 'MK') === 1, false);
  assert.equal(convert('widgets', 'm'), null);
});
test('key points: all, some, none, or mark it yourself', () => {
  assert.deepEqual([[3, 3], [1, 3], [0, 3], [0, 0]].map(([a, b]) => markPoints(a, b).result), ['right', 'partly', 'wrong', null]);
});
test('multiple choice', () => assert.deepEqual(['a', 'b'].map(o => markChoice({ right: 'a' }, o).result), ['right', 'wrong']));
