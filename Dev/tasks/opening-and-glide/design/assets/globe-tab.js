/* A still copy of the real Globe tab for the mockups: same bar, same first view of the map (photographed from the site).
   GT.geo(): where the globe is, in CSS px, and the map's own camera (sphere radius R, distance D, centre lon/lat).
   GT.on(): the bar and buttons appear. GT.view('study'): the other tabs, a one-line stand-in. */
(function(){
  var I={globe:'<circle cx="10" cy="10" r="7.5"/><ellipse cx="10" cy="10" rx="3.3" ry="7.5"/><path d="M2.8 7.5h14.4M2.8 12.5h14.4"/>',study:'<path d="M3 5.5 10 3l7 2.5-7 2.5z"/><path d="M6 7v4.5c0 1.3 1.8 2.5 4 2.5s4-1.2 4-2.5V7"/><path d="M17 5.5v5"/>',
    'look-alikes':'<circle cx="6.5" cy="10" r="3.5"/><circle cx="13.5" cy="10" r="3.5"/>',practice:'<path d="M10 3v2M10 15v2M3 10h2M15 10h2"/><circle cx="10" cy="10" r="4.5"/><circle cx="10" cy="10" r="1.3"/>'};
  var N={globe:'Globe',study:'Study','look-alikes':'Look-alikes',practice:'Practice'},K=Object.keys(N);
  var tabs=K.map(function(k,i){return '<button data-v="'+k+'" style="--ic:var(--ic'+(i+1)+')" aria-label="'+N[k]+'"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+I[k]+'</svg><span>'+N[k]+'</span></button>'}).join('');
  var el=document.createElement('div');el.id='gt';el.inert=true;el.dataset.view='globe';
  el.innerHTML='<img alt="The map: Earth with every country\'s name"><div class="ch"><div class="gt-bar"><button class="gt-home" title="Back to the landing page">Geodd</button><div class="gt-tabs">'+tabs+'</div></div><div class="gt-c gt-a"><i>&#x2315;</i><i>&#x25BD;</i></div><div class="gt-c gt-b"><i>&minus;</i><i>+</i></div><div class="gt-cr">Imagery: NASA Blue Marble</div><div class="gt-note"><b></b><span>This tab opens here on the real site.</span><button class="gt-home">Back to the landing page</button></div><div class="gt-nav">'+tabs+'</div></div>';
  document.body.prepend(el);
  var img=el.querySelector('img'),base=(document.currentScript.src||'').replace(/globe-tab\.js.*/,'');
  function geo(){var W=innerWidth,H=innerHeight,ph=W<700,h=ph?H:H-52,r=ph?W*.3518:Math.min(W,h)*.3963,D=h*1.5;
    // limb radius r = D*R/sqrt((R+D)^2-R^2), solved for R
    var t=r/D,s=t/Math.sqrt(1+t*t);return {cx:W/2,cy:ph?H/2:52+h/2,r:r,D:D,R:D*s/(1-s),lon:68,lat:ph?15.717:38,phone:ph}}
  function place(){var g=geo(),k=g.phone?138/137.2:142.25/141.875;var u=base+(g.phone?'globe-m.webp':'globe-d.webp');if(img.getAttribute('src')!==u)img.src=u;
    img.style.cssText='left:'+(g.cx-g.r*k)+'px;top:'+(g.cy-g.r*k)+'px;width:'+2*g.r*k+'px;height:'+2*g.r*k+'px;opacity:'+(img.style.opacity||1)}
  function view(k){el.dataset.view=k;el.querySelector('.gt-note b').textContent=N[k];el.querySelectorAll('[data-v]').forEach(function(b){b.toggleAttribute('aria-current',b.dataset.v===k);if(b.dataset.v===k)b.setAttribute('aria-current','page')})}
  function on(k){view(k||'globe');el.inert=false;el.classList.add('on');history.replaceState(null,'','#'+(k||'globe'));if(document.activeElement===document.body||!el.contains(document.activeElement)){var b=[].find.call(el.querySelectorAll('[aria-current]'),function(x){return x.offsetParent});b&&b.focus({preventScroll:true})}}
  el.onclick=function(e){var b=e.target.closest('button');if(!b)return;if(b.dataset.v)view(b.dataset.v);else{history.replaceState(null,'',location.pathname);location.reload()}};
  view('globe');place();addEventListener('resize',place);
  window.GT={el:el,img:img,geo:geo,on:on,place:place,view:view,names:N,
    project:function(lon,lat,g){var k=Math.PI/180,a=(lon-g.lon)*k,b=lat*k,c=g.lat*k,x=Math.cos(b)*Math.sin(a),y=Math.cos(c)*Math.sin(b)-Math.sin(c)*Math.cos(b)*Math.cos(a),z=Math.sin(c)*Math.sin(b)+Math.cos(c)*Math.cos(b)*Math.cos(a);
      var q=g.D/(g.D+g.R*(1-z));return [g.cx+g.R*x*q,g.cy-g.R*y*q,z-g.R/(g.R+g.D)]}};
})();
