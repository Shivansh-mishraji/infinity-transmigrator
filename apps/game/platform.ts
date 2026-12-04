// Optional packaged Android bridge. The PWA and portable PC edition do not depend on it.
type NativeBridge={postMessage:(message:string)=>void;onmessage:((event:{data:string})=>void)|null};
const bridge=(window as Window&{infinityNative?:NativeBridge}).infinityNative;
export const nativeAvailable=location.origin==='https://appassets.androidplatform.net'&&Boolean(bridge);
type Reply={id:string;ok:boolean;cancelled?:boolean;data?:string;error?:string};
let sequence=0,pending:{id:string;resolve:(value:Reply)=>void;reject:(error:Error)=>void}|undefined;
if(nativeAvailable&&bridge)bridge.onmessage=event=>{
 try{
  const reply=JSON.parse(event.data) as Reply;
  if(!pending||reply.id!==pending.id)return;
  const request=pending;pending=undefined;
  if(reply.ok)request.resolve(reply);else request.reject(new Error(reply.error||'Android file operation failed'));
 }catch{const request=pending;pending=undefined;request?.reject(new Error('Invalid Android file response'));}
};
export function nativeFile(type:'read'|'write',data?:string):Promise<Reply>{
 if(!nativeAvailable||!bridge)return Promise.reject(new Error('Native file adapter unavailable'));
 if(pending)return Promise.reject(new Error('Finish the current file operation first'));
 return new Promise((resolve,reject)=>{
  const id=String(++sequence);pending={id,resolve,reject};
  try{bridge.postMessage(JSON.stringify({id,type,data}));}catch(error){pending=undefined;reject(error);}
 });
}
let suspended=false;
window.addEventListener('infinity-suspend',()=>{suspended=true;});
window.addEventListener('infinity-resume',()=>{suspended=false;});
export const nativeSuspended=()=>suspended;
