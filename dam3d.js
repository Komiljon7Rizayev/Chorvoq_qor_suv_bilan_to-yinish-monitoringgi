/* Charvak dam and hydropower plant: ground from Copernicus GLO-30, approximate dam section and building heights, tailrace water. The strength of the water is schematic (live storage), not a discharge measurement. */
Object.assign(SUV,{
  damLoad(J,a){ const n=J.nx*J.ny; this.D=J; this.dz=new Int16Array(a,0,n); this.ds=new Int16Array(a,n*2,n); this.dk=new Uint8Array(a,n*4,n); },
  inDam(x,z){const d=this.D; return d&&x>d.x0&&x<d.x0+d.w&&z>d.z0&&z<d.z0+d.h;},
  dzAt(x,z){const d=this.D; return this.tri((c,r)=>this.dz[r*d.nx+c]/10,(x-d.x0)/d.w*(d.nx-1),(z-d.z0)/d.h*(d.ny-1),d.nx,d.ny);},
  /* outlet strength 0..1 -> level of the river below the plant, m (schematic) */
  tail(q){return 738.0+3.6*Math.pow(q,0.6);},
  damTex(){ const d=this.D,b=this.b,n=d.nx*d.ny,f=new Float32Array(1),i=new Int32Array(f.buffer),hf=v=>{f[0]=v; const x=i[0],s=(x>>16)&0x8000,e=((x>>23)&255)-112; return e<=0?s:s|(e<<10)|((x>>13)&0x3ff);},t=new Uint16Array(n*4),one=hf(1);
    for(let k=0;k<n;k++){t[k*4]=hf(Math.max(0.01,this.dz[k]/10-700)); t[k*4+1]=this.dk[k]===1?one:0; t[k*4+2]=this.dk[k]===2?one:0; t[k*4+3]=hf(this.ds[k]/10);}
    const x=new THREE.DataTexture(t,d.nx,d.ny,THREE.RGBAFormat,THREE.HalfFloatType); x.internalFormat="RGBA16F"; x.minFilter=x.magFilter=THREE.LinearFilter; x.needsUpdate=true;
    const up=()=>{dirty=true;},L=(u,g)=>{const y=new THREE.TextureLoader().load(u,up); g(y); return y;},an=Math.min(8,renderer.capabilities.getMaxAnisotropy());
    const u0=(d.x0-b.x0)/b.w,v1=1-(d.z0-b.z0)/b.h; this.dU={dbT:{value:x},dn:{value:new THREE.Vector2(d.nx,d.ny)},damR:{value:new THREE.Vector4(u0,v1-d.h/b.h,u0+d.w/b.w,v1)},
      bsT:{value:L("data/dam_basin.png?v=2",y=>{y.generateMipmaps=false; y.minFilter=THREE.LinearFilter;})},dT:{value:L(innerWidth<=900?"img/dam_m.jpg?v=2":"img/dam.jpg?v=2",y=>{y.anisotropy=an;})},flT:{value:L("data/dam_flow.png",y=>{y.flipY=false; y.generateMipmaps=false; y.minFilter=THREE.LinearFilter;})}}; return this.dU; },
  damGeo(){ const d=this.D,s=this.low||innerWidth<=900?2:1,nx=(d.nx-1)/s+1,ny=(d.ny-1)/s+1,b=this.b,W=META.width_m/1000,Hh=META.height_m/1000,P=new Float32Array(nx*ny*3),g1=new Float32Array(nx*ny*2),g2=new Float32Array(nx*ny*2),g3=new Float32Array(nx*ny*2),ix=new Uint32Array((nx-1)*(ny-1)*6);
    for(let r=0,i=0;r<ny;r++)for(let c=0;c<nx;c++,i++){ const u=c/(nx-1),v=r/(ny-1),x=d.x0+u*d.w,z=d.z0+v*d.h; let y=this.y(this.dz[r*s*d.nx+c*s]/10); const e=Math.min(u*d.w,(1-u)*d.w,v*d.h,(1-v)*d.h)/0.06; if(e<1){const k=e*e*(3-2*e); y=y*k+this.srf(x,z,true)*(1-k);}
      P[i*3]=x; P[i*3+1]=-z; P[i*3+2]=y; g1[i*2]=(x+W/2)/W; g1[i*2+1]=1-(z+Hh/2)/Hh; g2[i*2]=(x-b.x0)/b.w; g2[i*2+1]=1-(z-b.z0)/b.h; g3[i*2]=u; g3[i*2+1]=v; }
    let k=0; for(let r=0;r<ny-1;r++)for(let c=0;c<nx-1;c++){const a=r*nx+c,e=a+nx; ix[k++]=a;ix[k++]=e;ix[k++]=a+1;ix[k++]=e;ix[k++]=e+1;ix[k++]=a+1;}
    const g=new THREE.BufferGeometry(); g.setAttribute("position",new THREE.BufferAttribute(P,3)); g.setAttribute("uv",new THREE.BufferAttribute(g1,2)); g.setAttribute("luv",new THREE.BufferAttribute(g2,2)); g.setAttribute("dv",new THREE.BufferAttribute(g3,2)); g.setIndex(new THREE.BufferAttribute(ix,1)); g.computeVertexNormals(); return g; },
  dam(vert,frag){ const d=this.D,U=mat.uniforms,G=new THREE.Group(); this.dg3=G; this.g.add(G); const pc=innerWidth>900;
    this.dm=new THREE.Mesh(this.damGeo(),new THREE.ShaderMaterial({uniforms:{...this.pm.uniforms,...this.dU},defines:{PATCH:1,DAM:1},extensions:{derivatives:true},vertexShader:vert,fragmentShader:frag})); this.dm.rotation.x=-Math.PI/2; G.add(this.dm);
    const LT=`vec3 Lw=normalize(vec3(light.x,light.z,-light.y));`, wx=`c*=mix(1.0,mix(1.0,0.76,smoothstep(0.3,0.95,wx.x))*mix(0.94,1.04,wx.y),wx.w);`;
    /* river below the plant */
    const O=d.outlets.map(o=>new THREE.Vector2((o[0]-d.x0)*1000,(o[1]-d.z0)*1000)); Object.assign(this.oU,{ac:{value:new THREE.Vector4()},lv:{value:741}});
    const rg=new THREE.PlaneGeometry(d.w,d.h); this.tw=new THREE.Mesh(rg,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{...this.dU,...this.oU,light:U.light,wx:U.wx,sz:{value:new THREE.Vector2(d.w*1000,d.h*1000)},o:{value:O},dr:{value:new THREE.Vector2(...d.dir)}},
      vertexShader:`varying vec2 vV; varying vec3 vW; void main(){ vV=vec2(uv.x,1.0-uv.y); vec4 w=modelMatrix*vec4(position,1.0); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader:`uniform sampler2D dbT,flT; uniform vec2 dn,sz,o[4],dr; uniform float q,tm,lv; uniform vec4 ac,wx; uniform vec3 light; varying vec2 vV; varying vec3 vW;`+GL_NOISE+`
      float T(vec2 p){ return vns(p/6.5)*0.50+vns(p/2.7+3.1)*0.32+vns(p/1.15+7.7)*0.18; }
      vec2 fl(vec2 p,vec2 v){ float a=fract(tm/3.2),b=fract(tm/3.2+0.5); vec2 A=p-v*(a-0.5)*3.2+floor(tm/3.2)*vec2(17.3,9.1),B=p-v*(b-0.5)*3.2+floor(tm/3.2+0.5)*vec2(11.7,23.9)+50.0; float w=abs(2.0*a-1.0); return vec2(mix(T(A),T(B),w),mix(vns(A/16.0),vns(B/16.0),w)); }
      void main(){ vec4 k=texture2D(dbT,(vV*(dn-1.0)+0.5)/dn); if(k.b<0.4) discard; float d=lv-(k.r+700.0); if(d<=0.0) discard;
        vec3 f=texture2D(flT,(vV*(dn-1.0)+0.5)/dn).rgb; vec2 v=(f.rg*255.0-128.0)/60.0; v.y=-v.y; float s=length(v),D=f.b*2040.0; vec2 p=vV*sz; float on=smoothstep(0.0,0.06,q);
        float F=0.0,bo=0.0; for(int i=0;i<4;i++){ float a=i==0?ac.x:i==1?ac.y:i==2?ac.z:ac.w; vec2 r=p-o[i]; float u=dot(r,dr),w=dot(r,vec2(-dr.y,dr.x)),L=22.0+42.0*q,wd=5.0+max(u,0.0)*0.10; float e=a*exp(-max(u,0.0)/L)*exp(-w*w/(2.0*wd*wd))*smoothstep(-4.0,0.0,u); F+=e; bo+=a*exp(-(w*w+(u-9.0)*(u-9.0))/110.0)*sin(length(vec2(w,u-9.0))*0.9-tm*4.2+float(i)*1.7); }
        vec2 vv=v*mix(2.5,12.0,q)*on; vec2 n=fl(p,vv); float ds=length(cameraPosition-vW),sh=clamp(1.6-ds*0.35,0.25,1.0); vec2 g=vec2(fl(p+vec2(0.8,0.0),vv).x-n.x,fl(p+vec2(0.0,0.8),vv).x-n.x); vec3 V=normalize(cameraPosition-vW),N=normalize(vec3(-g.x*(1.0+2.2*q)*sh-bo*0.10,1.0,-g.y*(1.0+2.2*q)*sh));
        F=clamp(F*(0.70+0.18*q),0.0,0.82); float st=(0.04+0.34*q)*exp(-D/(120.0+900.0*q))*smoothstep(0.25,1.2,s)*on, fm=max(smoothstep(1.00-0.92*F,1.34-0.80*F,n.x+0.20+bo*0.10*F)*(0.72+0.28*n.y),smoothstep(0.80-0.62*st,1.02-0.42*st,n.x*0.75+n.y*0.35)*min(1.0,st*3.2));
        fm=max(fm,(1.0-smoothstep(0.05,0.55,d))*0.40*on*smoothstep(0.4,0.7,n.x+0.12));
        vec3 c=mix(vec3(0.30,0.60,0.58),vec3(0.03,0.30,0.38),smoothstep(0.0,3.6,d)); c=mix(c,vec3(0.10,0.50,0.57),(0.25+0.4*q)*n.y); c*=0.80+0.42*n.x;
        float fr=0.03+0.62*pow(1.0-max(dot(N,V),0.0),4.0); vec3 R=reflect(-V,N); c=mix(c,mix(vec3(0.74,0.85,0.92),vec3(0.28,0.52,0.78),clamp(R.y*1.3,0.0,1.0)),clamp(fr,0.0,0.6)); `+LT+` c+=vec3(1.0,0.96,0.86)*pow(max(dot(N,normalize(Lw+V)),0.0),90.0)*0.45;
        c=mix(c,vec3(0.93,0.975,0.985),clamp(fm,0.0,1.0)*0.94); `+wx+`
        gl_FragColor=vec4(c,max(mix(0.45,0.94,smoothstep(0.0,1.4,d)),fm)*smoothstep(20.0,320.0,p.x)); }`}));
    this.tw.rotation.x=-Math.PI/2; this.tw.position.set(d.x0+d.w/2,0,d.z0+d.h/2); this.tw.renderOrder=2; G.add(this.tw);
    /* buildings: k 1 power hall, 2 intake tower, 3 building, 4 deck, 5 draft tube wall, 6 low wall */
    const ps=[],nm=[],co=[],at=[],id=[]; const Y=(o,z)=>o.k===1?this.y(Math.min(z,752))+Math.max(0,z-752)/1000*1.25:o.k===3?this.y(o.z0)+(z-o.z0)/1000*1.35:this.y(z);
    const quad=(a,b,y0,y1,o,h0,h1)=>{ const L=Math.hypot(b[0]-a[0],b[1]-a[1])||1e-6,n=ps.length/3; let nx_=(b[1]-a[1])/L,nz=-(b[0]-a[0])/L; if(o.cx!=null&&(nx_*((a[0]+b[0])/2-o.cx)+nz*((a[1]+b[1])/2-o.cz))<0){nx_=-nx_;nz=-nz;}
      for(const [p,y,u,h] of [[a,y0,0,h0],[b,y0,L*1000,h0],[b,y1,L*1000,h1],[a,y1,0,h1]]){ps.push(p[0],y,p[1]); nm.push(nx_,0,nz); co.push(...o.c); at.push(u,h,o.k,L*1000);} id.push(n,n+1,n+2,n,n+2,n+3); };
    const cap=(p,y,o)=>{const n=ps.length/3; p.forEach((v,i)=>{const e=i%2?1:0; ps.push(v[0],y,v[1]); nm.push(0,1,0); co.push(...o.c); at.push((v[0]-p[0][0])*1000,(v[1]-p[0][1])*1000,0,o.k);}); if(o.rf){ const m=ps.length/3; ps.push(o.cx,y+o.rf/1000*1.35,o.cz); nm.push(0,1,0); co.push(...o.c.map(v=>v*1.12)); at.push(0,0,0,o.k); for(let i=0;i<p.length;i++)id.push(n+i,n+(i+1)%p.length,m); } else for(const f of THREE.ShapeUtils.triangulateShape(p.map(v=>new THREE.Vector2(v[0],v[1])),[]))id.push(n+f[0],n+f[1],n+f[2]);};
    const near=(x,z)=>{const s=v=>{v=Math.max(0,Math.min(1,v)); return v*v*(3-2*v);}; return s(Math.min(x-d.x0,d.x0+d.w-x)/0.42)*s(Math.min(z-d.z0,d.z0+d.h-z)/0.30);};
    for(const o of d.obj){ if(o.k===3&&o.z1<880&&near(o.p[0][0],o.p[0][1])<0.42)continue; o.cx=o.p.reduce((s,v)=>s+v[0],0)/o.p.length; o.cz=o.p.reduce((s,v)=>s+v[1],0)/o.p.length; const y0=Y(o,o.z0),y1=Y(o,o.z1); const w={...o,c:o.w||(o.k===3||o.k===1?[.80,.79,.75]:o.c)}; o.p.forEach((a,i)=>quad(a,o.p[(i+1)%o.p.length],y0,y1,w,o.z0,o.z1)); cap(o.p,y1,o);
      if(o.k===1||o.k===2) o.p.forEach((a,i)=>quad(a,o.p[(i+1)%o.p.length],y1,y1+0.0016,{k:6,c:[.42,.40,.37],cx:o.cx,cz:o.cz},0,1)); }   // parapet
    { const [a,b]=d.face,k=0.0012,m=v=>[v[0]+d.dir[0]*k,v[1]+d.dir[1]*k],A=m(a),B=m(b),y1=this.y(753),o={k:5,c:[.66,.64,.59],cx:a[0]-d.dir[0],cz:a[1]-d.dir[1]}; quad(A,B,this.y(736),y1,o,736,753); cap([a,b,B,A],y1,{k:4,c:[.70,.68,.63]}); }
    for(const w of d.walls)for(let i=0;i<w.length-1;i++){ const a=w[i],b=w[i+1],L=Math.hypot(b[0]-a[0],b[1]-a[1]),t=[(b[1]-a[1])/L*0.0011,-(b[0]-a[0])/L*0.0011],o={k:6,c:[.66,.64,.59],cx:(a[0]+b[0])/2,cz:(a[1]+b[1])/2},p=[[a[0]+t[0],a[1]+t[1]],[b[0]+t[0],b[1]+t[1]],[b[0]-t[0],b[1]-t[1]],[a[0]-t[0],a[1]-t[1]]]; p.forEach((v,j)=>quad(v,p[(j+1)%4],this.y(736),this.y(747.5),o,736,747.5)); cap(p,this.y(747.5),o); }
    const bg=new THREE.BufferGeometry(); for(const [k,v,n] of [["position",ps,3],["normal",nm,3],["col",co,3],["at",at,4]])bg.setAttribute(k,new THREE.Float32BufferAttribute(v,n)); bg.setIndex(id);
    this.bl=new THREE.Mesh(bg,new THREE.ShaderMaterial({side:THREE.DoubleSide,extensions:{derivatives:true},uniforms:{light:U.light,wx:U.wx},
      vertexShader:`attribute vec3 col; attribute vec4 at; varying vec3 vC,vM; varying vec4 vT; void main(){ vC=col; vT=at; vM=normal; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
      fragmentShader:`uniform vec3 light; uniform vec4 wx; varying vec3 vC,vM; varying vec4 vT;
      float bar(float x,float p,float w){ float f=abs(fract(x/p)-0.5)*p,a=fwidth(x); return mix(smoothstep(p*0.5-w-a,p*0.5-w+a,f),2.0*w/p,smoothstep(p*0.2,p*0.6,a)); }
      void main(){ vec3 c=vC; float k=vT.z,u=vT.x,h=vT.y; const vec3 gl=vec3(0.13,0.24,0.33);
        if(k<0.5){ c*=1.0-0.10*bar(vT.w>0.5&&vT.w<1.5?u*0.64+h*0.77:u,vT.w<1.5?4.0:3.0,0.25); }
        else if(k<1.5){ if(h<752.0)c=vec3(0.60,0.58,0.53); else { float b=h-752.0; c=mix(c,gl,step(4.0,b)*step(b,8.0)*(1.0-bar(u,2.0,0.18))); c=mix(c,gl*1.25,step(13.0,b)*step(b,18.0)*(1.0-bar(u,2.0,0.18))); c=mix(c,vec3(0.62,0.61,0.58),bar(u,8.4,0.65)); c*=1.0-0.25*step(20.6,b); } }
        else if(k<2.5){ c=mix(c,vec3(0.20,0.21,0.21),(1.0-bar(u,12.5,2.2))*step(h,889.0)*0.75); c*=1.0-0.12*bar(h,8.0,0.2); }
        else if(k<3.5){ float b=fract((h-3.0)/3.6); c=mix(c,gl,step(0.35,b)*step(b,0.80)*(1.0-bar(u,3.4,0.95))*0.85); }
        else if(k>4.5&&k<5.5){ float t=u/vT.w,m=0.0; for(int i=0;i<4;i++){ float x=(t-0.14-0.24*float(i))*vT.w; m=max(m,smoothstep(6.9,6.4,abs(x))*smoothstep(746.4,745.9,h+x*x*0.035)); } c=mix(c,vec3(0.05,0.09,0.11),m); c*=1.0-0.22*step(h,743.5)*(1.0-m); c*=1.0-0.18*bar((t-0.02)*vT.w,0.24*vT.w,0.35); }
        vec3 L=normalize(vec3(light.x,light.z,-light.y)); float s=max(dot(normalize(vM),L),0.0); c*=0.58+0.62*s; `+wx+` gl_FragColor=vec4(c,1.0); }`})); G.add(this.bl);
    /* trees at the green places of the picture */
    const far=t=>{const X=Math.min(t[0]-d.x0,d.x0+d.w-t[0])/0.42,Y=Math.min(t[2]-d.z0,d.z0+d.h-t[2])/0.30,s=v=>{v=Math.max(0,Math.min(1,v)); return v*v*(3-2*v);}; return s(X)*s(Y);}, tq=d.trees.filter((t,i)=>far(t)>0.35+0.45*((i*0.618)%1)),tr=pc?tq:tq.filter((_,i)=>i%5===0),tg=new THREE.IcosahedronGeometry(1,pc?1:0); this.tr=new THREE.InstancedMesh(tg,new THREE.ShaderMaterial({uniforms:{light:U.light,wx:U.wx},
      vertexShader:`varying vec3 vN; varying float vH,vR; void main(){ vR=fract(sin(dot(instanceMatrix[3].xz,vec2(91.7,47.3)))*4375.5); float k=step(0.84,vR); vec3 s=position*(0.74+0.46*fract(sin(dot(position+vR,vec3(12.9,78.2,37.7)))*4375.5)); s.xz*=mix(1.0-0.22*smoothstep(-0.2,1.0,s.y),0.85*(0.55-0.5*s.y),k); s.y*=mix(1.0,1.45,k); vec4 p=instanceMatrix*vec4(s,1.0); vN=normalize(position); vH=position.y; gl_Position=projectionMatrix*modelViewMatrix*p; }`,
      fragmentShader:`uniform vec3 light; uniform vec4 wx; varying vec3 vN; varying float vH,vR; void main(){ vec3 c=mix(mix(vec3(0.20,0.30,0.15),vec3(0.37,0.43,0.22),fract(vR*7.3)),vec3(0.13,0.24,0.16),step(0.84,vR)); c*=0.66+0.40*smoothstep(-0.9,0.9,vH); `+LT+` c*=0.62+0.70*max(dot(normalize(vN),Lw),0.0); `+wx+` gl_FragColor=vec4(c,1.0); }`}),tr.length);
    const m4=new THREE.Matrix4(); tr.forEach((t,i)=>{ const h=t[3]/1000; m4.makeScale(h*0.50,h*0.72,h*0.50); m4.setPosition(t[0],this.y(t[1])+h*0.60,t[2]); this.tr.setMatrixAt(i,m4); }); G.add(this.tr); this.tr.frustumCulled=false;
    /* spray over the working outlets */
    const N=pc?1200:400,ps2=new Float32Array(N*3),e2=new Float32Array(N*4),jj=new Float32Array(N); for(let i=0;i<N;i++){const o=d.outlets[i%4],w=(Math.random()-.5)*0.011; ps2.set([o[0]-d.dir[1]*w+d.dir[0]*0.002,0,o[1]+d.dir[0]*w+d.dir[1]*0.002],i*3); e2.set([Math.random(),Math.random(),Math.random(),Math.random()],i*4); jj[i]=i%4;}
    const sg=new THREE.BufferGeometry(); sg.setAttribute("position",new THREE.BufferAttribute(ps2,3)); sg.setAttribute("e",new THREE.BufferAttribute(e2,4)); sg.setAttribute("j",new THREE.BufferAttribute(jj,1));
    this.oj=new THREE.Points(sg,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{...this.oU,dr:{value:new THREE.Vector2(...d.dir)},y0:{value:0}},
      vertexShader:`attribute vec4 e; attribute float j; uniform float tm,q,pw,y0; uniform vec4 ac; uniform vec2 dr; varying float vA; void main(){ float a=j<0.5?ac.x:j<1.5?ac.y:j<2.5?ac.z:ac.w,t=fract(e.x+tm*(0.45+0.35*e.y)); vec3 p=position; p.xz+=dr*(0.010+0.030*q)*(0.5+e.z)*t+vec2(-dr.y,dr.x)*(e.w-0.5)*0.010*t; p.y=y0+0.0008+(0.0035+0.006*q)*(0.4+e.y)*4.0*t*(1.0-t);
        vec4 m=modelViewMatrix*vec4(p,1.0); float z=(0.0010+0.0030*t)*(0.7+0.6*q)/(pw*length(m.xyz)); gl_Position=projectionMatrix*m; gl_PointSize=clamp(z,0.0,48.0); vA=a*step(e.w,0.30+0.70*q)*(1.0-t)*smoothstep(0.0,0.1,t)*smoothstep(0.7,2.0,z)*0.42; }`,
      fragmentShader:`varying float vA; void main(){ float r=length(gl_PointCoord-0.5)*2.0,a=vA*(1.0-smoothstep(0.1,1.0,r)); if(a<0.01) discard; gl_FragColor=vec4(0.95,0.985,1.0,a); }`})); this.oj.renderOrder=3; this.oj.frustumCulled=false; G.add(this.oj); },
  damTick(q){ const L=this.tail(q),O=this.oU,y=this.y(L),A=[0,1,2,3].map(i=>Math.max(0,Math.min(1,q*4-i))); O.lv.value=L; O.ac.value.set(...A); this.tw.position.y=y; this.oj.material.uniforms.y0.value=y; this.oj.visible=q>0.01;
    const s=A.map(v=>v>0.02?1:0).join(""); if(s!==this.dots){this.dots=s; const e=$("oD"); if(e)e.innerHTML=[...s].map(v=>`<i class="${v==="1"?"on":""}"></i>`).join("");} },
  /* camera below the dam, looking at the powerhouse and the dam */
  hpp(){ if(innerWidth<=900){ const c=document.body.classList; if(c.contains("hz")){c.remove("hz"); if(this.on)this.toggle(true); else view("res"); return;} c.add("hz"); }
    const o=this.D.outlets,x=(o[0][0]+o[3][0])/2,z=(o[0][1]+o[3][1])/2,y=this.y(745),n=innerWidth<=900,k=n?1.5:1; homeV=false; animTo(new THREE.Vector3(x-0.43*k,y+0.27*k,z+0.25*k),new THREE.Vector3(x-0.045,y-0.015,z+0.035),1500); }
});
