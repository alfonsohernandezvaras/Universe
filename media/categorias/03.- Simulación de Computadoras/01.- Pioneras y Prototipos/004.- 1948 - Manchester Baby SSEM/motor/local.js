(()=>{
 const base='Universe.SSEM.R23.',native=window.fetch.bind(window),reply=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json'}});
 const call=async(op,name,asm)=>{
 const id='Universe.Baby.profile';
 let key=localStorage.getItem(id);
 if(!key){key=Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join('');localStorage.setItem(id,key)}
 const r=await native(new URL('index.php?ssemLibrary=1',document.baseURI),{method:'POST',headers:{'X-Baby-Profile':key,'Content-Type':'application/json'},body:JSON.stringify({op,name,asm})});
 const data=await r.json();if(!data.ok)throw Error(data.error);return data
 };
 window.fetch=async(url,opts={})=>{
 if(typeof url!=='string'||! /^(api|programs)\//.test(url))return native(url,opts);
 try{
 const path=decodeURIComponent(url.split('?')[0]),o=JSON.parse(opts.body||'{}'),name=String(o.name||'').replace(/\.asm$/i,'').toLowerCase()+'.asm';
 if(path.startsWith('programs/')){
 const file=path.slice(9);
 const src=/^[a-z0-9_-]+\.asm$/.test(file)?(await call('read',file)).asm??localStorage.getItem(base+file):null;return src==null?native(url,opts):new Response(src)}
 if(path==='api/list_projects.php'){
 const projects=Object.keys(localStorage).filter(k=>k.startsWith(base)).map(k=>({name:k.slice(base.length),type:'project'}));
 for(const name of (await call('list')).files)if(!projects.some(x=>x.name===name)&&!Object.hasOwn(window.BUILTIN_PROGRAMS,name))projects.push({name,type:'project'});
 if(!projects.some(x=>x.name==='custom_program.asm'))projects.push({name:'custom_program.asm',type:'project'});
 return reply({ok:true,projects})}
 if(path==='api/save_screen_calibration.php'){
 if(o.reset)localStorage.removeItem('Universe.SSEM.geometry');else localStorage.setItem('Universe.SSEM.geometry',JSON.stringify(o));return reply({ok:true})}
 if(Object.hasOwn(window.BUILTIN_PROGRAMS,name)||!/^[a-z0-9_-]+\.asm$/.test(name)||['invaders','pacman_mini','diffeqt','flash','hcf','hfr989','primegen','virpet'].includes(name.slice(0,-4)))throw Error('Usa otro nombre para tu programa');
 if(path==='api/save_project.php'&&typeof o.asm==='string')await call('save',name,o.asm);
 else if(path==='api/delete_project.php')await call('delete',name);
 else throw Error('Acción no disponible');
 localStorage.removeItem(base+name);return reply({ok:true})
 }catch(e){return reply({ok:false,error:e.message},400)}
 };
})();
