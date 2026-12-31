
const STORAGE_COMPRAS='lista_compras_v1',STORAGE_DISPENSA='dispensa_v1';let compras=[],dispensa=[],currentType='compra',editingId=null,pendingPurchase=null,filtroCompras='todos',buscaCompras='',buscaDispensa='',pendingConfirmAction=null;const formModal=document.getElementById('formModal'),confirmModal=document.getElementById('confirmModal'),itemForm=document.getElementById('itemForm'),nomeInput=document.getElementById('nome'),precoInput=document.getElementById('preco'),quantidadeInput=document.getElementById('quantidade'),priceField=document.getElementById('priceField');
function load(k){try{const d=JSON.parse(localStorage.getItem(k));return Array.isArray(d)?d:[]}catch{return[]}}function save(){return saveCloud()}function uid(){return crypto.randomUUID()}function normalizeName(t){return String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase().replace(/\s+/g,' ')}function parseMoney(v){let t=String(v||'').trim().replace(/\s/g,'');if(!t)return 0;if(t.includes(',')&&t.includes('.'))t=t.lastIndexOf(',')>t.lastIndexOf('.')?t.replace(/\./g,'').replace(',','.'):t.replace(/,/g,'');else if(t.includes(','))t=t.replace(',','.');const n=Number(t.replace(/[^\d.-]/g,''));return Number.isFinite(n)?n:0}function money(v){return Number(v||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})}function esc(t){return String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#039;')}function existsInPantry(n){const x=normalizeName(n);return dispensa.some(i=>normalizeName(i.nome)===x)}
let editMode='normal', originalItem=null, draftPrices=[];
const $=id=>document.getElementById(id);
const radio=(name,value)=>document.querySelector(`input[name="${name}"][value="${value}"]`);
const chosen=name=>document.querySelector(`input[name="${name}"]:checked`).value;
function oldPrices(item){return Array.from({length:Number(item.quantidade)},(_,i)=>{const p=Array.isArray(item.precos)&&item.precos.length?item.precos[i]:(Number(item.preco)>0?item.preco:null);return p==null||p===''||!Number.isFinite(Number(p))||Number(p)<0?null:Math.round(Number(p)*100)/100;});}
function itemCents(item){return oldPrices(item).reduce((s,p)=>s+Math.round((p??0)*100),0);}
function openForm(type,item=null,mode='normal'){
 if(!loaded||busy)return;
 currentType=type;editingId=item?.id??null;originalItem=item;editMode=mode;draftPrices=item&&type==='compra'?oldPrices(item):[];
 $('modalTitle').textContent=mode==='price'?'Editar valores':mode==='qty'?'Alterar quantidade':item?'Editar item':'Adicionar à '+(type==='compra'?'lista de compras':'dispensa');
 priceField.style.display='none';nomeInput.value=item?.nome||'';nomeInput.readOnly=mode!=='normal';quantidadeInput.value=item?.quantidade||1;quantidadeInput.readOnly=mode==='price';
 $('valorChoiceField').style.display=type==='compra'?'block':'none';radio('informarValor',mode!=='normal'||draftPrices.some(v=>v!==null)?'sim':'nao').checked=true;
 radio('mesmoValor',draftPrices.some(v=>v!==draftPrices[0])?'nao':'sim').checked=true;
 $('unitValues').innerHTML='';renderUnitValueInputs(false);formModal.classList.add('open');
}
function renderUnitValueInputs(preserve=true){
 const c=$('unitValues'),q=Math.min(999,Math.max(1,Number(quantidadeInput.value)||1));
 if(preserve){const prev=[...c.querySelectorAll('input')];if(prev.length){const vals=prev.map(i=>i.value===''?null:parseMoney(i.value));draftPrices=prev[0].dataset.same==='1'?Array(q).fill(vals[0]):vals;}}
 const show=currentType==='compra'&&chosen('informarValor')==='sim';$('sameValueField').style.display=show&&q>1?'block':'none';c.style.display=show?'grid':'none';c.innerHTML='';if(!show)return;
 const same=q===1||chosen('mesmoValor')==='sim';
 for(let i=0;i<(same?1:q);i++){const row=document.createElement('div');row.className='unit-value-row';const label=document.createElement('label');label.textContent=same?'Valor unitário':'Item '+(i+1);const input=document.createElement('input');input.className='unit-price-input';input.inputMode='numeric';input.placeholder='R$ 0,00';input.required=true;input.dataset.same=same?'1':'0';const v=draftPrices[i];input.value=v==null?'':money(v);input.addEventListener('input',()=>{const digits=input.value.replace(/\D/g,'').slice(0,10);input.value=digits?money(Number(digits)/100):'';});row.append(label,input);c.append(row);}
}
function editarQuantidade(id){const i=compras.find(x=>x.id===id);if(i)openForm('compra',i,'qty');}
function closeForm(){formModal.classList.remove('open');itemForm.reset();quantidadeInput.value=1;editingId=null}
function render(){renderCompras();renderDispensa();$('totalCompra').textContent=money(compras.reduce((s,i)=>s+itemCents(i),0)/100);$('totalItens').textContent='Total de itens: '+compras.reduce((s,i)=>s+Number(i.quantidade||0),0);$('btnEncerrarCompra').disabled=!compras.some(i=>i.picked);}
function renderCompras(){const el=document.getElementById('listaCompras');if(!compras.length){el.innerHTML='<div class="empty">Nenhum item na lista de compras. Toque no <strong>+</strong> para adicionar.</div>';return}let lista=filtroCompras==='faltando'?compras.filter(i=>!i.picked):[...compras].sort((a,b)=>Number(!!a.picked)-Number(!!b.picked));if(buscaCompras)lista=lista.filter(i=>normalizeName(i.nome).includes(normalizeName(buscaCompras)));if(!lista.length){el.innerHTML='<div class="empty">Nenhum item encontrado.</div>';return}el.innerHTML=lista.map(i=>{const precos=oldPrices(i);const somaPrecos=itemCents(i)/100;const textoPreco=precos.every(p=>p===null)?'Adicionar valor':precos.every(p=>p===precos[0])?money(precos[0])+' / un.':precos.map((p,idx)=>`Item ${idx+1}: ${p===null?'Sem valor':money(p)}`).join('<br>');return `<div class="item ${i.picked?'picked':''}"><div><div class="product-name ${i.pantryMatched?'in-pantry':''}">${esc(i.nome)}</div><div class="item-meta">${i.quantidade} un.${somaPrecos>0?` • Total: ${money(somaPrecos)}`:''}</div></div><div class="price-edit-wrap"><div class="price-display ${somaPrecos>0?'':'empty'}">${textoPreco}</div><button class="icon-btn" onclick="editarValorCompra('${i.id}')" title="Adicionar ou editar valor">✏️</button></div><button type="button" class="qty" onclick="editarQuantidade('${i.id}')" title="Alterar quantidade">${i.quantidade} un. ✏️</button><div class="actions purchase-actions"><div class="photo-item-actions"><button class="icon-btn camera-btn ${i.foto?'has-photo':''}" onclick="abrirCameraProduto('${i.id}')" title="${i.foto?'Tirar outra foto':'Adicionar foto'}">📷</button>${i.foto?`<button class="photo-link" onclick="visualizarFotoProduto('${i.id}')">Visualizar foto</button>`:''}</div><button class="icon-btn check" onclick="togglePicked('${i.id}')" title="${i.picked?'Desmarcar':'Marcar como comprado'}">✓</button><button class="icon-btn" onclick="editCompra('${i.id}')" title="Editar nome ou quantidade">📝</button><button class="icon-btn delete" onclick="deleteCompra('${i.id}')" title="Excluir">🗑️</button></div></div>`}).join('')}

function renderDispensa(){const el=document.getElementById('listaDispensa');let lista=dispensa;if(buscaDispensa)lista=lista.filter(i=>normalizeName(i.nome).includes(normalizeName(buscaDispensa)));if(!lista.length){el.innerHTML='<div class="empty">Nenhum item encontrado na dispensa.</div>';return}el.innerHTML=lista.map(i=>`<div class="item"><div><div class="product-name">${esc(i.nome)}</div><div class="item-meta">${i.quantidade} un. na dispensa</div></div><div class="value"></div><div class="pantry-count">${i.quantidade} un.</div><div class="actions"><button class="icon-btn" onclick="editDispensa('${i.id}')">✏️</button><button class="icon-btn delete" onclick="deleteDispensa('${i.id}')">🗑️</button></div></div>`).join('')}

function editarValorCompra(id){const i=compras.find(x=>x.id===id);if(i)openForm('compra',i,'price');}
function togglePicked(id){if(!loaded||busy)return;compras=compras.map(i=>i.id===id?{...i,picked:!i.picked}:i);save()}
function openActionConfirm(message,action,title='Confirmar'){
  const modal=document.getElementById('actionConfirmModal');
  document.getElementById('actionConfirmTitle').textContent=title;
  document.getElementById('actionConfirmText').textContent=message;
  pendingConfirmAction=action;
  modal.classList.add('open');
}
function closeActionConfirm(){
  document.getElementById('actionConfirmModal').classList.remove('open');
  pendingConfirmAction=null;
}

let produtoFotoId=null;

function abrirCameraProduto(id){
  const item=compras.find(x=>x.id===id);
  if(!item)return;
  produtoFotoId=id;
  const input=document.getElementById('cameraProdutoInput');
  input.value='';
  input.click();
}

async function visualizarFotoProduto(id){
 const item=compras.find(x=>x.id===id);if(!item||!item.foto||!db)return;
 produtoFotoId=id;const who=activeUser;
 try {const {data,error}=await db.storage.from('pc-fotos').createSignedUrl(item.foto,600);if(error)throw error;if(who!==activeUser)return;$('fotoProdutoNome').textContent=item.nome;$('fotoProdutoPreview').src=data.signedUrl;$('fotoProdutoModal').classList.add('open');}catch(e){notice('Não foi possível carregar a foto. Tente novamente.');}
}
function editCompra(id){const i=compras.find(x=>x.id===id);if(i)openForm('compra',i)}
function editDispensa(id){const i=dispensa.find(x=>x.id===id);if(i)openForm('dispensa',i)}
function deleteCompra(id){
  const item=compras.find(x=>x.id===id);
  if(!item)return;
  openActionConfirm(`Deseja excluir "${item.nome}" da lista de compras?`,()=>{
    compras=compras.filter(x=>x.id!==id);
    save();
  },'Excluir item');
}
function deleteDispensa(id){
  const item=dispensa.find(x=>x.id===id);
  if(!item)return;
  openActionConfirm(`Deseja excluir "${item.nome}" da dispensa?`,()=>{
    dispensa=dispensa.filter(x=>x.id!==id);
    compras=compras.map(i=>({...i,pantryMatched:existsInPantry(i.nome)}));
    save();
  },'Excluir item');
}
function commitPurchase(item){if(editingId)compras=compras.map(x=>x.id===editingId?{...x,...item}:x);else compras.unshift({...item,id:uid(),picked:false});save();closeForm();}
itemForm.addEventListener('submit',e=>{e.preventDefault();const nome=nomeInput.value.trim(),quantidade=Number(quantidadeInput.value);if(!nome||!Number.isInteger(quantidade)||quantidade<1||quantidade>999)return;
 if(currentType==='dispensa'){const item={nome,quantidade};if(editingId)dispensa=dispensa.map(x=>x.id===editingId?{...x,...item}:x);else dispensa.unshift({...item,id:uid()});compras=compras.map(c=>({...c,pantryMatched:existsInPantry(c.nome)}));save();closeForm();return;}
 if(originalItem&&quantidade!==Number(originalItem.quantidade)&&chosen('informarValor')==='nao'){radio('informarValor','sim').checked=true;renderUnitValueInputs(false);return;}
 let precos=[];if(chosen('informarValor')==='sim'){const inputs=[...$('unitValues').querySelectorAll('input')];if(inputs.some(i=>!i.value))return;precos=inputs.map(i=>parseMoney(i.value));if(quantidade===1||chosen('mesmoValor')==='sim')precos=Array(quantidade).fill(precos[0]);}
 const pantryMatch=existsInPantry(nome),item={nome,quantidade,preco:0,precos,pantryMatched:pantryMatch};if(pantryMatch&&(!originalItem||normalizeName(originalItem.nome)!==normalizeName(nome))){pendingPurchase=item;$('confirmProduct').textContent=nome;confirmModal.classList.add('open');return;}commitPurchase(item);
});
$('btnLimparDispensa').onclick=()=>openActionConfirm('TEM CERTEZA QUE DESEJA LIMPAR LISTA?',()=>{dispensa=[];compras=compras.map(i=>({...i,pantryMatched:false}));save();},'Limpar dispensa');
document.querySelectorAll('input[name="informarValor"]').forEach(r=>r.addEventListener('change',renderUnitValueInputs));
document.querySelectorAll('input[name="mesmoValor"]').forEach(r=>r.addEventListener('change',renderUnitValueInputs));
quantidadeInput.addEventListener('input',()=>{if(currentType==='compra'&&originalItem&&Number(quantidadeInput.value)!==Number(originalItem.quantidade)){radio('informarValor','sim').checked=true;}renderUnitValueInputs();});
document.getElementById('searchCompras').addEventListener('input',e=>{buscaCompras=e.target.value;renderCompras()});
document.getElementById('searchDispensa').addEventListener('input',e=>{buscaDispensa=e.target.value;renderDispensa()});
document.getElementById('btnTopo').onclick=()=>document.querySelector('.total-card').scrollIntoView({behavior:'smooth',block:'start'});
document.getElementById('btnLimparCompras').onclick=()=>{
  if(!compras.length)return;
  openActionConfirm('VOCÊ TEM CERTEZA QUE DESEJA LIMPAR TODA LISTA?',()=>{
    compras=[];
    filtroCompras='todos';
    save();
  },'Limpar lista de compras');
};
document.getElementById('btnFaltouComprar').onclick=()=>{filtroCompras='faltando';renderCompras()};
document.getElementById('btnMostrarTudo').onclick=()=>{filtroCompras='todos';renderCompras()};
const actionConfirmNo=document.getElementById('actionConfirmNo');
const actionConfirmYes=document.getElementById('actionConfirmYes');
const actionConfirmModal=document.getElementById('actionConfirmModal');
if(actionConfirmNo)actionConfirmNo.onclick=closeActionConfirm;
if(actionConfirmYes)actionConfirmYes.onclick=()=>{
  const action=pendingConfirmAction;
  if(actionConfirmModal)actionConfirmModal.classList.remove('open');
  pendingConfirmAction=null;
  if(typeof action==='function')action();
};
if(actionConfirmModal)actionConfirmModal.onclick=e=>{
  if(e.target===actionConfirmModal)closeActionConfirm();
};

$('cameraProdutoInput').addEventListener('change',async e=>{
 const file=e.target.files?.[0],id=produtoFotoId,who=activeUser;if(!file||!id||!who||busy)return;
 setBusy(true);
 try {const blob=await compressImage(file);const path=await uploadPhoto(blob,who);if(who!==activeUser||!compras.some(x=>x.id===id))return;compras=compras.map(x=>x.id===id?{...x,foto:path}:x);setBusy(false);const saved=await saveCloud();if(saved)visualizarFotoProduto(id);}
 catch(e){notice('Não foi possível salvar a foto. Verifique a conexão e tente novamente.');}finally{setBusy(false);}
});
document.getElementById('btnFecharFoto').onclick=()=>{
  document.getElementById('fotoProdutoModal').classList.remove('open');
};
document.getElementById('btnTrocarFoto').onclick=()=>{
  document.getElementById('fotoProdutoModal').classList.remove('open');
  if(produtoFotoId)abrirCameraProduto(produtoFotoId);
};
document.getElementById('fotoProdutoModal').onclick=e=>{
  if(e.target===document.getElementById('fotoProdutoModal')){
    document.getElementById('fotoProdutoModal').classList.remove('open');
  }
};

const btnOcultarDispensa=document.getElementById('btnOcultarDispensa');
const conteudoDispensa=document.getElementById('conteudoDispensa');
if(btnOcultarDispensa&&conteudoDispensa){
  btnOcultarDispensa.onclick=()=>{
    const oculto=conteudoDispensa.style.display==='none';
    conteudoDispensa.style.display=oculto?'block':'none';
    btnOcultarDispensa.textContent=oculto?'Ocultar lista':'Mostrar lista';
  };
}
const btnAddCompra=document.getElementById('btnAddCompra');
const btnAddDispensa=document.getElementById('btnAddDispensa');
if(btnAddCompra)btnAddCompra.onclick=()=>openForm('compra');
if(btnAddDispensa)btnAddDispensa.onclick=()=>openForm('dispensa');document.getElementById('btnCancelar').onclick=closeForm;document.getElementById('confirmNo').onclick=()=>{confirmModal.classList.remove('open');pendingPurchase=null;closeForm()};document.getElementById('confirmYes').onclick=()=>{confirmModal.classList.remove('open');if(pendingPurchase){pendingPurchase.pantryMatched=true;commitPurchase(pendingPurchase)}pendingPurchase=null};formModal.onclick=e=>{if(e.target===formModal)closeForm()};confirmModal.onclick=e=>{if(e.target===confirmModal){confirmModal.classList.remove('open');pendingPurchase=null}};document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!busy){document.querySelectorAll('.modal-backdrop.open').forEach(el=>el.classList.remove('open'));pendingPurchase=null;pendingConfirmAction=null;editMarketId=null;}});window.editarValorCompra=editarValorCompra;window.togglePicked=togglePicked;window.editCompra=editCompra;window.editDispensa=editDispensa;window.deleteCompra=deleteCompra;window.deleteDispensa=deleteDispensa;

/* Partiu Compras 2.0: autenticação, sincronização e histórico. */
const cfg=window.PARTIU_CONFIG||{};
let db=null,activeUser=null,revision=0,lastState={compras:[],dispensa:[]},busy=false,loaded=false,recovery=false,loadingSession=false;
let historyRows=[],historyOffset=0,historyGeneration=0,checkoutDraft=null,editMarketId=null;
const clone=v=>JSON.parse(JSON.stringify(v));
const normalizeFamily=v=>normalizeName(v).replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'');
const redirectUrl=location.origin+location.pathname.replace(/[^/]*$/,'');
function setBusy(value){busy=value;$('busyOverlay').hidden=!value;}
function notice(message){$('notice').hidden=!message;$('notice').textContent=message||'';}
function syncLabel(message,error=false){$('syncState').textContent=message;$('syncState').dataset.error=String(error);}
function authMessage(msg){$('authMessage').textContent=msg||'';}
function showAuth(mode='login'){
 $('loginShell').hidden=false;$('mainApp').hidden=true;
 const modes={login:['loginForm','Bora às compras!'],signup:['signupForm','Cadastre sua família'],reset:['resetForm','Redefinir senha'],recovery:['recoveryForm','Escolha sua nova senha']};
 for(const [k,[id]] of Object.entries(modes))$(id).hidden=k!==mode;
 $('authTitle').textContent=modes[mode][1];$('loginLinks').hidden=mode!=='login';$('showLogin').hidden=mode==='login'||mode==='recovery';authMessage('');
}
function normalizeRow(row,type,legacy=false){
 if(!row||typeof row.nome!=='string'||!row.nome.trim())return null;
 const quantidade=Number(row.quantidade);if(!Number.isInteger(quantidade)||quantidade<1||quantidade>999)return null;
 const id=legacy?uid():String(row.id||'');if(!/^[a-zA-Z0-9_-]{1,100}$/.test(id))return null;
 const result={id,nome:row.nome.trim().slice(0,80),quantidade};
 if(type==='compra'){
  result.picked=row.picked===true;result.preco=0;
  const prices=oldPrices(row);result.precos=prices.every(v=>v===null)?[]:prices;
  result.pantryMatched=!!row.pantryMatched;
  if(typeof row.foto==='string'&&((legacy&&row.foto.startsWith('data:image/'))||(!legacy&&activeUser&&row.foto.startsWith(activeUser+'/'))))result.foto=row.foto;
 }
 return result;
}
function applyState(row){
 revision=Number(row.revisao);compras=(row.compras||[]).map(r=>normalizeRow(r,'compra')).filter(Boolean);dispensa=(row.dispensa||[]).map(r=>normalizeRow(r,'dispensa')).filter(Boolean);
 compras=compras.map(i=>({...i,pantryMatched:existsInPantry(i.nome)}));
 lastState=clone({compras,dispensa});render();updateImportButton();
}
async function readState(who=activeUser){
 const {data,error}=await db.from('pc_listas').select('compras,dispensa,revisao').eq('familia_id',who).single();
 if(error)throw error;if(activeUser!==who)throw new Error('Sessão alterada');return data;
}
async function refreshCloud(silent=false){
 if(!db||!activeUser||!loaded||busy||document.querySelector('.modal-backdrop.open'))return;
 const who=activeUser,startedRevision=revision;
 if(!silent)setBusy(true);
 try{const row=await readState(who);if(who!==activeUser||busy&&silent||silent&&(revision!==startedRevision||document.querySelector('.modal-backdrop.open')))return;if(Number(row.revisao)!==revision){applyState(row);await fetchHistory(true);if(!silent)notice('Listas sincronizadas.');}else if(!silent){await fetchHistory(true);}syncLabel('Sincronizado');}
 catch(e){if(who===activeUser)syncLabel('Sem conexão — tente Atualizar',true);}
 finally{if(!silent)setBusy(false);}
}
async function saveCloud(){
 if(!db||!activeUser||!loaded||busy){render();return false;}
 const who=activeUser,rev=revision,previous=clone(lastState),next=clone({compras,dispensa});
 setBusy(true);syncLabel('Salvando...');notice('');
 try{
  const {data,error}=await db.from('pc_listas').update({...next,revisao:rev+1,atualizado_em:new Date().toISOString()}).eq('familia_id',who).eq('revisao',rev).select('compras,dispensa,revisao').maybeSingle();
  if(error)throw error;if(who!==activeUser)return false;
  if(!data){applyState(await readState(who));notice('A lista foi alterada em outro aparelho. Carregamos a versão atual; repita sua alteração.');syncLabel('Sincronizado');return false;}
  applyState(data);syncLabel('Salvo online');
  const still=new Set(compras.map(i=>i.foto).filter(Boolean));const obsolete=previous.compras.map(i=>i.foto).filter(p=>p&&p.startsWith(who+'/')&&!still.has(p));
  if(obsolete.length)db.storage.from('pc-fotos').remove(obsolete).then(()=>{}).catch(()=>{});
  return true;
 }catch(e){
  if(activeUser===who){compras=previous.compras;dispensa=previous.dispensa;render();syncLabel('Não foi possível salvar',true);notice('A alteração não foi confirmada. Atualize a lista e tente novamente.');}
  return false;
 }finally{setBusy(false);}
}
function importedBefore(who){try{return localStorage.getItem('pc_importado_'+who)==='1'}catch{return false}}
function updateImportButton(){
 const old=load(STORAGE_COMPRAS).length+load(STORAGE_DISPENSA).length;
 $('btnImport').hidden=!loaded||!old||compras.length>0||dispensa.length>0||importedBefore(activeUser);
}
async function startSession(session){
 if(!session?.user||recovery||loadingSession)return;
 const who=session.user.id;if(loaded&&activeUser===who)return;
 loadingSession=true;activeUser=who;loaded=false;setBusy(true);authMessage('');
 try{
  const {data:family,error}=await db.from('pc_familias').select('nome,usuario').eq('id',who).single();if(error)throw error;
  const row=await readState(who);if(activeUser!==who)return;
  $('familyName').textContent='Família '+family.nome;$('loginShell').hidden=true;$('mainApp').hidden=false;loaded=true;
  historyRows=[];historyOffset=0;$('historyMonth').value='';applyState(row);syncLabel('Sincronizado');notice('');await fetchHistory(true);
 }catch(e){loaded=false;showAuth();authMessage('Não foi possível carregar a família. Confira a instalação do SQL e sua conexão.');}
 finally{loadingSession=false;setBusy(false);}
}
function clearSession(){
 activeUser=null;loaded=false;revision=0;compras=[];dispensa=[];buscaCompras='';buscaDispensa='';filtroCompras='todos';$('searchCompras').value='';$('searchDispensa').value='';lastState={compras:[],dispensa:[]};historyRows=[];historyGeneration++;checkoutDraft=null;editMarketId=null;$('editMarketName').value='';$('editMarketMessage').textContent='';$('checkoutItems').replaceChildren();$('historyItems').replaceChildren();$('checkoutTotal').replaceChildren();$('historyTotal').replaceChildren();$('marketName').value='';pendingConfirmAction=null;pendingPurchase=null;produtoFotoId=null;
 document.querySelectorAll('.modal-backdrop.open').forEach(e=>e.classList.remove('open'));$('fotoProdutoPreview').removeAttribute('src');$('historyList').textContent='';render();showAuth();
}
function authError(msg){return String(msg||'').toLowerCase().includes('email not confirmed')?'Confirme o e-mail cadastrado para entrar.':'Não foi possível concluir. Confira os dados e a conexão.';}
$('showSignup').onclick=()=>showAuth('signup');$('showReset').onclick=()=>showAuth('reset');$('showLogin').onclick=()=>showAuth();
$('loginForm').onsubmit=async e=>{
 e.preventDefault();if(!db||busy)return;const familia=normalizeFamily($('loginFam').value);if(!/^[a-z0-9][a-z0-9-]{1,59}$/.test(familia)){authMessage('Informe um nome de família válido.');return;}
 setBusy(true);authMessage('');
 try{
  const r=await fetch(cfg.url.replace(/\/$/,'')+'/functions/v1/bright-action',{method:'POST',headers:{'Content-Type':'application/json','apikey':cfg.key},body:JSON.stringify({familia,senha:$('loginPass').value})});
  const data=await r.json();if(!r.ok)throw new Error(data.error||'Família ou senha inválida.');
  const {data:session,error}=await db.auth.setSession({access_token:data.access_token,refresh_token:data.refresh_token});if(error)throw error;
  $('loginPass').value='';await startSession(session.session);
 }catch(e){authMessage(e.message==='Failed to fetch'?'Não foi possível conectar ao Supabase. Confira a Edge Function e a internet.':e.message);}
 finally{setBusy(false);}
};
$('signupForm').onsubmit=async e=>{
 e.preventDefault();if(!db||busy)return;
 const nome=$('regFam').value.trim(),usuario=normalizeFamily(nome),password=$('regPass').value;
 if(!/^[a-z0-9][a-z0-9-]{1,59}$/.test(usuario)){authMessage('Escolha um nome de família válido.');return;}
 if(password!==$('regConfirm').value){authMessage('As senhas não coincidem.');return;}
 setBusy(true);
 try{
 const {data,error}=await db.auth.signUp({email:$('regEmail').value.trim(),password,options:{data:{familia_nome:nome,familia_usuario:usuario},emailRedirectTo:redirectUrl}});
 if(error)throw error;$('signupForm').reset();
 if(data.session)await startSession(data.session);else{showAuth();authMessage('Confira seu e-mail e confirme o cadastro. Em seguida, entre usando o nome da família e a senha.');}
 }catch(e){authMessage('Não foi possível cadastrar. O nome da família ou e-mail pode estar em uso. Verifique os dados e a instalação.');}
 finally{setBusy(false);}
};
$('resetForm').onsubmit=async e=>{
 e.preventDefault();if(!db||busy)return;setBusy(true);
 try{const {error}=await db.auth.resetPasswordForEmail($('resetEmail').value.trim(),{redirectTo:redirectUrl});if(error)throw error;showAuth();authMessage('Se o e-mail estiver cadastrado, você receberá o link para criar uma nova senha.');}
 catch(e){authMessage('Não foi possível enviar. Aguarde e tente novamente.');}finally{setBusy(false);}
};
$('recoveryForm').onsubmit=async e=>{
 e.preventDefault();if(!db||busy||!recovery)return;
 if($('recoveryPass').value!==$('recoveryConfirm').value){authMessage('As senhas não coincidem.');return;}
 setBusy(true);
 try{const {error}=await db.auth.updateUser({password:$('recoveryPass').value});if(error)throw error;recovery=false;$('recoveryForm').reset();await db.auth.signOut();clearSession();authMessage('Senha redefinida. Entre com sua nova senha.');}
 catch(e){authMessage('Não foi possível redefinir. Solicite outro link de recuperação.');}finally{setBusy(false);}
};
$('btnPassword').onclick=()=>{$('passwordForm').reset();$('passwordMessage').textContent='';$('passwordModal').classList.add('open');};
$('passwordCancel').onclick=()=>$('passwordModal').classList.remove('open');
$('passwordForm').onsubmit=async e=>{
 e.preventDefault();if(!db||busy)return;const msg=$('passwordMessage');if($('newPassword').value!==$('repeatPassword').value){msg.textContent='As senhas não coincidem.';return;}
 setBusy(true);
 try{const {data,error}=await db.auth.getUser();if(error||!data.user?.email)throw new Error('Sessão inválida');
 const check=await db.auth.signInWithPassword({email:data.user.email,password:$('currentPassword').value});if(check.error){msg.textContent='Senha atual incorreta.';return;}
 const result=await db.auth.updateUser({password:$('newPassword').value});if(result.error)throw result.error;
 $('passwordForm').reset();$('passwordModal').classList.remove('open');notice('Senha alterada com sucesso.');
 }catch(e){msg.textContent='Não foi possível alterar a senha. Confira a conexão.';}finally{setBusy(false);}
};
$('btnLogout').onclick=()=>openActionConfirm('Deseja sair da conta desta família?',async()=>{setBusy(true);try{const {error}=await db.auth.signOut();if(error)throw error;clearSession();}catch(e){notice('Não foi possível sair. Tente novamente.');}finally{setBusy(false);}},'Sair');
$('btnSync').onclick=()=>refreshCloud();
function compressImage(file){
 return new Promise((resolve,reject)=>{
  const url=URL.createObjectURL(file),img=new Image();
  img.onerror=()=>{URL.revokeObjectURL(url);reject(new Error('Imagem não suportada'));};
  img.onload=()=>{
   try{const scale=Math.min(1,900/Math.max(img.naturalWidth,img.naturalHeight));const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);
   const encode=quality=>canvas.toBlob(blob=>{if(!blob||blob.type!=='image/webp')reject(new Error('WebP não suportado'));else if(blob.size>800*1024&&quality>0.45)encode(quality-0.12);else if(blob.size>2*1024*1024)reject(new Error('Foto muito grande'));else resolve(blob);},'image/webp',quality);
   encode(.72);
   }catch(e){reject(e);}finally{URL.revokeObjectURL(url);}
  };img.src=url;
 });
}
async function uploadPhoto(blob,who){
 if(blob.type!=='image/webp')throw new Error('Formato inválido');
 const path=who+'/'+uid()+'.webp';
 const {error}=await db.storage.from('pc-fotos').upload(path,blob,{contentType:'image/webp',upsert:false,cacheControl:'3600'});if(error)throw error;return path;
}
$('btnImport').onclick=()=>openActionConfirm('Importar os produtos deste navegador para a família atualmente logada? As listas antigas serão mantidas como backup.',async()=>{
 if(busy||compras.length||dispensa.length||!loaded)return;
 setBusy(true);const who=activeUser;const stagedPhotos=[];
 try{
  const rawC=load(STORAGE_COMPRAS),rawD=load(STORAGE_DISPENSA);
  const c=rawC.map(r=>normalizeRow(r,'compra',true)).filter(Boolean),d=rawD.map(r=>normalizeRow(r,'dispensa',true)).filter(Boolean);
  for(const i of c){if(i.foto){const blob=await(await fetch(i.foto)).blob();const webp=await compressImage(blob);i.foto=await uploadPhoto(webp,who);stagedPhotos.push(i.foto);}}
  if(activeUser!==who)throw new Error('Sessão alterada');
  compras=c;dispensa=d;compras=compras.map(i=>({...i,pantryMatched:existsInPantry(i.nome)}));setBusy(false);
  if(await saveCloud()){localStorage.setItem('pc_importado_'+who,'1');updateImportButton();notice('Listas importadas com sucesso.');}
  else notice('A importação não foi confirmada. Seus dados antigos foram preservados.');
 }catch(e){notice('Não foi possível importar. Seus dados antigos foram preservados.');if(stagedPhotos.length)db.storage.from('pc-fotos').remove(stagedPhotos).catch(()=>{});}
 finally{setBusy(false);}
},'Importar listas antigas');

function receiptRows(items,history=false){
 return items.map(i=>{
  const prices=history?i.precos:oldPrices(i);
  const subtotal=history?Number(i.subtotal_centavos):itemCents(i);
  const priceText=prices.every(p=>p!==null&&p===prices[0])?money(prices[0])+' por unidade':prices.map((p,n)=>'Un. '+(n+1)+': '+(p===null?'Sem valor':money(p))).join(' · ');
  return '<div class="receipt-row"><div><strong>'+esc(i.nome)+'</strong><small>'+Number(i.quantidade)+' un. · '+esc(priceText)+'</small></div><strong>'+money(subtotal/100)+'</strong></div>';
 }).join('');
}
function receiptTotal(q,c,productCount){return '<small>Total geral da compra</small><strong>'+money(c/100)+'</strong><span>Total de itens: '+q+' unidades · '+productCount+' produtos</span>';}
$('btnEncerrarCompra').onclick=async()=>{
 if(!loaded||busy)return;
 const who=activeUser;setBusy(true);
 try{
  const row=await readState(who);if(Number(row.revisao)!==revision){applyState(row);notice('A lista foi atualizada em outro aparelho. Confira os produtos marcados.');}
  const selected=compras.filter(i=>i.picked);if(!selected.length){notice('Marque os itens comprados primeiro.');return;}
  const missing=selected.some(i=>oldPrices(i).some(v=>v===null));
  checkoutDraft={id:uid(),revision,items:clone(selected),missing};
  $('marketName').value='';$('checkoutItems').innerHTML=receiptRows(selected);
  $('checkoutTotal').innerHTML=receiptTotal(selected.reduce((s,i)=>s+i.quantidade,0),selected.reduce((s,i)=>s+itemCents(i),0),selected.length);
  $('checkoutWarning').textContent='Existem itens sem valor. Volte à lista para informar todos os preços.';$('checkoutWarning').hidden=!missing;$('btnConfirmCheckout').disabled=missing;$('checkoutModal').classList.add('open');
 }catch(e){notice('Não foi possível abrir a conferência. Verifique a internet.');}finally{setBusy(false);}
};
$('btnBackList').onclick=()=>{$('checkoutModal').classList.remove('open');checkoutDraft=null;};
$('checkoutForm').onsubmit=async e=>{
 e.preventDefault();if(!checkoutDraft||checkoutDraft.missing||busy)return;
 const draft=checkoutDraft,who=activeUser;setBusy(true);
 try{
  const {error}=await db.rpc('pc_encerrar_compra',{p_revisao:draft.revision,p_mercado:$('marketName').value.trim(),p_compra_id:draft.id});
  if(error)throw error;
  const row=await readState(who);applyState(row);$('checkoutModal').classList.remove('open');checkoutDraft=null;syncLabel('Compra registrada online');notice('Compra encerrada e registrada no histórico.');
  const obsolete=draft.items.map(i=>i.foto).filter(p=>p&&p.startsWith(who+'/')&&!compras.some(i=>i.foto===p));
  if(obsolete.length)db.storage.from('pc-fotos').remove(obsolete).catch(()=>{});
  await fetchHistory(true);
 }catch(e){
  if(String(e.message).includes('LISTA_ALTERADA')){try{applyState(await readState(who));}catch{}$('checkoutModal').classList.remove('open');checkoutDraft=null;notice('A lista mudou em outro aparelho. Abra a conferência novamente.');}
  else if(String(e.message).includes('PRECO_PENDENTE')){$('checkoutModal').classList.remove('open');checkoutDraft=null;notice('Há preço pendente. Volte à lista e confira os itens.');}
  else{$('checkoutWarning').hidden=false;$('checkoutWarning').textContent='Não foi possível confirmar. Tente novamente; a mesma compra não será duplicada.';}
 }finally{setBusy(false);}
};
function dateText(v){return new Date(v).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'});}
function renderHistory(){
 const el=$('historyList');el.replaceChildren();
 if(!historyRows.length){el.innerHTML='<div class="empty">Nenhuma compra encerrada neste período.</div>';}
 for(const r of historyRows){
  const div=document.createElement('article');div.className='history-row';
  const main=document.createElement('div');const name=document.createElement('strong');name.textContent=r.mercado||'Mercado não informado';const small=document.createElement('small');small.textContent=dateText(r.encerrada_em)+' · '+r.total_itens+' unidades';main.append(name,small);
  const amount=document.createElement('strong');amount.textContent=money(Number(r.total_centavos)/100);
  const actions=document.createElement('div');actions.className='history-actions';
  const edit=document.createElement('button');edit.type='button';edit.className='btn secondary history-edit';edit.textContent='✏️ Editar mercado';edit.title='Alterar somente o nome do mercado';edit.setAttribute('aria-label','Editar nome do mercado da compra de '+dateText(r.encerrada_em));edit.onclick=()=>openEditMarket(r);
  const btn=document.createElement('button');btn.type='button';btn.className='btn secondary';btn.textContent='Visualizar';btn.onclick=()=>openHistory(r);
  actions.append(edit,btn);div.append(main,amount,actions);el.append(div);
 }
 $('historySummary').textContent=historyRows.length+' compra(s) exibida(s) · '+money(historyRows.reduce((s,r)=>s+Number(r.total_centavos),0)/100);
}
async function fetchHistory(reset=false){
 if(!activeUser||!db)return;const who=activeUser,gen=++historyGeneration;
 if(reset){historyRows=[];historyOffset=0;}const offset=historyOffset;
 try{
  let q=db.from('pc_historico').select('id,mercado,encerrada_em,total_itens,total_centavos,itens').eq('familia_id',who).order('encerrada_em',{ascending:false}).order('id',{ascending:false});
  const month=$('historyMonth').value;if(month){const [y,m]=month.split('-').map(Number);q=q.gte('encerrada_em',new Date(y,m-1,1).toISOString()).lt('encerrada_em',new Date(y,m,1).toISOString());}
  const {data,error}=await q.range(offset,offset+49);if(error)throw error;if(gen!==historyGeneration||who!==activeUser)return;
  historyRows=historyRows.concat(data);historyOffset=historyRows.length;$('historyMore').hidden=data.length<50;renderHistory();
 }catch(e){if(gen===historyGeneration){$('historyList').textContent='Não foi possível carregar o histórico. Tente atualizar.';$('historyMore').hidden=true;}}
}
function openEditMarket(r){
 if(!loaded||!activeUser||busy||!r?.id)return;
 editMarketId=r.id;
 $('editMarketDate').textContent='Compra de '+dateText(r.encerrada_em)+' · '+money(Number(r.total_centavos)/100);
 $('editMarketName').value=r.mercado||'';$('editMarketMessage').textContent='';
 $('editMarketModal').classList.add('open');$('editMarketName').focus();
}
function closeEditMarket(){
 if(busy)return;
 $('editMarketModal').classList.remove('open');editMarketId=null;$('editMarketName').value='';$('editMarketMessage').textContent='';
}
$('editMarketCancel').onclick=closeEditMarket;
$('editMarketForm').onsubmit=async e=>{
 e.preventDefault();if(!loaded||!db||!activeUser||busy||!editMarketId)return;
 const who=activeUser,id=editMarketId,nome=$('editMarketName').value.trim(),msg=$('editMarketMessage');
 if([...nome].length>120){msg.textContent='Informe um nome com até 120 caracteres.';return;}
 setBusy(true);$('editMarketSave').disabled=true;msg.textContent='';
 try{
  const {data,error}=await db.from('pc_historico').update({mercado:nome}).eq('familia_id',who).eq('id',id).select('id,mercado').maybeSingle();
  if(error)throw error;if(activeUser!==who||editMarketId!==id)return;
  if(!data){msg.textContent='Compra não encontrada ou sem permissão para alterar.';return;}
  historyRows=historyRows.map(r=>r.id===id?{...r,mercado:data.mercado}:r);
  $('editMarketModal').classList.remove('open');editMarketId=null;$('editMarketName').value='';$('editMarketDate').textContent='';
  renderHistory();syncLabel('Mercado atualizado online');notice('Nome do mercado atualizado no histórico.');
 }catch(e){if(activeUser===who&&editMarketId===id)msg.textContent='Não foi possível salvar. Confira a conexão e se a atualização SQL V2.0.2 foi executada.';}
 finally{$('editMarketSave').disabled=false;setBusy(false);}
};
function openHistory(r){
 $('historyTitle').textContent=r.mercado||'Compra encerrada';$('historyDate').textContent=dateText(r.encerrada_em);
 $('historyItems').innerHTML=receiptRows(r.itens,true);$('historyTotal').innerHTML=receiptTotal(r.total_itens,r.total_centavos,r.itens.length);$('historyModal').classList.add('open');
}
$('historyClose').onclick=()=>$('historyModal').classList.remove('open');
$('historyMonth').onchange=()=>fetchHistory(true);$('historyAll').onclick=()=>{$('historyMonth').value='';fetchHistory(true);};$('historyMore').onclick=()=>fetchHistory();
$('btnHideHistory').onclick=()=>{$('historyBody').hidden=!$('historyBody').hidden;$('btnHideHistory').textContent=$('historyBody').hidden?'Mostrar':'Ocultar';};
function boot(){
 showAuth();
 if(!window.supabase||!/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(cfg.url||'')||/SEU-PROJETO/i.test(cfg.url)||!cfg.key||cfg.key.includes('SUA_CHAVE')){
  authMessage('Antes de usar, configure o Supabase seguindo o README e preencha config.js.');return;
 }
 db=window.supabase.createClient(cfg.url,cfg.key,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,flowType:'implicit'}});
 db.auth.onAuthStateChange((event,session)=>{
  if(event==='PASSWORD_RECOVERY'){recovery=true;showAuth('recovery');return;}
  if(event==='SIGNED_OUT'){recovery=false;clearSession();return;}
  if(session&&!recovery)setTimeout(()=>startSession(session),0);
 });
 setInterval(()=>{if(document.visibilityState==='visible')refreshCloud(true);},8000);
 window.addEventListener('online',()=>refreshCloud(true));window.addEventListener('offline',()=>{if(loaded)syncLabel('Sem conexão — alterações precisam de internet',true);});
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')refreshCloud(true);});
}
boot();
