/* Geodd: the number plate of the landing page (opening.js), and the WebGL picture it lies in: the country's flag as toned cloth, the
   shadows, windows onto the photos behind the canvas, and the pressed metal lit by the pointer.
   The letters G E O D are drawn here from strokes, so no font is needed and every computer shows the same plate.
   GEODD_PLATE.make(country): draws its plate once in colour (c) and once as heights (d).
   GEODD_PLATE.renderer(canvas): {tex, draw, free}, or null when the browser has no WebGL. */
(function(){
  'use strict';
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
    p.w=w;p.h=h;p.c=c;p.d=d;p.zoom=shape==='long'?1:.75}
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
  function renderer(cv){
    var gl=cv.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:true}),U={},own=[];if(!gl)return null;
    function sh(t,s){var o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o)||'shader');return o}
    try{var pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pr);gl.useProgram(pr)}catch(e){console.warn('Geodd plate:',e.message);return null}
    var b=gl.createBuffer(),a=gl.getAttribLocation(pr,'a');gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
    for(var i=0,n=gl.getProgramParameter(pr,gl.ACTIVE_UNIFORMS);i<n;i++){var q=gl.getActiveUniform(pr,i);U[q.name]=gl.getUniformLocation(pr,q.name)}
    ['cA','dA','cB','dB','gA','gB'].forEach(function(k,i){gl.uniform1i(U[k],i)});gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    return{
      tex:function(c){var t=gl.createTexture();own.push(t);gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);return t},
      // u: the uniforms by name, t: the six pictures (plate, heights, plate, heights, flag, flag)
      draw:function(u,t){
        gl.viewport(0,0,cv.width,cv.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
        t.forEach(function(x,j){gl.activeTexture(gl.TEXTURE0+j);gl.bindTexture(gl.TEXTURE_2D,x||null)});
        for(var k in u){var v=u[k],l=U[k]||U[k+'[0]'];if(typeof v==='number')gl.uniform1f(l,v);else if(U[k])gl['uniform'+v.length+'fv'](l,v);else if(k==='hs')gl.uniform4fv(l,v);else gl.uniform1fv(l,v)}
        [0,1].forEach(function(m){gl.uniform1f(U.mode,m);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}); // the page, then the plate on it
      },
      free:function(){own.forEach(function(t){gl.deleteTexture(t)});var x=gl.getExtension('WEBGL_lose_context');if(x)x.loseContext()}
    };
  }
  window.GEODD_PLATE={make:make,rgb:rgb,renderer:renderer};
})();
