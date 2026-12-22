// Shared by local and server matches so the announcer and overhead tags agree.
const handles=['DriftKid7','VexOnTop','NovaByte','xFrostyy','JukeKing','PixelAce','Zyro_99','ItsMochi','WavyKai','LilClutch','EchoRush','NoScopeZ','SkyBlox','ImSlippy','RizzBolt','LunaXP','Dash_404','ZenithX','VoidVibe','StarMint','KozyKicks','MixTape8','CloudFN','MrLaggy','NeonNox','AceMode','RareDrop','SodaPopX','Glitch_IQ','KodaPlays','TacoFlex','ZeroPing']
export const botName=i=>handles[i%handles.length]
export const botNames=(count,start=0)=>Array.from({length:count},(_,i)=>botName(i+start))

// Compact portrait for games where the opposing player is a coach or a pilot.
export function icon(id){
 const skin=['#bf784d','#ffd09b','#804427','#df955e'][id%4]
 const pop=['#ffaf37','#70f2d2','#fd91cb','#8ecfff','#cdacff'][id%5]
 return `<svg aria-hidden="true" viewBox="0 0 48 48" style="width:1.65em;height:1.65em;vertical-align:middle;margin-right:4px">
 <circle cx="24" cy="24" r="23" fill="#162033" stroke="${pop}" stroke-width="2"/>
 <path fill="${pop}" d="M8 38Q24 24 40 38Q24 54 8 38"/>
 <rect x="10" y="10" width="28" height="27" rx="11" fill="${skin}"/>
 <path fill="${id%2?'#32263b':'#754832'}" d="M9 22Q6 5 24 5T39 22L31 14 23 19 21 15Z"/>
 <path stroke="#201a23" stroke-width="3" stroke-linecap="round" fill="none" d="M18 22v2m12-2v2M20 30q4 4 8 0"/>
 <path stroke="${pop}" stroke-width="5" stroke-linecap="round" d="${id%2?'M9 21v7m30-7v7':'M11 13h29'}"/></svg>`
}
