// Display order is a projection. Never sort profile.rows or use visible indices as keys.
const monthsRu=['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'];
const shortMonths=['янв','фев','мар','апр','май','июн','июл','авг','сен','окт','ноя','дек'];
function readPoint(s){
 const m=s.trim().toLowerCase().match(/^(?:(?:(0?[1-9]|1[0-2])[./]|([а-яё]+)\.?\s+))?([1-9]\d{3})$/u);
 if(!m)return null;
 let month=Number(m[1])||null;
 if(m[2]){
  const word=m[2];
  const i=monthsRu.findIndex((v,i)=>[v.toLowerCase(),shortMonths[i],['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'][i],i===8?'сент':'',i===1?'февр':''].includes(word));
  if(i<0)return null;
  month=i+1
 }
 return {year:Number(m[3]),month}
}
function validPoint(d){
 return d&&Number.isInteger(d.year)&&d.year>=1000&&d.year<=9999&&(d.month===null||Number.isInteger(d.month)&&d.month>=1&&d.month<=12)
}
function validPeriod(p){
 if(!p||!validPoint(p.start))return false;
 if(p.current===true)return p.end===null;
 if(p.current!==false||!validPoint(p.end))return false;
 const a=p.start,b=p.end;
 return b.year>a.year||b.year===a.year&&(!a.month||!b.month||b.month>=a.month)
}
function parsePeriod(value=''){
 const parts=value.trim().toLowerCase().split(/\s*[-–—−]\s*/u);
 if(parts.length>2)return null;
 const start=readPoint(parts[0]);
 if(!start)return null;
 if(parts.length===1)return start.month?null:{start,end:{...start},current:false};
 const current=/^(?:по\s+)?(?:настоящее\s+время|сейчас|н\.?\s*в\.?)$/u.test(parts[1]);
 const p={start,current,end:current?null:readPoint(parts[1])};
 return validPeriod(p)?p:null
}
function rowPeriod(r){return r.period||parsePeriod(r.when)}
function pointLabel(d){return d.month?monthsRu[d.month-1]+' '+d.year:String(d.year)}
function periodLabel(p){
 const start=pointLabel(p.start);
 if(p.current)return start+' — настоящее время';
 if(!p.start.month&&!p.end.month&&p.start.year===p.end.year)return start;
 return start+' — '+pointLabel(p.end).toLowerCase()
}
function pluralTime(n,forms){
 const k=n%100,t=n%10;
 return n+' '+forms[k>=11&&k<=14?2:t===1?0:t>=2&&t<=4?1:2]
}
function duration(p,now=new Date()){
 if(!p?.start.month)return '';
 const b=p.current?{year:now.getFullYear(),month:now.getMonth()+1}:p.end;
 if(!b.month)return '';
 const total=(b.year-p.start.year)*12+b.month-p.start.month+1;
 if(total<=0)return '';
 const years=Math.floor(total/12),months=total%12;
 return [years&&pluralTime(years,['год','года','лет']),months&&pluralTime(months,['месяц','месяца','месяцев'])].filter(Boolean).join(' ')
}
function periodText(row){
 const p=rowPeriod(row);
 return [row.when,duration(p)].filter(Boolean).join(' · ')
}
function orderedIds(){
 const ids=profile.rows.map((r,i)=>i),manual=active().order;
 if(manual?.length){
  const pos=new Map(manual.map((id,i)=>[id,i]));
  return ids.sort((i,j)=>(pos.get(profile.rows[i].uid)??Infinity)-(pos.get(profile.rows[j].uid)??Infinity))
 }
 // 0 denotes an unknown month. Keep 13 distinct slots per calendar year.
 const score=d=>d.year*13+(d.month||0);
 const periods=profile.rows.map(rowPeriod);
 const end=p=>p.current?Infinity:score(p.end);
 return ids.sort((i,j)=>{
  const a=periods[i],b=periods[j];
  if(!a||!b)return Number(!!b)-Number(!!a);
  return end(b)-end(a)||score(b.start)-score(a.start)
 })
}
function resumeRows(){return orderedIds().map(i=>profile.rows[i]).filter(validEntry)}
function orderPanel(i){
 const list=[...$('list').children].map(el=>Number(el.dataset.index));
 const pos=list.indexOf(i);
 const panel=elem('div','');panel.className='orderPanel';
 const note=elem('small',active().order?.length?'Свой порядок в этом резюме':'Сначала последние места работы');
 panel.replaceChildren(note);
 for(const [delta,id,label] of [[-1,'moveUp','↑ Выше'],[1,'moveDown','↓ Ниже']]){
  const other=list[pos+delta];
  const b=button(label,()=>{
   if(busy||selected!==i||other===undefined)return;
   const ids=orderedIds(),a=ids.indexOf(i),b=ids.indexOf(other);
   [ids[a],ids[b]]=[ids[b],ids[a]];
   active().order=ids.map(n=>profile.rows[n].uid);render(i);mark()
  });
  b.id=id;b.disabled=other===undefined;panel.append(b)
 }
 const reset=button('По датам',()=>{if(!busy){delete active().order;render(i);mark()}});
 reset.id='autoOrder';reset.disabled=!active().order?.length;panel.append(reset);
 return panel
}
function readEditorPeriod(){
 const point=k=>({year:Number($(k+'Year').value),month:Number($(k+'Month').value)||null});
 return {start:point('start'),current:$('currentJob').checked,end:$('currentJob').checked?null:point('end')}
}
let initialPeriod='';
function updatePeriodControls(){
 const current=$('currentJob').checked;
 $('endMonth').disabled=$('endYear').disabled=current;
 const d=readEditorPeriod();
 $('tenure').textContent=validPeriod(d)?duration(d):'';
 $('dateError').textContent=''
}
function fillPeriod(row){
 const p=rowPeriod(row);
 for(const k of ['start','end']){
  $(k+'Year').value=p?.[k]?.year??'';
  $(k+'Month').value=p?.[k]?.month??''
 }
 $('currentJob').checked=p?.current??false;
 $('oldWhen').textContent=!p&&row.when?'Прежняя запись: '+row.when+'. Оставьте поля пустыми, чтобы сохранить ее.':'';
 initialPeriod=JSON.stringify(readEditorPeriod());
 updatePeriodControls()
}
function applyPeriod(row,isNew){
 const d=readEditorPeriod();
 if(!isNew&&JSON.stringify(d)===initialPeriod)return true;
 const now=new Date();
 let message='',focus='startYear';
 if(!validPoint(d.start))message='Укажите год начала четырьмя цифрами.';
 else if(d.current&&(d.start.year>now.getFullYear()||d.start.year===now.getFullYear()&&d.start.month>now.getMonth()+1))message='Текущая работа не может начаться в будущем.';
 else if(!d.current&&!validPoint(d.end)){message='Укажите год окончания или отметьте, что еще работаете здесь.';focus='endYear'}
 else if(!validPeriod(d)){message='Окончание работы раньше начала. Проверьте даты.';focus='endYear'}
 if(message){$('dateError').textContent=message;$(focus).focus();return false}
 row.period=d;row.when=periodLabel(d);
 return true
}
function initPeriods(){
 for(const k of ['start','end']){
  const select=$(k+'Month');
  select.append(new Option('Только год',''));
  monthsRu.forEach((v,i)=>select.append(new Option(v,String(i+1))));
  select.onchange=updatePeriodControls;
  $(k+'Year').oninput=updatePeriodControls
 }
 $('currentJob').onchange=updatePeriodControls
}
