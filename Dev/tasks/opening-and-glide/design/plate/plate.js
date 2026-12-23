/* "One plate": the name Geodd as a number plate, pressed out of metal. Drag, and a press line crosses the page: behind it the same
   plate is another country's. WebGL draws one page-sized picture: the country's flag as cloth, the shadows, and the plate lit by the pointer.
   The photos are ordinary pictures BEHIND the canvas, which leaves windows for them, so the plate and its shadow lie over them.
   The letters G E O D are drawn here from strokes, so no font is needed and every computer shows the same plate. */
(function(){
  'use strict';
  var L=window.PLATES,N=L.length,box=document.getElementById('pl'),home=document.getElementById('home'),pics=box.querySelector('.ph'),clues=box.querySelector('.clues'),cv=box.querySelector('canvas'),tell=box.querySelector('.tell'),dial=box.querySelector('.dial'),bar=dial.querySelector('b');
  var still=matchMedia('(prefers-reduced-motion: reduce)').matches,darkQ=matchMedia('(prefers-color-scheme: dark)'),W,H,dpr;
  // ---- the letters, as strokes
  function glyph(g,ch,x,y,w,h,s){var r=Math.min(w*.46,h*.3),a=s/2,l=x+a,R=x+w-a,t=y+a,b=y+h-a,m=y+h/2;g.beginPath();g.lineWidth=s;g.lineJoin='miter';g.lineCap='butt';
    if(ch==='O'){g.moveTo(l+r,t);g.arcTo(R,t,R,b,r);g.arcTo(R,b,l,b,r);g.arcTo(l,b,l,t,r);g.arcTo(l,t,R,t,r);g.closePath()}
    if(ch==='D'){g.moveTo(l,t);g.arcTo(R,t,R,b,r);g.arcTo(R,b,l,b,r);g.lineTo(l,b);g.closePath()}
    if(ch==='G'){g.moveTo(R,t+h*.24);g.arcTo(R,t,l,t,r);g.arcTo(l,t,l,b,r);g.arcTo(l,b,R,b,r);g.arcTo(R,b,R,m,r);g.lineTo(R,m+s*.05);g.lineTo(x+w*.52,m+s*.05)}
    if(ch==='E'){g.moveTo(x+w,t);g.lineTo(l,t);g.lineTo(l,b);g.lineTo(x+w,b);g.moveTo(l,m);g.lineTo(x+w*.86,m)}
    g.stroke()}
  var BG={white:'#f4f4ef',yellow:'#f8c916',black:'#1b1c1e',red:'#c3242b'},INK={green:'#0f6b3c',white:'#f6f6f2',black:'#15171a'},FONT='ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif';
  // each plate is drawn twice: its colours, and how high the metal stands (r: height, g: inked, b: which letter)
  function make(p){var s=p.ps,shape=s.size==='na'?'na':s.size==='short'?'short':'long',w=shape==='long'?1040:760,h=shape==='long'?230:380,c=document.createElement('canvas'),d=document.createElement('canvas');c.width=d.width=w;c.height=d.height=h;
    var g=c.getContext('2d'),k=d.getContext('2d'),x0=34,x1=w-34,yt=30,yb=h-30;
    g.fillStyle=BG[s.bg]||BG.white;g.fillRect(0,0,w,h);k.fillStyle='#000';k.fillRect(0,0,w,h);
    var ink=INK[s.ink]||INK.black;p.ink=ink;
    function small(t,x,y,px,al,wd){[g,k].forEach(function(q,i){q.font=(wd||700)+' '+px+'px '+FONT;q.textAlign=al||'center';q.textBaseline='middle';q.fillStyle=i?'#5a0000':ink;q.fillText(t,x,y)})}
    function band(x,code,stars,flag){g.fillStyle='#1b3f9c';g.fillRect(x,0,96,h);
      if(stars)for(var i=0;i<12;i++){var a=i*Math.PI/6;g.fillStyle='#ffd21a';g.beginPath();for(var j=0;j<10;j++){var rr=j%2?3:7,b=-Math.PI/2+j*Math.PI/5;g.lineTo(x+48+30*Math.cos(a)+rr*Math.cos(b),h*.33+30*Math.sin(a)+rr*Math.sin(b))}g.fill()}
      if(flag)flag.forEach(function(f,i){g.fillStyle=f;g.fillRect(x+20,h*.2+i*20,56,20)});
      g.fillStyle='#fff';g.font='700 '+(code.length>2?34:46)+'px '+FONT;g.textAlign='center';g.textBaseline='middle';g.fillText(code,x+48,h*.77)}
    if(s.band==='eu'||s.band==='eu-double'||s.band==='blue'){band(0,s.code||'',s.band!=='blue');x0=116}
    if(s.band==='flag'){band(0,s.code,false,['#2f6fe0','#ffd700']);x0=116}
    if(s.band==='eu-double'){g.fillStyle='#1b3f9c';g.fillRect(w-96,0,96,h);x1=w-116}
    if(s.topbar){g.fillStyle='#1f4fae';g.fillRect(0,0,w,h*.24);g.fillStyle='#fff';g.font='700 31px '+FONT;g.textAlign='center';g.textBaseline='middle';g.fillText(s.top,w/2,h*.145);yt=h*.24+18;yb=h-20}
    else if(s.top&&shape!=='long'){small(s.top,w/2,shape==='short'?74:58,shape==='short'?84:52);yt=shape==='short'?136:112;yb=h-36}
    if(s.sub){var low=shape==='long'?28:50;small(s.sub,w/2,h-(shape==='long'?33:58),low);yb=h-(shape==='long'?58:112);if(shape!=='long')yt=46}
    // the name, one letter after another
    var seal=s.crest==='seal',gap=shape==='long'?24:18,hole=seal?92:0,room=x1-x0-gap*4-hole-(shape==='long'?30:24),gw=Math.min(room/5,(yb-yt)*.82),tot=gw*5+gap*4+hole,x=(x0+x1)/2-tot/2,sw=Math.min(gw,yb-yt)*.215;
    var m=document.createElement('canvas');m.width=w;m.height=h;
    'GEODD'.split('').forEach(function(ch,i){if(seal&&i===2){var cx=x+hole/2-gap/2;[34,58].forEach(function(o,n){var cy=n?h*.71:h*.3;g.fillStyle=n?'#d9dde0':'#c9ced2';g.beginPath();g.arc(cx,cy,30,0,7);g.fill();g.strokeStyle='#7f868c';g.lineWidth=2;g.stroke();g.fillStyle=n?'#33507f':'#5b6066';g.beginPath();g.arc(cx,cy,n?10:15,0,7);g.fill()});x+=hole}
      var q=m.getContext('2d');q.clearRect(0,0,w,h);q.strokeStyle='#fff';glyph(q,ch,x,yt,gw,yb-yt,sw);
      k.globalCompositeOperation='lighter';k.filter='blur(3.2px)';k.drawImage(tint(m,'rgb(235,0,0)'),0,0);k.filter='none';k.drawImage(tint(m,'rgb(0,255,0)'),0,0);
      k.fillStyle='rgb(0,0,'+(i*50+20)+')';k.fillRect(x-gap/2,0,gw+gap,h);x+=gw+gap});
    // the raised rim and the four screws
    k.filter='blur(2px)';k.strokeStyle='rgb(150,0,0)';k.lineWidth=7;k.beginPath();k.roundRect(11,11,w-22,h-22,20);k.stroke();k.filter='none';k.globalCompositeOperation='source-over';
    if(s.band!=='eu-double'&&s.band!=='eu'&&s.band!=='blue'||shape!=='long')g.strokeStyle=ink,g.lineWidth=5,g.beginPath(),g.roundRect(11,11,w-22,h-22,20),g.stroke();
    p.w=w;p.h=h;p.c=c;p.d=d;p.k=shape==='long'?1:shape==='short'?.6:.6}
  function tint(m,col){var t=document.createElement('canvas');t.width=m.width;t.height=m.height;var q=t.getContext('2d');q.drawImage(m,0,0);q.globalCompositeOperation='source-in';q.fillStyle=col;q.fillRect(0,0,t.width,t.height);return t}
  function rgb(h){return[1,3,5].map(function(i){return parseInt(h.slice(i,i+2),16)/255})}
  // ---- the picture
  var VS='attribute vec2 a;uniform vec2 res,c,ext;uniform vec3 rot;uniform float mode,scale;varying vec2 v;'+
   'void main(){if(mode<.5){v=a;gl_Position=vec4(a,0.,1.);return;}'+
   'vec2 p=a*ext;float cx=cos(rot.x),sx=sin(rot.x),cy=cos(rot.y),sy=sin(rot.y),cz=cos(rot.z),sz=sin(rot.z);vec3 q=vec3(p.x*cz-p.y*sz,p.x*sz+p.y*cz,0.);q=vec3(q.x*cy,q.y,-q.x*sy);q=vec3(q.x,q.y*cx-q.z*sx,q.y*sx+q.z*cx)*scale;'+
   'float w=1.-q.z/1500.;vec2 s=c+q.xy/w;gl_Position=vec4((s/res*2.-1.)*vec2(1.,-1.)*w,0.,w);v=p;}';
  var FS='precision highp float;uniform vec2 res,c,hA,hB,ptr;uniform vec3 rot,iA,iB,disc;uniform vec4 uA,uB,hs[3];uniform float oA[3],oB[3],ph,un;uniform sampler2D gA,gB;uniform float mode,scale,px,front,up,ink,leave,sweep,dark;uniform sampler2D cA,dA,cB,dB;varying vec2 v;'+
   'float bx(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}'+
   'float n2(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}'+
   'float hgt(sampler2D t,vec2 u,float sink){vec4 q=texture2D(t,u);float k=floor(q.b*5.1);float on=q.g>.0||q.r>.0?smoothstep(k,k+1.,up):1.;float rim=step(.07,min(min(u.x,1.-u.x),min(u.y,1.-u.y)));return q.r*mix(1.,on,rim)*mix(1.,sink,rim);}'+
   // the cloth: two slow folds; its colours keep their hue but no part is ever brighter than white text can stand on
   'float fold(vec2 p){return .68*sin(p.x*4.4+p.y*2.1+ph+1.2*sin(p.y*2.3+p.x*.7))+.32*sin(p.x*9.7-p.y*2.9-ph*1.3+1.6*sin(p.y*1.6+.6));}'+
   'vec3 tone(vec3 c){c=pow(c,vec3(2.2));float y=dot(c,vec3(.2126,.7152,.0722));return mix(vec3(.016,.018,.022),c*(.118/(y+.12)),.74);}'+
   'void main(){vec2 s=vec2(gl_FragCoord.x,res.y*px-gl_FragCoord.y)/px;float d=(s.x/res.x-front)+(s.y/res.y-.5)*.09;bool B=d>0.;'+
   'if(mode<.5){vec2 q=s-ptr;float gl=exp(-dot(q,q)/(res.x*res.x*.09));vec2 p=s/max(res.y,res.x*.6);float fo=fold(p),sl=fold(p+vec2(.014,-.009))-fo;vec2 w=vec2(.4,1.)*fo*.008;'+
     'vec3 col=B?texture2D(gB,s*uB.xy+uB.zw+w).rgb:texture2D(gA,s*uA.xy+uA.zw+w).rgb;col=tone(col)*dark*(1.+clamp(sl*9.,-.6,.22))*(1.+.10*gl)*(1.-.22*smoothstep(.55,1.,s.y/res.y));'+
     'col*=1.+(n2(floor(s*px*.5))-.5)*.05;'+
     'float cr=exp(-abs(d)*90.)*(1.-leave);col*=1.+(B?-.45:.55)*cr;col=pow(col,vec3(1./2.2));'+
     'float t=smoothstep(-.05,.05,d);vec2 h=mix(hA,hB,t)*scale;vec2 o=s-c-vec2((c.x-ptr.x)*.018,26.)*scale;float sd=1.-.42*(1.-smoothstep(-34.*scale,52.*scale,bx(o,h,18.*scale)));sd*=1.-.25*(1.-smoothstep(-4.,10.*scale,bx(s-c-vec2(0.,7.)*scale,h,18.*scale)));'+
     // three prints under the plate: a pale edge, a soft shadow, and a window onto the photo behind the canvas
     'float ho=0.,co=0.,su=1.;for(int i=0;i<3;i++){float on=B?oB[i]:oA[i];vec2 g=hs[i].zw*.5,m=s-hs[i].xy-g;su*=1.-.40*on*(1.-smoothstep(-8.*un,26.*un,bx(m-vec2(0.,8.*un),g+4.*un,6.*un)));co=max(co,on*(1.-smoothstep(-.6,.6,bx(m,g+4.*un,5.*un))));ho=max(ho,on*(1.-smoothstep(-.6,.6,bx(m,g,2.))));}'+
     'col=mix(col*su,vec3(.94,.94,.91)*mix(.8,1.,step(.9,dark)),co)*sd;float lit=sd*mix(.86,1.,step(.9,dark))*(1.-.35*cr);'+
     'col*=1.-ho;float a0=mix(1.,1.-lit,ho);'+
     'float a=1.;if(leave>0.){float r=length(s-disc.xy);a=1.-smoothstep(disc.z-.8,disc.z+.8,r);float lim=clamp(r/disc.z,0.,1.);col*=mix(1.,.55+.45*sqrt(1.-lim*lim),min(1.,leave*1.4));a*=1.-smoothstep(.62,.95,leave);}'+
     'gl_FragColor=vec4(col*a,a0*a);return;}'+
   'float t=smoothstep(-.05,.05,d);vec2 h=mix(hA,hB,t);float e=bx(v,h,17.);float al=1.-smoothstep(-.7/scale,.7/scale,e);if(al<=0.)discard;'+
   'vec2 u=v/(2.*h)+.5;vec2 st=1.6/(2.*h);float sink=smoothstep(.012,.075,abs(d));vec4 k;vec3 base,ic;float h0,hx,hy;'+
   'if(B){base=texture2D(cB,u).rgb;k=texture2D(dB,u);ic=iB;h0=hgt(dB,u,sink);hx=hgt(dB,u+vec2(st.x,0.),sink)-hgt(dB,u-vec2(st.x,0.),sink);hy=hgt(dB,u+vec2(0.,st.y),sink)-hgt(dB,u-vec2(0.,st.y),sink);}'+
   'else{base=texture2D(cA,u).rgb;k=texture2D(dA,u);ic=iA;h0=hgt(dA,u,sink);hx=hgt(dA,u+vec2(st.x,0.),sink)-hgt(dA,u-vec2(st.x,0.),sink);hy=hgt(dA,u+vec2(0.,st.y),sink)-hgt(dA,u-vec2(0.,st.y),sink);}'+
   'float wet=smoothstep(0.,.02,ink*1.1-u.x);base=mix(base,ic,k.g*wet*smoothstep(.0,.6,sink));'+
   // the press line itself: the sheet bends over a roller
   'float roll=exp(-d*d*900.)*sign(d)*-.5;'+
   'vec3 n=normalize(vec3(-hx*2.6+roll+rot.y*1.2,-hy*2.6-rot.x*1.2,1.));'+
   'vec3 l=normalize(vec3((ptr-(c+v*scale))/res.x*1.9,.62)+vec3(0.,-.35,0.));float df=max(dot(n,l),0.);vec3 hv=normalize(l+vec3(0.,0.,1.));float sp=pow(max(dot(n,hv),0.),42.);'+
   'float env=smoothstep(.0,.5,.5-abs(fract((u.x*.9-u.y*.35)+rot.y*1.6+sweep+n.x*.22-n.y*.1)-.5));'+
   'float grain=n2(floor(v*1.5))-.5;vec3 col=base*(.50+.58*df)+vec3(1.,.98,.94)*(sp*.20+env*.045)+grain*.018;col+=base*env*.05;'+
   'float side=smoothstep(-3.,-.5,e);col=mix(col,vec3(.80,.82,.84)*(.6+.5*df),side*.75);'+
   // two screws
   'vec2 sc=vec2(abs(v.x)-h.x+30.,v.y);if(h.y<100.){sc=vec2(abs(v.x)-h.x*.62,abs(v.y)-h.y+15.);}else{sc=vec2(abs(v.x)-h.x*.80,abs(v.y)-h.y+22.);}float sr=length(sc);float sm=1.-smoothstep(6.2,7.4,sr);col=mix(col,vec3(.45)+.45*dot(normalize(vec3(sc/7.,.8)),l),sm);col*=1.-.5*sm*(1.-smoothstep(.6,1.4,abs(sc.x+sc.y)))*(1.-smoothstep(4.,5.,sr));'+
   'float fade=1.-smoothstep(.80,1.,leave);gl_FragColor=vec4(col*al*fade,al*fade);}';
  var gl=cv.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:true}),U={},pr;
  function prog(){function sh(t,s){var o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o));return o}
    pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pr);gl.useProgram(pr);var b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);var a=gl.getAttribLocation(pr,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
    for(var i=0,n=gl.getProgramParameter(pr,gl.ACTIVE_UNIFORMS);i<n;i++){var q=gl.getActiveUniform(pr,i);U[q.name]=gl.getUniformLocation(pr,q.name)}
    ['cA','dA','cB','dB','gA','gB'].forEach(function(k,i){gl.uniform1i(U[k],i)});gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)}
  function tex(c){var t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);return t}
  function ready(p){if(!p.c){make(p);if(gl){p.t=[tex(p.c),tex(p.d)]}}if(gl&&p.fc&&!p.ft)p.ft=tex(p.fc);return p}
  function flagUp(p,then){var im=new Image();im.onload=function(){var c=document.createElement('canvas'),q=c.getContext('2d');p.ar=im.width/im.height;c.width=1400;c.height=Math.round(1400/p.ar);q.drawImage(im,0,0,c.width,c.height);p.fc=c;then&&then()};im.onerror=function(){then&&then()};
    var v=p.flag.match(/viewBox="[\d.]+ [\d.]+ ([\d.]+) ([\d.]+)"/),h=Math.round(1400*v[2]/v[1]);im.src='data:image/svg+xml,'+encodeURIComponent(p.flag.replace('<svg ','<svg width="1400" height="'+h+'" '))}
  // where the flag lies: x, y -> its own 0..1. Plain stripes stretch to the page; the others keep their shape.
  function lay(p){var ar=p.ar||1.5,w,h,x=.5;if(p.fit==='s')return[1/W,1/H,0,0];if(W/H>ar){w=W;h=W/ar}else{h=H;w=H*ar;
      if(typeof p.fit==='number'&&W/H<1){w=Math.min(w,W*p.fit);h=w/ar}else{x={l:.24,n:.34}[p.fit]||.5;if(W/H>1)x=.5;x=Math.max(W/2/w,Math.min(1-W/2/w,x))}}
    return[1/w,1/h,x-W/2/w,.5-(typeof p.fit==='number'&&h<H?P0.y:H/2)/h]}
  // ---- state: pos is where the dial stands (2.4 = 40% of the way from the third plate to the fourth)
  var pos=0,vel=0,goal=0,drag=null,ptr={x:.62,y:.2,tx:.62,ty:.2},tilt={x:0,y:0,vx:0,vy:0},up=0,ink=0,t0=0,lv=null,run=0,last=0,shown=-1,sweep=0;
  var mod=function(i){return((i%N)+N)%N};
  // ---- the scene: where the plate and the three photos lie, and where each caption stands (x, y, width; up: it grows upwards)
  var P0={x:0,y:0,s:1},S=[],un=1;
  function size(){W=box.clientWidth;var ih=innerHeight,ph=W<700||W/ih<.95,side=!ph&&ih<481&&W>559,pad=Math.max(20,Math.min(64,W*.032));
    if(ph){var m=pad,aw=W*.57,x0=58,sc=W*.92/1040,ph2=57*sc*3.3,bw=W*.43,cw=W*.445,cap=W<500?56:52,need=x0+aw*.5625+ph2*.86+cw*.5625+10+cap+(W<500?118:170)+58+66+46,ex=Math.max(0,Math.min(200,ih-need));H=Math.max(need,Math.min(ih,need+260));x0+=ex*.24;
      var ay=x0+aw*.5625,py=ay-12+ph2/2,by=py+ph2/2-16;un=Math.min(1.3,W/480);P0={x:W/2,y:py,s:sc};
      S=[[m,x0,aw,aw*.5625,m+aw+14,x0,W-aw-m*2-14],[m,by,bw,bw*.5625,m,by+bw*.5625+9,bw],[W-m-cw,by+8,cw,cw*.5625,W-m-cw,by+17+cw*.5625,cw]];
      tell.style.top=by+17+cw*.5625+cap+ex*.34+'px';box.style.height=H+'px'}
    else{tell.style.top='';box.style.height='';H=box.clientHeight;
      if(side){var k=Math.min(W/844,H/390);un=.7;P0={x:W*.29,y:H*.485,s:.42*k};var f=function(x,y,w){return[P0.x+(x-245)*k,P0.y+(y-189)*k,w*k,w*.5625*k]};S=[f(26,84,176).concat([P0.x-219*k,P0.y-110*k,176*k,1]),f(296,92,158).concat([P0.x+51*k,P0.y-102*k,176*k,1]),f(262,230,174).concat([P0.x-219*k,P0.y+62*k,226*k])]}
      else{un=Math.min(W/1366,H/732);var u=un,cx=W/2,X=function(x){return cx+(x-683)*u},cy=(H-732*u)*.45;P0={x:cx,y:cy+372*u,s:.9*u};
        S=[[136,106,372,209,136,98,400,1],[896,116,330,186,896,108,340,1],[768,462,312,175.5,1096,500,226]].map(function(r){return[X(r[0]),cy+r[1]*u,r[2]*u,r[3]*u,X(r[4]),cy+r[5]*u,r[6]*u,r[7]]})}}
    box.style.setProperty('--u',un);dpr=Math.min(2,devicePixelRatio||1);cv.width=W*dpr;cv.height=H*dpr;
    clues.querySelectorAll('a').forEach(function(a,i){var r=S[i],c=a.firstChild;a.style.cssText='left:'+r[0]+'px;top:'+r[1]+'px;width:'+r[2]+'px;height:'+r[3]+'px';c.style.cssText='left:'+(r[4]-r[0])+'px;top:'+(r[5]-r[1])+'px;width:'+r[6]+'px;'+(r[7]?'transform:translateY(-100%)':'')});
    L.forEach(function(p){p.set&&seat(p)})}
  function base(){return P0}
  // ---- the photos: asked for after the first paint, only the country on show and the next one
  window.photoURL=function(k,p){return(window.DEMO_PHOTOS||{})[k]||'https://www.plonkit.net/images/resize/450/80/'+p.split('/').map(encodeURIComponent).join('/')};
  var asked=false,ZERO=[0,0,0];
  function seat(p){[].forEach.call(p.set.children,function(m,i){var r=S[i];m.style.cssText='left:'+(r[0]-1)+'px;top:'+(r[1]-1)+'px;width:'+(r[2]+2)+'px;height:'+(r[3]+2)+'px'})}
  function photos(i){var p=L[mod(i)];if(p.set)return;p.set=document.createElement('div');p.o=[0,0,0];p.l=[0,0,0];
    p.ph.forEach(function(f,j){var m=new Image();m.alt='';m.decoding='async';m.draggable=false;m.onload=function(){p.l[j]=1;if(still)p.o[j]=1;wake()};m.src=photoURL(p.k+'-'+f.c,f.p);p.set.appendChild(m)});seat(p);pics.appendChild(p.set)}
  function wipe(A,B,front){L.forEach(function(p){if(p.set)p.set.hidden=p!==A&&p!==B});var a=W*(front+.045),b=W*(front-.045);
    if(A.set)A.set.style.clipPath='polygon(0 0,'+a+'px 0,'+b+'px 100%,0 100%)';if(B.set)B.set.style.clipPath='polygon('+a+'px 0,100% 0,100% 100%,'+b+'px 100%)'}
  function half(p){var k=p.k<1?.75:1;return[p.w/2*k,p.h/2*k]}
  function draw(){var i=Math.floor(pos),fr=pos-i,A=ready(L[mod(i)]),B=ready(L[mod(i+1)]),b=base(),r=[tilt.y*.20,tilt.x*.26,0],sc=b.s,c=[b.x,b.y],le=0,disc=[0,0,1];
    if(lv){le=lv.k;var q=lv.q,e=lv.e;disc=[W/2+(q.cx-W/2)*e,H/2+(q.cy-H/2)*e,lv.r0+(q.r-lv.r0)*e];
      var sy=lv.sy;disc[1]+=sy*e;var to=q.phone?[q.cx,q.cy,.05]:[40,26,60/1040],pe=lv.p,mid=Math.sin(pe*Math.PI);c=[b.x+(to[0]-b.x)*pe+mid*W*.03,b.y+(to[1]+sy-b.y)*pe+mid*H*.10];sc=b.s*Math.pow(to[2]/b.s,pe);r[1]+=mid*-.7;r[0]+=mid*.35}
    var fa=lv?Math.max(0,1-le*7):1,oA=(A.o||ZERO).map(function(v){return v*fa}),oB=(B.o||ZERO).map(function(v){return v*fa});wipe(A,B,1.18-1.36*fr);
    if(!gl)return flat(A,B,fr,b);
    gl.viewport(0,0,cv.width,cv.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
    var hA=half(A,b),hB=half(B,b);
    [A.t[0],A.t[1],B.t[0],B.t[1],A.ft||null,B.ft||null].forEach(function(t,j){gl.activeTexture(gl.TEXTURE0+j);gl.bindTexture(gl.TEXTURE_2D,t)});
    gl.uniform2f(U.res,W,H);gl.uniform2f(U.c,c[0],c[1]);gl.uniform2f(U.hA,hA[0],hA[1]);gl.uniform2f(U.hB,hB[0],hB[1]);gl.uniform2f(U.ptr,ptr.x*W,ptr.y*H);gl.uniform3f(U.rot,r[0],r[1],r[2]);
    gl.uniform4fv(U.uA,lay(A));gl.uniform4fv(U.uB,lay(B));gl.uniform4fv(U['hs[0]'],[].concat(S[0].slice(0,4),S[1].slice(0,4),S[2].slice(0,4)));gl.uniform1fv(U['oA[0]'],oA);gl.uniform1fv(U['oB[0]'],oB);gl.uniform1f(U.ph,pos*.9);gl.uniform1f(U.un,un);gl.uniform3fv(U.iA,rgb(A.ink));gl.uniform3fv(U.iB,rgb(B.ink));gl.uniform3fv(U.disc,disc);gl.uniform1f(U.scale,sc);gl.uniform1f(U.px,dpr);gl.uniform1f(U.front,1.18-1.36*fr);gl.uniform1f(U.up,up);gl.uniform1f(U.ink,ink);gl.uniform1f(U.leave,le);gl.uniform1f(U.sweep,sweep);gl.uniform1f(U.dark,darkQ.matches?.52:1);
    gl.uniform2f(U.ext,Math.max(hA[0],hB[0])+4,Math.max(hA[1],hB[1])+4);
    gl.uniform1f(U.mode,0);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.uniform1f(U.mode,1);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}
  function flat(A,B,fr,b){var g=flat.g=flat.g||cv.getContext('2d'),p=fr>.5?B:A,h=half(p,b);g.setTransform(dpr,0,0,dpr,0,0);g.fillStyle='#23262b';g.fillRect(0,0,W,H);if(p.fc){var y=lay(p);g.drawImage(p.fc,-y[2]/y[0],-y[3]/y[1],1/y[0],1/y[1])}g.fillStyle='rgba(18,20,25,.68)';g.fillRect(0,0,W,H);S.forEach(function(r,i){if((p.o||ZERO)[i])g.clearRect(r[0],r[1],r[2],r[3])});g.drawImage(p.c,b.x-h[0]*b.s,b.y-h[1]*b.s,h[0]*2*b.s,h[1]*2*b.s)}   // no WebGL: a plain plate
  function label(now){var i=mod(Math.round(pos));if(i===shown)return;shown=i;var p=L[i],btn=dial.querySelectorAll('button');btn.forEach(function(b,k){b.setAttribute('aria-selected',String(k===i));b.tabIndex=k===i?0:-1});
    function put(){tell.querySelector('h2').textContent=p.n;var q=tell.querySelector('.s');q.textContent=p.script.replace(/ ·/g,'\u00a0·');q.lang=p.lg;tell.querySelector('.a').textContent=p.plate;
      var f=tell.querySelector('.b');f.textContent='';['Drives on the '+(p.side==='L'?'left':'right'),p.dom,p.call,p.lang].forEach(function(t,j){var e=document.createElement('span');e.textContent=t;if(j)f.append(' ');f.append(e)});
      clues.querySelectorAll('a').forEach(function(a,j){var c=p.ph[j];a.href='https://www.plonkit.net/'+c.s+'#'+c.id;a.firstChild.textContent=c.t});tell.classList.remove('swap');clues.classList.remove('swap')}
    if(now||still)put();else{tell.classList.add('swap');clues.classList.add('swap');clearTimeout(label.t);label.t=setTimeout(put,120)}}
  function wake(){if(!run){run=requestAnimationFrame(function(t){last=t;frame(t)})}}
  function frame(t){run=0;var dt=Math.min(.05,(t-last)/1000)||.016;last=t;var busy=false;
    if(t0){var x=(t-t0)/1000;up=Math.max(0,Math.min(5,(x-.18)/.115));ink=Math.max(0,Math.min(1,(x-.86)/.5));ink=ink*ink*(3-2*ink);sweep=x*.35;
      var hit=Math.floor(up);if(hit>(frame.h||0)&&hit<=5){frame.h=hit;tilt.vy+=1.6;tilt.vx+=(hit-3)*.9}            // each letter knocks the plate a little
      if(x>1.4){t0=0;up=5;ink=1}busy=true}
    if(!drag&&!lv){var a=pos-goal,w=6.2,b=vel+w*a,e=Math.exp(-w*dt);pos=goal+(a+b*dt)*e;vel=(vel-w*b*dt)*e;if(Math.abs(pos-goal)<.0006&&Math.abs(vel)<.004){pos=goal;vel=0}else busy=true}
    var k=1-Math.exp(-dt*7);ptr.x+=(ptr.tx-ptr.x)*k;ptr.y+=(ptr.ty-ptr.y)*k;if(Math.abs(ptr.tx-ptr.x)+Math.abs(ptr.ty-ptr.y)>.0008)busy=true;
    var gx=(ptr.x-.5)*1.5,gy=-(ptr.y-.42)*1.3;[['x',gx],['y',gy]].forEach(function(q){var a=tilt[q[0]]-q[1],v=tilt['v'+q[0]],w=11,b=v+w*a,e=Math.exp(-w*dt);tilt[q[0]]=q[1]+(a+b*dt)*e;tilt['v'+q[0]]=(v-w*b*dt)*e;if(Math.abs(a)+Math.abs(v)>.002)busy=true});
    if(lv){var y=(t-lv.t0)/1350;if(y<0)y=0;lv.k=Math.max(.001,Math.min(1,y));var z=Math.min(1,y/.66);lv.e=z<.5?4*z*z*z:1-Math.pow(-2*z+2,3)/2;z=Math.min(1,Math.max(0,(y-.06)/.8));lv.p=z<.5?4*z*z*z:1-Math.pow(-2*z+2,3)/2;busy=true;if(y>.72&&!lv.on){lv.on=true;GT.on()}if(y>=1){draw();gone();return}}
    if(asked&&!lv){var fl=Math.floor(pos);if(drag||!busy){photos(fl);if(pos>fl||!drag)photos(fl+1)}else photos(Math.round(goal))}
    [L[mod(Math.floor(pos))],L[mod(Math.floor(pos)+1)]].forEach(function(p){if(p.o)p.l.forEach(function(v,j){if(p.o[j]<v){p.o[j]=Math.min(1,p.o[j]+dt*5);busy=true}})});
    label();var i=mod(pos),cell=dial.clientWidth/N;bar.style.width=cell+'px';bar.style.transform='translateX('+(i>N-1?(i-(N-1)<.5?(N-1):0):i)*cell+'px)';
    draw();if(busy||drag)run=requestAnimationFrame(frame)}
  // ---- by hand: drag, wheel, arrow keys, the dial. By itself: two changes in the first five seconds, then it waits.
  var tm=[];function stop(){tm.forEach(clearTimeout);tm=[]}
  function to(i,by){goal=i;if(still){pos=goal;vel=0}if(!by)stop();wake()}
  function near(i){var b=Math.round(pos),d=mod(i-mod(b));if(d>N/2)d-=N;return b+d}
  var moved=0;box.addEventListener('pointerdown',function(e){if(e.button||e.target.closest('nav,.go,.dial'))return;stop();moved=0;drag={x:e.clientX,p:pos,v:0,t:performance.now(),l:e.clientX};wake()});
  box.addEventListener('dragstart',function(e){e.preventDefault()});
  addEventListener('pointermove',function(e){if(e.pointerType==='mouse'||drag){ptr.tx=e.clientX/W;ptr.ty=Math.min(1,(e.clientY+scrollY)/H);if(still){ptr.x=ptr.tx;ptr.y=ptr.ty}}if(drag){moved=Math.max(moved,Math.abs(e.clientX-drag.x));var n=performance.now();if(n>drag.t){drag.v=.7*drag.v+.3*(-(e.clientX-drag.l)/W*1.15/((n-drag.t)/1000));drag.t=n;drag.l=e.clientX}pos=drag.p-(e.clientX-drag.x)/W*1.15}wake()});
  function drop(){if(!drag)return;var g=Math.round(pos+Math.max(-.6,Math.min(.6,drag.v*.28)));var by=pos-drag.p;if(g===Math.round(drag.p)&&Math.abs(by)>.1)g+=by>0?1:-1;vel=Math.max(-4,Math.min(4,drag.v));drag=null;to(g)}
  addEventListener('pointerup',drop);addEventListener('pointercancel',drop);
  addEventListener('scroll',function(){if(scrollY>40)stop()},{passive:true});
  addEventListener('keydown',function(e){if(lv||home.classList.contains('done')||scrollY>H*.6||e.altKey||e.ctrlKey||e.metaKey)return;var d=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;if(!d)return;e.preventDefault();to(Math.round(goal)+d);if(dial.contains(document.activeElement))dial.querySelectorAll('button')[mod(goal)].focus()});
  L.forEach(function(p,i){var b=document.createElement('button');b.type='button';b.setAttribute('role','tab');b.setAttribute('aria-label',p.n);b.textContent=p.dom;b.onclick=function(){to(near(i))};dial.appendChild(b)});
  function gone(k){home.classList.add('done');document.documentElement.style.overflow='';scrollTo(0,0);GT.on(k)}
  function leave(){if(lv)return;stop();if(still||!gl||scrollY>H*.5){gone();return}pos=goal=Math.round(goal);vel=0;up=5;ink=1;t0=0;home.classList.add('leave');document.documentElement.style.overflow='hidden';lv={t0:performance.now()+20,q:GT.geo(),sy:scrollY,e:0,p:0,k:.001,r0:Math.hypot(W,H)/2+4};wake()}
  home.addEventListener('click',function(e){var a=e.target.closest('a');if(!a)return;if(a.classList.contains('clue')){if(moved>6)e.preventDefault();return}var k=a.getAttribute('href');if(k[0]!=='#')return;e.preventDefault();k=k.slice(1);if(k==='globe')leave();else{stop();gone(k)}});
  addEventListener('resize',function(){if(lv){gone();return}size();wake()});darkQ.addEventListener('change',wake);
  for(var ci=0;ci<3;ci++){var ca=document.createElement('a');ca.className='clue';ca.draggable=false;ca.appendChild(document.createElement('span'));clues.appendChild(ca)}
  size();try{if(gl)prog()}catch(e){console.error(e);gl=null;var n=cv.cloneNode();cv.replaceWith(n);cv=n}
  ready(L[0]);label(true);
  function ask(){asked=true;wake()}
  flagUp(L[0],function(){
    if(still){up=5;ink=1;t0=0;wake()}else requestAnimationFrame(function(t){t0=t;last=t;frame(t)});
    L.slice(1).forEach(function(p){flagUp(p,wake)});
    setTimeout(ask,still?60:900)});
  if(!still){setTimeout(function(){for(var i=1;i<N;i++)(function(i){setTimeout(function(){ready(L[i])},i*60)})(i)},1500);   // the next plates are pressed while nobody waits
    tm.push(setTimeout(function(){to(1,true)},2400),setTimeout(function(){to(2,true)},4400))}
  window.PL={to:to,leave:leave,stop:stop,set:function(p){stop();pos=goal=p;vel=0;drag={x:0,p:p,v:0,t:0,l:0};up=5;ink=1;t0=0;wake()}};
})();
