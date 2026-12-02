import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseCoordinates} from '../src/coordinates.js';
test('accepts signed decimal coordinates including Arabic digits',()=>{
  assert.deepEqual(parseCoordinates('٣١٫٢١٤٣٩','٢٩٫٩١٩٤٣'),{lat:31.21439,lng:29.91943});
  assert.deepEqual(parseCoordinates('-22.9','-43.2'),{lat:-22.9,lng:-43.2});
});
test('rejects out-of-range, empty and non-numeric coordinates',()=>{
  for(const [a,b] of [['','0'],['85','0'],['0','181'],['NaN','0'],['1e2','0'],['10 20','30']])assert.equal(parseCoordinates(a,b),null);
});
