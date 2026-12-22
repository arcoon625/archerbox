import {transactWallet} from './wallet.js'

export async function deliverGift(profile,write=transactWallet){
 if(!profile?.code||!globalThis.crypto?.subtle)return
 const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(profile.code))
 const recipient=Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('')
 if(recipient!=='b558f17127d62be13e1e2da98b55ee93b6b692d6b4fa3c54801250906688d66b')return
 return write(wallet=>{
  // Keep the receipt and balance in the same locked wallet update.
  const receipt='gift/20261222/01'
  if(wallet.progress[receipt])return {ok:true,amount:0}
  wallet.progress[receipt]=1
  wallet.balance+=500
  wallet.earned+=500
  return {ok:true,amount:500}
 })
}
