const path='/api/session/transfer';
const digest=async data=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(data))),n=>n.toString(16).padStart(2,'0')).join('');
const marker='archerbox-outgoing-move';
async function api(body){
 const r=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),cache:'no-store'});
 const data=await r.json();
 if(!r.ok)throw Object.assign(Error(data.error||'Could not connect. Try again.'),{status:r.status});
 return data;
}
export async function exportPlayer(){
 const saves=[];
 for(let i=0;i<localStorage.length;i++){
  const key=localStorage.key(i);
  if(key!==marker&&!key.startsWith('__archerbox_')&&!key.startsWith('archerbox-save:'))saves.push([key,localStorage.getItem(key)]);
 }
 const content=JSON.stringify(saves);
 const proof=await api({action:'prepare',digest:await digest(content)});
 localStorage.setItem(marker,String(proof.expires));
 const link=document.createElement('a');
 link.href=URL.createObjectURL(new Blob([JSON.stringify({...proof,content})],{type:'application/octet-stream'}));
 link.download='My-player.archerbox';link.click();
 setTimeout(()=>URL.revokeObjectURL(link.href),30000);
 return proof.expires;
}
export async function cancelTransfer(){
 await api({action:'cancel'});localStorage.removeItem(marker);
}

// Stage a new generation first. A full disk or bad file never consumes a claim.
// A claim can only be made on the username screen, with no signed-in player.
export async function importPlayer(file){
 if(!file||file.size>24*1024*1024)throw Error('Choose your .archerbox file.');
 const {secret,content}=JSON.parse(await file.text()),saves=JSON.parse(content);
 if(typeof secret!=='string'||!Array.isArray(saves)||saves.some(row=>!Array.isArray(row)||row.length!==2||row.some(v=>typeof v!=='string')||!row[0]||row[0].startsWith('__archerbox_')))throw Error('Invalid transfer file.');
 const {rawStorage:raw,EPOCH,PENDING}=window.archerboxRuntime;
 if(raw.getItem(PENDING))throw Error('Finish restarting your old player first.');
 const epoch=crypto.randomUUID(),prefix='archerbox-save:'+epoch+':';
 const proof=await digest(content);
 const {player}=await api({action:'stage',secret,digest:proof});
 const incoming='__archerbox_incoming_move';
 let claiming=false;
 try{
  raw.setItem(incoming,JSON.stringify({epoch,player}));
  for(const [key,value] of saves)raw.setItem(prefix+key,value);
  raw.setItem(prefix+'__archerbox_ready',epoch);
  claiming=true;
  await api({action:'claim',secret,digest:proof});
 }catch(e){
  if(claiming&&(!e.status||e.status>=500)){
   // A dropped connection may mean the server already moved this player.
   // Let the signed-in page check the new cookie before clearing the saves.
   location.replace('/');return;
  }
  for(const [key] of saves)raw.removeItem(prefix+key);
  raw.removeItem(prefix+'__archerbox_ready');raw.removeItem(incoming);throw e;
 }
 raw.removeItem(prefix+'__archerbox_ready');raw.setItem(EPOCH,epoch);raw.removeItem(incoming);
 location.replace('/');
}
