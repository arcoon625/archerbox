import test from 'node:test';
import assert from 'node:assert/strict';
import {deliverGift} from '../public/economy/gift.js';
import {restoreWallet} from '../public/economy/rules.js';

const gift='gift/20261224/01';
const profile={code:'test-only'};
function recipient(t){
 // Simulate the verified profile without publishing a friend code.
 t.mock.method(crypto.subtle,'digest',async()=>Buffer.from('0926d6b9619791c9c8bab6151878f667eb9c636487215f14c4225fc5883d0f57','hex'));
}
test('reverse a delivered bonus once and preserve other earnings and purchases',async t=>{
 recipient(t);
 let wallet=restoreWallet(null);
 Object.assign(wallet,{earned:5104,spent:30,balance:5074,owned:['head-29']});
 wallet.progress[gift]=1;
 const write=fn=>fn(wallet);
 assert.equal((await deliverGift(profile,write)).amount,-5000);
 assert.equal(wallet.balance,74);
 assert.equal(wallet.earned,104);
 assert.equal(wallet.spent,30);
 wallet=restoreWallet(JSON.parse(JSON.stringify(wallet)));
 assert.equal((await deliverGift(profile,write)).amount,0);
 assert.equal(wallet.balance,74);
 assert.equal(wallet.progress[gift],1);
 assert.deepEqual(wallet.owned,['head-29']);
});
test('an unclaimed gift never changes the balance or becomes claimable on reload',async t=>{
 recipient(t);
 const wallet=restoreWallet(null);
 Object.assign(wallet,{earned:20,spent:3,balance:17});
 for(let i=0;i<2;i++)await deliverGift(profile,fn=>fn(wallet));
 assert.equal(wallet.balance,17);
 assert.equal(wallet.earned,20);
 assert.equal(wallet.progress[gift],1);
});
test('spent coins never become debt or a deduction from future earnings',async t=>{
 recipient(t);
 for(const balance of [0,289]){
  let wallet=restoreWallet(null);
  Object.assign(wallet,{earned:5000,spent:5000-balance,balance});
  wallet.progress[gift]=1;
  await deliverGift(profile,fn=>fn(wallet));
  assert.equal(wallet.balance,0);
  assert.equal(wallet.earned,wallet.spent);
  wallet=restoreWallet(wallet);
  wallet.balance+=7;wallet.earned+=7;
  await deliverGift(profile,fn=>fn(wallet));
  assert.equal(wallet.balance,7);
 }
});
test('another profile with the same name is untouched and prior top-up still works',async t=>{
 const wallet=restoreWallet(null);
 const write=fn=>fn(wallet);
 wallet.progress[gift]=1;
 wallet.earned=wallet.balance=200;
 await deliverGift({name:'Henry',code:'unrelated'},write);
 assert.equal(wallet.balance,200);
 t.mock.method(crypto.subtle,'digest',async()=>Buffer.from('b558f17127d62be13e1e2da98b55ee93b6b692d6b4fa3c54801250906688d66b','hex'));
 assert.equal((await deliverGift(profile,write)).amount,99800);
 assert.equal((await deliverGift(profile,write)).amount,0);
});
