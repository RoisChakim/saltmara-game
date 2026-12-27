/* SALTMARA_LITE_V1 — original articulated, offline models */
(() => {
'use strict';
window.__READY = false;
const T = window.THREE;
if (!T) throw new Error('Three.js lokal tidak ditemukan.');
const PI = Math.PI;
function sheet(data){
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(data,3));
 g.computeVertexNormals();return g;
}
const G = {
 box:new T.BoxGeometry(1,1,1),
 ball:new T.SphereGeometry(1,10,6),
 cylinder:new T.CylinderGeometry(1,1,1,8),
 cone:new T.ConeGeometry(1,1,6),
 rock:new T.DodecahedronGeometry(1,0),
 ring:new T.TorusGeometry(1,.16,4,10),
 arc:new T.TorusGeometry(1,.095,4,24,PI*1.68),
 handle:new T.TorusGeometry(1,.11,3,8,PI),
 disc:new T.CircleGeometry(1,12),
 flag:sheet([
  -.5,0,0,.5,0,0,0,1,0,.5,0,0,-.5,0,0,0,1,0
 ]),
 tuft:sheet([
  -.12,0,0,.12,0,0,.10,.64,.08,
  0,0,-.13,0,0,.13,-.09,.48,.05,
  -.09,0,-.09,.09,0,.09,-.13,.57,.15
 ]),
 petals:sheet([
  0,0,0,-.17,.07,.28,.17,.07,.28,
  0,0,0,.28,.07,.17,.28,.07,-.17,
  0,0,0,.17,.07,-.28,-.17,.07,-.28,
  0,0,0,-.28,.07,-.17,-.28,.07,.17
 ])
};
const pennant=[],flutter=[];
for(let i=0;i<4;i++){
 const y=i/4,ny=(i+1)/4,w=(1-y)*.5,nw=(1-ny)*.5;
 const strip=[-w,y,0,w,y,0,-nw,ny,0,w,y,0,nw,ny,0,-nw,ny,0];
 pennant.push(...strip);for(let j=1;j<strip.length;j+=3)flutter.push(strip[j]**1.4);
}
G.pennant=sheet(pennant);
G.pennant.setAttribute('flutter',new T.Float32BufferAttribute(flutter,1));
const windClock={value:0},clothCache=new Map();
function cloth(base){
 if(!clothCache.has(base)){
  const m=base.clone();m.side=T.DoubleSide;
  m.onBeforeCompile=shader=>{
   shader.uniforms.coastWind=windClock;
   shader.vertexShader=shader.vertexShader
    .replace('#include <common>','#include <common>\nuniform float coastWind;\nattribute float flutter;')
    .replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.z+=sin(coastWind*2.8+position.x*.7+position.z*.3)*.16*flutter;\ntransformed.x+=cos(coastWind*2.1+position.y)*.035*flutter;');
  };
  m.customProgramCacheKey=()=>'saltmara-cloth-r3';
  clothCache.set(base,m);
 }
 return clothCache.get(base);
}
const cache=new Map();
function mat(hex,glow=0) {
 const key=hex+':'+glow;
 if(!cache.has(key)) cache.set(key,new T.MeshLambertMaterial({
  color:new T.Color(hex).convertSRGBToLinear(),emissive:glow,flatShading:true
 }));
 return cache.get(key);
}
const M={
 skin:mat(0xb77b52),dark:mat(0x182a35),hair:mat(0x20232c),
 gold:mat(0xffcc69),white:mat(0xffedce),wood:mat(0x63402f),
 teal:mat(0x087f84),red:mat(0xe46248),stone:mat(0x698b8c),
 wall:mat(0xffdfad),roof:mat(0x183f56),leaf:mat(0x28794e),
 pine:mat(0x164f49),glass:mat(0xffd786,0xc77a24),
 eye:mat(0xc9f7ef,0x527c79),wisp:mat(0x4e7188,0x08121c),
 water:mat(0x41bdb6,0x123333),
 foliage:new T.MeshLambertMaterial({color:0xffffff,side:T.DoubleSide,flatShading:true})
};
function group(name,parent,x=0,y=0,z=0){
 const o=new T.Group();o.name=name;o.position.set(x,y,z);
 if(parent)parent.add(o);return o;
}
function part(p,g,m,x,y,z,sx,sy,sz){
 const o=new T.Mesh(g,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);
 p.add(o);return o;
}
const box=(p,m,x,y,z,w,h,d)=>part(p,G.box,m,x,y,z,w,h,d);
const ball=(p,m,x,y,z,xs,ys,zs)=>part(p,G.ball,m,x,y,z,xs,ys,zs);
const cyl=(p,m,x,y,z,r,h)=>part(p,G.cylinder,m,x,y,z,r,h,r);
const cone=(p,m,x,y,z,r,h)=>part(p,G.cone,m,x,y,z,r,h,r);
function staticRoot(name){const o=group(name);o.userData.static=true;return o;}
function lantern(p,x,y,z,scale=1){
 const g=group('lantern',p,x,y,z);g.scale.setScalar(scale);
 box(g,M.dark,0,.03,0,.45,.1,.45);
 const f=box(g,M.glass,0,.3,0,.30,.48,.30);f.name='flame';
 cone(g,M.gold,0,.61,0,.34,.18);
 part(g,G.handle,M.dark,0,.68,0,.19,.19,.19);return g;
}
function human(kind){
 const root=group(kind),b=group('body',root);
 const coat=kind==='tomas'?M.roof:kind==='pip'?M.red:M.teal;
 const r={body:b,hip:[],knee:[],arm:[],elbow:[],phase:0};
 root.userData.rig=r;
 box(b,M.dark,0,1.26,0,.78,.36,.48);
 box(b,coat,0,1.95,0,1.02,1.12,.59);
 box(b,M.gold,0,1.48,.32,1.05,.13,.11);
 box(b,M.gold,0,1.49,.40,.23,.22,.09);
 box(b,M.wood,0,2.03,-.42,.73,.85,.29);
 const strap=box(b,M.wood,.12,2.04,.34,.15,1.04,.10);
 strap.rotation.z=-.3;
 cyl(b,M.skin,0,2.67,0,.18,.36); // visible neck
 const head=group('head',b,0,3.03,0);r.head=head;
 if(kind==='hero')head.scale.setScalar(1.12);
 ball(head,M.skin,0,0,0,.41,.47,.35);
 box(head,M.skin,0,-.21,.17,.56,.23,.34);
 ball(head,M.skin,0,.01,.35,.09,.12,.13);
 box(head,M.hair,0,.35,-.05,.76,.20,.63);
 box(head,M.hair,-.29,.10,-.12,.13,.49,.43);
 for(const s of [-1,1]){
  box(head,M.white,s*.17,.07,.322,.21,.14,.045);
  box(head,M.dark,s*.15,.065,.353,.085,.115,.035);
  const brow=box(head,M.hair,s*.17,.17,.345,.25,.065,.06);
  brow.rotation.z=s*.18;
  ball(head,M.skin,s*.41,-.015,0,.08,.14,.09);
 }
 const mouth=box(head,M.dark,0,-.245,.351,.24,.035,.025);
 mouth.rotation.z=kind==='hero'?.12:0;
 const scar=box(head,M.red,.27,-.045,.328,.025,.23,.02);
 scar.rotation.z=-.3;
 const ear=part(head,G.ring,M.gold,-.43,-.14,0,.09,.12,.09);
 ear.rotation.y=PI/2;
 if(kind==='tomas'){
  cone(head,M.roof,0,.58,-.03,.50,.47);
  cone(head,M.white,0,-.39,.21,.23,.34).rotation.x=PI;
 }else if(kind==='pip'){
  box(head,M.gold,0,.31,.30,.73,.12,.18);
 }else{
  box(head,M.red,0,.29,.315,.74,.13,.10);
  box(b,M.gold,-.62,2.42,0,.35,.25,.66).rotation.z=-.18;
 }
 const scarf=group('scarf',b,.34,2.48,-.38);r.scarf=scarf;
 box(scarf,M.red,0,-.48,-.08,.45,1.10,.10).rotation.z=-.18;
 for(let i=0;i<2;i++){
  const s=i?1:-1;
  const hip=group('hip',b,s*.27,1.16,0);
  box(hip,M.dark,0,-.28,0,.33,.59,.36);
  const knee=group('knee',hip,0,-.56,0);
  box(knee,coat,0,-.25,0,.27,.49,.29);
  box(knee,M.wood,0,-.48,.12,.35,.22,.59);
  r.hip.push(hip);r.knee.push(knee);
  const arm=group('shoulder',b,s*.67,2.43,0);
  box(arm,coat,0,-.26,0,.30,.57,.34);
  const elbow=group('elbow',arm,0,-.56,0);
  box(elbow,M.wood,0,-.24,0,.24,.43,.26);
  ball(elbow,M.skin,0,-.48,.025,.14,.17,.14);
  r.arm.push(arm);r.elbow.push(elbow);
 }
 if(kind==='hero'){
  root.scale.setScalar(1.12);
  box(b,M.red,-.45,1.90,-.43,.85,1.25,.12).rotation.z=-.18;
  box(b,M.gold,-.83,1.75,-.42,.09,1.15,.15).rotation.z=-.18;
  cyl(b,M.wood,-.48,2.97,-.55,.045,1.72);
  moonHalo(b,-.48,3.72,-.55,.40);
  part(b,G.rock,M.gold,0,2.22,.37,.14,.22,.07);
  r.lantern=lantern(r.elbow[1],0,-.94,.13,.8);
  ball(b,M.glass,0,2.26,-.62,.17,.26,.13);
  for(const s of [-1,1])part(b,G.rock,M.teal,s*.15,2.48,-.62,.17,.07,.10).rotation.z=s*.5;
 }
 return root;
}
function smooth(o,axis,v,k){o.rotation[axis]+=(v-o.rotation[axis])*k;}
function poseHuman(o,pose,t,dt=1/60,speed=0){
 const r=o.userData.rig,k=1-Math.exp(-14*dt);
 const walk=pose==='walk'||pose==='run',air=pose==='jump',ride=pose==='ride';
 const v=walk?Math.max(0,speed):0;
 r.gait=(r.gait||0)+(v-(r.gait||0))*(1-Math.exp(-10*dt));
 const gait=Math.min(1,r.gait/6.5),run=Math.max(0,Math.min(1,(r.gait-6.5)/5));
 r.phase+=v*dt*Math.PI*2/(2.6+v*.25);
 const s=Math.sin(r.phase),c=Math.cos(r.phase),a=.58*gait+.30*run;
 r.body.position.y+=(.02*Math.sin(t*2.4)*(1-gait)+gait*(.025+.035*run)*Math.cos(r.phase*2)-r.body.position.y)*k;
 smooth(r.body,'x',ride?-.05:-.045*gait-.08*run,k);
 smooth(r.body,'z',s*.025*gait+.012*Math.sin(t*1.4)*(1-gait),k);
 smooth(r.body,'y',s*.055*gait,k);
 smooth(r.head,'y',-.04*s*gait+Math.sin(t*.6)*.13*(1-gait),k);
 smooth(r.head,'x',air?-.15:.025*Math.sin(t*1.5),k);
 smooth(r.scarf,'x',-.15-speed*.025+.08*Math.sin(t*4),k);
 for(let i=0;i<2;i++){
  const q=i?-s:s,lift=Math.max(0,i?c:-c);
  smooth(r.hip[i],'x',ride?-1.35:air?-.55:q*a,k);
  smooth(r.knee[i],'x',ride?1.45:air?1:.06+gait*(.9+.5*run)*lift*lift,k);
  smooth(r.arm[i],'x',air?-1.3:ride?-.6:-q*a*.8,k);
  smooth(r.arm[i],'z',(i?1:-1)*(air?.3:.07+.025*gait),k);
  smooth(r.elbow[i],'x',ride?-.7:-.15-gait*(.2+.18*Math.max(0,q))-.45*run,k);
 }
 if(pose==='lantern'){
  smooth(r.arm[1],'x',-1.3,k);smooth(r.arm[1],'z',-.55+Math.sin(t*13)*.45,k);
  smooth(r.elbow[1],'x',-.4,k);
 }
 if(pose==='cast'){
  smooth(r.arm[0],'x',-.7,k);smooth(r.elbow[0],'x',-.9,k);
 }
 if(pose==='vista'||pose==='dash'||pose==='ward'){
  const guard=pose!=='dash';
  r.body.position.y=guard?.015:.08;
  r.body.rotation.set(guard?-.05:-.15,guard?-.12:.14,guard?.07:-.10);
  r.head.rotation.set(-.035,guard?-.18:.24,guard?-.05:.06);
  r.hip[0].rotation.x=guard?.25:-.82;
  r.hip[1].rotation.x=guard?-.36:.64;
  r.knee[0].rotation.x=guard?.16:.45;r.knee[1].rotation.x=guard?.44:1.10;
  r.arm[0].rotation.set(guard?-.35:-.90,0,guard?-.30:-.12);
  r.arm[1].rotation.set(guard?-1.18:.48,0,guard?.56:.20);
  r.elbow[0].rotation.x=guard?-.92:-.65;r.elbow[1].rotation.x=guard?-.38:-.72;
 }
 if(r.lantern){
  r.lantern.rotation.x=-(r.body.rotation.x+r.arm[1].rotation.x+r.elbow[1].rotation.x)+Math.sin(t*5)*.09;
  r.lantern.rotation.z=-(r.body.rotation.z+r.arm[1].rotation.z)*.85;
 }
}
function buildWisp(){
 const o=group('storm-wisp'),b=group('body',o),r={body:b,legs:[],knees:[],phase:0};
 o.userData.rig=r;
 o.scale.setScalar(1.30);
 ball(b,M.wisp,0,1.28,0,.62,.59,.46);
 cone(b,M.dark,0,1.83,-.05,.33,.42);
 for(const s of [-1,1])cone(b,M.gold,s*.42,1.90,-.04,.13,.68).rotation.z=-s*.45;
 for(let i=0;i<2;i++){
  const s=i?1:-1;
  box(b,M.eye,s*.18,1.37,.415,.25,.14,.08).rotation.z=s*.24;
  box(b,M.dark,s*.18,1.50,.425,.29,.07,.09).rotation.z=s*.24;
  const leg=group('leg',b,s*.34,.9,0);
  box(leg,M.dark,0,-.20,0,.19,.42,.22);
  const knee=group('knee',leg,0,-.38,0);
  box(knee,M.wisp,0,-.19,0,.13,.39,.16);
  box(knee,M.dark,0,-.39,.14,.26,.16,.43);
  r.legs.push(leg);r.knees.push(knee);
  const arm=box(b,M.wisp,s*.58,1.04,.03,.17,.55,.20);
  arm.rotation.z=s*.5;
 }
 box(b,M.dark,0,1.09,.419,.23,.055,.04);
 for(const s of [-1,1])cone(b,M.white,s*.085,1.04,.46,.045,.16).rotation.x=PI;
 return o;
}
function poseWisp(o,pose,t,dt=1/60,speed=0){
 const r=o.userData.rig,k=1-Math.exp(-12*dt);
 r.phase+=dt*(speed*4+1);
 const s=Math.sin(r.phase),walking=pose!=='idle';
 r.body.position.y=.015*Math.sin(t*3)+(walking?.035*Math.abs(s):0);
 smooth(r.body,'x',pose==='attack'?-.2:0,k);
 for(let i=0;i<2;i++){
  const q=i?s:-s;
  smooth(r.legs[i],'x',walking?q*.5:0,k);
  smooth(r.knees[i],'x',walking?Math.max(0,-q)*.7:.08,k);
 }
}
function buildCowCart(){
 const o=group('ox-cart'),r={wheels:[],legs:[],phase:0};o.userData.rig=r;
 box(o,M.wood,0,1.12,-.55,1.8,.28,2.35);
 box(o,M.teal,0,1.56,-1.4,1.82,.67,.15);
 for(const s of [-1,1]){
  box(o,M.wood,s*.91,1.45,-.55,.12,.58,2.4);
  box(o,M.wood,s*.58,.90,1.55,.12,.12,2.8);
  for(const z of [-1.25,.25]){
   const w=group('wheel',o,s*1.06,.64,z);
   const tire=cyl(w,M.dark,0,0,0,.62,.23);tire.rotation.z=PI/2;
   const hub=cyl(w,M.gold,0,0,0,.22,.26);hub.rotation.z=PI/2;
   box(w,M.wood,0,0,0,.28,.12,1.0);
   r.wheels.push(w);
  }
 }
 ball(o,M.white,0,1.25,2.55,.64,.64,1.08);
 ball(o,M.wood,0,1.55,3.48,.45,.45,.51);
 box(o,M.dark,0,1.35,3.86,.65,.28,.27);
 for(const s of [-1,1]){
  cone(o,M.white,s*.44,1.95,3.45,.12,.52).rotation.z=-s*.5;
  box(o,M.dark,s*.29,1.67,3.84,.085,.10,.03);
  for(const z of [1.95,3.12]){
   const l=group('ox-leg',o,s*.39,.95,z);
   box(l,M.wood,0,-.30,0,.23,.65,.25);
   box(l,M.dark,0,-.65,.05,.29,.18,.38);
   r.legs.push(l);
  }
 }
 box(o,M.gold,0,1.56,2.8,1.65,.14,.18);
 return o;
}
function poseCow(o,pose,t,dt=1/60,speed=0){
 const r=o.userData.rig;r.phase+=speed*dt*1.8;
 for(let i=0;i<4;i++){
  r.wheels[i].rotation.x=r.phase;
  r.legs[i].rotation.x=pose==='pull'?Math.sin(r.phase+(i===0||i===3?0:PI))*.42:0;
 }
}
function buildBoat(){
 const o=group('sailboat');
 ball(o,M.wood,0,.30,0,.88,.46,2.1);
 box(o,M.gold,0,.54,-.1,1.49,.12,3.25);
 cyl(o,M.wood,0,2.20,0,.075,3.3);
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute([0,3.77,0,0,1.05,0,1.62,1.22,0],3));
 geo.computeVertexNormals();
 const sail=new T.Mesh(geo,new T.MeshLambertMaterial({color:0xf0dfac,side:T.DoubleSide}));
 o.add(sail);sail.name='sail';
 box(o,M.teal,0,.79,-1.3,1.5,.40,.16);
 return o;
}
function tree(type){
 const o=staticRoot(type);
 cyl(o,M.wood,0,1.25,0,type==='palm'?.13:.23,2.5);
 if(type==='pine'){
  for(let i=0;i<3;i++)cone(o,M.pine,0,2+i*.64,0,1.25-i*.27,1.65);
 }else if(type==='palm'){
  for(let i=0;i<5;i++){
   const a=i*PI*2/5,g=group('frond',o,0,2.8,0);g.rotation.y=a;
   const f=part(g,G.rock,M.leaf,0,-.12,.95,.36,.13,1.24);f.rotation.x=.20;
  }
 }else{
  part(o,G.rock,M.leaf,0,2.95,0,1.35,1.12,1.28);
  part(o,G.rock,mat(0x518b4d),-.72,2.56,.35,.86,.72,.87);
 }
 return o;
}
function house(){
 const o=staticRoot('house');
 box(o,M.stone,0,.13,0,2.83,.26,2.34);
 box(o,M.wall,0,1.1,0,2.6,2.2,2.1);
 box(o,M.stone,1.42,.12,-.3,1.02,.24,1.52);
 box(o,M.wall,1.42,.78,-.3,.86,1.32,1.34);
 box(o,M.teal,1.52,1.54,-.3,1.30,.12,1.68).rotation.z=-.26;
 box(o,M.gold,2.13,1.38,-.3,.08,.10,1.72);
 box(o,M.wood,1.52,.91,.39,.43,.62,.08);
 box(o,M.glass,1.52,.91,.44,.31,.48,.025);
 for(const z of [-1.055,1.055])part(o,G.flag,M.wall,0,2.2,z,2.6,.82,1);
 for(const s of [-1,1])for(let i=0;i<3;i++){
  const x=s*(.27+i*.53);
  box(o,i%2?M.teal:M.roof,x,3.05-Math.abs(x)*.60+(i===2?.10:0),0,.67,.12,2.65).rotation.z=-s*(i===2?.23:.52);
 }
 box(o,M.gold,0,3.10,0,.12,.12,2.75);
 part(o,G.disc,M.wood,0,2.52,1.075,.26,.26,1);
 part(o,G.disc,M.glass,0,2.52,1.085,.19,.19,1);
 box(o,M.wood,0,2.52,1.10,.035,.40,.025);
 box(o,M.wood,0,.69,1.10,.61,1.38,.10);
 box(o,M.gold,.19,.72,1.17,.07,.07,.05);
 box(o,M.stone,0,.09,1.42,1.05,.18,.55);
 box(o,M.stone,0,.07,1.76,1.36,.14,.66);
 box(o,M.red,0,1.99,1.48,1.38,.10,.88).rotation.x=.17;
 for(const s of [-1,1])box(o,M.wood,s*.57,.96,1.77,.07,1.80,.07);
 for(const s of [-1,1]){
  box(o,M.gold,s*1.60,2.29,0,.10,.10,2.75);
  for(const z of [-1.06,1.06]){
   box(o,M.wood,s*1.25,1.1,z,.13,2.2,.13);
   box(o,M.gold,s*.65,2.61,z,1.55,.075,.085).rotation.z=-s*.56;
   box(o,M.wood,s*1.12,1.96,z,.09,.52,.10).rotation.z=-s*.6;
  }
  box(o,M.wood,s*1.31,.22,0,.10,.14,2.15);
  box(o,M.wood,s*.80,1.27,1.10,.64,.76,.10);
  box(o,M.glass,s*.80,1.27,1.16,.48,.60,.025);
  box(o,M.wood,s*.80,1.27,1.19,.045,.62,.025);
  box(o,M.wood,s*.80,1.27,1.19,.50,.045,.025);
  box(o,M.wood,s*1.32,1.31,-.15,.10,.72,.64);
  box(o,M.glass,s*1.38,1.31,-.15,.025,.56,.48);
  box(o,M.wood,s*1.40,1.31,-.15,.025,.58,.045);
  box(o,M.teal,s*.80,.82,1.24,.68,.17,.28);
  for(let i=0;i<3;i++)part(o,G.petals,i%2?M.gold:M.red,s*.80+(i-1)*.19,.94,1.28,.48,.60,.48);
 }
 for(const z of [-1.08,1.08])box(o,M.wood,0,.22,z,2.6,.14,.10);
 box(o,M.red,-.77,2.85,-.52,.30,.9,.34);
 box(o,M.gold,-.77,3.32,-.52,.40,.10,.44);
 for(let i=0;i<5;i++){
  const x=-.96+i*.48,y=2.12-.14*Math.sin(i*PI/4);
  const f=part(o,G.pennant,cloth(i%2?M.gold:M.red),x,y,1.19,.27,.30,1);f.rotation.z=PI;
  if(i<4){const ny=2.12-.14*Math.sin((i+1)*PI/4);
   const rope=box(o,M.dark,x+.24,(y+ny)/2,1.18,Math.hypot(.48,ny-y),.022,.022);rope.rotation.z=Math.atan2(ny-y,.48);
  }
 }
 return o;
}
function temple(){
 const o=staticRoot('rain-shrine');
 box(o,M.stone,0,.18,0,3.1,.36,2.8);
 for(const x of [-1.1,1.1])for(const z of [-.95,.95])cyl(o,M.red,x,1.4,z,.14,2.4);
 box(o,M.teal,0,1.3,-.98,2.15,2.1,.16);
 for(let i=0;i<2;i++){
  const r=cone(o,i?M.gold:M.roof,0,2.6+i*.64,0,2-i*.44,.95);
  r.rotation.y=PI/4;
 }
 box(o,M.gold,0,.76,.2,.9,1.1,.7);return o;
}
function stall(){
 const o=staticRoot('market-stall');
 for(const x of [-1,1])for(const z of [-.65,.65])cyl(o,M.wood,x,1.2,z,.065,2.4);
 box(o,M.red,0,2.28,0,2.35,.14,1.75);
 box(o,M.gold,0,1,0,2.12,.23,1.3);
 for(let i=0;i<5;i++)ball(o,i%2?M.leaf:M.red,-.75+i*.37,1.25,0,.20,.20,.23);
 return o;
}
function lighthouse(){
 const o=staticRoot('bell-lighthouse');
 cyl(o,M.stone,0,.16,0,.96,.32);
 cyl(o,M.wall,0,2.1,0,.75,4.2);
 cyl(o,M.red,0,2.8,0,.77,.72);
 box(o,M.dark,0,.67,-.756,.34,1.05,.035);
 box(o,M.dark,-.756,3.65,0,.035,.35,.20);
 cyl(o,M.dark,0,4.32,0,1.04,.20);
 cyl(o,M.glass,0,4.79,0,.55,.72);
 for(let i=0;i<6;i++){
  const a=i*PI/3;
  cyl(o,M.dark,Math.sin(a)*.72,4.82,Math.cos(a)*.72,.045,.88);
 }
 cyl(o,M.dark,0,5.23,0,.92,.12);
 cone(o,M.roof,0,5.52,0,1.05,.56);
 cone(o,M.gold,0,5.98,0,.10,.46);
 for(const s of [-1,1])cyl(o,M.dark,s*1.27,6.29,0,.085,2.45);
 moonHalo(o,0,7.10,0,1.85);
 return o;
}
function windmill(){
 const o=group('windmill');o.userData.windmill=true;
 cyl(o,M.wall,0,1.5,0,.87,3);
 cone(o,M.roof,0,3.35,0,1.25,1.0);
 const sails=group('sails',o,0,2.98,.92);
 for(let i=0;i<4;i++){
  const arm=group('blade',sails);arm.rotation.z=i*PI/2;
  box(arm,M.wood,0,.95,0,.10,2.0,.10);
  box(arm,M.white,.24,1.36,0,.50,1.15,.07);
 }
 ball(sails,M.gold,0,0,.04,.22,.22,.18);return o;
}
function buildLantern(){
 const o=group('festival-lantern');
 cyl(o,M.wood,0,1.25,0,.07,2.5);
 box(o,M.wood,.24,2.49,0,.6,.08,.08);
 box(o,M.dark,.46,2.37,0,.025,.18,.025);
 lantern(o,.46,1.50,0,.9);return o;
}
function lampPost(){
 const o=staticRoot('lamp-post');
 cyl(o,M.dark,0,1.45,0,.065,2.9);
 box(o,M.dark,.23,2.88,0,.56,.10,.10);
 box(o,M.dark,.47,2.77,0,.025,.14,.025);
 lantern(o,.47,2.01,0,.8);return o;
}
function lanternLine(span=24){
 const o=staticRoot('festival-lantern-line');
 const wire=t=>8.4-Math.sin(t*PI)*1.15;
 for(const s of [-1,1]){
  cyl(o,M.wood,s*span/2,4.25,0,.10,8.5);
  box(o,M.gold,s*span/2,8.55,0,.25,.14,.25);
 }
 for(let i=0;i<12;i++){
  const x=-span/2+i*span/12,y=wire(i/12),ny=wire((i+1)/12);
  const rope=box(o,M.dark,x+span/24,(y+ny)/2,0,Math.hypot(span/12,ny-y),.035,.035);rope.rotation.z=Math.atan2(ny-y,span/12);
 }
 for(let i=0;i<6;i++){
  const t=(i+.5)/6,x=(t-.5)*span,y=wire(t);
  box(o,M.dark,x,y-.365,0,.028,.73,.028);
  lantern(o,x,y-1.6,0);
 }
 return o;
}
function rock(){
 const o=staticRoot('rock');
 part(o,G.rock,M.stone,0,.45,0,.85,.65,.74);return o;
}
function moonHalo(p,x,y,z,r){
 const o=group('split-moon',p,x,y,z);
 for(const [m,s,d] of [[M.red,1,0],[M.gold,.88,.12]]){
  const arc=part(o,G.arc,m,0,0,d*r,r*s,r*s,r*.7);arc.rotation.z=-PI*.34;
 }
 cyl(o,M.dark,0,.36*r,0,.025*r,.55*r);
 part(o,G.rock,M.glass,0,-.15*r,.03*r,.18*r,.34*r,.12*r);
 return o;
}
function moonGate(){
 const o=staticRoot('split-moon-gate');
 for(const s of [-1,1]){
  box(o,M.wall,s*2.65,.30,0,.95,.60,1.1);box(o,M.red,s*2.65,2.5,0,.38,4.5,.42);
  cyl(o,M.gold,s*2.65,4.45,0,.27,.25);
 }
 moonHalo(o,0,5.3,0,3.05);return o;
}
function surveyPost(){
 const o=staticRoot('atlas-waystone');
 cyl(o,M.wood,0,.8,0,.12,1.6);box(o,M.teal,0,.95,.09,.85,.52,.17);
 moonHalo(o,0,1.87,0,.49);
 for(const s of [-1,1])part(o,G.rock,M.stone,s*.55,.16,0,.37,.22,.30);
 return o;
}
function grass(){
 const o=staticRoot('salt-grass');
 const b=part(o,G.tuft,M.foliage,0,0,0,1,1,1);b.name='blades';
 return o;
}
function flowers(){
 const o=staticRoot('moon-flowers');
 const b=part(o,G.tuft,M.foliage,0,0,0,.7,.65,.7);b.name='blades';
 const p=part(o,G.petals,M.foliage,0,.36,0,1,1,1);p.name='petals';
 return o;
}
function garden(){
 const o=staticRoot('rice-terrace');
 box(o,M.stone,0,.10,0,4.8,.22,7.4);box(o,M.water,0,.24,0,4.35,.06,6.9);
 for(const x of [-2.3,2.3])box(o,M.gold,x,.29,0,.12,.15,7.3);
 for(let x=-1.5;x<=1.5;x+=1)for(let z=-2.8;z<=2.8;z+=.8)cone(o,M.leaf,x,.50,z,.18,.55);
 return o;
}
function fence(span=6){
 const o=staticRoot('coastal-fence');
 for(const y of [.45,.96])box(o,M.wood,0,y,0,span,.10,.12);
 for(let i=0;i<4;i++){const x=-span/2+i*span/3;box(o,M.wood,x,.65,0,.15,1.3,.15);cone(o,M.gold,x,1.37,0,.15,.18);}
 return o;
}
function bunting(span=14){
 const o=staticRoot('festival-bunting');
 for(const s of [-1,1])cyl(o,M.wood,s*span/2,2.7,0,.09,5.4);
 for(let i=0;i<10;i++){
  const x=-span/2+i*span/9,y=5.3-Math.sin(i/9*PI)*.7;
  const flag=part(o,G.pennant,cloth(i%3===0?M.teal:i%3===1?M.red:M.gold),x,y,0,.65,.8,1);flag.rotation.z=PI;
  if(i<9){const ny=5.3-Math.sin((i+1)/9*PI)*.7,rope=box(o,M.dark,x+span/18,(y+ny)/2,0,Math.hypot(span/9,ny-y),.035,.035);rope.rotation.z=Math.atan2(ny-y,span/9);}
 }
 moonHalo(o,0,4.05,.1,.48);return o;
}
function moonTree(){
 const o=group('moonseed-in-bloom');
 cyl(o,M.white,0,1.9,0,.30,3.8);
 for(const s of [-1,1]){
  const branch=cyl(o,M.gold,s*.75,3.1,0,.13,2.4);branch.rotation.z=-s*.6;
  for(let i=0;i<3;i++)part(o,G.rock,i%2?M.glass:M.teal,s*(1.1+i*.4),3.6+i*.4,0,.75,.30,.40);
 }
 moonHalo(o,0,5.4,0,1.7);return o;
}

function coin(){
 const o=group('coin');
 cyl(o,M.gold,0,0,0,.27,.075).rotation.x=PI/2;return o;
}
function shell(){
 const o=group('shell');ball(o,M.white,0,0,0,.31,.16,.37);return o;
}
/* One island-wide batch per material; rigs use dynamic instancing below. */
function optimize(scene){
 scene.updateMatrixWorld(true);
 const roots=scene.children.filter(o=>o.userData.static);
 const bins=new Map(),v=new T.Vector3(),n=new T.Vector3(),normal=new T.Matrix3();
 for(const root of roots){
  root.traverse(o=>{
   if(!o.isMesh)return;
   const key=o.material.uuid;
   let b=bins.get(key);
   if(!b){b={p:[],n:[],f:[],m:o.material};bins.set(key,b);}
   const p=o.geometry.attributes.position,norm=o.geometry.attributes.normal,idx=o.geometry.index;
   const flutter=o.geometry.attributes.flutter;
   normal.getNormalMatrix(o.matrixWorld);
   const count=idx?idx.count:p.count;
   for(let i=0;i<count;i++){
    const j=idx?idx.getX(i):i;
    v.fromBufferAttribute(p,j).applyMatrix4(o.matrixWorld);b.p.push(v.x,v.y,v.z);
    if(flutter)b.f.push(flutter.getX(j));
    n.fromBufferAttribute(norm,j).applyNormalMatrix(normal);b.n.push(n.x,n.y,n.z);
   }
  });
  scene.remove(root);
 }
 for(const b of bins.values()){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(b.p,3));
  g.setAttribute('normal',new T.Float32BufferAttribute(b.n,3));
  if(b.f.length)g.setAttribute('flutter',new T.Float32BufferAttribute(b.f,1));
  g.computeBoundingSphere();
  const m=new T.Mesh(g,b.m);m.matrixAutoUpdate=false;scene.add(m);
 }
}
/* Shared geometry/material batches preserve every articulated joint transform. */
function batchActors(scene,roots){
 const bins=new Map();
 for(const root of roots)root.traverse(o=>{
  if(!o.isMesh)return;
  const key=o.geometry.uuid+':'+o.material.uuid;
  let b=bins.get(key);
  if(!b){b={geometry:o.geometry,material:o.material,items:[]};bins.set(key,b);}
  b.items.push({mesh:o,root});o.visible=false;
 });
 for(const b of bins.values()){
  b.draw=new T.InstancedMesh(b.geometry,b.material,b.items.length);
  b.draw.instanceMatrix.setUsage(T.DynamicDrawUsage);
  b.draw.frustumCulled=false;b.draw.matrixAutoUpdate=false;scene.add(b.draw);
 }
 return()=>{
  for(const root of roots)root.updateMatrixWorld(true);
  for(const b of bins.values()){
   let count=0;
   for(let i=0;i<b.items.length;i++){
    const e=b.items[i];let visible=e.root.visible;
    for(let p=e.mesh.parent;p&&p!==scene;p=p.parent)if(!p.visible)visible=false;
    if(visible)b.draw.setMatrixAt(count++,e.mesh.matrixWorld);
   }
   b.draw.count=count;b.draw.visible=count>0;
   b.draw.instanceMatrix.needsUpdate=count>0;
  }
 };
}
window.SALTMARA={
 buildHero:()=>human('hero'),buildTomas:()=>human('tomas'),buildPip:()=>human('pip'),
 buildWisp,buildCowCart,buildBoat,buildShell:shell,buildCoin:coin,buildLantern,
 buildLampPost:lampPost,buildTree:()=>tree('tree'),buildPine:()=>tree('pine'),
 buildPalm:()=>tree('palm'),buildRock:rock,buildHouse:house,buildTemple:temple,
 buildStall:stall,buildLighthouse:lighthouse,buildWindmill:windmill,
 buildMoonGate:moonGate,buildSurveyPost:surveyPost,buildGrass:grass,
 buildFlowers:flowers,buildLanternLine:lanternLine,
 buildGarden:garden,buildFence:fence,buildBunting:bunting,buildMoonTree:moonTree,
 poseHero:poseHuman,poseTomas:poseHuman,posePip:poseHuman,poseWisp,poseCow,
 setWind:t=>{windClock.value=t;},
 optimize,batchActors
};
})();
