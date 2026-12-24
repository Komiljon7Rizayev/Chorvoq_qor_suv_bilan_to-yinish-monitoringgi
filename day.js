/* Daily mode: MODIS daily snow, water level between images, daily weather (Open-Meteo archive, NOAA GSOD station) and its visual effects. */
const DAY_T={
 uz:{sln:(z,r)=>`Qor taxminan ${z} m dan balandda${r?", pastda yomğir":""}`,day:"Kunlik",dHint:"Kunni tanlang",wx:["Quyoşli","Biroz bulutli","Bulutli","Yomğirli","Qorli"],dSnow:"MODIS, kunlik",dSeen:v=>`şu kuni bulutsiz qismi ${v}%`,d7:"oxirgi 7 kunda",dNo7:"oxirgi 7 kunda qor maydoni kamaymagan",dMonth:"oylik qiymat",dWi:"ikki surat orasidagi hisob",
  rain:"yomğir",snow:"qor",cloud:"bulut",wind:"şamol",kmh:"km/soat",mt:"toğda, 2700 m balandlikda",nsn:"yangi qor",st:"Piskom stansiyasi, ölçangan",inM:"Oyda",days:"kun",tAvg:"örtaça",pr:"yoğin",lgWx:"ob-havo effekti",fill:"MODIS kunlik (töldirilgan oy)",one:d=>`Sentinel-2, ${d} dekabr surati (oy tugamagan)`,upTo:(d,M)=>`1–${d} ${M.toLowerCase()}`,prAx:"yoğin, mm",dCh:"Kunlik qor, suv yuzasi va yoğin"},
 en:{sln:(z,r)=>`Snow above about ${z} m${r?", rain below":""}`,day:"Daily",dHint:"Pick a day",wx:["Sunny","Partly cloudy","Overcast","Rain","Snow"],dSnow:"MODIS, daily",dSeen:v=>`cloud-free part that day ${v}%`,d7:"over the last 7 days",dNo7:"no snow-cover loss over the last 7 days",dMonth:"monthly value",dWi:"interpolated between images",
  rain:"rain",snow:"snow",cloud:"cloud",wind:"wind",kmh:"km/h",mt:"in the mountains, at 2700 m",nsn:"fresh snow",st:"Pskem station, measured",inM:"This month",days:"days",tAvg:"mean",pr:"precip.",lgWx:"weather effect",fill:"MODIS daily (filled month)",one:d=>`Sentinel-2 image of ${d} December (month not finished)`,upTo:(d,M)=>`${M} 1–${d}`,prAx:"precipitation, mm",dCh:"Daily snow, water surface and precipitation"},
 ru:{sln:(z,r)=>`Снег выше примерно ${z} м${r?", ниже дождь":""}`,day:"По дням",dHint:"Выберите день",wx:["Солнечно","Переменная облачность","Пасмурно","Дождь","Снег"],dSnow:"MODIS, за день",dSeen:v=>`без облаков в этот день ${v}%`,d7:"за последние 7 дней",dNo7:"за 7 дней площадь снега не сократилась",dMonth:"значение за месяц",dWi:"расчёт между снимками",
  rain:"дождь",snow:"снег",cloud:"облачность",wind:"ветер",kmh:"км/ч",mt:"в горах, на высоте 2700 м",nsn:"свежий снег",st:"станция Пскем, измерено",inM:"За месяц",days:"дн.",tAvg:"средняя",pr:"осадки",lgWx:"эффект погоды",fill:"MODIS по дням (заполненный месяц)",one:d=>`Sentinel-2, снимок ${d} декабря (месяц не завершён)`,upTo:(d,M)=>`${M}, 1–${d}`,prAx:"осадки, мм",dCh:"Снег, водная поверхность и осадки по дням"}};
const WX_IC=["☀️","⛅","☁️","🌧️","❄️"];
const DAY={D:null,on:false,d:1,off:{},cur:null,ez:0,wx:[0.15,1,0],goal:[0.15,1,0],pl:0,ph:0,gl_:0,gh:0,sy:9,
  U(){ return {dayT:{value:null},dayB:{value:null},persist:{value:tex("img/persist.png")},dayOn:{value:0},dMix:{value:1},dOff:{value:new THREE.Vector2()},dOffB:{value:new THREE.Vector2()},wx:{value:new THREE.Vector4(0,1,0,0)},showWx:{value:1}}; },
  async load(){ this.D=await grab("data/day.json","json"); let o=0; const [y0,m0]=this.D.start.split("-").map(Number);
    for(let y=y0,m=m0;o<this.D.n;){ const n=new Date(y,m,0).getDate(); this.off[`${y}-${String(m).padStart(2,"0")}`]=[o,Math.min(n,this.D.n-o),n]; o+=n; if(++m>12){m=1;y++;} }
    for(const l in DAY_T)Object.assign(T[l],DAY_T[l]); },
  init(){ const U=mat.uniforms, W=META.width_m/1000,Hh=META.height_m/1000;
    // sky: full-screen quad behind the scene; the sun disc keeps its place on the screen and is hidden by the mountains
    this.sky=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({depthWrite:false,uniforms:{wx:U.wx,uTime:U.uTime,iv:{value:new THREE.Matrix4()},asp:{value:1},sp:{value:new THREE.Vector2(0.1,0.8)}},
      vertexShader:`varying vec2 p; void main(){p=position.xy; gl_Position=vec4(position.xy,0.99999,1.0);}`,
      fragmentShader:`uniform vec4 wx; uniform float uTime,asp; uniform vec2 sp; uniform mat4 iv; varying vec2 p;`+GL_NOISE+`
      void main(){ vec4 a=iv*vec4(p,1.0,1.0),b=iv*vec4(p,-1.0,1.0); vec3 d=normalize(a.xyz/a.w-b.xyz/b.w); float h=d.y;
        vec3 clr=h>0.0?mix(vec3(0.50,0.68,0.84),vec3(0.13,0.36,0.67),pow(clamp(h*1.6,0.0,1.0),0.6)):mix(vec3(0.50,0.68,0.84),vec3(0.20,0.36,0.55),pow(clamp(-h*1.7,0.0,1.0),0.6));
        vec3 gry=mix(vec3(0.52,0.57,0.63),vec3(0.27,0.32,0.39),clamp(abs(h)*1.4,0.0,1.0)); vec3 c=mix(clr,gry,smoothstep(0.35,0.95,wx.x)); c*=1.0-0.25*wx.z;
        vec2 q=(p-sp)*vec2(asp,1.0); float r=length(q),an=atan(q.y,q.x), s=wx.y;
        float ray=0.5+0.5*sin(an*9.0+uTime*0.12)*sin(an*5.0-uTime*0.09);
        c+=s*(vec3(1.0,0.86,0.55)*(0.55*exp(-r*5.5)+0.20*exp(-r*1.7)*(0.6+0.4*ray))); c=mix(c,vec3(1.0,0.97,0.84),smoothstep(0.35,0.7,s)*(1.0-smoothstep(0.066,0.076,r)));
        vec2 cp=vec2(p.x*asp*1.5+uTime*0.008+31.7,p.y*2.6+17.3); float n=fbm(cp*1.4+3.0),t0=mix(0.86,0.36,wx.x), cd=smoothstep(t0,t0+0.26,n+0.12*fbm(cp*4.0)); c=mix(c,mix(vec3(0.97),vec3(0.60,0.65,0.71),smoothstep(0.5,1.0,wx.x)),cd*0.75);
        gl_FragColor=vec4(mix(vec3(0.1333,0.1961,0.2902),c,wx.w),1.0); }`}));
    this.sky.frustumCulled=false; this.sky.renderOrder=-10; scene.add(this.sky);
    // cloud deck over the catchment: patches only, so the map stays readable
    const cg=new THREE.PlaneGeometry(W*1.05,Hh*1.05); this.cl=[10.6,11.6].map((y,i)=>{ const m=new THREE.Mesh(cg,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{wx:U.wx,uTime:U.uTime,k:{value:i}},
      vertexShader:`varying vec3 w; varying vec2 u; void main(){u=uv; vec4 a=modelMatrix*vec4(position,1.0); w=a.xyz; gl_Position=projectionMatrix*viewMatrix*a;}`,
      fragmentShader:`uniform vec4 wx; uniform float uTime,k; varying vec3 w; varying vec2 u;`+GL_NOISE+`
      void main(){ vec2 p=w.xz*0.052+vec2(uTime*0.010,uTime*0.004)+k*0.35; float n=fbm(p)+0.22*(fbm(p*4.3)-0.5), t0=mix(0.80,0.46,wx.x), a=smoothstep(t0,t0+0.20,n);
        vec2 e=min(u,1.0-u); a*=smoothstep(0.0,0.14,min(e.x,e.y))*smoothstep(4.0,16.0,distance(cameraPosition,w)); float sh=smoothstep(t0,t0+0.38,n);
        vec3 c=mix(vec3(0.99),mix(vec3(0.80,0.85,0.91),vec3(0.52,0.57,0.64),smoothstep(0.55,1.0,wx.x)),sh); gl_FragColor=vec4(c,a*0.50*wx.w*smoothstep(0.08,0.35,wx.x)); }`}));
      m.rotation.x=-Math.PI/2; m.position.y=y; m.renderOrder=5+i; m.frustumCulled=false; scene.add(m); return m; });
    // ground height for the particles (rain below the +1 C height, snow above it)
    const st=4,hx=Math.floor(META.nx/st),hy=Math.floor(META.ny/st),hf=new Float32Array(hx*hy); for(let r=0;r<hy;r++)for(let c=0;c<hx;c++)hf[r*hx+c]=(HGT[r*st*META.nx+c*st]-META.hmin)/500;
    const ht=new THREE.DataTexture(hf,hx,hy,THREE.RedFormat,THREE.FloatType); ht.internalFormat="R32F"; ht.minFilter=ht.magFilter=THREE.NearestFilter; ht.needsUpdate=true;
    const pu={C:{value:new THREE.Vector3()},S:{value:new THREE.Vector3(1,1,1)},uT:{value:0},hT:{value:ht},ext:{value:new THREE.Vector2(W,Hh)},sy:{value:9},am:{value:new THREE.Vector2()},wnd:{value:0.1},pr:{value:1},wx:U.wx,clip:U.clip,bk:{value:0}}; this.pu=pu;
    const VS=`attribute vec4 sd; uniform vec3 C,S; uniform float uT,sy,wnd,pr,bk; uniform sampler2D hT,clip; uniform vec2 ext,am; varying float vA;
      void main(){ vec3 q=sd.xyz; float s1=fract(sd.x*91.7+sd.z*37.3); vec3 dr=vec3(wnd,-1.0,wnd*0.4)*uT*(0.8+0.5*s1)*SPEED; dr.xz*=S.y/S.x; SWAY vec3 p=fract(q+dr-C/S); vec3 w=C+(p-0.5)*S;
        vec2 u=w.xz/ext+0.5; float g=texture2D(hT,u).r; bool ok=u.x>0.0&&u.y>0.0&&u.x<1.0&&u.y<1.0&&(bk>0.5||texture2D(clip,vec2(u.x,1.0-u.y)).b>0.5); float a=mix(am.x,am.y,clamp((g-0.616)/3.6,0.0,1.0)); float f=smoothstep(sy-0.35,sy+0.35,g);
        vA=(ok&&fract(sd.y*57.3+sd.x*13.1)<a)?(SIDE)*smoothstep(0.5,0.38,abs(p.y-0.5))*wx_:0.0; `;
    const mk=(n,pts,snow)=>{ const g=new THREE.BufferGeometry(),k=pts?1:2,a=new Float32Array(n*k*4); for(let i=0;i<n;i++){const s=[Math.random(),Math.random(),Math.random()]; for(let j=0;j<k;j++)a.set([...s,j],(i*k+j)*4);}
      g.setAttribute("sd",new THREE.BufferAttribute(a,4)); g.setAttribute("position",new THREE.BufferAttribute(new Float32Array(n*k*3),3));
      const vs="uniform vec4 wx;\n"+VS.replace("SPEED",snow?"0.10":"1.15").replace("SWAY",snow?"dr.xz+=0.012*vec2(sin(uT*1.3+sd.x*40.0),cos(uT*1.1+sd.z*40.0));":"").replace("SIDE",snow?"f":"1.0-f").replace("wx_","wx.w");
      const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:pu,vertexShader:vs+(pts?`gl_Position=projectionMatrix*viewMatrix*vec4(w,1.0); gl_PointSize=vA>0.01?(2.2+3.0*fract(sd.z*17.0))*pr:0.0; }`:`w-=normalize(vec3(-wnd,1.0,-wnd*0.4))*sd.w*(S.y*0.045+S.x*0.009)*(0.7+0.6*s1); gl_Position=vA>0.01?projectionMatrix*viewMatrix*vec4(w,1.0):vec4(2.0,2.0,2.0,1.0); vA*=1.0-0.75*sd.w; }`),
        fragmentShader:pts?`varying float vA; void main(){ float r=length(gl_PointCoord-0.5)*2.0; if(r>1.0||vA<0.01)discard; gl_FragColor=vec4(mix(vec3(1.0),vec3(0.42,0.54,0.72),smoothstep(0.45,0.95,r)),vA*0.95*(1.0-smoothstep(0.8,1.0,r))); }`:`varying float vA; void main(){ gl_FragColor=vec4(0.74,0.87,1.0,vA*0.72); }`});
      const o=pts?new THREE.Points(g,m):new THREE.LineSegments(g,m); o.frustumCulled=false; o.renderOrder=8; scene.add(o); return o; };
    this.rain=mk(9000,false,false); this.snow=mk(8000,true,true);
    $("vDay").onclick=()=>{ if(!this.on){ if(this.dk!==months[idx].k)this.d=1; if(yearSel==="all"){ if(months[idx].y!==2026){idx=first(2026); this.d=1;} yearSel="2026"; $("fYear").value=yearSel; } } this.toggle(!this.on); }; $("dStrip").onclick=e=>{const b=e.target.closest("[data-d]"); if(!b)return; if(!this.on){this.d=+b.dataset.d; yearSel=String(months[idx].y); $("fYear").value=yearSel; this.toggle(true);} else this.set(+b.dataset.d);};
    const pl=document.querySelector(".player"),sz=()=>document.documentElement.style.setProperty("--pl",(pl.offsetHeight+16)+"px"); new ResizeObserver(sz).observe(pl); sz(); },
  i(){ const o=this.off[months[idx].k]; return o?o[0]+Math.min(this.d,o[1])-1:-1; },
  toggle(v){ if(playing)togglePlay(); if(v)meltMode(false); this.on=v; document.body.classList.toggle("dayon",v); $("vDay").classList.toggle("on",v); if(v&&mat.uniforms.mode.value<0.5)setMode(1);
    if(!v){ mat.uniforms.dayOn.value=0; this.cur=null; refreshCh1(); } go(idx); },
  set(d){ const o=this.off[months[idx].k]; this.d=Math.max(1,Math.min(o[1],d)); this.apply(); this.ui(); },
  step(s){ const d=this.d+s; if(d<1||d>this.off[months[idx].k][1])return false; this.set(d); return true; },   // never leaves the chosen month
  /* height above which the day's precipitation falls as snow: +1 °C level between the 900 m and 2700 m daily means, kept consistent with what the model gives at those two heights */
  snl(i){ const D=this.D; let z=D.sl[i]; if(D.c[i]===4)return 300; if(D.sm[i]>=1)z=Math.min(z,2700); else if(D.rm[i]>=1)z=Math.max(z,2700); return D.c[i]===3?Math.max(z,1100):z; },
  apply(){ if(!this.on)return; const U=mat.uniforms,m=months[idx],o=this.off[m.k]; this.d=Math.min(this.d,o[1]); const i=this.i(),D=this.D,key=m.k+this.d;
    const tx=tex(`day/${m.k}.webp`),put=()=>{ if(!this.on||key!==months[idx].k+this.d||this.cur===key)return; const f=!this.cur; U.dayB.value=f?tx:U.dayT.value; U.dOffB.value.copy(U.dOff.value); U.dayT.value=tx; U.dOff.value.set((this.d-1)%6,Math.floor((this.d-1)/6)); if(f)U.dOffB.value.copy(U.dOff.value); U.dMix.value=0; this.t0=performance.now(); U.dayOn.value=1; this.cur=key; dirty=true; };
    tx.$ok?put():(tx.$cb??=[]).push(put); this.dk=m.k;
    SUV.man=false; SUV.from=SUV.lvl; SUV.to=SUV.B.vL(D.w[i]); SUV.t0=performance.now(); SUV.ms=900;
    // river index: linear between the middles of neighbouring months
    const S=SUV,n=S.sj.n,K=S.sj.months.indexOf(m.k),x=(this.d-0.5)/o[2]-0.5,q=Math.max(0,Math.min(S.sj.months.length-1,K+(x<0?-1:1))),w=Math.abs(x);
    for(const [g,l] of [[S.st.geometry.attributes,S.sl],[S.rv.geometry.attributes,S.rl]]){ for(let j=0;j<l.length;j++)g.m0.array[j]=g.m1.array[j]=(S.sm[K*n+l[j]]*(1-w)+S.sm[q*n+l[j]]*w)/255; g.m0.needsUpdate=g.m1.needsUpdate=true; }
    // weather
    const c=D.c[i],mm=v=>v<0.3?0:Math.min(1,0.22+v/16),pL=D.r[i]/10+D.s[i]/7,pH=D.rm[i]/10+D.sm[i]/7; this.goal=[c===0?Math.min(0.22,D.cl[i]/200):c===1?0.45:c===2?0.92:0.88,[1,0.75,0.06,0.10,0.08][c],c===3?Math.min(1,0.35+D.r[i]/200):0];
    this.gl_=c>=3?Math.max(0.3,mm(pL)):0; this.gh=mm(pH); this.sy=(this.snl(i)-META.hmin)/500; this.pu.wnd.value=Math.min(0.5,D.wd[i]/60); },
  // rain rings: one size for the whole reservoir, chosen from the camera distance; a change of size cross-fades
  rings(dt){ const b=SUV.b,m=SUV.wm; if(!b||!m)return; const g=controls.target,x=Math.max(b.x0,Math.min(b.x0+b.w,g.x)),z=Math.max(b.z0,Math.min(b.z0+b.h,g.z));
    const f=Math.log2(Math.hypot(camera.position.x-x,camera.position.y-g.y,camera.position.z-z)/7.3),R=m.uniforms.rk.value,n0=this.rn; if(R.z<1)R.z=Math.min(1,R.z+dt/0.6);
    if(n0==null||(R.z>=1&&Math.abs(f-n0)>0.6)){ const n=Math.max(-1,Math.min(2,Math.round(f))); if(n!==n0){ R.x=R.y; R.y=5.5*2**-n; R.z=n0==null?1:0; this.rn=n; } } },
  tick(now){ const U=mat.uniforms,dt=Math.min(0.1,(now-(this.tl||now))/1000); this.tl=now; const e=this.on&&U.showWx.value>0.5?1:0,k=1-Math.exp(-dt*3.2); if(Math.abs(this.ez-e)<0.002)this.ez=e; else this.ez+=(e-this.ez)*k;
    if(U.dMix.value<1&&this.t0!=null){U.dMix.value=Math.min(1,(now-this.t0)/800); dirty=true;}
    for(let j=0;j<3;j++)this.wx[j]+=(this.goal[j]-this.wx[j])*k; this.pl+=(this.gl_-this.pl)*k; this.ph+=(this.gh-this.ph)*k; U.wx.value.set(this.wx[0],this.wx[1],this.wx[2],this.ez);
    const v=this.ez>0; this.sky.visible=v; this.cl.forEach(c=>c.visible=v&&!SUV.on); const pv=v&&(this.pl>0.02||this.ph>0.02); this.rain.visible=this.snow.visible=pv; if(!v)return; this.rings(dt);
    this.sky.material.uniforms.iv.value.copy(camera.matrixWorld).multiply(camera.projectionMatrixInverse); this.sky.material.uniforms.asp.value=camera.aspect; const az=Math.atan2(camera.position.x-controls.target.x,camera.position.z-controls.target.z); this.sky.material.uniforms.sp.value.set(-0.02+0.16*Math.sin(az),0.80);
    if(pv){ const P=this.pu,d=camera.position.distanceTo(controls.target),s=Math.max(7,Math.min(150,d*1.35)),sy=Math.max(4.5,Math.min(11,d*0.8)); P.S.value.set(s,sy,s); P.C.value.copy(controls.target).lerp(camera.position,0.22); P.C.value.y=Math.max(sy/2,Math.min(11-sy/2,P.C.value.y)); let den=1; P.bk.value=SUV.on?1:0; if(SUV.on){ const b=SUV.b,S=P.S.value,C=P.C.value,top=SUV.y(SUV.B.zmax)+1; S.set(Math.min(s,b.w),Math.min(sy,top),Math.min(s,b.h)); C.x=Math.max(b.x0+S.x/2,Math.min(b.x0+b.w-S.x/2,C.x)); C.z=Math.max(b.z0+S.z/2,Math.min(b.z0+b.h-S.z/2,C.z)); C.y=Math.max(S.y/2,Math.min(top-S.y/2,C.y)); den=Math.max(0.3,Math.min(1,1.6*S.x*S.y*S.z/(s*s*sy))); } /* reservoir block: rain and snow only above the block */ P.uT.value=now/1000%600; P.sy.value=this.sy; P.am.value.set(this.pl,this.ph); P.pr.value=renderer.getPixelRatio(); const N=(SUV.fps<20?0.4:1)*den; this.rain.geometry.setDrawRange(0,Math.floor(9000*N)*2); this.snow.geometry.setDrawRange(0,Math.floor(8000*N)); dirty=true; } },
  strip(){ const k=months[idx].k,o=this.off[k],s=$("dStrip"); if(!o){s.innerHTML="";return;} if(s.$k!==k+L){ s.$k=k+L; let h=""; for(let d=1;d<=o[1];d++){const i=o[0]+d-1,c=this.D.c[i]; h+=`<button data-d="${d}" class="w${c}" title="${d} ${t("M")[months[idx].m]}: ${t("wx")[c]}, ${fmt(this.D.t[i]/10,0)} °C"><i>${WX_IC[c]}</i>${d}</button>`;} s.innerHTML=h; }
    [...s.children].forEach((b,j)=>b.classList.toggle("on",this.on&&j===this.d-1)); if(this.on&&innerWidth<=900){const b=s.children[this.d-1]; s.scrollLeft=b.offsetLeft-s.clientWidth/2;} },
  ui(){ this.strip(); if(this.on)syncSlider(); const m=months[idx],o=this.off[m.k],D=this.D,w=$("wxC"); if(!o){w.innerHTML="";return;}
    const T1=v=>`${fmt(v/10,0)} °C`;
    if(!this.on){ const n=[0,0,0,0,0]; let ts=0,p=0; for(let i=o[0];i<o[0]+o[1];i++){n[D.c[i]]++; ts+=D.t[i]; p+=D.r[i]/10+D.s[i]/7;}
      w.innerHTML=`<div class="wl">${n.map((v,c)=>v?`<span title="${t("wx")[c]}">${WX_IC[c]} ${v}</span>`:"").join("")}<em>${t("days")}</em></div><div class="ws">${o[1]<o[2]?t("upTo")(o[1],t("M")[m.m])+": ":""}${t("tAvg")} ${T1(ts/o[1])} · ${t("pr")} ${fmt(p,0)} mm</div>`; return; }
    const i=this.i(),c=D.c[i],M=t("M"); $("mName").textContent=L==="en"?`${this.d} ${M[m.m].toUpperCase()} ${m.y}`:`${this.d} ${M[m.m].toUpperCase()} ${m.y}`; $("sLab").textContent=`${this.d} ${M[m.m]} ${m.y}`; $("mSub").textContent=`${t("snowSrc")}: ${t("dSnow")} · ${t("dSeen")(D.ck[i])}`;
    const pc=[D.r[i]>=1?`${t("rain")} ${fmt(D.r[i]/10,1)} mm`:"",D.s[i]>=1?`${t("nsn")} ${fmt(D.s[i]/10,1)} cm`:""].filter(Boolean),pm=[D.rm[i]>=1?`${t("rain")} ${fmt(D.rm[i]/10,1)} mm`:"",D.sm[i]>=1?`${t("nsn")} ${fmt(D.sm[i]/10,1)} cm`:""].filter(Boolean);
    w.innerHTML=`<div class="wl big"><span>${WX_IC[c]}</span><b>${t("wx")[c]}</b><b>${T1(D.t[i])}</b></div><div class="ws">${[...pc,`${t("cloud")} ${D.cl[i]}%`,`${t("wind")} ${D.wd[i]} ${t("kmh")}`].join(" · ")}</div><div class="ws">${t("mt")}: ${[T1(D.tm[i]),...pm].join(" · ")}</div>`+((z,p)=>p&&z>950&&z<4300?`<div class="ws sl">❄️ ${t("sln")(fmt(Math.round(z/50)*50),c>=3||D.rm[i]>=1)}</div>`:"")(this.snl(i),c>=3||D.rm[i]>=3||D.sm[i]>=2)+(D.pt[i]!=null?`<div class="ws st">${t("st")}: ${fmt(D.pt[i],1)} °C${D.pp[i]!=null?` · ${fmt(D.pp[i],1)} mm`:""}</div>`:"");
    const sn=D.sn[i],p7=i>=7?D.sn[i-7]-sn:null; $("kSnow").innerHTML=`${fmt(sn)}<small>km²</small>`; $("kSnowS").textContent=`${t("ofBasin")(fmt(sn/S.land_km2*100,0))} · ${t("dSnow")}`; $("kSnowB").style.width=sn/S.land_km2*100+"%";
    $("kMelt").innerHTML=p7==null?"—":`${fmt(Math.max(0,p7))}<small>km²</small>`; $("kMeltS").textContent=p7>0?t("d7"):t("dNo7");
    { const v=$("kVegS"); const x=" · "+(m.one?`${t("img")}: ${m.one.slice(8)}.${m.one.slice(5,7)}`:t("dMonth")); if(!v.textContent.includes(x))v.innerHTML=v.innerHTML.replace("<em>",x+"<em>"); }
    $("kWater").innerHTML=`${fmt(D.w[i],1)}<small>km²</small>`; $("kWaterS").textContent=D.wo[i]===1?`${t("img")}: Sentinel-2`:t("dWi"); this.chart(); },
  chart(){ if(!ch1)return; const m=months[idx],[o,n]=this.off[m.k],D=this.D,ds=ch1.data.datasets,R=[...Array(n).keys()]; ch1.$day=true; ch1.$y=null; ch1.$gaps=null; ch1.$keys=R.map(j=>j+1); ch1.data.labels=R.map(j=>innerWidth>700||!j||(j+1)%5===0?j+1:""); ds[0].data=R.map(j=>D.sn[o+j]/1000); ds[0].pointRadius=R.map(()=>0); ds[1].data=R.map(j=>D.w[o+j]); ds[1].pointRadius=R.map(j=>D.wo[o+j]===1?4:0); ds[2].data=[];
    ds[3]=this.bar||(this.bar={type:"bar",yAxisID:"y2",backgroundColor:"rgba(160,190,255,.55)",barPercentage:.7,order:9}); ds[3].label=t("prAx"); ds[3].data=R.map(j=>Math.round((D.r[o+j]/10+D.s[o+j]/7)*10)/10); ch1.options.scales.y2={display:false,min:0,max:Math.max(30,...ds[3].data)*1.6};
    ds[0].label=t("dsSnow"); ds[1].label=t("dsWater"); $("ch1r").textContent=`${t("M")[m.m]} ${m.y}`; ch1.$cursor=this.d-1; ch1.update("none"); }
};
