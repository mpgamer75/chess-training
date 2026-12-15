{
const $=s=>document.querySelector(s);
const FILES='abcdefgh';
const FRL={K:'R',Q:'D',R:'T',B:'F',N:'C'};
const fr=s=>s.replace(/[KQRBN]/g,m=>FRL[m]);
const GL={k:'♚',q:'♛',r:'♜',b:'♝',n:'♞',p:'♟'};
const NAME={p:'pion',n:'cavalier',b:'fou',r:'tour',q:'dame',k:'roi'};
const ART={p:'le pion',n:'le cavalier',b:'le fou',r:'la tour',q:'la dame',k:'le roi'};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const byId=(a,id)=>a.find(x=>x.id===id);
const START='rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const MS={move:320,auto:1800,reply:850,flash:900,ai:750,pv:1800,sol:1500,train:800};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));

/* ---------- progression ---------- */
let P={solved:{},lines:{},games:{},wins:0,streak:0,best:0};
try{const r=localStorage.getItem('echiquier.v1');if(r)P=Object.assign(P,JSON.parse(r))}catch(e){}
const save=()=>{try{localStorage.setItem('echiquier.v1',JSON.stringify(P))}catch(e){}};
const pref=(k,d)=>{try{const v=localStorage.getItem('echiquier.'+k);return v===null?d:JSON.parse(v)}catch(e){return d}};
const setPref=(k,v)=>{try{localStorage.setItem('echiquier.'+k,JSON.stringify(v))}catch(e){}};

const conPre=k=>k.game?byId(GAMES,k.game).moves.split(' ').slice(0,k.cut):k.pre.split(' ');
const conNotes=k=>k.game?byId(GAMES,k.game).notes:k.notes;
function resolveFen(f){
  const c=new Chess();if(f==='start')return c.fen();let m;
  if(m=f.match(/^GAME:(\w+):(\d+)/)){byId(GAMES,m[1]).moves.split(' ').slice(0,+m[2]).forEach(x=>c.move(x));return c.fen()}
  if(m=f.match(/^OPEN:(\w+):(\d+)/)){byId(OPENINGS,m[1]).moves.split(' ').slice(0,+m[2]).forEach(x=>c.move(x));return c.fen()}
  if(m=f.match(/^OPEN0:(.*)/)){m[1].split(' ').forEach(x=>c.move(x));return c.fen()}
  if(m=f.match(/^CON:(.+)/)){conPre(byId(CONSTRUCTS,m[1])).forEach(x=>c.move(x));return c.fen()}
  return f;
}
let actx=null;
function sound(cap){try{actx=actx||new (window.AudioContext||window.webkitAudioContext)();const o=actx.createOscillator(),g=actx.createGain();o.type='triangle';o.frequency.value=cap?220:330;g.gain.setValueAtTime(.16,actx.currentTime);g.gain.exponentialRampToValueAtTime(.001,actx.currentTime+.12);o.connect(g);g.connect(actx.destination);o.start();o.stop(actx.currentTime+.13)}catch(e){}}

/* ---------- moteur de secours (JS) ---------- */
const PV={p:100,n:320,b:330,r:500,q:900,k:0};
const PST={
p:[[0,0,0,0,0,0,0,0],[50,50,50,50,50,50,50,50],[10,10,20,30,30,20,10,10],[5,5,10,25,25,10,5,5],[0,0,0,20,20,0,0,0],[5,-5,-10,0,0,-10,-5,5],[5,10,10,-20,-20,10,10,5],[0,0,0,0,0,0,0,0]],
n:[[-50,-40,-30,-30,-30,-30,-40,-50],[-40,-20,0,0,0,0,-20,-40],[-30,0,10,15,15,10,0,-30],[-30,5,15,20,20,15,5,-30],[-30,0,15,20,20,15,0,-30],[-30,5,10,15,15,10,5,-30],[-40,-20,0,5,5,0,-20,-40],[-50,-40,-30,-30,-30,-30,-40,-50]],
b:[[-20,-10,-10,-10,-10,-10,-10,-20],[-10,0,0,0,0,0,0,-10],[-10,0,5,10,10,5,0,-10],[-10,5,5,10,10,5,5,-10],[-10,0,10,10,10,10,0,-10],[-10,10,10,10,10,10,10,-10],[-10,5,0,0,0,0,5,-10],[-20,-10,-10,-10,-10,-10,-10,-20]],
r:[[0,0,0,0,0,0,0,0],[5,10,10,10,10,10,10,5],[-5,0,0,0,0,0,0,-5],[-5,0,0,0,0,0,0,-5],[-5,0,0,0,0,0,0,-5],[-5,0,0,0,0,0,0,-5],[-5,0,0,0,0,0,0,-5],[0,0,0,5,5,0,0,0]],
q:[[-20,-10,-10,-5,-5,-10,-10,-20],[-10,0,0,0,0,0,0,-10],[-10,0,5,5,5,5,0,-10],[-5,0,5,5,5,5,0,-5],[0,0,5,5,5,5,0,-5],[-10,5,5,5,5,5,0,-10],[-10,0,5,0,0,0,0,-10],[-20,-10,-10,-5,-5,-10,-10,-20]],
k:[[-30,-40,-40,-50,-50,-40,-40,-30],[-30,-40,-40,-50,-50,-40,-40,-30],[-30,-40,-40,-50,-50,-40,-40,-30],[-30,-40,-40,-50,-50,-40,-40,-30],[-20,-30,-30,-40,-40,-30,-30,-20],[-10,-20,-20,-20,-20,-20,-20,-10],[20,20,0,0,0,0,20,20],[20,30,10,0,0,10,30,20]],
ke:[[-50,-40,-30,-20,-20,-30,-40,-50],[-30,-20,-10,0,0,-10,-20,-30],[-30,-10,20,30,30,20,-10,-30],[-30,-10,30,40,40,30,-10,-30],[-30,-10,30,40,40,30,-10,-30],[-30,-10,20,30,30,20,-10,-30],[-30,-30,0,0,0,0,-30,-30],[-50,-30,-30,-30,-30,-30,-30,-50]]};
function evaluate(c){
  const b=c.board();let s=0,mat=0,kw=null,kb=null;
  for(let r=0;r<8;r++)for(let f=0;f<8;f++){const p=b[r][f];if(p&&p.type!=='k'&&p.type!=='p')mat+=PV[p.type]}
  const end=mat<=1400;
  for(let r=0;r<8;r++)for(let f=0;f<8;f++){const p=b[r][f];if(!p)continue;const rr=p.color==='w'?r:7-r;const t=p.type==='k'&&end?'ke':p.type;
    const v=PV[p.type]+PST[t][rr][f];s+=p.color==='w'?v:-v;if(p.type==='k'){if(p.color==='w')kw=[r,f];else kb=[r,f]}}
  if(end&&kw&&kb&&Math.abs(s)>300){const lead=s>0?1:-1;const wk=lead>0?kb:kw;const edge=Math.max(3-wk[0],wk[0]-4)+Math.max(3-wk[1],wk[1]-4);const dist=Math.abs(kw[0]-kb[0])+Math.abs(kw[1]-kb[1]);s+=lead*(edge*12+(14-dist)*6)}
  return s;
}
const MATE=100000;let nodes=0,budget=Infinity;
function order(ms){return ms.map(m=>({m,s:(m.captured?10*PV[m.captured]-PV[m.piece]+1000:0)+(m.promotion?800:0)+(m.san.includes('+')?50:0)})).sort((a,b)=>b.s-a.s).map(x=>x.m)}
function quiesce(c,a,b,col,qd){if(++nodes>budget)throw 'budget';const st=col*evaluate(c);if(st>=b)return b;if(st>a)a=st;if(qd===0)return a;
  for(const m of order(c.moves({verbose:true}).filter(m=>m.captured||m.promotion))){c.move(m);const v=-quiesce(c,-b,-a,-col,qd-1);c.undo();if(v>=b)return b;if(v>a)a=v}return a}
function negamax(c,d,a,b,col,ply){if(++nodes>budget)throw 'budget';const ms=c.moves({verbose:true});if(!ms.length)return c.in_check()?-MATE+ply:0;if(c.insufficient_material())return 0;if(d===0)return quiesce(c,a,b,col,2);
  for(const m of order(ms)){c.move(m);const v=-negamax(c,d-1,-b,-a,-col,ply+1);c.undo();if(v>=b)return b;if(v>a)a=v}return a}
function jsBest(c,depth,noise){
  if(!c.moves().length)return null;let res=null;
  for(let d=1;d<=depth;d++){nodes=0;budget=40000;const col=c.turn()==='w'?1:-1;let best=null,bv=-Infinity;
    try{for(const m of order(c.moves({verbose:true}))){c.move(m);let v;try{v=-negamax(c,d-1,-Infinity,-bv+(noise||0),-col,1)}finally{c.undo()}if(noise)v+=Math.random()*noise;if(v>bv){bv=v;best=m}}}catch(e){if(e!=='budget')throw e;break}
    res={move:best,score:bv}}
  budget=Infinity;return res;
}

/* ---------- Stockfish ---------- */
const SF={w:null,ready:false,failed:false,q:[],cur:null,name:''};
function sfSend(s){SF.w.postMessage(s)}
function sfState(t){$('#sfstate').textContent=t}
function tryWorker(file){return new Promise(res=>{let w;try{w=new Worker(file)}catch(e){return res(null)}
  const t=setTimeout(()=>{try{w.terminate()}catch(e){};res(null)},9000);
  w.onerror=()=>{clearTimeout(t);try{w.terminate()}catch(e){};res(null)};
  w.onmessage=e=>{if(e.data==='uciok'){clearTimeout(t);w.onerror=null;res(w)}};
  w.postMessage('uci')})}
async function sfInit(){
  let w=null;
  if(typeof WebAssembly==='object')w=await tryWorker('stockfish.wasm.js');
  if(!w)w=await tryWorker('stockfish.js');
  if(!w){SF.failed=true;sfState('Moteur : version simplifiée');A.refresh();return}
  SF.w=w;w.onmessage=sfMsg;sfSend('setoption name Hash value 32');sfSend('isready');SF.ready=true;sfState('Moteur : Stockfish 10 prêt');
  A.refresh();if(G&&B.c===G.c&&!G.c.game_over()&&G.c.turn()!==G.human)aiMove();
}
function sfRun(fen,o={},onInfo){
  return new Promise(res=>{
    if(!SF.ready){res(null);return}
    if(o.stream)SF.q=SF.q.filter(j=>{if(j.o.stream){j.res(null);return false}return true});
    SF.q.push({fen,o,onInfo,res,lines:[]});pump();
  });
}
function sfStopStream(){SF.q=SF.q.filter(j=>{if(j.o.stream){j.res(null);return false}return true});if(SF.cur&&SF.cur.o.stream&&!SF.cur.stopping){SF.cur.stopping=true;sfSend('stop')}}
function pump(){
  if(SF.cur){if(SF.cur.o.stream&&SF.q.length&&!SF.cur.stopping){SF.cur.stopping=true;sfSend('stop')}return}
  const j=SF.q.shift();if(!j)return;SF.cur=j;
  sfSend('setoption name Skill Level value '+(j.o.skill??20));
  sfSend('setoption name MultiPV value '+(j.o.mpv||1));
  sfSend('position fen '+j.fen);
  sfSend(j.o.movetime?'go movetime '+j.o.movetime:'go depth '+(j.o.depth||14));
}
function sfMsg(e){
  const l=String(e.data);const j=SF.cur;if(!j)return;
  if(l.startsWith('info')&&l.includes(' pv ')&&l.includes(' score ')){
    const d=+(l.match(/ depth (\d+)/)||[])[1];const k=+((l.match(/ multipv (\d+)/)||[0,1])[1]);
    const sc=l.match(/ score (cp|mate) (-?\d+)/);const pv=l.split(' pv ')[1].trim().split(' ');
    if(l.includes('lowerbound')||l.includes('upperbound'))return;
    j.lines[k-1]={depth:d,cp:sc[1]==='cp'?+sc[2]:null,mate:sc[1]==='mate'?+sc[2]:null,pv};j.depth=d;
    if(j.onInfo&&k===(j.o.mpv||1))j.onInfo(j.lines.slice(),d);
  } else if(l.startsWith('bestmove')){
    SF.cur=null;const best=l.split(' ')[1];j.res({best:best==='(none)'?null:best,lines:j.lines,depth:j.depth||0});pump();
  }
}

/* ---------- scores ---------- */
const turnOf=fen=>fen.split(' ')[1];
function toWhite(line,fen){if(!line)return null;const s=turnOf(fen)==='w'?1:-1;return line.mate!=null?{mate:line.mate*s}:{cp:line.cp*s}}
function fmt(sc){if(!sc)return '…';if(sc.mate!=null)return (sc.mate>0?'#':'#-')+Math.abs(sc.mate);const v=sc.cp/100;return (v>0?'+':v<0?'−':'')+Math.abs(v).toFixed(1).replace('.',',')}
function cpOf(sc){if(!sc)return 0;if(sc.mate!=null)return sc.mate>0?10000-sc.mate*10:-10000-sc.mate*10;return sc.cp}
const winp=cp=>50+50*(2/(1+Math.exp(-0.00368208*cp))-1);

/* ---------- échiquier ---------- */
const UCOL={ur:'#e2483acc',uy:'#f0c23acc',ub:'#4d8fd6cc',ug:'#62a83acc'};
const B={user:{arrows:[],marks:{}},drawMode:false,view:null,preTargets:null,el:null,svg:null,c:new Chess(),orient:'w',sel:null,last:null,arrows:[],canMove:()=>false,onMove:null,flash:null,pop:null,badge:null,names:null};
function sqAt(r,f){return B.orient==='w'?FILES[f]+(8-r):FILES[7-f]+(r+1)}
function render(){
  const c=B.view||B.c;const board=c.board();let h='';
  const legal=B.sel?(B.preTargets||c.moves({square:B.sel,verbose:true})):[];
  const preSq=new Set((G&&B.c===G.c&&G.pre||[]).flatMap(x=>[x.from,x.to]));
  let checkSq=null;
  if(c.in_check())for(let r=0;r<8;r++)for(let f=0;f<8;f++){const p=board[r][f];if(p&&p.type==='k'&&p.color===c.turn())checkSq=FILES[f]+(8-r)}
  for(let r=0;r<8;r++)for(let f=0;f<8;f++){
    const sq=sqAt(r,f);const fi=FILES.indexOf(sq[0]),ra=+sq[1];const p=board[8-ra][fi];
    let cls='sq '+((fi+ra)%2?'l':'d');
    if(B.last&&(B.last.from===sq||B.last.to===sq))cls+=' last';
    if(B.sel===sq)cls+=' sel';if(preSq.has(sq))cls+=' pre';const mk=B.user.marks[sq];if(checkSq===sq)cls+=' chk';if(B.flash&&B.flash.sq===sq)cls+=' '+B.flash.k;
    const lm=legal.find(m=>m.to===sq);let inner='';
    if(mk)inner+=`<u class="mk" style="background:${UCOL[mk]}"></u>`;if(f===0)inner+=`<i class="rk">${ra}</i>`;if(r===7)inner+=`<i class="fl">${sq[0]}</i>`;
    if(B.anim&&B.anim.cap&&B.anim.cap.sq===sq)inner+=`<span class="pc ${B.anim.cap.c} fade">${GL[B.anim.cap.t]}</span>`;
    if(p)inner+=`<span class="pc ${p.color}">${GL[p.type]}</span>`;
    if(lm)inner+=`<b class="${p||lm.flags.includes('e')?'ring':'dot'}"></b>`;
    if(B.badge&&B.badge.sq===sq)inner+=`<em class="badge" style="background:${B.badge.col}">${B.badge.t}</em>`;
    h+=`<div class="${cls}" data-sq="${sq}">${inner}</div>`;
  }
  B.el.innerHTML=h;B.pop=null;if(B.anim){const a=B.anim;B.anim=null;a.list.forEach(([f,t])=>animMove(f,t,a.rev))}drawArrows();players();
}
function mkAnim(m,rev){if(!m)return null;const list=[[m.from,m.to]];const rk=m.color==='w'?1:8;
  if(m.flags.includes('k'))list.push(['h'+rk,'f'+rk]);if(m.flags.includes('q'))list.push(['a'+rk,'d'+rk]);
  return {list,rev,cap:!rev&&m.captured?{sq:m.flags.includes('e')?m.to[0]+m.from[1]:m.to,t:m.captured,c:m.color==='w'?'b':'w'}:null}}
function animMove(from,to,rev){
  if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  const at=rev?from:to,src=rev?to:from;const tsq=B.el.querySelector(`[data-sq="${at}"]`);const pc=tsq&&tsq.querySelector('.pc:not(.fade)');if(!pc||!pc.animate)return;
  const k=tsq.getBoundingClientRect().width/100;const[x1,y1]=sqXY(src),[x2,y2]=sqXY(at);
  tsq.style.zIndex=6;const an=pc.animate([{transform:`translate(${(x1-x2)*k}px,${(y1-y2)*k}px)`},{transform:'translate(0,0)'}],{duration:MS.move,easing:'cubic-bezier(.22,.8,.3,1)'});
  an.onfinish=an.oncancel=()=>{tsq.style.zIndex=''};
}
function sqXY(sq){const f=FILES.indexOf(sq[0]),r=+sq[1]-1;return B.orient==='w'?[f*100+50,(7-r)*100+50]:[(7-f)*100+50,r*100+50]}
const ACOL={b:'#d39a2c',g:'#4f9a2e',r:'#d4483a',h:'#d39a2c',s:'#6aa0d8',ur:'#e2483a',uy:'#f0c23a',ub:'#4d8fd6',ug:'#62a83a'};
function drawArrows(){
  const tmp=B.drawing&&B.drawing.to&&B.drawing.to!==B.drawing.from?[[B.drawing.from,B.drawing.to,B.drawing.col,15]]:[];
  const all=[...B.arrows,...(A.arrow&&!B.preview?A.arrow:[]),...B.user.arrows.map(a=>[a[0],a[1],a[2],15]),...tmp];const key=JSON.stringify(all)+B.orient;if(key===B.akey&&B.svg.childElementCount)return;B.akey=key;
  B.svg.innerHTML='<defs>'+Object.entries(ACOL).map(([k,c])=>`<marker id="ah${k}" markerWidth="3.4" markerHeight="3.4" refX="1.9" refY="1.7" orient="auto"><path d="M0,0 L3.4,1.7 L0,3.4 z" fill="${c}"/></marker>`).join('')+'</defs>'+
  all.map(([a,b,k='b',w])=>{const[x1,y1]=sqXY(a),[x2,y2]=sqXY(b);const fx=Math.abs(x2-x1),fy=Math.abs(y2-y1);
    if((fx===100&&fy===200)||(fx===200&&fy===100)){const mx=fx>fy?x2:x1,my=fx>fy?y1:y2;const dx=x2-mx,dy=y2-my,L=Math.hypot(dx,dy);
      return `<polyline points="${x1},${y1} ${mx},${my} ${x2-dx/L*30},${y2-dy/L*30}" fill="none" stroke-linejoin="round" class="arw" stroke="${ACOL[k]}" stroke-width="${w||17}" marker-end="url(#ah${k})"/>`}
    const dx=x2-x1,dy=y2-y1,L=Math.hypot(dx,dy);const ex=x2-dx/L*30,ey=y2-dy/L*30;
    return `<line x1="${x1}" y1="${y1}" x2="${ex}" y2="${ey}" class="arw" stroke="${ACOL[k]}" stroke-width="${w||17}" marker-end="url(#ah${k})"/>`}).join('');
}
function players(){
  const b=B.c.board();const cnt={w:{p:0,n:0,b:0,r:0,q:0},b:{p:0,n:0,b:0,r:0,q:0}};let mat={w:0,b:0};
  for(const row of b)for(const p of row)if(p&&p.type!=='k'){cnt[p.color][p.type]++;mat[p.color]+=({p:1,n:3,b:3,r:5,q:9})[p.type]}
  const init={p:8,n:2,b:2,r:2,q:1};
  const caps=col=>{if(!B.caps)return '';const o=col==='w'?'b':'w';return ['q','r','b','n','p'].map(t=>GL[t].repeat(Math.max(0,init[t]-cnt[o][t]))).join('')};
  const nm=B.names||{w:'Blancs',b:'Noirs'};
  const strip=col=>{const d=mat[col]-mat[col==='w'?'b':'w'];return `<span class="av ${col}">${GL.k}</span><span>${esc(nm[col])}</span><span class="cap">${caps(col)}</span>${d>0?`<span class="adv">+${d}</span>`:''}${B.c.turn()===col&&!B.c.game_over()?'<span class="clk">au trait</span>':''}`};
  const top=B.orient==='w'?'b':'w';$('#plTop').innerHTML=strip(top);$('#plBot').innerHTML=strip(top==='w'?'b':'w');
}
let drag=null;
const ucol=e=>e.shiftKey?'ug':e.altKey?'ub':e.ctrlKey||e.metaKey?'uy':'ur';
function clearUser(){if(B.user.arrows.length||Object.keys(B.user.marks).length){B.user={arrows:[],marks:{}};render();return true}return false}
function preActive(){return !!(G&&B.c===G.c&&!B.preview&&!G.c.game_over()&&G.c.turn()!==G.human&&!G.resigned)}
function flipTurn(c,col){const f=c.fen().split(' ');f[1]=col;f[3]='-';return new Chess(f.join(' '))}
function preBoard(){let c=new Chess(G.c.fen());for(const m of G.pre){const v=flipTurn(c,G.human);if(!v.move({from:m.from,to:m.to,promotion:'q'}))break;c=v}return c}
function cancelPre(){if(G&&G.pre&&G.pre.length){G.pre=[];B.view=null;B.sel=null;B.preTargets=null;render();return true}return false}
function pdown(e){
  const t=e.target.closest('.sq');if(!t||B.preview)return;const sq=t.dataset.sq;
  if(e.button===2||B.drawMode){e.preventDefault();if(e.button===2&&cancelPre())return;B.drawing={from:sq,to:sq,col:e.button===2?ucol(e):'ur'};return}
  if(e.button!==0)return;
  const hadUser=clearUser();
  if(preActive()){
    const v=preBoard();
    if(B.sel&&B.sel!==sq&&B.preTargets){const mv=B.preTargets.find(m=>m.to===sq);if(mv){addPre(mv);return}}
    const p=v.get(sq);
    if(p&&p.color===G.human){B.view=v;B.sel=sq;B.preTargets=flipTurn(v,G.human).moves({square:sq,verbose:true});const s=t.getBoundingClientRect().width;render();startDrag(e,sq,s)}
    else if(!cancelPre()&&B.sel){B.sel=null;B.preTargets=null;B.view=G.pre.length?preBoard():null;render()}
    return;
  }
  if(B.sel&&B.sel!==sq&&tryMove(B.sel,sq))return;
  const p=B.c.get(sq);
  if(p&&p.color===B.c.turn()&&B.canMove(sq)){
    const s=t.getBoundingClientRect().width;B.sel=sq;render();startDrag(e,sq,s);
  } else if(B.sel){B.sel=null;render()}
}
function startDrag(e,sq,s){const pc=B.el.querySelector(`[data-sq="${sq}"] .pc`);
  if(pc){const g=pc.cloneNode(true);g.className+=' ghost';g.style.width=g.style.height=s+'px';g.style.fontSize=(s*.8)+'px';document.body.appendChild(g);drag={sq,g,s,moved:false,pc,x:e.clientX,y:e.clientY};place(e);pc.style.opacity='.25'}
  e.preventDefault()}
function addPre(mv){G.pre.push({from:mv.from,to:mv.to});B.sel=null;B.preTargets=null;B.view=preBoard();render();sound(false)}
function sqFromPoint(x,y){const el=document.elementFromPoint(x,y);const t=el&&el.closest('#board .sq');return t&&t.dataset.sq}
function place(e){if(drag){drag.g.style.left=(e.clientX-drag.s/2)+'px';drag.g.style.top=(e.clientY-drag.s/2)+'px'}}
function pmove(e){if(B.drawing){const sq=sqFromPoint(e.clientX,e.clientY);if(sq&&sq!==B.drawing.to){B.drawing.to=sq;drawArrows()}return}if(!drag)return;if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>4)drag.moved=true;place(e)}
function pup(e){
  if(B.drawing){const d=B.drawing;B.drawing=null;const to=sqFromPoint(e.clientX,e.clientY)||d.to;
    if(to===d.from){if(B.user.marks[to]===d.col)delete B.user.marks[to];else B.user.marks[to]=d.col}
    else{const i=B.user.arrows.findIndex(a=>a[0]===d.from&&a[1]===to);if(i>=0&&B.user.arrows[i][2]===d.col)B.user.arrows.splice(i,1);else{if(i>=0)B.user.arrows.splice(i,1);B.user.arrows.push([d.from,to,d.col])}}
    B.akey=null;render();return}
  if(!drag)return;const d=drag;drag=null;d.g.remove();const el=document.elementFromPoint(e.clientX,e.clientY);const t=el&&el.closest('.sq');
  if(t&&t.dataset.sq!==d.sq&&d.moved){B.dragged=true;if(!tryMove(d.sq,t.dataset.sq)){B.dragged=false;render()}}else if(d.pc)d.pc.style.opacity=''}
function tryMove(from,to){
  if(preActive()&&B.preTargets){const mv=B.preTargets.find(m=>m.to===to);if(mv){addPre(mv);return true}B.sel=null;B.preTargets=null;B.view=G.pre.length?preBoard():null;render();return false}
  const ms=B.c.moves({square:from,verbose:true}).filter(m=>m.to===to);if(!ms.length||!B.onMove)return false;
  if(ms.length>1&&ms[0].promotion){askPromo(B.c.turn(),p=>B.onMove(ms.find(m=>m.promotion===p)||ms[0]));return true}
  B.sel=null;B.onMove(ms[0]);return true;
}
function askPromo(col,cb){const box=$('#promo');box.innerHTML=['q','r','b','n'].map(p=>`<button data-p="${p}" aria-label="${NAME[p]}"><span class="pc ${col}">${GL[p]}</span></button>`).join('');box.hidden=false;box.onclick=e=>{const b=e.target.closest('button');if(!b)return;box.hidden=true;cb(b.dataset.p)}}
function play(m,snd=true){const r=B.c.move(typeof m==='string'?m:(m.san||m),{sloppy:true});if(!r)return null;B.user={arrows:[],marks:{}};B.last={from:r.from,to:r.to};B.anim=B.dragged?null:mkAnim(r);B.dragged=false;B.sel=null;B.arrows=[];B.badge=null;if(snd)sound(!!r.captured);render();A.update();return r}
function flashSq(sq,k){B.flash={sq,k};const el=B.el.querySelector(`[data-sq="${sq}"]`);if(el)el.classList.add(k);clearTimeout(B.ft);B.ft=setTimeout(()=>{B.flash=null;const e2=B.el.querySelector(`[data-sq="${sq}"]`);if(e2)e2.classList.remove(k)},MS.flash)}
function shake(){B.el.classList.remove('shake');void B.el.offsetWidth;B.el.classList.add('shake')}
function setPos(fen,o={}){B.caps=fen===START;B.c=new Chess(fen);B.sel=null;B.last=o.last||null;B.arrows=o.arrows||[];B.badge=null;render();A.update()}

/* ---------- aperçu de variante ---------- */
function previewLine(fen,ucis,start=0,label='Aperçu'){
  if(G&&G.thinking)return;
  if(!B.preview)B.preview={c:B.c,last:B.last,arrows:B.arrows,badge:B.badge};
  const c=new Chess(fen);const fens=[c.fen()],moves=[null];
  for(const u of ucis){const m=c.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]});if(!m)break;fens.push(c.fen());moves.push(m)}
  B.pv={fens,moves,i:Math.min(start,fens.length-1),label};pvShow();
}
function pvShow(){const v=B.pv;const prev=v.shown;v.shown=v.i;B.c=new Chess(v.fens[v.i]);const m=v.moves[v.i];B.last=m?{from:m.from,to:m.to}:null;B.arrows=[];B.badge=null;
  B.anim=prev===v.i-1?mkAnim(m):prev===v.i+1?mkAnim(v.moves[v.i+1],true):null;
  const nx=v.moves[v.i+1];if(nx)B.arrows=[[nx.from,nx.to,'s',10]];render();
  pathSync();
  const pb=$('#pvbar');pb.hidden=false;
  pb.innerHTML=`<span>${esc(v.label)} · étape ${v.i}/${v.fens.length-1}${m?' : <b>'+esc(fr(m.san))+'</b>':''}</span><button data-pv="-1" aria-label="Étape précédente">◀</button><button data-pv="1" aria-label="Étape suivante">▶</button><button data-pv="x">Revenir à la partie</button>`;
}
function pathSync(){const v=B.pv;document.querySelectorAll('.steps li').forEach(li=>{const n=+li.dataset.s;li.classList.toggle('cur',!!v&&n===v.i);li.classList.toggle('done',!!v&&n<v.i)});const pg=document.querySelector('.path .prog i');if(pg)pg.style.width=v?(v.i/(v.fens.length-1)*100)+'%':'0';const pp=document.querySelector('[data-mp=toggle]');if(pp)pp.textContent=pvT?'Pause':(v?'Reprendre':'Lecture')}
function pvExit(){clearInterval(pvT);pvT=null;if(!B.preview)return;const p=B.preview;B.preview=null;B.pv=null;B.c=p.c;B.last=p.last;B.arrows=p.arrows;B.badge=p.badge;$('#pvbar').hidden=true;render();pathSync();
  if(G&&B.c===G.c&&!G.c.game_over()&&G.c.turn()!==G.human&&!G.thinking)aiMove()}
$('#pvbar').addEventListener('click',e=>{const b=e.target.closest('[data-pv]');if(!b||!B.pv)return;const a=b.dataset.pv;if(a==='x')return pvExit();B.pv.i=Math.max(0,Math.min(B.pv.fens.length-1,B.pv.i+ +a));sound(false);pvShow()});

/* ---------- analyse ---------- */
let pvT=null;
const A={on:pref('ana',true),arrowOn:pref('arrow',true),locked:false,gen:0,fen:null,lines:[],depth:0,arrow:null,score:null,
  update(){this.fen=B.c.fen();this.lines=[];this.depth=0;this.arrow=null;this.run()},
  refresh(){this.update()},
  run(){
    const fen=this.fen;const g=++this.gen;this.paint();
    if(!this.on||this.locked||B.preview||!fen)return;
    const c=new Chess(fen);if(c.game_over()){this.paint();return}
    if(SF.ready){if(G&&G.busy)return;
      sfRun(fen,{stream:true,depth:20,mpv:3},(lines,d)=>{if(g!==this.gen)return;this.lines=lines;this.depth=d;if(!this.pt)this.pt=setTimeout(()=>{this.pt=null;if(g===this.gen)this.paint()},400)});}
    else if(SF.failed){setTimeout(()=>{if(g!==this.gen)return;const r=jsBest(new Chess(fen),3,0);if(!r)return;const s=turnOf(fen)==='w'?1:-1;const sc=r.score;this.lines=[{depth:3,cp:Math.abs(sc)>MATE/2?null:sc,mate:Math.abs(sc)>MATE/2?Math.sign(sc)*Math.ceil((MATE-Math.abs(sc))/2):null,pv:[r.move.from+r.move.to+(r.move.promotion||'')]}];this.depth=3;this.paint()},50)}
  },
  paint(){paintAna()}
};
function pvSan(fen,ucis,max=12){const c=new Chess(fen);const out=[];for(const u of ucis.slice(0,max)){const m=c.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]});if(!m)break;out.push({m,fen:c.fen(),ply:c.history().length})}return out}
function pvText(fen,ucis,max=10){
  const c0=new Chess(fen);let n=+fen.split(' ')[5];let wt=turnOf(fen)==='w';const out=[];
  pvSan(fen,ucis,max).forEach((x,i)=>{if(wt)out.push(`<em>${n}.</em>${esc(fr(x.m.san))}`);else out.push((i===0?`<em>${n}…</em>`:'')+esc(fr(x.m.san)));if(!wt)n++;wt=!wt});
  return out.join(' ');
}
const COLN={w:'blanc',b:'noir'};
function subj(m){const f=['q','r'].includes(m.piece);return ART[m.piece][0].toUpperCase()+ART[m.piece].slice(1)+' '+(f?{w:'blanche',b:'noire'}[m.color]:COLN[m.color])}
function explain(before,m,after,attacker,mateMode){
  let t;
  if(m.flags.includes('k')||m.flags.includes('q'))t='Le roi '+COLN[m.color]+' roque côté '+(m.flags.includes('k')?'roi':'dame');
  else if(m.captured)t=`${subj(m)} prend ${ART[m.captured]} en ${m.to}`;
  else t=`${subj(m)} va en ${m.to}`;
  if(m.promotion)t+=' et se transforme en '+NAME[m.promotion];
  const fem=['q','r'].includes(m.piece);
  if(attacker&&!m.captured&&m.piece!=='k'){const att=after.moves({verbose:true}).some(x=>x.to===m.to&&x.captured);if(att&&m.piece!=='p')t+=fem?' : elle se sacrifie':' : il se sacrifie'}
  if(after.in_checkmate())t+='. Échec et mat : le roi n\'a plus aucune case libre et rien ne peut s\'interposer.';
  else if(after.in_check()){const n=after.moves().length;t+=`, échec !${n===1?' Une seule réponse possible.':''}`}
  else t+='.';
  if(!attacker){const n=before.moves().length;t+=n===1?' C\'était le seul coup légal.':' C\'est la meilleure défense.'}
  else if(!m.captured&&!after.in_check()&&!after.in_checkmate())t+=mateMode?' Coup calme : il prépare le mat suivant.':'';
  return t;
}
function paintAna(){
  const box=$('#anacard');const fen=A.fen||B.c.fen();
  const head=`<div class="ahead"><div class="score" id="ascore">${A.on&&!A.locked&&A.lines[0]?fmt(toWhite(A.lines[0],fen)):'—'}</div><div class="meta">${A.on?(A.locked?'Analyse masquée pendant l\'exercice':SF.ready?`Stockfish 10 · profondeur ${A.depth||'…'}`:SF.failed?'Moteur simplifié':'Chargement du moteur…'):'Analyse désactivée'}</div>
    <label class="sw"><input type="checkbox" id="anaOn" ${A.on?'checked':''}>Analyse</label></div>`;
  let body='';
  if(!A.on)body='<p class="muted" style="margin:0">Active l\'analyse pour voir les meilleurs coups et le chemin vers le mat.</p>';
  else if(A.locked)body='<p class="muted" style="margin:0">Cherche d\'abord par toi-même. L\'analyse s\'affiche quand l\'exercice est réussi ou que tu demandes la solution.</p>';
  else if(new Chess(fen).game_over()){const c=new Chess(fen);body=`<p style="margin:0"><b>${c.in_checkmate()?'Échec et mat.':'Partie terminée.'}</b></p>`}
  else if(!A.lines.length)body='<p class="muted" style="margin:0">Calcul en cours…</p>';
  else{
    const l0=A.lines[0];
    body=`<div class="lines">${A.lines.filter(Boolean).map((l,i)=>{const sc=toWhite(l,fen);const v=cpOf(sc);return `<button class="ln" data-line="${i}"><span class="ev ${v>=0?'w':'b'}">${fmt(sc)}</span><span class="pv">${pvText(fen,l.pv,10)}</span></button>`}).join('')}</div>
    <label class="sw"><input type="checkbox" id="arrOn" ${A.arrowOn?'checked':''}>Flèche du meilleur coup sur l'échiquier</label>`;
    body+=matePath(fen,l0);
  }
  const html=head+body;if(html!==A.lastHtml){A.lastHtml=html;box.innerHTML=html;pathSync()}
  // flèche + barre
  A.arrow=null;
  if(A.on&&!A.locked&&A.lines[0]&&A.arrowOn&&!location.hash.startsWith('#revue-')){const u=A.lines[0].pv[0];if(u)A.arrow=[[u.slice(0,2),u.slice(2,4),'b']]}
  drawArrows();
  const eb=$('#ebar');
  if(A.on&&!A.locked&&A.lines[0]){eb.hidden=false;const sc=toWhite(A.lines[0],fen);const pct=winp(Math.max(-1500,Math.min(1500,cpOf(sc))));eb.querySelector('i').style.height=(B.orient==='w'?pct:100-pct)+'%';
    const lbl=fmt(sc).replace('+','');const wAdv=cpOf(sc)>=0;eb.querySelector('.t').textContent=(B.orient==='w')!==wAdv?lbl:'';eb.querySelector('.bt').textContent=(B.orient==='w')===wAdv?lbl:''}
  else{eb.hidden=false;eb.querySelector('i').style.height='50%';eb.querySelector('.t').textContent='';eb.querySelector('.bt').textContent=''}
}
function matePath(fen,l){
  const tw=turnOf(fen);const side=tw==='w'?'Blancs':'Noirs',other=tw==='w'?'Noirs':'Blancs';
  const steps=pvSan(fen,l.pv,l.mate!=null?Math.abs(l.mate)*2:8);
  let c=new Chess(fen);let n0=+fen.split(' ')[5];
  const li=steps.map((x,i)=>{const before=new Chess(c.fen());c.move(x.m.san);const me=i%2===0;const col=x.m.color;
    const num=col==='w'?`${n0+Math.floor((i+(tw==='b'?1:0))/2)}.`:`${n0+Math.floor((i+(tw==='b'?1:0))/2)-(tw==='b'?1:0)+(tw==='b'?0:0)}…`;
    return `<li data-s="${i+1}"><span class="n ${col}">${GL[x.m.piece]}</span><span class="tx"><b>${esc(fr(x.m.san))}</b><small>${esc(explain(before,x.m,c,me?(l.mate==null||l.mate>0):(l.mate<0),l.mate!=null))}</small></span></li>`}).join('');
  const ctl=`<div class="prog"><i></i></div><div class="pctl"><button data-mp="prev" aria-label="Étape précédente">◀</button><button class="pri" data-mp="toggle">Lecture</button><button data-mp="next" aria-label="Étape suivante">▶</button><button data-mp="exit">Revenir à la partie</button></div>`;
  if(l.mate!=null&&l.mate>0){const n=l.mate;
    return `<div class="path"><div class="ph"><span class="big">#${n}</span><div><h3>Mat en ${n} pour les ${side}</h3><p>Le chemin le plus court trouvé par Stockfish. Clique sur une étape pour la voir sur l'échiquier, ou lance la lecture.</p></div></div>${ctl}<ol class="steps">${li}</ol></div>`}
  if(l.mate!=null&&l.mate<0){const n=-l.mate;
    return `<div class="path danger"><div class="ph"><span class="big">#${n}</span><div><h3>Les ${other} ont un mat en ${n}</h3><p>Quoi que jouent les ${side}, le mat ne peut plus être évité. Voici la meilleure résistance.</p></div></div>${ctl}<ol class="steps">${li}</ol></div>`}
  const sc=toWhite(l,fen);const adv=Math.abs(sc.cp)<60?'La position est équilibrée.':(cpOf(sc)>0?'Les Blancs':'Les Noirs')+' sont mieux ('+fmt(sc)+').';
  return `<div class="path"><div class="ph"><span class="big">${fmt(sc)}</span><div><h3>Meilleur plan</h3><p>Pas de mat forcé à la profondeur ${l.depth}. ${esc(adv)}</p></div></div>${ctl}<ol class="steps">${li}</ol><div class="row" style="margin-top:8px"><button data-mp="deep">Chercher un mat plus loin (10 s)</button></div></div>`;
}
$('#anacard').addEventListener('click',async e=>{
  const ln=e.target.closest('[data-line]');if(ln){const l=A.lines[+ln.dataset.line];if(l)previewLine(A.fen,l.pv,1,'Ligne '+(+ln.dataset.line+1));return}
  const l0=A.lines[0];const lab=l0&&l0.mate?'Chemin vers le mat':'Meilleur plan';const pvs=l0?l0.pv.slice(0,l0.mate?Math.abs(l0.mate)*2:8):[];
  const st=e.target.closest('.steps li');if(st&&l0){clearInterval(pvT);pvT=null;if(B.pv&&B.pv.label===lab){B.pv.i=+st.dataset.s;pvShow()}else previewLine(A.fen,pvs,+st.dataset.s,lab);pathSync();return}
  const mp=e.target.closest('[data-mp]');if(!mp||!l0)return;const k=mp.dataset.mp;
  if(k==='toggle'){if(pvT){clearInterval(pvT);pvT=null;pathSync()}else{if(!B.pv||B.pv.label!==lab||B.pv.i>=B.pv.fens.length-1)previewLine(A.fen,pvs,0,lab);autoPv()}}
  if(k==='next'||k==='prev'){clearInterval(pvT);pvT=null;if(!B.pv||B.pv.label!==lab)previewLine(A.fen,pvs,k==='next'?1:0,lab);else{B.pv.i=Math.max(0,Math.min(B.pv.fens.length-1,B.pv.i+(k==='next'?1:-1)));sound(false);pvShow()}pathSync()}
  if(k==='exit')pvExit();
  if(mp.dataset.mp==='deep'&&SF.ready){mp.disabled=true;mp.textContent='Recherche en cours…';const fen=A.fen;const g=A.gen;
    sfStopStream();const r=await sfRun(fen,{movetime:10000,mpv:1},(lines,d)=>{if(g!==A.gen)return;A.lines=[lines[0],...A.lines.slice(1)];A.depth=d;});
    if(g===A.gen&&r&&r.lines[0]){A.lines=[r.lines[0]];A.depth=r.depth;paintAna();if(r.lines[0].mate==null)msg('Toujours pas de mat forcé : il faut d\'abord améliorer la position en suivant le meilleur plan.','info')}}
});
$('#anacard').addEventListener('change',e=>{
  if(e.target.id==='anaOn'){A.on=e.target.checked;setPref('ana',A.on);if(!A.on)sfStopStream();A.update()}
  if(e.target.id==='arrOn'){A.arrowOn=e.target.checked;setPref('arrow',A.arrowOn);paintAna()}
});
function autoPv(){clearInterval(pvT);pvT=setInterval(()=>{if(!B.pv||B.pv.i>=B.pv.fens.length-1){clearInterval(pvT);pvT=null;pathSync();return}B.pv.i++;sound(false);pvShow()},MS.pv);pathSync()}

/* ---------- panneau, messages ---------- */
const panel=()=>$('#panel');
function msg(t,k='info'){const m=$('#msg');m.className='msg bsize '+k;m.innerHTML=t;m.hidden=!t}
function ctrls(h){$('#ctrls').innerHTML=h}
function moveList(sans,cur,blackFirst,qual){
  let h='<ol class="mv">';const s0=blackFirst?1:0;
  sans.forEach((x,k)=>{const p=s0+k;if(p%2===0||k===0){if(k>0)h+='</li>';h+=`<li><span class="no">${Math.floor(p/2)+1}.</span>`;if(p%2===1)h+='<span class="m e">…</span>'}
    const q=qual&&qual[k];h+=`<span class="m${k===cur-1?' cur':''}" data-i="${k+1}">${q?`<i class="q" style="background:${q.col}" title="${esc(q.n)}">${q.t}</i>`:''}${esc(fr(x))}</span>`});
  return h+(sans.length?'</li>':'')+'</ol>';
}
function setHead(k,t,sub){$('#ptitle').innerHTML=`<p class="k">${esc(k)}</p><h2>${esc(t)}</h2>${sub?`<p class="sub">${esc(sub)}</p>`:''}`}
function toBoard(){if(innerWidth<960)$('.stage').scrollIntoView({block:'start'})}

/* ---------- lignes ---------- */
let L=null,autoT=null;
function lineGo(i){if(!L)return;B.caps=L.fen0===START;const old=L.idx;L.idx=Math.max(0,Math.min(L.moves.length,i));B.c=new Chess(L.fen0);let last=null,lm=null;for(let k=0;k<L.idx;k++){lm=B.c.move(L.moves[k]);last={from:lm.from,to:lm.to}}
  let nx=null;if(L.idx<L.moves.length){nx=new Chess(B.c.fen()).move(L.moves[L.idx])}
  B.anim=L.idx===old+1?mkAnim(lm):L.idx===old-1?mkAnim(nx,true):null;L.lm=lm;
  B.last=last;B.sel=null;B.badge=L.badge?L.badge(L.idx,lm):null;B.arrows=(L.arrows&&L.arrows[L.idx])||[];render();A.update();L.onStep&&L.onStep()}
function noteCard(txt,empty){
  if(!L||L.idx===0)return `<div class="cm empty">${empty}</div>`;
  const m=L.lm;const n=Math.floor((L.idx-1+(turnOf(L.fen0)==='b'?1:0))/2)+(+L.fen0.split(' ')[5]);
  return `<div class="cm"><span class="pt ${m.color}">${GL[m.piece]}</span><div><small>Coup ${n}, ${m.color==='w'?'Blancs':'Noirs'} · ${L.idx} sur ${L.moves.length}</small><b>${esc(fr(m.san))}</b>${txt?`<p>${esc(txt)}</p>`:''}</div></div>`;
}
function timeline(notes){if(!L)return '';return `<div class="tl" role="group" aria-label="Avancement">${L.moves.map((m,i)=>`<button data-tl="${i+1}" class="${i+1===L.idx?'cur':i+1<L.idx?'past':''}${notes&&notes[i]?' key':''}" aria-label="Coup ${i+1}${notes&&notes[i]?', commenté':''}"></button>`).join('')}</div>`}
function lineCtrls(extra=''){ctrls(`<button data-a="first" aria-label="Début">⏮</button><button data-a="prev" aria-label="Précédent">◀</button><button data-a="next" class="pri" aria-label="Suivant">▶</button><button data-a="last" aria-label="Fin">⏭</button><button data-a="auto">Lecture auto</button><button data-a="flip" aria-label="Retourner l'échiquier">⇅</button><button data-a="toana">Analyser ici</button>${extra}`)}
function stopAuto(){clearInterval(autoT);autoT=null;const b=document.querySelector('[data-a=auto]');if(b)b.textContent='Lecture auto'}

/* ---------- COURS ---------- */
function viewCours(id){
  const les=id&&byId(LESSONS,id);B.names=null;
  if(!les){
    setHead('Cours','Apprendre les bases',"Théorie courte, exemple animé, puis un exercice. Chaque leçon se coche quand tu réussis son exercice.");
    const cats=[...new Set(LESSONS.map(l=>l.k))];
    panel().innerHTML=cats.map(k=>`<h3 class="grp">${esc(k)}</h3><div class="list">${LESSONS.filter(l=>l.k===k).map(l=>`<button class="item" data-go="cours-${l.id}"><span>${esc(l.t)}</span>${P.solved['L:'+l.id]?'<em class="ok">✓</em>':'<em>›</em>'}</button>`).join('')}</div>`).join('');
    setPos(new Chess().fen());B.canMove=()=>false;ctrls('');return;
  }
  setHead(les.k,les.t);const demo=les.demo;
  L={fen0:resolveFen(demo.fen),moves:demo.steps.map(s=>s[0]),idx:0,arrows:{},onStep:()=>{
    const st=demo.steps[L.idx-1];$('#note').innerHTML=noteCard(st&&st[1],'Clique sur ▶ (ou flèche droite) pour dérouler l\'exemple coup par coup.')+timeline(demo.steps.map(x=>x[1]));
    $('#mvs').innerHTML=moveList(L.moves,L.idx,turnOf(L.fen0)==='b')}};
  demo.steps.forEach((s,i)=>{if(s[2])L.arrows[i+1]=s[2].map(a=>[a[0],a[1],'g'])});
  B.orient='w';
  const ex=les.quiz?`<button class="btn pri" data-act="quiz">À toi : l'exercice</button>`:les.practice?`<button class="btn pri" data-act="practice">À toi : mate l'ordinateur</button>`:'';
  panel().innerHTML=`<button class="back" data-go="cours">‹ Toutes les leçons</button><div class="theory">${les.txt.map(t=>`<p>${esc(t)}</p>`).join('')}</div>
    ${demo.steps.length?'<h3 class="grp">Exemple</h3><div id="note" class="note"></div><div id="mvs"></div>':''}<div class="row">${ex}</div>`;
  B.canMove=()=>false;
  if(demo.steps.length){lineCtrls();lineGo(0)}else{setPos(L.fen0);ctrls('<button data-a="flip">⇅</button><button data-a="toana">Analyser ici</button>')}
  panel().onclick=e=>{const a=e.target.closest('[data-act]');if(!a)return;
    if(a.dataset.act==='quiz'){toBoard();startPuzzle({id:'L:'+les.id,fen:les.quiz.fen,sol:les.quiz.sol,alt:les.quiz.alt,goal:les.quiz.goal})}
    if(a.dataset.act==='practice')startPractice(les)};
}

/* ---------- EXERCICES ---------- */
let Z=null,solT=null;
function startPuzzle(p){
  stopAuto();L=null;pvExit();
  const fen=resolveFen(p.fen);Z={...p,fen,step:0,errors:0,done:false};
  A.locked=true;B.orient=turnOf(fen);B.names=null;setPos(fen);
  const n=Math.ceil(p.sol.length/2);const mate=p.sol[p.sol.length-1].endsWith('#');
  $('#puzhead').hidden=false;$('#puzhead').innerHTML=`<span class="tag ${turnOf(fen)}">${turnOf(fen)==='w'?'Les Blancs':'Les Noirs'} jouent</span><span class="tag">${mate?'Mat en '+n:'Gain de matériel'}</span>`;
  msg(esc(p.goal||(mate?`Trouve le mat en ${n} coup${n>1?'s':''}.`:'Trouve la meilleure suite.')),'info');
  ctrls(`<button data-a="hint">Indice</button><button data-a="sol">Solution</button><button data-a="retry">Recommencer</button><button data-a="flip" aria-label="Retourner">⇅</button>${p.next?'<button data-a="pnext" class="pri">Exercice suivant</button>':''}`);
  B.canMove=()=>!Z.done&&B.c.turn()===turnOf(Z.fen);
  B.onMove=m=>{
    const exp=Z.sol[Z.step];const okAlt=Z.step===0&&Z.alt&&Z.alt.includes(m.san);
    const probe=new Chess(B.c.fen());probe.move(m.san);const mates=probe.in_checkmate();
    if(m.san===exp||okAlt||mates){play(m);flashSq(m.to,'good');Z.step++;
      if(mates||Z.step>=Z.sol.length)return puzzleWin();
      msg('Bien joué. Continue…','ok');setTimeout(()=>{play(Z.sol[Z.step]);Z.step++;if(Z.step>=Z.sol.length)puzzleWin()},MS.reply);
    } else {Z.errors++;shake();flashSq(m.to,'bad');msg(Z.errors>1?'Toujours pas. L\'indice montre la pièce à jouer.':'Ce n\'est pas le bon coup. Cherche d\'abord les échecs, puis les prises, puis les menaces.','err');P.streak=0;save();updStats()}
  };
}
function puzzleWin(){Z.done=true;const first=!P.solved[Z.id];P.solved[Z.id]=true;if(Z.errors===0){P.streak++;P.best=Math.max(P.best,P.streak)}save();updStats();
  msg(`<b>${B.c.in_checkmate()?'Échec et mat !':'Réussi !'}</b> ${Z.errors?'':'Du premier coup. '}${first?'Exercice ajouté à ta progression.':''}`,'ok');A.locked=false;A.update();confetti();Z.onWin&&Z.onWin()}
function puzzleHint(){if(!Z||Z.done)return;const c=new Chess(B.c.fen());const m=c.move(Z.sol[Z.step]);if(!m)return;Z.errors++;B.arrows=[[m.from,m.to,'h']];flashSq(m.from,'hint');msg(`Regarde ${ART[m.piece]} en <b>${m.from}</b>.`,'info')}
function puzzleSol(){if(!Z)return;let i=0;Z.done=true;setPos(Z.fen);clearInterval(solT);
  solT=setInterval(()=>{if(i>=Z.sol.length){clearInterval(solT);A.locked=false;A.update();msg('Solution : '+Z.sol.map(fr).join(' '),'info');return}play(Z.sol[i]);i++},MS.sol)}
const LVL=['','Facile','Moyen','Difficile'];
function viewMats(id){
  const all=[...CONSTRUCTS.map(k=>'C:'+k.id),...MATES.map(m=>'M:'+m.id)];
  const done=all.filter(x=>P.solved[x]).length;
  setHead('Mats',`Motifs de mat, ${done} sur ${all.length}`,"Les mats d'ouverture et de milieu de partie se construisent depuis le premier coup, pour reconnaître la variante et le motif. Les motifs de finale partent directement de la position.");
  const k=byId(CONSTRUCTS,id);
  const list=`<h3 class="grp">Ouverture et milieu de partie, construits du premier coup</h3><div class="list">${CONSTRUCTS.map(x=>`<button class="item${x.id===id?' on':''}" data-go="mats-${x.id}"><span>${esc(x.name)}<small>${esc(x.open)} · ${LVL[x.lvl]}</small></span>${P.solved['C:'+x.id]?'<em class="ok">✓</em>':'<em>›</em>'}</button>`).join('')}</div>
    <h3 class="grp">Motifs et finales, depuis la position</h3><div class="list">${MATES.map(x=>`<button class="item${x.id===id?' on':''}" data-go="mats-${x.id}"><span>${esc(x.name)}<small>${LVL[x.lvl]}</small></span>${P.solved['M:'+x.id]?'<em class="ok">✓</em>':'<em>›</em>'}</button>`).join('')}</div>`;
  if(k)return viewConstruct(k,list,done,all.length);
  const m=byId(MATES,id)||null;
  if(!m){const first=CONSTRUCTS[0];panel().innerHTML=`<div class="bar"><i style="width:${done/all.length*100}%"></i></div>`+list;B.orient='w';setPos(START);B.canMove=()=>false;ctrls('');msg('Choisis un mat. Commence par « Mat du sot » si tu débutes.','info');return}
  const i=MATES.indexOf(m);
  panel().innerHTML=`<div class="desc"><h3>${esc(m.name)}</h3><p>${esc(m.desc)}</p></div>`+list;
  startPuzzle({id:'M:'+m.id,fen:m.fen,sol:m.sol,next:MATES[i+1]?'mats-'+MATES[i+1].id:null});
  Z.onWin=()=>{const it=panel().querySelector(`[data-go="mats-${m.id}"] em`);if(it){it.textContent='✓';it.className='ok'}};
}
function viewConstruct(k,list){
  const pre=conPre(k),notes=conNotes(k)||{};const i=CONSTRUCTS.indexOf(k);
  const fenEnd=resolveFen('CON:'+k.id);const side=turnOf(fenEnd);const n=Math.ceil(k.sol.length/2);
  B.orient=side;B.names=null;
  panel().innerHTML=`<div class="desc"><h3>${esc(k.name)}</h3><p class="muted" style="margin:0 0 6px;font-weight:700">${esc(k.open)} · ${LVL[k.lvl]} · mat en ${n} pour les ${side==='w'?'Blancs':'Noirs'}</p><p>${esc(k.desc)}</p></div>
   <ol class="phases"><li class="on" id="ph1"><b>Construction</b><span>${pre.length} demi-coups</span></li><li id="ph2"><b>À toi</b><span>Trouve le mat</span></li><li id="ph3"><b>Reconnaître</b><span>Les signes</span></li></ol>
   <div id="note" class="note"></div><div id="mvs" class="scrollmv"></div>
   <div class="row" id="conact"><button class="pri" data-act="go">À toi : trouve le mat</button><button data-act="skip">Aller à la position critique</button></div>
   <div class="recog" id="recog"><h3 class="grp">Comment le reconnaître</h3><ul>${k.recog.map(r=>`<li>${esc(r)}</li>`).join('')}</ul></div>`+list;
  L={fen0:START,moves:pre,idx:0,onStep:()=>{const nt=notes[L.idx-1];
    $('#note').innerHTML=noteCard(nt,`Regarde la partie se construire : ▶ coup par coup, ou Lecture auto. ${pre.length} demi-coups jusqu'à la position critique.`)+timeline(pre.map((x,j)=>notes[j]));
    $('#mvs').innerHTML=moveList(pre,L.idx);
    if(L.idx===pre.length)msg(`<b>Position critique.</b> Les ${side==='w'?'Blancs':'Noirs'} ont un mat en ${n}. Clique sur « À toi : trouve le mat ».`,'info');else msg('','info')}};
  lineCtrls();lineGo(0);B.canMove=()=>false;
  const go=()=>{stopAuto();toBoard();$('#ph1').className='done';$('#ph2').className='on';$('#conact').hidden=true;
    startPuzzle({id:'C:'+k.id,fen:fenEnd,sol:k.sol,next:CONSTRUCTS[i+1]?'mats-'+CONSTRUCTS[i+1].id:'mats-'+MATES[0].id,keepPanel:true});
    Z.onWin=()=>{$('#ph2').className='done';$('#ph3').className='on';$('#recog').classList.add('show');
      const it=panel().querySelector(`[data-go="mats-${k.id}"] em`);if(it){it.textContent='✓';it.className='ok'}
      const r=$('#conact');r.hidden=false;r.innerHTML='<button class="pri" data-act="replay">Revoir toute la partie</button>'}};
  panel().onclick=e=>{const a=e.target.closest('[data-act]');if(!a)return;const v=a.dataset.act;
    if(v==='go')go();
    if(v==='skip'){stopAuto();lineGo(pre.length)}
    if(v==='replay'){const full=[...pre,...k.sol];const nn=Object.assign({},notes);L={fen0:START,moves:full,idx:0,onStep:()=>{$('#note').innerHTML=noteCard(nn[L.idx-1]||(L.idx>pre.length?'Solution':''),'Revois toute la partie, du premier coup au mat.')+timeline(full.map((x,j)=>nn[j]||(j>=pre.length?'s':'')));$('#mvs').innerHTML=moveList(full,L.idx)}};
      Z=null;$('#puzhead').hidden=true;B.canMove=()=>false;lineCtrls();lineGo(0);msg('','info')}};
}
const RUN=[...CONSTRUCTS.map(k=>({id:'C:'+k.id,fen:'CON:'+k.id,sol:k.sol,lvl:k.lvl+0.5,name:k.name})),...MATES.map(m=>({id:'M:'+m.id,fen:m.fen,sol:m.sol,lvl:m.lvl,name:m.name})),...LESSONS.filter(l=>l.quiz).map(l=>({id:'L:'+l.id,fen:l.quiz.fen,sol:l.quiz.sol,alt:l.quiz.alt,goal:l.quiz.goal,lvl:2,name:l.t}))].sort((a,b)=>a.lvl-b.lvl);
let runI=0;
function viewEx(){
  setHead('Exercices','Série d\'entraînement',"Tous les exercices, du plus simple au plus dur. Réussis du premier coup pour faire grimper ta série.");
  const solved=RUN.filter(r=>P.solved[r.id]).length;
  panel().innerHTML=`<div class="stats"><div><b id="stStreak">${P.streak}</b><span>série en cours</span></div><div><b id="stBest">${P.best}</b><span>meilleure série</span></div><div><b>${solved}/${RUN.length}</b><span>résolus</span></div></div>
  <div class="bar"><i style="width:${solved/RUN.length*100}%"></i></div><p class="muted">Exercice <b>${runI+1}</b> sur ${RUN.length} : ${esc(RUN[runI].name)}</p>
  <div class="row"><button data-act="rand">Exercice au hasard</button><button data-act="unsolved">Prochain non résolu</button></div>`;
  panel().onclick=e=>{const a=e.target.closest('[data-act]');if(!a)return;if(a.dataset.act==='rand')runI=Math.floor(Math.random()*RUN.length);
    if(a.dataset.act==='unsolved'){const k=RUN.findIndex((r,i)=>i>runI&&!P.solved[r.id]);const k2=k<0?RUN.findIndex(r=>!P.solved[r.id]):k;if(k2>=0)runI=k2}viewEx()};
  startPuzzle({...RUN[runI],next:'ex-next'});
}
function updStats(){const a=$('#stStreak'),b=$('#stBest');if(a)a.textContent=P.streak;if(b)b.textContent=P.best;$('#hstreak').textContent=P.streak;$('#hsolved').textContent=Object.keys(P.solved).length;$('#hstreak2').textContent=P.streak;$('#hsolved2').textContent=Object.keys(P.solved).length}

/* ---------- OUVERTURES ---------- */
let ocat='all';
function viewOpen(id){
  const o=byId(OPENINGS,id);B.names=null;
  if(!o){const n=OPENINGS.filter(x=>P.lines[x.id]).length;
    setHead('Ouvertures',`Ouvertures et gambits, ${n} sur ${OPENINGS.length} maîtrisées`,"Chaque ligne avec son idée, ses plans et des commentaires coup par coup. Entraîne-toi ensuite à la rejouer de mémoire.");
    panel().innerHTML=`<div class="chips">${OCATS.map(([k,t])=>`<button class="chip${k===ocat?' on':''}" data-cat="${k}">${esc(t)}</button>`).join('')}</div>
    <div class="list">${OPENINGS.filter(x=>ocat==='all'||x.cat===ocat).map(x=>`<button class="item" data-go="ouvertures-${x.id}"><span>${esc(x.name)}<small>${esc(fr(x.moves.split(' ').slice(0,6).join(' ')))}…</small></span>${P.lines[x.id]?'<em class="ok">✓</em>':`<em>${esc(x.eco)}</em>`}</button>`).join('')}</div>`;
    panel().onclick=e=>{const c=e.target.closest('[data-cat]');if(c){ocat=c.dataset.cat;viewOpen()}};
    B.orient='w';setPos(new Chess().fen());B.canMove=()=>false;ctrls('');return}
  setHead(OCATS.find(c=>c[0]===o.cat)[1]+', '+o.eco,o.name);
  const moves=o.moves.split(' ');B.orient=o.side;
  panel().innerHTML=`<button class="back" data-go="ouvertures">‹ Toutes les ouvertures</button><p class="lead">${esc(o.idea)}</p><ul class="plans">${o.plans.map(p=>`<li>${esc(p)}</li>`).join('')}</ul>
   <div id="note" class="note"></div><div id="mvs"></div>
   <div class="row"><button class="pri" data-act="train">S'entraîner avec les ${o.side==='w'?'Blancs':'Noirs'}</button><button data-act="other">Avec les ${o.side==='w'?'Noirs':'Blancs'}</button><button data-act="free">Continuer contre Stockfish</button></div>`;
  L={fen0:new Chess().fen(),moves,idx:0,onStep:()=>{const n=o.notes[L.idx-1];$('#note').innerHTML=noteCard(n,'Avance coup par coup avec ▶ ou les flèches du clavier. Les points dorés marquent les coups commentés.')+timeline(moves.map((x,i)=>o.notes[i]));$('#mvs').innerHTML=moveList(moves,L.idx)}};
  lineCtrls();lineGo(0);B.canMove=()=>false;
  panel().onclick=e=>{const a=e.target.closest('[data-act]');if(!a)return;
    if(a.dataset.act==='train')trainLine(moves,o.side,()=>{P.lines[o.id]=true;save()},o.notes);
    if(a.dataset.act==='other')trainLine(moves,o.side==='w'?'b':'w',null,o.notes);
    if(a.dataset.act==='free'){const c=new Chess();moves.forEach(m=>c.move(m));startGame({fen:c.fen(),human:o.side})}};
}
function trainLine(moves,side,onDone,notes){
  stopAuto();toBoard();A.locked=true;
  L={fen0:new Chess().fen(),moves,idx:0,train:true,errors:0,args:[moves,side,onDone,notes]};
  B.orient=side;setPos(L.fen0);
  msg(`Rejoue la ligne avec les <b>${side==='w'?'Blancs':'Noirs'}</b>. L'ordinateur joue l'autre camp.`,'info');
  ctrls(`<button data-a="thint">Indice</button><button data-a="trestart">Recommencer</button><button data-a="flip" aria-label="Retourner">⇅</button>`);
  const upd=()=>{const m=$('#mvs');if(m)m.innerHTML=moveList(moves.slice(0,L.idx),L.idx);const n=notes&&notes[L.idx-1];const nt=$('#note');if(nt)nt.innerHTML=n?`<b>${esc(fr(moves[L.idx-1]))}</b> ${esc(n)}`:'';
    if(L.idx>=moves.length){B.canMove=()=>false;A.locked=false;A.update();msg(`<b>Ligne complète !</b> ${L.errors?L.errors+' erreur(s). Recommence pour la faire sans faute.':'Sans aucune erreur.'}`,'ok');if(!L.errors&&onDone){onDone();confetti()}}};
  const auto=()=>{if(L.idx<moves.length&&B.c.turn()!==side){setTimeout(()=>{if(!L||!L.train)return;play(moves[L.idx]);L.idx++;upd();auto()},MS.train)}else upd()};
  B.canMove=()=>L.idx<moves.length&&B.c.turn()===side;
  B.onMove=m=>{if(m.san===moves[L.idx]){play(m);flashSq(m.to,'good');L.idx++;msg('Correct.','ok');auto()}else{L.errors++;shake();flashSq(m.to,'bad');msg(`${esc(fr(m.san))} n'est pas le coup de la ligne.${L.errors>2?' Utilise l\'indice.':''}`,'err')}};
  auto();
}

/* ---------- PARTIES ---------- */
function viewParties(id){
  const g=byId(GAMES,id);
  if(!g){B.names=null;setHead('Parties célèbres','Rejouer les chefs-d\'œuvre',"Des parties réelles commentées. Rejoue-les, analyse-les avec Stockfish ou devine les coups du vainqueur.");
    panel().innerHTML=`<div class="list">${GAMES.map(x=>`<button class="item" data-go="parties-${x.id}"><span>${esc(x.name)}<small>${esc(x.w)} contre ${esc(x.b)}, ${esc(x.ev)}</small></span>${P.games[x.id]?'<em class="ok">✓</em>':`<em>${esc(x.res)}</em>`}</button>`).join('')}</div>`;
    B.orient='w';setPos(new Chess().fen());B.canMove=()=>false;ctrls('');return}
  setHead(g.ev+', '+g.res,g.name,g.w+' (Blancs) contre '+g.b+' (Noirs)');
  B.names={w:g.w,b:g.b};
  const moves=g.moves.split(' ');const win=g.res==='1-0'?'w':'b';B.orient=win;
  panel().innerHTML=`<button class="back" data-go="parties">‹ Toutes les parties</button><p class="lead">${esc(g.sum)}</p><div id="note" class="note"></div><div id="mvs" class="scrollmv"></div><div class="row"><button class="pri" data-act="guess">Deviner les coups du vainqueur</button></div>`;
  L={fen0:new Chess().fen(),moves,idx:0,onStep:()=>{const n=g.notes[L.idx-1];$('#note').innerHTML=noteCard(n,'Lecture auto ou ▶ pour suivre la partie. Les points dorés marquent les moments clés, l\'analyse montre ce que Stockfish aurait joué.')+timeline(moves.map((x,i)=>g.notes[i]));
    $('#mvs').innerHTML=moveList(moves,L.idx);const c=$('#mvs .cur');if(c)c.scrollIntoView({block:'nearest'});if(L.idx===moves.length){P.games[g.id]=true;save()}}};
  lineCtrls();lineGo(0);B.canMove=()=>false;
  panel().onclick=e=>{const a=e.target.closest('[data-act]');if(a&&a.dataset.act==='guess')trainLine(moves,win,()=>{P.games[g.id]=true;save()},g.notes)};
}

/* ---------- ANALYSE LIBRE ---------- */
let F={c:null,startFen:null};
function viewAnalyse(fen){
  B.names=null;if(fen||!F.c){F.c=new Chess(fen||undefined);F.startFen=F.c.fen()}
  setHead('Analyse','Analyse libre',"Joue les coups des deux camps, colle une position ou une partie : Stockfish montre les meilleurs coups et le chemin vers le mat.");
  panel().innerHTML=`<label for="fenIn" class="grp" style="display:block;margin-top:0">Position (FEN) ou partie (PGN)</label><input id="fenIn" class="fen" value="${esc(F.c.fen())}" spellcheck="false"><div class="row"><button data-act="load" class="pri">Charger</button><button data-act="start">Position initiale</button><button data-act="copy">Copier le FEN</button><button data-act="vs">Jouer cette position contre Stockfish</button></div><h3 class="grp">Coups joués</h3><div id="mvs" class="scrollmv"></div>`;
  panel().onclick=e=>{const a=e.target.closest('[data-act]');if(!a)return;const v=a.dataset.act;
    if(v==='load'){const t=$('#fenIn').value.trim();const c=new Chess();let ok=c.load(t);if(!ok){const c2=new Chess();if(c2.load_pgn(t,{sloppy:true})){F.c=c2;ok=true}}else F.c=c;if(ok){F.startFen=F.c.fen();shown();msg('Position chargée.','ok')}else msg('Ce texte n\'est ni un FEN ni un PGN valide. Exemple de FEN : rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1','err')}
    if(v==='start'){F.c=new Chess();shown()}
    if(v==='copy'){navigator.clipboard.writeText(F.c.fen()).then(()=>msg('FEN copié.','ok'),()=>msg('Copie refusée par le navigateur. Sélectionne le champ et copie-le.','info'))}
    if(v==='vs')startGame({fen:F.c.fen(),human:F.c.turn()})};
  const shown=()=>{B.caps=F.startFen===START;B.c=F.c;B.sel=null;B.badge=null;B.arrows=[];render();A.update();const mv=$('#mvs');if(mv)mv.innerHTML=moveList(F.c.history(),F.c.history().length,false);const fi=$('#fenIn');if(fi)fi.value=F.c.fen()};
  B.canMove=()=>!F.c.game_over();B.onMove=m=>{play(m);shown()};
  ctrls(`<button data-a="fundo">Reculer d'un coup</button><button data-a="flip" aria-label="Retourner">⇅</button><button data-a="draw" aria-pressed="false">Mode flèches</button><button data-a="fbest" class="pri">Jouer le meilleur coup</button>`);
  F.shown=shown;shown();
}

/* ---------- JOUER ---------- */
let G=null;
const LEVELS=[{n:'Débutant',skill:0,depth:4,js:1,noise:150},{n:'Club',skill:5,depth:8,js:2,noise:40},{n:'Fort',skill:10,depth:12,js:3,noise:0},{n:'Expert',skill:16,movetime:900,js:3,noise:0},{n:'Maître',skill:20,movetime:1600,js:3,noise:0}];
let level=pref('lvl',1);if(level>=LEVELS.length)level=1;
const QUAL={best:{n:'Meilleur coup',t:'★',col:'#5fae34'},exc:{n:'Excellent',t:'!',col:'#8bbf4e'},good:{n:'Bon coup',t:'✓',col:'#97ad6f'},book:{n:'Théorie',t:'♦',col:'#a88865'},inac:{n:'Imprécision',t:'?!',col:'#e8b731'},mist:{n:'Erreur',t:'?',col:'#e58a2c'},blun:{n:'Gaffe',t:'??',col:'#d4483a'},miss:{n:'Mat manqué',t:'✕',col:'#c0392b'}};
function viewJouer(){
  setHead('Jouer','Partie contre Stockfish',"Choisis ton niveau et ta couleur. Le coach note chacun de tes coups et te montre le chemin vers le mat dès qu'il existe.");
  panel().innerHTML=`<div class="seg" id="lvl" role="group" aria-label="Niveau">${LEVELS.map((l,i)=>`<button data-l="${i}" class="${i===level?'on':''}">${l.n}</button>`).join('')}</div>
  <div class="row"><button class="pri" data-col="w">Nouvelle partie avec les Blancs</button><button data-col="b">Avec les Noirs</button></div>
  <label class="sw" style="margin-top:8px"><input type="checkbox" id="coachOn" ${pref('coach',true)?'checked':''}>Coach : noter chaque coup</label>
  <div id="coach"></div><div id="opn" class="note"></div><div id="mvs" class="scrollmv"></div><div id="summary"></div>`;
  panel().onclick=e=>{const l=e.target.closest('[data-l]');if(l){level=+l.dataset.l;setPref('lvl',level);panel().querySelectorAll('#lvl button').forEach(b=>b.classList.toggle('on',b===l));B.names=names();players()}
    const c=e.target.closest('[data-col]');if(c)startGame({human:c.dataset.col})};
  panel().onchange=e=>{if(e.target.id==='coachOn')setPref('coach',e.target.checked)};
  if(!G||G.practice)startGame({human:'w',quiet:true});else resumeGame();
}
const names=()=>G?{[G.human]:'Toi',[G.human==='w'?'b':'w']:G.practice?'Ordinateur':'Stockfish, niveau '+LEVELS[level].n}:null;
function startGame(o){
  pvExit();G={pre:[],c:new Chess(o.fen||undefined),human:o.human,practice:o.practice,lid:o.lid,qual:[],evals:{},busy:false,thinking:false};
  G.startTurn=G.c.turn();G.startFen=G.c.fen();
  if(!o.practice&&location.hash!=='#jouer'){history.replaceState(null,'','#jouer');setNav('jouer');viewJouer();return}
  resumeGame();
  if(!o.quiet)msg(o.practice?esc(o.practice):`Nouvelle partie : tu as les <b>${G.human==='w'?'Blancs':'Noirs'}</b>, niveau ${LEVELS[level].n}.`,'info');
}
function resumeGame(){
  A.locked=false;B.caps=G.startFen===START;B.c=G.c;B.orient=G.human;B.sel=null;B.last=G.last||null;B.arrows=[];B.badge=G.badge||null;B.names=names();render();A.update();
  ctrls(`<button data-a="undo">Annuler le coup</button><button data-a="ghint">Indice</button><button data-a="flip" aria-label="Retourner">⇅</button><button data-a="draw" aria-pressed="false">Mode flèches</button><button data-a="save">Sauvegarder et analyser</button><button data-a="pgn">Copier la partie</button><button data-a="resign">Abandonner</button>`);
  B.canMove=()=>!G.c.game_over()&&G.c.turn()===G.human&&!G.thinking&&!G.busy;
  B.onMove=humanMove;gameUpd();
  if(G.c.turn()!==G.human&&!G.c.game_over())setTimeout(aiMove,300);
}
async function evalFen(fen){
  if(G.evals[fen])return G.evals[fen];
  if(A.fen===fen&&A.lines[0]&&A.depth>=13)return G.evals[fen]={line:A.lines[0]};
  const r=await sfRun(fen,{depth:13,mpv:1});if(!r||!r.lines[0])return null;
  return G.evals[fen]={line:r.lines[0]};
}
async function humanMove(m){
  const g=G;const before=g.c.fen();const ply=g.c.history().length;
  play(m);if(g.pre.length){B.view=preBoard();render()}g.last=B.last;gameUpd();
  const coach=pref('coach',true)&&SF.ready&&!g.practice;
  if(coach){
    g.busy=true;sfStopStream();
    try{
      const e0=await evalFen(before);const after=g.c.fen();const e1=g.c.game_over()?null:await evalFen(after);
      if(G!==g)return;
      if(e0){const best=e0.line.pv[0];const s=turnOf(before)==='w'?1:-1;
        const cb=cpOf(toWhite(e0.line,before))*s;
        let ca;if(g.c.in_checkmate())ca=10000;else if(!e1)ca=0;else ca=cpOf(toWhite(e1.line,after))*s;
        const loss=Math.max(0,winp(cb)-winp(ca));const dcp=Math.max(0,Math.min(cb,3000)-Math.min(ca,3000));
        const uci=m.from+m.to+(m.promotion||'');
        const inBook=g.startFen===new Chess().fen()&&OPENINGS.some(o=>{const mv=o.moves.split(' ');return g.c.history().every((h,i)=>mv[i]===h)&&g.c.history().length<=mv.length&&o.cat!=='piege'});
        let k;
        if(e0.line.mate>0&&!(e1&&e1.line.mate<0)&&!g.c.in_checkmate())k='miss';
        else if(uci===best||g.c.in_checkmate())k='best';
        else if(inBook&&ply<20)k='book';
        else if(loss<3)k='exc';else if(loss<7)k='good';else if(loss<14||dcp<90)k='inac';else if(loss<25||dcp<220)k='mist';else k='blun';
        g.qual[ply]={...QUAL[k],k,best,loss,before};
        g.badge={sq:m.to,col:QUAL[k].col,t:QUAL[k].t};B.badge=g.badge;render();
        const bm=new Chess(before).move({from:best.slice(0,2),to:best.slice(2,4),promotion:best[4]});
        let txt=`<b>${QUAL[k].n} : ${esc(fr(m.san))}</b><p>`;
        if(k==='best')txt+=g.c.in_checkmate()?'Échec et mat !':'C\'est exactement le coup de Stockfish.';
        else if(k==='book')txt+='Coup de théorie, joué par les maîtres.';
        else if(k==='miss')txt+=`Tu avais un mat en ${e0.line.mate}. Il commençait par <b>${esc(fr(bm.san))}</b>.`;
        else txt+=`${k==='exc'||k==='good'?'Bien joué.':'Le meilleur coup était'} ${k==='exc'||k==='good'?'Stockfish préférait':''} <b>${esc(fr(bm.san))}</b>${k==='exc'||k==='good'?'':`, tu perds environ ${Math.round(loss)} % de chances de gain`}.`;
        txt+='</p>';if(!['best','book'].includes(k))txt+=`<div class="cbtn"><button data-coach="show">Voir le meilleur coup</button><button data-coach="retry">Rejouer ce coup</button></div>`;g.retryPly=ply;
        g.coach={k,txt};paintCoach();
        if(['inac','mist','blun','miss'].includes(k)){B.arrows=[[m.from,m.to,'r',12],[bm.from,bm.to,'g',14]];render()}
      }
    }finally{g.busy=false}
  }
  gameUpd();const bad=g.qual[ply]&&['inac','mist','blun','miss'].includes(g.qual[ply].k);if(G===g&&!g.c.game_over())setTimeout(aiMove,coach?(bad?1600:700):300);
}
function paintCoach(){if(!G||!G.coach||G.c.game_over()||B.c!==G.c)return;const q=QUAL[G.coach.k];const m=$('#msg');m.className='msg bsize coachmsg';m.style.setProperty('--qc',q.col);m.hidden=false;m.innerHTML=`<div class="coach"><span class="q">${q.t}</span><div>${G.coach.txt}</div></div>`}
$('#msg').addEventListener('click',e=>{const b=e.target.closest('[data-coach]');if(!b||!G)return;const q=G.qual[G.retryPly];if(!q)return;
  if(b.dataset.coach==='show'){previewLine(q.before,[q.best],1,'Le meilleur coup était')}
  if(b.dataset.coach==='retry'&&!G.thinking&&!G.busy){pvExit();while(G.c.history().length>G.retryPly)G.c.undo();G.qual.length=G.retryPly;G.coach=null;G.badge=null;B.badge=null;G.last=null;B.last=null;B.arrows=[];render();A.update();gameUpd();msg('À toi de rejouer ce coup. Prends ton temps.','info')}});
function detectOpening(c){const h=c.history();if(!h.length||G.startTurn!=='w'||G.c.history().length!==h.length)return null;let best=null;
  for(const o of OPENINGS){if(o.cat==='piege')continue;const m=o.moves.split(' ');let k=0;while(k<h.length&&k<m.length&&h[k]===m[k])k++;if(k>=2&&(!best||k>best.k))best={o,k,full:k===h.length}}return best}
function gameUpd(){
  if(!G)return;const c=G.c;const h=c.history();
  const mv=$('#mvs');if(mv&&location.hash==='#jouer'||mv&&G.practice){mv.innerHTML=moveList(h,h.length,G.startTurn==='b',G.qual);const cur=mv.querySelector('.cur');if(cur)cur.scrollIntoView({block:'nearest'})}
  const op=$('#opn');if(op){const d=detectOpening(c);const ml=d&&d.o.moves.split(' ');op.innerHTML=d?`<b>${esc(d.o.name)}</b> <span class="muted">${d.full&&d.k<ml.length?'La théorie continue avec '+esc(fr(ml[d.k]))+'.':d.full?'Fin de la ligne étudiée.':'Tu as quitté la théorie au coup '+(Math.floor(d.k/2)+1)+'.'}</span>`:'<span class="muted">L\'ouverture jouée sera reconnue ici.</span>'}
  paintCoach();
  if(c.game_over()){
    let t;const humanWon=c.in_checkmate()&&c.turn()!==G.human;
    if(c.in_checkmate()){t=humanWon?'<b>Échec et mat, tu as gagné !</b>':'<b>Échec et mat.</b> Stockfish gagne cette fois. Regarde la synthèse pour voir où la partie a basculé.';if(humanWon&&!G.counted){G.counted=1;P.wins++;if(G.lid)P.solved['L:'+G.lid]=true;save();updStats();confetti()}}
    else if(c.in_stalemate())t='<b>Pat.</b> Partie nulle : le roi n\'avait aucun coup légal.';
    else if(c.in_threefold_repetition())t='Nulle par triple répétition.';else if(c.insufficient_material())t='Nulle : matériel insuffisant.';else t='Partie nulle (règle des 50 coups).';
    msg(t,humanWon?'ok':'info');summary();if(!G.autoSaved&&!G.practice&&c.history().length){G.autoSaved=1;saveCurrentGame(false)}
  } else if(c.in_check()&&c.turn()===G.human)msg('Tu es en échec.','err');
}
function summary(){const el=$('#summary');if(!el||!G)return;const qs=G.qual.filter(Boolean);if(!qs.length){el.innerHTML='';return}
  const acc=qs.reduce((s,q)=>s+Math.max(0,Math.min(100,103.1668*Math.exp(-0.04354*(q.loss||0))-3.1669)),0)/qs.length;
  const cnt=k=>qs.filter(q=>q.k===k).length;
  el.innerHTML=`<h3 class="grp">Synthèse de la partie</h3><div class="stats"><div><b>${Math.round(acc)} %</b><span>précision</span></div><div><b>${cnt('best')+cnt('exc')}</b><span>meilleurs et excellents</span></div><div><b>${cnt('mist')+cnt('blun')+cnt('miss')}</b><span>erreurs et gaffes</span></div></div>
  <div class="sum">${Object.entries(QUAL).map(([k,q])=>`<div><i class="q" style="background:${q.col};width:20px;height:20px;border-radius:50%;display:inline-grid;place-items:center;color:#fff;font-size:11px;font-style:normal;font-weight:800">${q.t}</i>${q.n} : ${cnt(k)}</div>`).join('')}</div>
  <p class="muted">Clique sur un coup marqué dans la liste pour voir ce que Stockfish proposait.</p><div class="row"><button class="pri" data-go="revue-${esc(G.savedId||'')}" ${G.savedId?'':'hidden'}>Revue complète de la partie</button></div>`}
async function aiMove(){
  const g=G;if(!g||g.c.game_over()||g.c.turn()===g.human||g.thinking||B.preview)return;
  if(!SF.ready&&!SF.failed)return;
  g.thinking=true;$('#think').hidden=false;sfStopStream();
  const t0=performance.now();let uci=null;
  if(SF.ready){const lv=g.practice?{skill:20,movetime:700}:LEVELS[level];const r=await sfRun(g.c.fen(),{skill:lv.skill,depth:lv.depth,movetime:lv.movetime,mpv:1});uci=r&&r.best}
  else{await sleep(30);const lv=g.practice?{js:3}:LEVELS[level];const r=jsBest(new Chess(g.c.fen()),lv.js,lv.noise);if(r)uci=r.move.from+r.move.to+(r.move.promotion||'')}
  const wait=Math.max(0,MS.ai-(performance.now()-t0));await sleep(wait);
  g.thinking=false;$('#think').hidden=true;
  if(G!==g||!uci||B.c!==g.c)return;
  B.view=null;B.sel=null;B.preTargets=null;
  const m=play({from:uci.slice(0,2),to:uci.slice(2,4),promotion:uci[4]});
  g.last=B.last;g.badge=null;gameUpd();
  if(g.pre&&g.pre.length&&!g.c.game_over()){const pm=g.pre.shift();const legal=g.c.moves({verbose:true}).filter(x=>x.from===pm.from&&x.to===pm.to);const mv=legal.find(x=>!x.promotion||x.promotion==='q');
    if(mv){B.view=g.pre.length?preBoard():null;setTimeout(()=>{if(G===g&&B.c===g.c)humanMove(mv)},90)}else{g.pre=[];B.view=null;render();msg('Prémouvement annulé : il n\'était plus légal après le coup de Stockfish.','info')}}
  if(g.practice&&!g.c.game_over())msg(`${esc(g.practice)} Coup ${Math.ceil(g.c.history().length/2)}.`,'info');
}
function startPractice(les){stopAuto();L=null;Z=null;toBoard();
  panel().innerHTML=`<button class="back" data-go="cours-${les.id}">‹ Revenir à la leçon</button><div class="theory">${les.txt.map(t=>`<p>${esc(t)}</p>`).join('')}</div><div id="mvs" class="scrollmv"></div>`;
  startGame({fen:les.practice.fen,human:'w',practice:les.practice.goal,lid:les.id,quiet:true});msg(esc(les.practice.goal)+' Active l\'analyse si tu veux voir le chemin vers le mat.','info')}

/* ---------- contrôles ---------- */
$('#ctrls').addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;const a=b.dataset.a;
  if(B.preview&&a!=='flip')pvExit();
  if(a==='draw'){B.drawMode=!B.drawMode;b.setAttribute('aria-pressed',B.drawMode);b.classList.toggle('pri',B.drawMode);msg(B.drawMode?'Mode flèches : glisse d\'une case à une autre pour tracer une flèche rouge, touche une case pour la marquer. Reclique sur « Mode flèches » pour rejouer.':'','info');return}
  if(a==='flip'){B.orient=B.orient==='w'?'b':'w';render();paintAna();return}
  if(a==='toana'){pendingFen=B.c.fen();if(location.hash==='#analyse')route();else location.hash='#analyse';return}
  if(L&&!L.train){
    if(a==='first'){stopAuto();lineGo(0)}if(a==='prev'){stopAuto();lineGo(L.idx-1)}if(a==='next'){stopAuto();lineGo(L.idx+1);sound(false)}if(a==='last'){stopAuto();lineGo(L.moves.length)}
    if(a==='auto'){if(autoT)stopAuto();else{if(L.idx>=L.moves.length)lineGo(0);b.textContent='Pause';autoT=setInterval(()=>{if(!L||L.idx>=L.moves.length){stopAuto();return}lineGo(L.idx+1);sound(false)},MS.auto)}}
  }
  if(L&&L.train){if(a==='thint'){const c=new Chess(B.c.fen());const m=c.move(L.moves[L.idx]);if(m){L.errors++;B.arrows=[[m.from,m.to,'h']];render();msg(`Coup attendu : <b>${esc(fr(m.san))}</b>`,'info')}}if(a==='trestart')trainLine(...L.args)}
  if(a==='hint')puzzleHint();if(a==='sol')puzzleSol();if(a==='retry'&&Z)startPuzzle(Z);
  if(a==='pnext'&&Z){if(Z.next==='ex-next'){runI=(runI+1)%RUN.length;viewEx()}else location.hash='#'+Z.next}
  if(a==='fundo'&&F.c){F.c.undo();B.last=null;F.shown()}
  if(a==='fbest'&&F.c&&!F.c.game_over()){const l=A.lines[0];const go=u=>{play({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]});F.shown()};if(l)go(l.pv[0]);else if(SF.ready)sfRun(F.c.fen(),{depth:12}).then(r=>r&&r.best&&go(r.best));else{const r=jsBest(new Chess(F.c.fen()),3,0);if(r)go(r.move.from+r.move.to+(r.move.promotion||''))}}
  if(G&&B.c===G.c){
    if(a==='undo'&&!G.thinking&&!G.busy){const n=G.c.history().length;G.c.undo();if(G.c.turn()!==G.human)G.c.undo();G.qual.length=G.c.history().length;G.last=null;B.last=null;G.badge=null;B.badge=null;G.coach=null;render();A.update();gameUpd();msg('Coup annulé.','info')}
    if(a==='ghint'&&!G.thinking&&!G.busy&&!G.c.game_over()&&G.c.turn()===G.human){const show=u=>{const m=new Chess(G.c.fen()).move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]});B.arrows=[[m.from,m.to,'h']];render();msg(`Essaie <b>${esc(fr(m.san))}</b>.`,'info')};
      if(A.fen===G.c.fen()&&A.lines[0])show(A.lines[0].pv[0]);else if(SF.ready){sfStopStream();sfRun(G.c.fen(),{depth:12}).then(r=>{r&&r.best&&show(r.best);A.update()})}else{const r=jsBest(new Chess(G.c.fen()),2,0);if(r)show(r.move.from+r.move.to)}}
    if(a==='pgn'){const t=G.c.pgn({max_width:80})||'(partie vide)';navigator.clipboard.writeText(t).then(()=>msg('Partie copiée au format PGN.','ok'),()=>msg('Copie refusée par le navigateur. PGN : '+esc(t),'info'))}
    if(a==='save'){saveCurrentGame('analyse')}
    if(a==='resign'){G.resigned=true;cancelPre();if(!G.autoSaved&&G.c.history().length){G.autoSaved=1;saveCurrentGame(false)}msg('Tu as abandonné. Relance une partie quand tu veux.','info');B.canMove=()=>false;summary()}
  }
});
let pendingFen=null;
$('#mvwrap').addEventListener('click',e=>{const tl=e.target.closest('[data-tl]');if(tl&&L&&!L.train){stopAuto();lineGo(+tl.dataset.tl);return}const s=e.target.closest('.m[data-i]');if(!s)return;const i=+s.dataset.i;
  if(L&&!L.train){stopAuto();lineGo(i);return}
  if(G&&(B.c===G.c||B.preview)&&location.hash==='#jouer'){const q=G.qual[i-1];const h=G.c.history({verbose:true});
    if(G.thinking||G.busy)return;
    previewLine(G.startFen,h.map(m=>m.from+m.to+(m.promotion||'')),i,'Revue de la partie');
    if(q&&q.best&&!['best','book'].includes(q.k)){const bm=new Chess(q.before).move({from:q.best.slice(0,2),to:q.best.slice(2,4),promotion:q.best[4]});B.arrows=[[bm.from,bm.to,'g',14]];drawArrows();msg(`Coup ${Math.ceil(i/2)} : <b>${q.n}</b>. Stockfish proposait <b>${esc(fr(bm.san))}</b> (flèche verte).`,'info')}
  }
});
document.addEventListener('keydown',e=>{if(e.target.closest('input'))return;if(e.key==='Escape'&&cancelPre())return;
  if(B.pv){if(e.key==='ArrowRight'){B.pv.i=Math.min(B.pv.fens.length-1,B.pv.i+1);pvShow()}if(e.key==='ArrowLeft'){B.pv.i=Math.max(0,B.pv.i-1);pvShow()}if(e.key==='Escape')pvExit();return}
  if(!L||L.train)return;if(e.key==='ArrowRight'){lineGo(L.idx+1);sound(false)}if(e.key==='ArrowLeft')lineGo(L.idx-1)});
document.addEventListener('click',e=>{const g=e.target.closest('[data-go]');if(g){e.preventDefault();location.hash='#'+g.dataset.go}});

function confetti(){if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;const w=$('.bx');const cols=['#86c04f','#d39a2c','#ebecd0','#d4553a'];
  for(let i=0;i<40;i++){const s=document.createElement('i');s.className='cf';s.style.left=(Math.random()*100)+'%';s.style.background=cols[i%4];s.style.animationDelay=(Math.random()*.3)+'s';s.style.setProperty('--x',(Math.random()*180-90)+'px');w.appendChild(s);setTimeout(()=>s.remove(),1700)}}

/* ---------- stockage des parties (API Neon ou navigateur) ---------- */
const LOCAL_MAX=60;
const Store={mode:'local',needsCode:false,max:LOCAL_MAX,ready:null,
  code(){return pref('code','')},
  init(){return this.ready||(this.ready=(async()=>{
    try{const r=await fetch('/api/health',{cache:'no-store'});if(r.ok){const j=await r.json();if(j&&j.ok&&j.db){this.mode='api';this.needsCode=!!j.needsCode;this.max=j.maxGames||200}}}catch(e){}
    return this.mode})())},
  async call(path,opt={}){
    const h={'content-type':'application/json'};const c=this.code();if(c)h['x-access-code']=c;
    const r=await fetch(path,{...opt,headers:h});
    if(r.status===401){const ok=await askCode();if(ok)return this.call(path,opt);throw new Error('Code d\'accès requis.')}
    const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.error||('Erreur serveur '+r.status));return j},
  local(){try{return JSON.parse(localStorage.getItem('echiquier.games')||'[]')}catch(e){return []}},
  saveLocal(a){try{localStorage.setItem('echiquier.games',JSON.stringify(a.slice(0,LOCAL_MAX)));return true}catch(e){return false}},
  async list(){await this.init();if(this.mode==='api')return (await this.call('/api/games?limit=100')).games;
    return this.local().map(({moves,analysis,...g})=>({...g,analyzed:!!analysis}))},
  async get(id){await this.init();if(this.mode==='api')return (await this.call('/api/game?id='+encodeURIComponent(id))).game;return this.local().find(g=>g.id===id)||null},
  async create(g){await this.init();if(this.mode==='api')return (await this.call('/api/games',{method:'POST',body:JSON.stringify(g)})).id;
    const id='loc-'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);const a=this.local();a.unshift({...g,id,created_at:new Date().toISOString()});if(!this.saveLocal(a))throw new Error('Le navigateur refuse de stocker plus de parties.');return id},
  async update(id,p){await this.init();if(this.mode==='api')return this.call('/api/game?id='+encodeURIComponent(id),{method:'PUT',body:JSON.stringify(p)});
    const a=this.local();const i=a.findIndex(g=>g.id===id);if(i<0)return;a[i]={...a[i],...p};if(!this.saveLocal(a)){a[i].analysis=null;this.saveLocal(a);throw new Error('Plus assez de place dans le navigateur pour garder cette analyse.')}},
  async remove(id){await this.init();if(this.mode==='api')return this.call('/api/game?id='+encodeURIComponent(id),{method:'DELETE'});this.saveLocal(this.local().filter(g=>g.id!==id))}
};
function askCode(){return new Promise(res=>{
  const d=$('#codebox');d.hidden=false;const inp=$('#codein');inp.value='';setTimeout(()=>inp.focus(),30);
  const done=ok=>{d.hidden=true;d.onsubmit=null;$('#codecancel').onclick=null;res(ok)};
  d.onsubmit=e=>{e.preventDefault();setPref('code',inp.value.trim());done(!!inp.value.trim())};
  $('#codecancel').onclick=()=>done(false)})}

/* ---------- classification façon chess.com ---------- */
const CLS={
  brill:{n:'Brillant',t:'!!',col:'#1baca6'},great:{n:'Très bon coup',t:'!',col:'#5c8bb0'},best:{n:'Meilleur coup',t:'★',col:'#81b64c'},
  exc:{n:'Excellent',t:'👍',col:'#96bc4b'},good:{n:'Bon',t:'✓',col:'#97af8b'},book:{n:'Théorie',t:'♦',col:'#a88865'},
  inac:{n:'Imprécision',t:'?!',col:'#f0c15c'},mist:{n:'Erreur',t:'?',col:'#ffa459'},miss:{n:'Occasion manquée',t:'✕',col:'#ff7769'},blun:{n:'Gaffe',t:'??',col:'#fa412d'}};
CLS.exc.t='!';
const CLS_ORDER=['brill','great','best','exc','good','book','inac','mist','miss','blun'];
const VAL={p:1,n:3,b:3,r:5,q:9,k:0};
function lineToW(l,fen,c){ // évaluation côté Blancs, en centipions (mat = ±(10000-n))
  if(c&&c.in_checkmate())return c.turn()==='w'?-10000:10000;
  if(c&&(c.in_stalemate()||c.insufficient_material()))return 0;
  if(!l)return 0;const s=turnOf(fen)==='w'?1:-1;
  if(l.mate!=null)return s*(l.mate>0?10000-l.mate*10:-10000-l.mate*10);return s*l.cp}
const accOf=loss=>Math.max(0,Math.min(100,103.1668*Math.exp(-0.04354*loss)-3.1669));
function isSacrifice(before,m){
  if(m.piece==='p'||m.piece==='k')return false;
  const after=new Chess(before.fen());after.move(m.san);
  const caps=after.moves({verbose:true}).filter(x=>x.to===m.to&&x.captured);
  if(!caps.length)return false;
  const gain=m.captured?VAL[m.captured]:0;const minAtt=Math.min(...caps.map(x=>VAL[x.piece]||0));
  const def=flipTurn(after,m.color).moves({verbose:true}).some(x=>x.to===m.to);
  return VAL[m.piece]-gain>=2&&(minAtt<VAL[m.piece]||!def);
}
function bookPlies(sans,startFen){
  if(startFen!==START)return 0;let best=0;
  for(const o of OPENINGS){if(o.cat==='piege')continue;const mv=o.moves.split(' ');let k=0;while(k<sans.length&&k<mv.length&&sans[k]===mv[k])k++;if(k>best)best=k}
  return best;
}
let RV={running:false,cancel:false};
async function analyzeGame(g,depth,onProg){
  const c=new Chess(g.start_fen);const fens=[c.fen()];const mvs=[];
  for(const s of g.moves){const m=c.move(s.san||s);if(!m)break;mvs.push(m);fens.push(c.fen())}
  const res=[];RV={running:true,cancel:false};const t0=performance.now();
  sfStopStream();A.locked=true;paintAna();
  try{
    for(let i=0;i<fens.length;i++){
      if(RV.cancel)throw new Error('cancel');
      const cc=new Chess(fens[i]);
      if(cc.game_over()){res.push({w:lineToW(null,fens[i],cc),lines:[]});}
      else{
        let r=null;
        if(SF.ready)r=await sfRun(fens[i],{depth,mpv:2});
        else{await sleep(5);const j=jsBest(new Chess(fens[i]),3,0);if(j){const sc=j.score;r={lines:[{cp:Math.abs(sc)>MATE/2?null:sc,mate:Math.abs(sc)>MATE/2?Math.sign(sc)*Math.ceil((MATE-Math.abs(sc))/2):null,pv:[j.move.from+j.move.to+(j.move.promotion||'')]}]}}}
        const L0=r&&r.lines[0],L1=r&&r.lines[1];
        res.push({w:lineToW(L0,fens[i],cc),l0:L0,l1:L1});
      }
      const el=performance.now()-t0;onProg&&onProg(i+1,fens.length,el/(i+1)*(fens.length-i-1));
    }
    // Vérification : là où l'évaluation saute (gaffe, sacrifice, mat raté), on recalcule plus profond.
    // Stockfish rate parfois un sacrifice de dame à faible profondeur (effet d'horizon).
    if(SF.ready){
      const cap=v=>Math.max(-1e4,Math.min(1e4,v));const sus=new Set();
      for(let i=0;i<mvs.length;i++){const s=mvs[i].color==='w'?1:-1;const d=winp(cap(s*res[i].w))-winp(cap(s*res[i+1].w));
        if(Math.abs(d)>=8||Math.abs(res[i+1].w)>=9000||Math.abs(res[i].w)>=9000){sus.add(i);sus.add(i+1)}}
      const list=[...sus].filter(i=>!new Chess(fens[i]).game_over()).sort((a,b)=>a-b).slice(0,40);const deep=Math.min(22,depth+6);
      for(let n=0;n<list.length;n++){if(RV.cancel)throw new Error('cancel');const i=list[n];
        onProg&&onProg(n,list.length,0,'verif');
        const r=await sfRun(fens[i],{depth:deep,mpv:2});if(r&&r.lines[0])res[i]={w:lineToW(r.lines[0],fens[i]),l0:r.lines[0],l1:r.lines[1]};}
    }
  }finally{RV.running=false;A.locked=false}
  const sans=mvs.map(m=>m.san);const book=bookPlies(sans,g.start_fen);
  const plies=[];const losses={w:[],b:[]};const counts={w:{},b:{}};
  for(let i=0;i<mvs.length;i++){
    const m=mvs[i];const col=m.color;const s=col==='w'?1:-1;
    const Eb=s*res[i].w,Ea=s*res[i+1].w;
    const before=new Chess(fens[i]);const L0=res[i].l0,L1=res[i].l1;
    const loss=Math.max(0,winp(Math.max(-1e4,Math.min(1e4,Eb)))-winp(Math.max(-1e4,Math.min(1e4,Ea))));
    const best=L0&&L0.pv[0];const uci=m.from+m.to+(m.promotion||'');
    const after=new Chess(fens[i+1]);
    const lossAdj=(uci===best||i<book)?0:loss;
    let k;
    if(i<book)k='book';
    else if(after.in_checkmate())k='best';
    else if(L0&&L0.mate>0&&!(Ea>=9000))k='miss';
    else if(uci===best||lossAdj<1){
      const s2=L1?(L1.mate!=null?(L1.mate>0?10000-L1.mate*10:-10000-L1.mate*10):L1.cp):null;
      if(isSacrifice(before,m)&&winp(Ea)>=50&&(winp(Eb)<97||Ea>=9000))k='brill';
      else if(uci===best&&s2!=null&&winp(Eb)-winp(s2)>=15&&winp(Eb)<97)k='great';
      else k='best';
    }
    else if(lossAdj<2)k='exc';else if(lossAdj<5)k='good';else if(lossAdj<10)k='inac';else if(lossAdj<20)k='mist';else k='blun';
    if(k==='blun'&&winp(Eb)<15)k='mist'; // déjà perdu : on ne parle plus de gaffe
    let bestSan=null;if(best){const t=new Chess(fens[i]).move({from:best.slice(0,2),to:best.slice(2,4),promotion:best[4]});bestSan=t&&t.san}
    plies.push({k,loss:Math.round(lossAdj*10)/10,best,bestSan,pv:L0?L0.pv.slice(0,10):[]});
    losses[col].push(k==='book'?0:lossAdj);counts[col][k]=(counts[col][k]||0)+1;
  }
  const acc={};for(const col of ['w','b']){const a=losses[col].map(accOf);if(!a.length){acc[col]=null;continue}
    const mean=a.reduce((x,y)=>x+y,0)/a.length;const harm=a.length/a.reduce((x,y)=>x+1/Math.max(1,y),0);acc[col]=Math.round((mean+harm)/2*10)/10}
  return {v:1,depth,engine:SF.ready?'Stockfish 10':'moteur simplifié',evals:res.map(r=>Math.round(r.w)),plies,acc,counts,at:new Date().toISOString()};
}

/* ---------- sauvegarde depuis « Jouer » ---------- */
function gameRecord(g){
  const h=g.c.history({verbose:true});const c=g.c;
  let result='*',term='en cours';
  if(c.in_checkmate()){result=c.turn()==='w'?'0-1':'1-0';term='mat'}
  else if(g.resigned){result=g.human==='w'?'0-1':'1-0';term='abandon'}
  else if(c.in_draw()||c.in_stalemate()||c.in_threefold_repetition()){result='1/2-1/2';term=c.in_stalemate()?'pat':'nulle'}
  const lvl=LEVELS[level].n;const op=detectOpening(c);
  const white=g.human==='w'?'Toi':'Stockfish ('+lvl+')',black=g.human==='b'?'Toi':'Stockfish ('+lvl+')';
  const pg=new Chess(g.startFen);pg.header('Event','Échiquier école','White',white,'Black',black,'Result',result,'Date',new Date().toISOString().slice(0,10).replace(/-/g,'.'));
  h.forEach(m=>pg.move(m.san));
  return {source:'jouer',white,black,player_color:g.human,level:lvl,result,termination:term,opening:op?op.o.name:null,start_fen:g.startFen,pgn:pg.pgn(),moves:h.map(m=>({san:m.san,uci:m.from+m.to+(m.promotion||'')}))};
}
async function saveCurrentGame(open){
  if(!G||G.practice)return;if(!G.c.history().length){msg('La partie est vide : joue au moins un coup avant de la sauvegarder.','info');return}
  try{
    if(!G.savedId)G.savedId=await Store.create(gameRecord(G));
    else await Store.update(G.savedId,{pgn:gameRecord(G).pgn,moves:gameRecord(G).moves,result:gameRecord(G).result,termination:gameRecord(G).termination});
    if(open){location.hash='#revue-'+G.savedId+(open==='analyse'?'':'');pendingAnalyse=open==='analyse'}
    else{const m=$('#msg');const t=`<p class="saved">Partie sauvegardée ${Store.mode==='api'?'dans ta base Neon':'dans ce navigateur'}. <button class="btn" data-go="revue-${esc(G.savedId)}">Ouvrir la revue complète</button></p>`;if(m.hidden){msg(t,'ok')}else m.insertAdjacentHTML('beforeend',t);summary()}
  }catch(e){msg('Sauvegarde impossible : '+esc(e.message),'err')}
}
let pendingAnalyse=false;

/* ---------- vue « Mes parties » ---------- */
const DEPTHS=[[12,'Rapide'],[14,'Normale'],[16,'Précise'],[18,'Très précise']];
/* Normalise un PGN de chess.com ou Lichess : ligne vide après les en-têtes, sans commentaires, variantes ni annotations. */
function cleanPgn(t){
  t=t.replace(/\r\n?/g,'\n').replace(/\{[^}]*\}/g,' ').replace(/;[^\n]*/g,' ').replace(/\$\d+/g,' ');
  let prev;do{prev=t;t=t.replace(/\([^()]*\)/g,' ')}while(t!==prev);
  const lines=t.split('\n');const head=lines.filter(l=>/^\s*\[.*\]\s*$/.test(l)).map(l=>l.trim());
  const body=lines.filter(l=>!/^\s*\[.*\]\s*$/.test(l)).join(' ').replace(/\b\d+\.\.\.\s*/g,' ').replace(/[!?]+/g,'').replace(/\s+/g,' ').trim();
  return (head.length?head.join('\n')+'\n\n':'')+body;
}
async function viewRevue(id){
  if(id)return viewReview(id);
  setHead('Mes parties','Mes parties et analyses',"Chaque partie jouée ici est gardée avec son analyse complète. Tu peux aussi importer une partie jouée ailleurs (PGN de chess.com ou Lichess).");
  B.orient='w';B.names=null;setPos(START);B.canMove=()=>false;ctrls('');
  panel().innerHTML='<p class="muted">Chargement des parties…</p>';
  await Store.init();
  let games=[];try{games=await Store.list()}catch(e){panel().innerHTML=`<p class="msg err">${esc(e.message)}</p>`;return}
  const where=Store.mode==='api'?`Base Neon : ${games.length} partie${games.length>1?'s':''}, jusqu'à ${Store.max} gardées.`:`Stockage du navigateur : ${games.length} sur ${LOCAL_MAX}. Une fois déployée sur Vercel avec Neon, l'app garde les parties en base.`;
  const res=g=>{const me=g.player_color;if(g.result==='1/2-1/2')return['Nulle','d'];if(g.result==='*')return['En cours','d'];const win=(g.result==='1-0')===(me==='w');return me?[win?'Victoire':'Défaite',win?'w':'l']:[g.result,'d']};
  panel().innerHTML=`<p class="muted" style="margin-top:0">${esc(where)}</p>
   <details class="imp"><summary>Importer une partie (PGN)</summary><label for="pgnIn" class="muted" style="font-size:14px">Colle le PGN exporté depuis chess.com, Lichess ou l'onglet Analyse.</label><textarea id="pgnIn" rows="6" spellcheck="false" placeholder="[White &quot;…&quot;] 1. e4 e5 2. Nf3 …"></textarea>
   <fieldset class="seg2"><legend class="muted">Tu jouais</legend><label><input type="radio" name="impcol" value="w" checked> les Blancs</label><label><input type="radio" name="impcol" value="b"> les Noirs</label><label><input type="radio" name="impcol" value=""> aucun des deux</label></fieldset>
   <div class="row"><button class="pri" data-act="import">Importer et analyser</button></div></details>
   ${games.length?`<div class="glist">${games.map(g=>{const [rt,rc]=res(g);const d=new Date(g.created_at);return `<button class="gi" data-go="revue-${esc(g.id)}"><span class="gr ${rc}">${esc(rt)}</span><span class="gm"><b>${esc(g.white)} – ${esc(g.black)}</b><small>${esc(g.opening||'Ouverture inconnue')} · ${esc(String(Math.ceil((g.ply_count||g.moves?.length||0)/2)))} coups · ${esc(d.toLocaleDateString('fr-FR',{day:'numeric',month:'short'}))}</small></span><span class="ga">${g.acc_w!=null||g.acc_b!=null?`<b>${esc(String(g.player_color==='b'?g.acc_b:g.acc_w??'—'))}</b><small>précision</small>`:g.analyzed?'<small>analysée</small>':'<small>à analyser</small>'}</span></button>`}).join('')}</div>`:`<div class="empty"><p><b>Aucune partie pour l'instant.</b></p><p class="muted">Joue contre Stockfish dans l'onglet Jouer : la partie s'enregistre à la fin. Ou importe un PGN ci-dessus.</p><button class="btn pri" data-go="jouer">Jouer une partie</button></div>`}`;
  panel().onclick=async e=>{const a=e.target.closest('[data-act=import]');if(!a)return;
    const t=$('#pgnIn').value.trim();const c=new Chess();
    if(!t||!c.load_pgn(cleanPgn(t),{sloppy:true})){msg('Ce texte n\'est pas un PGN lisible. Vérifie qu\'il contient les coups (1. e4 e5 …).','err');return}
    const hd=c.header();const h=c.history({verbose:true});if(!h.length){msg('Le PGN ne contient aucun coup.','err');return}
    const st=new Chess(hd.SetUp==='1'&&hd.FEN?hd.FEN:undefined);const col=(panel().querySelector('[name=impcol]:checked')||{}).value||null;
    const rec={source:'import',white:(hd.White||'Blancs').slice(0,60),black:(hd.Black||'Noirs').slice(0,60),player_color:col,level:null,result:['1-0','0-1','1/2-1/2'].includes(hd.Result)?hd.Result:c.in_checkmate()?(c.turn()==='w'?'0-1':'1-0'):c.in_draw()?'1/2-1/2':'*',termination:'import',opening:null,start_fen:st.fen(),pgn:t.slice(0,20000),moves:h.map(m=>({san:m.san,uci:m.from+m.to+(m.promotion||'')}))};
    const op=bookPlies(h.map(m=>m.san),st.fen());if(op){const o=OPENINGS.filter(x=>x.cat!=='piege').map(x=>({x,k:(()=>{const mv=x.moves.split(' ');let k=0;while(k<h.length&&h[k].san===mv[k])k++;return k})()})).sort((p,q)=>q.k-p.k)[0];if(o&&o.k>=2)rec.opening=o.x.name}
    a.disabled=true;try{const id=await Store.create(rec);pendingAnalyse=true;location.hash='#revue-'+id}catch(err){msg('Import impossible : '+esc(err.message),'err');a.disabled=false}};
}
async function viewReview(id){
  setHead('Revue de partie','Chargement…');panel().innerHTML='';ctrls('');
  let g=null;try{g=await Store.get(id)}catch(e){}
  if(!g){setHead('Revue de partie','Partie introuvable');panel().innerHTML='<p>Cette partie n\'existe plus. <button class="btn" data-go="revue">Revenir à mes parties</button></p>';return}
  const sans=g.moves.map(m=>m.san||m);let an=g.analysis;
  const me=g.player_color||'w';B.orient=me;B.names={w:g.white,b:g.black};
  const d=new Date(g.created_at);
  setHead(`${g.result} · ${d.toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'})}`,`${g.white} – ${g.black}`,g.opening||'');
  const pane=()=>{
    if(!an)return `<div class="anabox"><p><b>Cette partie n'est pas encore analysée.</b> Stockfish va évaluer chaque position, noter chaque coup des deux camps et calculer la précision, comme la revue de partie de chess.com.</p>
      <div class="seg" id="dpt" role="group" aria-label="Profondeur">${DEPTHS.map(([v,n])=>`<button data-d="${v}" class="${v===pref('depth',14)?'on':''}">${n}</button>`).join('')}</div>
      <div class="row"><button class="pri" data-act="analyse">Lancer l'analyse complète</button></div><div id="aprog" hidden><div class="bar"><i id="apbar" style="width:0"></i></div><p class="muted" id="aptxt"></p><button class="btn" data-act="stop">Arrêter</button></div></div>`;
    const cnt=an.counts;
    return `<div class="accs"><div class="acc w"><small>${esc(g.white)}</small><b>${an.acc.w??'—'}</b><span>précision</span></div><div class="acc b"><small>${esc(g.black)}</small><b>${an.acc.b??'—'}</b><span>précision</span></div></div>
      <div class="graph" id="graph" role="img" aria-label="Évolution de l'évaluation"></div>
      <table class="ctab"><thead><tr><th>${esc(g.white.slice(0,14))}</th><th></th><th>${esc(g.black.slice(0,14))}</th></tr></thead><tbody>${CLS_ORDER.map(k=>`<tr><td>${cnt.w[k]||0}</td><td><i class="q" style="background:${CLS[k].col}">${CLS[k].t}</i>${CLS[k].n}</td><td>${cnt.b[k]||0}</td></tr>`).join('')}</tbody></table>
      <h3 class="grp">Moments clés</h3><div class="keys">${keyMoments()}</div>
      <p class="muted" style="font-size:13px">Analyse ${esc(an.engine)}, profondeur ${an.depth}. <button class="linkb" data-act="reanalyse">Refaire l'analyse</button></p>`};
  const keyMoments=()=>{const ks=an.plies.map((p,i)=>({p,i})).filter(x=>['brill','great','miss','blun','mist'].includes(x.p.k));
    if(!ks.length)return '<p class="muted" style="margin:0">Aucune grosse erreur ni coup exceptionnel. Partie propre.</p>';
    return ks.slice(0,12).map(({p,i})=>`<button class="km" data-ply="${i+1}"><i class="q" style="background:${CLS[p.k].col}">${CLS[p.k].t}</i><span><b>${Math.floor(i/2)+1}${i%2?'…':'.'} ${esc(fr(sans[i]))}</b> ${CLS[p.k].n}${p.bestSan&&!['brill','great'].includes(p.k)?` · mieux : ${esc(fr(p.bestSan))}`:''}</span></button>`).join('')};
  panel().innerHTML=`<button class="back" data-go="revue">‹ Mes parties</button><div id="rvtop">${pane()}</div><div id="note" class="note"></div><div id="mvs" class="scrollmv"></div>
    <div class="row"><button data-act="from">Rejouer à partir d'ici contre Stockfish</button><button data-act="copy">Copier le PGN</button><button data-act="del">Supprimer</button></div>`;
  const qual=()=>an?an.plies.map(p=>({...CLS[p.k],k:p.k})):null;
  const sTurn=turnOf(g.start_fen);
  L={fen0:g.start_fen,moves:sans,idx:0,
    badge:(i,lm)=>an&&i>0&&lm?{sq:lm.to,col:CLS[an.plies[i-1].k].col,t:CLS[an.plies[i-1].k].t}:null,
    onStep:()=>{
      const i=L.idx;const p=an&&i>0?an.plies[i-1]:null;
      let txt='';
      if(p){const q=CLS[p.k];const ev=an.evals[i];
        txt=`${q.n}. `;
        if(['inac','mist','blun','miss'].includes(p.k)&&p.bestSan)txt+=`Le meilleur coup était ${fr(p.bestSan)}.`;
        else if(p.k==='book')txt+='Coup connu de la théorie.';else if(p.k==='brill')txt+='Un sacrifice correct, difficile à voir.';else if(p.k==='great')txt+='Le seul coup qui garde l\'avantage.';
        txt+=` Évaluation après le coup : ${fmtW(ev)}.`;
        const pb=an.plies[i-1];if(pb&&pb.best&&!['best','book','brill','great'].includes(pb.k)){const c=new Chess(L.fen0);for(let k=0;k<i-1;k++)c.move(sans[k]);const bm=c.move({from:pb.best.slice(0,2),to:pb.best.slice(2,4),promotion:pb.best[4]});if(bm){B.arrows=[[bm.from,bm.to,'g',14]];drawArrows()}}
      }
      $('#note').innerHTML=noteCard(txt,an?'Avance coup par coup : chaque coup reçoit une note, avec le meilleur coup en flèche verte quand tu t\'es trompé.':'Lance l\'analyse pour noter chaque coup.')+
        (p&&p.pv&&['inac','mist','blun','miss'].includes(p.k)?'<div class="row" style="margin-top:8px"><button class="btn" data-act="pv">Voir la meilleure ligne</button><button class="btn" data-act="retry">Trouver mieux</button></div>':'');
      $('#mvs').innerHTML=moveList(sans,i,sTurn==='b',qual());const cu=$('#mvs .cur');if(cu)cu.scrollIntoView({block:'nearest'});
      drawGraph();
    }};
  const drawGraph=()=>{const el=$('#graph');if(!el||!an)return;const W=el.clientWidth||360,H=110,n=an.evals.length-1||1;
    const y=v=>(1-winp(Math.max(-1e4,Math.min(1e4,v)))/100)*H;const x=i=>i/n*W;
    const pts=an.evals.map((v,i)=>`${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
    const dots=an.plies.map((p,i)=>['blun','mist','miss','brill','great'].includes(p.k)?`<circle cx="${x(i+1)}" cy="${y(an.evals[i+1])}" r="3.5" fill="${CLS[p.k].col}" stroke="#fff" stroke-width="1"/>`:'').join('');
    el.innerHTML=`<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="#3a3a36"/><polygon points="0,${H} ${pts} ${W},${H}" fill="#f4f4ee"/><line x1="0" x2="${W}" y1="${H/2}" y2="${H/2}" stroke="#8a8a80" stroke-dasharray="3 3"/>${dots}<line x1="${x(L.idx)}" x2="${x(L.idx)}" y1="0" y2="${H}" stroke="${'#d39a2c'}" stroke-width="2"/></svg>`;
    el.onclick=e=>{const r=el.getBoundingClientRect();lineGo(Math.round((e.clientX-r.left)/r.width*n))}};
  const runAnalyse=async()=>{
    if(RV.running)return;const dp=pref('depth',14);$('#aprog').hidden=false;panel().querySelector('[data-act=analyse]').hidden=true;
    try{const r=await analyzeGame(g,dp,(i,n,eta,ph)=>{$('#apbar').style.width=(i/n*100)+'%';$('#aptxt').textContent=ph==='verif'?`Vérification des moments clés en profondeur : ${i+1} sur ${n}`:`Position ${i} sur ${n} · environ ${Math.ceil(eta/1000)} s restantes`});
      const patch={analysis:r,acc_w:r.acc.w,acc_b:r.acc.b,depth:r.depth};
      try{await Store.update(g.id,patch)}catch(e){msg('Analyse terminée mais pas sauvegardée : '+esc(e.message),'err')}
      viewReview(g.id);
    }catch(e){if(e.message!=='cancel')msg('Analyse interrompue : '+esc(e.message),'err');$('#aprog').hidden=true;const b=panel().querySelector('[data-act=analyse]');if(b)b.hidden=false}};
  lineCtrls();lineGo(0);B.canMove=()=>false;
  panel().onclick=async e=>{
    const dd=e.target.closest('[data-d]');if(dd){setPref('depth',+dd.dataset.d);panel().querySelectorAll('#dpt button').forEach(b=>b.classList.toggle('on',b===dd));return}
    const km=e.target.closest('[data-ply]');if(km){stopAuto();lineGo(+km.dataset.ply);toBoard();return}
    const a=e.target.closest('[data-act]');if(!a)return;const v=a.dataset.act;
    if(v==='analyse')runAnalyse();
    if(v==='stop'){RV.cancel=true}
    if(v==='reanalyse'){an=null;$('#rvtop').innerHTML=pane()}
    if(v==='copy')navigator.clipboard.writeText(g.pgn||'').then(()=>msg('PGN copié.','ok'),()=>msg('Copie refusée par le navigateur.','info'));
    if(v==='del'){if(a.dataset.sure){await Store.remove(g.id).catch(()=>{});location.hash='#revue'}else{a.dataset.sure=1;a.textContent='Confirmer la suppression';a.classList.add('pri')}}
    if(v==='from'){const c=new Chess(L.fen0);for(let k=0;k<L.idx;k++)c.move(sans[k]);if(c.game_over()){msg('La partie est finie à ce coup.','info');return}startGame({fen:c.fen(),human:c.turn()})}
    if(v==='pv'){const p=an.plies[L.idx-1];const c=new Chess(L.fen0);for(let k=0;k<L.idx-1;k++)c.move(sans[k]);previewLine(c.fen(),p.pv,1,'Meilleure ligne');autoPv()}
    if(v==='retry'){const p=an.plies[L.idx-1];const c=new Chess(L.fen0);for(let k=0;k<L.idx-1;k++)c.move(sans[k]);const fen=c.fen();stopAuto();
      B.c=new Chess(fen);B.last=null;B.arrows=[];B.badge=null;render();msg(`Trouve un meilleur coup que ${esc(fr(sans[L.idx-1]))}.`,'info');
      B.canMove=()=>true;B.onMove=mv=>{const u=mv.from+mv.to+(mv.promotion||'');play(mv);B.canMove=()=>false;
        if(u===p.best)msg(`<b>Bravo !</b> ${esc(fr(mv.san))} est le meilleur coup.`,'ok');else msg(`${esc(fr(mv.san))} n'est pas le coup de Stockfish, qui jouait <b>${esc(fr(p.bestSan||''))}</b>. Clique sur un coup de la liste pour reprendre la revue.`,'err')}}
  };
  if(!an&&pendingAnalyse){pendingAnalyse=false;runAnalyse()}
}
const fmtW=v=>Math.abs(v)>=9000?(v>0?'mat pour les Blancs':'mat pour les Noirs'):fmt({cp:v});

/* ---------- finitions : feuille « Plus », projecteur, compteurs ---------- */
const sheet=$('#sheet');
function openSheet(){sheet.hidden=false;const a=sheet.querySelector('a');if(a)a.focus({preventScroll:true})}
function closeSheet(){sheet.hidden=true}
$('#moreBtn').addEventListener('click',openSheet);
sheet.addEventListener('click',e=>{if(e.target.closest('[data-close]')||e.target.closest('a'))closeSheet()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!sheet.hidden)closeSheet()});
if(matchMedia('(hover:hover)').matches)document.addEventListener('pointermove',e=>{const el=e.target.closest&&e.target.closest('.item,.gi,.km');if(!el)return;const r=el.getBoundingClientRect();el.style.setProperty('--mx',(e.clientX-r.left)+'px');el.style.setProperty('--my',(e.clientY-r.top)+'px')},{passive:true});
const RM=matchMedia('(prefers-reduced-motion:reduce)');
function countUp(el){
  const raw=el.textContent.trim();const m=raw.match(/^(\d+)([.,]\d+)?/);if(!m||el.dataset.cu)return;el.dataset.cu=1;
  const target=parseFloat(m[0].replace(',','.'));const dec=m[2]?m[2].length-1:0;const tail=raw.slice(m[0].length);if(RM.matches||target===0)return;
  const t0=performance.now(),D=700;const step=t=>{const k=Math.min(1,(t-t0)/D);const v=target*(1-Math.pow(1-k,3));el.textContent=v.toFixed(dec).replace('.',m[2]&&m[2][0]===','?',':'.')+tail;if(k<1)requestAnimationFrame(step)};requestAnimationFrame(step);
}
new MutationObserver(()=>document.querySelectorAll('.acc b,.stats b,.ga b').forEach(countUp)).observe($('#side'),{childList:true,subtree:true});

/* ---------- navigation ---------- */
function setNav(v){const sec=['exercices','parties','analyse'].includes(v);$('#moreBtn').classList.toggle('on',sec);document.querySelectorAll('.rail a,.sh-card a').forEach(a=>{const on=a.dataset.v===v;a.classList.toggle('on',on);if(on)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')})}
function route(){
  const h=(location.hash||'#cours').slice(1);const k=h.indexOf('-');const v=k<0?h:h.slice(0,k),id=k<0?'':h.slice(k+1);
  clearInterval(solT);clearInterval(pvT);stopAuto();pvExit();panel().onclick=null;panel().onchange=null;
  $('#puzhead').hidden=true;msg('','info');B.onMove=null;B.drawMode=false;B.view=null;B.preTargets=null;B.user={arrows:[],marks:{}};B.canMove=()=>false;A.locked=false;L=null;Z=null;
  setNav(v);$('#side').classList.toggle('anafirst',v==='analyse');
  if(v==='ouvertures')viewOpen(id);else if(v==='mats')viewMats(id);else if(v==='exercices')viewEx();else if(v==='parties')viewParties(id);else if(v==='jouer')viewJouer();
  else if(v==='revue')viewRevue(id);else if(v==='analyse'){const f=pendingFen;pendingFen=null;viewAnalyse(f)}else viewCours(location.hash?id:'principes');
  $('#side').scrollTop=0;
}
B.el=$('#board');B.svg=$('#arrows');
B.el.addEventListener('pointerdown',pdown);B.el.addEventListener('contextmenu',e=>e.preventDefault());window.addEventListener('pointermove',pmove);window.addEventListener('pointerup',pup);
window.addEventListener('hashchange',route);
updStats();Store.init();route();sfInit();
}
