// A row's own id refers to its original decision/result. Extra examples have independent ids.
function uid(){return crypto.randomUUID()}
function variant(name,position='',about=''){
 return {id:uid(),name,position,about,picks:[],photo:false,tags:false}
}
function validEntry(r){return !r.private&&!r.check}
function examples(r){
 const original=[r.decision,r.result].filter(t=>t.trim()).join('\n');
 return original?[{id:r.uid,text:original},...r.achievements]:r.achievements
}
function upgrade(p){
 if('variants' in p||'activeVariant' in p||p.rows.some(r=>'uid' in r||'achievements' in r))throw Error('format');
 const v=variant('Первое резюме',p.position||'',p.about||'');
 p.variants=[v];p.activeVariant=v.id;
 for(const r of p.rows){r.uid=uid();r.achievements=[]}
 return p
}
function validateVariants(p){
 const ids=new Set(),allowed=new Set();
 function require(ok){if(!ok)throw Error('format')}
 function add(id){
  require(typeof id==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(id)&&!ids.has(id));
  ids.add(id)
 }
 require(Array.isArray(p.variants)&&p.variants.length);
 for(const r of p.rows){
  if(r.period!==undefined)require(validPeriod(r.period)&&periodLabel(r.period)===r.when);
  add(r.uid);require(Array.isArray(r.achievements));
  for(const a of r.achievements){
   require(a&&typeof a.text==='string'&&a.text.trim());add(a.id)
  }
  if(validEntry(r))for(const a of examples(r))allowed.add(a.id)
 }
 const rowKeys=new Set(p.rows.map(r=>r.uid));
 for(const v of p.variants){
  if(v?.order!==undefined)require(Array.isArray(v.order)&&new Set(v.order).size===v.order.length&&v.order.every(k=>rowKeys.has(k))&&(!v.order.length||v.order.length===rowKeys.size));
  require(v&&typeof v.name==='string'&&v.name.trim()&&typeof v.position==='string'&&typeof v.about==='string');
  add(v.id);
  require(typeof v.photo==='boolean'&&typeof v.tags==='boolean'&&Array.isArray(v.picks));
  require(new Set(v.picks).size===v.picks.length&&v.picks.every(id=>allowed.has(id)))
 }
 require(p.variants.some(v=>v.id===p.activeVariant));
 return p
}
function active(){return profile.variants.find(v=>v.id===profile.activeVariant)}
function prune(r){
 const all=new Set([r.uid,...r.achievements.map(a=>a.id)]);
 const allowed=new Set(validEntry(r)?examples(r).map(a=>a.id):[]);
 for(const v of profile.variants)v.picks=v.picks.filter(id=>!all.has(id)||allowed.has(id))
}
function hasWork(){
 const v=active();
 return !!(profile.rows.length||profile.owner||profile.photo||profile.views.length||profile.skills?.length||
 bioKeys.some(k=>profile[k])||profile.variants.length>1||v.position||v.about||v.name!=='Первое резюме')
}
function variantOptions(select){
 select.replaceChildren(...profile.variants.map(v=>new Option(v.name,v.id)));
 select.value=profile.activeVariant
}
function overview(){
 const v=active();variantOptions($('variantSelect'));
 $('variantHeadline').textContent=v.position||'Укажите желаемую должность';
 $('variantIntro').textContent=v.about||'Напишите несколько слов о себе для этой вакансии.';
 $('variantCount').textContent=profile.rows.length?'Выбрано: '+v.picks.length+' '+plural(v.picks.length):'';
 $('removeVariant').hidden=profile.variants.length<2;
 $('demo').disabled=hasWork()||dirty||localMode||busy;
 $('demo').hidden=hasWork()||dirty||localMode;
 $('firstSteps').hidden=hasWork();
 $('shortStart').hidden=!hasWork();
 $('demoNote').hidden=profile.demo!==true;
 $('timeline').textContent=profile.rows.length?'В резюме войдут места работы без пометок: '+profile.rows.filter(validEntry).length+' из '+profile.rows.length+'. Запись с пометкой «Требует уточнения» или «Только для себя» не попадёт в PDF. Выбирайте, какие достижения показать.':''
}
function plural(n){
 const k=n%100;
 return k>=11&&k<=14?'примеров':n%10===1?'пример':[2,3,4].includes(n%10)?'примера':'примеров'
}
function selectVariant(id){
 if(busy||!profile.variants.some(v=>v.id===id))return;
 profile.activeVariant=id;render();mark();
 if(!$('builder').hidden)compose()
}
function variantDialog(mode){
 if(busy)return;
 const v=active();
 $('variantHeading').textContent={new:'Новое резюме',copy:'Копия резюме',edit:'Должность и рассказ о себе'}[mode];
 $('variantName').value=mode==='new'?'':mode==='copy'?v.name+' (копия)':v.name;
 $('variantRole').value=mode==='new'?'':v.position;
 $('variantAbout').value=mode==='new'?'':v.about;
 $('variantErr').textContent='';
 $('variantForm').onsubmit=e=>{
  e.preventDefault();
  const name=$('variantName').value.trim();
  if(!name||profile.variants.some(x=>(mode!=='edit'||x!==v)&&x.name===name)){
   $('variantErr').textContent='Укажите свое название для этого варианта.';return
  }
  const next=mode==='edit'?v:variant(name);
  if(mode==='copy'){next.picks=[...v.picks];if(v.order?.length)next.order=[...v.order];next.tags=v.tags}
  next.name=name;next.position=$('variantRole').value.trim();next.about=$('variantAbout').value.trim();
  if(mode!=='edit')profile.variants.push(next);
  $('variantDialog').close();selectVariant(next.id)
 };
 $('variantDialog').showModal()
}
function achievementDialog(row,item){
 if(busy)return;
 const links=item?profile.variants.filter(v=>v.picks.includes(item.id)).map(v=>v.name):[];
 $('achievementHeading').textContent=item?'Изменить достижение':'Новое достижение';
 $('achievementText').value=item?.text||'';
 $('achievementContext').textContent=row.name+' · '+row.when+(links.length?'. Правка изменит все резюме, где это достижение выбрано: '+links.join(', '):'. После сохранения отметьте, в каких резюме его показать.');
 $('achievementErr').textContent='';
 $('achievementForm').onsubmit=e=>{
  e.preventDefault();
  const value=$('achievementText').value.trim();
  if(!value){$('achievementErr').textContent='Опишите, что вы сделали.';return}
  if(item)item.text=value;else row.achievements.push({id:uid(),text:value});
  $('achievementDialog').close();render();mark()
 };
 $('achievementDialog').showModal()
}
function achievementChoices(row,compact=false){
 const v=active(),box=elem('div','');box.className='picks';
 for(const item of examples(row)){
  const line=elem('div',''),label=elem('label',''),input=document.createElement('input');
  input.type='checkbox';input.dataset.pick='';input.value=item.id;
  input.checked=v.picks.includes(item.id);input.disabled=!validEntry(row);
  input.onchange=()=>{
   if(busy||!validEntry(row)||active()!==v){input.checked=v.picks.includes(item.id);return}
   v.picks=v.picks.filter(id=>id!==item.id);
   if(input.checked)v.picks.push(item.id);
   mark();overview();refresh();
   if(compact)previewCV()
  };
  label.append(input,elem('span',item.text));line.append(label);
  const links=elem('small','');
  function refresh(){
   const names=profile.variants.filter(x=>x.picks.includes(item.id)).map(x=>x.name);
   links.textContent=names.length?'В резюме: '+names.join(', '):'Пока не выбрано';
   line.classList.toggle('picked',input.checked)
  }
  refresh();
  if(!compact){
   const bar=elem('div','');bar.className='mini';bar.append(links);
   if(item.id===row.uid)bar.append(button('Изменить в записи',()=>edit(profile.rows.indexOf(row))));
   else bar.append(button('Изменить',()=>achievementDialog(row,item)),button('Удалить',async()=>{
    if(!await askInside('Удалить это достижение из профиля и всех резюме?','Удалить'))return;
    row.achievements=row.achievements.filter(a=>a.id!==item.id);
    for(const x of profile.variants)x.picks=x.picks.filter(id=>id!==item.id);
    render();mark()
   }));
   line.append(bar)
  }
  box.append(line)
 }
 return box
}
function achievementPanel(row){
 const panel=elem('section','');panel.className='achievementPanel';
 const v=active();
 panel.append(elem('h3','Достижения для резюме «'+v.name+'»'));
 if(!validEntry(row))panel.append(elem('p','Эта запись скрыта целиком. Сначала проверьте пометки.'));
 else panel.append(elem('p','Без галочек останутся компания, период и должность.'));
 panel.append(achievementChoices(row));
 const add=button('+ Добавить достижение',()=>achievementDialog(row));add.id='addAchievement';panel.append(add);
 return panel
}
function setupVariants(){
 $('cancelVariant').onclick=()=>$('variantDialog').close();
 $('cancelAchievement').onclick=()=>$('achievementDialog').close();
 $('startOpen').onclick=()=>$('openData').click();
 $('variantSelect').onchange=e=>selectVariant(e.target.value);
 $('printVariant').onchange=e=>selectVariant(e.target.value);
 for(const mode of ['edit','copy','new'])$(mode+'Variant').onclick=()=>variantDialog(mode);
 $('editIntro').onclick=()=>variantDialog('edit');
 $('removeVariant').onclick=async()=>{
  if(profile.variants.length<2||!await askInside('Удалить это резюме? Места работы и достижения останутся в профиле.','Удалить вариант'))return;
  const removed=active();profile.variants=profile.variants.filter(v=>v!==removed);
  selectVariant(profile.variants[0].id)
 };
 $('demo').onclick=()=>{
  if(busy||dirty||hasWork()||localMode)return;
  const row=(name,when,role,items)=>({uid:uid(),name,role,when,achievements:items.map(text=>({id:uid(),text})),result:'',decision:'',problem:'',proof:'',tags:[],check:false,private:false,views:[]});
  const a=row('Магазины «Север»','2021–2025','Администратор магазина',['Научила восемь новых продавцов принимать товар без помощи наставника.','Настроила сверку накладных. Вместо двух часов на проверку уходит 30 минут.']);
  const b=row('Магазин «Лист»','2018–2021','Продавец',['Вела учет возвратов и раз в месяц разбирала причины с управляющим.']);
  const v=variant('Управление','Старший продавец','Помогаю продавцам освоиться и организую работу смены.');
  const w=variant('Учет','Специалист по учету','Ищу расхождения в поставках и упрощаю проверку документов.');
  v.picks=[a.achievements[0].id];w.picks=[a.achievements[1].id,b.achievements[0].id];
  replaceProfile({...emptyProfile,owner:'Анна Орлова',demo:true,rows:[a,b],activeVariant:v.id,variants:[v,w]});
  alertState('',false)
 };
 $('endDemo').onclick=()=>$('resetWeb').click()
}
