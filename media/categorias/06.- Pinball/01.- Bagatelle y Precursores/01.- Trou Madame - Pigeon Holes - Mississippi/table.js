'use strict';
// 01. Geometría común a la representación y a la física.
function pillars(c){
    const result=[];let x=c.walls[0].x1;
    for(const a of [...c.gates].sort((a,b)=>a.x-b.x)){
        const end=a.x-a.width/2;if(end>x)result.push({x1:x,y1:c.gateY,x2:end,y2:c.gateY,r:1});x=a.x+a.width/2;
    }
    if(x<c.walls[1].x1)result.push({x1:x,y1:c.gateY,x2:c.walls[1].x1,y2:c.gateY,r:1});return result;
}
function bumpers(c,mode){return c.bumpers||[];}
// 02. Textura estática determinista, sin elementos móviles.
function texture(wood,base){const t=document.createElement('canvas');t.width=t.height=512;const g=t.getContext('2d');let seed=53;const rnd=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);g.fillStyle=base;g.fillRect(0,0,512,512);for(let i=0;i<18000;i++){let x=rnd()*512,y=rnd()*512;g.fillStyle=rnd()>.5?'#ffffff0b':'#00000012';g.fillRect(x,y,wood?20+rnd()*160:1,wood?.5+rnd()*1.2:1);}return t;}
let cache,key;
// 02A. Arte de Trou Madame: recortes de la imagen aprobada.
// Los arcos y bandas siguen ligados a la geometría editable.
const artWood=new Image(), artCrown=new Image();
artWood.onload=artCrown.onload=()=>{key=null;};
artWood.src='trou_madame_wood.jpg'; artCrown.src='trou_madame_crown.jpg';
function drawClassic(g,c,l,r,t,b){
    g.save();
    g.shadowColor='#000';g.shadowBlur=18;g.shadowOffsetY=6;
    g.fillStyle='#633619';g.fillRect(l-30,t-30,r-l+60,b-t+60);
    g.shadowBlur=0;g.shadowOffsetY=0;
    g.drawImage(artWood,l-30,t-30,r-l+60,b-t+60);
    for(const [inset,color,width] of [[2,'#e0ad69',2],[8,'#35190e',5],[15,'#a56a38',3],[23,'#e0ad69',1]]){
        g.strokeStyle=color;g.lineWidth=width;g.strokeRect(l-30+inset,t-30+inset,r-l+60-2*inset,b-t+60-2*inset);
    }
    g.drawImage(artWood,l,t,r-l,b-t);
    if(artCrown.complete&&artCrown.naturalWidth)g.drawImage(artCrown,l,t,r-l,Math.max(1,c.gateY-t-44));
    g.restore();
}
function drawTable(ctx,c,mode){const k=mode+JSON.stringify(c);if(k!==key){key=k;cache=document.createElement('canvas');cache.width=c.width;cache.height=c.height;const g=cache.getContext('2d');const l=c.walls[0].x1,r=c.walls[1].x1,t=c.walls[0].y1,b=c.walls[0].y2;const wood=g.createPattern(texture(true,mode==='pigeon_holes'?'#54291b':'#86512c'),'repeat');const felt=g.createPattern(texture(false,mode==='mississippi'?'#365c43':'#254d38'),'repeat');
    const bg=g.createRadialGradient(300,500,100,300,500,700);bg.addColorStop(0,mode==='trou_madame'?'#59402b':mode==='pigeon_holes'?'#293b35':'#392c25');bg.addColorStop(1,'#100d0b');g.fillStyle=bg;g.fillRect(0,0,c.width,c.height);
    g.fillStyle='#d8b77b';g.font='bold 18px Georgia';g.textAlign='center';g.shadowColor='#000';g.shadowBlur=22;g.shadowOffsetY=8;g.fillStyle=wood;g.fillRect(l-30,t-30,r-l+60,b-t+60);g.shadowBlur=0;g.shadowOffsetY=0;
    g.strokeStyle='#c69a60';g.lineWidth=2;g.strokeRect(l-24,t-24,r-l+48,b-t+48);g.fillStyle=mode==='trou_madame'?wood:felt;g.fillRect(l,t,r-l,b-t);
    if(mode==='trou_madame'&&artWood.complete&&artWood.naturalWidth)drawClassic(g,c,l,r,t,b);
    const shade=g.createRadialGradient(300,500,40,300,500,600);shade.addColorStop(0,'#ffffff0c');shade.addColorStop(1,'#00000055');g.fillStyle=shade;g.fillRect(l,t,r-l,b-t);
    // Bandas y pilares con exactamente las mismas coordenadas que el motor.
    for(const w of [...c.walls,...bumpers(c,mode)]){g.lineCap='round';for(const [width,color] of [[w.r*2,'#21170f'],[w.r*1.6,wood],[w.r,mode==='trou_madame'?'#a16c3e':'#547858']]){g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.moveTo(w.x1,w.y1);g.lineTo(w.x2,w.y2);g.stroke();}}
    g.fillStyle=wood;g.fillRect(l,c.gateY-44,r-l,44);if(mode==='trou_madame'&&artWood.complete&&artWood.naturalWidth)g.drawImage(artWood,l,c.gateY-44,r-l,44);for(const a of c.gates){g.fillStyle='#140f0b';g.beginPath();g.moveTo(a.x-a.width/2,c.gateY);g.lineTo(a.x-a.width/2,c.gateY-15);g.ellipse(a.x,c.gateY-15,a.width/2,17,0,Math.PI,2*Math.PI);g.lineTo(a.x+a.width/2,c.gateY);g.fill();g.strokeStyle='#d4aa72';g.lineWidth=1;g.stroke();g.fillStyle='#f4d9a4';g.font='bold 12px Georgia';g.textAlign='center';g.fillText(a.points,a.x,c.gateY-33);}
    g.strokeStyle='#e6d5aa88';g.lineWidth=1;g.beginPath();g.moveTo(l+8,c.spawn.y);g.lineTo(r-8,c.spawn.y);g.stroke();
}ctx.drawImage(cache,0,0);}
// 03. Taco dinámico.
function drawCue(ctx,b,angle){ctx.save();ctx.translate(b.x,b.y);ctx.rotate(angle);const tip=-b.r-5;const q=ctx.createLinearGradient(0,-5,0,5);q.addColorStop(0,'#69411f');q.addColorStop(.45,'#f0c58a');q.addColorStop(1,'#78502a');ctx.fillStyle=q;ctx.beginPath();ctx.moveTo(tip,-2);ctx.lineTo(tip-140,-6);ctx.lineTo(tip-140,6);ctx.lineTo(tip,2);ctx.fill();ctx.restore();}

// V09: correspondencia entre geometría física e imagen aprobada.
const ART_MAP={"trou_madame": {"rect": [197.52475247524754, 165.625, 402.970297029703, 893.75]}, "pigeon_holes": {"rect": [214.85148514851485, 165.625, 385.1485148514852, 863.28125]}, "mississippi": {"rect": [223.76237623762378, 169.53125, 378.2178217821782, 859.375]}};
function artTransform(c,mode){const [l,t,r,b]=ART_MAP[mode].rect;const sx=(r-l)/(c.walls[1].x1-c.walls[0].x1),sy=(b-t)/(c.walls[0].y2-c.gateY);return {sx,sy,tx:l-c.walls[0].x1*sx,ty:t-c.gateY*sy};}
function drawCalibration(g,c){g.save();g.strokeStyle='#00eaff';g.lineWidth=2;for(const w of [...c.walls,...c.bumpers,...pillars(c)]){g.beginPath();g.moveTo(w.x1,w.y1);g.lineTo(w.x2,w.y2);g.stroke();}g.strokeStyle='#ffdb60';for(const a of c.gates)g.strokeRect(a.x-a.width/2,c.gateY-12,a.width,12);g.restore();}
