import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
function setup(share,{format='stories',write,decodeError=false}={}){
 const buttons={};let html='',revoked=0;const photoButtons=[0,1].map(i=>({dataset:{igCopyPhoto:String(i)}}));
 const panel={style:{},remove(){},set innerHTML(s){html=s},querySelector(s){return buttons[s]??={}},querySelectorAll(){return photoButtons}};
 const canvas={getContext:()=>({drawImage(){}}),toBlob(cb){cb(new Blob(['png-test'],{type:'image/png'}))}};
 class FakeImage{naturalWidth=800;naturalHeight=600;set src(v){queueMicrotask(()=>decodeError?this.onerror():this.onload())}}
 class ClipboardItem{constructor(data){this.data=data}}
 const context={Blob,URL:{createObjectURL:()=>'/test-blob',revokeObjectURL:()=>revoked++},Image:FakeImage,ClipboardItem,window:{},document:{createElement:t=>t==='canvas'?canvas:panel,body:{appendChild(){}}},navigator:{share,canShare:()=>true,clipboard:{writeText:async()=>{},...(write?{write}: {})}},fetch:()=>{throw Error('No server publication calls allowed')}};
 vm.runInNewContext(fs.readFileSync(new URL('../instagram-client.js',import.meta.url),'utf8'),context);
 const files=[{name:'car.jpg'},{name:'moto.jpg'}];context.window.CreditiInstagram.open({photos:[{url:'/media/car.jpg'},{url:'/media/moto.jpg'}],files,caption:'Crediti',format});
 return {buttons,photoButtons,files,html:()=>html,revoked:()=>revoked};
}
const tick=()=>new Promise(r=>setImmediate(r));
test('editor uses no fixed profile and share contains only files synchronously',async()=>{
 let data,calls=0,resolve;const f=setup(d=>{data=d;calls++;return new Promise(r=>resolve=r)});
 assert.equal(calls,0);assert.match(f.html(),/não consegue escolher ou verificar a conta/);assert.doesNotMatch(f.html(),/@crediti|marcelo|instagram.com\//);
 f.buttons['#ig-send'].onclick();assert.equal(calls,1);assert.deepEqual(Object.keys(data),['files']);assert.equal(data.files,f.files);
 f.buttons['#ig-send'].onclick();assert.equal(calls,1);resolve();await tick();
 assert.match(f.html(),/não confirma a publicação/);assert.doesNotMatch(f.html(),/Publicar agora/);
});
test('cancel and sync failures keep the editor usable',async()=>{
 let calls=0;const f=setup(()=>{calls++;throw Object.assign(Error('cancel'),{name:'AbortError'})});
 f.buttons['#ig-send'].onclick();assert.match(f.html(),/Envio cancelado/);f.buttons['#ig-send'].onclick();assert.equal(calls,2);
});
test('story copies selected image as promised PNG during tap, never shares or publishes',async()=>{
 let calls=0,items;const f=setup(()=>{throw Error('must not share')},{write:async data=>{calls++;items=data;await data[0].data['image/png']}});
 assert.match(f.html(),/Copiar foto 2/);f.photoButtons[1].onclick();assert.equal(calls,1);
 assert.deepEqual(Object.keys(items[0].data),['image/png']);assert.equal(typeof items[0].data['image/png'].then,'function');
 f.photoButtons[0].onclick();assert.equal(calls,1);await tick();
 assert.equal((await items[0].data['image/png']).type,'image/png');assert.equal(f.revoked(),1);assert.match(f.html(),/Foto 2 copiada/);
});
test('clipboard rejection never falls back to share or reports success',async()=>{
 const f=setup(()=>{throw Error('must not share')},{write:async data=>{await data[0].data['image/png'];throw Error('permission')}});f.photoButtons[0].onclick();await tick();assert.match(f.html(),/Nenhum envio foi feito/);assert.doesNotMatch(f.html(),/Foto 1 copiada/);
});
test('image decode failure revokes temporary URL and remains retryable',async()=>{
 let calls=0;const f=setup(()=>{throw Error('must not share')},{decodeError:true,write:async data=>{calls++;await data[0].data['image/png']}});f.photoButtons[0].onclick();await tick();assert.equal(f.revoked(),1);assert.match(f.html(),/Nenhum envio foi feito/);f.photoButtons[0].onclick();await tick();assert.equal(calls,2);
});
test('clipboard alternative is absent in feed and unsupported browsers',()=>{
 const f=setup(()=>{},{format:'feed',write:()=>{throw Error('must not copy')}});assert.doesNotMatch(f.html(),/Copiar foto|copiar e colar/);f.photoButtons[0].onclick();
 assert.doesNotMatch(setup(()=>{}).html(),/Copiar foto/);
});
test('share picker contains no fixed account URL or handle',()=>{
 const code=fs.readFileSync(new URL('../share-client.js',import.meta.url),'utf8');assert.doesNotMatch(code,/crediti\.oficial|marcelo\.credit|instagram\.com\//);assert.match(code,/Confira a conta desejada/);
});
