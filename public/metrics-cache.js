// Only share results within this open page. Keep a bounded set of recent
// searches and coalesce identical requests while a response is in flight.
export function reportCache(load,clock=Date.now){
 const entries=new Map();
 function get(params){
  const key=new URLSearchParams(params).toString();
  const found=entries.get(key);
  if(found&&clock()<found.expires)return found.value;
  entries.delete(key);
  if(entries.size>=32)entries.delete(entries.keys().next().value);
  const value=load(key).catch(error=>{
   if(entries.get(key)?.value===value)entries.delete(key);
   throw error;
  });
  entries.set(key,{value,expires:clock()+60000});
  return value;
 }
 return {get,clear:()=>entries.clear()};
}
