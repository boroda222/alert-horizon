import test from 'node:test';import assert from 'node:assert/strict';import {normalizeRSO} from '../src/worker.js';
const now=Date.parse('2026-12-26T12:00:00Z');
test('active air warning',()=>{const a=normalizeRSO({newses:[{voivodeship:'podkarpackie',powiat:'rzeszowski',category:'Atak z powietrza',validFrom:'2026-12-26T11:00:00Z',validTo:'2026-12-26T13:00:00Z'}]},now);assert.equal(a[0].type,'air')});
test('expired warning rejected',()=>assert.throws(()=>normalizeRSO({newses:[{voivodeship:'podkarpackie',validFrom:'2026-12-25T11:00:00Z',validTo:'2026-12-25T13:00:00Z'}]},now)));
test('missing validity never all clear',()=>assert.throws(()=>normalizeRSO({newses:[{title:'Atak z powietrza',voivodeship:'lubelskie'}]},now)));
test('drill not air',()=>{const a=normalizeRSO({newses:[{voivodeship:'lubelskie',title:'Trening - atak z powietrza',validFrom:'2026-12-26T11:00:00Z',validTo:'2026-12-26T13:00:00Z'}]},now);assert.equal(a[0].type,'other')});
test('empty list valid',()=>assert.deepEqual(normalizeRSO({newses:[]},now),[]));
