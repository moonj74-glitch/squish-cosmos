/* A do-nothing stand-in for three.js so the 3D world's menus, panels, keys and saves can run in jsdom (no WebGL here).
   Scene objects keep real children/parents; everything else answers with a harmless stand-in. */
(function(){
 function mk(name){
  const store={};const fn=function(){};let prox;
  const h={
   get(t,k){
    if(k===Symbol.toPrimitive)return (hint)=>hint==='string'?'':0;
    if(k===Symbol.iterator)return function*(){};
    if(k==='then')return undefined;
    if(k==='toString'||k==='valueOf')return ()=>0;
    if(k==='length'||k==='count')return 0;
    if(typeof k==='symbol')return undefined;
    if(k in store)return store[k];
    const c=mk(name+'.'+String(k));store[k]=c;return c;},
   set(t,k,v){store[k]=v;return true;},
   apply(){return mk(name+'()');},
   construct(){return mk('new '+name);},
  };
  prox=new Proxy(fn,h);return prox;}
 const wrap=o=>new Proxy(o,{get(t,k,r){if(k in t||typeof k==='symbol')return Reflect.get(t,k,r);if(k==='then')return undefined;if(/^is[A-Z]/.test(k))return false;const c=mk(String(k));t[k]=c;return c;}});
 class Vec{constructor(x=0,y=0,z=0,w=0){this.x=x;this.y=y;this.z=z;this.w=w;}set(x,y,z,w){this.x=+x||0;this.y=+y||0;this.z=+z||0;if(w!=null)this.w=w;return this;}
  copy(v){if(v){this.x=+v.x||0;this.y=+v.y||0;this.z=+v.z||0;}return this;}clone(){return wrap(new Vec(this.x,this.y,this.z,this.w));}
  setScalar(s){this.x=this.y=this.z=s;return this;}add(v){this.x+=+v.x||0;this.y+=+v.y||0;this.z+=+v.z||0;return this;}sub(v){this.x-=+v.x||0;this.y-=+v.y||0;this.z-=+v.z||0;return this;}
  multiplyScalar(s){this.x*=s;this.y*=s;this.z*=s;return this;}length(){return Math.hypot(this.x,this.y,this.z);}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z;}
  normalize(){const l=this.length()||1;return this.multiplyScalar(1/l);}distanceTo(v){return Math.hypot(this.x-v.x,this.y-v.y,this.z-v.z);}distanceToSquared(v){return (this.x-v.x)**2+(this.y-v.y)**2+(this.z-v.z)**2;}
  lerp(v,a){this.x+=(v.x-this.x)*a;this.y+=(v.y-this.y)*a;this.z+=(v.z-this.z)*a;return this;}addScaledVector(v,s){this.x+=v.x*s;this.y+=v.y*s;this.z+=v.z*s;return this;}
  dot(v){return this.x*v.x+this.y*v.y+this.z*v.z;}equals(v){return v&&this.x===v.x&&this.y===v.y&&this.z===v.z;}toArray(){return [this.x,this.y,this.z];}}
 class Color{constructor(){this.r=1;this.g=1;this.b=1;}set(){return this;}setHex(){return this;}setHSL(){return this;}setRGB(r,g,b){this.r=r;this.g=g;this.b=b;return this;}copy(){return this;}clone(){return wrap(new Color());}lerp(){return this;}multiplyScalar(){return this;}getHex(){return 0xffffff;}getHexString(){return 'ffffff';}offsetHSL(){return this;}lerpColors(){return this;}getHSL(t){return Object.assign(t||{},{h:0,s:0,l:1});}}
 class Obj{constructor(geometry,material){this.children=[];this.parent=null;this.position=wrap(new Vec());this.rotation=wrap(new Vec());this.scale=wrap(new Vec(1,1,1));this.visible=true;this.userData={};this.isObject3D=true;this.name='';if(geometry!==undefined)this.geometry=geometry;if(material!==undefined)this.material=material;}
  add(...os){for(const o of os){if(!o)continue;if(o.parent&&o.parent.remove)o.parent.remove(o);o.parent=this;this.children.push(o);}return this;}
  remove(...os){for(const o of os){const i=this.children.indexOf(o);if(i>=0){this.children.splice(i,1);o.parent=null;}}return this;}
  clear(){this.children.slice().forEach(c=>this.remove(c));return this;}removeFromParent(){if(this.parent)this.parent.remove(this);return this;}
  traverse(cb){cb(this);for(const c of this.children.slice())c.traverse&&c.traverse(cb);}traverseVisible(cb){this.traverse(cb);}
  getObjectByName(n){let f;this.traverse(o=>{if(!f&&o.name===n)f=o;});return f;}
  updateMatrixWorld(){}updateMatrix(){}lookAt(){}clone(){const c=wrap(new this.constructor(this.geometry,this.material));return c;}
  getWorldPosition(v){return (v||wrap(new Vec())).copy(this.position);}}
 const O=(flag)=>class extends Obj{constructor(a,b,c){super(a,b);if(flag)this[flag]=true;if(flag==='isInstancedMesh')this.count=c||0;}};
 class Mat{constructor(p){Object.assign(this,{transparent:false,map:null,color:wrap(new Color()),emissive:wrap(new Color()),opacity:1,side:0},p||{});for(const k of ['color','emissive','specular'])if(p&&p[k]!=null&&!(p[k] instanceof Color))this[k]=wrap(new Color());}clone(){return wrap(new this.constructor(this));}dispose(){}setValues(p){Object.assign(this,p);}}
 const T=mk('THREE');
 const real={Vector2:Vec,Vector3:Vec,Vector4:Vec,Euler:Vec,Quaternion:Vec,Color,Object3D:O(),Group:O('isGroup'),Scene:O('isScene'),Mesh:O('isMesh'),InstancedMesh:O('isInstancedMesh'),SkinnedMesh:O('isMesh'),
  Points:O('isPoints'),Line:O('isLine'),LineSegments:O('isLine'),LineLoop:O('isLine'),Sprite:O('isSprite'),Bone:O(),LOD:O(),
  PerspectiveCamera:O('isCamera'),OrthographicCamera:O('isCamera'),AmbientLight:O('isLight'),DirectionalLight:O('isLight'),HemisphereLight:O('isLight'),PointLight:O('isLight'),SpotLight:O('isLight')};
 const store={};
 for(const [k,C] of Object.entries(real))store[k]=new Proxy(C,{construct(t,a){return wrap(new t(...a));},get(t,k2){return k2 in t?t[k2]:undefined;}});
 for(const k of ['MeshBasicMaterial','MeshLambertMaterial','MeshStandardMaterial','MeshPhongMaterial','MeshToonMaterial','MeshPhysicalMaterial','MeshMatcapMaterial','MeshNormalMaterial','MeshDepthMaterial','PointsMaterial','LineBasicMaterial','LineDashedMaterial','SpriteMaterial','ShaderMaterial','RawShaderMaterial','ShadowMaterial','Material'])
  store[k]=new Proxy(class extends Mat{},{construct(t,a){return wrap(new t(...a));}});
 window.THREE=new Proxy(T,{get(t,k){if(k in store)return store[k];return t[k];}});
})();
