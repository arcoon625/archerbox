import {PACKS,CARD_BY_ID,CARDS_BY_RARITY,FOSSIL_PACK_COVERS,RARITIES} from './cards.js?v=fossils1';

export function wrapper(pack){
 const i=PACKS.indexOf(pack),tier=pack.first+pack.odds.length-1;
 const pool=CARDS_BY_RARITY[tier];
 const cover=CARD_BY_ID.get(FOSSIL_PACK_COVERS[pack.id])||pool[i%pool.length];
 return `<div aria-hidden="true" class="foilBag" style="--foil:${RARITIES[tier].color}">
  <div class="crimp"></div>
  <div class="bagPrint">
   <img src="${cover.image}" loading="lazy" alt="">
   <div class="brandWild">WILDLIFE<span>SHOWDOWN</span></div>
   <div class="bagTitle">${pack.name}</div>
   <div class="bagStrip">Nº ${String(i+1).padStart(2,'0')}　✦　${pack.count} CARDS</div>
  </div><div class="crimp"></div>
 </div>`;
}

// Present the saved pull in rarity order. Replays never request more cards.
export function opening(content,pack,ids,animalCard,finish){
 const cards=ids.map(id=>CARD_BY_ID.get(id)).sort((a,b)=>a.rarity-b.rarity);
 const dialog=content.closest('dialog');
 let index=0;
 function show(){
  const card=cards[index],rank=card.rarity,tier=RARITIES[rank];
  const delay=(index===0?1.05:0)+.13*rank;
  const particles=Array.from({length:rank?6+rank*rank:0},(_,i)=>{
   const theta=i*2.39996,dist=28+(i*17%35);
   return `<i style="--x:${dist*Math.cos(theta)}vmin;--y:${dist*Math.sin(theta)}vmin;--lag:${(i%10)*.045}s;--turn:${i*47}deg"></i>`;
  }).join('');
  dialog.querySelector('#packNote').textContent='Card '+(index+1)+' of '+cards.length+' · Saved to collection';
  content.innerHTML=`<div class="unbox rank${rank}" style="--glow:${tier.color};--delay:${delay}s">
   <div class="fx" aria-hidden="true">
    ${rank>=2?'<div class="shock"></div>':''}
    ${rank>=3?'<div class="sunburst"></div>':''}
    ${rank>=4?'<div class="spotlights"></div>':''}
    ${rank>=5?'<div class="orbit"></div>':''}
    ${rank===6?'<div class="fracture"></div>':''}
    ${rank>=7?'<div class="galaxy"></div>':''}
    ${rank===8?'<div class="vortex"></div>':''}
    ${particles}
   </div>
   <div class="wildPrize" aria-live="polite">
    <div class="wildTier">${rank>=4?'✦ ':''}${tier.name}${rank>=4?' ✦':''}</div>
    ${animalCard(card).replace('loading="lazy"','loading="eager"')}
   </div>
   ${index===0?wrapper(pack):''}
  </div>
  <div class="openControls"><button class="quiet" data-skip>Skip all</button><button class="primary" data-next>${index===cards.length-1?'See all cards':'Next card →'}</button></div>`;
  dialog.scrollTop=0;
  content.querySelector('[data-skip]').onclick=finish;
  const next=content.querySelector('[data-next]');
  next.onclick=()=>{if(++index<cards.length)show();else finish()};
  next.focus({preventScroll:true});
 }
 show();
}
