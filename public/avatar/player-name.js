// Read the lobby's current profile once when a game opens.
function currentName(){
 try{
  const name=window.parent.document.getElementById('profileName')?.textContent.trim()
  if(name&&name!=='Player')return name
 }catch{}
 try{
  const name=JSON.parse(localStorage.getItem('archerbox-lobby-v1'))?.profile?.name
  if(typeof name==='string'&&name.trim())return name.trim()
 }catch{}
 return 'You'
}
export const playerName=currentName()
