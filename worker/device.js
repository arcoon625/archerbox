// The browser cookie is only a continuity marker when D1 is unavailable.
// Never authorize an account action with these aliases. Rooms get unrelated,
// per-match aliases. Score import still requires the regular verified session.
export const savedPrefix='00000000-0000-f001-8000-';
export async function deviceAlias(request,room=''){
 const token=/(?:^|;\s*)archerbox_session=([a-f0-9]{64})(?:;|$)/.exec(request.headers.get('Cookie')||'')?.[1];
 if(!token)return '';
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('archerbox-device-v1/'+room+'/'+token));
 return Array.from(new Uint8Array(bytes).slice(0,16),n=>n.toString(16).padStart(2,'0')).join('');
}
