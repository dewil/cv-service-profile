const isRaster=b=>(b[0]===255&&b[1]===216&&b[2]===255)||(b[0]===137&&b[1]===80&&b[2]===78&&b[3]===71)||(String.fromCharCode(...b.slice(0,4))==='RIFF'&&String.fromCharCode(...b.slice(8,12))==='WEBP');
const useful=(w,h)=>Math.min(w,h)>=80&&w/h>=.48&&w/h<=1.38&&w*h<=20000000;
function jpg(source,w,h){
 if(!w||!h||w*h>20000000)throw Error('photo');
 const c=document.createElement('canvas'),k=Math.min(1,640/Math.max(w,h));
 c.width=Math.max(1,Math.round(w*k));c.height=Math.max(1,Math.round(h*k));
 const ctx=c.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(source,0,0,c.width,c.height);
 return c.toDataURL('image/jpeg',.9)
}
async function fromBytesPhoto(b,manual=false){
 if(!b.length||b.length>10000000||!isRaster(b))return null;
 const img=await createImageBitmap(new Blob([b]));
 try{if(!manual&&!useful(img.width,img.height))return null;return jpg(img,img.width,img.height)}
 finally{img.close()}
}
async function rtfPictures(bytes){
 const t=decoder.decode(bytes),result=[];
 for(const m of t.matchAll(/\\pict\b([^{}]*)/g)){
  if(result.length>=5)break;
  const goal=Number(m[1].match(/\\picwgoal(\d+)/)?.[1]);
  if(goal&&goal<800)continue;
  const match=m[1].match(/(?:\\(?:pngblip|jpegblip))(?:\\[a-z]+-?\d*\s*)*\s*([\da-f\s]+)/i);
  if(!match)continue;
  const hex=match[1].replace(/\s/g,'');
  if(hex.length<200||hex.length%2)continue;
  const data=new Uint8Array(hex.length/2);
  for(let i=0;i<data.length;i++)data[i]=parseInt(hex.slice(i*2,i*2+2),16);
  try{const img=await fromBytesPhoto(data);if(img&&!result.includes(img))result.push(img)}catch{}
 }
 return result
}
async function pdfPictures(page,mod){
 const result=[],ops=await page.getOperatorList(),O=mod.OPS;
 let mat=[1,0,0,1,0,0],stack=[];
 for(let i=0;i<ops.fnArray.length&&result.length<5;i++){
  const op=ops.fnArray[i],args=ops.argsArray[i];
  if(op===O.save)stack.push(mat);
  if(op===O.restore)mat=stack.pop()||mat;
  if(op===O.transform)mat=mod.Util.transform(mat,args);
  if(op!==O.paintImageXObject&&op!==O.paintInlineImageXObject)continue;
  if(Math.hypot(mat[0],mat[1])<40||Math.hypot(mat[2],mat[3])<40)continue;
  const y=page.getViewport({scale:1}).convertToViewportPoint(mat[4],mat[5])[1];
  if(y>page.view[3]*.43)continue;
  try{
   const obj=op===O.paintInlineImageXObject?args[0]:await new Promise(ok=>(args[0].startsWith('g_')?page.commonObjs:page.objs).get(args[0],ok));
   if(!obj||!useful(obj.width,obj.height))continue;
   const {width:w,height:h}=obj;
   let source=obj.bitmap;
   if(!source){
    const c=document.createElement('canvas');c.width=w;c.height=h;
    const ctx=c.getContext('2d'),im=ctx.createImageData(w,h),b=obj.data;
    const step=b.length/(w*h);
    if(![1,3,4].includes(step))continue;
    for(let n=0,j=0;n<b.length;n+=step,j+=4){
     im.data[j]=b[n];im.data[j+1]=step===1?b[n]:b[n+1];im.data[j+2]=step===1?b[n]:b[n+2];im.data[j+3]=step===4?b[n+3]:255
    }
    ctx.putImageData(im,0,0);source=c
   }
   const photo=jpg(source,w,h);if(!result.includes(photo))result.push(photo)
  }catch{}
 }
 return result
}
let editPhoto='',imageJob=0,photoChanged=false;
function drawPhoto(){
 const el=$('portrait');
 if(editPhoto)el.src=editPhoto;else el.removeAttribute('src');
 el.hidden=!editPhoto;$('removePhoto').hidden=!editPhoto;
 $('choosePhoto').textContent=editPhoto?'Заменить фото':'Добавить фото'
}
function startPhoto(){
 imageJob++;editPhoto=profile.photo||'';photoChanged=false;drawPhoto()
}
function savePhoto(){
 if(editPhoto)profile.photo=editPhoto;else delete profile.photo;
 if(photoChanged){$('cvPhoto').checked=false;for(const v of profile.variants)v.photo=false}
}
$('choosePhoto').onclick=()=>$('photoFile').click();
$('photoFile').onchange=async e=>{
 const f=e.target.files[0];e.target.value='';if(!f)return;
 const job=++imageJob;
 $('error').textContent='Загружаю фотографию…';
 const submit=$('form').querySelector('[type=submit]');submit.disabled=true;
 try{
  if(f.size>10000000)throw Error();
  const data=await fromBytesPhoto(new Uint8Array(await f.arrayBuffer()),true);
  if(!data)throw Error();
  if(job===imageJob){editPhoto=data;photoChanged=true;drawPhoto();$('error').textContent=''}
 }catch{if(job===imageJob)$('error').textContent='Не удалось прочитать фото. Выберите JPG, PNG или WebP до 10 МБ и 20 Мп.'}
 finally{if(job===imageJob)submit.disabled=false}
};
$('removePhoto').onclick=()=>{imageJob++;editPhoto='';photoChanged=true;drawPhoto();$('form').querySelector('[type=submit]').disabled=false;$('error').textContent=''};
$('modal').addEventListener('close',()=>{imageJob++;editPhoto='';drawPhoto();$('form').querySelector('[type=submit]').disabled=false});
function offerPhotos(images){
 const box=$('photoChoices');box.replaceChildren();
 if(!images.length){box.append(elem('small','Фото не найдено. После переноса можно добавить его в разделе "Мой профиль".'));return}
 box.append(elem('b','Фото из резюме'),elem('small','Среди изображений могут быть логотипы. Нажмите на свою фотографию или выберите "Без фото".'));
 const options=elem('div','');options.className='photoOptions';
 for(const [i,src] of ['',...images].entries()){
  const label=elem('label',''),radio=document.createElement('input');radio.type='radio';radio.name='photoOption';radio.value=i;radio.checked=false;label.append(radio);
  if(src){const img=new Image();img.src=src;img.alt='Изображение '+i;label.append(img)}
  else label.append('Без фото');
  options.append(label)
 }
 const status=elem('p','Выбор пока не сделан.');
 status.id='photoStatus';status.setAttribute('role','status');
 options.setAttribute('role','radiogroup');options.setAttribute('aria-label','Фото для профиля');
 options.onchange=e=>{
  status.textContent=e.target.value==='0'?'Профиль будет без фото.':'Фото выбрано для профиля. Добавить его в PDF можно отдельно.';
  $('reviewError').textContent=''
 };
 box.append(options,status)
}
function drawAvatar(){
 const a=$('avatar');a.hidden=!profile.photo;
 if(profile.photo)a.src=profile.photo;else a.removeAttribute('src')
}
drawAvatar();

