const editorBuild=@@BUILD@@,versionURL='https://cv-service.ru/profile/releases/latest.json';
const prefKey='cv-update:'+location.pathname+':'+seed.dataset.copy;
let checking=false,updateRequest=null;
function pref(){
 try{const p=JSON.parse(localStorage.getItem(prefKey));return p?.enabled===true?p:null}catch{return null}
}
function validBuild(m){
 return m?.product==='cv-profile'&&m.channel==='stable'&&Number.isSafeInteger(m.build)&&m.build>0&&typeof m.version==='string'&&/^\d{1,5}\.\d{1,5}(?:\.\d{1,5})?$/.test(m.version)
}
function badge(m){
 const b=$('newVersion');b.hidden=!(validBuild(m)&&m.build>editorBuild);
 b.textContent=b.hidden?'':'Доступна версия '+m.version+' ↗';
 if(!b.hidden)b.title='Сборка '+m.build+'. Сначала сохраните резервную копию профиля.'
}
function rememberUpdate(p){
 try{localStorage.setItem(prefKey,JSON.stringify(p));return true}catch{return false}
}
async function checkUpdate(manual=false){
 if(checking)return;
 const p=pref(),now=Date.now();
 if(!manual&&(!p||document.hidden||navigator.onLine===false||(now>=p.last&&now-p.last<86400000)))return;
 if(p)rememberUpdate({...p,last:now});
 checking=true;$('checkVersion').disabled=true;
 const state=$('updateStatus');state.textContent='Проверяю версию…';
 const controller=new AbortController();updateRequest=controller;
 const timer=setTimeout(()=>controller.abort(),6000);
 try{
  const res=await fetch(versionURL,{method:'GET',mode:'cors',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',cache:'no-store',signal:controller.signal});
  if(!res.ok)throw Error();
  const m=await res.json();
  if(!validBuild(m)||controller.signal.aborted)throw Error();
  badge(m);
  if(pref())rememberUpdate({enabled:true,last:now,release:{product:m.product,channel:m.channel,build:m.build,version:m.version}});
  state.textContent=m.build>editorBuild?'Доступна версия '+m.version+' (сборка '+m.build+'). Перед обновлением сохраните копию профиля.':'Новых стабильных сборок нет.';
 }catch{
  if(updateRequest===controller)state.textContent='Проверить версию не удалось. Можно продолжать работу без интернета.';
 }finally{clearTimeout(timer);checking=false;updateRequest=null;$('checkVersion').disabled=false}
}
$('checkVersion').onclick=()=>checkUpdate(true);
$('autoVersion').onchange=e=>{
 const on=e.target.checked;
 if(!on){
  updateRequest?.abort();updateRequest=null;badge(null);
  try{localStorage.removeItem(prefKey)}catch{}
  $('updateStatus').textContent=pref()?'Не удалось сохранить настройку. Проверьте разрешения браузера.':'Автопроверка выключена.';
  return
 }
 if(!rememberUpdate({enabled:true,last:0})){e.target.checked=false;$('updateStatus').textContent='Настройки браузера недоступны. Используйте ручную проверку.';return}
 $('updateStatus').textContent='Проверка при подключении к интернету включена.';checkUpdate()
};
const previousUpdate=pref();
$('autoVersion').checked=!!previousUpdate;
if(previousUpdate){
 $('updateStatus').textContent='Автопроверка включена. При открытии редактор проверяет версию не чаще раза в сутки.';
 badge(previousUpdate.release);checkUpdate()
}
window.addEventListener('online',()=>checkUpdate());
document.addEventListener('visibilitychange',()=>checkUpdate());
