import {TEAMS} from '../touchdown-rush/teams.js'
import {teamRoster} from '../touchdown-rush/rosters.js'

export const tiers=['Normal','Uncommon','Rare','Epic','Mythical','Legendary','Iconic','GOAT']
export const value=[8,20,55,140,360,900,2300,6000]
export const packs=[
 ['Normal',0,1,120,3],['Common',0,3,320,7],['Uncommon',1,1,360,8],
 ['Pro',1,3,950,20],['Rare',2,1,1100,23],['All-Pro',2,3,2800,52],
 ['Epic',3,1,3200,60],['Elite',3,3,8100,140],['Mythical',4,1,9000,150],
 ['MVP',4,3,23000,340],['Legendary',5,1,25000,360],['Dynasty',5,3,64000,810],
 ['Iconic',6,1,70000,850],['Hall of Fame',6,3,175000,1900],['GOAT',7,1,200000,2100]
]
const pool=TEAMS.flatMap(t=>{
 const r=teamRoster(t.id)
 return [...r.offense,...r.defense].map(p=>({...p,position:p.position==='EDGE'?'DE':p.position,club:t.shortName}))
})
const legends=[
 ['Joe Montana','QB',16,'49ers'],['Peyton Manning','QB',18,'Colts'],['Barry Sanders','RB',20,'Lions'],
 ['Walter Payton','RB',34,'Bears'],['Jerry Rice','WR',80,'49ers'],['Randy Moss','WR',84,'Vikings'],
 ['Tony Gonzalez','TE',88,'Chiefs'],['Anthony Muñoz','LT',78,'Bengals'],['John Hannah','LG',73,'Patriots'],
 ['Mike Webster','C',52,'Steelers'],['Larry Allen','RG',73,'Cowboys'],['Forrest Gregg','RT',75,'Packers'],
 ['Reggie White','DE',92,'Packers'],['Joe Greene','DT',75,'Steelers'],['Lawrence Taylor','LB',56,'Giants'],
 ['Ray Lewis','LB',52,'Ravens'],['Deion Sanders','CB',21,'Cowboys'],['Ed Reed','S',20,'Ravens']
].map(([name,position,number,club],i)=>({name,position,number,club,shortName:name[0]+'. '+name.split(' ').slice(1).join(' '),id:'hof'+i,hof:true}))
const slots=pool.slice(0,22).map(p=>p.position)
export const cards=new Map()
const groups=tiers.map((_,tier)=>(tier>=6?legends:tier===5?[...pool,...legends]:pool).map(p=>{
 const key=tier+'-'+p.id,ovr=[67,72,77,82,87,92,96,99][tier]
 cards.set(key,{...p,key,tier,ovr})
 return key
}))
const pick=a=>a[Math.floor(Math.random()*a.length)]
export function starter(){
 const owned=slots.map((pos,i)=>pick(groups[0].filter((k,j)=>j%22===i)))
 return {owned,line:owned.map((_,i)=>i),cash:0,paid:{}}
}
export function valid(keys){
 return Array.isArray(keys)&&keys.length===22&&slots.every((pos,i)=>cards.get(keys[i])?.position===pos)&&new Set(keys.map(k=>cards.get(k).id)).size===22
}
export function applyRoster(r,keys){
 if(!valid(keys))return r
 const used=new Set()
 const players=keys.map((k,i)=>{
  const p=cards.get(k),v=p.ovr
  let number=p.number
  while(used.has(number))number=(number+1)%100
  used.add(number)
  return {...p,number,depthSlot:(i<11?r.offense:r.defense)[i%11].depthSlot,
    customTraits:{speed:v,hands:v,accuracy:v,finish:v,tackle:v,scouted:true,notes:[tiers[p.tier]+' · '+v+' OVR']}}
 })
 return {...r,offense:players.slice(0,11),defense:players.slice(11)}
}
export function buy(s,index,arch=false){
 const pack=packs[index]
 if(!pack||(!arch&&s.cash<pack[3]))return []
 if(!arch)s.cash-=pack[3]
 const result=Array.from({length:pack[2]},()=>pick(groups[Math.min(7,pack[1]+Number(Math.random()<.12))]))
 s.owned.push(...result)
 return result
}
export function equip(s,i){
 const p=cards.get(s.owned[i])
 if(!p)return
 const eligible=s.line.filter(j=>cards.get(s.owned[j]).position===p.position)
 const old=eligible.find(j=>cards.get(s.owned[j]).id===p.id)??eligible.sort((a,b)=>cards.get(s.owned[a]).tier-cards.get(s.owned[b]).tier)[0]
 s.line[s.line.indexOf(old)]=i
}
export function recycle(s,ids,trade){
 const t=cards.get(s.owned[ids[0]])?.tier
 if(t==null||ids.length!==(trade?5:1)||new Set(ids).size!==ids.length||ids.some(i=>!Number.isInteger(i)||s.line.includes(i)||cards.get(s.owned[i])?.tier!==t)||trade&&t===7)return
 s.owned=s.owned.filter((_,i)=>!ids.includes(i))
 s.line=s.line.map(i=>i-ids.filter(j=>j<i).length)
 if(!trade){s.cash+=value[t];return []}
 const k=pick(groups[t+1])
 s.owned.push(k)
 return [k]
}
