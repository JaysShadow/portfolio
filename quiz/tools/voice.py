#!/usr/bin/env python3
"""Records the quiz host's voice (polished big city Indian English, as in Mumbai or Delhi; no regional accent; an original voice, not a copy of a real person) for every question that has no recording yet.
   pip install --break-system-packages kokoro-onnx soundfile librosa pyworld cryptography   (ffmpeg is needed too)
   QUIZ_CODE=xxxx python3 voice.py                      record what is missing, delete what is no longer needed
   QUIZ_CODE=xxxx python3 voice.py lex names.txt        first add Indian names, one per line: Name=देवनागरी
Recordings are encrypted, because this repository is public. Never commit them, or the names, in plain text.
The speech model (Kokoro, Apache 2.0) is downloaded once from GitHub into ~/.cache/quiz-voice."""
import os,sys,re,json,gzip,hashlib,subprocess,urllib.request
import numpy as np
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
H=os.environ.get('QUIZ_HOST') or os.path.join(os.path.dirname(os.path.abspath(__file__)),'../host');V=H+'/v'
code=re.sub('[^A-Z0-9]','',os.environ.get('QUIZ_CODE','').upper()) or sys.exit('Set QUIZ_CODE')
kd=lambda s:hashlib.pbkdf2_hmac('sha256',code.encode(),s,600000,32);VK=AESGCM(kd(b'quiz-night-voice'))
def unlock(f):b=open(f,'rb').read();return gzip.decompress(AESGCM(kd(b[:16])).decrypt(b[16:28],b[28:],None)).decode()
def put(f,d):iv=os.urandom(12);open(f,'wb').write(iv+VK.encrypt(iv,d,None))
def take(f):b=open(f,'rb').read();return VK.decrypt(b[:12],b[12:],None)
os.makedirs(V,exist_ok=True);LF=V+'/names.bin';LEX=json.loads(take(LF)) if os.path.exists(LF) else {}
if sys.argv[1:2]==['lex']:
    for l in re.split(r'[\n|]',open(sys.argv[2],encoding='utf8').read()):
        a,_,b=l.partition('=')
        if a.strip() and b.strip():LEX[a.strip()]=b.strip()
    put(LF,json.dumps(LEX,ensure_ascii=False).encode());print(len(LEX),'names')
C=os.path.expanduser('~/.cache/quiz-voice');os.makedirs(C,exist_ok=True)
for f in('kokoro-v1.0.onnx','voices-v1.0.bin'):
    if not os.path.exists(C+'/'+f):urllib.request.urlretrieve('https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/'+f,C+'/'+f+'.part');os.rename(C+'/'+f+'.part',C+'/'+f)
import librosa
from kokoro_onnx import Kokoro
from kokoro_onnx.tokenizer import Tokenizer
K=Kokoro(C+'/kokoro-v1.0.onnx',C+'/voices-v1.0.bin');T=Tokenizer();VO=(K.voices['hm_omega']*.5+K.voices['hm_psi']*.25+K.voices['am_michael']*.25).astype(np.float32)
def en(t):
    # educated city Indian English: British base, pure long vowels, clear r, ordinary t and d
    p=T.phonemize(t,'en-gb')
    for a,b in(('eɪ','eː'),('əʊ','oː'),('ɜː','əɹ'),('ɹɹ','ɹ')):p=p.replace(a,b)
    return p
low={k.lower():v for k,v in LEX.items()};RX=re.compile(r"(?<![A-Za-z])("+'|'.join(map(re.escape,sorted(LEX,key=len,reverse=True)))+r")('s)?(?![A-Za-z])") if LEX else None
def clean(t):
    t=re.sub(r'₹([\d.,]+)( lakh| crore)?',r'\1\2 rupees',t);t=re.sub(r'(?<=\d) m\b',' metres',t)
    t=re.sub(r'\b([A-Z])\. (?=[A-Z])',r'\1 ',t.replace('M.S.','MS').replace('Dr.','Doctor').replace('St.','Saint').replace('"','').replace('&','and').replace('’',"'"))
    t=re.sub(r'\b([A-Z]{2,5})(?=\b|s\b)',lambda m:m[1] if m[1] in('BAFTA','NOTA','FIFA','RAM','RRR') else ' '.join(m[1]),t);return t.replace('RRR','R R R')
def ph(t):
    o='';t=clean(t);i=0
    for m in RX.finditer(t) if RX else []:
        o+=seg(t[i:m.start()])+' '+T.phonemize(low[m[1].lower()],'hi').strip()+('z' if m[2] else '');i=m.end()
    o+=seg(t[i:]);return re.sub(r'\s+([?.!,;:])',r'\1',re.sub(r'\s+',' ',o)).strip()
def seg(s):
    if not re.search(r'\w',s):return s
    m=re.match(r'^(\W*)(.*?)(\W*)$',s,re.S);return m[1]+' '+en(m[2])+m[3]
def ask(x,sr):
    # a real question tone: the last half second turns upwards instead of falling
    import pyworld as pw
    x=x.astype(np.float64);f,t=pw.dio(x,sr,f0_floor=60,f0_ceil=380);f=pw.stonemask(x,f,t,sr);v=np.where(f>0)[0]
    if len(v)<20:return x.astype(np.float32)
    e=v[-1];n=min(90,int((e-v[0])*.6));a=e-n;base=np.median(f[v]);g=f.copy()
    if n<12:return x.astype(np.float32)
    st=f[v[v>=a][0]]
    for i in range(a,e+1):
        if f[i]>0:
            u=(i-a)/n;goal=max(min(st,base*1.05),base*.92)*(1+.42*max(0,u-.25)/.75);w=min(1,u*4);g[i]=f[i]*(1-w)+goal*w
    y=pw.synthesize(g,pw.cheaptrick(x,f,t,sr),pw.d4c(x,f,t,sr),sr)[:len(x)]
    k=max(0,int(t[a]*sr));y=np.pad(y,(0,len(x)-len(y)));r=min(int(.02*sr),len(x)-k);m=np.zeros(len(x));m[k:k+r]=np.linspace(0,1,r);m[k+r:]=1
    return (x*(1-m)+y*m).astype(np.float32)
LET=dict(A='ˈeː',B='bˈiː',C='sˈiː',D='dˈiː')
def speak(parts,out):
    a=[]
    for t,gap,sp in parts:
        p=(LET[t[1]]+', '+ph(t[3:]) if t[0]=='#' else ph(t));p=p[:500]
        if t.startswith('#D'):p='ɔːr, '+p
        x,sr=K.create(p,voice=VO,speed=sp*1.1,is_phonemes=True);x,_=librosa.effects.trim(x,top_db=40)
        if t.endswith('?'):x=ask(x,sr)
        a+=[x,np.zeros(int(gap*sr),np.float32)]
    x=np.concatenate(a);x=x/max(np.abs(x).max(),.01)*.9
    r=subprocess.run(['ffmpeg','-v','error','-f','f32le','-ar','24000','-ac','1','-i','-','-af','loudnorm=I=-15:TP=-1.5:LRA=9','-ar','48000','-c:a','libopus','-b:a','28k','-f','ogg','-'],input=x.astype('<f4').tobytes(),capture_output=True,check=True).stdout;put(out,r)
dot=lambda t:t if t[-1] in '.?!' else t+'.'
W1='zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split();W10='x x twenty thirty forty fifty sixty seventy eighty ninety'.split()
def words(n):  # Indian style: one lakh, fifty two thousand, five hundred and thirteen
    if n<20:return W1[n]
    if n<100:return W10[n//10]+(' '+W1[n%10] if n%10 else '')
    for d,w in((10**7,'crore'),(10**5,'lakh'),(1000,'thousand'),(100,'hundred')):
        if n>=d:return words(n//d)+' '+w+((' and ' if n%d<100 else ' ')+words(n%d) if n%d else '')
MON='January February March April May June July August September October November December'.split()
def spoken(q):
    if q['ty']=='date':y,m,d=map(int,q['c'].split('-'));return f'{d} {MON[m-1]} {y}'
    return words(q['c']) if q['c']>999 else str(q['c'])
def lines(q):
    r=q['o'][q['c']] if q['o'] else spoken(q);t=q['ty'];Q=None
    if t=='tf':Q=[(dot(q['q']),.45,.95),('True, or false?',.1,.95)]
    elif t in('num','date'):Q=[(q['q'],.4,.95),(f"Give me your closest {'date' if t=='date' else 'number'}.",.1,.95)]
    elif t not in('tune','vid'):Q=[('Which film do these emojis show?' if t=='emo' else dot(q['q']),.5,.95)]+[('#%s %s%s'%('ABCD'[i],o,'?' if i==3 else ','),.24,1.) for i,o in enumerate(q['o'])]
    A=None if t=='tune' else [('It is '+r.lower()+'.',.3,.95),(dot(q['ds']),.1,1.)] if t=='tf' and q['ds'] else [('It is '+r.lower()+'.',.1,.95)] if t=='tf' else [('The odd one out is, '+r+'.',.3,.95),(dot(q['ds']),.1,1.)] if t=='odd' else [('The correct answer is, '+r+'.',.1,.95)]
    return Q,A
one=lambda *t:[(x,.35,.95) for x in t]
G={'hello':one('Hello hello! Welcome to the Thook Group Quiz Night.','I will ask the questions. You will answer on your phone.','Please stay on the quiz. If you leave it during a question, you cannot answer that question.','So, shall we begin?'),
 'tie':one('And now, the tie-breaker!','Everybody gives me one guess. The closest one wins.','If scores are level, this will decide it. Are you ready?'),'board':one("Let us look at the scores."),'lead':one('So, who is in the lead? Here it is.'),'level':one('Oh! It is level at the top!'),'drum':one('And the winner is'),'win':one('Congratulations! Very well played.'),
 'tune':one('Listen carefully.','Which song is this?'),'back':one('This one is playing backwards.','Which song is it?'),'vid':one('Watch carefully.','Which film is this?'),
 'go':one('Your time starts now.'),'ans':one('What is your answer?'),'think':one('Think carefully.'),'n1':one('Here is your first question.'),'n30':one('And now, the last question.')}
for i,r in enumerate(['one','two','three','four','five','six']):G[f'k{i+1}']=one(f'Round {r}.' if i<5 else 'Round six. This is the last round.','Five questions.')
for i in range(2,30):G[f'n{i}']=one(f'Question number {i}.')
J={'_'+k:v for k,v in G.items()}
for q in json.loads(unlock(H+'/bank.bin')):
    if q.get('u'):continue
    a,b=lines(q)
    if a:J[q['id']+'q']=a
    if b:J[q['id']+'a']=b
todo=[k for k in J if not os.path.exists(f'{V}/{k}.bin')];old=[f for f in os.listdir(V) if f!='names.bin' and f[:-4] not in J]
for f in old:os.remove(V+'/'+f)
print(len(todo),'to record,',len(old),'removed',flush=True)
if len(todo)>300 and not os.environ.get('VOICE_ALL'):sys.exit('More than 300 missing: another session is recording them. Leave the voice alone.')
if os.environ.get('VOICE_BACK'):todo.reverse()  # a second copy started with VOICE_BACK=1 works from the other end
for n,k in enumerate(todo):
    if os.path.exists(f'{V}/{k}.bin'):continue
    speak(J[k],f'{V}/{k}.bin')
    if n%50==49:print(n+1,flush=True)
print('done',len(os.listdir(V))-1,'recordings')
