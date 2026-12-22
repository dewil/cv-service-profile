// pdf-export.js: подключать после resume.js. Код не запускался: проверьте pdfinfo, pdftotext и разрывы страниц в обеих сборках.
(()=>{
'use strict';
const VIOLET='#5030c8',WIDTH=499;
class UserError extends Error{}
let button=$('cvDownload'),working=false;
if(!button){
 button=document.createElement('button');
 button.id='cvDownload';
 button.textContent='Скачать PDF';
 button.disabled=$('cvPrint').disabled;
 $('cvPrint').before(button);
}
button.type='button';
const visible=el=>{
 const s=getComputedStyle(el);
 return !el.hidden&&s.display!=='none'&&s.visibility!=='hidden';
};
const unsupported=/[^\n -~\u00a0-\u024f\u0300-\u036f\u0384-\u03ce\u0400-\u052f\u1e00-\u1eff\u2000-\u200a\u2010-\u2027\u2030\u2032\u2033\u2039\u203a\u20ac\u20b4\u20b8\u20bd\u2116\u2122\u2212]/gu;
function clean(value,space){
 let t=value.normalize('NFC')
  .replace(/\r\n?|[\u2028\u2029]/g,'\n')
  .replace(/[\u00ad\u200b-\u200d\u2060\ufe0f\ufeff]/g,'')
  .replace(/\u2011/g,'-').replace(/\t/g,'    ');
 if(!/^(pre|break-spaces)/.test(space))t=t.replace(/[ \n\f]+/g,' ');
 else if(space==='pre-line')t=t.replace(/ +/g,' ');
 const bad=t.match(unsupported);
 if(bad)throw new UserError('В PDF не удалось отобразить некоторые знаки — '+[...new Set(bad)].slice(0,5).join(' ')+'.');
 return t;
}
function runs(el,size,width){
 const out=[],space=getComputedStyle(el).whiteSpace;
 const n=Math.max(8,Math.floor(width/size));
 for(const node of el.childNodes){
  if(node.nodeType===1&&!visible(node))continue;
  if(node.nodeName==='BR'){out.push({text:'\n'});continue}
  if(node.nodeType!==1&&node.nodeType!==3)continue;
  const t=clean(node.textContent,space);
  if(!t)continue;
  // Длинные строки делятся на фрагменты без добавления символов.
  const parts=new RegExp('\\S{'+(n+1)+'}','u').test(t)
   ?t.match(new RegExp('\\S{1,'+n+'}[^\\S\\n]*\\n?|[^\\S\\n]*\\n|[^\\S\\n]+','gu')):[t];
  const bold=node.nodeName==='STRONG'||node.nodeName==='B';
  for(const text of parts)out.push(bold?{text,bold}:{text});
 }
 return out;
}
function block(el,width=WIDTH){
 const tag=el.tagName,has=c=>el.classList.contains(c);
 const size=tag==='H1'?22:tag==='H2'?13.5:tag==='H3'?11.5:has('targetCV')?13:has('metaCV')?9.5:has('resume-credit')?8:10.5;
 const node={text:runs(el,size,width),fontSize:size,margin:[0,0,0,5]};
 if(/^H[1-3]$/.test(tag)){
  node.bold=true;
  if(tag!=='H3')node.color=VIOLET;
  if(tag!=='H1'){node.headlineLevel=1;node.margin=[0,tag==='H2'?11:5,0,tag==='H2'?6:2]}
 }else if(has('targetCV'))node.color=VIOLET;
 else if(has('metaCV'))node.color='#55515f';
 else if(has('resume-credit')){node.color='#77737f';node.margin=[0,14,0,0]}
 else node.style='body';
 return node;
}
function snapshot(){
 const page=$('pageCV'),img=page.querySelector('img.cvPortrait');
 const photo=img&&visible(img)?img.getAttribute('src'):'';
 if(photo&&!/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(photo))throw new UserError('Фото должно быть в формате JPEG.');
 const head=[],body=[];
 for(const el of page.children){
  if(el===img||!visible(el))continue;
  if(el.matches('h1,.targetCV,.metaCV'))head.push(block(el,photo?WIDTH-116:WIDTH));
  else if(el.matches('.entry:not(.brief)')){
   for(const child of el.children)if(visible(child))body.push(block(child));
  }else body.push(block(el));
 }
 const top=photo?[{columns:[{width:'*',stack:head},{width:100,image:photo,fit:[100,130]}],columnGap:16}]:head;
 return {photo,content:[...top,...body]};
}
button.onclick=async()=>{
 if(working||busy)return;
 previewCV();
 if($('cvPrint').disabled)return;
 const status=$('cvStatus');
 working=true;
 button.setAttribute('aria-busy','true');
 try{
  const {photo,content}=snapshot();
  setPrintTitle();
  const title=document.title;
  status.textContent='Создаём PDF…';
  if(photo){
   const image=new Image();image.src=photo;
   try{await image.decode()}catch{throw new UserError('Фото не читается. Замените или отключите его.')}
  }
  const definition={
   pageSize:'A4',pageMargins:[48,44,48,44],
   info:{author:'cv-service.ru',title},
   defaultStyle:{font:'Roboto',color:'#25222d',lineHeight:1.2,preserveLeadingSpaces:true},
   styles:{body:{}},content,
   // Заголовок переносится, если на странице нет начала его текста.
   pageBreakBefore:(node,following)=>!!node.headlineLevel&&node.startPosition.top>100&&!following.some(n=>n.style==='body')
  };
  const blob=await new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>reject(Error('timeout')),30000);
   try{window.pdfMake.createPdf(definition).getBlob(b=>{clearTimeout(timer);resolve(b)})}
   catch(e){clearTimeout(timer);reject(e)}
  });
  if($('builder').hidden)return;
  const url=URL.createObjectURL(blob),link=document.createElement('a');
  link.href=url;link.download=title+'.pdf';
  document.body.append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),60000);
  status.textContent='Резюме готово. Проверьте папку загрузок.';
 }catch(error){
  status.textContent=(error instanceof UserError?error.message:'Не удалось создать PDF.')+' Можно воспользоваться печатью.';
 }finally{
  working=false;
  button.removeAttribute('aria-busy');
 }
};
})();