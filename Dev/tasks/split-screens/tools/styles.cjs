// node styles.cjs <urlA> <urlB> [pairs.json] : compares computed styles of every element of both pages across many states
const {chromium}=require('playwright');const fs=require('fs');
const [,, A, B, pairsFile]=process.argv;const pairs=pairsFile?JSON.parse(fs.readFileSync(pairsFile,'utf8')):[];
const STATES=[
 ['globe','#globe',[]],['card-clues','#globe/jp',[]],['card-routes','#globe/jp',[['click','[data-tab=routes]']]],['card-compare','#globe/jp',[['click','[data-tab=compare]']]],
 ['compare','#globe/jp?vs=jp,kr',[]],['card-ch-dd','#globe/ch',[['click','#card details.dd summary']]],['card-in','#globe/in',[['click','.pk-c:nth-child(2)']]],
 ['study','#study',[]],['study-2','#study',[['click','[data-stage=Amateur]']]],['study-pick','#study',[['click','[data-pick="3"]']]],['study-card','#study',[['click','.sd-ex .chip']]],['look','#look-alikes',[]],['look-2','#look-alikes',[['click','.tw-bar button:nth-child(3)']]],
 ['practice','#practice',[]],['practice-ans','#practice',[['click','.pl-o']]],
 ['search','#globe',[['type','#sq','Kungsgatan']]],['search2','#globe',[['type','#sq','.pl']]],['about','#globe',[['click','#info']]],['signin','#globe',[['click','#sgn']]],
 ['filter','#globe?side=l',[['click','#gfilt-b']]],['layers','#globe',[['click','#g-lay']]],['recent','#globe',[['click','#sq']]]];
const CONFIGS=[['desk-light',{viewport:{width:1366,height:850},colorScheme:'light'}],['desk-dark',{viewport:{width:1366,height:850},colorScheme:'dark'}],
 ['phone-light',{viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,colorScheme:'light'}],['phone-dark',{viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,colorScheme:'dark'}],
 ['phone-land',{viewport:{width:844,height:390},isMobile:true,hasTouch:true,deviceScaleFactor:1,colorScheme:'light'}],['narrow-desk',{viewport:{width:1000,height:700},colorScheme:'light'}]];
function dump(pairs){
  const out=[];const SKIP=/^(SCRIPT|TEMPLATE|LINK|STYLE|META|TITLE|HEAD)$/;const all=[...document.querySelectorAll('body *, html, body')].filter(e=>!SKIP.test(e.tagName));
  const path=(e)=>{const p=[];for(let x=e;x&&x.nodeType===1;x=x.parentElement){let i=0;for(let s=x;s=s.previousElementSibling;)if(!SKIP.test(s.tagName))i++;p.unshift(x.tagName+':'+i);}return p.join('/');};
  for(const e of all){ if(e.closest('.maplibregl-canvas-container,.maplibregl-control-container svg')) continue;
    const s=getComputedStyle(e);const arr=[];for(let i=0;i<s.length;i++){const k=s[i];if(k.startsWith('transition')||k.startsWith('animation'))continue;arr.push(k+':'+s.getPropertyValue(k));}let t=arr.sort().join(';')+';';
    for(const ps of ['::before','::after']){const q=getComputedStyle(e,ps);if(q.content&&q.content!=='none'&&q.content!=='normal'){const ar=[];for(let i=0;i<q.length;i++){const k=q[i];if(k.startsWith('transition')||k.startsWith('animation'))continue;ar.push(k+':'+q.getPropertyValue(k));}t+=ps+'{'+ar.sort().join(';')+'}';}}
    out.push([path(e),t]);}
  const strip=(s)=>s.replace(/::?(before|after|placeholder|-webkit-[\w-]+|marker|selection|backdrop)/g,'').replace(/:(hover|focus-visible|focus-within|focus|active|visited)/g,'');
  const co=[];const cache=new Map();const get=(x)=>{if(!cache.has(x)){let r=null;try{r=new Set(document.querySelectorAll(strip(x)));}catch(err){r=new Set();}cache.set(x,r);}return cache.get(x);};
  for(const [i,a,b] of pairs){const ea=get(a);if(!ea.size)continue;for(const e of get(b))if(ea.has(e)){co.push(i);break;}}
  return {out,co};
}
(async()=>{
  const br=await chromium.launch();const report=[];const coSeen=new Set();let total=0;
  for(const [cn,opt] of CONFIGS.filter(c=>!process.env.CFG||process.env.CFG.split(',').includes(c[0]))){
    const ctxs=await Promise.all([A,B].map(()=>br.newContext({...opt,reducedMotion:'reduce'})));
    for(const c of ctxs){ await c.route(/^https?:\/\/(?!127\.0\.0\.1)/,(r)=>r.abort()); await c.addInitScript(()=>{let s=42;Math.random=()=>{s=(s*16807)%2147483647;return (s-1)/2147483646;};try{localStorage.clear();}catch(e){}}); }
    for(const [sn,hash,acts] of STATES.filter(x=>!process.env.ST||process.env.ST.split(',').includes(x[0]))){
      const res=await Promise.all([A,B].map(async(u,k)=>{const p=await ctxs[k].newPage();const errs=[];p.on('pageerror',e=>errs.push(String(e)));
        await p.goto(u+hash,{waitUntil:'load'});await p.waitForTimeout(1200);
        for(const [act,sel,val] of acts){try{const el=await p.$(sel);if(!el){errs.push('no '+sel);continue;} if(act==='click') await el.click({timeout:2000}); else {await el.click();await el.type(val);} }catch(e){errs.push(act+' '+sel+': '+e.message.split('\n')[0]);} await p.waitForTimeout(700);}
        await p.mouse.move(0,0);await p.waitForTimeout(300);
        const d=await p.evaluate(dump,k===1?pairs:[]);await p.close();return {d,errs};}));
      const [a,b]=res;total++;
      b.d.co.forEach(i=>coSeen.add(i));
      const diffs=[];
      if(a.d.out.length!==b.d.out.length) diffs.push('element count '+a.d.out.length+' vs '+b.d.out.length);
      const mb=new Map(b.d.out);let nd=0;
      for(const [p,t] of a.d.out){const u=mb.get(p);if(u===undefined){if(diffs.length<30)diffs.push('missing '+p);continue;} if(u!==t){nd++; if(diffs.length<30){const pa=Object.fromEntries(t.split(';').map(x=>x.split(/:(.*)/s)));const pb=Object.fromEntries(u.split(';').map(x=>x.split(/:(.*)/s)));const ks=[...new Set([...Object.keys(pa),...Object.keys(pb)])].filter(k=>pa[k]!==pb[k]).slice(0,6);if(!ks.length){let i=0;while(t[i]===u[i])i++;ks.push('RAW@'+i+' '+t.slice(i-80,i+40)+' ### '+u.slice(i-80,i+40));}diffs.push(p.slice(-90)+' :: '+ks.map(k=>k+'='+pa[k]+' -> '+pb[k]).join(' | '));}}}
      report.push({cfg:cn,state:sn,elements:a.d.out.length,differing:nd,diffs,errsA:a.errs,errsB:b.errs});
      console.error(cn,sn,'els',a.d.out.length,'diff',nd,(a.errs.join(';')!==b.errs.join(';'))?'ERRS A:'+a.errs.join(';')+' B:'+b.errs.join(';'):'');
    }
    await Promise.all(ctxs.map(c=>c.close()));
  }
  await br.close();
  console.log(JSON.stringify({report,co:[...coSeen]}));
})();
