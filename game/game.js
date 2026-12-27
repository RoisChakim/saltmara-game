'use strict';
/* SALTMARA 3D — an original open-world courier game. One island,
six biomes, twelve landmarks, a seven-stop Moonseed road crossed
on foot, by ox-cart and by sailboat. Models: scene.js (Codex).
Everything procedural, offline, no network. */
const T = window.THREE, A = window.SALTMARA;
const $ = id => document.getElementById(id);
const clamp = (v,a,b)=>Math.max(a,Math.min(b,v)), lerp=(a,b,t)=>a+(b-a)*t;
const dist2=(ax,az,bx,bz)=>Math.hypot(bx-ax,bz-az);
function rng(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}

/* ---- world data (from the 2D SALTMARA, scaled /20) ---- */
const LM = [
['port','Port Luma',-54,33,'harbor'],['market','Market Town',-9,39,'market'],
['terraces','Sari Terraces',-32.5,6,'terraces'],['shrine','Shrine of Rain',8, -9,'shrine'],
['windmill','Windmill Hill',-14,-33,'windmill'],['observatory','Star Observatory',49,-3,'observatory'],
['lighthouse','Lighthouse of Bells',68,26.5,'lighthouse'],['volcano','Mount Kala',31,-34,'volcano'],
['waterfall','Falling Veil Falls',17,24,'waterfall'],['ruins','Sunken Ruins',-46,-24,'ruins'],
['forest','Emberwood Forest',-59,-6,'forest'],['bridge','Old Stone Bridge',-1,13,'bridge'],
].map(a=>({id:a[0],name:a[1],x:a[2],z:a[3],kind:a[4]}));
const byId = id=>LM.find(l=>l.id===id);
const QUESTS = [
['market','1 · Bekal perjalanan','Antar Moonseed ke Market Town. Ikuti jejak emas, lalu tekan E di lingkaran tujuan.','Bekal siap. Bawa benih ini ke Sari Terraces.'],
['terraces','2 · Daun pertama','Bawa benih ke Sari Terraces. Lentera F mengusir wisp; kendaraan hanya pilihan.','Daun peraknya tumbuh. Tomas menunggu di Shrine of Rain.'],
['shrine','3 · Berkat hujan','Temui Tomas di Shrine of Rain dan tekan E untuk memberkati tunas.','Berkat hujan sudah menyatu. Cari penunjuk angin di Windmill Hill.'],
['windmill','4 · Penunjuk angin','Antar tunas ke Windmill Hill. Dekati lingkaran emas; tekan F jika wisp mengejar.','Angin membuka jalan. Bawa peta bintang ini ke Observatory.'],
['observatory','5 · Peta bulan','Ikuti jalur emas melewati dataran Kala menuju Star Observatory.','Bulan segera selaras. Bunyikan lonceng Lighthouse of Bells.'],
['lighthouse','6 · Lonceng pulang','Capai Lighthouse of Bells lewat jalur darat, lalu tekan E di lingkaran emas.','Lonceng sudah berbunyi. Pulangkan Moonseed ke Shrine of Rain.'],
['shrine','7 · Tanam cahaya','Kembali ke Shrine of Rain. Tekan E untuk menanam Moonseed dan menyelesaikan perjalanan.','Moonseed mekar. Cahaya Saltmara kembali!']
];
const ROADS = [['port','market'],['market','bridge'],['bridge','terraces'],['terraces','shrine'],
['shrine','windmill'],['windmill','ruins'],['ruins','forest'],['forest','port'],
['shrine','volcano'],['volcano','observatory'],['observatory','lighthouse'],
['market','waterfall'],['waterfall','lighthouse'],['bridge','waterfall'],
['terraces','forest'],['windmill','volcano']];

/* ---- terrain height + biome ---- */
function rawHeight(x,z){
const e = Math.hypot(x/88, z/62);                       // island ellipse
let h = 3.2*Math.max(0,1-e*e) - 2.6*Math.max(0,e-0.92)*6;
h += 9*Math.exp(-((x-31)**2+(z+34)**2)/260);            // Mount Kala
h += 3.4*Math.exp(-((x+14)**2+(z+33)**2)/300);          // Windmill Hill
h += 2.2*Math.exp(-((x+46)**2+(z+24)**2)/380);          // ruins rise
h += 1.1*Math.sin(x*0.11)*Math.cos(z*0.13);
const terr = Math.exp(-((x+32.5)**2+(z-6)**2)/420);     // terraces: steps
if (terr>0.25) h = lerp(h, Math.round(h*1.6)/1.6+0.8, terr*0.8);
const river = Math.abs(z-(20-0.28*x));                  // Luma river carve
if (river<4 && x>-30 && x<40) h -= (4-river)*0.35;
return h;
}
const flatSpots=LM.map(l=>[l.x,l.z,rawHeight(l.x,l.z)*.55+.7]);
function heightAt(x,z){
 let h=rawHeight(x,z);
 for(let i=0;i<flatSpots.length;i++){
  const p=flatSpots[i],dx=x-p[0],dz=z-p[1],d2=dx*dx+dz*dz;
  if(d2<81)h=lerp(p[2],h,clamp((Math.sqrt(d2)-4.05)/4.95,0,1));
 }
 return h;
}
function biomeColor(x,z,h,out){
const ash = Math.exp(-((x-31)**2+(z+34)**2)/500);
const pine = clamp((-z-8)/26,0,1);
const ember = Math.exp(-((x+59)**2+(z+6)**2)/700);
const terr = Math.exp(-((x+32.5)**2+(z-6)**2)/420);
let r=0.32,g=0.52,b=0.29;                                // deep coastal greens
if (terr>0.3){ r=lerp(r,0.48,terr); g=lerp(g,0.64,terr); b=lerp(b,0.25,terr); }
r=lerp(r,0.18,pine*0.8); g=lerp(g,0.39,pine*0.8); b=lerp(b,0.31,pine*0.8);
r=lerp(r,0.76,ember*0.75); g=lerp(g,0.36,ember*0.75); b=lerp(b,0.18,ember*0.75);
r=lerp(r,0.42,ash); g=lerp(g,0.38,ash); b=lerp(b,0.40,ash);
const coast=clamp((x-39)/35,0,1)*clamp((z+1)/24,0,1)*.72;
r=lerp(r,.83,coast);g=lerp(g,.46,coast);b=lerp(b,.23,coast);
if (h<0.55){ const s=clamp((0.55-h)/0.8,0,1); r=lerp(r,0.87,s); g=lerp(g,0.68,s); b=lerp(b,0.38,s); }
if (h<-0.4){ r=0.55; g=0.78; b=0.72; }                   // reef shallows
const field=Math.sin(Math.floor(x/6)*127.1+Math.floor(z/7)*311.7)*43758.5453;
const n=.90+(field-Math.floor(field))*.16+.035*Math.sin(x*.23+z*.17)*Math.cos(z*.19-x*.11);
out[0]=r*r*n; out[1]=g*g*n; out[2]=b*b*n;
}

/* ---- renderer / scene ---- */
const renderer = new T.WebGLRenderer({canvas:$('gl'),antialias:true,preserveDrawingBuffer:false,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.25));
renderer.outputEncoding = T.sRGBEncoding;
renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12;
renderer.shadowMap.enabled = false; renderer.shadowMap.type = T.PCFSoftShadowMap;
const scene = new T.Scene();
scene.background = new T.Color(0x87c5e8);
scene.fog = new T.Fog(0xe5e4c7, 90, 280);
const camera = new T.PerspectiveCamera(55, 1.6, 0.1, 600);
const hemi = new T.HemisphereLight(0xc4e6ed, 0x766341, 0.75); scene.add(hemi);
const sun = new T.DirectionalLight(0xffdfad, 1.8);
sun.castShadow = false; sun.shadow.mapSize.set(1024,1024);
Object.assign(sun.shadow.camera,{left:-46,right:46,top:46,bottom:-46,near:1,far:220});
sun.shadow.bias=-0.0004; scene.add(sun, sun.target);
const fillLight=new T.DirectionalLight(0xa8cddd,.55);scene.add(fillLight,fillLight.target);
const moonLight = new T.DirectionalLight(0x8fb4ff, 0); scene.add(moonLight);
function resize(){ renderer.setSize(innerWidth,innerHeight,false);
camera.aspect = innerWidth/innerHeight; camera.updateProjectionMatrix(); }
addEventListener('resize',resize); resize();

function surfaceTexture(kind){
 const c=document.createElement('canvas'),random=rng(kind==='road'?813:619);
 c.width=c.height=256;const g=c.getContext('2d');
 if(kind==='road'){
  g.fillStyle='#76694f';g.fillRect(0,0,256,256);
  const colors=['#baa57e','#cbbb94','#ac9b75','#d3bc91'];
  for(let row=-1;row<5;row++)for(let col=-1;col<5;col++){
   const x=col*64+(row%2)*32,y=row*64;
   g.fillStyle=colors[Math.floor(random()*colors.length)];g.beginPath();
   g.moveTo(x+8,y+4);g.lineTo(x+53,y+3);g.lineTo(x+61,y+13);
   g.lineTo(x+58,y+54);g.lineTo(x+9,y+60);g.lineTo(x+3,y+48);g.closePath();g.fill();
   g.fillStyle='#fff1c344';g.fillRect(x+10,y+7,40,2);
  }
 }else{
  const colors=['#e2e8cf','#d4dfc5','#e9ebd2','#dce4cc'];
  for(let y=0;y<8;y++)for(let x=0;x<8;x++){g.fillStyle=colors[Math.floor(random()*4)];g.fillRect(x*32,y*32,32,32);}
  for(let i=0;i<3400;i++){
   const x=random()*256,y=random()*256;
   g.fillStyle=i%3?'#6d80532b':'#fff9dc66';g.fillRect(x,y,1+random()*3,1+random()*2);
  }
  g.strokeStyle='#7a8e5c38';g.lineWidth=1;
  for(let i=0;i<120;i++){
   const x=random()*256,y=random()*256;g.beginPath();g.moveTo(x,y);g.lineTo(x+2,y-3-random()*4);g.stroke();
  }
 }
 const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;
 t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
 return t;
}

/* terrain + water */
{
const geo = new T.PlaneGeometry(260,200,104,80); geo.rotateX(-Math.PI/2);
const pos = geo.attributes.position, col = [], c=[0,0,0];
for (let i=0;i<pos.count;i++){
const x=pos.getX(i), z=pos.getZ(i), h=heightAt(x,z);
pos.setY(i,h); biomeColor(x,z,h,c); col.push(c[0],c[1],c[2]);
}
geo.setAttribute('color', new T.Float32BufferAttribute(col,3));
geo.computeVertexNormals();
const earth=surfaceTexture('earth');
earth.repeat.set(26,20);
const ground = new T.Mesh(geo, new T.MeshLambertMaterial({vertexColors:true,map:earth}));
ground.receiveShadow = true; scene.add(ground);
}
const seaUniforms={nearColor:{value:new T.Color()},farColor:{value:new T.Color()},clock:{value:0},day:{value:1},sunDirection:{value:new T.Vector3(185,65,-35).normalize()}};
const waterMat = new T.ShaderMaterial({
 uniforms:seaUniforms,transparent:true,depthWrite:false,
 vertexShader:'varying vec3 vWorld;void main(){vec4 w=modelMatrix*vec4(position,1.0);vWorld=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
 fragmentShader:`
 uniform vec3 nearColor,farColor,sunDirection;uniform float clock,day;
 varying vec3 vWorld;
 void main(){
  float d=length(cameraPosition.xz-vWorld.xz);
  float ripple=sin(vWorld.z*6.0+sin(vWorld.x*.43)*2.0+clock*.8);
  float glint=smoothstep(.94,1.0,ripple)*(.035+.065*day);
  vec3 normal=normalize(vec3(sin(vWorld.x*.63+clock*.8)*.09,1.,cos(vWorld.z*.81-clock*.65)*.07));
  vec3 halfway=normalize(normalize(cameraPosition-vWorld)+sunDirection);
  float sunGlitter=pow(max(0.,dot(normal,halfway)),110.);
  vec3 c=mix(nearColor*(.96+.04*sin(vWorld.x*.12+vWorld.z*.19)),farColor,smoothstep(28.0,280.0,d));
  c+=vec3(.72,.63,.42)*glint*(1.0-smoothstep(25.0,160.0,d));
  c+=vec3(1.,.69,.32)*sunGlitter*day*.65;
  gl_FragColor=vec4(c,.94);
 }`
});
const water = new T.Mesh(new T.PlaneGeometry(700,700), waterMat);
water.rotation.x=-Math.PI/2; water.position.y=0.02; scene.add(water);
/* One terrain-following ribbon batch; masonry lives in a local texture. */
{
 const positions=[],uv=[];
 for(const [a,b] of ROADS){
  const A1=byId(a),B1=byId(b),n=Math.ceil(dist2(A1.x,A1.z,B1.x,B1.z)/1.3);
  let previous=null,length=0;
  for(let i=0;i<=n;i++){
   const t=i/n,x=lerp(A1.x,B1.x,t)+Math.sin(t*9+A1.x)*1.6,z=lerp(A1.z,B1.z,t)+Math.cos(t*7+B1.z)*1.6;
   const dx=B1.x-A1.x+14.4*Math.cos(t*9+A1.x),dz=B1.z-A1.z-11.2*Math.sin(t*7+B1.z);
   const d=Math.max(.001,Math.hypot(dx,dz)),nx=dz/d*1.35,nz=-dx/d*1.35;
   const c={x,z,left:[x+nx,heightAt(x+nx,z+nz)+.12,z+nz],right:[x-nx,heightAt(x-nx,z-nz)+.12,z-nz]};
   if(previous)length+=dist2(x,z,previous.x,previous.z);
   c.v=length/2.7;
   if(heightAt(x,z)>.25&&previous&&previous.land){
    positions.push(...previous.left,...previous.right,...c.left,...previous.right,...c.right,...c.left);
    uv.push(0,previous.v,1,previous.v,0,c.v,1,previous.v,1,c.v,0,c.v);
   }
   c.land=heightAt(x,z)>.25;previous=c;
  }
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 geo.computeVertexNormals();
 scene.add(new T.Mesh(geo,new T.MeshLambertMaterial({map:surfaceTexture('road'),polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})));
}
/* stars + moon sprite */
const starGeo = new T.BufferGeometry(); { const p=[],r=rng(7);
for(let i=0;i<220;i++){ const a=r()*Math.PI*2,e=Math.acos(r()*0.95);
p.push(Math.cos(a)*Math.sin(e)*380,Math.cos(e)*380+10,Math.sin(a)*Math.sin(e)*380); }
starGeo.setAttribute('position',new T.Float32BufferAttribute(p,3)); }
const stars = new T.Points(starGeo,new T.PointsMaterial({color:0xffffff,size:1.6,sizeAttenuation:false,transparent:true,opacity:0,fog:false,toneMapped:false}));
scene.add(stars);
const celestialGeo=new T.SphereGeometry(8,10,6);
const moonMesh=new T.Mesh(celestialGeo,new T.MeshBasicMaterial({color:0xfff2cf,fog:false,toneMapped:false}));
scene.add(moonMesh);

/* One fullscreen triangle: continuous world rays, no longitude or mesh seam. */
const skyUniforms={zenith:{value:new T.Color()},horizon:{value:new T.Color()},
 sunDirection:{value:new T.Vector3(185,65,-35).normalize()},sunAmount:{value:0},
 clock:{value:0},inverseProjection:{value:camera.projectionMatrixInverse},cameraWorld:{value:camera.matrixWorld}};
const skyGeo=new T.BufferGeometry();
skyGeo.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
const skyDome=new T.Mesh(skyGeo,new T.ShaderMaterial({
 uniforms:skyUniforms,depthWrite:false,depthTest:false,toneMapped:false,
 vertexShader:`uniform mat4 inverseProjection,cameraWorld;varying vec3 vDirection;
 void main(){
  vec4 ray=inverseProjection*vec4(position.xy,1.,1.);
  vDirection=(cameraWorld*vec4(ray.xyz,0.)).xyz;
  gl_Position=vec4(position.xy,1.,1.);
 }`,
 fragmentShader:`uniform vec3 zenith,horizon,sunDirection;uniform float sunAmount,clock;
 varying vec3 vDirection;
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float noise(vec2 p){
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.)),f.x),f.y);
 }
 void main(){
  vec3 d=normalize(vDirection);
  float height=smoothstep(-.06,.78,d.y);
  vec3 color=mix(horizon,zenith,pow(height,.72));
  float solar=max(0.,dot(d,sunDirection));
  color+=vec3(1.,.49,.22)*(pow(solar,16.)*.12+pow(solar,180.)*.26)*sunAmount;
  float radius=length(d-sunDirection);
  float disc=1.-smoothstep(.024,.026,radius);
  vec3 sunColor=mix(vec3(1.,.48,.21),vec3(1.,.94,.67),clamp((d.y-sunDirection.y)*26.+.65,0.,1.));
  color=mix(color,sunColor,disc*clamp(sunAmount*2.,0.,1.));
  vec2 p=d.xz/(.32+max(-.10,d.y))*vec2(1.8,6.);p.x+=clock*.008;
  float cloud=noise(p*2.)*.62+noise(p*4.3+7.)*.25+noise(p*9.2)*.13;
  float belt=smoothstep(.00,.12,d.y)*(1.-smoothstep(.42,.70,d.y));
  float veil=smoothstep(.46,.72,cloud)*belt;
  vec3 cloudColor=mix(horizon*.9,vec3(1.,.70,.43),clamp(sunAmount,0.,1.)*.8);
  color=mix(color,cloudColor,veil*.76);
  color+=vec3(.98,.57,.31)*smoothstep(.42,.51,cloud)*(1.-smoothstep(.51,.59,cloud))*belt*sunAmount*.10;
  gl_FragColor=vec4(color,1.);}`
}));
skyDome.renderOrder=-1000;skyDome.frustumCulled=false;scene.add(skyDome);

/* ---- scatter + landmarks (Codex V5 models) ---- */
const colliders = [];   // Collider statis; NPC disimpan terpisah.

/* SALTMARA_V8 */
const sm8NPC=[];
const sm8Kinds={
 house:'house',tree:'tree',pine:'pine',palm:'palm',rock:'rock',
 'bell-lighthouse':'lighthouse',windmill:'windmill',
 'rain-shrine':'shrine','market-stall':'stall'
};
function sm8Solid(o,kind){o.userData.sm8Kind=kind;return o;}
function sm8Add(kind,x,z,r){
 colliders.push({id:kind+':'+colliders.length,kind,x,z,r});
}

/* Ambil penampang badan model, bukan bounding box atap/tajuk.
   Semua titik diubah kembali ke koordinat lokal model. */
function sm8Clip(poly,h,above){
 const out=[];
 for(let i=0;i<poly.length;i++){
  const a=poly[i],b=poly[(i+1)%poly.length];
  const aa=above?a.y>=h:a.y<=h,bb=above?b.y>=h:b.y<=h;
  if(aa)out.push(a);
  if(aa!==bb)out.push(a.clone().lerp(b,(h-a.y)/(b.y-a.y)));
 }
 return out;
}
function sm8Register(name,x,z,s,a,model){
 const kind=model&&(model.userData.sm8Kind||sm8Kinds[name]);
 if(!kind)return;
 const tree=kind==='tree'||kind==='pine'||kind==='palm';
 const low=(kind==='gate'?.75:tree||kind==='rock'||kind==='lamp'?.15:.65)/s;
 const high=(tree?.75:1.45)/s,points=[];
 model.updateMatrixWorld(true);
 const inverse=new T.Matrix4().copy(model.matrixWorld).invert();
 model.traverse(part=>{
  if(!part.isMesh||!part.geometry)return;
  const geo=part.geometry,p=geo.attributes.position;
  if(!p)return;
  const matrix=new T.Matrix4().multiplyMatrices(inverse,part.matrixWorld);
  const index=geo.index,n=index?index.count:p.count;
  for(let i=0;i+2<n;i+=3){
   let poly=[];
   for(let j=0;j<3;j++){
    const k=index?index.getX(i+j):i+j;
    poly.push(new T.Vector3(p.getX(k),p.getY(k),p.getZ(k)).applyMatrix4(matrix));
   }
   poly=sm8Clip(sm8Clip(poly,low,true),high,false);
   for(const v of poly)points.push(v);
  }
 });
 if(!points.length){
  // Cadangan untuk model kecil yang seluruhnya di bawah penampang.
  if(kind==='gate')return;
  const fallback={
   house:1.7,tree:.4,pine:.35,palm:.35,rock:1.1,
   lighthouse:.98,windmill:.98,shrine:1.25,stall:1.3,lamp:.22
  };
  sm8Add(kind,x,z,(fallback[kind]||.3)*s);
  return;
 }
 function bounds(list){
  let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity;
  for(const p of list){
   x0=Math.min(x0,p.x);x1=Math.max(x1,p.x);
   z0=Math.min(z0,p.z);z1=Math.max(z1,p.z);
  }
  return {x0,x1,z0,z1};
 }
 let groups=[points];
 if(kind==='gate'){
  // Dua sisi gerbang; celah tengah tidak diberi collider.
  const b=bounds(points),axis=b.x1-b.x0>=b.z1-b.z0?'x':'z';
  const middle=axis==='x'?(b.x0+b.x1)/2:(b.z0+b.z1)/2;
  groups=[points.filter(p=>p[axis]<=middle),points.filter(p=>p[axis]>middle)];
 }
 const cs=Math.cos(a),sn=Math.sin(a);
 for(const list of groups){
  if(!list.length)continue;
  const b=bounds(list),cx=(b.x0+b.x1)/2,cz=(b.z0+b.z1)/2;
  let radius=.08;
  for(const p of list)radius=Math.max(radius,Math.hypot(p.x-cx,p.z-cz));
  sm8Add(kind,x+(cx*cs+cz*sn)*s,z+(-cx*sn+cz*cs)*s,radius*s+.025);
 }
}
function sm8Land(x,z){
 return Math.hypot(x/112,z/84)<=1&&groundY(x,z)>=.12;
}
function sm8All(skip=null,extra=[]){
 return colliders.concat(sm8NPC.filter(c=>c!==skip),extra);
}

/* Swept circle: cari kontak pertama, lalu proyeksikan sisa gerak
   ke arah singgung. Tidak mendorong/teleport pemain keluar dinding. */
function sm8Sweep(x,z,dx,dz,pad,bodies){
 for(let iteration=0;iteration<6;iteration++){
  const length2=dx*dx+dz*dz;
  if(length2<1e-12)break;
  let time=1,hit=null;
  for(const c of bodies){
   const fx=x-c.x,fz=z-c.z,r=c.r+pad+.002;
   const dot=fx*dx+fz*dz;
   if(dot>=0)continue;
   const gap=fx*fx+fz*fz-r*r;
   const discriminant=dot*dot-length2*gap;
   if(discriminant<0)continue;
   const t=gap<=0?0:(-dot-Math.sqrt(discriminant))/length2;
   if(t>=0&&t<=time){time=t;hit=c;}
  }
  x+=dx*time;z+=dz*time;
  if(!hit)break;
  dx*=1-time;dz*=1-time;
  let nx=x-hit.x,nz=z-hit.z,n=Math.hypot(nx,nz);
  if(n<1e-8)break;
  nx/=n;nz/=n;
  const inward=dx*nx+dz*nz;
  if(inward<0){dx-=nx*inward;dz-=nz*inward;}
 }
 return {x,z};
}
function sm8Move(x,z,dx,dz,pad,bodies=sm8All()){
 const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.2));
 dx/=steps;dz/=steps;
 for(let i=0;i<steps;i++){
  let p=sm8Sweep(x,z,dx,dz,pad,bodies);
  if(sm8Land(p.x,p.z)){x=p.x;z=p.z;continue;}
  // Slide sumbu hanya untuk tepi darat/air.
  p=sm8Sweep(x,z,dx,0,pad,bodies);
  if(sm8Land(p.x,p.z)){x=p.x;z=p.z;}
  p=sm8Sweep(x,z,0,dz,pad,bodies);
  if(sm8Land(p.x,p.z)){x=p.x;z=p.z;}
 }
 return {x,z};
}
function sm8Segment(ax,az,bx,bz,pad){
 const dx=bx-ax,dz=bz-az,length2=dx*dx+dz*dz;
 for(const c of colliders){
  const t=length2?clamp(((c.x-ax)*dx+(c.z-az)*dz)/length2,0,1):0;
  const x=ax+dx*t-c.x,z=az+dz*t-c.z,r=c.r+pad+.003;
  if(x*x+z*z<r*r)return false;
 }
 for(let i=1;i<4;i++)if(!sm8Land(lerp(ax,bx,i/4),lerp(az,bz,i/4)))return false;
 return true;
}

/* Hanya untuk spawn, migrasi save lama, dan respawn. */
function sm8SafePoint(x,z,pad=.38){
 if(freeFoot(x,z,pad))return {x,z};
 for(let r=.25;r<=18;r+=.25){
  const count=Math.max(16,Math.ceil(Math.PI*2*r/.5));
  for(let i=0;i<count;i++){
   const a=i/count*Math.PI*2,px=x+Math.cos(a)*r,pz=z+Math.sin(a)*r;
   if(freeFoot(px,pz,pad))return {x:px,z:pz};
  }
 }
 return null;
}
function sm8MoveNPC(c,tx,tz,dt){
 const dx=tx-c.x,dz=tz-c.z,d=Math.hypot(dx,dz);
 const scale=d?Math.min(1,.8*dt/d):0,extra=[];
 if(S.mode!=='boat')
  extra.push({x:S.x,z:S.z,r:S.mode==='cart'?sm8CartPad:.38});
 if(S.mode!=='cart')
  extra.push({x:cartState.x,z:cartState.z,r:sm8CartPad});
 const p=sm8Move(c.x,c.z,dx*scale,dz*scale,c.r,sm8All(c,extra));
 c.o.position.set(p.x,groundY(p.x,p.z),p.z);
}

const groundContacts=[],chimneys=[];
const contactSizes={house:[3.4,3.0],tree:[3.1,2.8],
 pine:[2.8,2.6],palm:[1.5,1.5],rock:[2.0,1.8],
 'bell-lighthouse':[2.7,2.7],windmill:[2.7,2.7],'rain-shrine':[3.7,3.4],'market-stall':[2.8,2.1]};
function markScenery(name,x,z,s=1,a=0,model){
 sm8Register(name,x,z,s,a,model);
 const q=contactSizes[name];
 if(q)groundContacts.push({x,z,sx:q[0]*s,sz:q[1]*s});
 if(name==='house'){
  const c=Math.cos(a),n=Math.sin(a);
  chimneys.push([x+(-.77*c-.52*n)*s,heightAt(x,z)+3.4*s,z+(.77*n-.52*c)*s]);
 }
}
function place(obj,x,z,scale,rotY,shadow){
obj.position.set(x,heightAt(x,z),z);
if(scale) obj.scale.setScalar(scale);
obj.rotation.y = rotY||0;
if(shadow===false) obj.traverse(o=>{o.castShadow=false;});
markScenery(obj.name,x,z,obj.scale.x,obj.rotation.y,obj);
scene.add(obj); return obj;
}
const labels=[];
function label(text,x,y,z,scale){
const c=document.createElement('canvas'); c.width=512; c.height=96;
const g=c.getContext('2d'); g.font='600 36px system-ui'; g.textAlign='center';
g.shadowColor='rgba(10,35,40,.65)'; g.shadowBlur=4; g.fillStyle='#fff9e8';
g.lineWidth=3;g.strokeStyle='#163943';g.strokeText(text,256,60);
g.fillText(text,256,60);
const sp=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false,toneMapped:false}));
sp.scale.set(5.6*(scale||1),1.05*(scale||1),1); sp.position.set(x,y,z); scene.add(sp); labels.push(sp); return sp;
}
const R = rng(20261225);
function nearRoad(x,z,d){ return ROADS.some(([a,b])=>{ const A1=byId(a),B1=byId(b);
const t=clamp(((x-A1.x)*(B1.x-A1.x)+(z-A1.z)*(B1.z-A1.z))/((B1.x-A1.x)**2+(B1.z-A1.z)**2),0,1);
return dist2(x,z,A1.x+(B1.x-A1.x)*t,A1.z+(B1.z-A1.z)*t)<d; }); }
const vistaLanes=[[28,29,70,26,9],[-22,29,-33,-4,12]];
function inVista(x,z){
 return vistaLanes.some(([ax,az,bx,bz,r])=>{
  const dx=bx-ax,dz=bz-az,t=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz),0,1);
  return dist2(x,z,ax+dx*t,az+dz*t)<r+(1-t)*2;
 });
}
function scatter(builder,count,scale,filter,shadow){
const proto=builder(), spots=[]; let guard=0;
const cover=proto.name==='salt-grass'||proto.name==='moon-flowers';
while(spots.length<count&&guard++<count*40){
const x=-92+R()*184, z=-66+R()*132, h=heightAt(x,z);
if(h<0.45||nearRoad(x,z,cover?1.75:5)) continue;
if(!cover&&inVista(x,z))continue;
if(LM.some(l=>dist2(x,z,l.x,l.z)<(cover?4.6:8))) continue;
if(/^(tree|pine|palm|house)$/.test(proto.name)&&x>21&&z>-4)continue;
if(filter&&!filter(x,z,h)) continue;
spots.push([x,h,z,scale*(0.8+R()*0.55),R()*6.28]);
}
for(const p of spots)markScenery(proto.name,p[0],p[2],p[3],p[4],proto);
proto.updateMatrixWorld(true);
const inv=new T.Matrix4().copy(proto.matrixWorld).invert();
proto.traverse(part=>{
if(!part.isMesh) return;
const local=new T.Matrix4().multiplyMatrices(inv,part.matrixWorld);
const inst=new T.InstancedMesh(part.geometry,part.material,spots.length);
const m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),
v=new T.Vector3(),sc=new T.Vector3();
const tints=cover?(part.name==='petals'?[0xffd68b,0xfff4ce,0xef9876]:
 [0x638d54,0x86a75b,0xa4b96b,0x47765a]).map(n=>new T.Color(n).convertSRGBToLinear()):null;
spots.forEach((p,i)=>{
e.set(0,p[4],0); q.setFromEuler(e); v.set(p[0],p[1],p[2]); sc.setScalar(p[3]);
m.compose(v,q,sc).multiply(local); inst.setMatrixAt(i,m);
if(tints)inst.setColorAt(i,tints[i%tints.length]);
});
inst.castShadow=shadow!==false; inst.receiveShadow=true; scene.add(inst);
});
}
scatter(A.buildTree,52,1.22,(x,z)=>z>-26&&dist2(x,z,31,-34)>26,false);
scatter(A.buildPine,32,1.35,(x,z)=>z<-10||dist2(x,z,31,-34)<34,false);
scatter(A.buildPalm,18,1.4,(x,z,h)=>h<1.6,false);
scatter(A.buildRock,32,1.1,null,false);
scatter(A.buildHouse,8,1.35,(x,z)=>LM.some(l=>dist2(x,z,l.x,l.z)<17),true);
/* landmark set pieces */
const lampLights=[];
function addLamp(x,z,s){
 return place(sm8Solid(A.buildLampPost(),'lamp'),x,z,1,0,false);
}
const labelHeights={lighthouse:32,windmill:14,shrine:11,observatory:10,waterfall:12};
for(const l of LM){
const y=heightAt(l.x,l.z);
const tag=label(l.name,l.x,y+(labelHeights[l.kind]||7.6),l.z,1);
tag.userData.landmark=l.id;
if(l.kind==='lighthouse'){ place(A.buildLighthouse(),l.x,l.z,3.1,-1.82);  }
else if(l.kind==='windmill'){ place(A.buildWindmill(),l.x,l.z,2.7,0.4);  }
else if(l.kind==='shrine'){ place(A.buildTemple(),l.x,l.z,2.6,0);  }
else if(l.kind==='market'){ for(let i=0;i<3;i++){ const a=i/3*6.28;
place(A.buildStall(),l.x+Math.cos(a)*6,l.z+Math.sin(a)*6,1.5,-a); }
place(A.buildHouse(),l.x-8,l.z-6,1.7,0.6); place(A.buildHouse(),l.x+8,l.z-7,1.6,-0.5); }
else if(l.kind==='harbor'){ place(A.buildHouse(),l.x-4,l.z-6,1.7,0.3);
place(A.buildStall(),l.x+5,l.z-5,1.5,-0.4);
const dock=new T.Mesh(new T.BoxGeometry(3,0.5,16),
new T.MeshStandardMaterial({color:0x7a4b26,roughness:1}));
dock.position.set(l.x-2,0.35,l.z+10); dock.castShadow=dock.receiveShadow=true; scene.add(dock); }
else if(l.kind==='terraces'){ for(let i=0;i<4;i++)
place(A.buildHouse(),l.x-9+i*6,l.z-8,1.3,R()*6.28); }
else if(l.kind==='observatory'){ const dome=new T.Mesh(new T.SphereGeometry(4.4,24,14,0,6.29,0,1.65),
new T.MeshStandardMaterial({color:0xb08a3e,metalness:0.7,roughness:0.35}));
dome.position.set(l.x,y+3.4,l.z); dome.castShadow=true; scene.add(dome);
const base=new T.Mesh(new T.CylinderGeometry(4.4,4.8,3.6,18),
new T.MeshStandardMaterial({color:0xe8dcc0,roughness:0.9}));
base.position.set(l.x,y+1.8,l.z); base.castShadow=base.receiveShadow=true; scene.add(base);
sm8Add('observatory',l.x,l.z,5); }
else if(l.kind==='volcano'){ const lava=new T.Mesh(new T.CylinderGeometry(3.4,4.6,0.7,18),
new T.MeshStandardMaterial({color:0xff5a1e,emissive:0xcc3300,emissiveIntensity:1.4}));
lava.position.set(l.x,heightAt(l.x,l.z)+0.4,l.z); scene.add(lava);
sm8Add('lava',l.x,l.z,4.6);
/* Lava uses an emissive surface; no extra real-time light. */ }
else if(l.kind==='waterfall'){ const fall=new T.Mesh(new T.PlaneGeometry(5,11),
new T.MeshStandardMaterial({color:0xbfeaff,transparent:true,opacity:0.75,side:T.DoubleSide,roughness:0.2}));
fall.position.set(l.x,y+4.6,l.z-3); scene.add(fall);
place(A.buildRock(),l.x-5,l.z-4,2.6,1); place(A.buildRock(),l.x+5,l.z-4,2.2,2); }
else if(l.kind==='ruins'){ for(let i=0;i<3;i++){ const a=i/3*6.28;
place(A.buildTemple(),l.x+Math.cos(a)*7,l.z+Math.sin(a)*7,1.15,-a); } }
else if(l.kind==='bridge'){ const deck=new T.Mesh(new T.BoxGeometry(17,0.7,4.4),
new T.MeshStandardMaterial({color:0x9a8f7d,roughness:1}));
deck.position.set(l.x,heightAt(l.x,l.z)+1.5,l.z); deck.rotation.y=0.5;
deck.castShadow=deck.receiveShadow=true; scene.add(deck); }
addLamp(l.x+3.4,l.z+3.4,1.15); addLamp(l.x-3.4,l.z-3.4,1.15);
}
/* hot spring east of shrine */
const spring={x:20,z:-4};
{ const pool=new T.Mesh(new T.CylinderGeometry(4.6,4.6,0.35,22),
new T.MeshStandardMaterial({color:0x7fe0d8,transparent:true,opacity:0.85,emissive:0x1a7a72,emissiveIntensity:0.5}));
pool.position.set(spring.x,heightAt(spring.x,spring.z)+0.25,spring.z); scene.add(pool);
label('Hot Spring',spring.x,pool.position.y+5,spring.z,0.75); }

const polish=buildMoonCoast();
/* ---- actors ---- */
const hero=A.buildHero(); scene.add(hero);
const shadeCanvas=document.createElement('canvas');shadeCanvas.width=shadeCanvas.height=64;
{ const g=shadeCanvas.getContext('2d'),fade=g.createRadialGradient(32,32,2,32,32,32);
 fade.addColorStop(0,'rgba(9,27,31,.76)');fade.addColorStop(.38,'rgba(9,27,31,.36)');
 fade.addColorStop(1,'rgba(9,27,31,0)');
 g.fillStyle=fade;g.fillRect(0,0,64,64);
}
const footShade=new T.Mesh(new T.PlaneGeometry(2.4,2.4),new T.MeshBasicMaterial({
 map:new T.CanvasTexture(shadeCanvas),transparent:true,opacity:.65,depthWrite:false,toneMapped:false
}));
footShade.rotation.x=-Math.PI/2;scene.add(footShade);
const tomas=A.buildTomas(); place(tomas,byId('shrine').x+4.5,byId('shrine').z+4,1,2.6);
const pip=A.buildPip(); place(pip,byId('market').x+4,byId('market').z+5,0.84,-0.8);
const cart=A.buildCowCart(); scene.add(cart);
const boat=A.buildBoat(); scene.add(boat);
const wisps=[];
for(let i=0;i<7;i++){
const w=A.buildWisp(); scene.add(w);
const homes=[[-59,-6],[-52,-14],[31,-26],[22,-40],[-14,-26],[44,8],[60,18]];
wisps.push({o:w,hx:homes[i][0],hz:homes[i][1],x:homes[i][0],z:homes[i][1],ph:R()*6.28,stun:0,cool:0});
}
const contactShadows=new T.InstancedMesh(
 new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),footShade.material.clone(),groundContacts.length+wisps.length);
contactShadows.material.opacity=.62;contactShadows.frustumCulled=false;contactShadows.renderOrder=1;
const shadePose=new T.Object3D(),shadeUp=new T.Vector3(0,1,0),shadeNormal=new T.Vector3(),shadeDir=new T.Vector3(-1,0,-1).normalize();
let shadeLight;
scene.traverse(o=>{if(o.isDirectionalLight&&(!shadeLight||o.intensity>shadeLight.intensity))shadeLight=o;});
if(shadeLight){
 shadeLight.getWorldPosition(shadePose.position);
 shadeLight.target.getWorldPosition(shadeDir);shadeDir.sub(shadePose.position).setY(0).normalize();
}
const shadeYaw=Math.atan2(shadeDir.x,shadeDir.z);
footShade.geometry=footShade.geometry.clone().applyMatrix4(new T.Matrix4().makeRotationFromQuaternion(footShade.quaternion));
footShade.rotation.set(0,shadeYaw,0);
groundContacts.forEach((p,i)=>{
 const x=p.x+shadeDir.x*p.sz*.18,z=p.z+shadeDir.z*p.sz*.18;
 const dx=(heightAt(x+.4,z)-heightAt(x-.4,z))/.8,dz=(heightAt(x,z+.4)-heightAt(x,z-.4))/.8;
 shadeNormal.set(-dx,1,-dz).normalize();shadePose.quaternion.setFromUnitVectors(shadeUp,shadeNormal);
 shadePose.rotateY(shadeYaw);
 shadePose.position.set(x,heightAt(x,z)+.14,z);shadePose.scale.set(p.sx,1,p.sz*1.35);
 shadePose.updateMatrix();contactShadows.setMatrixAt(i,shadePose.matrix);
});
contactShadows.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(contactShadows);
function updateContacts(){
 for(let i=0;i<wisps.length;i++){
  const w=wisps[i],x=w.x+shadeDir.x*.25,z=w.z+shadeDir.z*.25;
  shadePose.position.set(x,groundY(x,z)+.17,z);
  shadePose.rotation.set(0,shadeYaw,0);shadePose.scale.set(w.o.visible?1.4:0,1,w.o.visible?2.1:0);
  shadePose.updateMatrix();contactShadows.setMatrixAt(groundContacts.length+i,shadePose.matrix);
 }
 contactShadows.instanceMatrix.needsUpdate=true;
}
/* collectibles */
const shells=[],coins=[],lanterns=[];
function scatterItems(builder,count,arr,filter,yOff){
const proto=builder(); let placed=0,guard=0;
while(placed<count&&guard++<count*60){
const x=-90+R()*180,z=-64+R()*128,h=heightAt(x,z);
if(!filter(x,z,h)) continue;
const o=proto.clone(true); o.position.set(x,h+(yOff??0.7),z); o.scale.setScalar(0.85); o.traverse(m=>{m.castShadow=false;});
scene.add(o); arr.push({o,x,z,got:false,ph:R()*6.28}); placed++;
}
}
scatterItems(A.buildShell,24,shells,(x,z,h)=>h>0.1&&h<1.1);
scatterItems(A.buildCoin,30,coins,(x,z,h)=>h>0.5&&nearRoad(x,z,4.5),1.0);
scatterItems(A.buildLantern,8,lanterns,(x,z,h)=>h>0.6&&LM.every(l=>dist2(x,z,l.x,l.z)>11),0);
lanterns.forEach(l=>{l.lit=false;});
/* ---- audio (procedural, starts on first input) ---- */
const AU={ctx:null,muted:false,next:0,step:0};
function startAudio(){ if(AU.ctx){AU.ctx.resume().catch(()=>{});return;}
try{ AU.ctx=new (window.AudioContext||window.webkitAudioContext)();
AU.master=AU.ctx.createGain(); AU.master.gain.value=0.45; AU.master.connect(AU.ctx.destination);
}catch(e){} }
function tone(f,d,type,v,when){ if(!AU.ctx||AU.muted)return;
const t=AU.ctx.currentTime+(when||0),o=AU.ctx.createOscillator(),g=AU.ctx.createGain();
o.type=type;o.frequency.value=f;g.gain.setValueAtTime(v,t);
g.gain.exponentialRampToValueAtTime(0.0001,t+d);o.connect(g);g.connect(AU.master);
o.start(t);o.stop(t+d+0.05); }
function chime(kind){
if(kind==='quest')[523.25,659.25,783.99,1046.5].forEach((f,i)=>tone(f,0.8,'sine',0.15,i*0.11));
else if(kind==='coin'){tone(1318.5,0.25,'triangle',0.13);tone(1760,0.4,'triangle',0.1,0.07);}
else if(kind==='hurt')tone(196,0.35,'sawtooth',0.08);
else if(kind==='lamp')[880,1174.7,1568].forEach((f,i)=>tone(f,0.8,'sine',0.11,i*0.13));
else if(kind==='splash')tone(392,0.3,'sine',0.07);
else if(kind==='bell')[659.25,523.25,392].forEach((f,i)=>tone(f,1.6,'sine',0.16,i*0.4));
}
function musicTick(now){ if(!AU.ctx||AU.muted||now<AU.next)return;
const scale=[261.63,293.66,329.63,392,440,523.25,587.33,659.25];
const pat=[0,2,4,5,4,2,1,2,0,2,4,7,5,4,2,1];
tone(scale[pat[AU.step%16]],1.1,'triangle',0.05);
if(AU.step%8===0)tone(scale[0]/2,2.2,'sine',0.065);
if(AU.step%16===8)tone(1568+Math.random()*600,0.18,'sine',0.02);
AU.step++; AU.next=now+460; }


/* SALTMARA_LITE_V1 — fixed-step simulation and shared camera controls */
const UI={
 quest:$('quest').querySelector('b'),detail:$('quest').querySelector('div'),
 progress:$('progress'),distance:$('distance'),stats:$('stats'),prompt:$('prompt'),
 dialog:$('dialog'),speaker:$('dialog').querySelector('b'),
 speech:$('dialog').querySelector('div'),toast:$('toast'),win:$('win')
};
const S={
 x:byId('port').x,z:byId('port').z+4,y:0,vy:0,vx:0,vz:0,
 heading:Math.PI/2,speed:0,mode:'foot',quest:0,coins:0,shells:0,lamps:0,
 hearts:5,maxHearts:5,time:.64,dialog:0,hurtCool:0,swing:0,won:false,
 played:0,started:performance.now()
};
const checkpoint={x:S.x,z:S.z};
const keys=Object.create(null);
const control={right:0,forward:0,run:false};
let joyX=0,joyY=0,joyRun=false;
let camYaw=Math.PI/2,camYawTarget=camYaw,camPitch=.40,camPitchTarget=.40;
let camDist=15.5,camDistTarget=15.5;
let elapsed=0,bigMap=false,paused=false,hudTick=0,mapTick=0,navTick=0;
let toastLeft=0,actionCool=0,winAge=0,winShown=false,winDismissed=false;
const focus=new T.Vector3(),look=new T.Vector3();
const cartState={x:byId('market').x-6,z:byId('market').z+7,heading:1.2};
const boatState={x:byId('port').x-2,z:byId('port').z+15,heading:3.1};
boat.scale.setScalar(1.7);
const homeT={x:tomas.position.x,z:tomas.position.z};
const homeP={x:pip.position.x,z:pip.position.z};
for(const [kind,o,r] of [['tomas',tomas,.58],['pip',pip,.48]]){
 sm8NPC.push({
  id:'npc:'+kind,kind,o,r,dynamic:true,
  get x(){return this.o.position.x;},
  get z(){return this.o.position.z;}
 });
}
cart.updateMatrixWorld(true);
const sm8CartBox=new T.Box3().setFromObject(cart);
const sm8CartPad=Math.max(.65,Math.hypot(
 Math.max(Math.abs(sm8CartBox.min.x),Math.abs(sm8CartBox.max.x)),
 Math.max(Math.abs(sm8CartBox.min.z),Math.abs(sm8CartBox.max.z))
));

for(const w of wisps){w.heading=0;w.y=heightAt(w.x,w.z);}
for(const c of coins)c.base=c.o.position.y;
const sails=[];
for(const o of scene.children)if(o.userData.windmill)sails.push(o.getObjectByName('sails'));
A.optimize(scene);
const actorBatch=A.batchActors(scene,[
 hero,tomas,pip,cart,boat,...wisps.map(w=>w.o),
 ...coins.map(c=>c.o),...shells.map(c=>c.o),...lanterns.map(l=>l.o),
 ...polish.roots,...scene.children.filter(o=>o.userData.windmill)
]);

function damp(a,b,rate,dt){return a+(b-a)*(1-Math.exp(-rate*dt));}
function angle(a,b,rate,dt){return a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*(1-Math.exp(-rate*dt));}
function groundY(x,z){
 let h=heightAt(x,z);
 const l=byId('bridge'),dx=x-l.x,dz=z-l.z,cs=Math.cos(.5),sn=Math.sin(.5);
 if(Math.abs(cs*dx-sn*dz)<8.5&&Math.abs(sn*dx+cs*dz)<2.2)
  h=Math.max(h,heightAt(l.x,l.z)+1.85);
 const port=byId('port');
 if(Math.abs(x-(port.x-2))<1.5&&z>port.z+2&&z<port.z+18)h=Math.max(h,.60);
 return h;
}
function freeFoot(x,z,pad=.38,dynamic=true){
 if(!sm8Land(x,z))return false;
 for(const list of dynamic?[colliders,sm8NPC]:[colliders]){
  for(const c of list){
   const dx=x-c.x,dz=z-c.z,r=c.r+pad;
   if(dx*dx+dz*dz<r*r)return false;
  }
 }
 return true;
}
function freeAt(x,z){
 if(S.mode!=='boat')return freeFoot(x,z,S.mode==='cart'?sm8CartPad:.38);
 return Math.hypot(x/110,z/83)<1&&heightAt(x,z)<.58;
}
const sm8CartNearby=new URLSearchParams(location.search).has('shot')?null:
 sm8SafePoint(S.x+sm8CartPad+1.2,S.z,sm8CartPad);
const sm8CartGap=sm8CartNearby?
 Math.hypot(sm8CartNearby.x-S.x,sm8CartNearby.z-S.z):Infinity;
const sm8CartStart=sm8CartNearby&&
 sm8CartGap>=sm8CartPad+.38&&sm8CartGap<=sm8CartPad+4?
 sm8CartNearby:sm8SafePoint(cartState.x,cartState.z,sm8CartPad);
if(!sm8CartStart)throw new Error('Tidak ada lokasi awal gerobak yang bebas.');
Object.assign(cartState,sm8CartStart);
S.y=groundY(S.x,S.z);
/* SALTMARA_PATCH_R2 */
const sm2Shot=new URLSearchParams(location.search).has('shot');
const sm2SaveKey='saltmara.progress.r2';

// Ambil nama flag boolean dari record sebenarnya.
// Jangan menyimpan o.visible: nilainya juga dipakai untuk culling.
const sm2Groups=[coins,shells];
const sm2FlagKeys=sm2Groups.map(items=>items.map(item=>
 Object.keys(item).filter(key=>typeof item[key]==='boolean').sort()
));
const sm2Schema=JSON.stringify(sm2FlagKeys);
let sm2IntroDone=false,sm2GuideLeft=0;

function sm2Integer(n,max){
 return Number.isSafeInteger(n)&&n>=0&&n<=max;
}
function sm2Point(p){
 return p&&Number.isFinite(p.x)&&Number.isFinite(p.z)&&
  Math.abs(p.x)<=112&&Math.abs(p.z)<=84;
}
function sm2ItemFlags(){
 return sm2Groups.map((items,g)=>items.map((item,i)=>
  sm2FlagKeys[g][i].map(key=>item[key])
 ));
}
function sm2Valid(p){
 if(!p||p.version!==2||p.schema!==sm2Schema||
    !sm2Integer(p.quest,7)||!sm2Integer(p.coins,1000000000)||
    !sm2Integer(p.shells,24)||!sm2Integer(p.lamps,8)||
    !sm2Point(p.checkpoint)||!sm2Point(p.position)||
    !['foot','cart','boat'].includes(p.position.mode)||
    !Number.isFinite(p.position.heading)||
    !Number.isFinite(p.played)||p.played<0||p.played>1000000000||
    !Array.isArray(p.lit)||p.lit.length!==lanterns.length||
    !p.lit.every(v=>typeof v==='boolean')||
    p.lit.filter(Boolean).length!==p.lamps||
    (p.quest===7&&p.lamps!==8)||
    !Array.isArray(p.items)||p.items.length!==sm2Groups.length)
  return false;
 return sm2Groups.every((items,g)=>
  Array.isArray(p.items[g])&&p.items[g].length===items.length&&
  items.every((item,i)=>
   Array.isArray(p.items[g][i])&&
   p.items[g][i].length===sm2FlagKeys[g][i].length&&
   p.items[g][i].every(v=>typeof v==='boolean')
  )
 );
}
function sm2SaveProgress(){
 if(sm2Shot)return false;
 try{
  const p={
   version:2,schema:sm2Schema,
   quest:S.quest,coins:S.coins,shells:S.shells,lamps:S.lamps,
   played:S.played,
   checkpoint:{x:checkpoint.x,z:checkpoint.z},
   position:{x:S.x,z:S.z,mode:S.mode,heading:S.heading},
   lit:lanterns.map(l=>!!l.lit),items:sm2ItemFlags()
  };
  if(!sm2Valid(p))return false;
  window.localStorage.setItem(sm2SaveKey,JSON.stringify(p));
  return true;
 }catch(_){return false;}
}
function sm2LoadProgress(){
 if(sm2Shot)return false;
 try{
  const raw=window.localStorage.getItem(sm2SaveKey);
  if(!raw)return false;
  const p=JSON.parse(raw);
  if(!sm2Valid(p))return false;

  const cp=sm8SafePoint(p.checkpoint.x,p.checkpoint.z)||
   {x:checkpoint.x,z:checkpoint.z};
  const pos={...p.position};
  if(pos.mode!=='boat'){
   const near=sm8SafePoint(pos.x,pos.z,pos.mode==='cart'?sm8CartPad:.38);
   if(near){pos.x=near.x;pos.z=near.z;}
  }
  const safe=pos.mode==='boat'?
   Math.hypot(pos.x/110,pos.z/83)<1&&heightAt(pos.x,pos.z)<.58:
   freeFoot(pos.x,pos.z,pos.mode==='cart'?sm8CartPad:.38);

  S.quest=p.quest;S.coins=p.coins;S.shells=p.shells;S.lamps=p.lamps;
  S.played=p.played;S.won=p.quest===7;
  checkpoint.x=cp.x;checkpoint.z=cp.z;
  S.mode=safe?pos.mode:'foot';
  S.x=safe?pos.x:cp.x;S.z=safe?pos.z:cp.z;
  S.heading=pos.heading;
  S.vx=S.vz=S.vy=S.speed=0;
  S.y=S.mode==='boat'?1.1:groundY(S.x,S.z)+(S.mode==='cart'?.75:0);
  if(S.mode==='cart')
   Object.assign(cartState,{x:S.x,z:S.z,heading:S.heading});
  if(S.mode==='boat')
   Object.assign(boatState,{x:S.x,z:S.z,heading:S.heading});

  sm2Groups.forEach((items,g)=>items.forEach((item,i)=>{
   let changed=false;
   sm2FlagKeys[g][i].forEach((key,k)=>{
    const value=p.items[g][i][k];
    changed=changed||item[key]!==value;
    item[key]=value;
   });
   if(changed)item.o.visible=false;
  }));
  p.lit.forEach((lit,i)=>{if(lit)lightLantern(lanterns[i]);});
  if(S.won){
   S.time=.80;winDismissed=true;
   $('wintext').textContent='7 pengantaran · '+
    (S.played/60).toFixed(1)+' menit · '+S.coins+
    ' koin · '+S.shells+'/24 kerang';
  }
  return true;
 }catch(_){return false;}
}
function sm2UpdateGuide(){
 const guide=$('sm2guide'),target=questTarget();
 const visible=!sm2Shot&&sm2GuideLeft>0&&S.quest===0&&!!target;
 guide.hidden=!visible;
 document.body.classList.toggle('sm2-onboarding',visible);
 if(!visible)return;
 const dx=destination.x-S.x,dz=destination.z-S.z;
 const a=Math.atan2(dx,dz)-camYaw;
 const rotation=Math.atan2(-Math.sin(a),Math.cos(a))*180/Math.PI;
 guide.querySelector('.arrow').style.transform='rotate('+rotation+'deg)';
 guide.querySelector('.target').textContent=
  nearestInteract()===1?'E / Aksi · Serahkan Moonseed':
  target.name+' · '+Math.round(Math.hypot(dx,dz))+' m';
}
const sm2Resumed=sm2LoadProgress();

const sm8TutorialKey='saltmara.tutorial.v8';
const sm8Lessons=[
 {
  title:'Ayo bergerak',
  controls:['W A S D','↑ ← ↓ →','Stik kiri'],
  text:'Tekan WASD atau panah. Di HP, geser stik di kiri bawah.'
 },
 {
  title:'Lari dan lompat',
  controls:['Shift · Lari','Space · Lompat'],
  text:'Tahan Shift atau tombol Lari. Untuk melompat, tekan Space atau tombol Lompat.'
 },
 {
  title:'Lihat sekeliling',
  controls:['↔ Klik + geser','↔ Sentuh + geser'],
  text:'Tahan klik kiri atau kanan, lalu geser mouse. Di HP, geser area permainan di luar tombol.'
 },
 {
  title:'Aksi dan lentera',
  controls:['E · Aksi','F · Lentera'],
  text:'Dekati orang atau tujuan, lalu tekan E / Aksi. Wisp mendekat? Tekan F / Lentera.'
 },
 {
  title:'Ikuti jejak emas',
  controls:['M · Peta','★ Jejak emas'],
  text:'Tekan M atau klik minimap. Ikuti jejak emas; di lingkaran tujuan tekan E / Aksi.'
 }
];
const sm8Tut={active:false,index:0,done:false,reason:null,before:null};
try{sm8Tut.done=localStorage.getItem(sm8TutorialKey)==='1';}catch(_){}
const sm8Pointers=new Set();
function sm8TutorialState(){
 return {
  active:sm8Tut.active,step:sm8Tut.index+1,total:sm8Lessons.length,
  done:sm8Tut.done,reason:sm8Tut.reason,
  paused:paused||bigMap||sm8Tut.active
 };
}
function sm8Remember(){
 sm8Tut.done=true;
 try{localStorage.setItem(sm8TutorialKey,'1');}catch(_){}
}
function sm8ClearControls(){
 cameraPointer=null;endRun();
 for(const id of sm8Pointers){
  for(const el of [$('gl'),$('stick'),$('btnRun')]){
   if(el.hasPointerCapture(id))el.releasePointerCapture(id);
  }
 }
 sm8Pointers.clear();resetInput();
 S.vx=S.vz=S.speed=0;S.running=false;S.targetSpeed=0;
 accumulator=0;lastTime=0;
}
function sm8DrawTutorial(){
 const lesson=sm8Lessons[sm8Tut.index];
 $('sm8count').textContent=(sm8Tut.index+1)+' / '+sm8Lessons.length;
 $('sm8title').textContent=lesson.title;
 $('sm8text').textContent=lesson.text;
 $('sm8controls').replaceChildren(...lesson.controls.map(text=>{
  const el=document.createElement('span');el.textContent=text;return el;
 }));
 $('sm8dots').replaceChildren(...sm8Lessons.map((_,i)=>{
  const el=document.createElement('i');
  if(i<=sm8Tut.index)el.className='on';
  return el;
 }));
 $('sm8next').textContent=sm8Tut.index===sm8Lessons.length-1?'Mulai main ✓':'Lanjut →';
}
function sm8OpenTutorial(){
 if(sm2Shot||sm8Tut.active)return sm8TutorialState();
 sm8Tut.before={paused,map:bigMap,focus:document.activeElement};
 toggleMap(false);
 sm8Tut.active=true;sm8Tut.index=0;sm8Tut.reason=null;paused=true;
 sm8ClearControls();
 document.body.classList.add('sm8-tutorial');
 $('sm8tutorial').hidden=false;
 sm8DrawTutorial();$('sm8next').focus({preventScroll:true});
 return sm8TutorialState();
}
function sm8CloseTutorial(reason){
 if(!sm8Tut.active)return sm8TutorialState();
 const before=sm8Tut.before;
 sm8Remember();sm8Tut.reason=reason;sm8Tut.active=false;
 $('sm8tutorial').hidden=true;
 document.body.classList.remove('sm8-tutorial');
 paused=before.paused;toggleMap(before.map);sm8ClearControls();
 if(S.quest===0)sm2GuideLeft=12;
 sm2UpdateGuide();
 if(before.focus&&before.focus.isConnected&&before.focus.focus)
  before.focus.focus({preventScroll:true});
 return sm8TutorialState();
}
function sm8NextTutorial(){
 if(!sm8Tut.active)return sm8TutorialState();
 if(sm8Tut.index===sm8Lessons.length-1)return sm8CloseTutorial('finished');
 sm8Tut.index++;sm8DrawTutorial();
 return sm8TutorialState();
}
function sm8SkipTutorial(){return sm8CloseTutorial('skipped');}
function sm8InitTutorial(){
 if(sm2Shot)return;
 if(sm2Resumed)sm8Remember();
 if(!sm8Tut.done)sm8OpenTutorial();
}
$('sm8help').addEventListener('click',sm8OpenTutorial);
$('sm8next').addEventListener('click',sm8NextTutorial);
$('sm8skip').addEventListener('click',sm8SkipTutorial);

/* Capture lebih dulu daripada input game. Tombol modal tetap bekerja. */
addEventListener('keydown',e=>{
 if(!sm8Tut.active)return;
 e.stopImmediatePropagation();e.preventDefault();
 const next=$('sm8next'),skip=$('sm8skip');
 if(e.code==='Escape'){sm8SkipTutorial();return;}
 if(e.code==='Tab'){
  (document.activeElement===next?skip:next).focus();return;
 }
 if(e.code==='Enter'||e.code==='Space'){
  (document.activeElement===skip?skip:next).click();
 }
},true);
addEventListener('keyup',e=>{
 if(!sm8Tut.active)return;
 e.stopImmediatePropagation();e.preventDefault();
},true);
addEventListener('pointerdown',e=>sm8Pointers.add(e.pointerId),true);
for(const name of ['pointerup','pointercancel'])
 addEventListener(name,e=>sm8Pointers.delete(e.pointerId),true);
for(const name of ['pointerdown','pointermove','click','wheel']){
 addEventListener(name,e=>{
  if(!sm8Tut.active||$('sm8tutorial').contains(e.target))return;
  e.stopImmediatePropagation();
  if(e.cancelable)e.preventDefault();
 },{capture:true,passive:false});
}


function resetInput(){
 for(const key in keys)delete keys[key];
 control.right=control.forward=joyX=joyY=0;control.run=joyRun=false;
 const nub=$('nub');
 if(nub){nub.style.left='39px';nub.style.top='39px';}
 const runButton=$('btnRun');
 if(runButton){
  runButton.classList.remove('active');
  runButton.setAttribute('aria-pressed','false');
 }
}
function toast(message){
 UI.toast.textContent=message;UI.toast.style.display='block';toastLeft=3;
}
function say(who,text){
 UI.speaker.textContent=who;UI.speech.textContent=text;
 UI.dialog.style.display='block';S.dialog=5;
}
/* SALTMARA V10: sisipkan setelah deklarasi QUESTS, dalam scope yang sama. */
;(() => {
  const storyQuests = [
    ['market','Alamat yang pudar','Kau kurir Saltmara; kabut menghapus ingatan warga. Antar Moonseed terakhir ke Pip di Market Town.','Alamat di bukuku mulai lenyap; Moonseed bisa menyimpan ingatan warga. Bekalmu siap: bangunkan benih di Sari Terraces.'],
    ['terraces','Daun yang mengingat','Tumbuhkan daun Moonseed di Sari Terraces agar ingatan warga tidak hilang.','Daun perak tumbuh dan membisikkan namamu. Bawa benih ke Tomas di Shrine of Rain; hujan bisa membuka ingatan berikutnya.'],
    ['shrine','Janji penjaga','Temui Tomas di Shrine of Rain untuk membuka ingatan Moonseed dengan berkat hujan.','Berkatnya menyatu; dulu kubungkam lonceng agar kapal menjauhi badai, tetapi kabut kemudian menetap. Bawa tunas ke Windmill Hill untuk mendengar suara yang hilang.'],
    ['windmill','Yang mengejar cahaya','Bawa Moonseed ke Windmill Hill untuk mendengar suara yang tersimpan dalam angin.','Wisp adalah gema ingatan pelaut yang tersesat; mereka mengejar Moonseed karena takut dilupakan. Lentera hanya menjaga jarak: cari arah pulang mereka di Star Observatory.'],
    ['observatory','Nada yang hilang','Cari arah pulang wisp di Star Observatory; ikuti jalur emas dataran Kala.','Peta bintang membuat Moonseed mengingat nada lonceng yang hilang. Bawa cahayanya ke Lighthouse of Bells untuk memanggil wisp pulang.'],
    ['lighthouse','Jawaban dari kabut','Tekan E di Lighthouse of Bells untuk membunyikan lonceng dan memanggil wisp pulang.','Lonceng berbunyi, dan bisikan wisp menjawab dengan nama mereka sendiri. Moonseed meredup membimbing mereka: tanam di Shrine of Rain agar cahayanya hidup kembali.'],
    ['shrine','Alamat terakhir','Tekan E di Shrine of Rain untuk menanam Moonseed dan menyalakan festival penuntun wisp.','Moonseed mekar; warga menyalakan festival untuk memandu wisp pulang. Tomas kembali menjaga lonceng, sementara Pip menulis alamatmu: "Rumah, di Saltmara."']
  ];
  QUESTS.splice(0, QUESTS.length, ...storyQuests);
  const npc = {
    Tomas: [
      'Kau pulang saat kabut mulai mencuri ingatan warga. Temui Pip di Market Town; Moonseed itu harapan terakhir kita.',
      'Pip menyimpan alamat yang belum pudar. Bawa Moonseed ke Sari Terraces agar ingatan di dalamnya tumbuh.',
      'Daun peraknya sudah bangun. Bawa Moonseed mendekat di Shrine of Rain; hujan akan membuka suara yang terkunci.',
      'Aku mengira diamnya lonceng menyelamatkan semua orang. Di Windmill Hill, dengarkan siapa yang masih menunggu jalan pulang.',
      'Wisp tidak ingin merampas benihmu; mereka takut dilupakan. Bawa ingatan mereka ke Star Observatory.',
      'Moonseed sudah mengingat nada yang hilang. Bunyikan lonceng di Lighthouse of Bells; kali ini aku tak akan menyuruhmu diam.',
      'Loncengnya terdengar sampai sini; terima kasih sudah memperbaiki kesalahanku. Tanam Moonseed di Shrine of Rain agar cahayanya hidup kembali.',
      'Dulu aku menjaga warga dengan membungkam lonceng. Kini kujaga mereka dengan memastikan setiap suara bisa pulang.'
    ],
    Pip: [
      'Aku masih ingat wajahmu, tetapi alamat di buku ini mulai hilang. Bawa Moonseed mendekat; kita selamatkan ingatan warga dulu.',
      'Bekalmu siap, Kurir. Sari Terraces punya tanah yang bisa membangunkan Moonseed.',
      'Daun itu berbisik saat kau lewat. Tomas di Shrine of Rain mungkin tahu siapa yang memanggil.',
      'Tomas selalu diam kalau kutanya tentang badai. Angin di Windmill Hill mungkin menyimpan jawabannya.',
      'Jadi wisp juga kehilangan rumah, seperti kita hampir kehilangan ingatan. Cari arah mereka di Star Observatory; gunakan F untuk menjaga jarak.',
      'Warga menyiapkan delapan lentera sambil menunggu loncengmu. Bawa Moonseed ke Lighthouse of Bells.',
      'Kami mendengar loncengnya! Pulangkan Moonseed ke Shrine of Rain; warga menunggu untuk menyalakan festival.',
      'Semua alamat kembali, termasuk alamatmu. Kalau suratmu sudah habis, tinggal saja untuk festival, Kurir.'
    ]
  };
  const speakers = ['Pip','Moonseed','Tomas','Bisikan wisp','Peta bintang','Lonceng','Saltmara'];
  const seeds = ['Tertidur','Menyimpan nama','Berdaun perak','Diberkati hujan','Mengingat wisp','Mengingat nada','Meredup','Mekar'];
  let open = false, timer = 0, blockE = false, lastWho = '', lastText = '';
  const dialog = () => document.getElementById('dialog');
  const stage = () => Math.max(0, Math.min(7, Math.floor(Number(S.quest) || 0)));
  const style = document.createElement('style');
  style.textContent = '#dialog[data-sm10-open="0"]{visibility:hidden!important;pointer-events:none!important}#dialog[data-sm10-open="1"]{pointer-events:auto;cursor:pointer}';
  (document.head || document.documentElement).appendChild(style);
  function visible() {
    const d = dialog();
    if (!open || !d || d.hidden || !d.getClientRects().length) return false;
    const c = getComputedStyle(d);
    return c.display !== 'none' && c.visibility !== 'hidden' && c.opacity !== '0';
  }
  function dismiss() {
    if (!open) return false;
    open = false; clearTimeout(timer);
    const d = dialog();
    if (d) d.dataset.sm10Open = '0';
    return true;
  }
  const sayV9 = say;
  say = function(who, text) {
    const q = stage();
    const resultIndex = QUESTS.findIndex(row => row[3] === text);
    if (resultIndex >= 0) who = speakers[resultIndex];
    else if (Object.prototype.hasOwnProperty.call(npc, who)) text = npc[who][q];
    const result = sayV9.call(this, who, text);
    clearTimeout(timer);
    lastWho = String(who); lastText = String(text);
    const d = dialog();
    open = !!d;
    if (d) {
      d.dataset.sm10Open = '1';
      d.title = 'Klik dialog / E / Esc: tutup';
      timer = setTimeout(dismiss, 5000);
    }
    return result;
  };
  const isE = e => e.code === 'KeyE' || String(e.key).toLowerCase() === 'e';
  const stop = e => { e.preventDefault(); e.stopImmediatePropagation(); };
  window.addEventListener('keydown', e => {
    const keyE = isE(e);
    if (keyE && blockE) { stop(e); return; }
    if (!visible() || (!keyE && e.key !== 'Escape')) return;
    if (e.target && e.target.closest && e.target.closest('input,textarea,select,[contenteditable="true"]')) return;
    stop(e);
    if (!e.repeat) { dismiss(); if (keyE) blockE = true; }
  }, true);
  window.addEventListener('keyup', e => { if (isE(e)) blockE = false; }, true);
  window.addEventListener('blur', () => { blockE = false; });
  window.addEventListener('click', e => {
    const d = dialog();
    if (visible() && d && d.contains(e.target)) { stop(e); dismiss(); }
  }, true);
  window.__saltmaraStory = Object.freeze({
    version: 10,
    dismiss,
    getState() {
      const q = stage();
      return { quest: q, seed: seeds[q], twistKnown: q >= 4, complete: q === 7,
        dialogOpen: visible(), speaker: lastWho, text: lastText };
    }
  });
})();

function questTarget(){return S.won?null:byId(QUESTS[S.quest][0]);}

/* A* grid. All buffers and the route geometry are reused. */
const NX=97,NZ=69,NN=NX*NZ;
const land=new Uint8Array(NN),navHeight=new Float32Array(NN);
const gs=new Float32Array(NN),fs=new Float32Array(NN),parent=new Int32Array(NN);
const closed=new Uint8Array(NN),heap=new Int32Array(NN),heapPos=new Int32Array(NN);
const path=new Int32Array(NN),routeBuffer=new Float32Array((NN+1)*3);
let heapSize=0,pathCount=0,pathIndex=0,routeReachable=true;
const cellX=i=>-96+(i%NX)*2,cellZ=i=>-68+Math.floor(i/NX)*2;
for(let i=0;i<NN;i++){
 const x=cellX(i),z=cellZ(i);
 navHeight[i]=groundY(x,z);land[i]=freeFoot(x,z,.72,false)?1:0;
}
const sm8Edges=new Uint16Array(NN);
for(let u=0;u<NN;u++){
 if(!land[u])continue;
 const ux=u%NX,uz=Math.floor(u/NX);
 for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){
  if(!dx&&!dz)continue;
  const x=ux+dx,z=uz+dz;
  if(x<0||x>=NX||z<0||z>=NZ)continue;
  const v=z*NX+x;
  if(land[v]&&sm8Segment(cellX(u),cellZ(u),cellX(v),cellZ(v),.72))
   sm8Edges[u]|=1<<((dz+1)*3+dx+1);
 }
}
function nearestCell(x,z){
 const cx=Math.round((x+96)/2),cz=Math.round((z+68)/2);
 let best=-1,score=Infinity;
 for(let dz=-6;dz<=6;dz++)for(let dx=-6;dx<=6;dx++){
  const ix=cx+dx,iz=cz+dz;
  if(ix<0||ix>=NX||iz<0||iz>=NZ)continue;
  const i=iz*NX+ix;if(!land[i])continue;
  const d=(cellX(i)-x)**2+(cellZ(i)-z)**2;
  if(d<score){score=d;best=i;}
 }
 return best;
}
function pushHeap(id){
 let p=heapPos[id];
 if(p<0){p=heapSize++;heap[p]=id;heapPos[id]=p;}
 while(p>0){
  const q=(p-1)>>1,v=heap[q];if(fs[v]<=fs[id])break;
  heap[p]=v;heapPos[v]=p;p=q;
 }
 heap[p]=id;heapPos[id]=p;
}
function popHeap(){
 const out=heap[0],last=heap[--heapSize];heapPos[out]=-1;
 if(heapSize){
  let p=0;
  while(true){
   let c=p*2+1;if(c>=heapSize)break;
   if(c+1<heapSize&&fs[heap[c+1]]<fs[heap[c]])c++;
   if(fs[last]<=fs[heap[c]])break;
   heap[p]=heap[c];heapPos[heap[p]]=p;p=c;
  }
  heap[p]=last;heapPos[last]=p;
 }
 return out;
}
function searchPath(start,goal){
 pathCount=0;pathIndex=0;
 if(start<0||goal<0)return false;
 gs.fill(Infinity);fs.fill(Infinity);parent.fill(-1);closed.fill(0);heapPos.fill(-1);
 heapSize=0;gs[start]=0;fs[start]=0;pushHeap(start);
 const gx=goal%NX,gz=Math.floor(goal/NX);
 while(heapSize){
  const u=popHeap();if(u===goal)break;
  if(closed[u])continue;closed[u]=1;
  const ux=u%NX,uz=Math.floor(u/NX);
  for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){
   if(!dx&&!dz)continue;
   const x=ux+dx,z=uz+dz;
   if(x<0||x>=NX||z<0||z>=NZ)continue;
   const v=z*NX+x;
   if(!land[v]||closed[v])continue;
   if(!(sm8Edges[u]&(1<<((dz+1)*3+dx+1))))continue;
   if(dx&&dz&&(!land[uz*NX+x]||!land[z*NX+ux]))continue;
   const cost=gs[u]+(dx&&dz?2.828427:2)+Math.abs(navHeight[v]-navHeight[u])*.55;
   if(cost>=gs[v])continue;
   parent[v]=u;gs[v]=cost;fs[v]=cost+Math.hypot(x-gx,z-gz)*2;pushHeap(v);
  }
 }
 if(start!==goal&&parent[goal]<0)return false;
 let v=goal;
 while(v>=0&&pathCount<NN){path[pathCount++]=v;if(v===start)break;v=parent[v];}
 for(let a=0,b=pathCount-1;a<b;a++,b--){const t=path[a];path[a]=path[b];path[b]=t;}
 return true;
}
const routeGeo=new T.BufferGeometry();
const routeAttr=new T.BufferAttribute(routeBuffer,3);
routeAttr.setUsage(T.DynamicDrawUsage);routeGeo.setAttribute('position',routeAttr);
const routeLine=new T.Line(routeGeo,new T.LineBasicMaterial({
 color:0xffbf3c,transparent:true,opacity:1,depthWrite:false,toneMapped:false
}));
routeLine.frustumCulled=false;scene.add(routeLine);
const routeStamp=document.createElement('canvas');
routeStamp.width=routeStamp.height=32;
{
 const g=routeStamp.getContext('2d');g.beginPath();g.arc(16,16,11,0,Math.PI*2);
 g.fillStyle='#ffd052';g.fill();
 g.lineWidth=4;g.strokeStyle='#623914';g.stroke();
}
const routeTexture=new T.CanvasTexture(routeStamp);routeTexture.encoding=T.sRGBEncoding;
const routeDots=new T.Points(routeGeo,new T.PointsMaterial({
 map:routeTexture,color:0xffffff,size:9,sizeAttenuation:false,
 transparent:true,opacity:1,alphaTest:.15,depthWrite:false,toneMapped:false
}));
routeDots.frustumCulled=false;routeLine.add(routeDots);
const beacon=new T.Mesh(new T.CylinderGeometry(.28,.65,18,8,1,true),
 new T.MeshBasicMaterial({color:0xffd166,transparent:true,opacity:.09,depthWrite:false,side:T.DoubleSide}));
const targetRing=new T.Mesh(new T.RingGeometry(1.1,1.45,32),
 new T.MeshBasicMaterial({color:0xffdf79,side:T.DoubleSide,transparent:true,opacity:.95,depthWrite:false,toneMapped:false}));
targetRing.rotation.x=-Math.PI/2;scene.add(beacon,targetRing);
const destination={x:0,z:0,cell:-1};
function planRoute(){
 const t=questTarget();
 if(!t){pathCount=0;routeGeo.setDrawRange(0,0);beacon.visible=targetRing.visible=false;return;}
 const goal=nearestCell(t.x,t.z);
 destination.cell=goal;destination.x=goal<0?t.x:cellX(goal);destination.z=goal<0?t.z:cellZ(goal);
 routeReachable=searchPath(nearestCell(S.x,S.z),goal);
 for(let i=0;i<pathCount;i++){
  const n=path[i],j=(i+1)*3;
  routeBuffer[j]=cellX(n);routeBuffer[j+1]=navHeight[n]+.38;routeBuffer[j+2]=cellZ(n);
 }
 routeBuffer[0]=S.x;routeBuffer[1]=S.y+.38;routeBuffer[2]=S.z;
 routeAttr.needsUpdate=true;routeGeo.setDrawRange(0,pathCount+1);
 routeLine.visible=routeReachable&&S.mode!=='boat';
 beacon.visible=targetRing.visible=true;
 const y=groundY(destination.x,destination.z);
 beacon.position.set(destination.x,y+9,destination.z);
 targetRing.position.set(destination.x,y+.22,destination.z);
}
const navigationErrors=[];
{
 let start=nearestCell(S.x,S.z);
 for(const q of QUESTS){
  const t=byId(q[0]),goal=nearestCell(t.x,t.z);
  if(!searchPath(start,goal)||goal<0||dist2(cellX(goal),cellZ(goal),t.x,t.z)>=7.4)
   navigationErrors.push(t.name);
  start=goal;
 }
}
function updateRoute(){
 if(S.won)return;
 if(S.mode==='boat'){routeLine.visible=false;return;}
 routeLine.visible=routeReachable;
 while(pathIndex<pathCount-1&&dist2(S.x,S.z,cellX(path[pathIndex]),cellZ(path[pathIndex]))<2.2)pathIndex++;
 if(pathCount&&dist2(S.x,S.z,cellX(path[pathIndex]),cellZ(path[pathIndex]))>8){planRoute();return;}
 const j=pathIndex*3;
 routeBuffer[j]=S.x;routeBuffer[j+1]=S.y+.38;routeBuffer[j+2]=S.z;
 routeAttr.needsUpdate=true;routeGeo.setDrawRange(pathIndex,Math.max(0,pathCount-pathIndex+1));
}

/* Cached north-up atlas: terrain and roads are rasterized once. */
const mapBase=document.createElement('canvas');
mapBase.width=630;mapBase.height=468;
{
 const g=mapBase.getContext('2d'),img=g.createImageData(630,468),color=[0,0,0];
 for(let py=0;py<468;py+=2)for(let px=0;px<630;px+=2){
  const x=px/3-105,z=py/3-78,h=heightAt(x,z);
  let r,b,gg;
  if(h<.06){const depth=clamp(-h/5,0,1);r=lerp(58,19,depth);gg=lerp(159,76,depth);b=lerp(175,112,depth);}
  else{
   biomeColor(x,z,h,color);
   const shade=clamp(1+(heightAt(x+.7,z-.7)-h)*.30,.78,1.15);
   r=Math.sqrt(color[0])*255*shade;gg=Math.sqrt(color[1])*255*shade;b=Math.sqrt(color[2])*255*shade;
  }
  for(let dy=0;dy<2;dy++)for(let dx=0;dx<2;dx++){
   const p=((py+dy)*630+px+dx)*4;
   img.data[p]=r;img.data[p+1]=gg;img.data[p+2]=b;img.data[p+3]=255;
  }
 }
 g.putImageData(img,0,0);g.strokeStyle='#d6bc86';g.lineWidth=2;g.lineCap='round';
 for(const [a,b]of ROADS){
  const aa=byId(a),bb=byId(b),n=Math.ceil(dist2(aa.x,aa.z,bb.x,bb.z)/1.1);
  g.beginPath();let active=false;
  for(let i=0;i<=n;i++){
   const t=i/n,x=lerp(aa.x,bb.x,t)+Math.sin(t*9+aa.x)*1.6;
   const z=lerp(aa.z,bb.z,t)+Math.cos(t*7+bb.z)*1.6;
   if(heightAt(x,z)<.25){active=false;continue;}
   if(active)g.lineTo((x+105)*3,(z+78)*3);else g.moveTo((x+105)*3,(z+78)*3);
   active=true;
  }g.stroke();
 }
}
function drawMap(cv,big){
 const g=cv.getContext('2d'),W=cv.width,H=cv.height;
 const scale=big?Math.min((W-56)/210,(H-180)/156):W/76;
 const cx=big?0:S.x,cz=big?0:S.z;
 const ox=W/2-cx*scale,oz=H/2-cz*scale+(big?6:0);
 g.clearRect(0,0,W,H);g.fillStyle='#134d66';g.fillRect(0,0,W,H);
 g.save();
 if(!big){g.beginPath();g.arc(W/2,H/2,W/2-3,0,Math.PI*2);g.clip();}
 g.drawImage(mapBase,ox-105*scale,oz-78*scale,210*scale,156*scale);
 if(pathCount&&!S.won){
  g.strokeStyle='#ffe399';g.lineWidth=big?3:2.5;g.beginPath();
  g.moveTo(ox+S.x*scale,oz+S.z*scale);
  for(let i=pathIndex;i<pathCount;i++)g.lineTo(ox+cellX(path[i])*scale,oz+cellZ(path[i])*scale);
  g.stroke();
 }
 const target=questTarget();
 for(const l of LM){
  const x=ox+l.x*scale,z=oz+l.z*scale,active=target&&l.id===target.id;
  g.fillStyle=active?'#ffdc72':'#fff0c9';g.beginPath();g.arc(x,z,active?5:3,0,Math.PI*2);g.fill();
  if(big){
   g.font='bold 12px system-ui';g.textAlign='center';g.lineWidth=4;g.strokeStyle='#193d42';
   g.strokeText(l.name,x,z+18);g.fillText(l.name,x,z+18);
  }
 }
 polish.map(g,scale,ox,oz,big);
 if(target){
  let x=ox+destination.x*scale,z=oz+destination.z*scale;
  if(!big){const dx=x-W/2,dz=z-H/2,d=Math.hypot(dx,dz),r=W/2-15;
   if(d>r){x=W/2+dx/d*r;z=H/2+dz/d*r;}}
  g.fillStyle='#ffdf77';g.font='bold 20px system-ui';g.textAlign='center';g.fillText('★',x,z-8);
 }
 g.save();g.translate(ox+S.x*scale,oz+S.z*scale);g.rotate(Math.PI-S.heading);
 g.fillStyle='#fff';g.strokeStyle='#133b4c';g.lineWidth=2;
 g.beginPath();g.moveTo(0,-9);g.lineTo(6,7);g.lineTo(0,4);g.lineTo(-6,7);g.closePath();g.fill();g.stroke();g.restore();
 g.restore();
 if(big)polish.mapFrame(g,W,H);
 g.textAlign='left';g.fillStyle='#fff0c9';g.font='bold 13px system-ui';g.fillText('N ↑',big?W-58:12,big?38:23);
}
function toggleMap(force){
 if(sm8Tut.active)return bigMap;
 bigMap=typeof force==='boolean'?force:!bigMap;resetInput();
 $('bigmap').style.display=bigMap?'block':'none';
 if(bigMap)drawMap($('bigmapc'),true);
}
function nearestInteract(){
 const t=questTarget();
 if(t&&dist2(S.x,S.z,t.x,t.z)<7.5)return 1;
 if(S.mode!=='foot')return 6;
 if(polish.nearby())return 7;
 if(dist2(S.x,S.z,tomas.position.x,tomas.position.z)<4.2)return 2;
 if(dist2(S.x,S.z,pip.position.x,pip.position.z)<4)return 3;
 if(dist2(S.x,S.z,cartState.x,cartState.z)<4)return 4;
 if(dist2(S.x,S.z,boatState.x,boatState.z)<6.5)return 5;
 return 0;
}
const promptText=['','E / Aksi · Serahkan Moonseed','E / Aksi · Bicara dengan Tomas',
 'E / Aksi · Bicara dengan Pip','E / Aksi · Naik kereta','E / Aksi · Naik perahu','E / Aksi · Turun'];
function updateHUD(){
 const t=questTarget(),n=nearestInteract();
 const sm9Next=n===7?'E / Aksi · Baca '+polish.nearby().name:(promptText[n]||'');
 $('quest').dataset.ready=sm9Next?'1':'0';
 $('quest').dataset.stage=S.won?'7 / 7 · Perjalanan selesai':QUESTS[S.quest][1].replace(' · ',' / 7 · ');
 UI.quest.textContent=S.won?'Moonseed mekar':t.name;
 UI.detail.textContent=S.won?'Perjalanan selesai. Jelajahi pulau, cari kerang, dan nyalakan lentera.':QUESTS[S.quest][2];
 UI.progress.style.width=(S.quest/7*100)+'%';
 if(t){
  const dx=destination.x-S.x,dz=destination.z-S.z;
  const a=Math.atan2(dx,dz)-camYaw;
  const side=-Math.sin(a),front=Math.cos(a);
  const arrow=['↑','↗','→','↘','↓','↙','←','↖'][(Math.round(Math.atan2(side,front)*4/Math.PI)+8)%8];
  UI.distance.textContent=arrow+' '+Math.round(Math.hypot(dx,dz))+' m · '+
   (sm9Next||(S.mode==='boat'?'Dekati pantai · E / Aksi turun':'Ikuti jejak emas'));
 }else UI.distance.textContent=sm9Next||'M / Peta · Jelajahi pulau';
 UI.stats.textContent='♥ '+S.hearts+'/'+S.maxHearts+' · '+S.coins+' koin\n'+
  '◇ '+S.shells+'/24 kerang\n✦ '+S.lamps+'/8 lentera';
 UI.prompt.textContent=sm9Next;
 UI.prompt.style.display='none';
 polish.hud();
}
function lightLantern(l){
 if(l.lit)return;l.lit=true;
 const glow=l.o.getObjectByName('flame');
 if(glow)glow.scale.multiplyScalar(1.35);
 l.o.scale.setScalar(1.08);
}
function deliverQuest(){
 const t=questTarget();
 if(!t||dist2(S.x,S.z,t.x,t.z)>=7.5)return false;
 const q=QUESTS[S.quest];
 say(t.name,q[3]);S.coins+=40+S.quest*15;S.hearts=Math.min(5,S.hearts+1);
 chime(S.quest===5?'bell':'quest');S.quest++;
 if(S.mode!=='boat'&&freeFoot(S.x,S.z)){checkpoint.x=S.x;checkpoint.z=S.z;}
 if(S.quest===7){
  S.won=true;S.time=.80;S.lamps=8;for(const l of lanterns)lightLantern(l);
  $('wintext').textContent='7 pengantaran · '+(S.played/60).toFixed(1)+' menit · '+
   S.coins+' koin · '+S.shells+'/24 kerang';
  toast('Moonseed mekar — perjalanan selesai!');
 }else toast('Tuntas '+S.quest+'/7 · tujuan berikutnya: '+questTarget().name);
 planRoute();updateHUD();sm2SaveProgress();return true;
}
function landExit(){
 for(let ring=1;ring<=16;ring++)for(let i=0;i<32;i++){
  const a=i*Math.PI/16,x=S.x+Math.sin(a)*ring,z=S.z+Math.cos(a)*ring;
  if(!freeFoot(x,z,.5))continue;
  S.mode='foot';S.x=x;S.z=z;S.y=groundY(x,z);S.vx=S.vz=S.vy=S.speed=0;
  checkpoint.x=x;checkpoint.z=z;
  planRoute();sm2SaveProgress();return true;
 }
 return false;
}
function interact(){
 if(paused||bigMap||actionCool>0)return false;
 const n=nearestInteract();if(!n)return false;
 actionCool=.38;
 if(n===1)return deliverQuest();
 if(n===7)return polish.read();
 if(n===2)say('Tomas','Ikuti bintang emas. F mengusir wisp; mata air di sebelah timur memulihkan hati.');
 if(n===3)say('Pip','Kereta di pasar bisa dinaiki dengan E. Semua tujuan juga bisa dicapai berjalan kaki.');
 if(n===4||n===5){
  const v=n===4?cartState:boatState;
  S.mode=n===4?'cart':'boat';S.x=v.x;S.z=v.z;S.heading=v.heading;
  S.vx=S.vz=S.vy=S.speed=0;S.y=S.mode==='boat'?1.1:groundY(S.x,S.z)+.75;
  toast(S.mode==='cart'?'Kereta · WASD / stik bergerak · E turun':'Perahu · WASD / stik berlayar · dekati pantai untuk turun');
  planRoute();
 }
 if(n===6&&!landExit())toast('Dekati pantai atau dermaga dahulu untuk turun.');
 updateHUD();return true;
}
function jump(){
 if(paused||bigMap||S.mode!=='foot')return;
 if(S.y<=groundY(S.x,S.z)+.06){S.vy=7.2;S.y+=.02;}
}
function swingLantern(){
 if(paused||bigMap||S.swing>0)return;
 S.swing=.65;chime('lamp');
 for(const w of wisps)if(w.stun<=0&&dist2(S.x,S.z,w.x,w.z)<6.5){w.stun=3.8;S.coins+=2;}
 for(const l of lanterns)if(!l.lit&&dist2(S.x,S.z,l.x,l.z)<5){
  lightLantern(l);S.lamps++;S.coins+=15;toast('Lentera festival '+S.lamps+' / 8');
 }
 updateHUD();sm2SaveProgress();
}

/* Unified input. Positive right uses camera-forward cross world-up. */
function rotateLook(dx,dy){
 if(sm8Tut.active)return;
 // d(forward)/d(yaw) = -right: dragging right decreases yaw.
 camYawTarget-=dx*.0042;camPitchTarget=clamp(camPitchTarget+dy*.0032,.15,1.02);
}
addEventListener('keydown',e=>{
 if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();
 keys[e.code]=true;startAudio();
 if(e.repeat)return;
 if(e.code==='KeyM'||e.code==='Escape'){toggleMap(e.code==='Escape'?false:undefined);return;}
 if(bigMap)return;
 if(e.code==='KeyE')interact();
 if(e.code==='KeyF')swingLantern();
 if(e.code==='Space')jump();
 if(e.code==='KeyN'){AU.muted=!AU.muted;toast(AU.muted?'Suara mati':'Suara aktif');}
});
addEventListener('keyup',e=>{keys[e.code]=false;});
let cameraPointer=null,lastPX=0,lastPY=0;
const gl=$('gl');
gl.addEventListener('contextmenu',e=>e.preventDefault());
gl.addEventListener('pointerdown',e=>{
 if((e.pointerType==='mouse'&&e.button!==0&&e.button!==2)||cameraPointer!==null||bigMap)return;
 e.preventDefault();
 cameraPointer=e.pointerId;lastPX=e.clientX;lastPY=e.clientY;
 gl.setPointerCapture(e.pointerId);startAudio();
});
gl.addEventListener('pointermove',e=>{
 if(e.pointerId!==cameraPointer)return;
 rotateLook(e.clientX-lastPX,e.clientY-lastPY);lastPX=e.clientX;lastPY=e.clientY;
});
function endCamera(e){if(e.pointerId===cameraPointer)cameraPointer=null;}
gl.addEventListener('pointerup',endCamera);gl.addEventListener('pointercancel',endCamera);
gl.addEventListener('lostpointercapture',endCamera);
gl.addEventListener('wheel',e=>{camDistTarget=clamp(camDistTarget+e.deltaY*.012,9,24);},{passive:true});
const touch=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0;
if(touch){
 document.body.classList.add('touching');$('touch').style.display='block';
 const stick=$('stick'),nub=$('nub');let sid=null;
 function moveStick(e){
  if(e.pointerId!==sid)return;
  const b=stick.getBoundingClientRect(),dx=(e.clientX-b.left-b.width/2)/48,dy=(e.clientY-b.top-b.height/2)/48;
  const m=Math.hypot(dx,dy),scale=m>1?1/m:1;
  joyX=dx*scale;joyY=dy*scale;joyRun=m>.92;
  nub.style.left=(39+joyX*36)+'px';nub.style.top=(39+joyY*36)+'px';
 }
 stick.addEventListener('pointerdown',e=>{
  if(sid!==null)return;sid=e.pointerId;stick.setPointerCapture(sid);startAudio();moveStick(e);
 });
 stick.addEventListener('pointermove',moveStick);
 function endStick(e){if(e.pointerId!==sid)return;sid=null;joyX=joyY=0;joyRun=false;
  nub.style.left='39px';nub.style.top='39px';}
 stick.addEventListener('pointerup',endStick);stick.addEventListener('pointercancel',endStick);
 stick.addEventListener('lostpointercapture',endStick);
}
const runButton=$('btnRun');let runPointer=null;
function endRun(e){
 if(e&&e.pointerId!==runPointer)return;
 const id=runPointer;runPointer=null;keys.TouchRun=false;
 runButton.classList.remove('active');runButton.setAttribute('aria-pressed','false');
 if(id!==null&&runButton.hasPointerCapture(id))runButton.releasePointerCapture(id);
}
runButton.addEventListener('pointerdown',e=>{
 if(runPointer!==null||bigMap||(e.pointerType==='mouse'&&e.button!==0))return;
 e.preventDefault();runPointer=e.pointerId;keys.TouchRun=true;runButton.setPointerCapture(e.pointerId);
 runButton.classList.add('active');runButton.setAttribute('aria-pressed','true');startAudio();
});
runButton.addEventListener('pointermove',e=>{
 if(e.pointerId!==runPointer)return;
 const b=runButton.getBoundingClientRect();
 if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)endRun(e);
});
for(const name of ['pointerup','pointercancel','pointerleave','lostpointercapture'])runButton.addEventListener(name,endRun);
$('btnE').addEventListener('click',()=>{startAudio();interact();});
$('btnJ').addEventListener('click',()=>{startAudio();jump();});
$('btnF').addEventListener('click',()=>{startAudio();swingLantern();});
$('maptoggle').addEventListener('click',()=>toggleMap());
$('mapclose').addEventListener('click',()=>toggleMap(false));
$('minimap').addEventListener('click',()=>toggleMap(true));
$('continue').addEventListener('click',()=>{UI.win.style.display='none';winDismissed=true;resetInput();});
window.addEventListener('blur',()=>{cameraPointer=null;resetInput();endRun();});

/* Ten painted cloud banks: twenty triangles instead of overlapping spheres. */
const cloudCanvas=document.createElement('canvas');
cloudCanvas.width=512;cloudCanvas.height=128;
{
 const g=cloudCanvas.getContext('2d'),fade=g.createLinearGradient(0,25,0,108);
 fade.addColorStop(0,'#fff9e8');fade.addColorStop(.58,'#e4dfdc');fade.addColorStop(1,'#aaaebc88');
 g.fillStyle=fade;g.beginPath();g.moveTo(12,78);
 g.bezierCurveTo(48,72,78,72,106,63);g.bezierCurveTo(135,60,147,43,195,46);
 g.bezierCurveTo(221,23,258,28,286,45);g.bezierCurveTo(338,39,365,55,391,62);
 g.bezierCurveTo(435,65,462,69,500,79);g.bezierCurveTo(421,88,352,85,300,91);
 g.bezierCurveTo(206,90,129,94,12,78);
 g.closePath();g.fill();
 g.globalAlpha=.55;g.beginPath();g.ellipse(256,107,166,4,0,0,Math.PI*2);g.fill();
}
const cloudTexture=new T.CanvasTexture(cloudCanvas);cloudTexture.encoding=T.sRGBEncoding;
const cloudMat=new T.MeshBasicMaterial({map:cloudTexture,transparent:true,depthWrite:false,side:T.DoubleSide,fog:false,toneMapped:false});
const clouds=new T.InstancedMesh(new T.PlaneGeometry(1,1),cloudMat,10);
{
 const m=new T.Matrix4(),q=new T.Quaternion(),v=new T.Vector3(),s=new T.Vector3();
 for(let i=0;i<10;i++){
  const a=i*Math.PI/5+.16;
  v.set(Math.sin(a)*210,42+(i%3)*7,Math.cos(a)*210);
  q.setFromAxisAngle(new T.Vector3(0,1,0),a+Math.PI);
  s.set(56+(i%3)*12,8+(i%2)*2,1);m.compose(v,q,s);clouds.setMatrixAt(i,m);
 }scene.add(clouds);
}
const skyDay=new T.Color(0x58afd1),skyNight=new T.Color(0x0b1931),skyDusk=new T.Color(0x8fa9cc);
const fogDay=new T.Color(0xe5e4c7),fogNight=new T.Color(0x233d56),fogDusk=new T.Color(0xffc18c);
const seaDay=new T.Color(0x127e82),seaDusk=new T.Color(0x287d79);
const sunWarm=new T.Color(0xffbc7e);
const tmpColor=new T.Color();
function updateCamera(dt,snap=false){
 const k=snap?1:1-Math.exp(-10*dt);
 camYaw=snap?camYawTarget:angle(camYaw,camYawTarget,16,dt);
 camPitch=snap?camPitchTarget:damp(camPitch,camPitchTarget,14,dt);
 camDist=snap?camDistTarget:damp(camDist,camDistTarget,8,dt);
 const fov=shotHeld?56:57+clamp(S.speed/14,0,1)*4;
 const shoulder=S.mode==='foot'?(shotHeld?camDist*Math.tan(fov*Math.PI/360)*camera.aspect/3:1.05):0;
 look.set(S.x-Math.cos(camYaw)*shoulder,S.y+(shotHeld?4.1:2.9),S.z+Math.sin(camYaw)*shoulder);focus.lerp(look,k);
 const horizontal=Math.cos(camPitch)*camDist;
 const x=focus.x-Math.sin(camYaw)*horizontal,z=focus.z-Math.cos(camYaw)*horizontal;
 const y=Math.max(focus.y+Math.sin(camPitch)*camDist,heightAt(x,z)+1.8);
 camera.position.set(x,y,z);camera.lookAt(focus);camera.updateMatrixWorld();
 const next=snap?fov:damp(camera.fov,fov,4,dt);
 if(Math.abs(next-camera.fov)>.015){camera.fov=next;camera.updateProjectionMatrix();}
}
function respawn(){
 const safe=sm8SafePoint(checkpoint.x,checkpoint.z)||
  {x:byId('port').x,z:byId('port').z+4};
 checkpoint.x=safe.x;checkpoint.z=safe.z;
 S.hearts=5;S.mode='foot';S.x=checkpoint.x;S.z=checkpoint.z;S.y=groundY(S.x,S.z);
 S.vx=S.vz=S.vy=S.speed=0;S.hurtCool=4;
 for(const w of wisps){w.stun=2;w.x=w.hx;w.z=w.hz;}
 resetInput();updateCamera(0,true);planRoute();toast('Pulih di checkpoint terakhir. Lanjutkan mengikuti jejak emas.');
}
function simulate(dt){
 if(sm8Tut.active||!Number.isFinite(dt)||dt<=0)return;
 const q=S.quest,c=S.coins,s=S.shells,l=S.lamps;
 sm2SimulateFrame(dt);
 sm2GuideLeft=Math.max(0,sm2GuideLeft-dt);
 sm2UpdateGuide();
 if(S.quest!==q||S.coins!==c||S.shells!==s||S.lamps!==l)
  sm2SaveProgress();
}
function sm2SimulateFrame(dt){
 elapsed+=dt;S.played+=dt;if(!sm2Shot)S.time=(S.time+dt/420)%1;
 actionCool=Math.max(0,actionCool-dt);S.hurtCool=Math.max(0,S.hurtCool-dt);
 S.swing=Math.max(0,S.swing-dt);
 let ix=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+joyX+control.right;
 let iz=(keys.KeyS||keys.ArrowDown?1:0)-(keys.KeyW||keys.ArrowUp?1:0)+joyY-control.forward;
 let amount=Math.hypot(ix,iz);
 if(amount<=.08){ix=iz=amount=0;}
 else{const sm9Raw=amount;amount=clamp((sm9Raw-.08)/.92,0,1);ix*=amount/sm9Raw;iz*=amount/sm9Raw;}
 const sm9Boost=(keys.ShiftLeft||keys.ShiftRight||keys.TouchRun||control.run)?1:
  clamp((Math.hypot(joyX,joyY)-.65)/.35,0,1);
 const run=sm9Boost>.5;
 const maxSpeed=S.mode==='boat'?13:S.mode==='cart'?14:6.5+5*sm9Boost;
 S.running=run&&amount>0&&S.mode==='foot';S.targetSpeed=maxSpeed*amount;
 const sin=Math.sin(camYaw),cos=Math.cos(camYaw);
 const tx=(-ix*cos-iz*sin)*maxSpeed,tz=(ix*sin-iz*cos)*maxSpeed;
 const rate=S.mode==='foot'?(!amount||S.vx*tx+S.vz*tz<0?20:run?12:14):(amount?6:9);
 S.vx=damp(S.vx,tx,rate,dt);S.vz=damp(S.vz,tz,rate,dt);
 const oldX=S.x,oldZ=S.z;
 if(S.mode==='boat'){
  const nx=S.x+S.vx*dt,nz=S.z+S.vz*dt;
  if(freeAt(nx,nz)){S.x=nx;S.z=nz;}
  else{
   if(freeAt(nx,S.z))S.x=nx;else S.vx=0;
   if(freeAt(S.x,nz))S.z=nz;else S.vz=0;
  }
 }else{
  const p=sm8Move(S.x,S.z,S.vx*dt,S.vz*dt,S.mode==='cart'?sm8CartPad:.38);
  S.x=p.x;S.z=p.z;
  S.vx=(S.x-oldX)/dt;S.vz=(S.z-oldZ)/dt;
 }
 S.speed=Math.hypot(S.x-oldX,S.z-oldZ)/dt;
 if(S.speed>.08)S.heading=angle(S.heading,Math.atan2(S.x-oldX,S.z-oldZ),S.mode==='foot'?18:9,dt);
 const gy=S.mode==='boat'?.18:groundY(S.x,S.z);
 if(S.mode==='foot'){
  S.vy-=24*dt;S.y+=S.vy*dt;
  if(S.y<=gy){S.y=gy;S.vy=0;}
 }else{S.vy=0;S.y=damp(S.y,gy+(S.mode==='cart'?.75:.92),14,dt);}
 if(S.mode==='cart'){cartState.x=S.x;cartState.z=S.z;cartState.heading=S.heading;}
 if(S.mode==='boat'){boatState.x=S.x;boatState.z=S.z;boatState.heading=S.heading;}
 cart.position.set(cartState.x,groundY(cartState.x,cartState.z),cartState.z);
 cart.rotation.y=cartState.heading;
 cart.rotation.z=damp(cart.rotation.z,S.mode==='cart'?Math.sin(elapsed*7)*Math.min(.015,S.speed*.002):0,10,dt);
 cart.visible=dist2(S.x,S.z,cartState.x,cartState.z)<85;
 if(cart.visible)A.poseCow(cart,S.mode==='cart'&&S.speed>.2?'pull':'idle',elapsed,dt,S.mode==='cart'?S.speed:0);
 boat.position.set(boatState.x,.16+Math.sin(elapsed*1.4)*.045,boatState.z);
 boat.rotation.set(Math.sin(elapsed*1.1)*.012,boatState.heading,Math.sin(elapsed*.9)*.025);
 boat.visible=dist2(S.x,S.z,boatState.x,boatState.z)<95;
 hero.position.set(S.x,S.y,S.z);
 footShade.visible=S.mode==='foot';
 if(footShade.visible){
  const lift=Math.max(0,S.y-gy),d=.25+lift*.45,x=S.x+shadeDir.x*d,z=S.z+shadeDir.z*d;
  footShade.position.set(x,groundY(x,z)+.17,z);
  footShade.scale.set(1+lift*.10,1,(1+lift*.10)*1.45);
  footShade.material.opacity=.78/(1+lift*.5);
 }
 if(S.mode==='cart'){hero.position.x-=Math.sin(S.heading)*.55;hero.position.z-=Math.cos(S.heading)*.55;}
 hero.rotation.y=S.heading;
 let pose=S.swing>0?'lantern':S.mode==='cart'?'ride':S.mode==='boat'?'idle':
  S.y>gy+.12?'jump':S.speed>9?'run':S.speed>.2?'walk':'idle';
 A.poseHero(hero,pose,elapsed,dt,S.speed);
 const td=dist2(S.x,S.z,tomas.position.x,tomas.position.z);
 tomas.visible=td<70;pip.visible=dist2(S.x,S.z,pip.position.x,pip.position.z)<70;
 if(tomas.visible){
  sm8MoveNPC(sm8NPC[0],homeT.x+Math.sin(elapsed*.2)*.55,
   homeT.z+Math.cos(elapsed*.2)*.55,dt);
  const x=tomas.position.x,z=tomas.position.z;
  tomas.rotation.y=angle(tomas.rotation.y,
   td<8?Math.atan2(S.x-x,S.z-z):elapsed*.2+Math.PI/2,5,dt);
  A.poseTomas(tomas,td<8?'cast':'idle',elapsed,dt,.1);
 }
 if(pip.visible){
  sm8MoveNPC(sm8NPC[1],homeP.x+Math.sin(elapsed*.34)*1.2,
   homeP.z+Math.cos(elapsed*.34)*1.2,dt);
  pip.rotation.y=angle(pip.rotation.y,elapsed*.34+Math.PI/2,5,dt);
  A.posePip(pip,'walk',elapsed,dt,.65);
 }
 for(const w of wisps){
  const d=dist2(S.x,S.z,w.x,w.z);w.o.visible=d<65;
  w.cool=Math.max(0,w.cool-dt);w.stun=Math.max(0,w.stun-dt);
  if(!w.o.visible)continue;
  const chase=d<15&&S.mode!=='boat'&&!S.won&&dist2(S.x,S.z,w.hx,w.hz)<23;
  const targetX=chase?S.x:w.hx+Math.sin(elapsed*.3+w.ph)*2.5;
  const targetZ=chase?S.z:w.hz+Math.cos(elapsed*.3+w.ph)*2.5;
  const dx=targetX-w.x,dz=targetZ-w.z,len=Math.hypot(dx,dz);
  const sp=w.stun>0?0:Math.min(chase?3.5:1.2,len*2);
  if(len>.01){
   const x=w.x+dx/len*sp*dt,z=w.z+dz/len*sp*dt;
   if(sm8Land(x,z)){w.x=x;w.z=z;}
   w.heading=angle(w.heading,Math.atan2(dx,dz),7,dt);
  }
  w.y=damp(w.y,Math.max(groundY(w.x,w.z),.05),15,dt);
  w.o.position.set(w.x,w.y,w.z);w.o.rotation.y=w.heading;
  w.o.rotation.z=damp(w.o.rotation.z,w.stun>0?.22:0,8,dt);
  A.poseWisp(w.o,w.stun>0?'idle':chase?'attack':'walk',elapsed+w.ph,dt,sp);
  if(chase&&d<1.7&&w.stun<=0&&w.cool<=0&&S.hurtCool<=0){
   S.hearts--;S.hurtCool=1.6;w.cool=2.5;chime('hurt');
   if(S.hearts<=0){respawn();break;}else toast('Wisp mendekat · F / Lentera untuk mengusir');
  }
 }
 for(const c of coins)if(!c.got){
  const d=dist2(S.x,S.z,c.x,c.z);c.o.visible=d<55;
  if(c.o.visible){c.o.rotation.y+=dt*1.8;c.o.position.y=c.base+Math.sin(elapsed*2+c.ph)*.16;}
  if(d<1.7){c.got=true;c.o.visible=false;S.coins+=10;chime('coin');}
 }
 for(const c of shells)if(!c.got){
  const d=dist2(S.x,S.z,c.x,c.z);c.o.visible=d<55;
  if(c.o.visible)c.o.rotation.y+=dt*.7;
  if(d<1.8){c.got=true;c.o.visible=false;S.shells++;S.coins+=5;chime('coin');}
 }
 for(const l of lanterns)l.o.visible=dist2(S.x,S.z,l.x,l.z)<65;
 if(dist2(S.x,S.z,spring.x,spring.z)<4.6&&S.hearts<5){S.hearts=5;toast('Mata air memulihkan hati.');}
 if(S.dialog>0){S.dialog-=dt;if(S.dialog<=0)UI.dialog.style.display='none';}
 if(toastLeft>0){toastLeft-=dt;if(toastLeft<=0)UI.toast.style.display='none';}
 if(S.won&&!winDismissed&&!winShown){
  winAge+=dt;if(winAge>1.8){winShown=true;UI.win.style.display='block';resetInput();}
 }
 const day=clamp(Math.sin((S.time-.25)*Math.PI*2)*1.35+.45,0,1);
 const warmth=Math.exp(-(((S.time-.68)/.085)**2))+Math.exp(-(((S.time-.29)/.055)**2));
 const dusk=clamp(warmth*.62,0,.72);
 tmpColor.copy(skyNight).lerp(skyDay,day).lerp(skyDusk,dusk);
 scene.background.copy(tmpColor);
 skyUniforms.zenith.value.copy(tmpColor);
 scene.fog.color.copy(fogNight).lerp(fogDay,day).lerp(fogDusk,dusk);
 skyUniforms.horizon.value.copy(scene.fog.color);skyUniforms.clock.value=elapsed;
 skyUniforms.sunAmount.value=day*(.60+dusk*.55);
 seaUniforms.nearColor.value.set(0x112c46).lerp(seaDay,day).lerp(seaDusk,dusk);
 seaUniforms.farColor.value.copy(skyUniforms.horizon.value).multiplyScalar(.72);
 seaUniforms.clock.value=elapsed;seaUniforms.day.value=day;
 hemi.intensity=.44+day*.28;sun.intensity=.12+day*2.05;moonLight.intensity=(1-day)*.55;
 sun.color.set(0xffe8bd).lerp(sunWarm,dusk);
 sun.position.set(S.x+62,24,S.z-12);sun.target.position.set(S.x,0,S.z);
 fillLight.position.set(S.x-32,22,S.z+26);fillLight.target.position.set(S.x,0,S.z);
 fillLight.intensity=.28+day*.38;
 moonLight.position.set(S.x+30,60,S.z-40);
 moonMesh.position.set(S.x+10,60,S.z-180);
 moonMesh.visible=day<.92;
 stars.position.set(S.x,0,S.z);stars.material.opacity=(1-day)*.95;
 clouds.position.set(S.x+Math.sin(elapsed*.007)*12,0,S.z);
 cloudMat.color.set(0xe4ecdf).lerp(fogDusk,dusk*.65).lerp(skyNight,(1-day)*.72).convertSRGBToLinear();
 cloudMat.opacity=.30+day*.50;
 water.position.y=.02+Math.sin(elapsed*.7)*.018;
 A.setWind(elapsed);
 polish.step(dt,day);
 for(const rotor of sails)rotor.rotation.z+=dt*.38;
 const labelTarget=questTarget();
 for(const lb of labels){
  const d=dist2(S.x,S.z,lb.position.x,lb.position.z);
  const active=!!labelTarget&&lb.userData.landmark===labelTarget.id,limit=active?80:42;
  lb.visible=d>12&&d<limit;
  if(lb.visible){lb.material.opacity=clamp((d-12)/7,0,1)*clamp((limit-d)/14,0,1)*(active?.96:.55);
   lb.material.color.set(active?0xffdf9a:0xf4f7eb);}
 }
 targetRing.scale.setScalar(1+Math.sin(elapsed*2)*.06);
 updateCamera(dt);
 navTick-=dt;if(navTick<=0){navTick=.25;updateRoute();}
 hudTick-=dt;if(hudTick<=0){hudTick=.15;updateHUD();}
 mapTick-=dt;if(mapTick<=0){mapTick=.2;drawMap($('minimap'),false);}
}

/* RAF timing never reads or resets a simulation clock. */
const smPerfShot=new URLSearchParams(location.search).has('shot');
const frameTimes=new Float32Array(smPerfShot?180:30);
let sampleCount=0,sampleHead=0,frameSum=0,lastTime=0,accumulator=0,frameCount=0;
let qualityTime=0,fastTime=0,pixelRatio=1,shotFrames=0;
const FIXED=1/60;
function maxRatio(){
 if(smPerfShot)
  return Math.max(.65,Math.min(devicePixelRatio||1,1.35,Math.sqrt(1600000/(innerWidth*innerHeight))));
 return Math.min(devicePixelRatio||1,1,
  Math.sqrt(900000/Math.max(1,innerWidth*innerHeight)));
}
function smPerfMinRatio(){
 return smPerfShot ? .65 : Math.min(.45,maxRatio());
}
function setRatio(v){
 pixelRatio=clamp(v,smPerfMinRatio(),maxRatio());renderer.setPixelRatio(pixelRatio);resize();
}
setRatio(Math.min(1,maxRatio()));
addEventListener('resize',()=>setRatio(Math.min(pixelRatio,maxRatio())));
function recordFrame(ms){
 if(sampleCount===frameTimes.length)frameSum-=frameTimes[sampleHead];else sampleCount++;
 frameTimes[sampleHead]=ms;frameSum+=ms;sampleHead=(sampleHead+1)%frameTimes.length;
}
function fpsValue(){return sampleCount?1000/(frameSum/sampleCount):0;}
function render(){updateContacts();actorBatch();renderer.render(scene,camera);}
function frame(now){
 const dt=lastTime?Math.max(0,(now-lastTime)/1000):FIXED;lastTime=now;
 if(document.hidden){accumulator=0;requestAnimationFrame(frame);return;}
 if(dt>0&&dt<2)recordFrame(dt*1000);
 if(!paused&&!bigMap&&!shotHeld){
  accumulator+=Math.min(dt,.25);
  let steps=0;
  while(accumulator>=FIXED&&steps++<15){simulate(FIXED);accumulator-=FIXED;}
 }else accumulator=0;
 musicTick(now);render();frameCount++;
 qualityTime+=dt;
 if(!shotHeld&&qualityTime>=(smPerfShot?2:.75)&&sampleCount>(smPerfShot?45:5)){
  const fps=fpsValue();
  const floor=smPerfShot ? .66 : smPerfMinRatio()+.01;
  if(fps<49&&pixelRatio>floor){setRatio(pixelRatio-(smPerfShot?.10:.15));fastTime=0;}
  else if(fps>57){fastTime+=qualityTime;if(fastTime>=8){setRatio(pixelRatio+.05);fastTime=0;}}
  else fastTime=0;
  qualityTime=0;
 }
 if(shotHeld&&++shotFrames>=8)window.__SHOT_DONE=true;
 requestAnimationFrame(frame);
}
document.addEventListener('visibilitychange',()=>{
 lastTime=0;accumulator=0;cameraPointer=null;endRun();resetInput();
 if(AU.ctx&&document.hidden)AU.ctx.suspend();
});

/* Test API: movement axes are right/forward relative to the visible camera.
   moveFor(right, forward, seconds, run) pauses RAF simulation, then advances
   exactly 60 simulation ticks/second. Call resume() for real FPS measurement. */
function snapshot(){
 const t=questTarget();
 return {x:S.x,y:S.y,z:S.z,heading:S.heading,speed:S.speed,vx:S.vx,vz:S.vz,
  running:!!S.running,targetSpeed:S.targetSpeed||0,
  mode:S.mode,quest:S.quest,stage:Math.min(7,S.quest+1),won:S.won,hearts:S.hearts,
  target:t?{id:t.id,name:t.name,x:destination.x,z:destination.z}:null,
  cameraYaw:camYaw,forward:{x:Math.sin(camYaw),z:Math.cos(camYaw)},
  right:{x:-Math.cos(camYaw),z:Math.sin(camYaw)},fps:fpsValue(),paused,bigMap,
  played:S.played,time:S.time,tutorialActive:sm8Tut.active};
}
const API={
 version:'saltmara-v8',
 tutorial:{
  get state(){return sm8TutorialState();},
  next:sm8NextTutorial,skip:sm8SkipTutorial,open:sm8OpenTutorial
 },
 get colliders(){
  return sm8All().map(c=>({
   id:c.id,kind:c.kind,x:c.x,z:c.z,r:c.r,dynamic:!!c.dynamic
  }));
 },
 get collisionPadding(){return {foot:.38,cart:sm8CartPad};},
 canStand(x,z,mode='foot'){
  if(!Number.isFinite(x)||!Number.isFinite(z))return false;
  if(mode==='boat')return Math.hypot(x/110,z/83)<1&&heightAt(x,z)<.58;
  if(mode!=='foot'&&mode!=='cart')return false;
  return freeFoot(x,z,mode==='cart'?sm8CartPad:.38);
 },
 get exploration(){return {...polish.state(),shells:S.shells,lanterns:S.lamps};},
 get state(){return snapshot();},get player(){return snapshot();},
 get heading(){return S.heading;},get quest(){return S.quest;},
 get won(){return S.won;},get fps(){return fpsValue();},
 get route(){
  const out=[];
  for(let i=pathIndex;i<pathCount;i++)out.push({x:cellX(path[i]),z:cellZ(path[i])});
  return out;
 },
 get performance(){
  const sorted=Array.from(frameTimes.subarray(0,sampleCount)).sort((a,b)=>a-b);
  return {fps:fpsValue(),meanMs:sampleCount?frameSum/sampleCount:0,
   p95Ms:sorted.length?sorted[Math.floor((sorted.length-1)*.95)]:0,
   pixelRatio,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,
   drawBudget:200,triangleBudget:90000,
   withinBudget:renderer.info.render.calls<200&&renderer.info.render.triangles<90000,
   frames:frameCount,shadows:renderer.shadowMap.enabled};
 },
 get navigation(){return {reachable:routeReachable,errors:navigationErrors.slice()};},
 pause(){if(sm8Tut.active)return snapshot();paused=true;accumulator=0;resetInput();return snapshot();},
 resume(){if(sm8Tut.active)return snapshot();releaseShot();paused=false;window.__SHOT_DONE=false;document.body.classList.remove('shot');$('shotlabel').hidden=true;
  toggleMap(false);lastTime=0;accumulator=0;qualityTime=0;resetInput();return snapshot();},
 input(right=0,forward=0,run=false){
  if(sm8Tut.active)return snapshot();
  control.right=clamp(Number(right)||0,-1,1);control.forward=clamp(Number(forward)||0,-1,1);
  control.run=!!run;
 },
 key(code,down=true){if(!sm8Tut.active)keys[code]=!!down;},
 look(dx=0,dy=0){rotateLook(dx,dy);},
 setCamera(yaw,pitch=.40,distance=15.5){
  if(sm8Tut.active)return snapshot();
  if(!Number.isFinite(yaw))throw new Error('yaw harus angka radian.');
  camYawTarget=yaw;camPitchTarget=clamp(pitch,.15,1.02);camDistTarget=clamp(distance,9,24);
  updateCamera(0,true);drawMap($('minimap'),false);render();return snapshot();
 },
 teleport(x,z,mode='foot'){
  if(sm8Tut.active)return snapshot();
  if(!Number.isFinite(x)||!Number.isFinite(z))throw new Error('Koordinat harus angka.');
  if(!['foot','cart','boat'].includes(mode))throw new Error('Mode: foot, cart, boat.');
  if(mode==='boat'?heightAt(x,z)>=.58:!freeFoot(x,z,mode==='cart'?sm8CartPad:.38))
   throw new Error('Lokasi tidak dapat dilalui dalam mode '+mode);
  S.x=x;S.z=z;S.mode=mode;S.vx=S.vz=S.vy=S.speed=0;
  S.y=mode==='boat'?1.1:groundY(x,z)+(mode==='cart'?.75:0);
  if(mode==='cart'){cartState.x=x;cartState.z=z;}
  if(mode==='boat'){boatState.x=x;boatState.z=z;}
  resetInput();planRoute();updateCamera(0,true);updateHUD();return snapshot();
 },
 step(seconds=1/60){
  if(sm8Tut.active||bigMap)return snapshot();
  if(!Number.isFinite(seconds)||seconds<0||seconds>30)throw new Error('Durasi tes harus 0–30 detik.');
  paused=true;
  const n=Math.round(seconds/FIXED);
  for(let i=0;i<n;i++)simulate(FIXED);
  render();return snapshot();
 },
 moveFor(right,forward,seconds=1,run=false){
  if(sm8Tut.active||bigMap)return snapshot();
  paused=true;resetInput();this.input(right,forward,run);
  const state=this.step(seconds);this.input(0,0,false);return state;
 },
 interact,jump,swing:swingLantern,map:toggleMap,
 target(){return snapshot().target;},
 heightAt:groundY,
 capture(){render();return renderer.domElement.toDataURL('image/png');}
};
window.__saltmara=API;
window.__GAME=API;
const params=new URLSearchParams(location.search),shot=params.get('shot');
let shotHeld=!!shot,shotRestore=null;
function releaseShot(){
 if(!shotHeld)return;
 if(shotRestore){
  const {w,x,z,y,heading,visible}=shotRestore;
  Object.assign(w,{x,z,y,heading});w.o.position.set(x,y,z);
  w.o.rotation.set(0,heading,0);w.o.visible=visible;shotRestore=null;
 }
 shotHeld=false;window.__SHOT_DONE=false;lastTime=0;accumulator=0;qualityTime=0;
 document.body.classList.remove('shot');$('shotlabel').hidden=true;
}
if(shot){
 document.body.classList.add('shot');
 const captions={'1':'01 / BALKON LONCENG','2':'02 / KEBUN LANGIT','3':'03 / ATLAS SALTMARA','4':'04 / MALAM LENTERA'};
 $('shotlabel').hidden=false;$('shotlabel').textContent=captions[shot]||captions['1'];
 const presets={
  '1':[42,24,1.68,-.09,13.4,.685,5],
  '2':[-29,15,-2.84,.02,12.2,.665,1],
  '3':[-45,-17,1.30,.35,15,.63,2],
  '4':[-18,46,2.96,.04,11.5,.86,0]
 };
 const p=presets[shot]||presets['1'];
 if(shot==='1'){p[3]=.12;p[4]=21;p[5]=.78;}
 S.x=p[0];S.z=p[1];S.y=groundY(S.x,S.z);camYawTarget=p[2];camPitchTarget=p[3];
 camDistTarget=p[4];S.time=.65;S.quest=p[6];
 S.heading=camYawTarget+Math.PI-.35;
 checkpoint.x=S.x;checkpoint.z=S.z;setRatio(maxRatio());
 addEventListener('keydown',releaseShot,{capture:true});
 addEventListener('pointerdown',releaseShot,{capture:true});
 addEventListener('wheel',releaseShot,{passive:true});
}
if(params.has('paused'))paused=true;
planRoute();simulate(FIXED);updateCamera(0,true);updateHUD();drawMap($('minimap'),false);
if(shotHeld){
 UI.toast.style.display='none';UI.dialog.style.display='none';
 const guard=shot==='2'||shot==='4';
 hero.rotation.y=S.heading=camYaw+Math.PI+(guard?.48:-.42);
 A.poseHero(hero,guard?'ward':'dash',1.2,1,11);
 if(shot==='2'){
  const w=wisps[4];
  shotRestore={w,x:w.x,z:w.z,y:w.y,heading:w.heading,visible:w.o.visible};
  w.x=S.x-Math.cos(camYaw)*4.0+Math.sin(camYaw);
  w.z=S.z+Math.sin(camYaw)*4.0+Math.cos(camYaw);
  w.y=groundY(w.x,w.z);w.heading=camYaw+Math.PI-.20;
  w.o.position.set(w.x,w.y,w.z);w.o.rotation.set(0,w.heading,0);
  w.o.visible=true;A.poseWisp(w.o,'attack',1.2,1,2.5);
 }
 if(shot==='3')toggleMap(true);
}
sm8InitTutorial();
if(navigationErrors.length){
 console.error('Rute tidak terhubung:',navigationErrors);
 toast('Pemeriksaan rute gagal: '+navigationErrors.join(', '));
}
window.__READY=true;
render();requestAnimationFrame(frame);

/* Physical side discoveries and inexpensive shared scenery; shots use the same world. */
function buildMoonCoast(){
 const sites=[
  {id:'bells',name:'Balkon Lonceng',x:42,z:24,text:'Halo terbelah menuntun kapal pulang. Celahnya selalu menyisakan ruang bagi bulan berikutnya.'},
  {id:'gardens',name:'Kebun Langit',x:-29,z:15,text:'Petani Sari menanam padi mengikuti pantulan bulan. Setiap petak menyimpan langit kecil.'},
  {id:'cove',name:'Teluk Kaca',x:-66,z:23,text:'Kerang di teluk ini memantulkan warna lentera. Dengarkan ombak sebelum kembali ke jalan.'},
  {id:'echo',name:'Ruang Gema',x:-45,z:-17,text:'Gerbang tua kehilangan loncengnya, tetapi angin masih mengingat lagu para pelaut.'},
  {id:'spring',name:'Mata Air Bulan',x:20,z:-4,text:'Air hangat memulihkan hati. Para kurir berhenti di sini untuk membaca bintang.'},
  {id:'kala',name:'Bibir Kala',x:27,z:-27,text:'Batu Kala menghitam, rumputnya kembali tumbuh. Pulau ini selalu memulai musim baru.'}
 ];
 const add=(o,x,z,s=1,a=0)=>place(o,x,z,s,a,false);
 const random=rng(271226);
 add(sm8Solid(A.buildMoonGate(),'gate'),-9,32,1,0);
 for(const x of [-15,-3]){
  add(sm8Solid(A.buildLampPost(),'lamp'),x,35,.9,0);
  add(A.buildRock(),x+Math.sign(x+9)*1.4,37,.65,.4);
  add(A.buildGrass(),x,37,1.15,0);
 }
 add(sm8Solid(A.buildMoonGate(),'gate'),-35,1,.75,-.15);
 add(sm8Solid(A.buildMoonGate(),'gate'),-46,-24,.8,.5);
 add(A.buildBunting(17),-9,39,1,.12);
 add(A.buildBunting(15),-32,3,1,-.12);
 for(let i=0;i<4;i++)add(A.buildGarden(),-45+i*5,7-i*1.1);
 for(let i=0;i<4;i++)add(A.buildFence(),-43+i*6,-5);
 for(let i=0;i<7;i++)add(sm8Solid(A.buildLampPost(),'lamp'),-20+i*3.5,43+(i%2)*2);
 scatter(A.buildGrass,1100,.9,(x,z,h)=>h>.55&&dist2(x,z,31,-34)>18,false);
 scatter(A.buildFlowers,760,.85,(x,z,h)=>h>.65&&z>-18&&dist2(x,z,31,-34)>22&&
  (dist2(x,z,42,24)<12||dist2(x,z,-29,15)<14||nearRoad(x,z,7)),false);
 for(const d of sites){d.found=false;add(A.buildSurveyPost(),d.x+1.7,d.z,1,.2);}
 const stampGeo=new T.RingGeometry(1.22,1.43,24).rotateX(-Math.PI/2);
 const stampMat=new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide,toneMapped:false,transparent:true,opacity:.8,depthWrite:false});
 const stamps=new T.InstancedMesh(stampGeo,stampMat,sites.length);
 const matrix=new T.Matrix4(),rotation=new T.Quaternion(),position=new T.Vector3(),scale=new T.Vector3(),euler=new T.Euler();
 const foundColor=new T.Color(0xffd16f),unknownColor=new T.Color(0x82e3d4);
 sites.forEach((d,i)=>{matrix.makeTranslation(d.x,heightAt(d.x,d.z)+.13,d.z);stamps.setMatrixAt(i,matrix);stamps.setColorAt(i,unknownColor);});
 scene.add(stamps);
 for(let i=0;i<3;i++)add(A.buildLanternLine(25),-9,34+i*6);
 const bloom=add(A.buildMoonTree(),8,-3.5);bloom.visible=false;
 const birdGeo=new T.BufferGeometry();
 birdGeo.setAttribute('position',new T.Float32BufferAttribute([-.9,0,0,-.25,.3,-.1,0,0,.2,0,0,.2,.25,.3,-.1,.9,0,0],3));
 const birds=new T.InstancedMesh(birdGeo,new T.MeshBasicMaterial({color:0x17414d,side:T.DoubleSide,toneMapped:false}),12);
 birds.instanceMatrix.setUsage(T.DynamicDrawUsage);birds.frustumCulled=false;scene.add(birds);
 const puffCanvas=document.createElement('canvas');puffCanvas.width=puffCanvas.height=64;
 {
  const g=puffCanvas.getContext('2d'),fade=g.createRadialGradient(32,32,0,32,32,32);
  fade.addColorStop(0,'#fff');fade.addColorStop(.3,'rgba(255,255,255,.45)');fade.addColorStop(1,'rgba(255,255,255,0)');
  g.fillStyle=fade;g.fillRect(0,0,64,64);
 }
 const puffTexture=new T.CanvasTexture(puffCanvas);
 const smokePos=new Float32Array(chimneys.length*4*3),smokeGeo=new T.BufferGeometry();
 smokeGeo.setAttribute('position',new T.BufferAttribute(smokePos,3).setUsage(T.DynamicDrawUsage));
 const smoke=new T.Points(smokeGeo,new T.PointsMaterial({
  map:puffTexture,color:0xf4c9a2,size:1.35,transparent:true,opacity:.23,depthWrite:false
 }));
 smoke.frustumCulled=false;scene.add(smoke);
 const moteCenters=[[-9,39],[8,-9],[-59,-6],[42,24],[-29,15]];
 const moteCount=120,motesBase=new Float32Array(moteCount*3),motesPos=new Float32Array(moteCount*3);
 for(let i=0;i<moteCount;i++){
  const center=moteCenters[i%moteCenters.length];
  motesBase[i*3]=center[0]+(random()-.5)*26;
  motesBase[i*3+2]=center[1]+(random()-.5)*26;
  motesBase[i*3+1]=heightAt(motesBase[i*3],motesBase[i*3+2])+.65+random()*4.2;
 }
 const motesGeo=new T.BufferGeometry();
 motesGeo.setAttribute('position',new T.BufferAttribute(motesPos,3).setUsage(T.DynamicDrawUsage));
 const motes=new T.Points(motesGeo,new T.PointsMaterial({map:puffTexture,color:0xffcc70,size:.20,transparent:true,opacity:.7,depthWrite:false,toneMapped:false}));
 motes.frustumCulled=false;scene.add(motes);
 const glints=[];
 for(let i=0;i<900&&glints.length<360;i++){
  const x=-110+random()*220,z=-80+random()*160;
  if(heightAt(x,z)<-.15)glints.push(x,.13,z);
 }
 const sparkleGeo=new T.BufferGeometry();
 sparkleGeo.setAttribute('position',new T.Float32BufferAttribute(glints,3));
 const sparkles=new T.Points(sparkleGeo,new T.PointsMaterial({map:puffTexture,color:0xffe6b1,size:.42,transparent:true,opacity:.65,depthWrite:false,toneMapped:false}));
 scene.add(sparkles);
 let clock=0,lastFind='';
 function nearby(){return sites.find(d=>dist2(S.x,S.z,d.x,d.z)<3.4)||null;}
 function state(){return {found:sites.filter(d=>d.found).length,total:sites.length,ids:sites.filter(d=>d.found).map(d=>d.id)};}
 return{
  roots:[bloom],
  state,nearby,
  read(){const d=nearby();if(!d)return false;say(d.name,d.text);return true;},
  step(dt,day){
   clock+=dt;
   for(let i=0;i<birds.count;i++){
    const coast=i<6,cx=coast?56:-27,cz=coast?27:2;
    const a=clock*.12+i*2.399,r=(coast?7:10)+(i%3)*3;
    position.set(cx+Math.cos(a)*r,(coast?20:16)+(i%3)*1.7+Math.sin(a*2),cz+Math.sin(a)*r*.65);
    rotation.setFromEuler(euler.set(0,-a,0));
    scale.set(1,.35+Math.abs(Math.sin(clock*5+i))*.95,1);
    matrix.compose(position,rotation,scale);birds.setMatrixAt(i,matrix);
   }
   birds.instanceMatrix.needsUpdate=true;
   birds.material.color.set(day>.35?0x17414d:0xf4d9ae);
   for(let i=0;i<chimneys.length*4;i++){
    const j=i*3,c=chimneys[Math.floor(i/4)],p=(clock*.14+i*.25)%1;
    smokePos[j]=c[0]+p*2.1+Math.sin(p*6+i)*.18;
    smokePos[j+1]=c[1]+.15+p*3.9;
    smokePos[j+2]=c[2]+p*.7+Math.cos(p*5+i)*.18;
   }
   smokeGeo.attributes.position.needsUpdate=true;smoke.material.opacity=.14+day*.12;
   for(let i=0;i<moteCount;i++){
    const j=i*3;
    motesPos[j]=motesBase[j]+Math.sin(clock*.4+i)*.5;
    motesPos[j+1]=motesBase[j+1]+Math.sin(clock*.8+i)*.45;
    motesPos[j+2]=motesBase[j+2]+Math.cos(clock*.3+i)*.4;
   }
   motesGeo.attributes.position.needsUpdate=true;motes.material.opacity=.26+(1-day)*.50;
   sparkles.material.opacity=.28+day*.35+Math.sin(clock*2)*.12;
   bloom.visible=S.won;if(S.won)bloom.scale.setScalar(1+Math.sin(clock)*.025);
   sites.forEach((d,i)=>{
    if(d.found||S.mode!=='foot'||dist2(S.x,S.z,d.x,d.z)>=3.1)return;
    d.found=true;lastFind=d.name;S.coins+=15;
    stamps.setColorAt(i,foundColor);stamps.instanceColor.needsUpdate=true;
    const n=state().found;toast(n===sites.length?'Atlas lengkap · enam kisah ditemukan':'Jejak pulau '+n+'/6 · '+d.name+' · +15 koin');chime('coin');
   });
  },
  hud(){
   const info=state(),closest=sites.filter(d=>!d.found).sort((a,b)=>dist2(S.x,S.z,a.x,a.z)-dist2(S.x,S.z,b.x,b.z))[0];
   $('explorecount').textContent=info.found+' / '+info.total+' jejak pulau';
   $('explorenext').textContent=nearby()?'✓ '+nearby().name+' · E baca kisah':closest?'◇ '+closest.name+' · '+Math.round(dist2(S.x,S.z,closest.x,closest.z))+' m':'Atlas lengkap · '+lastFind;
  },
  map(g,scale,ox,oz,big){
   for(let i=0;i<sites.length;i++){
    const d=sites[i],x=ox+d.x*scale,z=oz+d.z*scale;
    if(!big&&dist2(S.x,S.z,d.x,d.z)>42)continue;
    g.save();g.translate(x,z);g.rotate(Math.PI/4);
    g.fillStyle=d.found?'#ffd16f':'#124c58';g.strokeStyle=d.found?'#fff2bc':'#89e5d4';g.lineWidth=2;
    g.fillRect(-4,-4,8,8);g.strokeRect(-4,-4,8,8);g.restore();
    if(big){g.font='bold 10px system-ui';g.textAlign='center';g.fillStyle='#fff1c8';g.fillText(String(i+1),x,z-9);}
   }
  },
  mapFrame(g,W,H){
   const info=state(),target=questTarget();
   g.textAlign='left';g.fillStyle='#092f3bf2';g.fillRect(16,14,W-32,60);
   g.strokeStyle='#ffbc6955';g.strokeRect(16,14,W-32,60);
   g.fillStyle='#ffe3ad';g.font='bold 25px Georgia';g.fillText('SALTMARA / ATLAS PASANG',29,43);
   g.font='11px system-ui';g.fillText('12 tempat · 6 jejak di luar quest · 24 kerang · 8 lentera festival',30,62);
   g.fillStyle='#092f3bf2';g.fillRect(16,H-105,W-32,92);
   g.fillStyle='#ffd16f';g.font='bold 13px system-ui';
   g.fillText(S.won?'7 / 7 · Moonseed mekar':QUESTS[S.quest][1]+' → '+target.name,28,H-83);
   g.font='11px system-ui';
   sites.forEach((d,i)=>{const x=28+(i%3)*(W-56)/3,y=H-62+Math.floor(i/3)*18;
    g.fillStyle=d.found?'#ffd16f':'#b9e8df';g.fillText((d.found?'◆ ':'◇ ')+(i+1)+' · '+d.name,x,y);});
   g.fillStyle='#e4e9d7';g.font='10px system-ui';
   g.fillText('Emas: rute quest · ◇: eksplorasi bebas · '+info.found+'/6 ditemukan · M / Esc: tutup',28,H-23);
  }
 };
}
