// Toyota fixture: parallelum.com.br/fipe/api/v1/carros/marcas/56/modelos, 2026-12-05.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const extract=p=>fs.readFileSync(p,'utf8').split('/* CREDITI_FIPE_SEARCH_START */')[1].split('/* CREDITI_FIPE_SEARCH_END */')[0];
const helper=extract('app-source.jsx');assert.equal(extract('app.js'),helper);
const context={AbortController,setTimeout,clearTimeout,fetch:()=>{throw Error('unexpected request')}};vm.createContext(context);vm.runInContext(helper,context);
const fixture=JSON.parse(fs.readFileSync('tests/fixtures/toyota-modelos.json','utf8'));
const search=q=>context.creditFiltrarFipe(fixture,q);
assert.equal(search('').length,223);
const matches=search('Hilux 4x4 SW4');assert(matches.length>10);assert(matches.some(x=>x.codigo===2273));assert(matches.some(x=>x.codigo===9662));
assert.deepEqual(search('sw4 HILUX 4 × 4'),matches);assert(matches.every(x=>/Hilux/i.test(x.nome)&&/SW4/i.test(x.nome)&&/4x4/i.test(x.nome)));
assert.equal(context.creditFiltrarFipe([{nome:'Citroën C4'}],'citroen').length,1);
assert(search('sw4 4x2').every(x=>!matches.some(m=>m.codigo===x.codigo))); 
const tick=()=>new Promise(r=>setImmediate(r));
(async()=>{
 let rows,status,url,signal;
 const setRows=x=>rows=x,setStatus=x=>status=x;
 let cleanup=context.creditCarregarModelos('https://example.test','Carro','',setRows,setStatus);assert.equal(rows.length,0);cleanup();
 context.fetch=async(u,o)=>{url=u;signal=o.signal;return{ok:true,json:async()=>({modelos:fixture})}};
 cleanup=context.creditCarregarModelos('https://example.test','Carro','56',setRows,setStatus);assert.equal(status,'loading');await tick();assert.equal(status,'ready');assert.equal(rows.length,223);assert.equal(url,'https://example.test/carros/marcas/56/modelos');cleanup();assert(signal.aborted);
 context.fetch=async(u)=>{url=u;return{ok:false}};
 cleanup=context.creditCarregarModelos('https://example.test','Moto','80',setRows,setStatus);await tick();assert.equal(status,'error');assert.equal(rows.length,0);assert(url.includes('/motos/'));cleanup();
 let resolve;context.fetch=()=>new Promise(r=>resolve=r);
 cleanup=context.creditCarregarModelos('https://example.test','Carro','56',setRows,setStatus);cleanup();status='next-brand';resolve({ok:true,json:async()=>({modelos:fixture})});await tick();assert.equal(status,'next-brand');assert.equal(rows.length,0);
 console.log('PASS: full 223-model list, '+matches.length+' SW4 4x4 matches, flexible terms, accents, API failure and stale-request cancellation.');
})().catch(e=>{console.error(e);process.exitCode=1});
