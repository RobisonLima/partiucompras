let installEvent=null;
const installButtons=[...document.querySelectorAll('[data-install]')];
const standalone=window.matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
function installVisibility(){installButtons.forEach(b=>b.hidden=standalone);}
installVisibility();
window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();installEvent=event;});
installButtons.forEach(b=>b.onclick=async()=>{
 if(installEvent){await installEvent.prompt();await installEvent.userChoice;installEvent=null;}
 else {
  const hint=document.getElementById('pwaHint');hint.hidden=false;hint.classList.add('open');
 }
});
document.getElementById('pwaClose').onclick=()=>{const hint=document.getElementById('pwaHint');hint.classList.remove('open');hint.hidden=true;};
window.addEventListener('appinstalled',()=>{installButtons.forEach(b=>b.hidden=true);});
if('serviceWorker' in navigator&&location.protocol!=='file:')window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
