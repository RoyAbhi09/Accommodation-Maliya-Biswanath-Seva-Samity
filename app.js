(()=>{
const cfg=window.SHEETS_CONFIG||{},VENUE=cfg.venue||'Biswanath Seva Samity',DEF='Kashi Vishwanath';
const BL=['Front Building','Annex Building','New Building'];
const short=v=>v==='Biswanath Seva Samity'?'Biswanath':(v||'');
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sum=a=>a.reduce((x,y)=>x+y,0),msg=e=>(e&&e.message)||String(e),pct=(a,b)=>b?Math.round(a/b*100):0,num=x=>parseFloat(String(x).replace(/,/g,''))||0;
let rooms=[],people=[],payments=[],meta={},user=null,started=false,view='find',cur=null,curReg=null,tab='ready',ptab='pending',ptype='',limit=40,navSig='',others=[];
function toast(m,t){const e=$('#toast');e.textContent=m;e.className='show '+(t||'');clearTimeout(toast.h);toast.h=setTimeout(()=>e.className='',4500)}
const tot=r=>r.beds+r.floor+r.max,isAl=g=>g.allocation==='Allocated'&&!!g.roomId;
const here=g=>isAl(g)&&(g.venue||DEF)===VENUE;
const occ=id=>people.filter(g=>isAl(g)&&g.roomId===id),left=r=>tot(r)-occ(r.id).length,roomOf=id=>rooms.find(r=>r.id===id);
const state=g=>g.dayOnly==='Yes'?'dayonly':g.nonStay?'nonstay':here(g)?'allocated':isAl(g)?'elsewhere':g.pay==='approved'?'ready':g.pay==='cancelled'?'cancelled':'pending';
const chip=g=>({nonstay:'<span class="tag mute">Non stay</span>',dayonly:'<span class="tag mute">Puja day only</span>',allocated:'<span class="tag ok2">Allocated</span>',elsewhere:`<span class="tag gold">At ${esc(short(g.venue))}</span>`,ready:'<span class="tag ok">Payment approved</span>',pending:'<span class="tag warn">Awaiting payment</span>',cancelled:'<span class="tag mute">Cancelled</span>'})[state(g)];
const where=g=>isAl(g)?`<span class="place">${here(g)?'':esc(short(g.venue))+' &middot; '}${esc(g.building)} &middot; ${esc(g.room)}</span>`:'';
const payTag=g=>g.pay==='approved'?'<span class="tag ok">Payment approved</span>':g.pay==='cancelled'?'<span class="tag mute">Cancelled</span>':'<span class="tag warn">Awaiting payment</span>';
const noRoom=g=>g.dayOnly==='Yes'||!!g.nonStay,grpName=g=>g.dayOnly==='Yes'?'Puja Day Only':g.nonStay==='Yuva'?'Non Stay Yuva Shakti':g.nonStay==='General'?'Non Stay General':'';
const gkey=m=>m.dayOnly==='Yes'?'day':m.nonStay==='Yuva'?'ny':m.nonStay?'ng':'stay';
const GN={stay:'Staying (room needed)',ng:'Non Stay General',ny:'Non Stay Yuva Shakti',day:'Puja Day Only'},GO=['stay','ng','ny','day'];
const brk=c=>GO.map(k=>c[k]?c[k]+' '+({stay:'staying',ng:'Non Stay General',ny:'Non Stay Yuva Shakti',day:'Puja Day Only'})[k]:'').filter(Boolean).join(' · ');
const ageCtr=a=>[a.age?a.age+' yrs':'',a.center||a.district||''].filter(Boolean).join(' · ');
function memGroups(mem){return GO.map(k=>{const ms=mem.filter(m=>gkey(m)===k);if(!ms.length)return '';
 return '<div class="mh">'+GN[k]+' ('+ms.length+')</div>'+ms.map(m=>{const st=m.allocation==='Allocated'?'<span class="place">'+esc(m.building)+' &middot; '+esc(m.room)+'</span>':k==='stay'?(m.pay==='approved'?'<span class="tag ok">Approved</span>':'<span class="tag warn">Awaiting payment</span>'):'';
  return '<a class="mem" data-view="'+esc(m.pid)+'"><span>'+esc(m.name)+' <small class="mut">'+esc([m.gender,ageCtr(m)].filter(Boolean).join(' · '))+'</small></span>'+st+'</a>'}).join('')}).join('')}
function peopleBox(m){const num=x=>parseFloat(String(x).replace(/,/g,''))||0,c={stay:0,ng:0,ny:0,day:0};m.forEach(x=>c[gkey(x)]++);
 const row=x=>`<tr><td>${esc(x.pid)}</td><td><b>${esc(x.name)}</b></td><td>${esc(x.age)}</td><td>${esc(x.gender)}</td><td>${esc(x.category)}</td><td>${esc(x.stay)}</td><td>${esc(x.blanket)}</td><td>${esc(x.mobile)}</td><td>${x.pAmount?'&#8377;'+esc(x.pAmount):''}</td><td>${x.dayOnly==='Yes'?'Puja day only':x.nonStay?'Non stay':x.allocation==='Allocated'?esc(x.building)+' &middot; '+esc(x.room):'-'}</td></tr>`;
 const body=GO.map(k=>{const ms=m.filter(x=>gkey(x)===k);if(!ms.length)return '';const amt=sum(ms.map(x=>num(x.pAmount)));
  return `<tr class="gh"><td colspan="10"><b>${GN[k]}</b> &middot; ${ms.length} ${ms.length>1?'people':'person'}${amt?' &middot; &#8377;'+amt.toLocaleString('en-IN'):''}</td></tr>`+ms.map(row).join('')}).join('');
 return `<div class="box"><h4>People (${m.length})</h4><p class="hint" style="margin:0 0 8px">${esc(brk(c))}</p><div class="tablewrap"><table class="mt"><thead><tr><th>ID</th><th>Name</th><th>Age</th><th>Gender</th><th>Category</th><th>Stay</th><th>Blanket</th><th>Mobile</th><th>Amount</th><th>Room</th></tr></thead><tbody>${body}</tbody></table></div></div>`}
const rlabel=r=>r.room==='Hall'?(/hall$/i.test(r.building)?r.building:r.building+' Hall'):r.building+' Room '+r.room;
const blds=()=>[...new Set(rooms.map(r=>r.building))];
const opts=(l,first)=>(first?`<option value="">${first}</option>`:'')+l.map(x=>`<option>${esc(x)}</option>`).join('');
const sel=(el,first)=>{const v=el.value;el.innerHTML=opts(blds(),first);el.value=v};
const fmt=d=>{if(!d)return '';const t=new Date(d);return isNaN(t)?String(d):t.toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short'})};
const ago=t=>{if(!t)return 'never';const m=Math.round((Date.now()-new Date(t))/60000);return m<1?'just now':m<60?m+' min ago':m<1440?Math.round(m/60)+' h ago':Math.round(m/1440)+' d ago'};
const stamp=()=>new Date().toISOString().slice(0,10),nowTxt=()=>new Date().toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short'});
const down=(n,b)=>{const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=n;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)};
const isCenter=g=>/cent(er|re)|group/i.test(g.regType||'');
const slug=s=>String(s).replace(/[^a-z0-9]+/gi,'-').replace(/^-|-$/g,'');

// ---------- PDF (built in, no external library; Latin text) ----------
const HW=[278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
const tw=(s,z,b)=>{let w=0;for(const ch of String(s)){const c=ch.charCodeAt(0);w+=c>=32&&c<=126?HW[c-32]:556}return w*z/1000*(b?1.06:1)};
const fit=(s,w,z,b)=>{s=String(s??'');if(tw(s,z,b)<=w)return s;while(s.length>1&&tw(s+'...',z,b)>w)s=s.slice(0,-1);return s+'...'};
const pe=s=>{let o='';for(const ch of String(s??'')){const c=ch.charCodeAt(0);if(ch==='\\'||ch==='('||ch===')')o+='\\'+ch;else if(c>=32&&c<=126)o+=ch;else if(c>=160&&c<=255)o+='\\'+c.toString(8).padStart(3,'0');else o+='?'}return o};
function makePdf(o){const land=!!o.land,W=land?842:595,H=land?595:842,M=36,rh=17,sub=o.sub||[],hdrY=H-M-26-sub.length*12-8;
 const sc=(W-2*M)/sum(o.cols.map(c=>c.w)),cw=o.cols.map(c=>c.w*sc),per=Math.max(1,Math.floor((hdrY-M-8)/rh)-1),pages=Math.max(1,Math.ceil(o.rows.length/per));
 const T=(f,z,x,y,s)=>`BT /${f} ${z} Tf ${x.toFixed(1)} ${y.toFixed(1)} Td (${pe(s)}) Tj ET\n`;let out='%PDF-1.4\n';const offs=[];
 const add=s=>{offs.push(out.length);out+=offs.length+' 0 obj\n'+s+'\nendobj\n'};
 add('<< /Type /Catalog /Pages 2 0 R >>');add(`<< /Type /Pages /Kids [${Array.from({length:pages},(_,i)=>(5+2*i)+' 0 R').join(' ')}] /Count ${pages} >>`);
 add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
 for(let p=0;p<pages;p++){let c='0.06 0.3 0.36 rg '+M+' '+(H-M-6)+' '+(W-2*M)+' 3 re f\n0.06 0.3 0.36 rg\n'+T('F2',15,M,H-M-26,fit(o.title,W-2*M,15,true));
  c+='0.35 0.42 0.45 rg\n';sub.forEach((t,i)=>{c+=T('F1',9,M,H-M-26-(i+1)*12,fit(t,W-2*M,9))});
  c+=`0.06 0.3 0.36 rg ${M} ${hdrY} ${W-2*M} ${rh} re f\n1 1 1 rg\n`;let x=M;o.cols.forEach((col,i)=>{c+=T('F2',8.5,x+3,hdrY+5,fit(col.h,cw[i]-6,8.5,true));x+=cw[i]});
  const slice=o.rows.slice(p*per,(p+1)*per);slice.forEach((row,i)=>{const y=hdrY-(i+1)*rh;if(i%2)c+=`0.95 0.94 0.9 rg ${M} ${y} ${W-2*M} ${rh} re f\n`;
   c+='0.1 0.16 0.18 rg\n';let xx=M;row.forEach((v,j)=>{c+=T('F1',8.5,xx+3,y+5,fit(v,cw[j]-6,8.5));xx+=cw[j]});c+=`0.85 0.83 0.78 RG 0.5 w ${M} ${y} m ${W-M} ${y} l S\n`});
  if(!o.rows.length)c+='0.35 0.42 0.45 rg\n'+T('F1',10,M+3,hdrY-rh+5,'Nobody is allocated yet.');
  c+='0.35 0.42 0.45 rg\n'+T('F1',8,M,M-14,'Biswanath Seva Samity Accommodation Manager  |  Generated '+nowTxt())+T('F1',8,W-M-60,M-14,'Page '+(p+1)+' of '+pages);
  add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${6+2*p} 0 R >>`);add(`<< /Length ${c.length} >>\nstream\n${c}endstream`)}
 const n=offs.length,x0=out.length;out+=`xref\n0 ${n+1}\n0000000000 65535 f \n`+offs.map(v=>String(v).padStart(10,'0')+' 00000 n \n').join('')+`trailer\n<< /Size ${n+1} /Root 1 0 R >>\nstartxref\n${x0}\n%%EOF`;
 return new Blob([out],{type:'application/pdf'})}
window.__makePdf=makePdf;
function roomPdf(r){const o=occ(r.id).sort((a,b)=>a.pid.localeCompare(b.pid,undefined,{numeric:true})),k=o.find(x=>x.pid===r.keyPid);
 down('room-'+slug(rlabel(r))+'-'+stamp()+'.pdf',makePdf({title:rlabel(r),sub:['Biswanath Seva Samity  |  Christmas Puja 2026 at Maliya','Capacity '+tot(r)+'   Staying '+o.length+'   Places left '+left(r)+'   Floor: '+(r.level||'-')+'   Geyser: '+(r.geyser||'-'),'Key handed over first to: '+(k?k.name:'not yet')+(r.remarks?'   |   '+r.remarks:'')],
  cols:[{h:'#',w:20},{h:'Name',w:120},{h:'Participant ID',w:62},{h:'Reg. ID',w:42},{h:'Gender',w:44},{h:'Age',w:28},{h:'Centre',w:92},{h:'Mobile',w:72},{h:'Key',w:30}],
  rows:o.map((a,i)=>[i+1,a.name,a.pid,a.regId,a.gender,a.age,a.center,a.mobile||a.contact,r.keyPid===a.pid?'Yes':''])}));toast('PDF downloaded for '+rlabel(r)+'.')}
function exportPdf(k){if(k==='p'){down('people-'+stamp()+'.pdf',makePdf({land:1,title:'People',sub:['Biswanath Seva Samity  |  '+new Set(people.map(g=>g.regId)).size+' registrations, '+people.length+' people'],
  cols:[{h:'Reg.',w:36},{h:'ID',w:50},{h:'Name',w:130},{h:'Gender',w:44},{h:'Age',w:28},{h:'Centre',w:100},{h:'District',w:70},{h:'Contact',w:70},{h:'Payment',w:58},{h:'Allocation',w:150}],
  rows:people.map(g=>[g.regId,g.pid,g.name,g.gender,g.age,g.center,g.district,g.contact||g.mobile,g.pay,g.dayOnly==='Yes'?'Puja day only':g.nonStay?grpName(g):isAl(g)?(here(g)?'':short(g.venue)+' - ')+g.building+' '+g.room:'Not allocated'])}));toast('People PDF downloaded.')}
 else{down('rooms-'+stamp()+'.pdf',makePdf({land:1,title:'Room inventory',sub:['Biswanath Seva Samity  |  '+rooms.length+' rooms/halls, capacity '+sum(rooms.map(tot))+', allocated '+sum(rooms.map(r=>occ(r.id).length))],
  cols:[{h:'Building',w:76},{h:'Room',w:44},{h:'Floor',w:40},{h:'Geyser',w:40},{h:'Capacity',w:44},{h:'Allocated',w:46},{h:'Left',w:32},{h:'Key handed to',w:88},{h:'Staying',w:260},{h:'Remarks',w:90}],
  rows:rooms.map(r=>{const o=occ(r.id),k=o.find(x=>x.pid===r.keyPid);return [r.building,r.room,r.level||'',r.geyser||'',tot(r),o.length,left(r),k?k.name:'',o.map(x=>x.name).join(', '),r.remarks]})}));toast('Room inventory PDF downloaded.')}}

$('#foot').textContent='Jai Shree Mataji  |  Christmas Puja 2026 at Maliya  |  Biswanath Seva Samity Accommodation Manager';
if(!cfg.url||cfg.url.startsWith('PASTE')){$('#nav').innerHTML='';$('#ptitle').textContent='Setup needed';$('#load').innerHTML='<div class="panel"><h2>Setup needed</h2><p>Open config.js, paste your web app URL and reload. See SETUP.md.</p></div>';return}

// ---------- data ----------
let token='';try{token=localStorage.getItem('bss_token')||''}catch(e){}
const setToken=t=>{token=t;try{t?localStorage.setItem('bss_token',t):localStorage.removeItem('bss_token')}catch(e){}};
const post=async(action,body)=>(await fetch(cfg.url,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({action,token,venue:VENUE,...body})})).json();
const apply=j=>{rooms=j.rooms;people=j.people;payments=j.payments||[];meta=j.meta||{}};
const lost=()=>{setToken('');user=null;started=false;rooms=[];people=[];payments=[];meta={};navSig='';show()};
async function pull(){if(!token){user=null;return false}const j=await post('data',{ver:started?meta.ver:''});if(j.error==='auth'){lost();return false}if(j.error)throw new Error(j.error);user={name:j.admin};if(j.same)return false;apply(j);return true}
async function call(action,body){const j=await post(action,body);if(j.error==='auth'){lost();throw new Error('Your admin session ended. Please sign in again.')}if(j.error)throw new Error(j.error);if(j.rooms){apply(j);redraw()}return j}

// ---------- shell ----------
const titles={find:['Find your room',''],people:['People','Registrations grouped by registration number'],pay:['Payments','Approve payments after viewing the details'],rooms:['Rooms and inventory','Capacity, allocation, key handover and PDF lists']};
function show(){if(!user)loadB();view=!user?'find':(location.hash==='#rooms'?'rooms':location.hash==='#payments'?'pay':'people');
 $('#load').hidden=view==='find'||started;['Find','People','Pay','Rooms'].forEach(n=>{const v={Find:'find',People:'people',Pay:'pay',Rooms:'rooms'}[n];$('#v'+n).hidden=view!==v||(v!=='find'&&!started)});
 $('#ptitle').textContent=titles[view][0];
 const rd=people.filter(g=>state(g)==='ready'&&g.needs!=='No').length,pp=payments.filter(x=>x.pay==='pending').length,sig=[view,user&&user.name,rd,pp,meta.masterUrl].join('|');
 if(sig!==navSig){navSig=sig;
  $('#nav').innerHTML=user?`<a class="ni${view==='people'?' on':''}" href="#people"><i>&#9776;</i>People${rd?`<em title="Approved, waiting for a room">${rd}</em>`:''}</a><a class="ni${view==='pay'?' on':''}" href="#payments"><i>&#8377;</i>Payments${pp?`<em title="Awaiting approval">${pp}</em>`:''}</a><a class="ni${view==='rooms'?' on':''}" href="#rooms"><i>&#9635;</i>Rooms</a>`+(meta.masterUrl?`<a class="ni" target="_blank" rel="noopener" href="${esc(meta.masterUrl)}"><i>&#8599;</i>Master sheet</a>`:'')+'<details class="exp" id="exp"><summary class="ni"><i>&#8681;</i>Export (PDF)</summary><div><button data-x="p">People list</button><button data-x="r">Room inventory</button></div></details>':'<a class="ni on" href="#find"><i>&#8981;</i>Find a room</a>';
  $('#who').innerHTML=user?`<span>Signed in as <b>${esc(user.name)}</b></span><button class="btn ghost sm" id="so">Sign out</button>`:'<span>General view (read only)</span><button class="btn gold sm" id="si">Admin sign in</button>';
  if(user){$('#so').onclick=()=>{setToken('');user=null;started=false;navSig='';show()};$('#exp').onclick=e=>{const k=e.target.dataset.x;if(k){exportPdf(k);$('#exp').open=false}}}else $('#si').onclick=()=>{$('#lm').textContent='';lgd.showModal()}}
 $('#psub').textContent=user&&started?(view==='find'?'':titles[view][1]+(view==='people'?'. Last synced '+ago(meta.lastSync):'')):'';
 if(started)redraw(true)}
window.addEventListener('hashchange',show);
const lgd=document.createElement('dialog');lgd.innerHTML='<div class="dw"><div class="dh"><h3>Admin sign in</h3><button class="x" data-c aria-label="Close">&times;</button></div><form id="lf" style="margin-top:14px"><div class="row"><div><label for="le">Admin name</label><input id="le" class="in" required autocomplete="username"></div><div><label for="lp">Password</label><input id="lp" class="in" type="password" required autocomplete="current-password"></div></div><button class="btn" type="submit">Sign in</button> <span id="lm" class="hint warn"></span></form></div>';document.body.append(lgd);
lgd.addEventListener('click',e=>{if(e.target===lgd||e.target.closest('[data-c]'))lgd.close()});
$('#lf').onsubmit=async e=>{e.preventDefault();$('#lm').textContent='Signing in...';
 try{const j=await post('login',{name:$('#le').value.trim(),password:$('#lp').value});if(j.error)throw 0;setToken(j.token);$('#lp').value='';started=false;await pull();lgd.close();await begin();toast('Welcome, '+j.name+'.')}catch(x){$('#lm').textContent='Sign-in failed. Check the name and password.'}};
document.addEventListener('click',e=>{const x=$('#exp');if(x&&!e.target.closest('#exp'))x.open=false});

// ---------- public ----------
$('#ff').onsubmit=async e=>{e.preventDefault();const q=$('#fq').value.trim(),btn=e.target.querySelector('button'),out=$('#fres');if(q.length<2)return;btn.disabled=true;out.innerHTML='<div class="sk"></div>';
 try{const j=await(await fetch(cfg.url+'?action=find&q='+encodeURIComponent(q))).json();if(j.error)throw new Error(j.error);
  out.innerHTML=j.results&&j.results.length?j.results.map(r=>`<div class="res"><div><b>${esc(r.name)}</b><small>Reg. ${esc(r.regId)}${r.center?' &middot; '+esc(r.center):''}</small><span class="tag ${r.status==='Allocated'?'ok':r.status==='Pending allocation'?'gold':r.status==='Not eligible'?'mute':'warn'}">${esc(r.status)}</span></div>${r.room?`<div class="rb"><small>${r.venue&&r.venue!==VENUE?esc(short(r.venue))+' &middot; ':''}${esc(r.building)}</small><b>Room ${esc(r.room)}</b></div>`:'<div class="rb none"><small>Room</small><b>Not yet</b></div>'}</div>`).join(''):`<div class="res"><div>${esc(j.hint||'No match found. Check the spelling or the registration number.')}</div></div>`}
 catch(err){out.innerHTML='<div class="res"><div>Could not search right now. Please try again.</div></div>'}finally{btn.disabled=false}};
let bData=[],bSel='',bAt=0;
async function loadB(force){if(!force&&Date.now()-bAt<20000)return;bAt=Date.now();try{const j=await(await fetch(cfg.url+'?action=buildings&venue='+encodeURIComponent(VENUE))).json();if(j.buildings){bData=j.buildings;if(!bData.some(b=>b.name===bSel))bSel=bData[0]?bData[0].name:'';drawB()}}catch(e){}}
function drawB(){const b=bData.find(x=>x.name===bSel);
 $('#bsum').innerHTML='<thead><tr><th>Building</th><th>Rooms / halls</th><th>Capacity</th><th>Allocated</th><th>Left</th></tr></thead><tbody>'+bData.map(x=>`<tr data-b="${esc(x.name)}" class="${x.name===bSel?'sel':''}"><td><b>${esc(x.name)}</b></td><td>${x.rooms}</td><td>${x.capacity}</td><td>${x.allocated}</td><td>${x.left}</td></tr>`).join('')+`<tr><td><b>Total</b></td><td>${sum(bData.map(x=>x.rooms))}</td><td>${sum(bData.map(x=>x.capacity))}</td><td>${sum(bData.map(x=>x.allocated))}</td><td>${sum(bData.map(x=>x.left))}</td></tr></tbody>`;
 $('#btabs').innerHTML=bData.map(x=>`<button class="${x.name===bSel?'on':''}" data-b="${esc(x.name)}">${esc(x.name)}<b>${x.allocated}</b></button>`).join('');
 $('#bhead').textContent=b?`${b.name}: ${b.allocated} allocated, ${b.left} places left, ${b.rooms} rooms/halls`:'';
 $('#btb').innerHTML=b&&b.people.length?b.people.map(p=>`<tr><td><b>${esc(p.room)}</b></td><td>${esc(p.name)}</td><td>${esc(p.id)}</td></tr>`).join(''):`<tr><td colspan="3" class="empty">Nobody is allocated${b?' in '+esc(b.name):''} yet.</td></tr>`}
$('#bcard').addEventListener('click',e=>{const t=e.target.closest('[data-b]');if(t){bSel=t.dataset.b;drawB()}});

// ---------- person dialog ----------
const dlg=document.createElement('dialog');dlg.id='dlg';document.body.append(dlg);
const roomOpts=(g,need)=>'<option value="">Select a room</option>'+blds().map(b=>`<optgroup label="${esc(b)}">`+rooms.filter(r=>r.building===b).map(r=>{const mine=isAl(g)&&g.roomId===r.id,off=(!mine&&left(r)<need)||(r.gender&&r.gender!==g.gender);
 return `<option value="${r.id}"${off?' disabled':''}${mine?' selected':''}>${esc(r.room==='Hall'?'Hall':'Room '+r.room)} - ${left(r)>0?left(r)+' of '+tot(r)+' free':'FILLED UP'}${r.gender?' - '+r.gender+' only':''}</option>`}).join('')+'</optgroup>').join('');
async function renderDlg(focus){const g=people.find(x=>x.pid===cur);if(!g){dlg.close();return}
 let d={};try{d=await post('detail',{pid:cur});if(d.error)d={}}catch(e){}
 const reg=d.reg||{},mem=d.members||[],al=isAl(g),st=state(g);others=mem.filter(m=>m.pid!==g.pid&&m.pay==='approved'&&m.allocation!=='Allocated'&&m.dayOnly!=='Yes'&&!m.nonStay);
 const proofP=u=>/^https?:\/\//i.test(u)?`<a href="${esc(u)}" target="_blank" rel="noopener">View proof</a>`:esc(u);
 const kv=[['Type',reg.type],['District',reg.district],['Center',reg.center],['Contact',reg.contact||reg.mobile],['Members',reg.members],['Payment',[reg.payStatus,reg.verification].filter(Boolean).join(' / ')],['Stay',reg.stay],['Blanket / bag',reg.blanket],['Category',reg.category]].filter(x=>x[1]).map(x=>`<dt>${x[0]}</dt><dd>${esc(x[1])}</dd>`).join('');
 dlg.innerHTML=`<div class="dw"><div class="dh"><div><small>REG. ${esc(g.regId)} &middot; ${esc(g.pid)}</small><h3>${esc(g.name)}</h3></div><button class="x" data-close aria-label="Close">&times;</button></div>
<div style="margin:8px 0;display:flex;gap:6px;flex-wrap:wrap;align-items:center">${chip(g)}${g.gender?`<span class="tag mute">${esc(g.gender)}${g.age?', '+esc(g.age):''}</span>`:''}${g.needs==='No'?'<span class="tag mute">No stay needed</span>':''}<button class="btn sm ghost" data-reg="${esc(g.regId)}">Registration details</button></div>
<div class="box"><h4>Payment</h4><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span>${g.pay==='approved'?'Approved':g.pay==='cancelled'?'Cancelled':'Awaiting approval'}</span>${g.pay==='pending'?`<button class="btn sm ok" data-approve="${esc(g.regId)}">Approve payment</button>`:g.pay==='approved'?`<button class="btn sm danger" data-unapprove="${esc(g.regId)}">Undo approval</button>`:''}</div>
<p class="hint">${reg.amount?'Amount &#8377;'+esc(reg.amount)+' &middot; ':''}Received &#8377;${esc(reg.received||0)}${reg.txn?' &middot; Txn '+esc(reg.txn):''}${reg.shot?' &middot; '+proofP(reg.shot):''}${reg.payBy?'<br>'+(g.pay==='approved'?'Approved':'Updated')+' by '+esc(reg.payBy)+(reg.payAt?' on '+fmt(reg.payAt):''):''}</p></div>
<div class="box" id="sa"><h4>Room</h4>${al?`<p class="big2">${here(g)?'':esc(short(g.venue))+' &middot; '}${esc(g.building)} &middot; ${esc(g.room)}</p>`:''}
${st==='ready'||st==='allocated'||st==='elsewhere'?`<label for="dr">${al?'Move to':'Allocate to'}</label><select id="dr" class="in">${roomOpts(g,1)}</select>${others.length?`<label class="chk"><input type="checkbox" id="og"> Also allocate the other ${others.length} approved member${others.length>1?'s':''} of this registration</label>`:''}
<div class="tools" style="margin-top:10px"><button class="btn ok" data-do="alloc">${al?'Move':'Allocate'}</button>${al?'<button class="btn danger" data-do="unalloc">Unallocate</button>':''}</div>`:`<p class="hint warn" style="margin:0">${st==='dayonly'?'Coming for Puja Day Only: no room is allocated.':st==='nonstay'?grpName(g)+': no room is allocated.':st==='cancelled'?'This registration is cancelled.':'Payment is not approved yet, so a room cannot be allocated.'}</p>`}</div>
${kv?`<div class="box"><h4>Registration</h4><dl class="kv">${kv}</dl></div>`:''}
${mem.length>1?`<div class="box"><h4>Same registration</h4>${memGroups(mem)}</div>`:''}</div>`;
 if(focus==='alloc')setTimeout(()=>{const s=$('#sa');if(s&&s.scrollIntoView)s.scrollIntoView({block:'center'})},0)}
function openDetails(pid,focus){cur=pid;renderDlg(focus);if(!dlg.open)dlg.showModal()}
dlg.addEventListener('change',e=>{if(e.target.id==='og'){const g=people.find(x=>x.pid===cur),v=$('#dr').value;$('#dr').innerHTML=roomOpts(g,1+(e.target.checked?others.length:0));$('#dr').value=v}});
dlg.addEventListener('click',async e=>{if(e.target===dlg||e.target.closest('[data-close]')){dlg.close();return}
 const b=e.target.closest('[data-do]');if(!b||!user)return;const g=people.find(x=>x.pid===cur);
 try{if(b.dataset.do==='alloc'){const rid=$('#dr').value;if(!rid)return toast('Choose a room first.','err');const pids=[g.pid,...($('#og')&&$('#og').checked?others.map(o=>o.pid):[])];const j=await call('allocate',{pids,roomId:rid});toast(j.count+' allocated. '+j.rem+' place(s) left there.')}
  else if(b.dataset.do==='unalloc'){if(!confirm('Remove the room for '+g.name+'?'))return;await call('unallocate',{pids:[g.pid]});toast('Room freed for '+g.name+'.')}}catch(err){toast(msg(err),'err')}});
document.addEventListener('click',e=>{if(e.target.closest('[data-approve],[data-unapprove],[data-reg],[data-key],[data-dl],[data-fill],[data-edit],.in'))return;const v=e.target.closest('[data-view]');if(v&&user){e.preventDefault();openDetails(v.dataset.view,v.dataset.focus)}});

// ---------- registration dialog (view before approving) ----------
const rdlg=document.createElement('dialog');rdlg.id='rdlg';rdlg.style.width='min(900px,96vw)';document.body.append(rdlg);
rdlg.addEventListener('click',e=>{if(e.target===rdlg||e.target.closest('[data-rclose]'))rdlg.close()});
document.addEventListener('click',e=>{const b=e.target.closest('[data-reg]');if(b&&user){e.preventDefault();if(dlg.open)dlg.close();curReg=b.dataset.reg;renderReg();if(!rdlg.open)rdlg.showModal()}});
async function renderReg(){const id=curReg;let d={};try{d=await post('regDetail',{regId:id});if(d.error)d={}}catch(e){}
 const rg=d.reg||{},m=d.members||[],sp=sum(m.map(x=>num(x.pAmount))),warn=[];
 if(rg.members&&+rg.members!==m.length)warn.push('The form says '+esc(rg.members)+' members, but '+m.length+' are listed.');
 if(rg.amount&&sp&&sp!==num(rg.amount))warn.push('Participant amounts add up to &#8377;'+sp+', but the registration total is &#8377;'+esc(rg.amount)+'.');
 if(rg.pay==='pending'&&num(rg.received)<num(rg.amount))warn.push('Received &#8377;'+esc(rg.received||0)+' of &#8377;'+esc(rg.amount||0)+'. Please check the proof before approving.');
 const kv=a=>a.filter(x=>x[1]!==undefined&&x[1]!=='').map(x=>`<dt>${x[0]}</dt><dd>${x[1]}</dd>`).join('');
 const proofL=rg.shot?(/^https?:\/\//i.test(rg.shot)?`<a class="btn sm ghost" href="${esc(rg.shot)}" target="_blank" rel="noopener">Open payment proof</a>`:esc(rg.shot)):'<span class="hint">No proof link was submitted.</span>';
 rdlg.innerHTML=`<div class="dw"><div class="dh"><div><small>REGISTRATION</small><h3>${esc(id)}</h3></div><button class="x" data-rclose aria-label="Close">&times;</button></div>
<div style="margin:8px 0"><span class="tag ${/cent(er|re)|group/i.test(rg.type||'')?'cen':'ind'}">${esc(rg.type||'Registration')}</span> <span class="tag ${rg.pay==='approved'?'ok':rg.pay==='cancelled'?'mute':'warn'}">${rg.pay==='approved'?'Payment approved':rg.pay==='cancelled'?'Cancelled':'Awaiting payment'}</span> <span class="tag mute">${m.length} people</span></div>
${warn.length?`<div class="box" style="background:#FFF3D6">${warn.map(w=>`<p style="margin:2px 0">&#9888; ${w}</p>`).join('')}</div>`:''}
<div class="two"><div class="box"><h4>Registration</h4><dl class="kv">${kv([['Center',esc(rg.center)],['District',esc(rg.district)],['Contact',esc(rg.contact)],['Members (form)',esc(rg.members)],['Submitted',fmt(rg.regAt)],['Status',esc(rg.regStatus)],['Remarks',esc(rg.remarks)]])}</dl></div>
<div class="box"><h4>Payment</h4><dl class="kv">${kv([['Total amount',rg.amount?'&#8377;'+esc(rg.amount):''],['Received','&#8377;'+esc(rg.received||0)],['Method',esc(rg.method)],['Payment status',esc(rg.payStatus)],['Verification',esc(rg.verification)],['Transaction ID',esc(rg.txn)],['Payment date',fmt(rg.payDate)],['Updated by',rg.payBy?esc(rg.payBy)+(rg.payAt?' on '+fmt(rg.payAt):''):'']])}</dl><div class="tools" style="margin-top:10px">${proofL}</div></div></div>
${peopleBox(m)}
<div class="tools" style="margin-top:14px;justify-content:flex-end">${rg.pay==='pending'?`<span class="hint" style="margin:0">Review the details above, then:</span><button class="btn ok" data-approve="${esc(id)}">Approve payment</button>`:rg.pay==='approved'?`<button class="btn danger" data-unapprove="${esc(id)}">Undo approval</button>`:''}<button class="btn ghost" data-rclose>Close</button></div></div>`}
document.addEventListener('click',async e=>{const a=e.target.closest('[data-approve],[data-unapprove]');if(!a||!user)return;e.preventDefault();
 const id=a.dataset.approve||a.dataset.unapprove,ap=!!a.dataset.approve,n=people.filter(g=>g.regId===id).length;
 if(!confirm((ap?'Approve the payment':'Set the payment back to pending')+' for registration '+id+' ('+n+' people)?'))return;
 a.disabled=true;try{const j=await call('setPayment',{regId:id,status:ap?'approved':'pending'});toast((ap?'Payment approved. ':'Payment set to pending. ')+(j.wb==='ok'?'Registration sheet updated.':String(j.wb).indexOf('failed')===0?'Could not update the registration sheet.':''))}catch(err){toast(msg(err),'err');a.disabled=false}});

// ---------- People ----------
const tabs=[['ready','Ready'],['allocated','Allocated'],['pending','Awaiting payment'],['all','All']];
const inTab=(g,t)=>t==='all'||(t==='ready'&&state(g)==='ready'&&g.needs!=='No')||(t==='allocated'&&state(g)==='allocated')||(t==='pending'&&state(g)==='pending');
const rupee=x=>x?'&#8377;'+esc(x):'';
const act=g=>state(g)==='ready'?`<button class="btn sm ok" data-view="${esc(g.pid)}" data-focus="alloc">Allocate</button>`:'';
const statusCell=g=>isAl(g)?where(g):chip(g);
function centerBlock(id,ms,pmap){const f=ms[0],p=pmap.get(id)||{},all=people.filter(g=>g.regId===id).length;
 return `<section class="reg"><div class="rhead"><div class="rno"><small>REG</small><b>${esc(id)}</b></div><div class="rmeta"><b>${esc(f.center||f.district||'Center')}</b><span>${[f.center?f.district:'',f.contact||f.mobile].filter(Boolean).map(esc).join(' &middot; ')}</span></div>
<div class="rtags"><span class="tag cen">Center</span><span class="tag ${f.pay==='approved'?'ok':f.pay==='cancelled'?'mute':'warn'}">${f.pay==='approved'?'Payment approved':f.pay==='cancelled'?'Cancelled':'Awaiting payment'}</span><span class="tag gold">${ms.length} ${ms.length>1?'people':'person'} here${p.amount?' &middot; total '+rupee(p.amount):''}</span>${all>ms.length?`<span class="tag mute">${all} in the registration</span>`:''}</div>
<div class="ract"><button class="btn sm gold" data-reg="${esc(id)}">Details</button>${f.pay==='pending'?`<button class="btn sm" style="background:#fff;color:var(--teal)" data-reg="${esc(id)}">Review payment</button>`:''}</div></div>
<table class="grid"><thead><tr><th>ID</th><th>Name</th><th>Gender &middot; Age</th><th>Status / Room</th><th></th></tr></thead><tbody>${ms.map(g=>`<tr data-view="${esc(g.pid)}"><td class="mid">${esc(g.pid)}</td><td><b>${esc(g.name)}</b>${g.needs==='No'?' <span class="tag mute">no stay</span>':''}</td><td>${[g.gender,g.age].filter(Boolean).map(esc).join(' &middot; ')}</td><td>${statusCell(g)}</td><td class="r">${act(g)}</td></tr>`).join('')}</tbody></table></section>`}
function dayTable(regs){return `<div class="tablewrap"><table class="grid"><thead><tr><th>Reg.</th><th>ID</th><th>Name</th><th>Gender &middot; Age</th><th>Center / District</th><th>Contact</th><th>Payment</th><th></th></tr></thead><tbody>`+regs.map(([id,ms])=>ms.map((g,i)=>`<tr data-view="${esc(g.pid)}"><td><b>${i?'':esc(id)}</b></td><td class="mid">${esc(g.pid)}</td><td><b>${esc(g.name)}</b></td><td>${[g.gender,g.age].filter(Boolean).map(esc).join(' &middot; ')}</td><td>${esc([g.center,g.district].filter(Boolean).join(', '))}</td><td>${esc(g.contact||g.mobile)}</td><td>${payTag(g)}</td><td class="r">${g.pay==='pending'?`<button class="btn sm ghost" data-reg="${esc(id)}">Review payment</button> `:''}<button class="btn sm ghost" data-reg="${esc(id)}">Details</button></td></tr>`).join('')).join('')+'</tbody></table></div>'}
function indivTable(regs){return `<div class="tablewrap"><table class="grid"><thead><tr><th>Reg.</th><th>ID</th><th>Name</th><th>Gender &middot; Age</th><th>Center / District</th><th>Contact</th><th>Payment</th><th>Status / Room</th><th></th></tr></thead><tbody>`+regs.map(([id,ms])=>ms.map((g,i)=>`<tr data-view="${esc(g.pid)}"><td><b>${i?'':esc(id)}</b></td><td class="mid">${esc(g.pid)}</td><td><b>${esc(g.name)}</b></td><td>${[g.gender,g.age].filter(Boolean).map(esc).join(' &middot; ')}</td><td>${esc([g.center,g.district].filter(Boolean).join(', '))}</td><td>${esc(g.contact||g.mobile)}</td><td><span class="tag ${g.pay==='approved'?'ok':g.pay==='cancelled'?'mute':'warn'}">${g.pay==='approved'?'Approved':g.pay==='cancelled'?'Cancelled':'Awaiting'}</span></td><td>${statusCell(g)}</td><td class="r">${act(g)}${g.pay==='pending'?`<button class="btn sm ghost" data-reg="${esc(id)}">Review payment</button>`:''} <button class="btn sm ghost" data-reg="${esc(id)}">Details</button></td></tr>`).join('')).join('')+'</tbody></table></div>'}
function drawPeople(){const q=$('#pq').value.trim().toLowerCase(),gn=$('#pg').value;
 const N=people.length,A=people.filter(g=>state(g)==='allocated').length,rd=people.filter(g=>inTab(g,'ready')).length,R=new Set(people.map(g=>g.regId)).size,pr=new Set(people.filter(g=>state(g)==='pending').map(g=>g.regId)).size,cap=sum(rooms.map(tot)),lf=sum(rooms.map(left));
 $('#stats').innerHTML=`<div class="kpi"><b>${R}</b><span>Registrations</span><small>${N} people in total</small></div><div class="kpi gold"><b>${rd}</b><span>Ready to allocate</span><small>payment approved</small></div><div class="kpi"><b>${A}</b><span>Allocated here</span><small>${people.filter(g=>state(g)==='elsewhere').length} at the other venue</small></div><div class="kpi"><b>${pr}</b><span>Awaiting payment</span><small>registrations</small></div><div class="kpi"><b>${lf}</b><span>Places left</span><small>of ${cap}</small></div><div class="kpi"><b>${people.filter(g=>g.dayOnly==='Yes').length}</b><span>Puja Day Only</span><small>no room needed</small></div><div class="kpi"><b>${people.filter(g=>g.dayOnly!=='Yes'&&g.nonStay).length}</b><span>Non Stay</span><small>General ${people.filter(g=>g.dayOnly!=='Yes'&&g.nonStay==='General').length}, Yuva Shakti ${people.filter(g=>g.dayOnly!=='Yes'&&g.nonStay==='Yuva').length}</small></div>`;
 const day=people.filter(g=>g.dayOnly==='Yes'),nsg=people.filter(g=>g.dayOnly!=='Yes'&&g.nonStay==='General'),nsy=people.filter(g=>g.dayOnly!=='Yes'&&g.nonStay==='Yuva'),cen=people.filter(g=>g.dayOnly!=='Yes'&&!g.nonStay&&isCenter(g)),ind=people.filter(g=>g.dayOnly!=='Yes'&&!g.nonStay&&!isCenter(g)),cnt=l=>[new Set(l.map(g=>g.regId)).size,l.length];if(!ptype)ptype=cen.length||!ind.length?'center':'individual';
 $('#types').innerHTML=[['center','Center registrations',cnt(cen)],['individual','Individual registrations',cnt(ind)],['dayonly','Puja Day Only',cnt(day)],['nsgen','Non Stay General',cnt(nsg)],['nsyuva','Non Stay Yuva Shakti',cnt(nsy)]].map(t=>`<button class="${ptype===t[0]?'on':''}" data-ty="${t[0]}"><b>${t[2][0]}</b>${t[1]}<small>${t[2][1]} people</small></button>`).join('');
 const base=people.filter(g=>(ptype==='dayonly'?g.dayOnly==='Yes':ptype==='nsgen'?(g.dayOnly!=='Yes'&&g.nonStay==='General'):ptype==='nsyuva'?(g.dayOnly!=='Yes'&&g.nonStay==='Yuva'):(g.dayOnly!=='Yes'&&!g.nonStay&&(ptype==='center')===isCenter(g)))&&(!gn||g.gender===gn)&&(!q||`${g.name} ${g.regId} ${g.pid} ${g.center} ${g.district} ${g.room} ${g.contact||''}`.toLowerCase().includes(q)));
 $('#tabs').innerHTML=tabs.map(t=>`<button class="${tab===t[0]?'on':''}" data-t="${t[0]}">${t[1]}<b>${base.filter(g=>inTab(g,t[0])).length}</b></button>`).join('');
 const nr=['dayonly','nsgen','nsyuva'].includes(ptype);$('#tabs').hidden=nr;const l=base.filter(g=>inTab(g,nr?'all':tab)),grp=new Map();l.forEach(g=>{if(!grp.has(g.regId))grp.set(g.regId,[]);grp.get(g.regId).push(g)});
 const regs=[...grp.entries()].sort((a,b)=>a[0].localeCompare(b[0])).map(([id,ms])=>[id,ms.sort((a,b)=>a.pid.localeCompare(b.pid,undefined,{numeric:true}))]),pmap=new Map(payments.map(x=>[x.regId,x]));
 $('#pcount').textContent=N?regs.length+' registrations, '+l.length+' people shown':'';
 const part=regs.slice(0,limit);
 $('#plist').innerHTML=!part.length?`<div class="tablewrap"><p class="empty">${N?'Nobody here.':'No registrations yet. They appear after the next sync.'}</p></div>`:['dayonly','nsgen','nsyuva'].includes(ptype)?dayTable(part):ptype==='center'?part.map(([id,ms])=>centerBlock(id,ms,pmap)).join(''):indivTable(part);
 $('#pmore').innerHTML=regs.length>limit?`<button class="btn ghost" id="mb">Show more (${regs.length-limit})</button>`:'';$('#syncb').hidden=!user}
$('#types').onclick=e=>{const b=e.target.closest('[data-ty]');if(b){ptype=b.dataset.ty;limit=40;drawPeople()}};$('#tabs').onclick=e=>{const b=e.target.closest('[data-t]');if(b){tab=b.dataset.t;limit=40;drawPeople()}};
$('#pmore').onclick=e=>{if(e.target.id==='mb'){limit+=40;drawPeople()}};$('#pq').oninput=$('#pg').onchange=()=>{limit=40;drawPeople()};
$('#syncb').onclick=async e=>{const b=e.currentTarget;b.disabled=true;b.textContent='Syncing...';try{const j=await call('sync',{});toast('Synced '+j.synced.total+' people ('+j.synced.added+' new).')}catch(err){toast(msg(err),'err')}finally{b.disabled=false;b.textContent='Sync registrations'}};

// ---------- Payments ----------
const ptabs=[['pending','Awaiting approval'],['approved','Approved'],['all','All']];
const proof=u=>/^https?:\/\//i.test(u)?`<a href="${esc(u)}" target="_blank" rel="noopener">proof</a>`:esc(u);
function drawPay(){const pend=payments.filter(x=>x.pay==='pending'),app=payments.filter(x=>x.pay==='approved'),q=$('#yq').value.trim().toLowerCase();
 $('#pstats').innerHTML=(()=>{const inr=x=>'&#8377;'+Math.round(x).toLocaleString('en-IN'),amt=x=>num(x.amount)||num(x.pSum),live=payments.filter(x=>x.pay!=='cancelled'),apAmt=sum(app.map(amt)),pdAmt=sum(pend.map(amt)),ppl=l=>sum(l.map(x=>x.names.length)),rec=sum(live.map(x=>num(x.received)));return `<div class="kpi gold"><b>${inr(apAmt)}</b><span>Total amount approved</span><small>${app.length} registrations &middot; ${ppl(app)} people</small></div><div class="kpi"><b>${inr(pdAmt)}</b><span>Yet to be approved</span><small>${pend.length} registrations &middot; ${ppl(pend)} people</small></div><div class="kpi"><b>${inr(apAmt+pdAmt)}</b><span>Total (approved + yet to be approved)</span><small>cancelled registrations excluded</small></div><div class="kpi"><b>${inr(rec)}</b><span>Recorded as received</span><small>as entered in the Payments sheet</small></div>`})();
 const base=payments.filter(x=>!q||`${x.regId} ${x.center} ${x.district} ${x.txn} ${x.names.join(' ')}`.toLowerCase().includes(q));
 $('#ptabs').innerHTML=ptabs.map(t=>`<button class="${ptab===t[0]?'on':''}" data-p="${t[0]}">${t[1]}<b>${base.filter(x=>t[0]==='all'||x.pay===t[0]).length}</b></button>`).join('');
 const l=base.filter(x=>ptab==='all'||x.pay===ptab);$('#ycount').textContent=l.length+' registrations';
 $('#ytb').innerHTML=l.length?l.map(x=>{const cen=/cent(er|re)|group/i.test(x.type||'');return `<tr><td><b>${esc(x.regId)}</b></td><td><span class="tag ${cen?'cen':'ind'}">${cen?'Center':'Individual'}</span></td><td>${esc([x.center,x.district].filter(Boolean).join(', '))}</td><td title="${esc(x.names.join(', '))}"><b>${x.names.length}</b>${x.c?`<br><small class="mut">${esc(brk(x.c))}</small>`:''}</td><td>&#8377;${esc(x.amount||x.pSum||0)}</td><td>&#8377;${esc(x.received||0)}</td><td>${esc(x.txn||'')} ${x.shot?proof(x.shot):''}</td><td><span class="tag ${x.pay==='approved'?'ok':x.pay==='cancelled'?'mute':'warn'}">${x.pay==='approved'?'Approved':x.pay==='cancelled'?'Cancelled':'Awaiting'}</span></td>
<td class="r" style="white-space:nowrap"><button class="btn sm ghost" data-reg="${esc(x.regId)}">View details</button> ${x.pay==='pending'?`<button class="btn sm ok" data-approve="${esc(x.regId)}">Approve</button>`:x.pay==='approved'?`<button class="btn sm danger" data-unapprove="${esc(x.regId)}">Undo</button>`:''}</td></tr>`}).join(''):'<tr><td colspan="9" class="empty">Nothing here.</td></tr>'}
$('#ptabs').onclick=e=>{const b=e.target.closest('[data-p]');if(b){ptab=b.dataset.p;drawPay()}};$('#yq').oninput=drawPay;

// ---------- Rooms ----------
const rlist=()=>{const q=$('#rq').value.trim().toLowerCase(),b=$('#rb').value,a=$('#ra').value,fl=$('#rf').value,gy=$('#rg').value;return rooms.filter(r=>(!b||r.building===b)&&(!a||(a==='free')===(left(r)>0))&&(!fl||r.level===fl)&&(!gy||r.geyser===gy)&&`${r.room} ${r.remarks} ${occ(r.id).map(x=>x.name).join(' ')}`.toLowerCase().includes(q))};
function drawRooms(){sel($('#rb'),'All buildings');$('.bulk').hidden=!user;const l=rlist(),T=sum(rooms.map(tot)),O=sum(rooms.map(r=>occ(r.id).length));
 $('#rstats').innerHTML=`<div class="kpi gold"><b>${T-O}</b><span>Places left</span><small>of ${T} capacity</small></div><div class="kpi"><b>${rooms.length}</b><span>Rooms and halls</span><small>${rooms.filter(r=>r.category!=='Hall').length} rooms, ${rooms.filter(r=>r.category==='Hall').length} halls</small></div><div class="kpi"><b>${rooms.filter(x=>x.level==='Ground').length}/${rooms.filter(x=>x.level==='First').length}</b><span>Ground / first floor</span><small>${rooms.filter(x=>x.geyser==='Yes').length} geyser yes, ${rooms.filter(x=>x.geyser==='No').length} no</small></div><div class="kpi"><b>${O}</b><span>Allocated</span><small>${pct(O,T)}% of capacity</small></div><div class="kpi"><b>${rooms.filter(r=>left(r)>0).length}</b><span>With space</span></div><div class="kpi"><b>${rooms.filter(r=>left(r)<=0).length}</b><span>Filled up</span></div><div class="kpi"><b>${rooms.filter(r=>!occ(r.id).length).length}</b><span>Empty</span></div>`;
 $('#rbld').innerHTML='<thead><tr><th>Building</th><th>Rooms / halls</th><th>Capacity</th><th>Allocated</th><th>Left</th><th>Filled up</th></tr></thead><tbody>'+blds().map(b=>{const rs=rooms.filter(r=>r.building===b),t=sum(rs.map(tot)),o=sum(rs.map(r=>occ(r.id).length));return `<tr><td><b>${esc(b)}</b></td><td>${rs.length}</td><td>${t}</td><td>${o}</td><td><b>${t-o}</b></td><td>${rs.filter(r=>left(r)<=0).length}</td></tr>`}).join('')+`<tr><td><b>Total</b></td><td>${rooms.length}</td><td>${T}</td><td>${O}</td><td><b>${T-O}</b></td><td>${rooms.filter(r=>left(r)<=0).length}</td></tr></tbody>`;
 $('#rcount').textContent=l.length+' rooms shown';
 $('#rtb').innerHTML=l.length?l.map(r=>{const o=occ(r.id),full=left(r)<=0;return `<tr><td>${esc(r.building)}</td><td><b>${esc(r.room)}</b>${r.remarks?`<br><small class="mut">${esc(r.remarks)}</small>`:''}</td><td>${esc(r.level||'-')}</td><td>${r.geyser==='Yes'?'<span class="tag ok">Yes</span>':r.geyser==='No'?'<span class="tag mute">No</span>':'-'}</td><td>${tot(r)}</td><td>${o.length}</td><td><span class="tag ${full?'bad':left(r)<=2?'warn':'ok'}">${full?'FILLED UP':left(r)+' left'}</span></td>
<td><div class="stay">${o.map(a=>`<a data-view="${esc(a.pid)}">${esc(a.name)} <i>${esc(ageCtr(a))}</i>${r.keyPid===a.pid?' (key)':''}</a>`).join('')||'<span class="mut">Empty</span>'}</div></td>
<td>${o.length&&user?`<select class="in k" data-key="${r.id}" aria-label="Key handed over first to"><option value="">Not handed over yet</option>${o.map(a=>`<option value="${esc(a.pid)}"${r.keyPid===a.pid?' selected':''}>${esc(a.name)} (${esc(ageCtr(a))})</option>`).join('')}</select>`:(o.length?esc((o.find(a=>a.pid===r.keyPid)||{}).name||'Not yet'):'')}</td>
<td class="r" style="white-space:nowrap">${user?`<button class="btn sm" data-fill="${r.id}"${full?' disabled':''}>Allocate people</button> `:''}${o.length&&user?`<button class="btn sm ${full?'gold':'ghost'}" data-dl="${r.id}">Download PDF</button> `:''}${user?`<button class="btn sm ghost" data-edit="${r.id}">Edit</button>`:''}</td></tr>`}).join(''):'<tr><td colspan="10" class="empty">No rooms match.</td></tr>'}
[$('#rq'),$('#rb'),$('#ra'),$('#rf'),$('#rg')].forEach(e=>e.oninput=drawRooms);$('#bb').innerHTML=opts(BL);
document.addEventListener('click',e=>{const b=e.target.closest('[data-dl]');if(b&&user)roomPdf(roomOf(b.dataset.dl))});
document.addEventListener('change',async e=>{const id=e.target.dataset&&e.target.dataset.key;if(!id||!user)return;try{await call('setKey',{roomId:id,pid:e.target.value});toast(e.target.value?'Key hand-over saved.':'Key hand-over cleared.')}catch(err){toast(msg(err),'err')}});
const ed=$('#edlg');ed.addEventListener('click',e=>{if(e.target===ed)ed.close()});
document.addEventListener('click',e=>{const b=e.target.closest('[data-edit]');if(!b||!user)return;const r=roomOf(b.dataset.edit);$('#eid').value=r.id;$('#et').textContent=rlabel(r);$('#eb').innerHTML=opts([...new Set([...BL,r.building])]);$('#eb').value=r.building;$('#eg').value=r.gender||'';$('#e1').value=r.beds;$('#e2').value=r.floor;$('#e3').value=r.max;$('#er').value=r.remarks||'';$('#eL').value=r.level||'';$('#eY').value=r.geyser||'';ed.showModal()});
$('#ec').onclick=()=>ed.close();
$('#ef').onsubmit=async e=>{e.preventDefault();const r=roomOf($('#eid').value),n=k=>Math.max(0,Math.floor(Number($(k).value)||0)),gr=$('#eg').value;if(gr&&occ(r.id).some(a=>a.gender!==gr))return toast('Current guests do not match that gender rule.','err');
 try{await call('editRoom',{id:r.id,building:$('#eb').value,beds:n('#e1'),floor:n('#e2'),max:n('#e3'),gender:gr,level:$('#eL').value,geyser:$('#eY').value,remarks:$('#er').value.trim()});ed.close();toast('Room updated.')}catch(err){toast(msg(err),'err')}};
$('#bapply').onclick=async()=>{const l=rlist(),b=$('#bb').value;if(!l.length||!confirm('Set building to "'+b+'" for the '+l.length+' rooms shown?'))return;try{await call('bulkBuilding',{ids:l.map(r=>r.id),building:b});$('#rb').value='';toast('Building updated for '+l.length+' rooms.')}catch(err){toast(msg(err),'err')}};

// ---------- pick people for a room ----------
const pdlg=$('#pdlg');let pr=null,pick=new Set();pdlg.addEventListener('click',e=>{if(e.target===pdlg||e.target.closest('[data-pclose]'))pdlg.close()});
document.addEventListener('click',e=>{const b=e.target.closest('[data-fill]');if(!b||!user||b.disabled)return;pr=b.dataset.fill;pick=new Set();const r=roomOf(pr);
 $('#pbody').innerHTML=`<div class="dh"><div><small>${esc(r.building)}</small><h3>${esc(r.room==='Hall'?'Hall':'Room '+r.room)}</h3></div><button class="x" data-pclose aria-label="Close">&times;</button></div><p class="hint" id="pkn"></p><input id="pks" class="in" type="search" placeholder="Search approved people" aria-label="Search people"><div class="pick" id="pkl"></div><button class="btn ok" id="pkgo">Allocate</button>`;
 $('#pks').oninput=drawPick;$('#pkl').onchange=e=>{const c=e.target;if(c.checked)pick.add(c.value);else pick.delete(c.value);drawPick()};
 $('#pkgo').onclick=async()=>{try{const j=await call('allocate',{pids:[...pick],roomId:pr});pdlg.close();toast(j.count+' allocated. '+j.rem+' place(s) left.')}catch(err){toast(msg(err),'err')}};drawPick();pdlg.showModal()});
function drawPick(){const r=roomOf(pr);if(!r)return;const lf=left(r),q=$('#pks').value.trim().toLowerCase();
 const cand=people.filter(g=>state(g)==='ready'&&(!r.gender||g.gender===r.gender)&&(!q||`${g.name} ${g.regId} ${g.center}`.toLowerCase().includes(q))).sort((a,b)=>(a.needs==='No')-(b.needs==='No')||a.regId.localeCompare(b.regId)||a.pid.localeCompare(b.pid,undefined,{numeric:true})).slice(0,200);
 $('#pkn').innerHTML=`<b>${lf}</b> place(s) left &middot; <b>${pick.size}</b> selected${r.gender?' &middot; '+r.gender+' only':''}`;
 $('#pkl').innerHTML=cand.length?cand.map(g=>`<label class="pk${!pick.has(g.pid)&&pick.size>=lf?' off':''}"><input type="checkbox" value="${esc(g.pid)}"${pick.has(g.pid)?' checked':''}${!pick.has(g.pid)&&pick.size>=lf?' disabled':''}><span><b>${esc(g.name)}</b>${g.age?` <i class="pka">${esc(g.age)} yrs</i>`:''} <i class="pkc">${esc(g.center||g.district||'-')}</i><small>${esc(g.pid)}${g.gender?' &middot; '+esc(g.gender):''}</small></span></label>`).join(''):'<p class="empty">No approved people waiting for a room.</p>';
 $('#pkgo').disabled=!pick.size||pick.size>lf;$('#pkgo').textContent=pick.size?'Allocate '+pick.size+' here':'Allocate'}

function redraw(fromShow){if(!started||!user)return;if(view==='people')drawPeople();else if(view==='rooms')drawRooms();else if(view==='pay')drawPay();if(!fromShow)show();if(dlg.open)renderDlg();if(rdlg.open)renderReg();if(pdlg.open)drawPick()}
async function begin(){if(!user){show();return}if(!rooms.length){$('#load').hidden=false;$('#load').innerHTML='<div class="panel"><h2>Biswanath rooms not added yet</h2><p>Run <b>addBiswanathRooms</b> once in the Google Sheet script. See SETUP.md.</p></div>';return}started=true;$('#load').hidden=true;show()}
let busy=false;async function tick(){if(busy||!user||document.hidden)return;busy=true;try{if(await pull())redraw()}catch(e){}finally{busy=false}}
(async()=>{try{if(token)await pull()}catch(e){if(token)toast('Could not reach the server. '+msg(e),'err')}await begin();setInterval(tick,10000);setInterval(()=>{if(!user&&!document.hidden)loadB(true)},30000)})();
})();
