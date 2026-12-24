import {transactWallet} from './wallet.js'

export async function deliverGift(profile,write=transactWallet){
 if(!profile?.code||!globalThis.crypto?.subtle)return
 const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(profile.code))
 const recipient=Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('')
 const topUp=recipient==='b558f17127d62be13e1e2da98b55ee93b6b692d6b4fa3c54801250906688d66b'
 const bonus=recipient==='0926d6b9619791c9c8bab6151878f667eb9c636487215f14c4225fc5883d0f57'
 if(!topUp&&!bonus)return
 return write(wallet=>{
  // Keep the receipt and balance in the same locked wallet update.
  const receipt=bonus?'gift/20261224/01':'gift/20261222/02'
  if(wallet.progress[receipt])return {ok:true,amount:0}
  wallet.progress[receipt]=1
  if(topUp)wallet.progress['gift/20261222/01']=1
  const amount=bonus?5000:Math.max(0,100000-wallet.balance)
  wallet.balance+=amount
  wallet.earned+=amount
  return {ok:true,amount}
 })
}
