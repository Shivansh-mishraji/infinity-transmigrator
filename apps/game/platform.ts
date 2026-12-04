// Optional packaged Android bridge. The PWA and portable PC edition do not depend on it.
type NativeBridge={postMessage:(message:string)=>void;onmessage:((event:{data:string})=>void)|null};
const localOrigin=location.origin==='https://appassets.androidplatform.net';
// The dependency-free Android host uses an origin-targeted framework WebMessagePort.
// AndroidX hosts still use their existing injected WebMessageListener.
function frameworkBridge():NativeBridge|undefined{
 if(!localOrigin)return;
 let port:MessagePort|undefined,queued:string|undefined,timeout:number|undefined;
 const adapter:NativeBridge={
  onmessage:null,
  postMessage(message){
   if(port){port.postMessage(message);return;}
   if(queued)throw new Error('Native document channel not ready');
   queued=message;
   timeout=window.setTimeout(()=>{
    const raw=queued;queued=undefined;
    if(raw)adapter.onmessage?.({data:JSON.stringify({id:JSON.parse(raw).id,ok:false,error:'Android document channel unavailable'})});
   },8000);
  }
 };
 const connect=(event:MessageEvent)=>{
  if(event.data!=='INFINITY_NATIVE_DOCUMENT_CHANNEL_V1'||event.ports.length!==1)return;
  window.removeEventListener('message',connect);
  port=event.ports[0];port.onmessage=e=>adapter.onmessage?.({data:String(e.data)});
  port.start();if(timeout!==undefined)window.clearTimeout(timeout);
  if(queued){port.postMessage(queued);queued=undefined;}
 };
 window.addEventListener('message',connect);
 return adapter;
}
const bridge=(window as Window&{infinityNative?:NativeBridge}).infinityNative??frameworkBridge();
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
