/* "143 pieces": every country as a loose piece. Three clues in a sentence decide which ones stay; on the way in all of them
   fly home and are the globe. One canvas; every piece is moved by critically damped springs, so it can change its mind half way. */
(function(){
  'use strict';
  var P=window.PIECES,box=document.getElementById('pc'),cv=box.querySelector('canvas'),g=cv.getContext('2d'),names=box.querySelector('.names'),out=box.querySelector('output');
  var still=matchMedia('(prefers-reduced-motion: reduce)').matches,RAD=Math.PI/180,W,H,dpr,col=[],tip=document.createElement('div');
  tip.className='tip';names.appendChild(tip);
  // ---- the clues, from Geodd's own data
  var S={s:'',m:'',l:''};
  var OPT={s:[['','either side'],['L','the left'],['R','the right']],m:[['','any'],['white','a white'],['yellow','a yellow']],l:[['','any']]};
  var ls={};P.forEach(function(p){p.l.forEach(function(x){ls[x]=(ls[x]||0)+1})});
  Object.keys(ls).sort(function(a,b){return ls[b]-ls[a]||(a<b?-1:1)}).forEach(function(x){OPT.l.push([x,x])});
  function fits(p,s){return(!s.s||p.s===s.s)&&(!s.m||p.m===s.m)&&(!s.l||p.l.indexOf(s.l)>=0)}
  // ---- the shapes
  P.forEach(function(p,i){
    var la=p.o[1]*RAD,lo=p.o[0]*RAD,a=1e9,b=-1e9,c=1e9,d=-1e9;p.i=i;p.pts=[];p.sph=[];
    p.d.split(';').forEach(function(q){
      var n=q.split(',').map(Number),F=new Float32Array(n.length),G=new Float32Array(n.length*1.5),x=0,y=0;
      for(var j=0;j<n.length;j+=2){x+=n[j];y+=n[j+1];F[j]=x/2000;F[j+1]=y/2000;a=Math.min(a,F[j]);b=Math.max(b,F[j]);c=Math.min(c,F[j+1]);d=Math.max(d,F[j+1]);
        var u=(F[j]+p.x)*p.z,v=(p.y-F[j+1])*p.z,k=Math.hypot(u,v)||1e-9,sk=Math.sin(k),ck=Math.cos(k);       // back from flat piece to the round Earth
        var la1=Math.asin(ck*Math.sin(la)+v*sk*Math.cos(la)/k),lo1=lo+Math.atan2(u*sk,k*Math.cos(la)*ck-v*Math.sin(la)*sk);
        G[j*1.5]=lo1;G[j*1.5+1]=Math.sin(la1);G[j*1.5+2]=Math.cos(la1)}
      p.pts.push(F);p.sph.push(G)});
    var ar=0;p.pts.forEach(function(F){for(var j=0,m=F.length;j<m;j+=2){var n=(j+2)%m;ar+=F[j]*F[n+1]-F[n]*F[j+1]}});
    p.thin=Math.abs(ar)/2<.12*(b-a)*(d-c);   // scattered islands: drawn with an outline, or they vanish
    p.w=b-a;p.h=d-c;p.c=[0,1,2,3,4][(i*7+(i>>2))%5];
    p.st={x:0,y:0,s:0,vx:0,vy:0,vs:0};p.to={x:0,y:0,s:0};p.k=1;p.g=0;
  });
  // neighbours in the field never share a colour: colours follow the place in the row, see arrange()
  // ---- where the pieces lie
  var field={},left=P.slice(),hot=null,one=null;
  function read(){W=innerWidth;H=innerHeight;dpr=Math.min(2,devicePixelRatio||1);cv.width=W*dpr;cv.height=H*dpr;
    var cs=getComputedStyle(document.documentElement);col=[0,1,2,3,4].map(function(i){return cs.getPropertyValue('--c'+i).trim()});col.edge=cs.getPropertyValue('--edge').trim();col.out=cs.getPropertyValue('--out').trim();
    var n=box.querySelector('nav').getBoundingClientRect(),s=box.querySelector('.say').getBoundingClientRect(),pad=box.querySelector('h1').getBoundingClientRect().left,fs=parseFloat(getComputedStyle(box.querySelector('h1')).fontSize);
    field.side=H<481&&W>559;field.ph=W<700&&!field.side;field.pad=pad;
    field.x0=field.side?s.right+24:pad;field.x1=W-(field.side?18:pad);
    field.y0=field.side?14:field.ph?s.top+fs*4.6+10:n.bottom+26;field.y1=(field.ph?n.top:H)-(field.side?34:field.ph?46:44)}
  function lay(list,x0,y0,x1,y1,label){ // the biggest even grid that holds them all, each row spread from edge to edge
    var n=list.length,w=x1-x0,h=y1-y0,best=null;
    for(var r=1;r<=n;r++){var c=Math.ceil(n/r),cw=w/c,ch=h/r-(label?34:0),s=Math.min(cw*(label?.8:.9),ch*.9);if(!best||s>best.s)best={s:s,r:r,c:c}}
    var s=Math.min(best.s,label?h*.62:1e9),R=best.r,i=0,o=[];
    for(var q=0;q<R;q++){var k=Math.floor(n/R)+(q<n%R?1:0);
      for(var j=0;j<k;j++,i++)o.push({x:n<=4?x0+Math.min(w/k,s*1.5)*(j+.5):x0+w*(j+.5)/k,y:y0+h*(q+.5)/R-(label?17:0),s:s,q:q,j:j,cw:w/k-6})}
    return o}
  function arrange(kick){
    left=P.filter(function(p){return fits(p,S)});var gone=P.filter(function(p){return !fits(p,S)});
    var lab=left.length<=(field.ph?12:40)&&left.length>1,pos;one=left.length===1?left[0]:null;
    if(one){var h=(field.y1-field.y0)*(field.ph?.56:1),s=Math.min(h/one.h,(field.x1-field.x0)*(field.ph?.42:.4)/one.w);pos=[{x:field.x0+one.w*s/2+4,y:field.y0+h/2,s:s,q:0,j:0}]}
    else pos=lay(left,field.x0,field.y0,field.x1,field.y1,lab);
    left.forEach(function(p,i){var t=pos[i],f=one?1:1/Math.max(p.w,p.h,.0001)*(.82+.18*Math.min(p.w,p.h)/Math.max(p.w,p.h));p.to={x:t.x,y:t.y,s:t.s*f};p.in=true;if(left.length===P.length)p.c=(t.j+t.q*2)%5;p.wait=kick?(t.x/W*.12+Math.random()*.1):0});
    // the ones ruled out lie along the bottom edge, small, still there
    var by=field.y1+(field.side?17:field.ph?26:26),bx0=field.x0,bw=field.x1-field.x0,rows=field.ph?2:1,per=Math.ceil(143/rows),st=bw/(per-1);
    P.forEach(function(p,i){if(p.in&&fits(p,S))return;p.in=false;var r=i%rows;p.to={x:bx0+st*Math.floor(i/rows),y:by-(rows>1?6:0)+r*12,s:Math.min(9,st*.92)};p.wait=kick?Math.random()*.16:0});
    P.forEach(function(p){if(still){p.st.x=p.to.x;p.st.y=p.to.y;p.st.s=p.to.s}});
    // names: real links once there are few enough to read
    [].slice.call(names.querySelectorAll('a,.clues')).forEach(function(a){a.remove()});
    if(lab||one)left.forEach(function(p,i){var a=document.createElement('a');a.href='#globe/'+p.c2;a.textContent=short(p.n);a.className=one?'big':'';if(one){var sm=document.createElement('small');sm.textContent=p.t[2];a.append(sm);sm=document.createElement('small');sm.style.marginTop=0;sm.textContent=p.t[0]+'   '+p.t[1];a.append(sm);if(p.f[0]&&!field.side){sm=document.createElement('i');sm.className='pl';sm.innerHTML=geo2d.svg('plate',p.f[0]);a.append(sm)}clues(p)}if(!one){a.style.fontSize=(field.ph?13:15)+'px';a.style.maxWidth=pos[i].cw+'px'}a.onclick=function(e){e.preventDefault();go(p)};a.onfocus=a.onpointerenter=function(){hot=p;wake()};a.onblur=a.onpointerleave=function(){hot=null;wake()};names.appendChild(a);p.a=a;
        var w=a.offsetWidth,t=p.to;a.style.transform=one?'translate('+Math.min(t.x+p.w*t.s/2+(field.ph?14:36),W-w-8)+'px,'+(t.y-a.offsetHeight/2)+'px)':'translate('+Math.max(4,Math.min(W-w-4,t.x-w/2))+'px,'+(pos[i].y+pos[i].s/2-1)+'px)';
        setTimeout(function(){a.classList.add('show')},still?0:one?420:320)});
    say();wake()}
  // one country left: Geodd's own drawings of its plate, road, pole and post
  function clues(p){if(!window.geo2d||field.side)return;var d=document.createElement('div');d.className='clues';d.setAttribute('role','img');d.setAttribute('aria-label',p.n+': its road lines, pole and roadside post, as drawn in Geodd');
    ['road','pole','bollard'].forEach(function(k,i){var s=p.f[i+1]&&geo2d.svg(k,p.f[i+1]);if(!s)return;var e=document.createElement('i');e.className=k;e.style.transitionDelay=(still?0:.5+i*.07)+'s';e.innerHTML=s;d.appendChild(e)});
    names.appendChild(d);requestAnimationFrame(function(){requestAnimationFrame(function(){d.classList.add('show')})})}
  function short(n){return n.replace(/ \(.*\)/,'').replace('United Arab Emirates','UAE')}
  // ---- the sentence
  var slots={};[].forEach.call(box.querySelectorAll('.slot'),function(el){var k=el.dataset.k,b=document.createElement('button'),m=document.createElement('div');slots[k]={el:el,b:b,m:m};
    b.type='button';b.setAttribute('aria-haspopup','menu');b.setAttribute('aria-expanded','false');m.className='menu';m.setAttribute('role','menu');el.append(b,m);
    b.onclick=function(){stop();var o=el.classList.contains('open');shut();if(!o)open(k)};
    m.onclick=function(e){var q=e.target.closest('button');if(!q||q.disabled)return;stop();set(k,q.dataset.v);shut();b.focus()};
    m.onkeydown=function(e){var L=[].slice.call(m.querySelectorAll('button:not([disabled])')),i=L.indexOf(document.activeElement);if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();L[(i+(e.key==='ArrowDown'?1:-1)+L.length)%L.length].focus()}else if(e.key==='Escape'){shut();b.focus()}}});
  function open(k){var q=slots[k];q.m.innerHTML='';OPT[k].forEach(function(o){var t={s:S.s,m:S.m,l:S.l};t[k]=o[0];var n=P.filter(function(p){return fits(p,t)}).length,b=document.createElement('button');b.type='button';b.dataset.v=o[0];b.setAttribute('role','menuitemradio');b.setAttribute('aria-checked',String(S[k]===o[0]));b.disabled=!n;b.innerHTML='<span></span><i>'+n+'</i>';b.firstChild.textContent=o[1].replace(/^a /,'').replace(/^./,function(c){return c.toUpperCase()});q.m.appendChild(b)});
    q.el.classList.add('open');q.b.setAttribute('aria-expanded','true');q.m.style.marginLeft=0;var r=q.m.getBoundingClientRect();if(W>699&&r.right>W-12)q.m.style.marginLeft=W-12-r.right+'px';var c=q.m.querySelector('[aria-checked=true]');c&&c.focus({preventScroll:true})}
  function shut(){for(var k in slots){slots[k].el.classList.remove('open');slots[k].b.setAttribute('aria-expanded','false')}}
  addEventListener('pointerdown',function(e){if(!e.target.closest('.slot'))shut()});
  var was={};
  function say(){for(var k in slots){var t=OPT[k].filter(function(o){return o[0]===S[k]})[0][1];if(was[k]!==t){var b=slots[k].b;b.innerHTML='<span></span>';b.firstChild.textContent=t;b.classList.remove('roll');if(was[k]!==undefined){void b.offsetWidth;b.classList.add('roll')}was[k]=t}}
    var n=left.length;out.textContent=n===1?'one country.':n+' countries.'}
  function set(k,v){S[k]=v;arrange(true)}
  // ---- motion
  var last=0,run=0,fly=null,born=0,ptr=null;
  function wake(){if(!run){last=performance.now();run=requestAnimationFrame(frame)}}
  function spring(st,to,k,dt,w){var a=st[k]-to,v=st['v'+k],e=Math.exp(-w*dt),b=v+w*a;st[k]=to+(a+b*dt)*e;st['v'+k]=(v-w*b*dt)*e;return Math.abs(st[k]-to)+Math.abs(st['v'+k])*.05}
  P.forEach(function(p){var q=p.path=new Path2D();p.pts.forEach(function(F){q.moveTo(F[0],F[1]);for(var j=2;j<F.length;j+=2)q.lineTo(F[j],F[j+1]);q.closePath()})});
  function put(p,x,y,s){g.setTransform(dpr*s,0,0,dpr*s,dpr*x,dpr*y)}
  function frame(t){run=0;var dt=Math.min(.25,(t-last)/1000);last=t;var busy=0;g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,W,H);g.lineJoin='round';
    if(fly){flight(t);return}
    for(var z=0;z<2;z++)P.forEach(function(p){if(!!p.in!==!!z||p===hot)return;busy+=step(p,dt);draw(p)});
    if(hot){busy+=step(hot,dt);draw(hot)}
    if(!(busy<=.4))run=requestAnimationFrame(frame)}
  function step(p,dt){if(p.wait>0){p.wait-=dt;return 1}var k=p===hot?1:0,b=0;p.lift=p.lift||0;p.lift+=(k-p.lift)*(1-Math.exp(-dt*16));b+=Math.abs(k-p.lift)>.01?1:0;
    b+=spring(p.st,p.to.x,'x',dt,p.in?9:7.5);b+=spring(p.st,p.to.y,'y',dt,p.in?9:6.5);b+=spring(p.st,p.to.s,'s',dt,p.in?8.5:11);return b}
  function draw(p){var s=p.st.s*(1+(p.lift||0)*(one?0:.14)),m=s*Math.max(p.w,p.h),x=p.st.x,y=p.st.y;if(m<.6)return;
    var f=Math.max(0,Math.min(1,(m-10)/18));                       // coloured while it is a candidate, sea grey once it is ruled out
    if(f>.3&&m>26){put(p,x,y+Math.min(6,m*.028+(p.lift||0)*6),s);g.globalAlpha=f;g.fillStyle=mix(col[p.c],col.edge,.5);g.fill(p.path);g.globalAlpha=1}   // a card's thickness, not a glow
    put(p,x,y,s);g.fillStyle=f<1?mix(col.out,col[p.c],f):col[p.c];g.fill(p.path);if(p.thin&&f>0){g.strokeStyle=g.fillStyle;g.lineWidth=2.4*f/s;g.stroke(p.path)}}
  var mc={};function hex(h){return mc[h]||(mc[h]=[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)])}
  function mix(a,b,t){a=hex(a);b=hex(b);return'rgb('+a.map(function(v,i){return Math.round(v+(b[i]-v)*t)})+')'}
  // ---- the way in: every piece flies to its own place on the map's first view
  var ease=function(x){return x<.5?Math.pow(2*x,2.3)/2:1-Math.pow(2-2*x,2.8)/2};
  function go(pick){if(fly)return;stop();shut();hot=null;tip.classList.remove('show');var q=GT.geo();
    if(still){box.classList.add('done');GT.on();return}
    box.classList.add('leave');GT.img.style.opacity=0;
    P.forEach(function(p){var c=GT.project(p.o[0],p.o[1],q);p.dly=.02+Math.min(1,Math.hypot(c[0]-p.st.x,c[1]-p.st.y)/Math.max(W,H))*.22+(p.in?0:.05)+(p===pick?.12:0);p.back=c[2]<0});
    fly={t0:performance.now(),q:q,ms:1500,pick:pick};wake()}
  function flight(t){var x=Math.max(0,t-fly.t0)/fly.ms,q=fly.q,sla=Math.sin(q.lat*RAD),cla=Math.cos(q.lat*RAD),lo0=q.lon*RAD,sea=ease(Math.min(1,x/.4));
    var fade=Math.max(0,Math.min(1,(x-.93)/.32));
    g.globalAlpha=(1-Math.max(0,Math.min(1,(x-.42)/.34)))*Math.min(1,x*4);var r=q.r*(.72+.28*sea),gr=g.createRadialGradient(q.cx-r*.3,q.cy-r*.35,r*.1,q.cx,q.cy,r);gr.addColorStop(0,'#2a5f86');gr.addColorStop(1,'#0d2f55');g.fillStyle=gr;g.beginPath();g.arc(q.cx,q.cy,r,0,7);g.fill();
    P.forEach(function(p){var e=ease(Math.max(0,Math.min(1,(x-p.dly)/.72))),al=p.back?1-Math.max(0,Math.min(1,e/.3)):1,s=p.st.s,X=p.st.x,Y=p.st.y;if(al<=0)return;var arc=Math.sin(e*Math.PI)*H*.05;
      g.beginPath();for(var n=0;n<p.pts.length;n++){var F=p.pts[n],G=p.sph[n];for(var j=0,k=0;j<F.length;j+=2,k+=3){var a=G[k]-lo0,cb=G[k+2],ca=Math.cos(a),vx=cb*Math.sin(a),vy=cla*G[k+1]-sla*cb*ca,vz=sla*G[k+1]+cla*cb*ca,min=q.R/(q.R+q.D);
          if(vz<min){var l=Math.hypot(vx,vy)||1,m=Math.sqrt(1-min*min);vx*=m/l;vy*=m/l;vz=min}
          var d=q.D/(q.D+q.R*(1-vz)),px=X+F[j]*s,py=Y+F[j+1]*s;px+=(q.cx+q.R*vx*d-px)*e;py+=(q.cy-q.R*vy*d-py)*e-arc;j?g.lineTo(px,py):g.moveTo(px,py)}g.closePath()}
      g.globalAlpha=al*(1-fade);var land=mix(col[p.c],'#6f7f4e',Math.max(0,(e-.55)/.45)*.55);g.fillStyle=p.in||e>.3?land:mix(col.out,land.charAt(0)==='#'?land:col[p.c],e/.3);g.fill();g.strokeStyle=g.fillStyle;g.lineWidth=.8;g.stroke()});
    g.globalAlpha=1;GT.img.style.opacity=x>.4?1:0;
    if(x>.95&&!fly.on){fly.on=true;GT.on()}
    if(x<1.27)run=requestAnimationFrame(frame);else box.classList.add('done')}
  // ---- by itself for the first five seconds: three clues, one country. Any touch takes over.
  var tm=[];function stop(){tm.forEach(clearTimeout);tm=[]}
  function at(ms,f){tm.push(setTimeout(f,ms))}
  // pointer: a piece lifts and says its name; a click opens it
  function hit(x,y){var b=null,bd=1e9;left.forEach(function(p){var d=Math.max(Math.abs(x-p.st.x)/Math.max(14,p.st.s*p.w/2+4),Math.abs(y-p.st.y)/Math.max(14,p.st.s*p.h/2+4));if(d<1&&d<bd){bd=d;b=p}});return b}
  cv.style.pointerEvents='auto';
  cv.onpointermove=function(e){if(e.pointerType==='touch')return;var p=hit(e.clientX,e.clientY);if(p!==hot){hot=p;wake()}cv.style.cursor=p?'pointer':'';var sh=p&&!names.querySelector('a');tip.classList.toggle('show',!!sh);if(sh){tip.textContent=p.n;var w=tip.offsetWidth;tip.style.transform='translate('+Math.max(4,Math.min(W-w-4,p.st.x-w/2))+'px,'+(p.st.y+p.st.s*p.h/2+10)+'px)'}};
  cv.onpointerleave=function(){hot=null;tip.classList.remove('show');wake()};
  cv.onclick=function(e){var p=hit(e.clientX,e.clientY);if(p)go(p)};
  box.querySelector('nav').onclick=function(e){var a=e.target.closest('a');if(!a)return;e.preventDefault();var k=a.hash.slice(1);if(k==='globe')go();else{stop();box.classList.add('done');GT.on(k)}};
  addEventListener('resize',function(){if(fly){box.classList.add('done');return}read();arrange(false)});
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change',function(){read();wake()});
  P.forEach(function(p){p.c2=(p.cc||'').toLowerCase()});
  read();arrange(false);
  if(!still){P.forEach(function(p){p.st.x=p.to.x;p.st.y=p.to.y+26;p.st.s=0;p.wait=Math.hypot(p.to.x-W*.2,p.to.y-field.y0)/W*.42});
    at(1350,function(){set('s','L')});at(2750,function(){set('m','yellow')});at(4150,function(){set('l','Thai')})}
  else{S={s:'L',m:'yellow',l:''};arrange(false)}
  window.PC={set:set,go:go,stop:stop};
})();
