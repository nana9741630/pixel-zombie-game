import test from 'node:test';import assert from 'node:assert/strict';
import {createTravelerProfiles} from '../legacy/title/traveler-profiles.js';
const storage=()=>{const data=new Map();return {getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value),data};};
test('old traveler progress is retained and new travelers use independent persistent save keys',()=>{
 const s=storage(),old=JSON.stringify({day:8,gold:789,avatar:{hair:'long'}});s.setItem('afterlight-v1',old);s.setItem('afterlight-profile-v1',JSON.stringify({name:'原旅人'}));const profiles=createTravelerProfiles(s);assert.equal(profiles.list()[0].name,'原旅人');assert.equal(profiles.list()[0].day,8);const second=profiles.create('另一位');assert.notEqual(second.saveKey,'afterlight-v1');s.setItem(second.saveKey,JSON.stringify({day:2,gold:42}));assert.equal(s.getItem('afterlight-v1'),old);assert.equal(createTravelerProfiles(s).active().name,'另一位');profiles.select('legacy');assert.equal(createTravelerProfiles(s).active().day,8);assert.equal(profiles.list().length,2);
});
test('invalid names and failed metadata writes never overwrite existing traveler saves',()=>{
 const s=storage(),p=createTravelerProfiles(s);for(const name of ['', '字'.repeat(17),'\u0000'])assert.throws(()=>p.create(name));const first=p.create('第一位');for(let i=1;i<8;i++)p.create('旅人'+i);assert.throws(()=>p.create('第九位'),/八位/);assert.throws(()=>p.select('invalid'));assert.equal(p.list().length,8);assert.equal(first.saveKey,'afterlight-v1');
 const full={getItem:s.getItem,setItem:()=>{throw new Error('QuotaExceeded');}},blocked=createTravelerProfiles(full);assert.throws(()=>blocked.select('legacy'),/Quota/);assert.equal(s.getItem('afterlight-v1'),null);
});
test('multiple offline travelers work when randomUUID is unavailable',()=>{
 const original=Object.getOwnPropertyDescriptor(globalThis,'crypto');
 Object.defineProperty(globalThis,'crypto',{value:{getRandomValues:bytes=>{for(let i=0;i<bytes.length;i++)bytes[i]=Math.floor(Math.random()*256);return bytes;}},configurable:true});
 try{const s=storage(),profiles=createTravelerProfiles(s);profiles.create('第一位');const second=profiles.create('第二位');assert.match(second.id,/^p_[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/);assert.equal(createTravelerProfiles(s).active().name,'第二位');}finally{if(original)Object.defineProperty(globalThis,'crypto',original);else delete globalThis.crypto;}
});
