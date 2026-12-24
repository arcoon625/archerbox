import test from 'node:test';
import assert from 'node:assert/strict';
import {deliverGift} from '../public/economy/gift.js';
import {restoreWallet} from '../public/economy/rules.js';

test('gift adds to the verified wallet once, including after spending and reopening',async t=>{
 let wallet=restoreWallet(null);
 Object.assign(wallet,{earned:104,spent:30,balance:74});
 const write=fn=>fn(wallet);
 await deliverGift({name:'Henry',code:'unrelated'},write);
 assert.equal(wallet.balance,74);
 // Supply the verified fingerprint without putting a player's code in the repo.
 const digest=t.mock.method(crypto.subtle,'digest',async()=>Buffer.from('0926d6b9619791c9c8bab6151878f667eb9c636487215f14c4225fc5883d0f57','hex'));
 const profile={code:'test-only'};
 assert.equal((await deliverGift(profile,write)).amount,5000);
 assert.equal(wallet.balance,5074);
 assert.equal(wallet.earned,5104);
 assert.equal(wallet.spent,30);
 wallet.balance-=20;wallet.spent+=20;
 wallet=restoreWallet(JSON.parse(JSON.stringify(wallet)));
 assert.equal((await deliverGift(profile,write)).amount,0);
 assert.equal(wallet.balance,5054);
 digest.mock.mockImplementation(async()=>Buffer.from('b558f17127d62be13e1e2da98b55ee93b6b692d6b4fa3c54801250906688d66b','hex'));
 wallet=restoreWallet(null);
 assert.equal((await deliverGift(profile,write)).amount,100000);
 assert.equal((await deliverGift(profile,write)).amount,0);
});
