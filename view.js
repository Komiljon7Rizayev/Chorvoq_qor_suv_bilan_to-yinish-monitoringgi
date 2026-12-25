/* Zoom, picking and frame pacing. The point under the cursor is found by walking along the ray over the ground heights (inside and outside the catchment), so no click or wheel turn has to test millions of triangles. */
{ /* same normals as three.js computes (sum of face normals), on plain arrays */
  const old=THREE.BufferGeometry.prototype.computeVertexNormals;
  THREE.BufferGeometry.prototype.computeVertexNormals=function(){ const I=this.index&&this.index.array,A=this.attributes.position,P=A&&A.array; if(!I||!(P instanceof Float32Array)||A.isInterleavedBufferAttribute)return old.call(this);
    const N=new Float32Array(P.length); for(let i=0;i<I.length;i+=3){ const a=I[i]*3,b=I[i+1]*3,c=I[i+2]*3,ux=P[c]-P[b],uy=P[c+1]-P[b+1],uz=P[c+2]-P[b+2],vx=P[a]-P[b],vy=P[a+1]-P[b+1],vz=P[a+2]-P[b+2],x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx; N[a]+=x;N[a+1]+=y;N[a+2]+=z;N[b]+=x;N[b+1]+=y;N[b+2]+=z;N[c]+=x;N[c+1]+=y;N[c+2]+=z; }
    for(let i=0;i<N.length;i+=3){ const l=Math.sqrt(N[i]*N[i]+N[i+1]*N[i+1]+N[i+2]*N[i+2])||1; N[i]/=l;N[i+1]/=l;N[i+2]/=l; } this.setAttribute("normal",new THREE.BufferAttribute(N,3)); }; }
/* pictures are unpacked in the background, not in the middle of a frame (same pixels) */
if(window.createImageBitmap){ const old=THREE.TextureLoader.prototype.load; THREE.TextureLoader.prototype.load=function(url,ok,pr,er){ if(typeof loader!=="undefined"&&this===loader||/^(data|blob):/.test(url))return old.call(this,url,ok,pr,er); const t=new THREE.Texture();
    fetch(url).then(r=>{if(!r.ok)throw new Error(url+" "+r.status); return r.blob();}).then(b=>createImageBitmap(b,{imageOrientation:t.flipY?"flipY":"none",premultiplyAlpha:"none"})).then(i=>{ t.image=i; t.flipY=false; t.format=/\.jpe?g(\?|$)/.test(url)&&t.format===THREE.RGBAFormat?THREE.RGBFormat:t.format; t.needsUpdate=true; if(ok)ok(t); },e=>{ const q=old.call(new THREE.TextureLoader(),url,()=>{t.image=q.image; t.needsUpdate=true; if(ok)ok(t);},pr,er); }); return t; }; }
const VIEW={zg:0,P:null,mx:-1,my:-1,act:0,seen:0,last:0,ema:16,s:1,still:0,d2:0,
  ground(x,z){ const on=SUV.on; if(!SUV.b||!SUV.H||typeof HGT==="undefined"||!HGT)return -1e9; if(on)return SUV.inBox(x,z)?SUV.srf(x,z)*SUV.g.scale.y:-1e9; return Math.abs(x)<META.width_m/2000&&Math.abs(z)<META.height_m/2000?SUV.srf(x,z):WORLD.on?WORLD.hgt(x,z)??-1.2:-1e9; },
  /* first point where the ray meets the ground, or null */
  hit(o,d){ let t=0,p=0; for(let i=0;i<900&&t<900;i++){ const y=o.y+d.y*t,h=y-this.ground(o.x+d.x*t,o.z+d.z*t); if(h<=0){ let a=p,b=t; for(let j=0;j<22;j++){const m=(a+b)/2; if(o.y+d.y*m-this.ground(o.x+d.x*m,o.z+d.z*m)>0)a=m; else b=m;} const q=o.clone().addScaledVector(d,b); return q.y<-3?null:(q.$t=b,q); }
      if(y<-3||(y>12&&d.y>=0))return null; p=t; t+=Math.max(0.004+t*0.0006,Math.min(h,60)*0.30); } return null; },
  dir(x,y){ const r=$("gl").getBoundingClientRect(); return new THREE.Vector3((x-r.left)/r.width*2-1,-(y-r.top)/r.height*2+1,0.5).unproject(camera).sub(camera.position).normalize(); },
  at(x,y){ const o=camera.position,d=this.dir(x,y),G=this.hit(o,d); if(mat.uniforms.showWater.value>0.5&&SUV.b&&d.y<0){ const k=SUV.on?SUV.g.scale.y:1,t=(SUV.y(SUV.lvl)*k-o.y)/d.y; if(t>0&&(!G||t<G.$t)){ const q=o.clone().addScaledVector(d,t); if(SUV.inBox(q.x,q.z)&&SUV.hz(q.x,q.z)<SUV.lvl&&SUV.isWat(q.x,q.z)){q.$w=true; q.$t=t; return q;} } } return G; },
  /* the point the camera turns around lies on the ground in the middle of the screen; the picture does not change */
  anchor(){ const c=camera.position,t=controls.target,d=t.clone().sub(c),l=d.length(); if(l<1e-6)return; d.divideScalar(l); const G=this.hit(c,d); const w=G?null:WORLD.plane(c,d); if(w)t.copy(w); if(G&&G.$t>0.01)t.copy(c).addScaledVector(d,Math.min(400,G.$t)); },
  move(f,P){ const c=camera.position,t=controls.target; c.sub(P).multiplyScalar(f).add(P); t.sub(P).multiplyScalar(f).add(P); dirty=true; },
  /* zoom by the factor f towards P; closer than 120 m it only stops, it never pushes away */
  zoom(f,P){ const d=camera.position.distanceTo(P); let n=d*f; if(f<1)n=Math.max(n,Math.min(d,0.12)); else n=Math.min(n,Math.max(d,WORLD.far())); if(Math.abs(n/d-1)<1e-5)return false; this.move(n/d,P); return true; },
  far(x,y){ const w=WORLD.plane(camera.position,this.dir(x,y)); if(w)return w; return camera.position.clone().addScaledVector(this.dir(x,y),Math.max(0.5,camera.position.distanceTo(controls.target))); },
  wheel(e){ e.preventDefault(); cancelAnimationFrame(anim); homeV=false; const v=Math.max(-0.5,Math.min(0.5,e.deltaY*(e.deltaMode===1?0.05:e.deltaMode===2?0.5:0.0016))); if(v*this.zg<0)this.zg=0; this.zg=Math.max(-1.6,Math.min(1.6,this.zg+v));
    if(!this.P||Math.hypot(e.clientX-this.mx,e.clientY-this.my)>4){ this.P=this.at(e.clientX,e.clientY)||this.far(e.clientX,e.clientY); this.mx=e.clientX; this.my=e.clientY; } this.wake(); },
  pinch(e){ if(e.touches.length!==2){this.d2=0; return;} const [a,b]=e.touches,l=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY),x=(a.clientX+b.clientX)/2,y=(a.clientY+b.clientY)/2; if(e.type==="touchstart"||!this.d2){ this.d2=l; this.P2=this.at(x,y)||this.far(x,y); cancelAnimationFrame(anim); homeV=false; return; }
    if(Math.abs(l-this.d2)>1){ this.zoom(Math.max(0.7,Math.min(1.4,this.d2/l)),this.P2); this.d2=l; this.wake(); } },
  wake(){ this.act=performance.now(); },
  init(cv){ cv.addEventListener("wheel",e=>this.wheel(e),{passive:false}); for(const n of ["touchstart","touchmove","touchend","touchcancel"])cv.addEventListener(n,e=>{this.wake(); this.pinch(e); if(n==="touchend"&&!e.touches.length)this.anchor();},{passive:true});
    controls.minDistance=0.02; controls.maxDistance=4e4; cv.addEventListener("pointerdown",()=>{this.zg=0; this.P=null; this.anchor();},true); for(const n of ["pointerdown","pointermove","keydown","click"])addEventListener(n,()=>{this.wake(); this.seen=this.act;},{passive:true,capture:true}); },
  /* leaves by the date shown (typical year of the foothills, not a measurement); snow on the branches while snow lies in the valley */
  season(){ if(typeof months==="undefined"||!months||!mat)return; const m=months[idx],S=[0,0,0.10,0.55,1,1,1,0.95,0.80,0.45,0.10,0],d=DAY.on?(DAY.d-15)/30:0,i=m.m-1,j=(i+(d<0?11:1))%12,v=S[i]+(S[j]-S[i])*Math.abs(d),U=mat.uniforms; let s=0; const D=DAY.D; if(D&&DAY.on&&D.sn){ const o=DAY.off[m.k]; if(o){ const n=D.sn[o[0]+DAY.d-1]; s=Math.max(0,Math.min(1,(n-8600)/900)); } } else s=Math.max(0,Math.min(1,((m.snow_km2||0)-8600)/900));
    if(Math.abs(U.sea.value-v)>1e-3||SUV.sht&&Math.abs(SUV.sht.value-s)>1e-3){ U.sea.value=v; if(SUV.sht)SUV.sht.value=s; dirty=true; } },
  ratio(){ return Math.min(1.25,devicePixelRatio); },
  size(k){ this.s=k; renderer.setPixelRatio(this.ratio()*k); dirty=true; },
  /* one frame. Something moves: every screen refresh. Only the water moves: 24 frames a second; the window is not in use: 12. */
  frame(now){ const idle=now-this.act>1200&&!dirty&&!this.zg&&!controls.autoRotate; if(idle&&now-this.last<(document.hasFocus()||now-this.seen<5000?40:82))return; const gap=now-this.last; this.last=now;
    if(this.zg){ const st=this.zg*(1-Math.exp(-Math.min(0.05,gap/1000)*13)),v=Math.abs(this.zg)<0.004?this.zg:st; this.zg-=v; if(!this.zoom(Math.exp(v),this.P))this.zg=0; if(!this.zg){this.anchor(); this.P=null;} this.act=now; }
    const c=camera.position,k0=this.k||"",k=[c.x,c.y,c.z,controls.target.x,controls.target.z].map(v=>v.toFixed(3)).join(); this.k=k; const mv=k!==k0; if(mv){this.act=now; this.still=now;}
    /* a busy graphics card: fewer pixels only while the picture is moving, full sharpness as soon as it stands still */
    if(mv&&gap<400){ this.ema+=(gap-this.ema)*0.12; if(this.ema>27&&this.s>0.62&&now-(this.sc||0)>450){ this.sc=now; this.size(Math.max(0.6,this.s*0.8)); this.ema=20; } } else if(this.s<1&&now-this.still>260){ this.size(1); this.ema=16; }
    LVL.tick(now); SUV.tick(now); DAY.tick(now); this.season(); const ch=controls.update(),up=keepAbove(); if(ch||up||dirty||controls.autoRotate){ dirty=false; WORLD.draw(); placeLabels(); placePop(); } } };
