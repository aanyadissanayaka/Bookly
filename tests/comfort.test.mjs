import {test} from 'node:test';
import assert from 'node:assert/strict';
import {friendship,shuffledPairs,comfortPrefs,saveComfort,soundEffect} from '../public/comfort.js';
test('Friendship grows with reading and is capped',()=>{assert.equal(friendship(0).level,1);assert.equal(friendship(100).level,2);assert.equal(friendship(900).level,5);assert.equal(friendship(-1).xp,0);});
test('Memory game always has four pairs',()=>{const cards=shuffledPairs();assert.equal(cards.length,8);for(const v of new Set(cards))assert.equal(cards.filter(x=>x===v).length,2);});
test('Comfort settings are isolated by reader',()=>{const m=new Map();globalThis.localStorage={getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v)};saveComfort(1,{sound:true,gardenName:'Mochi 🌷'});assert.equal(comfortPrefs(1).sound,true);assert.equal(comfortPrefs(2).sound,false);delete globalThis.localStorage;});
test('Muted and reading-quiet sounds do not initialize audio',async()=>{globalThis.AudioContext=class{constructor(){throw Error('Unexpected audio')}};await soundEffect('happy',{sound:false});await soundEffect('sleep',{sound:true,quiet:true,volume:25},'cat',true);delete globalThis.AudioContext;});


test('Memory difficulty has exactly the requested pairs',()=>{for(const n of [4,6,8]){const cards=shuffledPairs(Math.random,n);assert.equal(cards.length,n*2);for(const v of new Set(cards))assert.equal(cards.filter(x=>x===v).length,2);}});
test('Sliding puzzle is solvable and rejects nonadjacent moves',async()=>{const {makePuzzle,movePuzzle}=await import('../public/comfort.js');for(let i=0;i<50;i++){const b=makePuzzle();assert.equal(new Set(b).size,9);const values=b.filter(Boolean);let inversions=0;for(let j=0;j<8;j++)for(let k=j+1;k<8;k++)if(values[j]>values[k])inversions++;assert.equal(inversions%2,0);}const b=[1,2,3,4,5,6,7,8,0];assert.equal(movePuzzle(b,0),b);assert.deepEqual(movePuzzle(b,7),[1,2,3,4,5,6,7,0,8]);});
