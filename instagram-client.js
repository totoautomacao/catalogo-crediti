(()=>{
 if(window.CreditiInstagram)return;
 let panel=null,current=null;
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c]));
 function close(){if(current?.busy)return;current=null;panel?.remove();panel=null}
 function render(){const c=current;if(!c)return;if(!panel){panel=document.createElement('div');panel.style.cssText='position:fixed;inset:0;z-index:300;background:#0009;display:flex;align-items:flex-end;justify-content:center;font-family:Inter,system-ui';document.body.appendChild(panel)}
  const canCopy=c.format==='stories'&&typeof ClipboardItem==='function'&&typeof navigator.clipboard?.write==='function';
  const supported=typeof navigator.share==='function'&&(!navigator.canShare||navigator.canShare({files:c.files}));
  panel.innerHTML=`<section aria-label="Editar no Instagram" style="width:100%;max-width:620px;max-height:92dvh;overflow:auto;background:#fff;border-radius:24px 24px 0 0;padding:20px"><div style="display:flex;justify-content:space-between;align-items:center"><strong style="font-size:20px">Editar ${c.format==='feed'?'Feed':'Stories'} no Instagram</strong><button id="ig-close" ${c.busy?'disabled':''} style="border:0;background:#eee;border-radius:12px;width:40px;height:40px" aria-label="Fechar edição do Instagram">×</button></div><p style="font-size:14px;line-height:1.5">Escolha Instagram no menu do celular. No Instagram, escolha ${c.format==='feed'?'Post':'Story'} e edite com música, emojis e texto antes de publicar.</p><div style="display:flex;gap:8px;overflow:auto">${c.photos.map((p,i)=>`<div style="flex:0 0 110px"><img alt="Foto ${i+1} selecionada do veículo" src="${esc(p.url)}" style="width:110px;height:110px;object-fit:contain;border:1px solid #ddd;border-radius:10px">${canCopy?`<button data-ig-copy-photo="${i}" ${c.busy?'disabled':''} style="width:100%;margin-top:6px;padding:10px 5px;border:1px solid #ddd;border-radius:10px;background:#fff;font-size:12px;font-weight:700">Copiar foto ${i+1}</button>`:''}</div>`).join('')}</div><p style="font-size:13px;line-height:1.5;padding:12px;background:#fff8d6;border-radius:12px"><strong>Confira a conta antes de publicar.</strong> O catálogo não consegue escolher ou verificar a conta do aplicativo. Se aparecer outra conta, cancele o envio.</p>${canCopy?`<div style="margin:12px 0;padding:12px;background:#f4f5f6;border-radius:12px;font-size:13px;line-height:1.5"><strong>Alternativa para Stories: copiar e colar</strong><br>Toque em Copiar foto, volte ao Instagram e abra um Story na conta desejada. Use a opção de colar imagem, se disponível. A foto não é salva na galeria. Repita para cada foto.<br><small>Copiar a legenda depois substitui a foto copiada. A opção de colar depende da versão do Instagram.</small></div>`:''}<button id="ig-copy" ${c.busy?'disabled':''} style="width:100%;padding:12px;background:#fff;border:1px solid #ddd;border-radius:12px;font-weight:700">Copiar legenda</button><p role="status" style="font-size:13px;line-height:1.5">${esc(c.message||(!supported?'Este navegador não permite enviar fotos a outros aplicativos. Abra o catálogo no Safari do iPhone.':'As fotos serão entregues ao aplicativo escolhido. A publicação é feita por você, dentro do Instagram.'))}</p><button id="ig-send" ${c.busy||!supported?'disabled':''} style="width:100%;padding:15px;background:${supported?'#FDCA01':'#ddd'};opacity:${c.busy?'.6':'1'};border:0;border-radius:14px;font-weight:800">${c.busy?'Abrindo compartilhamento…':'Enviar fotos para editar'}</button><p style="font-size:11px;color:#666;margin-bottom:0">O catálogo não publica e não salva fotos na galeria. Os recursos de edição e a conta usada dependem do Instagram.</p></section>`;
  panel.querySelector('#ig-close').onclick=close;
  panel.querySelector('#ig-copy').onclick=async()=>{try{await navigator.clipboard.writeText(c.caption);c.message='Legenda copiada. Cole no Instagram depois de escolher as fotos.'}catch{c.message='Não foi possível copiar a legenda neste navegador.'}if(current===c)render()};
  panel.querySelector('#ig-send').onclick=()=>send(c);
  panel.querySelectorAll('[data-ig-copy-photo]').forEach(b=>b.onclick=()=>copyPhoto(c,Number(b.dataset.igCopyPhoto)));
 }
 function imagePng(file){
  return new Promise((resolve,reject)=>{
   const url=URL.createObjectURL(file),image=new Image();
   image.onload=()=>{try{
    if(!image.naturalWidth||!image.naturalHeight)throw new Error('empty image');
    const scale=Math.min(1,4096/Math.max(image.naturalWidth,image.naturalHeight));
    const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
    const ctx=canvas.getContext('2d');if(!ctx)throw new Error('canvas unavailable');
    ctx.drawImage(image,0,0,canvas.width,canvas.height);
    canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('image conversion failed')),'image/png');
   }catch(e){reject(e)}finally{URL.revokeObjectURL(url)}};
   image.onerror=()=>{URL.revokeObjectURL(url);reject(new Error('image unreadable'))};image.src=url;
  });
 }
 function copyPhoto(c,index){
  if(current!==c||c.busy||c.format!=='stories'||!c.files[index])return;
  c.busy=true;
  // Call write during the tap; Safari accepts a promised PNG representation.
  // No account URL, share sheet, download or publication request is involved.
  let pending;try{const png=imagePng(c.files[index]);png.catch(()=>{});pending=navigator.clipboard.write([new ClipboardItem({'image/png':png})])}
  catch(e){c.busy=false;c.message='Não foi possível copiar a foto neste navegador. Nenhum envio foi feito.';render();return}
  c.message='Copiando foto…';render();
  Promise.resolve(pending).then(()=>{
   if(current!==c)return;c.busy=false;c.message=`Foto ${index+1} copiada. Volte ao Instagram, abra um Story na conta desejada e use colar imagem, se disponível. Ainda não houve publicação.`;render();
  }).catch(()=>{if(current!==c)return;c.busy=false;c.message='Não foi possível copiar a foto. Tente pelo Safari. Nenhum envio foi feito.';render()});
 }
 function send(c){if(current!==c||c.busy)return;c.busy=true;
  // Invoke synchronously from the tap. No async preparation, title, URL or caption in the image payload.
  let result;try{result=navigator.share({files:c.files})}catch(e){finish(c,e);return}render();
  Promise.resolve(result).then(()=>finish(c)).catch(e=>finish(c,e));
 }
 function finish(c,error){if(current!==c)return;c.busy=false;c.message=error?(error.name==='AbortError'?'Envio cancelado. Você pode ajustar as fotos e tentar novamente.':'O celular não conseguiu abrir o envio. Tente uma foto por vez.'):'O celular concluiu o compartilhamento. Confira o perfil e termine a edição no Instagram. O catálogo não confirma a publicação.';render()}
 function open({photos,files,caption,format}){if(current?.busy)return;if(!Array.isArray(files)||!files.length||files.length!==photos.length)return;close();current={photos,files,caption,format,busy:false,message:''};render()}
 window.CreditiInstagram=Object.freeze({open});
})();
