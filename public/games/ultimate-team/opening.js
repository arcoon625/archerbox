import {cards,packs,tiers} from './rules.js'

export function wrapper([name,t,n],i,color){
 return `<div class="sleeve" style="--metal:${color};--tilt:${i%2?'-':''}32deg">
 <div class="seal"></div>
 <div class="print">
 <span>★ ARCHERBOX ★</span>
 <svg viewBox="0 0 160 110" aria-hidden="true">
 <path fill="currentColor" d="M12 17L80 2 148 17 137 73 80 108 23 73Z"/>
 <path fill="#10182a" d="M18 21L80 7 142 21 132 70 80 101 28 70Z"/>
 <path stroke="currentColor" stroke-width="5" fill="none" d="M24 34L80 22 136 34M29 48L80 36 131 48M36 64L80 88 124 64"/>
 <g transform="rotate(-26 80 54)">
 <path d="M21 54Q80 -9 139 54Q80 117 21 54" stroke="#060d19" stroke-width="4" fill="currentColor"/>
 <path fill="#0007" d="M24 54Q80 86 136 54Q80 113 24 54"/>
 <path stroke="#0d1829" stroke-width="5" fill="none" d="M44 37Q40 54 44 71M116 37Q120 54 116 71M57 48H103M65 41V55M75 41V55M85 41V55M95 41V55"/>
 </g></svg>
 <div class="packTitle" style="font-size:${Math.min(20,115/name.length)}cqw">${name}</div>
 <span>ULTIMATE TEAM</span>
 <div class="series">VOL. ${String(i+1).padStart(2,'0')}　 /　 ${n} CARD${n>1?'S':''}</div>
 </div><div class="seal"></div></div>`
}

// Card art stays still. The wrapper, lights and stadium effects move around it.
export function openShow(box,packIndex,keys,tile,colors,finish,preview=false){
 const order=[...keys].sort((a,b)=>cards.get(a).tier-cards.get(b).tier)
 const pack=packs[packIndex]
 let index=0
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 function reveal(){
  const k=order[index],t=cards.get(k).tier
  const wait=reduced?0:index ? .4 : 1.05+t*.12
  const sparks=Array.from({length:t?6+t*t:0},(_,j)=>{
   const a=j*2.4,r=20+Math.random()*47
   return `<span class="spark" style="--x:${Math.cos(a)*r}vmin;--y:${Math.sin(a)*r}vmin;--spin:${j*49}deg;--lag:${Math.random()*.3}s"></span>`
  }).join('')
  box.innerHTML=`<div class="showcase" style="--ink:${colors[t]};--wait:${wait}s">
   <div class="openingTop">${preview?'PREVIEW · NO CARDS ADDED':pack[0]+' PACK'} · ${index+1} / ${order.length}</div>
   <div class="stage">
   ${t>=2?'<div class="ring"></div>':''}
   ${t>=3?'<div class="rays"></div>':''}
   ${t>=4?'<div class="beam"></div><div class="beam right"></div>':''}
   ${t>=5?'<div class="flood"></div>':''}
   ${t>=6?'<div class="halo"></div>':''}
   ${sparks}
   <div class="prize">${t===7?'<div class="crown">♛</div>':''}${tile(k)}<div class="rarity">${tiers[t]}</div></div>
   ${index?'':wrapper(pack,packIndex,colors[pack[1]])}
   </div>
   <div class="openingButtons"><button data-skip>Skip</button> <button class="go" data-next>${index+1<order.length?'Next card →':preview?'Back to packs':'View pulls →'}</button></div></div>`
  box.scrollTop=0
  box.querySelector('[data-skip]').onclick=finish
  box.querySelector('[data-next]').onclick=()=>++index<order.length?reveal():finish()
 }
 reveal()
}
