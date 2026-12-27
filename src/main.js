import * as THREE from '../node_modules/three/build/three.module.js';

const game=document.querySelector('#game');
const scene=new THREE.Scene(); scene.fog=new THREE.FogExp2(0x020713,.006);
const camera=new THREE.PerspectiveCamera(50,innerWidth/innerHeight,.1,1000); camera.position.set(0,38,38);
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.setSize(innerWidth,innerHeight);renderer.outputColorSpace=THREE.SRGBColorSpace;game.append(renderer.domElement);
scene.add(new THREE.HemisphereLight(0x66baff,0x08101a,1.8));const sunLight=new THREE.DirectionalLight(0xffffff,3);sunLight.position.set(30,50,-20);scene.add(sunLight);

// deep background
const starGeo=new THREE.BufferGeometry();const starPos=[];for(let i=0;i<1500;i++){starPos.push((Math.random()-.5)*700,(Math.random()-.2)*250,(Math.random()-.5)*700)}starGeo.setAttribute('position',new THREE.Float32BufferAttribute(starPos,3));scene.add(new THREE.Points(starGeo,new THREE.PointsMaterial({color:0x9abfff,size:.38,transparent:true,opacity:.8})));
const nebGeo=new THREE.BufferGeometry();const nebPos=[];for(let i=0;i<600;i++){const x=(Math.random()-.5)*180,z=(Math.random()-.5)*180;nebPos.push(x,(Math.random()-.5)*12,z)}nebGeo.setAttribute('position',new THREE.Float32BufferAttribute(nebPos,3));scene.add(new THREE.Points(nebGeo,new THREE.PointsMaterial({color:0x304e96,size:3,transparent:true,opacity:.13,blending:THREE.AdditiveBlending,depthWrite:false})));

function mat(c,metal=.5,rough=.45){return new THREE.MeshStandardMaterial({color:c,metalness:metal,roughness:rough})}
function ship(color=0x5a9eb8,enemy=false){const g=new THREE.Group();const hull=new THREE.Mesh(new THREE.CapsuleGeometry(1.05,2.4,5,10),mat(enemy?color:0x667988,.7,.35));hull.rotation.x=Math.PI/2;g.add(hull);const nose=new THREE.Mesh(new THREE.ConeGeometry(.82,2.4,8),mat(enemy?color:0x9eb1b8,.75,.25));nose.rotation.x=Math.PI/2;nose.position.z=-2.15;g.add(nose);[-1,1].forEach(s=>{const wing=new THREE.Mesh(new THREE.BoxGeometry(.08,1.2,3.2),mat(enemy?color:0x31516a,.7,.35));wing.position.set(s*2,0,.2);wing.rotation.z=s*.18;g.add(wing);const engine=new THREE.Mesh(new THREE.CylinderGeometry(.28,.38,.7,8),mat(0x1d2630,.8,.3));engine.rotation.x=Math.PI/2;engine.position.set(s*.7,-.05,2.1);g.add(engine);const flame=new THREE.Mesh(new THREE.ConeGeometry(.32,1.7,8),new THREE.MeshBasicMaterial({color:0x42cfff,transparent:true,opacity:.75,blending:THREE.AdditiveBlending}));flame.rotation.x=-Math.PI/2;flame.position.set(s*.7,0,3.2);flame.name='flame';g.add(flame)});const turret=new THREE.Mesh(new THREE.BoxGeometry(.45,.35,.9),mat(0x263f49,.8,.25));turret.position.set(0,.8,-.2);g.add(turret);return g}

const player=ship(0x69b8d1);player.position.set(0,0,15);scene.add(player);const flames=[];player.traverse(o=>{if(o.name==='flame')flames.push(o)});
const planet=new THREE.Mesh(new THREE.SphereGeometry(8,32,24),mat(0x1c4c70,.2,.8));planet.position.set(-58,25,-75);scene.add(planet);const planetGlow=new THREE.Mesh(new THREE.SphereGeometry(8.5,32,24),new THREE.MeshBasicMaterial({color:0x315c8a,transparent:true,opacity:.12,side:THREE.BackSide}));planetGlow.position.copy(planet.position);scene.add(planetGlow);
const station=new THREE.Group();const ring=new THREE.Mesh(new THREE.TorusGeometry(6,1,8,32),mat(0x667d86,.8,.25));ring.rotation.x=Math.PI/2;station.add(ring);const core=new THREE.Mesh(new THREE.SphereGeometry(2.5,20,16),mat(0x233c4a,.8,.3));station.add(core);station.position.set(-24,0,-20);scene.add(station);

const asteroids=[];for(let i=0;i<18;i++){const r=1+Math.random()*2.2;const a=new THREE.Mesh(new THREE.IcosahedronGeometry(r,1),mat(0x5a6267,.15,.9));a.position.set((Math.random()-.5)*120,0,(Math.random()-.5)*110);a.userData.hp=4;a.rotation.set(Math.random()*3,Math.random()*3,Math.random()*3);scene.add(a);asteroids.push(a)}
const enemyTypes=[{name:'Caçador',c:0xdd6a52,s:1},{name:'Corsario',c:0xe3a33b,s:1.15},{name:'Depredador',c:0x9b4bb5,s:1.35}];const enemies=[];
for(let i=0;i<3;i++){const e=ship(enemyTypes[i].c,true);e.scale.setScalar(enemyTypes[i].s);e.position.set(-35+i*32,0,-35-Math.random()*20);e.userData={hp:35+i*10,max:35+i*10,type:i,fire:Math.random()};scene.add(e);enemies.push(e)}

let move={x:0,y:0},firing=false,credits=1250,ore=0,level=1,xp=0,score=0,hull=100,shield=100,energy=80;
const lasers=[];const particles=[];
function pulse(pos,color=0x69d7ff){for(let i=0;i<14;i++){const p=new THREE.Mesh(new THREE.BoxGeometry(.12,.12,.12),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.8}));p.position.copy(pos);p.userData.v=new THREE.Vector3((Math.random()-.5)*.5,Math.random()*.35,(Math.random()-.5)*.5);p.userData.life=1;scene.add(p);particles.push(p)}}
function shoot(){if(!firing||energy<2)return;energy-=.45;const origin=player.position.clone();origin.y=.5;for(let s=-1;s<=1;s+=2){const b=new THREE.Mesh(new THREE.CapsuleGeometry(.07,1.1,3,5),new THREE.MeshBasicMaterial({color:0x75ddff}));b.rotation.x=Math.PI/2;b.position.copy(origin);b.position.x+=s*.7;b.userData={v:new THREE.Vector3(0,0,-28),life:1.2};scene.add(b);lasers.push(b)}}

const stick=document.querySelector('#stick'),joy=document.querySelector('#joystick');let joyId=null;
joy.addEventListener('pointerdown',e=>{joyId=e.pointerId;joy.setPointerCapture(e.pointerId);joyMove(e)});joy.addEventListener('pointermove',e=>{if(e.pointerId===joyId)joyMove(e)});joy.addEventListener('pointerup',()=>{joyId=null;move={x:0,y:0};stick.style.transform=''});
function joyMove(e){const r=joy.getBoundingRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let x=e.clientX-cx,y=e.clientY-cy;const d=Math.hypot(x,y),m=r.width*.35;if(d>m){x=x/d*m;y=y/d*m}stick.style.transform=`translate(${x}px,${y}px)`;move={x:x/m,y:y/m}}
document.querySelector('#fire').addEventListener('pointerdown',()=>{firing=true});document.querySelector('#fire').addEventListener('pointerup',()=>firing=false);document.querySelector('#fire').addEventListener('pointercancel',()=>firing=false);
let warpCd=0,shieldCd=0,shieldActive=0;
document.querySelector('#warp').onclick=()=>{if(warpCd<=0){player.position.z-=12;pulse(player.position,0x8ddfff);warpCd=10;toast('Salto warp activado')}};
document.querySelector('#shield').onclick=()=>{if(shieldCd<=0){shieldActive=5;shieldCd=18;toast('Escudo de emergencia activo')}};

function toast(t){const el=document.querySelector('#toast');el.textContent=t;el.classList.add('show');clearTimeout(el.hide);el.hide=setTimeout(()=>el.classList.remove('show'),1800)}

const clock=new THREE.Clock();let shootTimer=0;
function animate(){requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.033);
 const speed=move.y*12,turn=-move.x*2.1;player.position.x-=move.x*dt*9;player.position.z-=move.y*dt*9;player.position.x+=turn*dt*0.2;player.rotation.z=THREE.MathUtils.lerp(player.rotation.z,move.x*.38,dt*5);player.rotation.x=THREE.MathUtils.lerp(player.rotation.x,move.y*.12,dt*5);flames.forEach(f=>{f.scale.y=.7+Math.abs(move.y)*1.5+Math.random()*-.1});
 camera.position.x=THREE.MathUtils.lerp(camera.position.x,player.position.x,dt*2.5);camera.position.z=THREE.MathUtils.lerp(camera.position.z,player.position.z+38,dt*2.5);camera.lookAt(player.position.x,0,player.position.z-4);
 shootTimer-=dt;if(firing&&shootTimer<=0){shoot();shootTimer=.11}
 lasers.forEach((b,i)=>{b.position.addScaledVector(b.userData.v,dt);b.userData.life-=dt;for(const e of enemies){if(e.userData.hp>0&&b.position.distanceTo(e.position)<2.5){e.userData.hp-=8;pulse(e.position,0x70dfff);b.userData.life=0}}for(const a of asteroids){if(b.position.distanceTo(a.position)<a.geometry.parameters.radius+1){a.userData.hp--;pulse(a.position,0xcda87a);b.userData.life=0;if(a.userData.hp<=0){pulse(a.position,0xff9d57);ore+=2;credits+=25;score+=10;scene.remove(a);a.userData.dead=true;toast('Mineral obtenido +2')}}}if(b.userData.life<=0){scene.remove(b);lasers.splice(i,1)}});
 enemies.forEach((e,ei)=>{if(e.userData.hp<=0)return;const d=e.position.distanceTo(player.position);const dir=new THREE.Vector3().subVectors(player.position,e.position).normalize();e.position.addScaledVector(dir,dt*(1.3+ei*.25));e.lookAt(player.position);e.userData.fire-=dt;if(d<20&&e.userData.fire<=0){e.userData.fire=1.5+Math.random();const ray=new THREE.Mesh(new THREE.SphereGeometry(.18,6,4),new THREE.MeshBasicMaterial({color:enemyTypes[e.userData.type].c}));ray.position.copy(e.position);ray.userData={v:dir.multiplyScalar(14),life:2};scene.add(ray);lasers.push(ray)}if(d<2){damage(dt*8)}});
 particles.forEach((p,i)=>{p.position.addScaledVector(p.userData.v,dt);p.userData.life-=dt*1.5;p.material.opacity=Math.max(0,p.userData.life);if(p.userData.life<=0){scene.remove(p);particles.splice(i,1)}});
 planet.rotation.y+=dt*.03;station.rotation.y-=dt*.08;if(shieldActive>0)shieldActive-=dt;if(warpCd>0)warpCd-=dt;if(shieldCd>0)shieldCd-=dt;energy=Math.min(80,energy+dt*5);shield=Math.min(100,shield+dt*(shieldActive>0?.1:.8));
 updateHUD();drawMap();renderer.render(scene,camera)}
function damage(n){if(shieldActive>0)return;if(shield>0){shield-=n*.8}else hull-=n*.8;if(hull<0){hull=0;toast('NAVE DESTRUIDA • Reiniciando');hull=100;shield=100;player.position.set(0,0,15)}}

function updateHUD(){document.querySelector('#hullBar').style.width=hull+'%';document.querySelector('#shieldBar').style.width=shield+'%';document.querySelector('#energyBar').style.width=energy/80*100+'%';document.querySelector('#hullTxt').textContent=Math.ceil(hull);document.querySelector('#shieldTxt').textContent=Math.ceil(shield);document.querySelector('#energyTxt').textContent=Math.ceil(energy)}
const mc=document.querySelector('#minimap'),mx=mc.getContext('2d');function drawMap(){mx.clearRect(0,0,150,150);mx.strokeStyle='#183d4d';mx.beginPath();mx.arc(75,75,42,0,7);mx.stroke();mx.fillStyle='#77d9f4';enemies.forEach(e=>{if(e.userData.hp>0){const x=75+(e.position.x-player.position.x)*.45,y=75+(e.position.z-player.position.z)*.45;if(x>8&&x<142&&y>8&&y<142){mx.beginPath();mx.arc(x,y,3,0,7);mx.fill()}}});mx.fillStyle='#fff';mx.beginPath();mx.moveTo(75,68);mx.lineTo(79,78);mx.lineTo(71,78);mx.fill()}

// Panels
const panel=document.querySelector('#panel'),body=document.querySelector('#panelBody'),title=document.querySelector('#panelTitle');document.querySelector('#closePanel').onclick=()=>panel.classList.add('hidden');
document.querySelectorAll('[data-panel]').forEach(b=>b.onclick=()=>openPanel(b.dataset.panel));
function openPanel(type){panel.classList.remove('hidden');if(type==='hangar')hangar();if(type==='map')map();if(type==='trade')trade()}
const parts=[['Casco','DEF','■'],['Cabina','CONTROL','⌂'],['Motor','EMP','▶'],['Reactor','PWR','◉'],['Escudo','DEF','◈'],['Láser','ATK','⌖'],['Misiles','ATK','◆'],['Bodega','CRG','▦'],['Reactor','PWR','◉'],['Motor','EMP','▶']];
function hangar(){title.textContent='HANGAR — FRAGATA MK-I';let slots='';for(let i=0;i<20;i++){const p=parts[i];slots+=`<div class="moduleSlot ${p?'filled':''}" data-i="${i}">${p?p[2]:''}</div>`}body.innerHTML=`<div class="hangar"><div><div class="grid">${slots}</div><div class="stats">Peso: <b>42 t</b> &nbsp; Energía: <b>80 MW</b> &nbsp; Empuje: <b>126 kN</b></div></div><div><div class="parts">${[['Casco','Defensa +24','■'],['Motor','Empuje +18','▶'],['Reactor','Energía +20','◉'],['Láser','Daño +8','⌖']].map(p=>`<div class="part"><b>${p[2]} ${p[0]}</b><small>${p[1]}</small></div>`).join('')}</div></div></div>`}
function map(){title.textContent='MAPA GALÁCTICO';body.innerHTML=`<div class="mapGrid"><div class="system current" style="left:48%;top:48%" title="NÓMADA"></div><div class="system" style="left:28%;top:33%"></div><div class="system" style="left:68%;top:24%"></div><div class="system locked" style="left:79%;top:62%"></div><div class="system" style="left:20%;top:68%"></div></div>`}
function trade(){title.textContent='ESTACIÓN MERIDIAN — COMERCIO';body.innerHTML=`<div class="storeList"><div class="storeItem"><b>Módulo Láser Mk-II</b><br><small>Daño +12% · 640 cr</small><br><button onclick="buyLaser()">COMPRAR</button></div><div class="storeItem"><b>Escudos reforzados</b><br><small>Escudo +20 · 800 cr</small><br><button onclick="buyShield()">COMPRAR</button></div><div class="storeItem"><b>Mineral de helio</b><br><small>Inventario: ${ore}</small><br><button onclick="sellOre()">VENDER TODO</button></div></div>`}
window.buyLaser=()=>{if(credits>=640){credits-=640;toast('Láser Mk-II adquirido')}else toast('Créditos insuficientes')};window.buyShield=()=>{if(credits>=800){credits-=800;shield=100;toast('Escudos reforzados')}else toast('Créditos insuficientes')};window.sellOre=()=>{if(ore){credits+=ore*48;toast(`Vendidos ${ore} minerales`);ore=0;trade()}else toast('Sin minerales')};

// camera pinch
let pinch=0,cameraDist=38;game.addEventListener('touchmove',e=>{if(e.touches.length===2){e.prevent;const d=Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY);if(pinch){camera.position.z=player.position.z+THREE.MathUtils.clamp(cameraDist+(d-pinch)*.12,26,58)}pinch=d}},{passive:false});game.addEventListener('touchend',()=>pinch=0);
animate();
