(function(){
'use strict';
var errors=[];
window.addEventListener('error',function(e){errors.push(String(e.message||e.error));});

function $(id){return document.getElementById(id);}

var app=$('app');
var renderer;
try{
  renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
}catch(err){
  errors.push('WebGL unavailable: '+err.message);
  app.innerHTML='<div style="color:#fff;font:20px sans-serif;padding:40px">Sorry — this game needs WebGL, which this browser does not provide.</div>';
  return;
}
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.75));
renderer.setSize(window.innerWidth,window.innerHeight);
renderer.outputColorSpace=THREE.SRGBColorSpace;
app.appendChild(renderer.domElement);

var scene=new THREE.Scene();
scene.fog=new THREE.Fog(0xcfe8ff,70,240);
var camera=new THREE.PerspectiveCamera(55,window.innerWidth/window.innerHeight,0.1,600);

var hemi=new THREE.HemisphereLight(0xbfe3ff,0x7a9a5a,0.95);
scene.add(hemi);
var sun=new THREE.DirectionalLight(0xfff2d0,1.25);
sun.position.set(40,60,20);
scene.add(sun);

function canvasTex(size,draw){
  var c=document.createElement('canvas');c.width=c.height=size;
  var g=c.getContext('2d');draw(g,size);
  var t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
}
function radialTex(inner,outer){
  return canvasTex(128,function(g,s){
    var r=g.createRadialGradient(s/2,s/2,2,s/2,s/2,s/2);
    r.addColorStop(0,inner);r.addColorStop(1,outer);
    g.fillStyle=r;g.fillRect(0,0,s,s);
  });
}

var sky=new THREE.Mesh(
  new THREE.SphereGeometry(320,24,16),
  new THREE.ShaderMaterial({
    side:THREE.BackSide,depthWrite:false,fog:false,
    uniforms:{},
    vertexShader:'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader:'varying vec3 vP;void main(){float h=normalize(vP).y;vec3 top=vec3(0.32,0.62,1.0);vec3 mid=vec3(0.72,0.88,1.0);vec3 hor=vec3(1.0,0.94,0.78);vec3 c=h>0.22?mix(mid,top,smoothstep(0.22,0.85,h)):mix(hor,mid,smoothstep(-0.06,0.22,h));gl_FragColor=vec4(c,1.0);}'
  })
);
scene.add(sky);

var sunSprite=new THREE.Sprite(new THREE.SpriteMaterial({map:radialTex('rgba(255,250,220,1)','rgba(255,220,120,0)'),fog:false,depthWrite:false}));
sunSprite.scale.set(70,70,1);sunSprite.position.set(120,150,60);
scene.add(sunSprite);

(function stars(){
  var n=350,pos=new Float32Array(n*3);
  for(var i=0;i<n;i++){
    var a=Math.random()*Math.PI*2,e=Math.random()*Math.PI*0.45+0.08,r=290;
    pos[i*3]=Math.cos(a)*Math.cos(e)*r;pos[i*3+1]=Math.sin(e)*r;pos[i*3+2]=Math.sin(a)*Math.cos(e)*r;
  }
  var g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));
  var m=new THREE.PointsMaterial({color:0xffffff,size:1.6,sizeAttenuation:false,transparent:true,opacity:0.65,fog:false,depthWrite:false});
  scene.add(new THREE.Points(g,m));
})();

var water=new THREE.Mesh(
  new THREE.PlaneGeometry(520,520,48,48),
  new THREE.ShaderMaterial({
    transparent:true,
    uniforms:{uTime:{value:0},c1:{value:new THREE.Color(0x2e8fd6)},c2:{value:new THREE.Color(0xaee9ff)}},
    vertexShader:'varying vec2 vUv;uniform float uTime;void main(){vUv=uv;vec3 p=position;p.z+=sin(p.x*0.07+uTime*1.1)*0.5+cos(p.y*0.09+uTime*0.8)*0.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0);}',
    fragmentShader:'varying vec2 vUv;uniform vec3 c1;uniform vec3 c2;uniform float uTime;void main(){float w=sin(vUv.x*46.0+uTime*1.4)*sin(vUv.y*38.0+uTime*1.0);float m=0.5+0.5*w;gl_FragColor=vec4(mix(c1,c2,m*0.55+0.22),0.93);}'
  })
);
water.rotation.x=-Math.PI/2;water.position.y=-14;
scene.add(water);

var ISLAND_R=26,FLAT_R=20,DROP=5.5;
function islandHeight(r){
  if(r<=FLAT_R)return 0;
  var t=(r-FLAT_R)/(ISLAND_R-FLAT_R);
  return -DROP*Math.pow(t,2.1);
}
(function island(){
  var seg=26,ang=56,positions=[],colors=[],indices=[];
  var grass=new THREE.Color(0x6fce6a),grass2=new THREE.Color(0x8fe07a),sand=new THREE.Color(0xf2d8a0);
  positions.push(0,0,0);
  var c0=grass.clone().lerp(grass2,Math.random()*0.5);colors.push(c0.r,c0.g,c0.b);
  for(var i=1;i<=seg;i++){
    var r=ISLAND_R*i/seg,y=islandHeight(r);
    for(var j=0;j<ang;j++){
      var a=j/ang*Math.PI*2;
      positions.push(Math.cos(a)*r,y,Math.sin(a)*r);
      var c=grass.clone().lerp(grass2,Math.random()*0.6);
      if(r>FLAT_R+0.5)c.lerp(sand,Math.min(1,(r-FLAT_R-0.5)/3));
      colors.push(c.r,c.g,c.b);
    }
  }
  indices.push(0,1+ (ang-1),1);
  for(var k=0;k<ang;k++)indices.push(0,1+k,1+(k+1)%ang);
  for(var i2=1;i2<seg;i2++){
    var r0=1+(i2-1)*ang,r1=1+i2*ang;
    for(var j2=0;j2<ang;j2++){
      var a0=r0+j2,a1=r0+(j2+1)%ang,b0=r1+j2,b1=r1+(j2+1)%ang;
      indices.push(a0,b0,a1,a1,b0,b1);
    }
  }
  var g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  g.setIndex(indices);g.computeVertexNormals();
  scene.add(new THREE.Mesh(g,new THREE.MeshLambertMaterial({vertexColors:true})));
  var skirt=new THREE.Mesh(new THREE.CylinderGeometry(ISLAND_R,ISLAND_R*0.92,DROP+6,40,1,true),
    new THREE.MeshLambertMaterial({color:0xc98d5a,side:THREE.DoubleSide}));
  skirt.position.y=-DROP-3;
  scene.add(skirt);
  var tip=new THREE.Mesh(new THREE.ConeGeometry(ISLAND_R*0.92,9,40),
    new THREE.MeshLambertMaterial({color:0x8a5a3b}));
  tip.rotation.x=Math.PI;tip.position.y=-DROP-6-4.5;
  scene.add(tip);
})();

var colliders=[];
function addCollider(x,z,r){colliders.push({x:x,z:z,r:r});}

function blobShadow(r,y){
  var m=new THREE.Mesh(new THREE.CircleGeometry(r,20),
    new THREE.MeshBasicMaterial({color:0x1c3a1c,transparent:true,opacity:0.22,depthWrite:false}));
  m.rotation.x=-Math.PI/2;m.position.y=y||0.02;return m;
}

function makeTree(x,z,s){
  var g=new THREE.Group();
  var trunk=new THREE.Mesh(new THREE.CylinderGeometry(0.22*s,0.32*s,1.6*s,8),new THREE.MeshLambertMaterial({color:0x8a5a3b}));
  trunk.position.y=0.8*s;g.add(trunk);
  var leafMat=new THREE.MeshLambertMaterial({color:0x3fae5a});
  var c1=new THREE.Mesh(new THREE.SphereGeometry(1.15*s,10,8),leafMat);c1.position.y=2.1*s;g.add(c1);
  var c2=new THREE.Mesh(new THREE.SphereGeometry(0.8*s,10,8),leafMat);c2.position.set(0.6*s,2.7*s,0.2*s);g.add(c2);
  var c3=new THREE.Mesh(new THREE.SphereGeometry(0.65*s,10,8),leafMat);c3.position.set(-0.5*s,2.6*s,-0.4*s);g.add(c3);
  g.add(blobShadow(1.1*s));
  g.position.set(x,0,z);scene.add(g);addCollider(x,z,0.7*s);
}
makeTree(-8,4,1.1);makeTree(9,10,1.25);makeTree(15,-4,0.95);makeTree(-14,-12,1.15);makeTree(4,-14,1.0);makeTree(-16,6,0.9);

function makeFlower(x,z,color){
  var g=new THREE.Group();
  var stem=new THREE.Mesh(new THREE.CylinderGeometry(0.03,0.03,0.4,6),new THREE.MeshLambertMaterial({color:0x2f8f46}));
  stem.position.y=0.2;g.add(stem);
  var head=new THREE.Mesh(new THREE.SphereGeometry(0.16,8,6),new THREE.MeshLambertMaterial({color:color,emissive:color,emissiveIntensity:0.25}));
  head.position.y=0.45;g.add(head);
  g.position.set(x,0,z);scene.add(g);
}
var flowerCols=[0xff5d8f,0xffb02e,0xb06bff,0x4aa8ff,0xffe066];
for(var fi=0;fi<16;fi++){
  var fa=fi/16*Math.PI*2+0.3,fr=6+ (fi*37%13);
  makeFlower(Math.cos(fa)*fr,Math.sin(fa)*fr,flowerCols[fi%5]);
}

function makeRock(x,z,s){
  var m=new THREE.Mesh(new THREE.DodecahedronGeometry(0.5*s,0),new THREE.MeshLambertMaterial({color:0x9aa3b5}));
  m.position.set(x,0.25*s,z);m.rotation.set(fi2(x),0,fi2(z));scene.add(m);m.add(blobShadow(0.55*s,0.01));
  addCollider(x,z,0.5*s);
}
function fi2(v){return Math.abs(Math.sin(v*12.9898)*43758.5453)%1*2;}
makeRock(6,3,1.0);makeRock(-5,-7,0.8);makeRock(11,-13,1.2);makeRock(-11,12,0.9);makeRock(17,4,0.85);makeRock(-18,-3,1.1);

function makeMushroom(x,z){
  var g=new THREE.Group();
  var st=new THREE.Mesh(new THREE.CylinderGeometry(0.09,0.12,0.3,8),new THREE.MeshLambertMaterial({color:0xfff3dd}));
  st.position.y=0.15;g.add(st);
  var cap=new THREE.Mesh(new THREE.SphereGeometry(0.24,10,6,0,Math.PI*2,0,Math.PI/2),new THREE.MeshLambertMaterial({color:0xff6b6b,emissive:0xff6b6b,emissiveIntensity:0.2}));
  cap.position.y=0.3;g.add(cap);
  g.position.set(x,0,z);scene.add(g);
}
makeMushroom(-3,-15);makeMushroom(-4.5,-14);makeMushroom(3.5,-15.5);

var clouds=[];
(function cloudsFn(){
  var mat=new THREE.MeshLambertMaterial({color:0xffffff,transparent:true,opacity:0.92});
  for(var i=0;i<7;i++){
    var g=new THREE.Group();
    var n=3+Math.floor(Math.random()*3);
    for(var j=0;j<n;j++){
      var s=2+Math.random()*2.4;
      var puff=new THREE.Mesh(new THREE.SphereGeometry(s,10,8),mat);
      puff.position.set(j*2.2-n,Math.random()*0.8,s*0.4*Math.sin(j));
      puff.scale.y=0.55;g.add(puff);
    }
    g.position.set(-120+Math.random()*240,30+Math.random()*14,-120+Math.random()*240);
    scene.add(g);clouds.push(g);
  }
})();

var fireflies=[];
(function firefliesFn(){
  var tex=radialTex('rgba(255,240,170,1)','rgba(255,220,90,0)');
  for(var i=0;i<22;i++){
    var sp=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,opacity:0.9,depthWrite:false,blending:THREE.AdditiveBlending}));
    sp.scale.set(0.7,0.7,1);
    sp.position.set((Math.random()*2-1)*18,1+Math.random()*3,(Math.random()*2-1)*18);
    scene.add(sp);
    fireflies.push({sp:sp,a:Math.random()*Math.PI*2,ph:Math.random()*Math.PI*2,r:8+Math.random()*10});
  }
})();

var CHAMBER=new THREE.Vector3(0,0,-17);
var chamberLight=new THREE.PointLight(0x8fd0ff,1.6,14,1.6);
chamberLight.position.set(0,3,-17);scene.add(chamberLight);
(function chamber(){
  var base=new THREE.Mesh(new THREE.TorusGeometry(4.4,0.3,10,40),new THREE.MeshLambertMaterial({color:0xb8c4dd}));
  base.rotation.x=Math.PI/2;base.position.set(CHAMBER.x,0.15,CHAMBER.z);scene.add(base);
  var dome=new THREE.Mesh(new THREE.SphereGeometry(4.2,28,14,0,Math.PI*2,0,Math.PI/2),
    new THREE.MeshPhongMaterial({color:0x9fd8ff,transparent:true,opacity:0.32,shininess:90,side:THREE.DoubleSide,depthWrite:false}));
  dome.position.set(CHAMBER.x,0,CHAMBER.z);dome.name='dome';scene.add(dome);
  var ring=new THREE.Mesh(new THREE.TorusGeometry(2.2,0.08,8,36),new THREE.MeshLambertMaterial({color:0x8fd0ff,emissive:0x8fd0ff,emissiveIntensity:0.6}));
  ring.rotation.x=Math.PI/2;ring.position.set(CHAMBER.x,0.32,CHAMBER.z);scene.add(ring);
  var ped=new THREE.Mesh(new THREE.CylinderGeometry(1.25,1.5,0.7,20),new THREE.MeshLambertMaterial({color:0x8d9bbd}));
  ped.position.set(CHAMBER.x,0.35,CHAMBER.z);scene.add(ped);
  var door=new THREE.Mesh(new THREE.PlaneGeometry(2.6,3.4),
    new THREE.MeshBasicMaterial({color:0x9fe8ff,transparent:true,opacity:0.5,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,depthWrite:false}));
  door.position.set(CHAMBER.x,1.7,CHAMBER.z+4.25);scene.add(door);
  var arch=new THREE.Mesh(new THREE.TorusGeometry(1.5,0.18,8,24,Math.PI),new THREE.MeshLambertMaterial({color:0xd7e2f5}));
  arch.position.set(CHAMBER.x,0.2,CHAMBER.z+4.28);scene.add(arch);
  for(var i=0;i<8;i++){
    var a=i/8*Math.PI*2;
    var lamp=new THREE.Mesh(new THREE.SphereGeometry(0.14,8,6),new THREE.MeshBasicMaterial({color:0xffe9a8}));
    lamp.position.set(CHAMBER.x+Math.cos(a)*4.4,0.55,CHAMBER.z+Math.sin(a)*4.4);scene.add(lamp);
  }
  addCollider(CHAMBER.x-3.4,CHAMBER.z,0.9);addCollider(CHAMBER.x+3.4,CHAMBER.z,0.9);
})();

var starInSky=null;
(function starInSkyFn(){
  var g=new THREE.Group();
  var tex=radialTex('rgba(255,255,230,1)','rgba(255,200,80,0)');
  var sp=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));
  sp.scale.set(10,10,1);g.add(sp);
  var core=new THREE.Mesh(new THREE.SphereGeometry(0.9,12,10),new THREE.MeshBasicMaterial({color:0xfff6c8}));
  g.add(core);
  var st=new THREE.Mesh(new THREE.SphereGeometry(1,4,4),new THREE.MeshBasicMaterial({color:0xfff6c8}));
  st.scale.set(3,0.28,0.28);g.add(st);
  var st2=st.clone();st2.rotation.z=Math.PI/2;g.add(st2);
  g.position.set(CHAMBER.x,6,CHAMBER.z);g.visible=false;
  scene.add(g);starInSky=g;
})();

var plusTex=canvasTex(128,function(g,s){
  g.fillStyle='#ff5d8f';g.beginPath();g.arc(s/2,s/2,s/2,0,Math.PI*2);g.fill();
  g.fillStyle='#fff';g.font='900 74px Trebuchet MS,sans-serif';g.textAlign='center';g.textBaseline='middle';
  g.fillText('+',s/2,s/2+4);
});
var haloTex=radialTex('rgba(255,140,180,0.85)','rgba(255,93,143,0)');

function makeProtonMesh(scale){
  var g=new THREE.Group();
  var core=new THREE.Mesh(new THREE.SphereGeometry(0.42*(scale||1),16,12),
    new THREE.MeshBasicMaterial({map:plusTex}));
  g.add(core);
  var halo=new THREE.Sprite(new THREE.SpriteMaterial({map:haloTex,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));
  halo.scale.set(2.0*(scale||1),2.0*(scale||1),1);g.add(halo);
  return g;
}

var PROTON_SPOTS=[[11,7],[-9,10],[13,-9],[-12,-8]];
var protons=[];
PROTON_SPOTS.forEach(function(p,i){
  var m=makeProtonMesh(1);
  m.position.set(p[0],1.1,p[1]);
  scene.add(m);
  var sh2=blobShadow(0.5,0.03);sh2.position.set(p[0],0.03,p[1]);scene.add(sh2);
  protons.push({mesh:m,base:new THREE.Vector3(p[0],1.1,p[1]),taken:false,ph:i*1.7});
});

var player=new THREE.Group();
var playerParts={};
(function buildPlayer(){
  var suit=new THREE.MeshLambertMaterial({color:0x7c6cff});
  var body=new THREE.Mesh(new THREE.SphereGeometry(0.55,18,14),suit);
  body.scale.set(1,1.12,0.92);body.position.y=0.66;player.add(body);
  var belly=new THREE.Mesh(new THREE.SphereGeometry(0.4,14,10),new THREE.MeshLambertMaterial({color:0xcfc6ff}));
  belly.position.set(0,0.62,0.28);belly.scale.set(0.9,0.95,0.55);player.add(belly);
  var head=new THREE.Mesh(new THREE.SphereGeometry(0.44,18,14),new THREE.MeshLambertMaterial({color:0xffd9b3}));
  head.position.y=1.42;player.add(head);
  var hair=new THREE.Mesh(new THREE.SphereGeometry(0.46,18,12,0,Math.PI*2,0,Math.PI*0.45),new THREE.MeshLambertMaterial({color:0x6b4226}));
  hair.position.y=1.5;hair.rotation.x=-0.25;player.add(hair);
  var eyeW=new THREE.MeshBasicMaterial({color:0xffffff});
  var pup=new THREE.MeshBasicMaterial({color:0x23304d});
  [-0.16,0.16].forEach(function(x){
    var e=new THREE.Mesh(new THREE.SphereGeometry(0.11,10,8),eyeW);e.position.set(x,1.46,0.36);player.add(e);
    var p=new THREE.Mesh(new THREE.SphereGeometry(0.055,8,6),pup);p.position.set(x,1.46,0.455);player.add(p);
  });
  var smile=new THREE.Mesh(new THREE.TorusGeometry(0.12,0.025,8,16,Math.PI),new THREE.MeshBasicMaterial({color:0x8a4a2a}));
  smile.position.set(0,1.32,0.38);smile.rotation.x=Math.PI;smile.rotation.z=Math.PI;player.add(smile);
  var starPin=new THREE.Sprite(new THREE.SpriteMaterial({map:radialTex('rgba(255,230,120,1)','rgba(255,200,60,0)'),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));
  starPin.scale.set(0.5,0.5,1);starPin.position.set(0.28,1.82,0);player.add(starPin);
  var armGeo=new THREE.CapsuleGeometry(0.09,0.34,4,8);
  var armL=new THREE.Mesh(armGeo,suit);armL.position.set(-0.56,0.78,0);player.add(armL);
  var armR=new THREE.Mesh(armGeo,suit);armR.position.set(0.56,0.78,0);player.add(armR);
  var footGeo=new THREE.SphereGeometry(0.16,10,8);
  var footL=new THREE.Mesh(footGeo,new THREE.MeshLambertMaterial({color:0x3a3f66}));footL.position.set(-0.24,0.12,0.05);player.add(footL);
  var footR=footL.clone();footR.position.x=0.24;player.add(footR);
  playerParts={body:body,armL:armL,armR:armR,footL:footL,footR:footR,head:head};
  var sh=blobShadow(0.75,0.03);player.add(sh);
  player.position.set(0,0,6);
  scene.add(player);
})();

var particles=null;
(function particlePool(){
  var MAX=700;
  var pos=new Float32Array(MAX*3),col=new Float32Array(MAX*3);
  var g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.BufferAttribute(pos,3));
  g.setAttribute('color',new THREE.BufferAttribute(col,3));
  var m=new THREE.PointsMaterial({size:0.32,vertexColors:true,transparent:true,opacity:0.95,depthWrite:false,blending:THREE.AdditiveBlending});
  var pts=new THREE.Points(g,m);pts.frustumCulled=false;scene.add(pts);
  particles={pts:pts,pos:pos,col:col,vel:new Float32Array(MAX*3),life:new Float32Array(MAX),head:0,count:0,
    spawn:function(p,c,n,speed,spread,up){
      for(var i=0;i<n;i++){
        var k=this.head;this.head=(this.head+1)%MAX;
        this.pos[k*3]=p.x;this.pos[k*3+1]=p.y;this.pos[k*3+2]=p.z;
        var a=Math.random()*Math.PI*2,e=(Math.random()-0.3)*Math.PI,sp=speed*(0.5+Math.random()*0.8);
        this.vel[k*3]=Math.cos(a)*Math.cos(e)*sp;this.vel[k*3+1]=Math.abs(Math.sin(e))*sp+(up||1.5);this.vel[k*3+2]=Math.sin(a)*Math.cos(e)*sp;
        this.col[k*3]=c.r;this.col[k*3+1]=c.g;this.col[k*3+2]=c.b;
        this.life[k]=1;
        this.count++;
      }
      g.attributes.position.needsUpdate=true;g.attributes.color.needsUpdate=true;
    },
    update:function(dt){
      var alive=0;
      for(var k=0;k<MAX;k++){
        if(this.life[k]>0){
          this.life[k]-=dt*0.7;
          if(this.life[k]<=0){this.pos[k*3+1]=-999;this.count--;}
          else{
            this.vel[k*3+1]-=dt*3.2;
            this.pos[k*3]+=this.vel[k*3]*dt;this.pos[k*3+1]+=this.vel[k*3+1]*dt;this.pos[k*3+2]+=this.vel[k*3+2]*dt;
            alive++;
          }
        }
      }
      if(alive!==this._last){this._last=alive;}
      g.attributes.position.needsUpdate=true;g.attributes.color.needsUpdate=true;
    }
  };
})();

var shockwave=null;
(function shockFn(){
  shockwave=new THREE.Mesh(new THREE.TorusGeometry(1,0.12,8,40),
    new THREE.MeshBasicMaterial({color:0xfff2b0,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending}));
  shockwave.rotation.x=Math.PI/2;shockwave.position.set(CHAMBER.x,2.6,CHAMBER.z);scene.add(shockwave);
})();

var ringGroup=new THREE.Group();
ringGroup.position.set(CHAMBER.x,2.7,CHAMBER.z);
scene.add(ringGroup);
var ringOrbs=[],ringSlots=[];
for(var si=0;si<4;si++){
  var slot=new THREE.Mesh(new THREE.TorusGeometry(0.55,0.05,8,24),
    new THREE.MeshBasicMaterial({color:0x8fa3c8,transparent:true,opacity:0.4}));
  slot.rotation.x=Math.PI/2;ringGroup.add(slot);ringSlots.push(slot);
  var orb=makeProtonMesh(0.85);orb.visible=false;ringGroup.add(orb);ringOrbs.push(orb);
}
var heliumOrb=null;

var state={
  mode:'roam',started:false,count:0,temp:0,dens:0,ready:false,win:false,fusing:0,celebrateT:0,
  yaw:0,pitch:0.42,dist:10.5,camPos:new THREE.Vector3(0,6,16),camTarget:new THREE.Vector3(0,1.6,0),
  vel:new THREE.Vector3(),keys:{},joy:{x:0,y:0},walkT:0,moving:false,
  flashT:0,toastT:0,repelT:0,musicOn:true,musicT:0,chordI:0
};

var interactables=[];
function rebuildInteractables(){
  interactables=[];
  protons.forEach(function(p,i){
    if(!p.taken)interactables.push({x:p.base.x,z:p.base.z,r:3.6,label:'Collect hydrogen nucleus',fn:function(){collectProton(i);}});
  });
  if(state.count>=4&&!state.win)interactables.push({x:CHAMBER.x,z:CHAMBER.z+4.6,r:4.2,label:'Enter the Star Chamber',fn:enterChamber});
  else if(!state.win)interactables.push({x:CHAMBER.x,z:CHAMBER.z+4.6,r:4.2,label:'Star Chamber (needs 4 hydrogen!)',fn:function(){toast('Collect all 4 hydrogen nuclei first! 🔴');}});
}

function nearestInteractable(){
  var best=null,bd=1e9;
  var px=player.position.x,pz=player.position.z;
  interactables.forEach(function(it){
    var d=Math.hypot(px-it.x,pz-it.z);
    if(d<it.r&&d<bd){bd=d;best=it;}
  });
  return best;
}

var audio={ctx:null,master:null};
function ac(){
  if(!audio.ctx){
    var AC=window.AudioContext||window.webkitAudioContext;
    if(!AC)return null;
    audio.ctx=new AC();
    audio.master=audio.ctx.createGain();audio.master.gain.value=0.5;
    audio.master.connect(audio.ctx.destination);
  }
  if(audio.ctx.state==='suspended')audio.ctx.resume();
  return audio.ctx;
}
function tone(freq,dur,type,vol,when,slide){
  var ctx=ac();if(!ctx||!state.musicOn&&type!=='sfx')return;
  var t=ctx.currentTime+(when||0);
  var o=ctx.createOscillator(),g=ctx.createGain();
  o.type=type||'sine';o.frequency.setValueAtTime(freq,t);
  if(slide)o.frequency.exponentialRampToValueAtTime(slide,t+dur);
  g.gain.setValueAtTime(0.0001,t);
  g.gain.exponentialRampToValueAtTime(vol||0.15,t+0.02);
  g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
  o.connect(g);g.connect(audio.master);
  o.start(t);o.stop(t+dur+0.05);
}
var sfx={
  click:function(){tone(660,0.08,'triangle',0.12,0,880);},
  collect:function(){tone(880,0.12,'sine',0.2,0);tone(1320,0.18,'sine',0.2,0.09);tone(1760,0.22,'sine',0.15,0.18);},
  boing:function(){tone(220,0.25,'triangle',0.18,0,110);},
  ignite:function(){
    tone(110,1.6,'sawtooth',0.12,0,880);
    [523.25,659.25,783.99,1046.5].forEach(function(f,i){tone(f,1.4,'sine',0.16,i*0.12);});
    for(var i=0;i<10;i++)tone(1200+i*160,0.3,'sine',0.1,0.5+i*0.12);
  },
  win:function(){[523.25,659.25,783.99,1046.5,1318.5,1568].forEach(function(f,i){tone(f,0.6,'triangle',0.16,i*0.14);});}
};
var chords=[[261.63,329.63,392.0,523.25],[220.0,261.63,329.63,440.0],[174.61,220.0,261.63,349.23],[196.0,246.94,293.66,392.0]];
function musicTick(dt){
  if(!state.musicOn||!state.started)return;
  state.musicT-=dt;
  if(state.musicT<=0){
    state.musicT=3.4;
    var ctx=ac();if(!ctx)return;
    var ch=chords[state.chordI%chords.length];state.chordI++;
    ch.forEach(function(f){
      var t=ctx.currentTime;
      var o=ctx.createOscillator(),g=ctx.createGain(),lp=ctx.createBiquadFilter();
      o.type='sine';o.frequency.value=f*2;
      lp.type='lowpass';lp.frequency.value=900;
      g.gain.setValueAtTime(0.0001,t);
      g.gain.exponentialRampToValueAtTime(0.045,t+1.1);
      g.gain.exponentialRampToValueAtTime(0.0001,t+3.4);
      o.connect(lp);lp.connect(g);g.connect(audio.master);
      o.start(t);o.stop(t+3.5);
    });
    if(Math.random()<0.75){
      var penta=[523.25,587.33,659.25,783.99,880.0,1046.5];
      tone(penta[Math.floor(Math.random()*penta.length)],0.5,'sine',0.05,Math.random()*0.8);
    }
  }
}

function collectProton(i){
  var p=protons[i];
  p.taken=true;state.count++;
  sfx.collect();
  var from=p.mesh.position.clone();
  var t0=performance.now();
  var anim=function(){
    var k=Math.min(1,(performance.now()-t0)/450);
    p.mesh.position.lerpVectors(from,player.position.clone().add(new THREE.Vector3(0,1.2,0)),k);
    p.mesh.scale.setScalar(1-k*0.6);
    if(k<1)requestAnimationFrame(anim);
    else{
      p.mesh.visible=false;
      particles.spawn(player.position.clone().add(new THREE.Vector3(0,1.2,0)),new THREE.Color(0xff9ec2),40,4,1,2);
      updateHUD();rebuildInteractables();
      toast(state.count>=4?'All 4 collected! Take them to the Star Chamber! 🔭':'Hydrogen collected! ('+state.count+'/4) ⭐');
    }
  };
  requestAnimationFrame(anim);
}

function enterChamber(){
  state.mode='chamber';
  $('panel').classList.remove('hidden');
  $('chamberControls').classList.remove('hidden');
  $('celebrate').classList.add('hidden');
  syncChamberOrbs();
  updateChamberPanel();
  sfx.click();
  toast('Welcome to the Star Chamber! 🌡️🧲');
}
function leaveChamber(){
  state.mode='roam';
  $('panel').classList.add('hidden');
  sfx.click();
  updateHUD();
}

var TEMP_WORDS=[[0,'❄️ Freezing'],[25,'🥶 Chilly'],[50,'🙂 Warm'],[75,'🥵 Hot!'],[90,'🔥 Super hot!!!']];
var DENS_WORDS=[[0,'Roomy'],[25,'Snug'],[50,'Cozy'],[75,'Squished!'],[90,'🤏 Super squished!!!']];
function wordFor(words,v){var w=words[0][1];for(var i=0;i<words.length;i++)if(v>=words[i][0])w=words[i][1];return w;}

function syncChamberOrbs(){
  for(var i=0;i<4;i++){
    ringOrbs[i].visible=!state.win&&i<state.count;
    ringSlots[i].visible=!state.win;
  }
}
function updateChamberPanel(){
  $('tempVal').textContent=state.temp+'%';
  $('densVal').textContent=state.dens+'%';
  $('temp').value=state.temp;$('dens').value=state.dens;
  $('tempWord').textContent=wordFor(TEMP_WORDS,state.temp);
  $('densWord').textContent=wordFor(DENS_WORDS,state.dens);
  state.ready=state.count>=4&&state.temp>=70&&state.dens>=70&&!state.win;
  $('btnIgnite').disabled=!state.ready;
  var cam=$('protonCam');
  if(state.win){cam.textContent='✨ Fused! 4 protons → 1 helium + energy!';}
  else if(state.count<4){cam.textContent='🔴 Bring all 4 hydrogen nuclei into the chamber first! ('+state.count+'/4)';}
  else if(!state.ready){
    cam.textContent='🔴⚡🔴 Both protons are positive (+), so they push each other away! Make it HOTTER and DENSER to squeeze them together…';
  }else{
    cam.textContent='✨ Hot and squished enough — quantum tunneling lets them touch! Press IGNITE!';
  }
}

function setTemp(v){state.temp=Math.max(0,Math.min(100,Math.round(v)));updateChamberPanel();}
function setDens(v){state.dens=Math.max(0,Math.min(100,Math.round(v)));updateChamberPanel();}

function ignite(){
  if(state.mode!=='chamber'||state.win||!state.ready)return;
  state.fusing=0.0001;
  state.flashT=0.9;
  sfx.ignite();
  $('btnIgnite').disabled=true;
  $('protonCam').textContent='💥 FUSION!';
}

function winSequence(){
  state.win=true;state.fusing=0;
  heliumOrb=new THREE.Group();
  var core=new THREE.Mesh(new THREE.SphereGeometry(0.85,18,14),new THREE.MeshBasicMaterial({map:canvasTex(128,function(g,s){
    g.fillStyle='#ffd75e';g.beginPath();g.arc(s/2,s/2,s/2,0,Math.PI*2);g.fill();
    g.fillStyle='#fff';g.font='900 60px Trebuchet MS,sans-serif';g.textAlign='center';g.textBaseline='middle';
    g.fillText('He',s/2,s/2+3);
  })}));
  heliumOrb.add(core);
  var halo=new THREE.Sprite(new THREE.SpriteMaterial({map:radialTex('rgba(255,230,140,0.95)','rgba(255,190,60,0)'),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));
  halo.scale.set(4.5,4.5,1);heliumOrb.add(halo);
  heliumOrb.position.copy(ringGroup.position);
  scene.add(heliumOrb);
  ringOrbs.forEach(function(o){o.visible=false;});
  ringSlots.forEach(function(s){s.visible=false;});
  var colors=[0xff5d8f,0xffb02e,0x37c871,0x4aa8ff,0xb06bff,0xffe066];
  for(var b=0;b<5;b++){
    particles.spawn(ringGroup.position,new THREE.Color(colors[b%6]),60,7+b*1.5,1.4,3);
  }
  shockwave.material.opacity=0.9;
  starInSky.visible=true;starInSky.position.set(CHAMBER.x,6,CHAMBER.z);
  chamberLight.intensity=4;chamberLight.color.set(0xffe9a8);
  scene.fog.color.set(0xffe8c8);
  $('flash').style.opacity=0.85;
  sfx.win();
  $('chamberControls').classList.add('hidden');
  $('celebrate').classList.remove('hidden');
  updateHUD();rebuildInteractables();
}

function restart(){
  state.mode='roam';state.count=0;state.temp=0;state.dens=0;state.ready=false;state.win=false;state.fusing=0;
  state.yaw=0;state.pitch=0.42;state.dist=10.5;
  player.position.set(0,0,6);player.rotation.y=Math.PI;
  protons.forEach(function(p){
    p.taken=false;p.mesh.visible=true;p.mesh.scale.setScalar(1);p.mesh.position.copy(p.base);
  });
  ringOrbs.forEach(function(o){o.visible=false;});
  ringSlots.forEach(function(s){s.visible=true;});
  if(heliumOrb){scene.remove(heliumOrb);heliumOrb=null;}
  starInSky.visible=false;
  chamberLight.intensity=1.6;chamberLight.color.set(0x8fd0ff);
  scene.fog.color.set(0xcfe8ff);
  shockwave.material.opacity=0;
  for(var k=0;k<particles.life.length;k++){particles.life[k]=0;particles.pos[k*3+1]=-999;}
  particles.pts.geometry.attributes.position.needsUpdate=true;
  $('panel').classList.add('hidden');
  $('celebrate').classList.add('hidden');
  $('chamberControls').classList.remove('hidden');
  $('flash').style.opacity=0;
  updateChamberPanel();updateHUD();rebuildInteractables();
  toast('Fresh start! Collect 4 hydrogen nuclei! 🔴');
}

function updateHUD(){
  $('hNum').textContent=state.count;
  var o;
  if(state.win)o='You made a star! 🎉';
  else if(state.count>=4)o='Carry them to the Star Chamber! 🔭';
  else o='Find and collect '+(4-state.count)+' more hydrogen!';
  $('objective').textContent=o;
}

var toastTimer=null;
function toast(msg){
  var t=$('toast');t.textContent=msg;t.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer=setTimeout(function(){t.classList.add('hidden');},2600);
}

function doInteract(){
  if(!state.started)return;
  if(state.mode==='chamber'){
    if(state.ready&&!state.win)ignite();
    else if(!state.win)toast(state.count<4?'Collect all 4 hydrogen first! 🔴':'Make it hotter AND denser! 🌡️🧲');
    return;
  }
  var it=nearestInteractable();
  if(it)it.fn();
}

var keys=state.keys;
window.addEventListener('keydown',function(e){
  if(e.repeat)return;
  keys[e.code]=true;
  if(e.code==='KeyE'||e.code==='Enter'){doInteract();e.preventDefault();}
  if(e.code==='Escape'&&state.mode==='chamber'&&!state.win)leaveChamber();
  if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].indexOf(e.code)>=0)e.preventDefault();
});
window.addEventListener('keyup',function(e){keys[e.code]=false;});

var dragging=false,lastX=0,lastY=0,moved=0;
var cv=renderer.domElement;
cv.addEventListener('pointerdown',function(e){
  dragging=true;moved=0;lastX=e.clientX;lastY=e.clientY;
  cv.setPointerCapture(e.pointerId);
});
cv.addEventListener('pointermove',function(e){
  if(!dragging)return;
  var dx=e.clientX-lastX,dy=e.clientY-lastY;
  lastX=e.clientX;lastY=e.clientY;moved+=Math.abs(dx)+Math.abs(dy);
  if(state.mode==='roam'){
    state.yaw-=dx*0.0052;
    state.pitch=Math.max(0.1,Math.min(1.25,state.pitch+dy*0.0042));
  }
});
cv.addEventListener('pointerup',function(e){
  dragging=false;
  if(moved<8&&state.mode==='roam'){
    var it=nearestInteractable();
    if(it)it.fn();
  }
});
cv.addEventListener('wheel',function(e){
  state.dist=Math.max(6,Math.min(17,state.dist+e.deltaY*0.01));
  e.preventDefault();
},{passive:false});

var joyActive=false,joyId=null;
var joyEl=$('joy'),knob=$('knob');
function joyCenter(){var r=joyEl.getBoundingClientRect();return{x:r.left+r.width/2,y:r.top+r.height/2,r:r.width/2};}
joyEl.addEventListener('pointerdown',function(e){joyActive=true;joyId=e.pointerId;joyEl.setPointerCapture(e.pointerId);joyMove(e);e.stopPropagation();});
joyEl.addEventListener('pointermove',function(e){if(joyActive&&e.pointerId===joyId)joyMove(e);});
function joyMove(e){
  var c=joyCenter();
  var dx=e.clientX-c.x,dy=e.clientY-c.y;
  var m=Math.hypot(dx,dy),max=c.r;
  if(m>max){dx*=max/m;dy*=max/m;}
  knob.style.transform='translate(calc(-50% + '+dx+'px), calc(-50% + '+dy+'px))';
  state.joy.x=dx/max;state.joy.y=dy/max;
}
function joyEnd(e){
  if(e.pointerId!==joyId)return;
  joyActive=false;state.joy.x=0;state.joy.y=0;
  knob.style.transform='translate(-50%,-50%)';
}
joyEl.addEventListener('pointerup',joyEnd);
joyEl.addEventListener('pointercancel',joyEnd);
$('btnE').addEventListener('pointerdown',function(e){e.stopPropagation();doInteract();});
$('btnPlay').addEventListener('click',function(){
  state.started=true;
  $('startOverlay').classList.add('hidden');
  ac();sfx.click();
});
$('btnMusic').addEventListener('click',function(){
  state.musicOn=!state.musicOn;
  $('btnMusic').textContent=state.musicOn?'🔊':'🔇';
  if(audio.master)audio.master.gain.value=state.musicOn?0.5:0;
  if(state.musicOn)ac();
});
$('btnHelp').addEventListener('click',function(){$('helpCard').classList.toggle('hidden');});
$('btnRestart').addEventListener('click',function(){restart();});
$('btnLeave').addEventListener('click',function(){if(!state.win||state.mode==='chamber')leaveChamber();});
$('btnAgain').addEventListener('click',function(){restart();});
$('btnExplore').addEventListener('click',function(){$('panel').classList.add('hidden');state.mode='roam';updateHUD();});
$('temp').addEventListener('input',function(e){setTemp(+e.target.value);});
$('dens').addEventListener('input',function(e){setDens(+e.target.value);});
$('tempUp').addEventListener('click',function(){setTemp(state.temp+10);});
$('tempDown').addEventListener('click',function(){setTemp(state.temp-10);});
$('densUp').addEventListener('click',function(){setDens(state.dens+10);});
$('densDown').addEventListener('click',function(){setDens(state.dens-10);});
$('btnIgnite').addEventListener('click',function(){ignite();});

if(matchMedia('(pointer:coarse)').matches||('ontouchstart' in window)){
  document.body.classList.add('touch');
}
window.addEventListener('pointerdown',function once(){ac();},{once:true});

window.addEventListener('resize',function(){
  camera.aspect=window.innerWidth/window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth,window.innerHeight);
});

var clock=new THREE.Clock();
var fpsBuf=[];
function animate(){
  requestAnimationFrame(animate);
  var dt=Math.min(0.05,clock.getDelta());
  var now=performance.now();
  fpsBuf.push(now);while(fpsBuf.length&&fpsBuf[0]<now-5000)fpsBuf.shift();
  var t=clock.elapsedTime;

  if(state.started){
    var ix=0,iz=0;
    if(keys.KeyW)iz-=1;
    if(keys.KeyS)iz+=1;
    if(keys.KeyA)ix-=1;
    if(keys.KeyD)ix+=1;
    ix+=state.joy.x;iz+=state.joy.y;
    if(keys.ArrowLeft)state.yaw+=1.9*dt;
    if(keys.ArrowRight)state.yaw-=1.9*dt;
    if(keys.ArrowUp)state.pitch=Math.max(0.1,Math.min(1.25,state.pitch+1.2*dt));
    if(keys.ArrowDown)state.pitch=Math.max(0.1,Math.min(1.25,state.pitch-1.2*dt));
    var len=Math.hypot(ix,iz);
    if(len>1){ix/=len;iz/=len;}
    var sp=state.mode==='roam'?6.2:0;
    var sin=Math.sin(state.yaw),cos=Math.cos(state.yaw);
    var wx=(ix*cos-iz*sin),wz=(ix*sin+iz*cos);
    state.vel.x+= (wx*sp-state.vel.x)*Math.min(1,dt*10);
    state.vel.z+= (wz*sp-state.vel.z)*Math.min(1,dt*10);
    player.position.x+=state.vel.x*dt;
    player.position.z+=state.vel.z*dt;
    var pr=Math.hypot(player.position.x,player.position.z);
    var maxR=FLAT_R-1.1;
    if(pr>maxR){player.position.x*=maxR/pr;player.position.z*=maxR/pr;}
    colliders.forEach(function(c){
      var dx=player.position.x-c.x,dz=player.position.z-c.z;
      var d=Math.hypot(dx,dz),min=c.r+0.55;
      if(d<min&&d>0.0001){player.position.x=c.x+dx/d*min;player.position.z=c.z+dz/d*min;}
    });
    player.position.y=islandHeight(Math.hypot(player.position.x,player.position.z));
    state.moving=Math.hypot(state.vel.x,state.vel.z)>0.6;
    if(state.moving){
      var want=Math.atan2(state.vel.x,state.vel.z);
      var dy=want-player.rotation.y;
      while(dy>Math.PI)dy-=Math.PI*2;
      while(dy<-Math.PI)dy+=Math.PI*2;
      player.rotation.y+=dy*Math.min(1,dt*12);
      state.walkT+=dt*10;
    }else{
      state.walkT+=dt*2;
    }
    var bob=state.moving?Math.abs(Math.sin(state.walkT))*0.09:Math.sin(t*2.2)*0.03;
    playerParts.body.position.y=0.66+bob;
    playerParts.body.scale.y=1.12+(state.moving?-Math.abs(Math.sin(state.walkT))*0.05:Math.sin(t*2.2)*0.015);
    playerParts.armL.rotation.x=state.moving?Math.sin(state.walkT)*0.7:-0.15+Math.sin(t*2.2)*0.08;
    playerParts.armR.rotation.x=state.moving?-Math.sin(state.walkT)*0.7:0.15-Math.sin(t*2.2)*0.08;
    playerParts.footL.position.z=state.moving?Math.sin(state.walkT)*0.12:0.05;
    playerParts.footR.position.z=state.moving?-Math.sin(state.walkT)*0.12:0.05;
  }

  protons.forEach(function(p,i){
    if(p.taken)return;
    p.mesh.position.y=p.base.y+Math.sin(t*2+p.ph)*0.18;
    p.mesh.rotation.y=t*1.6+p.ph;
    p.mesh.children[1].material.opacity=0.65+Math.sin(t*3+p.ph)*0.3;
  });

  if(state.mode==='chamber'){
    var ringR=THREE.MathUtils.lerp(2.6,0.9,state.dens/100);
    var spin=THREE.MathUtils.lerp(0.5,3.4,state.temp/100);
    var jit=THREE.MathUtils.lerp(0.04,0.42,state.temp/100);
    var repelMin=0.95;
    for(var i=0;i<4;i++){
      if(!ringOrbs[i].visible)continue;
      var a=i/4*Math.PI*2+t*spin;
      var jx=(Math.sin(t*7+i*2.3)*jit),jy=(Math.cos(t*6+i*1.7)*jit),jz=(Math.sin(t*8+i*3.1)*jit);
      var ox=Math.cos(a)*ringR+jx,oz=Math.sin(a)*ringR+jz,oy=Math.sin(t*5+i)*jit*0.6;
      ringOrbs[i].position.set(ox,oy,oz);
      ringOrbs[i].rotation.y=t*2+i;
    }
    for(var a2=0;a2<4;a2++){
      for(var b2=a2+1;b2<4;b2++){
        if(!ringOrbs[a2].visible||!ringOrbs[b2].visible)continue;
        var d=ringOrbs[a2].position.distanceTo(ringOrbs[b2].position);
        if(d<repelMin){
          var push=(repelMin-d)*0.5;
          var dir=ringOrbs[a2].position.clone().sub(ringOrbs[b2].position).normalize();
          ringOrbs[a2].position.addScaledVector(dir,push);
          ringOrbs[b2].position.addScaledVector(dir,-push);
          if(state.repelT<=0){state.repelT=0.5;sfx.boing();}
        }
      }
    }
    if(state.repelT>0)state.repelT-=dt;
    if(state.fusing>0){
      state.fusing+=dt/1.4;
      var k=Math.min(1,state.fusing);
      for(var f=0;f<4;f++){
        if(!ringOrbs[f].visible)continue;
        var a3=f/4*Math.PI*2+t*spin*2;
        var rr=THREE.MathUtils.lerp(ringR,0,k);
        ringOrbs[f].position.set(Math.cos(a3+t*6*k)*rr*Math.max(0.05,1-k),Math.sin(t*9)*0.2*(1-k),Math.sin(a3+t*6*k)*rr*Math.max(0.05,1-k));
      }
      if(k>=1){winSequence();}
    }
    var wantPos=new THREE.Vector3(CHAMBER.x,3.0,CHAMBER.z+3.4);
    var wantLook=new THREE.Vector3(CHAMBER.x,2.3,CHAMBER.z);
    state.camPos.lerp(wantPos,Math.min(1,dt*4));
    state.camTarget.lerp(wantLook,Math.min(1,dt*4));
    camera.position.copy(state.camPos);
    camera.lookAt(state.camTarget);
    if(heliumOrb){
      heliumOrb.rotation.y=t*1.2;
      var s=1+Math.sin(t*4)*0.08;
      heliumOrb.scale.set(s,s,s);
    }
    if(state.win&&starInSky.visible){
      starInSky.position.y=Math.min(42,starInSky.position.y+dt*4);
      var sp2=1+Math.sin(t*5)*0.15;
      starInSky.scale.set(sp2,sp2,sp2);
      if(Math.random()<dt*8){
        particles.spawn(starInSky.position,new THREE.Color(0xfff2b0),6,2,1,1);
      }
    }
    if(shockwave.material.opacity>0){
      shockwave.material.opacity-=dt*1.4;
      var sr=1+(1-shockwave.material.opacity)*9;
      shockwave.scale.set(sr,sr,sr);
    }
  }else{
    var cx=player.position.x+Math.sin(state.yaw)*Math.cos(state.pitch)*state.dist;
    var cz=player.position.z+Math.cos(state.yaw)*Math.cos(state.pitch)*state.dist;
    var cy=player.position.y+1.4+Math.sin(state.pitch)*state.dist;
    state.camPos.set(cx,Math.max(cy,1.2),cz);
    state.camTarget.set(player.position.x,player.position.y+1.7,player.position.z);
    camera.position.copy(state.camPos);
    camera.lookAt(state.camTarget);
  }

  clouds.forEach(function(c,i){
    c.position.x+=dt*(0.6+i*0.13);
    if(c.position.x>140)c.position.x=-140;
  });
  fireflies.forEach(function(f){
    f.a+=dt*0.4;
    f.sp.position.set(Math.cos(f.a)*f.r*0.9,1.2+Math.sin(f.a*1.7+f.ph)*0.8,Math.sin(f.a)*f.r*0.9);
    f.sp.material.opacity=0.5+Math.sin(t*3+f.ph)*0.4;
  });
  water.material.uniforms.uTime.value=t;
  particles.update(dt);
  if(state.flashT>0){
    state.flashT-=dt;
    $('flash').style.opacity=Math.max(0,state.flashT);
  }

  var it=state.started&&state.mode==='roam'?nearestInteractable():null;
  if(it){
    $('prompt').classList.remove('hidden');
    $('promptText').textContent=it.label;
  }else{
    $('prompt').classList.add('hidden');
  }
  if(state.mode==='roam'&&state.started){
    protons.forEach(function(p){
      if(p.taken)return;
      var d=Math.hypot(player.position.x-p.base.x,player.position.z-p.base.z);
      p.mesh.children[0].scale.setScalar(d<3.6?1.25:1);
    });
  }

  musicTick(dt);
  renderer.render(scene,camera);
}
animate();
updateHUD();rebuildInteractables();updateChamberPanel();
state.camPos.set(0,5.4,16);

window.__nursery={
  errors:errors,
  get ready(){return state.started;},
  start:function(){if(!state.started)$('btnPlay').click();},
  get state(){return {mode:state.mode,count:state.count,temp:state.temp,dens:state.dens,ready:state.ready,win:state.win,started:state.started,
    player:{x:player.position.x,y:player.position.y,z:player.position.z},yaw:state.yaw,pitch:state.pitch,
    cam:{x:camera.position.x,y:camera.position.y,z:camera.position.z},protonCount:protons.filter(function(p){return !p.taken;}).length,
    particlesAlive:(function(){var n=0;for(var k=0;k<particles.life.length;k++)if(particles.life[k]>0)n++;return n;})()};},
  protonSpots:PROTON_SPOTS.map(function(p){return [p[0],p[1]];}),
  chamber:[CHAMBER.x,CHAMBER.z+4.6],
  teleport:function(x,z){player.position.set(x,islandHeight(Math.hypot(x,z)),z);},
  pressE:function(){doInteract();},
  setTemp:setTemp,setDens:setDens,ignite:ignite,restart:restart,leaveChamber:leaveChamber,
  enterChamber:enterChamber,
  fps:function(){if(fpsBuf.length<2)return 0;var span=(fpsBuf[fpsBuf.length-1]-fpsBuf[0])/1000;return (fpsBuf.length-1)/span;},
  panelOpen:function(){return !$('panel').classList.contains('hidden');},
  igniteEnabled:function(){return !$('btnIgnite').disabled;},
  promptVisible:function(){return !$('prompt').classList.contains('hidden');},
  promptText:function(){return $('promptText').textContent;},
  toastText:function(){return $('toast').textContent;},
  camText:function(){return $('protonCam').textContent;},
  overlayVisible:function(){return !$('startOverlay').classList.contains('hidden');},
  dom:function(id){return $(id);},
  debugOrbs:function(){
    function proj(o){
      if(!o||!o.visible)return null;
      var w=o.getWorldPosition(new THREE.Vector3());
      var v=w.clone().project(camera);
      return {x:Math.round((v.x*0.5+0.5)*window.innerWidth),y:Math.round((-v.y*0.5+0.5)*window.innerHeight),z:+v.z.toFixed(3)};
    }
    return {orbs:ringOrbs.map(proj),helium:proj(heliumOrb),star:proj(starInSky)};
  }
};
})();
