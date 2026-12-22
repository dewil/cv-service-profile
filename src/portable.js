// Capture before the first render, with an empty seed marker and no editable DOM state.
const cleanTemplate='<!doctype html>\n'+document.documentElement.outerHTML;
function portable(){
 const raw=checkedData(profile).replaceAll('<','\\u003c');
 return cleanTemplate.replace('__PROFILE_JSON__',()=>raw)
  .replace('data-copy="'+seed.dataset.copy+'"',()=> 'data-copy="'+copyId()+'"');
}
$('download').onclick=()=>{
 const link=elem('a','');link.href=URL.createObjectURL(new Blob([portable()],{type:'text/html;charset=utf-8'}));
 link.download='profile-'+copyId()+'.html';document.body.append(link);link.click();link.remove();
 setTimeout(()=>URL.revokeObjectURL(link.href),30000);
 alertState('Копия редактора содержит все записи и личные данные. Храните ее у себя. Для отклика используйте PDF.',dirty)
};
