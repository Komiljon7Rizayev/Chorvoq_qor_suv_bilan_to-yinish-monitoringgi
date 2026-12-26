/* 3D reservoir + snowmelt effects for the portal.
   Water level follows the measured surface area (level-area curve); bed, snow thickness and stream speed are illustrative. */
const SUV_T={
 uz:{blk:"Suv ombori 3D",bT:"Sath – maydon – hajm egri çiziği",bL:"Suv sathi",bV:"Hajm",bA:"Maydon",bF:"Tölganlik",bM:"mln m³",bCur:"oydagi holat",bMan:"qölda tanlangan sath",
  bN:"Maydon sun'iy yöldoşdan ölçangan. Sath, hajm va ombor tubi taxminiy hisoblangan.",mlt:"Qor erişi",lgRiv:"suv keltiradigan daryolar",lgFlow:"erigan qor suvi oqimi",lgFx:"Daryo qalinligi – qor erişiga qarab nisbiy; oylar orasi – model",wl:"suv sathi (taxminiy)",vol:"Hajm",ar:"Maydon"},
 en:{blk:"Reservoir 3D",bT:"Level – area – volume curve",bL:"Water level",bV:"Volume",bA:"Area",bF:"Fullness",bM:"million m³",bCur:"month shown",bMan:"level set by hand",
  bN:"Area is measured from satellite. Level, volume and the reservoir bed are estimates.",mlt:"Snowmelt",lgRiv:"inflowing rivers",lgFlow:"meltwater flow",lgFx:"River width: relative to snowmelt; between months – model",wl:"water level (estimate)",vol:"Volume",ar:"Area"},
 ru:{blk:"Водохранилище 3D",bT:"Кривая уровень – площадь – объём",bL:"Уровень воды",bV:"Объём",bA:"Площадь",bF:"Наполнение",bM:"млн м³",bCur:"показанный месяц",bMan:"уровень задан вручную",
  bN:"Площадь измерена по спутнику. Уровень, объём и дно водохранилища – оценка.",mlt:"Таяние снега",lgRiv:"питающие реки",lgFlow:"сток талой воды",lgFx:"Ширина рек – по таянию снега (относительно); между месяцами – модель",wl:"уровень воды (оценка)",vol:"Объём",ar:"Площадь"}};
const GL_NOISE=`
float h21(vec2 p){p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y);}
float vns(vec2 p){vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=0.5,s=0.0; for(int i=0;i<4;i++){s+=a*vns(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=0.5;} return s;}`;
const SUV={B:null,H:null,lvl:880,to:880,man:false,on:false,fps:30,last:0,seg:null,
  async load(){
    const j=n=>grab(n,"json"), b=n=>grab(n,"arrayBuffer");
    const [B,h,sj,sp,sm,rj,rp,bd,ofl,dj,db]=await Promise.all([j("data/block.json"),b("data/block.bin?m=1"),j("data/streams.json"),b("data/streams.bin?v=2&m=1"),b("data/streams_flow.bin"),j("data/rivers.json?m=1"),b("data/rivers.bin?v=2&m=1"),j("data/melt_band.json"),j("data/outflow.json?v=5"),j("data/dam.json?v=4"),b("data/dam.bin?v=3")]);
    this.damLoad(dj,db); this.ofl=ofl; this.B=B; this.H=new Int16Array(h); this.sj=sj; this.sp=new Float32Array(sp); this.sm=new Uint8Array(sm); this.rj=rj; this.bd=bd; this.rp=new Float32Array(rp);
    for(const l in SUV_T) Object.assign(T[l],SUV_T[l]);
    B.vA=z=>{const t=(z-B.lo)/(B.hi-B.lo); return B.A0+(B.A1-B.A0)*(t+B.b*t*(1-t));};
    B.vV=z=>{const D=B.hi-B.lo,t=(z-B.lo)/D; return B.V0+D*(B.A0*t+(B.A1-B.A0)*(t*t/2+B.b*(t*t/2-t*t*t/3)));};
    B.vL=a=>{let p=B.lo-10,q=B.hi+4; for(let i=0;i<40;i++){const m=(p+q)/2; B.vA(m)<a?p=m:q=m;} return (p+q)/2;};
  },
  y(z){return (z-META.hmin)/1000*2;},
  box(){const W=META.width_m,Hh=META.height_m,B=this.B; return {x0:(B.x0-META.x0-W/2)/1000,z0:(META.y1-B.y1-Hh/2)/1000,w:B.nx*B.sc/1000,h:B.ny*B.sc/1000};},
  inBox(x,z){const b=this.b; return b&&x>b.x0&&x<b.x0+b.w&&z>b.z0&&z<b.z0+b.h;},
  hz(x,z){ if(this.inDam(x,z)) return this.dzAt(x,z); const B=this.B,b=this.b,c=Math.max(0,Math.min(B.nx-1,Math.round((x-b.x0)/b.w*B.nx-.5))),r=Math.max(0,Math.min(B.ny-1,Math.round((z-b.z0)/b.h*B.ny-.5))); return this.H[r*B.nx+c]/10;},
  /* height of the drawn surface: exact triangle of the block mesh (both densities) or of the main mesh */
  tri(g,c,r,nx,ny){ const c0=Math.max(0,Math.min(nx-2,Math.floor(c))),r0=Math.max(0,Math.min(ny-2,Math.floor(r))),fc=Math.min(1,Math.max(0,c-c0)),fr=Math.min(1,Math.max(0,r-r0)),a=g(c0,r0),b=g(c0+1,r0),d=g(c0,r0+1),e=g(c0+1,r0+1);
    return fc+fr<=1?a+(b-a)*fc+(d-a)*fr:e+(d-e)*(1-fc)+(b-e)*(1-fr);},
  srf(x,z,raw){ if(!raw&&this.inDam(x,z)){ const d=this.D,e=Math.min(x-d.x0,d.x0+d.w-x,z-d.z0,d.z0+d.h-z)/0.06,Y=this.y(this.dzAt(x,z)); if(e>=1)return Y; const k=e*e*(3-2*e); return Y*k+this.srf(x,z,true)*(1-k); } const W=META.width_m/1000,Hh=META.height_m/1000,q=this.low?2:1,mn=()=>this.y(this.tri((i,j)=>HGT[j*q*META.nx+i*q],(x+W/2)/W*(META.nx-1)/q,(z+Hh/2)/Hh*(META.ny-1)/q,Math.floor((META.nx-1)/q)+1,Math.floor((META.ny-1)/q)+1));
    if(!this.inBox(x,z))return mn(); const b=this.b,u=(x-b.x0)/b.w,v=(z-b.z0)/b.h,y=this.bh(x,z); const k=Math.min(1,Math.min(u*b.w,(1-u)*b.w,v*b.h,(1-v)*b.h)/0.7); return k<1?this.y(y)*k+mn()*(1-k):this.y(y);},
  /* polyline -> dense smooth line on the surface; a(i)=[x,z,...] returns values interpolated along it */
  dense(P){ const o=[],n=P.length,ph=innerWidth<=900?2:1; for(let i=0;i<n-1;i++){ const p0=P[Math.max(0,i-1)],p1=P[i],p2=P[i+1],p3=P[Math.min(n-1,i+2)],L=Math.hypot(p2[0]-p1[0],p2[1]-p1[1]); if(L<1e-6)continue;
      const tg=(a,b)=>{const x=b[0]-a[0],z=b[1]-a[1],l=Math.hypot(x,z)||1; return [x/l*L,z/l*L];},m1=tg(p0,p2),m2=tg(p1,p3),k=Math.max(1,Math.ceil(L/((this.inBox(p1[0],p1[1])?0.02:0.05)*ph)));
      for(let j=0;j<k;j++){const t=j/k,t2=t*t,t3=t2*t,a=2*t3-3*t2+1,b=t3-2*t2+t,c=-2*t3+3*t2,d=t3-t2,q=p1.map((v,h)=>h===4?v:v+(p2[h]-v)*t); q[0]=a*p1[0]+b*m1[0]+c*p2[0]+d*m2[0]; q[1]=a*p1[1]+b*m1[1]+c*p2[1]+d*m2[1]; o.push(q);} }
    o.push(P[n-1].slice()); return o;},
  /* height of a line on the ground and its cross slope (rivers only) */
  lay(x,z,ax,az,up,y){ if(up<0.022)return [y+0.003,0]; const w=0.014,l=this.srf(x+ax*w,z+az*w),r=this.srf(x-ax*w,z-az*w); return [Math.max(y,(l+r)/2)+0.003,(l-r)/2/w]; },
  pwc:{value:0.0014},
  /* lines=[[ [x,z,dist,width,link], ... ], ...] -> ribbon geometry */
  ribbon(lines,up){ const D=lines.map(l=>this.dense(l)),n=D.reduce((a,l)=>a+l.length,0),p=new Float32Array(n*6),tn=new Float32Array(n*6),q=new Float32Array(n*6),n3=new Float32Array(n*6),lk=new Uint16Array(n*2),id=[]; let o=0;
    for(const l of D){ const c=l.length,y=l.map(v=>this.srf(v[0],v[1])); for(let i=0;i<c;i++){ const u=Math.max(0,i-2),w=Math.min(c-1,i+2),k=o+i,tx=l[w][0]-l[u][0],tz=l[w][1]-l[u][1],ty=y[w]-y[u],L=Math.hypot(tx,ty,tz)||1;
        const lh=Math.hypot(tx,tz)||1,ax=-tz/lh,az=tx/lh,[y0,sl]=this.lay(l[i][0],l[i][1],ax,az,up,y[i]); for(const s of [0,1]){const j=k*2+s,e=s*2-1; n3.set([ax*e,az*e,sl*e],j*3); p.set([l[i][0],y0,l[i][1]],j*3); tn.set([tx/L,ty/L,tz/L],j*3); q.set([s*2-1,l[i][2],l[i][3]],j*3); lk[j]=Math.round(l[i][4]);}
        if(i<c-1){const a=k*2; id.push(a,a+1,a+2,a+1,a+3,a+2);} } o+=c; }
    const g=new THREE.BufferGeometry(); for(const [k,v,d] of [["position",p,3],["tn",tn,3],["q",q,3],["n3",n3,3],["m0",new Float32Array(n*2),1],["m1",new Float32Array(n*2),1]])g.setAttribute(k,new THREE.BufferAttribute(v,d)); g.setIndex(id); return [g,lk]; },
  redrape(){ this.low=true; { const g=this.dm.geometry; this.dm.geometry=this.damGeo(); g.dispose(); } for(const [g,up] of [[this.st.geometry,0.02],[this.rv.geometry,0.025]]){const a=g.attributes.position,m=g.attributes.n3; for(let i=0;i<a.count;i+=2){const x=a.array[i*3],z=a.array[i*3+2],[y,s]=this.lay(x,z,m.array[i*3+3],m.array[i*3+5-1],up,this.srf(x,z)); a.array[i*3+1]=a.array[i*3+4]=y; m.array[i*3+2]=-s; m.array[i*3+5]=s;} a.needsUpdate=m.needsUpdate=true;} },
  isWat(x,z){const i=texCache["data/block_dom.png"].image,b=this.b; if(!i)return false; if(!this.dg){const c=document.createElement("canvas"); c.width=i.width;c.height=i.height; const g=c.getContext("2d"); g.drawImage(i,0,0); this.dg=g.getImageData(0,0,c.width,c.height);}
    const c=Math.floor((x-b.x0)/b.w*this.dg.width),r=Math.floor((z-b.z0)/b.h*this.dg.height); return this.dg.data[(r*this.dg.width+c)*4]>127;},
  /* ground of the block. Grid points sit on the centres of the height cells, the same places the water uses. Coarse grid (st cells) everywhere, and every cell the lake or its shore can reach is split in four, so that the land and the water meet in one line. */
  grid(st){ if(this.gr&&this.gr.st===st)return this.gr; const B=this.B,ax=n=>{const a=[]; for(let i=0;i<n-1;i+=st)a.push(i); a.push(n-1); return a;},X=ax(B.nx),Y=ax(B.ny),nx=X.length,ny=Y.length,f=new Uint8Array(nx*ny); if(st>1){ const H=this.H; for(let r=1;r<ny-2;r++)for(let c=1;c<nx-2;c++){ if(X[c+1]-X[c]!==st||Y[r+1]-Y[r]!==st)continue; let lo=9e4; for(let q=-st;q<=2*st;q+=1)for(let p=-st;p<=2*st;p+=1){ const k=Math.min(B.ny-1,Math.max(0,Y[r]+q))*B.nx+Math.min(B.nx-1,Math.max(0,X[c]+p)); if(H[k]<lo)lo=H[k]; } if(lo<8960)f[r*nx+c]=1; } } return this.gr={st,X,Y,nx,ny,f}; },

  bx(i){const b=this.b,B=this.B; return i<=0?b.x0:i>=B.nx-1?b.x0+b.w:b.x0+(i+.5)/B.nx*b.w;}, bz(i){const b=this.b,B=this.B; return i<=0?b.z0:i>=B.ny-1?b.z0+b.h:b.z0+(i+.5)/B.ny*b.h;},
  /* drawn height at a place of the block, m */
  bh(x,z){ const G=this.gr||this.grid(this.low||innerWidth<=900?4:2),B=this.B,b=this.b,H=this.H,u=Math.max(0,Math.min(B.nx-1,(x-b.x0)/b.w*B.nx-.5)),v=Math.max(0,Math.min(B.ny-1,(z-b.z0)/b.h*B.ny-.5)),c=Math.min(G.nx-2,Math.floor(u/G.st)),r=Math.min(G.ny-2,Math.floor(v/G.st)); let s=G.f[r*G.nx+c]?G.st/2:G.st,x0=G.f[r*G.nx+c]?Math.min(G.X[c]+s,Math.floor(u/s)*s):G.X[c],y0=G.f[r*G.nx+c]?Math.min(G.Y[r]+s,Math.floor(v/s)*s):G.Y[r]; const x1=Math.min(B.nx-1,x0+s),y1=Math.min(B.ny-1,y0+s),fc=x1>x0?(u-x0)/(x1-x0):0,fr=y1>y0?(v-y0)/(y1-y0):0,h=(i,j)=>H[j*B.nx+i],e=h(x1,y1);
    return (fc+fr<=1?h(x0,y0)*(1-fc-fr)+h(x1,y0)*fc+h(x0,y1)*fr:e+(h(x0,y1)-e)*(1-fc)+(h(x1,y0)-e)*(1-fr))/10; },
  blockGeo(st){ const B=this.B,b=this.b,G=st===1?(g=>{const k=this.gr; this.gr=null; const q=this.grid(1); this.gr=k; return q;})():(this.gr&&this.gr.st!==st?(this.gr=null):0,this.grid(st)),{X,Y,nx,ny,f}=G,h2=st/2,W=META.width_m/1000,Hh=META.height_m/1000,pos=[],uv=[],guv=[],ix=[],M=new Map();
    const put=(i,j)=>{ const x=this.bx(i),z=this.bz(j),e=Math.min(x-b.x0,b.x0+b.w-x,z-b.z0,b.z0+b.h-z),k=Math.max(0,Math.min(1,e/0.7)),y=this.y(this.H[j*B.nx+i]/10)*k+(k<1?hMain(x,z)*(1-k):0); pos.push(x,-z,y); uv.push((x-b.x0)/b.w,1-(z-b.z0)/b.h); guv.push((x+W/2)/W,1-(z+Hh/2)/Hh); return pos.length/3-1; };
    for(let r=0;r<ny;r++)for(let c=0;c<nx;c++)put(X[c],Y[r]); const mid=(i,j)=>{const k=j*B.nx+i; let v=M.get(k); if(v===undefined)M.set(k,v=put(i,j)); return v;};
    for(let r=0;r<ny-1;r++)for(let c=0;c<nx-1;c++){ const a=r*nx+c,p=a+1,d=a+nx,e=d+1; if(st<2){ ix.push(a,d,p,d,e,p); continue; }
      if(f[a]){ const x=X[c],y=Y[r],n=mid(x+h2,y),w=mid(x,y+h2),m=mid(x+h2,y+h2),o=mid(x+st,y+h2),s=mid(x+h2,y+st); for(const [i,j,k,l] of [[a,n,w,m],[n,p,m,o],[w,m,d,s],[m,o,s,e]])ix.push(i,k,j,k,l,j); continue; }
      const N=r&&f[a-nx],S=r<ny-2&&f[a+nx],V=c&&f[a-1],E=c<nx-2&&f[a+1]; if(!(N||S||V||E)){ ix.push(a,d,p,d,e,p); continue; }
      const x=X[c],y=Y[r],L=[a]; if(V)L.push(mid(x,y+h2)); L.push(d); if(S)L.push(mid(x+h2,y+st)); L.push(e); if(E)L.push(mid(x+st,y+h2)); L.push(p); if(N)L.push(mid(x+h2,y)); const m=mid(x+h2,y+h2); for(let i=0;i<L.length;i++)ix.push(m,L[i],L[(i+1)%L.length]); }
    const g=new THREE.BufferGeometry(); g.setAttribute("position",new THREE.BufferAttribute(new Float32Array(pos),3)); g.setAttribute("uv",new THREE.BufferAttribute(new Float32Array(guv),2)); g.setAttribute("luv",new THREE.BufferAttribute(new Float32Array(uv),2));
    g.setIndex(new THREE.BufferAttribute(new Uint32Array(ix),1)); g.computeVertexNormals(); g.$n=[nx,ny]; return g; },
  init(frag,vert){
    this.b=this.box(); const B=this.B,b=this.b,U=mat.uniforms;
    this.damTex(); const hf=new Uint16Array(B.nx*B.ny), f32=new Float32Array(1),i32=new Int32Array(f32.buffer);
    const half=v=>{f32[0]=v; const x=i32[0]; let s=(x>>16)&0x8000,e=((x>>23)&255)-112,m=(x>>13)&0x3ff; return e<=0?s:s|(e<<10)|m;};
    for(let r=0;r<B.ny;r++)for(let c=0;c<B.nx;c++) hf[(B.ny-1-r)*B.nx+c]=half(Math.max(0.01,Math.min(400,this.H[r*B.nx+c]/10-700)));
    const bt=new THREE.DataTexture(hf,B.nx,B.ny,THREE.RedFormat,THREE.HalfFloatType); bt.internalFormat="R16F"; bt.minFilter=bt.magFilter=THREE.LinearFilter; bt.needsUpdate=true;
    this.pm=new THREE.ShaderMaterial({uniforms:{...U,damR:this.dU.damR,hi:{value:tex("img/block.jpg")},bedT:{value:bt},level:{value:880},block:{value:0}},defines:{PATCH:1},extensions:{derivatives:true},vertexShader:vert,fragmentShader:frag});
    this.g=new THREE.Group(); scene.add(this.g);
    this.patch=new THREE.Mesh(this.blockGeo(2),this.pm); this.patch.rotation.x=-Math.PI/2; this.g.add(this.patch);
    // water surface
    this.wm=new THREE.ShaderMaterial({transparent:true,extensions:{derivatives:true},uniforms:{...this.dU,bedT:{value:bt},dom:{value:tex("data/block_dom.png")},level:this.pm.uniforms.level,uTime:U.uTime,light:U.light,showWater:U.showWater,wx:U.wx,uIn:{value:0},rk:{value:new THREE.Vector3(5.5,5.5,1)}},
      vertexShader:`varying vec2 vL; varying vec3 vW; void main(){vL=uv; vec4 w=modelMatrix*vec4(position,1.0); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader:`uniform sampler2D bedT,dom,dbT; uniform vec2 dn; uniform vec4 damR; uniform float level,uTime,showWater; uniform vec3 light,rk; uniform vec4 wx; varying vec2 vL; varying vec3 vW;`+GL_NOISE+`
      float ring(vec2 p,float k){ p*=k; vec2 i=floor(p),f=fract(p)-0.5; float r=h21(i+k),a=fract(uTime*(0.7+0.5*r)+r*9.0); f-=(vec2(h21(i+3.1),h21(i+9.7))-0.5)*0.45; return (1.0-smoothstep(0.0,0.075+0.05*a,abs(length(f)-a*0.34)))*(1.0-a)*smoothstep(-0.05,0.05,wx.z*1.05-h21(i+6.1)); }   // number of rings follows the rain rate
      float fp; float lod(float f){return 1.0-smoothstep(0.12,0.45,f*fp);}   // drop wavelets smaller than a few pixels (no shimmer)
      float drops(vec2 p,float k){ return (ring(p,k)+ring(p+3.7,k*1.37)+ring(p+8.3,k*0.81))*lod(k*1.6); }
      float wave(vec2 p){ float t=uTime; return 0.5+(vns(p*2.1+vec2(t*0.35,t*0.22))-0.5)*0.55*lod(2.1)+(vns(p*4.7+vec2(-t*0.5,t*0.4))-0.5)*0.28*lod(4.7)+(vns(p*11.0+vec2(t*0.9,-t*0.7))-0.5)*0.17*lod(11.0); }
      void main(){ float dm=texture2D(dom,vL).r,bed=texture2D(bedT,vL).r+700.0; vec2 dq=(vL-damR.xy)/(damR.zw-damR.xy); if(dq.x>0.0&&dq.x<1.0&&dq.y>0.0&&dq.y<1.0){ vec4 k=texture2D(dbT,(vec2(dq.x,1.0-dq.y)*(dn-1.0)+0.5)/dn); bed=k.r+700.0; dm=k.g; } if(showWater<0.5||dm<0.4) discard; float d=level-bed; if(d<=0.0) discard;
        vec3 V=cameraPosition-vW; float dist=length(V); V/=dist; vec2 p=vW.xz; fp=length(fwidth(p)); float e=0.03, nr=clamp(20.0/dist-0.25,0.0,1.0)*lod(4.7), a=0.012+0.10*nr;
        float h0=wave(p); vec3 N=normalize(vec3((h0-wave(p+vec2(e,0.0)))*a/e,1.0,(h0-wave(p+vec2(0.0,e)))*a/e));
        { float q=(1.0-smoothstep(0.25,1.6,dist))*lod(26.0); if(q>0.0){ float t=uTime; vec2 g=vec2(0.0); for(int i=0;i<3;i++){ float f=i==0?30.0:i==1?74.0:170.0,k=lod(f)*(i==0?1.0:i==1?0.75:0.55),s=i==1?-1.0:1.0; vec2 o=p*f*vec2(1.0,0.62)+vec2(t*0.9*s,t*0.6); float z0=vns(o); g+=k*vec2(vns(o+vec2(0.25,0.0))-z0,vns(o+vec2(0.0,0.25))-z0); } N=normalize(N+vec3(g.x,0.0,g.y)*0.42*q); h0+=(g.x+g.y)*0.55*q; } }      // small waves when the eye is close to the water
        float dn=clamp(d/45.0,0.0,1.0); vec3 c=mix(vec3(0.24,0.64,0.68),vec3(0.03,0.30,0.52),pow(dn,0.55));
        float fr=0.03+0.75*pow(1.0-max(dot(N,V),0.0),4.0); vec3 R=reflect(-V,N); vec3 sky=mix(vec3(0.72,0.84,0.93),vec3(0.28,0.52,0.80),clamp(R.y*1.3,0.0,1.0));
        c*=1.0+(h0-0.5)*0.36*(0.25+0.75*nr); c=mix(c,sky,clamp(fr,0.0,0.7));
        vec3 S=normalize(vec3(light.x,light.z,-light.y)); vec3 Hf=normalize(S+V); c+=vec3(1.0,0.96,0.86)*pow(max(dot(N,Hf),0.0),mix(60.0,260.0,nr))*nr*0.9*mix(1.0,wx.y,wx.w);
        if(wx.w>0.0){ c*=mix(1.0,mix(1.0,0.72,smoothstep(0.3,0.95,wx.x)),wx.w); c+=vec3(1.0,0.93,0.72)*pow(max(dot(N,Hf),0.0),40.0)*0.22*wx.y*wx.w;
          float rn=(rk.z<1.0?drops(p,rk.x)*(1.0-rk.z):0.0)+drops(p,rk.y)*rk.z; rn*=smoothstep(0.0,0.05,wx.z)*wx.w; c=mix(c,vec3(0.86,0.95,1.0),clamp(rn,0.0,1.0)*0.85); }      // rain drops: one size for the whole reservoir (DAY.rings)
        float foam=(1.0-smoothstep(0.0,1.6,d+0.9*sin(uTime*1.3+h0*9.0)*0.5))*0.75; c=mix(c,vec3(0.93,0.98,1.0),foam);
        gl_FragColor=vec4(c,mix(0.55,0.95,smoothstep(0.0,18.0,d))); }`});
    this.water=new THREE.Mesh(new THREE.PlaneGeometry(b.w,b.h),this.wm); this.water.rotation.x=-Math.PI/2; this.water.position.set(b.x0+b.w/2,0,b.z0+b.h/2); this.water.renderOrder=2; this.g.add(this.water);
    // block side walls
    const gn=this.patch.geometry.$n,P=this.patch.geometry.attributes.position.array,vs=[],cs=[],id=[],base=-0.55, edge=[];
    for(let c=0;c<gn[0];c++)edge.push(c+(gn[1]-1)*gn[0]); for(let r=gn[1]-1;r>=0;r--)edge.push(r*gn[0]+gn[0]-1); for(let c=gn[0]-1;c>=0;c--)edge.push(c); for(let r=0;r<gn[1];r++)edge.push(r*gn[0]);
    for(const i of edge){const x=P[i*3],z=-P[i*3+1],y=P[i*3+2]; vs.push(x,y,z,x,base,z);} for(let i=0;i<edge.length-1;i++){const a=i*2; id.push(a,a+1,a+2,a+1,a+3,a+2);}
    const sg=new THREE.BufferGeometry(); sg.setAttribute("position",new THREE.Float32BufferAttribute(vs,3)); sg.setIndex(id);
    this.wall=new THREE.Mesh(sg,new THREE.ShaderMaterial({side:THREE.DoubleSide,vertexShader:`varying vec3 p; void main(){p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
      fragmentShader:`varying vec3 p;`+GL_NOISE+`void main(){ float n=fbm(vec2((p.x+p.z)*0.9,p.y*5.0)); float s=0.5+0.5*sin((p.y+n*0.22)*26.0); vec3 c=mix(vec3(0.40,0.33,0.26),vec3(0.56,0.48,0.38),s); c*=0.62+0.38*smoothstep(-0.55,1.2,p.y); gl_FragColor=vec4(c,1.0);}`}));
    this.wall.visible=false; this.g.add(this.wall);
    this.streams(); this.rivers(); this.outflow(); this.dam(vert,frag); this.panel();
  },
  streams(){ const sp=this.sp,ls=[]; let o=0;
    for(const [l,c,a0,a1] of this.sj.seg){ if(c>1){const r=[]; for(let i=0;i<c;i++){const k=(o+i)*3; r.push([sp[k],sp[k+1],sp[k+2],1.1+0.62*Math.log2(Math.max(1,(a0+(a1-a0)*i/(c-1))/12)),l]);} ls.push(r);} o+=c; }
    const [g,lk]=this.ribbon(ls,0.02); this.sl=lk;
    const U=mat.uniforms,b=this.b;
    this.st=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{uTime:U.uTime,mixT:U.mixT,px:{value:new THREE.Vector2(1,1)},pw:this.pwc,block:this.pm.uniforms.block,bedT:this.pm.uniforms.bedT,dom:this.wm.uniforms.dom,level:this.pm.uniforms.level,showWater:U.showWater,bx:{value:new THREE.Vector4(b.x0,b.z0,b.x0+b.w,b.z0+b.h)}},
      vertexShader:`attribute vec3 tn,q,n3; varying float vR; attribute float m0,m1; uniform float mixT,pw; uniform vec2 px; varying float vD,vM,vS,vF; varying vec2 vP;
        void main(){ float dist=length((modelViewMatrix*vec4(position,1.0)).xyz); vec3 p0=position+vec3(0.0,0.017*smoothstep(1.0,9.0,dist),0.0); vec4 a=modelViewMatrix*vec4(p0,1.0), b=modelViewMatrix*vec4(p0+tn*0.05,1.0); vF=smoothstep(35.0,95.0,dist); a.xyz*=0.9955; b.xyz*=0.9955;
          vec4 A=projectionMatrix*a,B=projectionMatrix*b; vec2 d=(B.xy/B.w-A.xy/A.w)*px; d=length(d)>1e-5?normalize(d):vec2(1.0,0.0); vM=mix(m0,m1,mixT);
          float w=q.z*clamp(46.0/dist,0.55,1.5)*(0.22+1.0*vM); A.xy+=vec2(-d.y,d.x)*q.x*w/px*A.w; float nr=1.0-smoothstep(5.0,12.0,dist); vR=nr; if(nr>0.0){ float hw=max(q.z*0.0011,0.5*w*pw*dist); vec3 p=position; p.xz+=n3.xy*hw; p.y+=n3.z*hw+dist*0.0006; vec4 g=modelViewMatrix*vec4(p,1.0); g.xyz*=0.9985; A=mix(A,projectionMatrix*g,nr); } gl_Position=A; vD=q.y; vS=q.x; vP=position.xz; }`,
      fragmentShader:`uniform sampler2D bedT,dom; uniform float uTime,block,level,showWater; uniform vec4 bx; varying float vD,vM,vS,vF,vR; varying vec2 vP;
        bool wet(){ vec2 u=vec2((vP.x-bx.x)/(bx.z-bx.x),1.0-(vP.y-bx.y)/(bx.w-bx.y)); return showWater>0.5&&u.x>0.0&&u.y>0.0&&u.x<1.0&&u.y<1.0&&texture2D(dom,u).r>0.4&&level-texture2D(bedT,u).r-700.0>0.6; }
        void main(){ if(wet()) discard; if(block>0.5&&(vP.x<bx.x||vP.y<bx.y||vP.x>bx.z||vP.y>bx.w)) discard; float f=fract(vD*mix(0.42,0.055,vF)+uTime*0.42), f2=fract(vD*1.35+uTime*0.95);
          float pl=smoothstep(0.0,0.25,f)*(1.0-smoothstep(0.30,1.0,f)), p2=smoothstep(0.55,0.75,f2)*(1.0-smoothstep(0.75,0.95,f2)); p2*=1.0-vF; float e=1.0-smoothstep(0.55,1.0,abs(vS));
          vec3 c=mix(vec3(0.16,0.50,0.86),vec3(0.70,0.95,1.0),clamp(pl*0.75+p2*0.5,0.0,1.0)*vM); gl_FragColor=vec4(c,e*smoothstep(0.03,0.22,vM)*(0.30+vM*(0.32+0.38*pl+0.25*p2))); }`}));
    this.st.renderOrder=1; this.st.frustumCulled=false; this.g.add(this.st); },
  /* named rivers (OSM) on the GLO-30 network, continued over the exposed bed; hidden where the reservoir covers them */
  rivers(){ const rp=this.rp,rj=this.rj,ls=[]; let o=0;
    for(const [lv,c] of rj.riv){const r=[]; for(let i=0;i<c;i++){const k=o+i; r.push([rp[k*3],rp[k*3+1],rp[k*3+2],rj.w[k],rj.link[k]]);} ls.push(r); o+=c;}
    const [g,lk]=this.ribbon(ls,0.025); this.rl=lk;
    const U=mat.uniforms,b=this.b;
    this.rv=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{uTime:U.uTime,mixT:U.mixT,px:{value:new THREE.Vector2(1,1)},pw:this.pwc,block:this.pm.uniforms.block,bedT:this.pm.uniforms.bedT,dom:this.wm.uniforms.dom,level:this.pm.uniforms.level,showWater:U.showWater,bx:{value:new THREE.Vector4(b.x0,b.z0,b.x0+b.w,b.z0+b.h)}},
      vertexShader:`attribute vec3 tn,q,n3; varying float vR; attribute float m0,m1; uniform float mixT,pw; uniform vec2 px; varying float vD,vM,vS,vF,vY; varying vec2 vP;
        void main(){ float dist=length((modelViewMatrix*vec4(position,1.0)).xyz); vec3 p0=position+vec3(0.0,0.022*smoothstep(1.0,9.0,dist),0.0); vec4 a=modelViewMatrix*vec4(p0,1.0), b=modelViewMatrix*vec4(p0+tn*0.05,1.0); vF=smoothstep(35.0,95.0,dist); a.xyz*=0.995; b.xyz*=0.995;
          vec4 A=projectionMatrix*a,B=projectionMatrix*b; vec2 d=(B.xy/B.w-A.xy/A.w)*px; d=length(d)>1e-5?normalize(d):vec2(1.0,0.0); vM=mix(m0,m1,mixT);
          float w=q.z*clamp(46.0/dist,0.75,1.6)*(0.36+1.24*vM); A.xy+=vec2(-d.y,d.x)*q.x*w/px*A.w; float nr=1.0-smoothstep(5.0,12.0,dist); vR=nr; if(nr>0.0){ float hw=max(q.z*0.0042,0.5*w*pw*dist); vec3 p=position; p.xz+=n3.xy*hw; p.y+=n3.z*hw+dist*0.0006; vec4 g=modelViewMatrix*vec4(p,1.0); g.xyz*=0.9985; A=mix(A,projectionMatrix*g,nr); } gl_Position=A; vD=q.y; vS=q.x; vP=position.xz; vY=position.y; }`,
      fragmentShader:`uniform sampler2D bedT,dom; uniform float uTime,block,level,showWater; uniform vec4 bx; varying float vD,vM,vS,vF,vY,vR; varying vec2 vP;
        float hs(vec2 p){ vec3 r=fract(vec3(p.xyx)*0.1031); r+=dot(r,r.yzx+33.33); return fract((r.x+r.y)*r.z); }
        float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(hs(i),hs(i+vec2(1.0,0.0)),f.x),mix(hs(i+vec2(0.0,1.0)),hs(i+vec2(1.0,1.0)),f.x),f.y); }
        bool wet(){ vec2 u=vec2((vP.x-bx.x)/(bx.z-bx.x),1.0-(vP.y-bx.y)/(bx.w-bx.y)); return showWater>0.5&&u.x>0.0&&u.y>0.0&&u.x<1.0&&u.y<1.0&&texture2D(dom,u).r>0.4&&level-texture2D(bedT,u).r-700.0>0.6; }
        void main(){ bool in_=vP.x>bx.x&&vP.y>bx.y&&vP.x<bx.z&&vP.y<bx.w; if(block>0.5&&!in_) discard; if(wet()) discard;
          float f=fract(vD*mix(0.42,0.055,vF)+uTime*0.42), pl=smoothstep(0.0,0.25,f)*(1.0-smoothstep(0.30,1.0,f)), r=abs(vS);
          vec3 c=mix(vec3(0.05,0.36,0.80),vec3(0.62,0.92,1.0),pl*(0.12+0.80*vM)); c=mix(c,vec3(0.02,0.12,0.30),smoothstep(0.55,0.80,r)); float al=1.0-smoothstep(0.80,1.0,r);
          if(vR>0.0){ float d=vD*26.0+uTime*(0.9+0.7*vM)*(1.0-0.3*r*r),n1=ns(vec2(vS*2.6,d))*0.6+ns(vec2(vS*6.0+5.0,d*2.7))*0.4; vec3 cn=mix(vec3(0.07,0.33,0.40),vec3(0.20,0.53,0.58),n1); cn=mix(cn,vec3(0.82,0.92,0.93),smoothstep(0.66,0.86,n1)*(0.25+0.55*vM)); cn=mix(cn,vec3(0.35,0.45,0.42),smoothstep(0.62,1.0,r)*0.6); c=mix(c,cn,vR); al=mix(al,1.0-smoothstep(0.72,1.0,r),vR); }      // close up: running water without an outline
          gl_FragColor=vec4(c,al); }`}));
    this.rv.renderOrder=2; this.rv.frustumCulled=false; this.g.add(this.rv); },
  /* water leaving the HPP: schematic strength 0..1 from the estimated live storage; nothing below the dead level (835 m) */
  oq(z){ const B=this.B,v=B.vV(835),s=Math.max(0,Math.min(1,(B.vV(z)-v)/(B.vV(890)-v))),k=Math.max(0,Math.min(1,(z-832)/3)); return (0.12+0.88*s)*k; },
  outflow(){ const P=this.ofl,n=P.length,K=7,y0=this.y(742),c=[],a=[],id=[],ys=P.map((p,i)=>{ if(p[2]<1.7)return Math.max(y0,this.srf(p[0],p[1])+0.004); const u=P[Math.max(0,i-1)],w=P[Math.min(n-1,i+1)],x=w[0]-u[0],z=w[1]-u[1],l=Math.hypot(x,z)||1; let m=-9; for(let k=-4;k<=4;k++)m=Math.max(m,this.srf(p[0]-z/l*p[3]*k/5,p[1]+x/l*p[3]*k/5)); return m+0.004; }); { const t=ys.slice(); for(let i=0;i<n;i++)if(P[i][2]>1.7){let m=-9; for(let j=Math.max(0,i-4);j<=Math.min(n-1,i+4);j++)m=Math.max(m,t[j]); ys[i]=m;} } this.ofy=ys; const LE=P[n-1][2];
    for(let i=0;i<n;i++){ const u=P[Math.max(0,i-1)],w=P[Math.min(n-1,i+1)],x=w[0]-u[0],z=w[1]-u[1],l=Math.hypot(x,z)||1; let y=0,m=0; for(let j=Math.max(0,i-3);j<=Math.min(n-1,i+3);j++){y+=ys[j];m++;}
      for(let k=0;k<K;k++){ c.push(P[i][0],y/m,P[i][1]); a.push(-z/l,x/l,k/(K-1)*2-1,P[i][2]); if(i<n-1&&k<K-1){const o=i*K+k; id.push(o,o+1,o+K,o+1,o+K+1,o+K);} } }
    const g=new THREE.BufferGeometry(),h=new Float32Array(n*K); for(let i=0;i<n*K;i++)h[i]=P[Math.floor(i/K)][3];
    g.setAttribute("position",new THREE.Float32BufferAttribute(c,3)); g.setAttribute("a",new THREE.Float32BufferAttribute(a,4)); g.setAttribute("h",new THREE.BufferAttribute(h,1)); g.setIndex(id);
    this.oU={bk:this.pm.uniforms.block,ph:{value:0},q:{value:1},pw:{value:0.002},tm:{value:0}};
    this.of=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:this.oU,
      vertexShader:`attribute vec4 a; attribute float h; uniform float q,pw; varying float vS,vD,vH,vF;
        void main(){ float dist=length((modelViewMatrix*vec4(position,1.0)).xyz),w=max(h*mix(mix(0.55,1.0,q),1.0,smoothstep(1.4,1.75,a.w)),pw*dist*mix(1.5,2.6,q)); vec3 p=position; p.xz+=a.xy*a.z*w; vec4 m=modelViewMatrix*vec4(p,1.0); m.xyz*=0.998; gl_Position=projectionMatrix*m; vS=a.z; vD=a.w; vH=w; vF=smoothstep(5.0,16.0,dist); }`,
      fragmentShader:`uniform float ph,q,tm,bk; varying float vS,vD,vH,vF;
        float hs(vec2 p){ vec3 r=fract(vec3(p.xyx)*0.1031); r+=dot(r,r.yzx+33.33); return fract((r.x+r.y)*r.z); }
        float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(hs(i),hs(i+vec2(1.0,0.0)),f.x),mix(hs(i+vec2(0.0,1.0)),hs(i+vec2(1.0,1.0)),f.x),f.y); }
        void main(){ if(q<0.01) discard; float r=abs(vS),d=vD-ph*(1.0-0.30*r*r),c=vS*vH*1000.0;
          float s=ns(vec2(c/9.0,d*11.0))*0.6+ns(vec2(c/4.0+7.0,d*26.0))*0.4, t=ns(vec2(c/5.0,(vD-ph*1.25)*70.0))*0.55+ns(vec2(c/2.4,(vD-ph*1.1)*150.0+tm*0.6))*0.45;
          vec3 col=mix(vec3(0.03,0.27,0.40),vec3(0.13,0.55,0.66),smoothstep(0.25,0.8,s)); col=mix(col,vec3(0.72,0.93,0.97),smoothstep(0.66,0.86,s)*(0.18+0.45*q));
          float fo=exp(-vD/(0.07+0.26*q))*(0.35+0.75*q); col=mix(col,vec3(0.96,0.99,1.0),clamp(smoothstep(0.72-0.55*fo,0.95-0.40*fo,t)*fo*1.25,0.0,1.0));
          float pl=fract((vD-ph*2.2)/0.62); col=mix(col,vec3(0.62,0.93,1.0),vF*smoothstep(0.0,0.35,pl)*(1.0-smoothstep(0.42,1.0,pl))*(0.25+0.6*q));
          { float n1=ns(vec2(c/14.0,d*62.0))*0.6+ns(vec2(c/5.0+3.0,d*170.0))*0.4; vec3 cn=mix(vec3(0.05,0.33,0.41),vec3(0.11,0.47,0.54),n1)*(0.86+0.28*n1); cn=mix(vec3(0.24,0.52,0.52),cn,1.0-smoothstep(0.55,1.0,r)*0.6); col=mix(cn,col,vF); }      // close up: same water as at the plant
          gl_FragColor=vec4(col,(1.0-smoothstep(0.84,1.0,r))*smoothstep(0.0,0.03,vD-0.022*r*r)*(1.0-smoothstep(${(LE-0.25).toFixed(2)},${(LE-0.02).toFixed(2)},vD))*(1.0-step(0.5,bk)*smoothstep(2.45,2.64,vD))*mix(0.80,0.96,q)*max(vF,smoothstep(1.55,1.70,vD))); }`}));
    this.of.renderOrder=2; this.of.frustumCulled=false; this.g.add(this.of);
    document.addEventListener("click",v=>{ if(v.target.closest&&v.target.closest(".lb.dam:not(.obj)"))this.hpp(); }); },
  month(m,ms){ // snow textures handled by snowTo(); here: water level + stream strength
    const i=ALL.indexOf(m); let a=m.water_km2; if(a==null){let p=i,n=i; while(p>=0&&ALL[p].water_km2==null)p--; while(n<ALL.length&&ALL[n].water_km2==null)n++;
      a=p<0?ALL[n].water_km2:n>=ALL.length?ALL[p].water_km2:ALL[p].water_km2+(ALL[n].water_km2-ALL[p].water_km2)*(i-p)/(n-p);}
    this.man=false; clearInterval(this.pl); this.pl=null; this.from=this.lvl; this.to=this.B.vL(a); this.t0=performance.now(); this.ms=this.ready?ms:1; this.ready=true;
    const g=this.st.geometry,m0=g.attributes.m0,m1=g.attributes.m1,k=this.sj.months.indexOf(m.k),n=this.sj.n; m0.array.set(m1.array);
    for(let j=0;j<this.sl.length;j++) m1.array[j]=k<0?0:this.sm[k*n+this.sl[j]]/255; m0.needsUpdate=m1.needsUpdate=true;
    const r=this.rv.geometry.attributes; r.m0.array.set(r.m1.array); for(let j=0;j<this.rl.length;j++) r.m1.array[j]=k<0?0:this.sm[k*n+this.rl[j]]/255; r.m0.needsUpdate=r.m1.needsUpdate=true; this.ui(); },
  snowTo(tx,ms){ const U=mat.uniforms; if(U.snow.value===tx)return; U.snowB.value=U.snow.value||tx; U.hasSnowB.value=U.hasSnow.value; U.snow.value=tx; U.hasSnow.value=1; U.mixT.value=U.hasSnowB.value?0:1; { const q=this.bd.band[this.bd.k.indexOf(months[idx].k)]; q?U.band.value.set(...q):U.band.value.set(900,3800,900,3800); } this.s0=performance.now(); this.sms=ms; },
  tick(now){ const U=mat.uniforms; let act=false;
    if(this.t0!=null){const k=Math.min(1,(now-this.t0)/this.ms),e=k*k*(3-2*k); this.lvl=this.from+(this.to-this.from)*e; if(k>=1)this.t0=null; act=true;}
    if(U.mixT.value<1){U.mixT.value=Math.min(1,(now-this.s0)/this.sms); act=true;
      if(U.mixT.value>=1){ const i=ALL.indexOf(months[idx]),pv=ALL[i-1]; if(pv&&pv.snow_png){const t_=tex(`snow/${pv.k}.png`),cur=months[idx].k,put=()=>{if(months[idx].k===cur&&U.mixT.value>=1){U.snowB.value=t_;U.hasSnowB.value=1;}}; t_.$ok?put():(t_.$cb??=[]).push(put);} } }
    if(act||now-this.last>1000/this.fps){ const dt=Math.min(0.1,(now-this.last)/1000),q=this.oq(this.lvl),O=this.oU; O.q.value=q; this.damTick(q); O.ph.value+=dt*(0.025+0.095*q); O.tm.value+=dt*(0.55+0.65*q); this.pwc.value=2*Math.tan(camera.fov*Math.PI/360)/Math.max(1,$("gl").clientHeight); O.pw.value=2*Math.tan(camera.fov*Math.PI/360)/Math.max(1,$("gl").clientHeight*renderer.getPixelRatio()); this.last=now; U.uTime.value=now/1000%3600; this.pm.uniforms.level.value=this.lvl; this.water.position.y=this.y(this.lvl);
      this.st.visible=U.mode.value>0.5&&U.showFlow.value>0.5; renderer.getSize(this.st.material.uniforms.px.value); this.rv.visible=U.showRiv.value>0.5; this.rv.material.uniforms.px.value.copy(this.st.material.uniforms.px.value); dirty=true; if(act&&this.on)this.ui(); } },
  toggle(v,instant){ if(v&&innerWidth>900&&innerHeight<820&&$('gl').clientHeight<480) $('dockBtn').click();   // short screens: fold the charts so the block has room
    this.on=v; document.body.classList.toggle("blk",v); document.body.classList.remove("hz"); this.pm.uniforms.block.value=v?1:0; window.MESH.visible=!v; this.wall.visible=v; if(this.fine){this.fine.visible=v; this.patch.visible=!v;} else if(v&&innerWidth>900&&this.fps>=30)setTimeout(()=>{ if(this.fine||this.fps<30)return; this.fine=new THREE.Mesh(this.blockGeo(1),this.pm); this.fine.rotation.x=-Math.PI/2; this.g.add(this.fine); this.fine.visible=this.on; this.patch.visible=!this.on; dirty=true; },1500);
    $("vBlk").classList.toggle("on",v); if(v){$("vBasin").classList.remove("on"); $("vRes").classList.remove("on"); const b=this.b,x=b.x0+b.w/2,z=b.z0+b.h/2; const nar=innerWidth<=900;
      animTo(new THREE.Vector3(x-4,nar?34:17.5,z+(nar?38:23)),new THREE.Vector3(x-(nar?0:1.5),0,z+1),instant?1:1300); this.ui();} marker(null); $("pop").style.display="none"; dirty=true; },
  panel(){ const d=document.createElement("div"); d.id="blkP"; d.innerHTML=`<div class="bh"><button class="btn" id="blkPlay">▶</button><b data-t="bT"></b></div><canvas id="blkC" width="560" height="150"></canvas>
      <input type="range" id="blkS" min="835" max="892.1" step="0.1"><div class="be"><span>835 m</span><span id="blkW"></span><span id="blkX">${fmt(892.1,1)} m</span></div>
      <div class="bk"><div><i data-t="bL"></i><b id="bkL"></b></div><div><i data-t="bA"></i><b id="bkA"></b></div><div><i data-t="bV"></i><b id="bkV"></b></div><div><i data-t="bF"></i><b id="bkF"></b></div></div><div class="ofl"><span><span data-t="oF"></span> <b id="oP"></b><br><span id="oD"></span> <small data-t="oN"></small></span><button class="btn" id="oZ" type="button" data-t="oZ"></button></div><div class="bn" data-t="bN"></div>`;
    $("stage").appendChild(d); $("oZ").onclick=()=>this.hpp(); $("blkS").oninput=e=>{this.stop(); this.man=true; this.t0=null; this.lvl=+e.target.value; this.ui();};
    $("blkPlay").onclick=()=>{ if(this.pl){this.stop();return;} this.man=true; this.t0=null; let dir=this.lvl>891?-1:1; $("blkPlay").textContent="❚❚"; this.pl=setInterval(()=>{this.lvl+=dir*0.22; if(this.lvl>=892.1){this.lvl=892.1;dir=-1;} if(this.lvl<=835){this.lvl=835;dir=1;} this.ui();},33); };
    $("vBlk").onclick=()=>{ if(this.on){view("basin");} else this.toggle(true); }; },
  stop(){clearInterval(this.pl); this.pl=null; const p=$("blkPlay"); if(p)p.textContent="▶";},
  ui(){ if(!$("blkP")||!this.on)return; const B=this.B,z=this.lvl; if(!this.pl)$("blkPlay").textContent="▶"; $("blkS").value=z; $("blkX").textContent=fmt(892.1,1)+" m";
    $("oP").textContent=Math.round(this.oq(z)*100)+" %"; $("bkL").innerHTML=`${fmt(z,1)} <small>m</small>`; $("bkA").innerHTML=`${fmt(B.vA(z)+1e-4,1)} <small>km²</small>`; $("bkV").innerHTML=`≈${fmt(Math.round(B.vV(z)/10)*10)} <small>${t("bM")}</small>`; $("bkF").innerHTML=`≈${fmt(B.vV(z)/B.V1*100,0)}<small>%</small>`;
    const m=months[idx]; $("blkW").textContent=this.man?t("bMan"):`${t("M")[m.m]} ${m.y}`;
    const c=$("blkC"),g=c.getContext("2d"),W=c.width,H=c.height,X=v=>8+(v-835)/57.1*(W-16),YV=v=>H-10-(v/B.V1)*(H-42),YA=a=>H-10-(a/B.A1)*(H-42); g.clearRect(0,0,W,H);
    const ln=(f,col,dash,fill)=>{g.beginPath(); for(let i=0;i<=60;i++){const v=835+57.1*i/60; i?g.lineTo(X(v),f(v)):g.moveTo(X(v),f(v));} if(fill){g.lineTo(X(892.1),H-10);g.lineTo(X(835),H-10);g.closePath();g.fillStyle=fill;g.fill();return;} g.setLineDash(dash); g.lineWidth=3.5; g.strokeStyle=col; g.stroke(); g.setLineDash([]);};
    g.save(); g.beginPath(); g.rect(0,0,X(z),H); g.clip(); ln(v=>YV(B.vV(v)),0,0,"rgba(60,150,255,.34)"); g.restore(); ln(v=>YV(B.vV(v)),"#5aaaff",[]); ln(v=>YA(B.vA(v)),"#ffcf5a",[10,7]);
    g.strokeStyle="rgba(255,255,255,.6)"; g.lineWidth=2; g.beginPath(); g.moveTo(X(z),30); g.lineTo(X(z),H-10); g.stroke(); for(const [y,cl] of [[YV(B.vV(z)),"#5aaaff"],[YA(B.vA(z)),"#ffcf5a"]]){g.beginPath(); g.arc(X(z),y,7,0,7); g.fillStyle="#fff"; g.fill(); g.lineWidth=4; g.strokeStyle=cl; g.stroke();}
    g.font="600 20px Inter,sans-serif"; g.fillStyle="#5aaaff"; g.fillText("— "+t("vol"),8,20); g.fillStyle="#ffcf5a"; g.fillText("- - "+t("ar"),30+g.measureText("— "+t("vol")).width,20); }
};
