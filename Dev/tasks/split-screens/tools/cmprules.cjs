const fs=require('fs');const postcss=require('/tmp/tools/node_modules/postcss');
const flat=(css)=>{const out=[];postcss.parse(css).walkRules(r=>{let ctx='';let p=r.parent;while(p&&p.type!=='root'){if(p.type==='atrule')ctx='@'+p.name+' '+p.params+'|'+ctx;p=p.parent;}out.push(ctx+r.selector.replace(/\s+/g,' ')+'{'+r.nodes.map(d=>d.toString().replace(/\s+/g,' ')).join(';')+'}');});postcss.parse(css).walkAtRules('keyframes',k=>out.push(k.toString().replace(/\s+/g,' ')));return out;};
const html=fs.readFileSync(process.argv[2],'utf8');const orig=flat(html.slice(html.indexOf('<style>')+7,html.indexOf('</style>')));
const files=process.argv.slice(3);const neu=files.flatMap(f=>flat(fs.readFileSync(f,'utf8')));
const A=[...orig].sort(),B=[...neu].sort();console.log('orig',A.length,'new',B.length,'same multiset',JSON.stringify(A)===JSON.stringify(B));
// order flips: pairs (i<j in original) whose order is reversed in the new concatenation
const pos=new Map();neu.forEach((r,i)=>{(pos.get(r)||pos.set(r,[]).get(r)).push(i)});
// detailed rules with props for flip analysis
const det=(css)=>{const out=[];postcss.parse(css).walkRules(r=>{if(r.parent.type==='atrule'&&r.parent.name==='keyframes')return;let ctx='';let p=r.parent;while(p&&p.type!=='root'){if(p.type==='atrule')ctx='@'+p.name+' '+p.params+'|'+ctx;p=p.parent;}const key=ctx+r.selector.replace(/\s+/g,' ')+'{'+r.nodes.map(d=>d.toString().replace(/\s+/g,' ')).join(';')+'}';out.push({key,ctx,sel:r.selector.replace(/\s+/g,' '),props:r.nodes.filter(d=>d.type==='decl').map(d=>d.prop),imp:r.nodes.some(d=>d.important)});});return out;};
const O=det(html.slice(html.indexOf('<style>')+7,html.indexOf('</style>')));const N=files.flatMap(f=>det(fs.readFileSync(f,'utf8')).map(r=>(r.file=f.replace(/.*\//,''),r)));
// map original index -> new index (multiset aware)
const used=new Set();const newIdx=O.map(o=>{const i=N.findIndex((n,k)=>!used.has(k)&&n.key===o.key);used.add(i);return i;});
const fam=(p)=>p.startsWith('--')?p:p.replace(/^-(webkit|moz)-/,'').split('-')[0];
const right=(s)=>s.split(',').map(x=>{const c=x.trim().split(/\s*[ >+~]\s*/).pop();return (c.replace(/::?[\w-]+(\([^)]*\))?/g,'').match(/[.#]?[\w-]+/g)||[]);});
let flagged=0;const lines=[];
for(let i=0;i<O.length;i++)for(let j=i+1;j<O.length;j++){ if(newIdx[i]<newIdx[j]) continue; const a=O[i],b=O[j];
  const fa=new Set(a.props.map(fam)); if(!b.props.some(p=>fa.has(fam(p)))) continue;
  const ra=right(a.sel),rb=right(b.sel); const share=ra.some(x=>rb.some(y=>x.some(t=>y.includes(t))));
  if(!share) continue; flagged++; lines.push(`${N[newIdx[i]].file}<-${N[newIdx[j]].file}: [${i}] ${a.ctx}${a.sel.slice(0,90)} {${a.props.join(',')}}  VS  [${j}] ${b.ctx}${b.sel.slice(0,90)} {${b.props.join(',')}}`);}
console.log('flagged',flagged);fs.writeFileSync('/tmp/split/flips.txt',lines.join('\n'));
const P=[];
for(let i=0;i<O.length;i++)for(let j=i+1;j<O.length;j++){ if(newIdx[i]<newIdx[j]) continue; const a=O[i],b=O[j];
  const fa=new Set(a.props.map(fam)); if(!b.props.some(p=>fa.has(fam(p)))) continue; P.push([P.length,a.sel,b.sel,i,j,N[newIdx[i]].file,N[newIdx[j]].file]);}
fs.writeFileSync('/tmp/split/pairs.json',JSON.stringify(P));console.log('pairs',P.length);
