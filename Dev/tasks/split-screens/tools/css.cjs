// Splits the inline <style> of index.html into per-screen stylesheets, keeping every rule's text and its order inside each file.
const fs=require('fs');const postcss=require('/tmp/tools/node_modules/postcss');
const [,, htmlPath, outDir, overridesPath]=process.argv;
const html=fs.readFileSync(htmlPath,'utf8');const a=html.indexOf('<style>')+7,b=html.indexOf('</style>');
const css=html.slice(a,b);const root=postcss.parse(css);
const OV=overridesPath&&fs.existsSync(overridesPath)?JSON.parse(fs.readFileSync(overridesPath,'utf8')):{};
const FILES=['shared','topbar','globe','keycard','compare','lookalikes','study','practice','start'];
const T=[ // [file, token regex] checked against each class / id in a selector
 ['practice',/^\.pl(-|$)/],['study',/^\.sd(\d|-|$)/],['lookalikes',/^(\.tw(-|$)|\.nodeg|\.edge)/],['compare',/^(\.cmp|\.cx-)/],['start',/^(\.land|\.door)/],
 ['keycard',/^(\.card$|#card|\.kc-|\.pk-(?!down)|\.lg(-|$)|\.dd(-|$)|\.t$|\.tk$|\.tlet|\.pill|\.sample$|\.meta$|\.th$|\.rt-|\.rt$|\.rv$|\.draw$|\.art$|\.tl$|\.na$)/],
 ['topbar',/^(\.sbar|\.sbox|\.sico|\.sin$|\.sacts|\.sx$|\.scl|\.sug|\.sres|\.rec(-|$)|#sq|\.side|\.abt|\.home|\.tabs?$|\.tab-|\.dchip|\.fgrp|\.fsr|\.fclr|\.sgn|\.about|\.ttl|\.lay-sw|\.mslide|\.t3d|\.sp$|#sbox|#info|#home)/],
 ['globe',/^(\.gmap|\.gpin|\.globe|\.cn$|\.mk$|\.ctx$|\.hl$|\.lab$|\.gctl|\.gmsg|\.gzs|\.gfilt|#g-|#gfilt|\.lyr|\.bio-leg|\.maplibregl|\.gz|\.gpct|\.gbtn|\.g-)/]];
function classify(sel){
  if(OV[sel.replace(/\s+/g,' ').trim()]) return OV[sel.replace(/\s+/g,' ').trim()];
  const s=sel.replace(/:where\(html\[[^\]]*\]\)|html\[[^\]]*\]/g,'').replace(/\[[^\]]*\]/g,'');
  const toks=s.match(/[.#][\w-]+/g)||[];const hit=new Set();
  for(const t of toks) for(const [f,rx] of T) if(rx.test(t)){hit.add(f);break;}
  if(sel.trim().startsWith('h1')) hit.add('topbar');
  if(!hit.size) return 'shared';
  // a selector that names one screen's class inside another's (".card .chip", ".stage.on-globe .card") goes with the most specific screen
  const order=['practice','study','lookalikes','compare','start','keycard','topbar','globe'];
  const hs=order.filter(f=>hit.has(f));
  if(hs.length===1) return hs[0];
  // several screens: a list of unrelated screens (shared photo rules) stays shared, a descendant chain goes with the deepest screen
  if(sel.includes(',')) { const parts=sel.split(',').map(p=>classify(p)); return parts.reduce((m,p)=>FILES.indexOf(p)>FILES.indexOf(m)?p:m,'shared'); } // a list spanning screens goes to the last-loaded of them, so it still overrides what it overrode
  return hs[0];
}
const out=Object.fromEntries(FILES.map(f=>[f,[]]));
const log=[];
const line0=html.slice(0,a).split('\n').length-1;
const txt=(n)=>css.slice(n.source.start.offset,n.source.end.offset);
const nodes=root.nodes;
function fileOfNode(n){
  if(n.type==='rule') return classify(n.selector);
  if(n.type==='atrule'&&n.name==='keyframes'){ const k={pinDrop:'globe',lgFlash:'keycard',ddIn:'keycard',landIn:'start',twpulse:'lookalikes'}[n.params]; return k||'shared'; }
  return null; // @media: split by children
}
// comments: one on the same line as the node before it belongs to that node, else to the node after it
const groups=[];let pendingLead=[];
nodes.forEach((n,i)=>{
  if(n.type==='comment'){ const prev=groups[groups.length-1]; if(prev&&!pendingLead.length&&n.source.start.line===prev.node.source.end.line){prev.trail.push(n);} else pendingLead.push(n); return; }
  groups.push({node:n,lead:pendingLead,trail:[]});pendingLead=[];
});
const tail=pendingLead;
const sep=(n)=>{ const before=n.raws.before||''; return before.includes('\n')?'\n':before; };
function emit(file,g,textOverride){
  const parts=[];g.lead.forEach(c=>parts.push(sep(c)+txt(c)));parts.push(sep(g.node)+(textOverride||txt(g.node)));g.trail.forEach(c=>parts.push(sep(c)+txt(c)));
  out[file].push(parts.join('').replace(/^\n/,''));
}
for(const g of groups){ const n=g.node; const f=fileOfNode(n);
  if(f){ emit(f,g); log.push((n.source.start.line+line0)+' '+f+' '+(n.selector||'@'+n.name+' '+n.params).replace(/\s+/g,' ').slice(0,120)); continue; }
  if(n.type==='atrule'&&n.nodes){ // @media / @supports: children go to their own files, each wrapped in the same at-rule
    const by={};const kids=[];let lead=[];
    n.nodes.forEach(c=>{ if(c.type==='comment'){ const p=kids[kids.length-1]; if(p&&!lead.length&&c.source.start.line===p.node.source.end.line) p.trail.push(c); else lead.push(c); return;} kids.push({node:c,lead,trail:[]}); lead=[]; });
    if(lead.length&&kids.length) kids[kids.length-1].trail.push(...lead);
    for(const k of kids){ const cf=fileOfNode(k.node)||'shared'; (by[cf]=by[cf]||[]).push(k); log.push((k.node.source.start.line+line0)+' '+cf+'   [@'+n.name+' '+n.params+'] '+(k.node.selector||'').replace(/\s+/g,' ').slice(0,100)); }
    const files=Object.keys(by);
    const head=css.slice(n.source.start.offset,n.nodes[0].source.start.offset); // "@media (...){" plus what follows it
    const firstLead=head.replace(/^[^{]*\{/,'');const open=head.slice(0,head.length-firstLead.length);
    const close=css.slice(n.nodes[n.nodes.length-1].source.end.offset,n.source.end.offset);
    for(const f of files){
      const body=by[f].map((k,i)=>{ const ps=[];k.lead.forEach(c=>ps.push((c.raws.before||'')+txt(c)));ps.push(((i===0&&!k.lead.length)?firstLead:(k.node.raws.before||''))+txt(k.node));k.trail.forEach(c=>ps.push((c.raws.before||'')+txt(c)));return ps.join('');}).join('');
      emit(f,{node:n,lead:files[0]===f?g.lead:[],trail:files[files.length-1]===f?g.trail:[]},open+body+close);
    }
    continue;
  }
  emit('shared',g);
}
if(tail.length) out.shared.push(tail.map(c=>sep(c)+txt(c)).join('').replace(/^\n/,''));
fs.mkdirSync(outDir,{recursive:true});
for(const f of FILES) fs.writeFileSync(outDir+'/'+f+'.css',out[f].join('\n')+'\n');
fs.writeFileSync(outDir+'/_assign.txt',log.join('\n')+'\n');
console.log(FILES.map(f=>f+':'+out[f].length).join(' '));
