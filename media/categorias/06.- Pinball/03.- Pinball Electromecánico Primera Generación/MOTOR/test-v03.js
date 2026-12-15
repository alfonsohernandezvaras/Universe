const assert=require('node:assert/strict');
const EM=require('./em1');
function run(objects, power=true, vx=100){
 const c={radius:5,gravity:0,drag:0,restitution:.6,pins:[],walls:[],holes:[],captureSpeed:100,drainY:1000,bounds:[0,1000],emObjects:objects};
 const events=[];const e=new EM(c,{},(t,v)=>events.push(t));e.electrical.power=power;
 e.balls=[{x:91,y:100,vx,vy:20}];e.step(.02);return {b:e.balls[0],events};
}
const o={id:'R1',type:'rubberRebounder',ax:100,ay:70,bx:100,by:130,width:8,restitution:.95};
let a=run([o]);assert(Math.abs(a.b.vx+95)<1e-9);assert(Math.abs(a.b.vy-20)<1e-9);assert(a.events.includes('rubber'));assert(!a.events.includes('bonus'));assert(Math.hypot(a.b.vx,a.b.vy)<=Math.hypot(100,20));
assert.equal(run([o],false).b.vx,a.b.vx);assert.equal(run([]).b.vx,100);assert(Math.abs(run([{...o,restitution:2}]).b.vx+100)<1e-9);assert(Math.abs(run([{...o,damping:.5}]).b.vx+47.5)<1e-9);assert.equal(run([o],true,-100).b.vx,-100);
console.log('OK: restitución, energía, corte eléctrico, amortiguación, salida y ausencia de objeto');
