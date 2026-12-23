export const park=[
 ['stego','Stegosaurus','Fern Meadow',0,2,3],
 ['raptor','Velociraptor','Raptor Ridge',100,5,4],
 ['trike','Triceratops','Horn Valley',450,12,5],
 ['anky','Ankylosaurus','Boulder Basin',1400,25,6],
 ['brachio','Brachiosaurus','Giant Lagoon',4300,55,7],
 ['trex','T. rex','Rex Summit',12500,130,8]
].map(([id,name,zone,price,rate,need])=>({id,name,zone,price,rate,need}));
export const fresh=()=>({cash:0,levels:park.map(()=>0),fossils:0,dug:[],tiles:[],shop:0,eggs:0});
export const count=g=>g.levels.filter(Boolean).length;
export const income=g=>Math.round(g.levels.reduce((total,n,i)=>total+n*park[i].rate,0)*(1+.25*g.shop));
export const cost=(g,i)=>park[i].rate*18*g.levels[i]**2;
export const shopCost=g=>180*4**g.shop;
export function act(g,action,i){
 const n=count(g),next=park[n];
 if(action==='dig'&&next&&g.fossils<next.need){
  if(!g.tiles.length){
   g.tiles=Array.from({length:12},(_,j)=>j<next.need?'bone':j===next.need?'amber':'rock');
   for(let k=11;k>0;k--){const l=Math.floor(Math.random()*(k+1));[g.tiles[k],g.tiles[l]]=[g.tiles[l],g.tiles[k]]}
  }
  if(!g.tiles[i]||g.dug.includes(i))return false;
  g.dug.push(i);
  const type=g.tiles[i];
  if(type==='bone')g.fossils++;
  else g.cash+=(type==='amber'?12:2)*(n+1);
  return type;
 }
 if(action==='hatch'&&i===n&&next&&g.cash>=next.price&&g.fossils===next.need){
  g.cash-=next.price;g.levels[n]=1;g.fossils=0;g.tiles=[];g.dug=[];g.eggs++;
 }else if(action==='upgrade'&&g.levels[i]>0&&g.levels[i]<4&&g.cash>=cost(g,i)){
  g.cash-=cost(g,i);g.levels[i]++;
 }else if(action==='shop'&&g.shop<4&&g.cash>=shopCost(g)){
  g.cash-=shopCost(g);g.shop++;
 }else return false;
 return true;
}
