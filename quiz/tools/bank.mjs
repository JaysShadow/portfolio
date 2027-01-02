// Question bank for the quiz. The bank is encrypted; the host code unlocks it.
//   QUIZ_CODE=xxxx node bank.mjs stats            how many questions are in each category
//   QUIZ_CODE=xxxx node bank.mjs list [category]  every question and answer, to avoid repeats
//   QUIZ_CODE=xxxx node bank.mjs check file.txt   test new lines without saving
//   QUIZ_CODE=xxxx node bank.mjs add file.txt     add new lines, and drop expired ones
//   QUIZ_CODE=xxxx node bank.mjs retire ids.txt  take used questions out of play (they stay listed, so they are never written again)
//   QUIZ_CODE=xxxx node bank.mjs drop file.txt    remove questions, one id per line
// Line format, see README.md:  category|type|question|correct|wrong;wrong;wrong|short fact|expiry|media
import fs from 'fs';import path from 'path';import zlib from 'zlib';import crypto from 'crypto';import {fileURLToPath} from 'url';
const F=process.env.QUIZ_BANK||path.join(path.dirname(fileURLToPath(import.meta.url)),'../host/bank.bin');
const code=(process.env.QUIZ_CODE||'').toUpperCase().replace(/[^A-Z0-9]/g,'');if(!code){console.error('Set QUIZ_CODE');process.exit(1)}
const key=s=>crypto.pbkdf2Sync(code,s,600000,32,'sha256');
const load=()=>{if(!fs.existsSync(F))return[];const b=fs.readFileSync(F),d=crypto.createDecipheriv('aes-256-gcm',key(b.subarray(0,16)),b.subarray(16,28));d.setAuthTag(b.subarray(-16));return JSON.parse(zlib.gunzipSync(Buffer.concat([d.update(b.subarray(28,-16)),d.final()])))};
const save=a=>{const s=crypto.randomBytes(16),iv=crypto.randomBytes(12),c=crypto.createCipheriv('aes-256-gcm',key(s),iv),e=Buffer.concat([c.update(zlib.gzipSync(JSON.stringify(a),{level:9})),c.final()]);fs.writeFileSync(F,Buffer.concat([s,iv,e,c.getAuthTag()]))};
const CATS=['films','songs','tv','series','stars','fashion','cars','tech','stocks','memes','cricket','brands','foodie','world','slang','desi','netas','extra','tie'],TY=['mcq','tf','odd','emo','map','vid','tune','num','date'];
const STOP=new Set('which what where when does film with that this from have most first world india indian country city state many called known name whose their there'.split(' '));
const norm=t=>t.toLowerCase().replace(/[^\p{L}\p{N}\p{Extended_Pictographic}]+/gu,' ').trim();
const idOf=q=>crypto.createHash('sha256').update(norm(q.q)+'|'+(['odd','map','vid','tune'].includes(q.ty)?norm([...q.o].sort().join(' ')):'')+'|'+(q.img?q.o[q.c]:q.m||'')).digest('hex').slice(0,10);
const today=new Date().toISOString().slice(0,10);
const parse=(file,have)=>{const out=[],bad=[],seen=new Set(have.map(q=>q.id));
  const key=q=>new Set(norm(q.q).split(' ').filter(w=>w.length>3&&!STOP.has(w))),near=q=>{if(q.ty==='num'||q.ty==='date'||q.ty==='map'||q.ty==='odd')return;const a=key(q),r=q.o.length?norm(q.o[q.c]):'';return [...have,...out].find(p=>{if(p.ty==='map'||p.ty==='odd')return;const b=key(p),n=[...a].filter(w=>b.has(w)).length;return n&&n/Math.max(1,Math.min(a.size,b.size))>=(p.o.length&&q.ty!=='tf'&&norm(p.o[p.c])===r?.5:.8)&&n>(p.o.length&&norm(p.o[p.c])===r?1:2)})};
  fs.readFileSync(file,'utf8').split('\n').forEach((l,n)=>{if(!l.trim()||l.startsWith('#'))return;const E=m=>bad.push(`line ${n+1}: ${m}: ${l.slice(0,90)}`);
    const [cat,ty,q,right,wrong='',ds='',x='',m='']=l.split('|').map(t=>t.trim());
    if(!CATS.includes(cat))return E('unknown category');if(!TY.includes(ty))return E('unknown type');if(!q||!right)return E('question or answer missing');
    if((cat==='tie')!==['num','date'].includes(ty))return E('tie questions must be num or date');
    if(q.length>110)return E('question over 110 characters');const mx=['tf','odd'].includes(ty)?85:300;if(ds.length>mx)return E(`fact over ${mx} characters`);if(x&&!/^\d{4}-\d\d-\d\d$/.test(x))return E('bad expiry date');
    if(['map','vid','tune'].includes(ty)&&!m)return E('media types need media');if(ty==='map'&&m[0]!=='@'&&!/^[^~]+\.(jpe?g|png)~.+/i.test(m))return E('a photo needs: file name on Wikimedia Commons~author, licence');
    let o,c;if(ty==='num'){o=[];c=+right;if(!Number.isInteger(c)||c<0||c>999999999)return E('tie answer must be a whole number from 0 to 999999999, without commas')}
    else if(ty==='date'){o=[];c=right;if(!/^\d{4}-\d\d-\d\d$/.test(c)||isNaN(Date.parse(c))||new Date(c).toISOString().slice(0,10)!==c)return E('date answer must be YYYY-MM-DD')}
    else if(ty==='tf'){if(!['True','False'].includes(right))return E('answer must be True or False');o=['True','False'];c=o.indexOf(right)}
    else{const w=wrong.split(';').map(t=>t.trim()).filter(Boolean);if(w.length!==3)return E('needs exactly 3 wrong options');o=[right,...w];if(new Set(o.map(norm)).size!==4)return E('options repeat');if(o.some(t=>t.length>34))return E('option over 34 characters');
      for(let i=3;i>0;i--){const j=crypto.randomInt(i+1);[o[i],o[j]]=[o[j],o[i]]}c=o.indexOf(right)}
    const it={cat,ty,q,o,c,ds};if(x)it.x=x;if(m[0]==='@'){it.img=fs.readFileSync(m.slice(1),'utf8').replace(/<!--.*?-->/gs,'').replace(/>\s+</g,'><').trim();it.m='@'}else if(m)it.m=m;it.id=idOf(it);if(seen.has(it.id))return E('already in the bank');if(!x)it.d=today;else it.d=today;const nr=near(it);if(nr)return E('too close to: '+nr.q);seen.add(it.id);out.push(it)});return[out,bad]};
const stats=a=>{const all=a;a=a.filter(q=>!q.u);for(const c of CATS)console.log(c.padEnd(9),String(a.filter(q=>q.cat===c).length).padStart(4));console.log('total    ',String(a.length).padStart(4));console.log('retired  ',String(all.length-a.length).padStart(4))};
const [cmd,arg]=process.argv.slice(2),all=load();
if(cmd==='stats')stats(all);
else if(cmd==='list')all.filter(q=>!arg||q.cat===arg).forEach(q=>console.log([q.cat,q.ty,q.q,['num','date'].includes(q.ty)?q.c:q.o[q.c],q.ty==='odd'?q.o.join(', '):'',q.x||'',q.u?'retired':''].join(' | ')));
else if(cmd==='check'||cmd==='add'){const[n,bad]=parse(arg,all);bad.forEach(b=>console.log(b));console.log(n.length,'good,',bad.length,'rejected');if(cmd==='add'&&n.length){const keep=all.filter(q=>!q.x||q.x>today);console.log('expired and removed:',all.length-keep.length);save([...keep,...n]);stats([...keep,...n])}if(bad.length)process.exitCode=2}
else if(cmd==='retire'){const d=new Set(fs.readFileSync(arg,'utf8').split(/[\s,]+/));let n=0;all.forEach(q=>{if(d.has(q.id)&&!q.u){q.u=today;delete q.img;n++}});if(n)save(all);console.log('retired now',n);stats(all)}
else if(cmd==='drop'){const d=new Set(fs.readFileSync(arg,'utf8').split(/\s+/)),k=all.filter(q=>!d.has(q.id));console.log('removed',all.length-k.length);save(k);stats(k)}
else console.log('Use: stats, list, check or add');
