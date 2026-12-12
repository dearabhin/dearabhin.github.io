/* Interactive cortex. Positions, normals and fold values come from geometry.js.
   A shared software depth grid culls hidden glyphs on both rendering paths. */
(() => {
  'use strict';
  let canvas=document.getElementById('brain');
  const stage=canvas.parentElement, root=document.documentElement;
  const bytes=atob(window.cortexData), view=new DataView(Uint8Array.from(bytes,c=>c.charCodeAt(0)).buffer);
  delete window.cortexData;
  const N=bytes.length/10, xyz=new Float32Array(N*8), coords=new Float32Array(N*5);
  let seed=756;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let i=0;i<N;i++){
    const off=i*10,j=i*8;
    xyz[j]=view.getInt16(off,true)/10;
    xyz[j+1]=view.getInt16(off+2,true)/10+18;
    xyz[j+2]=view.getInt16(off+4,true)/10-5;
    for(let k=0;k<3;k++)xyz[j+3+k]=view.getInt8(off+6+k)/127;
    xyz[j+6]=view.getUint8(off+9)/255;
    xyz[j+7]=rand();
  }
  const vertex=`
    precision highp float;
    attribute vec4 particle;
    attribute vec2 seedSize;
    uniform float clock;
    uniform float light;
    uniform float dots;
    varying mediump vec3 ink;
    varying mediump float bitValue;
    varying mediump float grain;
    varying mediump float shape;
    void main(){
      float seed=seedSize.x;
      float signal=sin(3.4*particle.x+particle.y*1.7-clock*1.45+particle.z*3.);
      float pulse=smoothstep(.73,1.,signal);
      float glow=clamp(particle.w*(.93+.24*pulse),0.,1.);
      vec3 deep=mix(vec3(.045,.18,.5),vec3(.33,.67,1.),smoothstep(.04,.67,glow));
      vec3 color=mix(deep,vec3(.91,.985,1.),smoothstep(.59,1.,glow));
      ink=mix(color,mix(vec3(.35,.63,.92),vec3(.01,.14,.39),glow),light);
      bitValue=mod(floor(clock*(.36+seed*.46)+seed*99.),2.);
      grain=min(1.,.15+glow*1.35);
      shape=dots;
      gl_Position=vec4(particle.xy,0.,1.);
      gl_PointSize=seedSize.y*(1.+.09*pulse);
    }`;
  const fragment=`
    precision mediump float;
    varying mediump vec3 ink;
    varying mediump float bitValue;
    varying mediump float grain;
    varying mediump float shape;
    float segment(vec2 p,vec2 a,vec2 b){
      vec2 d=b-a; return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.));
    }
    void main(){
      vec2 p=gl_PointCoord-.5;
      float zero=abs(length(vec2(p.x,max(abs(p.y)-.112,0.)))-.18);
      float one=min(segment(p,vec2(-.12,-.18),vec2(.015,-.297)),
                    min(segment(p,vec2(.015,-.297),vec2(.015,.298)),
                    segment(p,vec2(-.12,.298),vec2(.15,.298))));
      float d=mix(zero,one,bitValue);
      float glyph=1.-smoothstep(.028,.105,d);
      float dotInk=1.-smoothstep(.065,.18,length(p));
      float a=grain*(mix(glyph,dotInk,shape)+.1*exp(-15.*dot(p,p)));
      gl_FragColor=vec4(ink,min(1.,a));
    }`;
  const particles=new Float32Array(N*6);
  function gpu(gl){
    const program=gl.createProgram();
    for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
      const shader=gl.createShader(type);
      gl.shaderSource(shader,source);gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program,shader);
    }
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,particles.byteLength,gl.DYNAMIC_DRAW);
    for(const [name,n,offset] of [['particle',4,0],['seedSize',2,16]]){
      const loc=gl.getAttribLocation(program,name);
      gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,n,gl.FLOAT,false,24,offset);
    }
    const uniforms=['clock','dots','light'].map(k=>gl.getUniformLocation(program,k));
    gl.enable(gl.BLEND);
    return (count,t,mix,light)=>{
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.blendFuncSeparate(gl.SRC_ALPHA,light?gl.ONE_MINUS_SRC_ALPHA:gl.ONE,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
      [t,mix,+light].forEach((v,i)=>gl.uniform1f(uniforms[i],v));
      gl.bufferSubData(gl.ARRAY_BUFFER,0,particles.subarray(0,count*6));
      gl.drawArrays(gl.POINTS,0,count);
    };
  }
  function software(ctx){
    // Cache glyphs in a small atlas so Canvas need not rasterize fonts every frame.
    const tiles=document.createElement('canvas'),g=tiles.getContext('2d');
    tiles.width=96;tiles.height=32*32;
    const ramps=[['#143b9a','#2465c8','#428cec','#6bb4ff','#c0edff','#eefbff'],['#84b9ff','#427ace','#205aad','#1254a0','#00266a','#001741']];
    for(let n=0;n<32;n++){
      const l=(n%16)/15;
      g.fillStyle=ramps[n>>4][Math.round(l*5)];
      g.globalAlpha=Math.min(1,.15+1.35*l);
      g.font='bold 28px monospace';g.textAlign='center';g.textBaseline='middle';
      g.fillText('0',16,32*n+17);g.fillText('1',48,32*n+17);
      g.beginPath();g.arc(80,32*n+16,4.1,0,Math.PI*2);g.fill();
    }
    return (count,t,mix,light)=>{
      const W=canvas.width,H=canvas.height;
      ctx.clearRect(0,0,W,H);ctx.globalCompositeOperation=light?'source-over':'lighter';
      for(let i=0;i<count*6;i+=6){
        const x=particles[i],y=particles[i+1],s=particles[i+4],size=particles[i+5];
        const pulse=Math.max(0,Math.sin(x*3.4+y*1.7-t*1.45+particles[i+2]*3)-.73);
        const shade=Math.min(15,Math.round(15*particles[i+3]*(.93+pulse)));
        const tile=s<mix?2:Math.floor(t*(.36+s*.46)+s*99)%2;
        ctx.drawImage(tiles,32*tile,32*(shade+16*light),32,32,(1+x)*W/2-size/2,(1-y)*H/2-size/2,size,size);
      }
    };
  }
  let paint, accelerated=false;
  try{
    const gl=canvas.getContext('webgl',{antialias:false,alpha:true,depth:false,powerPreference:'low-power'});
    if(gl){paint=gpu(gl);accelerated=true}
  }catch(e){console.warn('Using the 2D renderer',e.message)}
  function fallback(){
    const next=canvas.cloneNode(false);canvas.replaceWith(next);canvas=next;
    accelerated=false;paint=software(canvas.getContext('2d'));
  }
  if(!paint)fallback();
  const clamp=x=>Math.min(1,Math.max(0,x));
  const depth=new Float32Array(128*128);
  let width,height,dpr,count,scale,font;
  let yaw=0,pitch=0,angle=0,tilt=0,clock=0,wave=0,points=0,mode=0;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  let paused=reduce.matches,visible=true,raf=0,prev=0,drag=null;
  function resize(){
    width=stage.clientWidth;height=stage.clientHeight;
    dpr=Math.min(devicePixelRatio||1,2);
    canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
    scale=Math.min(width/215,height/166);
    count=Math.min(N,Math.max(4300,Math.floor(scale*scale*1390)));
    font=Math.max(6.8,scale*2.9)*dpr;
    request();
  }
  function draw(){
    const az=-1.19+angle+.32*Math.sin(clock*.34),el=.28+tilt+.10*Math.sin(clock*.49);
    const ca=Math.cos(az),sa=Math.sin(az),ce=Math.cos(el),se=Math.sin(el);
    const stride=128;
    depth.fill(-999);
    for(let i=0;i<count;i++){
      const j=i*8,m=i*5,x=xyz[j],y=xyz[j+1],z=xyz[j+2];
      const a=x*sa+y*ca,b=ce*a+se*z,p=425/(425-b);
      const u=(sa*y-ca*x)*p,v=(ce*z-se*a)*p;
      const facing=ce*(sa*xyz[j+3]+ca*xyz[j+4])+se*xyz[j+5];
      const idx=(64+Math.floor(v*.52))*stride+64+Math.floor(u*.52);
      coords[m]=u;coords[m+1]=v;coords[m+2]=b;coords[m+3]=facing;coords[m+4]=idx;
      if(depth[idx]<b)depth[idx]=b;
    }
    let n=0;
    for(let i=0;i<count;i++){
      const j=i*8,m=i*5,idx=coords[m+4],z=coords[m+2],seed=xyz[j+7];
      const front=Math.max(depth[idx],depth[idx+1],depth[idx-1],depth[idx+stride],depth[idx-stride]);
      const occ=clamp(1-(front-z-3)/12)*clamp((coords[m+3]+.13)*2.7);
      if(occ<.07&&wave<.01)continue;
      const crest=clamp((xyz[j+6]-.38)*3.3);
      const brightness=occ*(.24+.76*crest)*(.73+.25*clamp((z+30)/100))*(.76+seed*.36);
      let x=coords[m],y=coords[m+1];
      if(wave>.001){
        const f=seed*2-1,phase=f*12-clock*2,layer=i%21-10;
        const y1=(Math.sin(phase+layer*.11)*28+13*Math.cos(phase*1.73+layer*.18))*(1-f*f)+layer*2.4;
        x+=(f*94-x)*wave;
        y+=(y1-y)*wave+Math.sin(wave*Math.PI)*Math.sin(87*seed)*22;
      }
      const lum=brightness*(1-wave)+wave*(.22+seed*.49);
      if(lum<.04||wave>0&&i>count*(1-wave*.82))continue;
      particles[n++]=x*scale*2/width;particles[n++]=(y-2)*scale*2/height;
      particles[n++]=z*.01;particles[n++]=lum;particles[n++]=seed;
      particles[n++]=font*(.73+.38*crest+.12*seed)*(1-.36*wave);
    }
    paint(n/6,clock,Math.max(points,wave),root.dataset.theme==='light');
  }
  function request(){if(!raf&&visible&&!document.hidden)raf=requestAnimationFrame(frame)}
  function frame(now){
    raf=0;
    if(!visible||document.hidden)return;
    const dt=Math.min(.06,(now-prev)*.001);
    if(!accelerated&&dt<.028&&!paused){request();return}
    prev=now;
    if(!paused&&!drag)clock+=dt;
    const scroll=paused||reduce.matches?0:clamp((scrollY/innerHeight-.04)*2.3);
    const f=paused||reduce.matches?1:1-Math.exp(-dt*8);
    wave+=((mode===2?1:scroll)-wave)*f;points+=((mode===1?1:0)-points)*f;
    angle+=(yaw-angle)*f;tilt+=(pitch-tilt)*f;
    draw();
    if(!paused)request();
  }
  const play=document.querySelector('#play');
  function pause(state){
    paused=state;root.classList.toggle('paused',paused);
    play.setAttribute('aria-label',paused?'Play animation':'Pause animation');
    play.querySelector('path').setAttribute('d',paused?'M6 4 19 12 6 20Z':'M8 5v14m8-14v14');
    request();
  }
  play.onclick=()=>pause(!paused);
  reduce.addEventListener('change',()=>pause(reduce.matches));
  document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{
    mode=Number(b.dataset.mode);
    document.querySelectorAll('[data-mode]').forEach(el=>el.setAttribute('aria-pressed',el===b));
    request();
  });
  function bind(){
    canvas.onpointerdown=e=>{
      if(e.button!==0)return;
      canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,yaw,pitch];
    };
    canvas.onpointermove=e=>{
      if(!drag)return;
      yaw=drag[2]+(e.clientX-drag[0])*.011;
      pitch=Math.min(1.1,Math.max(-1.45,drag[3]+(e.clientY-drag[1])*.007));request();
    };
    canvas.onlostpointercapture=()=>{drag=null};
    canvas.onkeydown=e=>{
      if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
      e.preventDefault();yaw+=(e.key==='ArrowRight')*.19-(e.key==='ArrowLeft')*.19;
      pitch=Math.max(-1.45,Math.min(1.1,pitch+(e.key==='ArrowUp')*.13-(e.key==='ArrowDown')*.13));
      request();
    };
  }
  canvas.addEventListener('webglcontextlost',()=>{fallback();bind();resize()});
  bind();pause(paused);resize();
  new ResizeObserver(resize).observe(stage);
  new IntersectionObserver(([e])=>{visible=e.isIntersecting;request()}).observe(stage);
  new MutationObserver(request).observe(root,{attributes:true,attributeFilter:['data-theme']});
  document.addEventListener('visibilitychange',request);
})();
