import * as THREE from 'three';
import './style.css';

const app=document.getElementById('app');
app.innerHTML=`<canvas id=c></canvas>
<div id=vignette></div>
<header class=hud>
  <div class=brand><i></i><b>HORIZON</b><span>FRENTIER</span></div>
  <div class=status><div><label>CASCO</label><b id=hull>100</b><meter id=hm value=100 max=100></meter></div><div><label>ESCUDO</label><b id=shield>80</b><meter id=sm value=80 max=100></meter></div><div><label>ENERGÍA</label><b id=energy>65</b><meter id=em value=65 max=100></meter></div></div>
  <button id=pause class=icon>Ⅱ</button>
</header>
<aside class=leftpanel><div class=paneltitle>SISTEMA <b>ARES-7</b></div><div class=mission><span>PRINCIPAL</span><b>El último convoy</b><small>Investiga la señal en la estación</small><div><i></i><i></i><i></i><i></i></div></div></aside>
<div id=radar><canvas id=mini width=180 height=180></canvas><span>N</span></div>
<div id=coords><span>SECTOR</span><b>CORONA 4</b></div>
<div id=joystick><div id=knob></div></div>
<div class=rightcontrols><button id=shoot class=fire><span>⌖</span><small>DISPARO</small></button><button id=warp class=ability>↯<small>SALTO</small></button><button id=shieldbtn class=ability>◉<small>ESCUDO</small></button></div>
<button id=hangar class=hangar>▱ HANGAR</button>
<div id=toast></div>
<div id=hangarmodal><div class=modal><button id=close>×</button><h2>HANGAR // DISEÑO 01</h2><div class=builder><div class=grid id=grid></div><div class=shipstats><h3>ACTUALIZACIÓN DE CLASE</h3><p>Cazador ligero</p><div><span>Peso</span><b id=weig>42 t</b></div><div><span>Empuje</span><b id=thrust>86%</b></div><div><span>Capacidad</span><b id=cap>12 t</b></div><button id=apply>GUARDAR DISEÑO</button></div></div></div></div>`;

const canvas=document.getElementById('c');
const scene=new THREE.Scene(); scene.fog=new THREE.FogExp2(0x050913,.012);
const camera=new THREE.PerspectiveCamera(48,innerWidth/innerHeight,.1,2000); camera.position.set(0,25,35);
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'}); renderer.setPixelRatio(Math.min(devicePixelRatio,2)); renderer.setSize(innerWidth,innerHeight); renderer.outputColorSpace=THREE.SRGBColorSpace;
scene.add(new THREE.HemisphereLight(0x6688aa,0x081019,1.7));
const sun=new THREE.DirectionalLight(0xbfdfff,2.2); sun.position.set(-30,50,-20);scene.add(sun);

// starfield
const starsGeo=new THREE.BufferGeometry(), pos=[];
for(let i=0;i<1500;i++){const r=300*Math.pow(Math.random(),.4),a=Math.random()*Math.PI*2,p=Math.acos(2*Math.random()-1);pos.push(r*Math.sin(p)*Math.cos(a),r*Math.cos(p),r*Math.sin(p)*Math.sin(a));}
starsGeo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));scene.add(new THREE.Points(starsGeo,new THREE.PointsMaterial({color:0xb9cff5,size:.22,sizeAttenuation:true,transparent:true,opacity:.85})));
// nebula planes
for(let i=0;i<5;i++){const g=new THREE.SphereGeometry(35+i*5,16,10),m=new THREE.MeshBasicMaterial({color:i%2?0x182a55:0x1b1839,transparent:true,opacity:.035,depthWrite:false,side:THREE.DoubleSide});const n=new THREE.Mesh(g,m);n.position.set((i-2)*28,-10+i*2,-70-i*15);scene.add(n)}

function mat(c,e=0){return new THREE.MeshStandardMaterial({color:c,emissive:e,emissiveIntensity:e?1:0,roughness:.38,metalness:.65})}
// player ship
const ship=new THREE.Group();
const hull=new THREE.Mesh(new THREE.CapsuleGeometry(1.05,4.2,5,10),mat(0x9ba5ad));hull.rotation.x=Math.PI/2;ship.add(hull);
const spine=new THREE.Mesh(new THREE.BoxGeometry(1.15,.25,4.8),mat(0xdde5e8));spine.position.y=.55;ship.add(spine);
for(const x of [-1.4,1.4]){const wing=new THREE.Mesh(new THREE.BoxGeometry(2.6,.18,2.2),mat(0x5e6d78));wing.position.set(x,0,.6);wing.rotation.z=x*.12;ship.add(wing)}
for(const x of [-.75,.75]){const eng=new THREE.Mesh(new THREE.CylinderGeometry(.28,.38,.9,12),mat(0x26323b));eng.rotation.x=Math.PI/2;eng.position.set(x,.1,-2.3);ship.add(eng);const flame=new THREE.Mesh(new THREE.ConeGeometry(.22,.9,10),new THREE.MeshBasicMaterial({color:0x52d8ff,transparent:true,opacity:.9}));flame.rotation.x=-Math.PI/2;flame.position.set(x,.1,-3.2);flame.name='flame';ship.add(flame)}
scene.add(ship); ship.position.set(0,0,8);

// station
const station=new THREE.Group(); const ring=new THREE.Mesh(new THREE.TorusGeometry(7,1,8,32),mat(0x78848a));ring.rotation.x=Math.PI/2;station.add(ring);for(let i=0;i<8;i++){const spoke=new THREE.Mesh(new THREE.BoxGeometry(5.5,.25,.35),mat(i%2?0x4b6670:0x66756e));spoke.rotation.y=i*Math.PI/4;spoke.position.set(Math.cos(i*Math.PI/4)*3,0,Math.sin(i*Math.PI/4)*3);station.add(spoke)};station.position.set(-26,0,-28);scene.add(station);
// planet
const planet=new THREE.Mesh(new THREE.SphereGeometry(18,32,20),new THREE.MeshStandardMaterial({color:0x263d50,roughness:.8,metalness:.1,emissive:0x07111b,emissiveIntensity:.5}));planet.position.set(48,22,-55);scene.add(planet);

const enemies=[],asteroids=[];
function enemy(x,z,type=0){const g=new THREE.Group();const c=[0x8d3038,0x9e5b25,0x5c2e70][type];const body=new THREE.Mesh(new THREE.CapsuleGeometry(.8,2.2,4,8),mat(c));body.rotation.x=Math.PI/2;g.add(body);for(const sx of [-1.1,1.1]){const w=new THREE.Mesh(new THREE.BoxGeometry(1.7,.15,1.5),mat(c));w.position.set(sx,0,.3);g.add(w)}g.position.set(x,0,z);g.userData={hp:40,type,flash:0};scene.add(g);enemies.push(g)}
for(const e of [[18,-12,0],[30,-22,1],[-10,-25,2]]) enemy(...e);
function asteroid(x,z,s){const g=new THREE.Group();const mesh=new THREE.Mesh(new THREE.IcosahedronGeometry(s,1),mat(0x4b5053));mesh.rotation.set(Math.random()*2,Math.random()*2,0);g.add(mesh);g.position.set(x,s*.2,z);g.userData={hp:30,rot:.1+Math.random()*.2};scene.add(g);asteroids.push(g)}
[[12,15,2],[15,18,3],[-18,14,2.5],[32,10,4],[-28,-8,2],[-35,18,3],[22,-35,2.8]].forEach(a=>asteroid(...a));

let move={x:0,y:0},shoot=false,warp=false,damage=0;
const joy=document.getElementById('joystick'),knob=document.getElementById('knob');
function joyMove(e){const r=joy.getBoundingRect?.() || joy.getBoundingClientRect(),t=e.touches?.[0]||e,p=r.width/2,dx=(t.clientX-r.left-p)/p,dy=(t.clientY-r.top-p)/p,l=Math.min(1,Math.hypot(dx,dy)),a=Math.atan2(dy,dx);move={x:Math.cos(a)*l,y:Math.sin(a)*l};knob.style.transform=`translate(${move.x*p*.55}px,${move.y*p*.55}px)`}
joy.addEventListener('pointerdown',e=>{joy.setPointerCapture(e.pointerId);joyMove(e)});joy.addEventListener('pointermove',e=>{if(joy.hasPointerCapture(e.pointerId))joyMove(e)});joy.addEventListener('pointerup',()=>{move={x:0,y:0};knob.style.transform=''});
document.getElementById('shoot').addEventListener('pointerdown',()=>shoot=true);document.getElementById('shoot').addEventListener('pointerup',()=>shoot=false);document.getElementById('shoot').addEventListener('pointerleave',()=>shoot=false);
let lastShot=0, bullets=[];
function fire(){const b=new THREE.Mesh(new THREE.SphereGeometry(.12,6,6),new THREE.MeshBasicMaterial({color:0xff3e34}));b.position.copy(ship.position);b.position.y=.5;const dir=new THREE.Vector3(Math.sin(ship.rotation.y),0,-Math.cos(ship.rotation.y));b.userData={dir,life:1.6};scene.add(b);bullets.push(b)}
const mini=document.getElementById('mini'),ctx=mini.getContext('2d');
function drawMini(){ctx.clearRect(0,0,180,180);ctx.save();ctx.translate(90,90);ctx.strokeStyle='rgba(99,170,194,.18)';for(let r=30;r<100;r+=30){ctx.beginPath();ctx.arc(0,0,r,0,7);ctx.stroke()}ctx.fillStyle='#77b9c8';ctx.beginPath();ctx.moveTo(0,-7);ctx.lineTo(5,6);ctx.lineTo(-5,6);ctx.closePath();ctx.fill();ctx.fillStyle='#d65b55';enemies.forEach(e=>{let dx=(e.position.x-ship.position.x)/2,dz=(e.position.z-ship.position.z)/2;if(Math.abs(dx)<75&&Math.abs(dz)<75){ctx.fillRect(dx-2,dz-2,4,4)}});ctx.restore();ctx.fillStyle='#abc1c7';ctx.font='9px monospace';ctx.fillText('35.42',12,168)}

// modal + modules
const mods=['CASCO','CABINA','MOTOR','REACTOR','ESCUDO','LÁSER','HANGAR','BODEGA','TURRETA','NAVE'];
const grid=document.getElementById('grid');for(let i=0;i<100;i++){const c=document.createElement('div');c.className='cell';if([11,12,21,22,23,31,32,33,34,42,43,52,61,62,71].includes(i)){const idx=[11,12,21,22,23,31,32,33,34,42,43,52,61,62,71].indexOf(i)%mods.length;c.innerHTML=`<div class="module m${idx}"><i></i><span>${mods[idx]}</span></div>`}grid.appendChild(c)}
document.getElementById('hangar').onclick=()=>document.getElementById('hangarmodal').classList.add('open');document.getElementById('close').onclick=()=>document.getElementById('hangarmodal').classList.remove('open');document.getElementById('apply').onclick=()=>{document.getElementById('hangarmodal').classList.remove('open');toast('DISEÑO GUARDADO')};
function toast(s){const t=document.getElementById('toast');t.textContent=s;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),1800)}
document.getElementById('warp').onclick=()=>{warp=true;toast('SALTO WARP ACTIVO');setTimeout(()=>warp=false,900)};
document.getElementById('shieldbtn').onclick=()=>{document.getElementById('sm').value=100;toast('ESCUDO DE EMERGENCIA')};

const clock=new THREE.Clock();
function animate(){requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.05),t=clock.elapsedTime;
ship.position.x+=move.x*7*dt;ship.position.z+=-move.y*7*dt;ship.position.x=Math.max(-60,Math.min(60,ship.position.x));ship.position.z=Math.max(-55,Math.min(55,ship.position.z));
if(move.x||move.y)ship.rotation.y=Math.atan2(move.x,-move.y);ship.rotation.z=THREE.MathUtils.lerp(ship.rotation.z,-move.x*.22,dt*5);ship.position.y=Math.sin(t*2)*.12;
ship.children.forEach(o=>{if(o.name==='flame')o.scale.y=1+(move.x||move.y?1.7:0)+Math.sin(t*20)*.12});
if(shoot&&t-lastShot>.16){fire();lastShot=t}
for(let i=bullets.length-1;i>=0;i--){const b=bullets[i];b.position.addScaledVector(b.userData.dir,25*dt);b.userData.life-=dt;if(b.userData.life<0){scene.remove(b);bullets.splice(i,1)}}
enemies.forEach(e=>{const d=ship.position.clone().sub(e.position);if(d.length()<22){d.normalize();e.position.addScaledVector(d,-dt*.7)}e.rotation.y=Math.atan2(d.x,d.z);e.position.y=Math.sin(t*1.5+e.userData.type)*.15});
asteroids.forEach(a=>{a.rotation.y+=dt*a.userData.rot;a.rotation.x+=dt*.06});station.rotation.y+=dt*.08;
if(warp){camera.position.y=THREE.MathUtils.lerp(camera.position.y,50,dt*4);starsGeo.userData=1}else camera.position.y=THREE.MathUtils.lerp(camera.position.y,25+0,dt*3);
camera.position.x=THREE.MathUtils.lerp(camera.position.x,ship.position.x,dt*2);camera.position.z=THREE.MathUtils.lerp(camera.position.z,ship.position.z+35,dt*2);camera.lookAt(ship.position.x,0,ship.position.z-2);
planet.rotation.y+=dt*.02;
drawMini();document.getElementById('energy').textContent=Math.floor(65+Math.sin(t*.7)*8);document.getElementById('em').value=65+Math.sin(t*.7)*8;
renderer.render(scene,camera)}animate();

// pinch zoom
let pinch=0;canvas.addEventListener('touchmove',e=>{if(e.touches.length===2){e.prevent.preventDefault();const d=Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY);if(pinch)camera.position.z=Math.max(22,Math.min(50,camera.position.z+(pinch-d)*.08));pinch=d}}, {passive:false});canvas.addEventListener('touchend',()=>pinch=0);
window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});