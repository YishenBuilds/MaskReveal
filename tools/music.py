# 32 秒原创配乐（numpy 合成，无外部素材），与 out/audio_v2.wav 的音效混合 → out/audio_music.wav
# 133.33 拍/分：每拍 0.45 秒、每小节 1.8 秒，小节线正好落在 5.0 / 21.2 / 23.0 / 24.8 / 26.6 秒的切镜上
import re, subprocess, wave
import numpy as np
SR=48000; N=32*SR; T=np.arange(N)/SR; B=.45; rng=np.random.default_rng(7)
def ramp(a,b): p=np.clip((T-a)/(b-a),0,1); return p*p*(3-2*p)
def filt(x,lo=0,hi=1e9):
    f=np.fft.rfftfreq(len(x),1/SR); return np.fft.irfft(np.fft.rfft(x)/(1+(lo/np.maximum(f,1))**4)/(1+(f/hi)**4),len(x))
def tr(): return np.zeros((N,2))
def put(b,at,s,g=1,pan=0):
    i=int(round(at*SR)); n=min(len(s),N-i)
    if n>0: b[i:i+n,0]+=s[:n]*g*np.sqrt((1-pan)/2)*1.414; b[i:i+n,1]+=s[:n]*g*np.sqrt((1+pan)/2)*1.414
def hz(m): return 440*2**((m-69)/12)
def saw(f,t,k=14): return sum(np.sin(2*np.pi*f*h*t)/h for h in range(1,k) if f*h<16000)
def pluck(m,d=.5,br=1.0):
    t=np.arange(int(d*SR))/SR; f=hz(m)
    return sum(np.sin(2*np.pi*f*h*t)/h**1.3*np.exp(-t*(5+h*3.2/br)) for h in range(1,9))*np.clip(t/.003,0,1)
def bass(m,d):
    t=np.arange(int(d*SR))/SR; f=hz(m); e=np.clip(t/.006,0,1)*np.clip((d-t)/.03,0,1)*np.exp(-t*2.2)
    return np.tanh(1.6*(np.sin(2*np.pi*f*t)+.45*np.sin(4*np.pi*f*t)+.2*np.sin(6*np.pi*f*t)))*e
def kick():
    t=np.arange(int(.32*SR))/SR; f=48+130*np.exp(-t/.028)
    return np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t/.11)*np.clip(t/.001,0,1)
def noise(d,lo,hi,dec): n=int(d*SR); return filt(rng.standard_normal(n),lo,hi)*np.exp(-np.arange(n)/SR/dec)
K=kick(); HAT=noise(.09,6500,14000,.018); OH=noise(.25,6000,13000,.07); CL=noise(.25,900,5200,.055)
CR=noise(2.2,3500,12000,.7)
pad,arp,bs,dr,hh=tr(),tr(),tr(),tr(),tr()
def padc(a,b,ms,g,cut):
    i,j=int(a*SR),min(N,int((b+.5)*SR)); t=np.arange(j-i)/SR
    e=np.clip(t/.25,0,1)*np.clip((b+.5-a-t)/.5,0,1)
    for ch,d in enumerate((-.0022,.0022)):
        x=sum(saw(hz(m)*(1+d),t+.13*k,10)+saw(hz(m)*(1-d*.6),t+.31*k,10) for k,m in enumerate(ms))
        pad[i:j,ch]+=filt(x,120,cut)*e*g
# 1.4–17.2 秒：A 小调悬念，逐段加料
bar0=1.4
prog=[(57,60,64),(53,57,60),(57,60,64),(52,56,59)]
for k in range(9):
    a=bar0+1.8*k; ms=prog[k%4]; padc(a,min(a+1.8,17.0),ms,.022+.0015*k,500+130*k)
    if k>=2:                                             # 5.0 起：分解和弦
        seq=[ms[0],ms[2],ms[1]+12,ms[2],ms[0]+12,ms[2],ms[1]+12,ms[2]]
        for s,m in enumerate(seq):
            at=a+s*B/2
            if at<17.1: put(arp,at,pluck(m+12,.5,.7+.12*k),.10+.008*k,(-.35,.35)[s%2])
        for s in range(4):                               # 低音脉冲
            if a+s*B<17: put(bs,a+s*B,bass(ms[0]-24,.36),.15)
    if k>=4:                                             # 8.6 起：踩镲
        for s in range(8):
            if a+s*B/2<17: put(hh,a+s*B/2,HAT,.05 if s%2 else .028,.15)
    if k>=5:                                             # 10.4 起：半速底鼓
        for s in (0,2):
            if a+s*B<17: put(dr,a+s*B,K,.42)
# 17.2–20.8 扫描揭脸：越来越密的鼓点 + 上升噪声，20.8 骤停
for k in range(8):
    at=17.6+k*B-.0
    if at<20.75: put(dr,at,K,.32+.02*k); put(bs,at,bass(33,.34),.15)
t=17.6
while t<20.75:
    p=(t-17.6)/3.2; put(arp,t,pluck(69+(0,3,7,10)[int(round((t-17.6)/(B/4)))%4],.3,1+1.5*p),.05+.09*p,(-.4,.4)[int(round((t-17.6)/(B/4)))%2]); t+=B/4
i,j=int(17.2*SR),int(20.8*SR); u=np.linspace(0,1,j-i); r=filt(rng.standard_normal(j-i),900,7000)*u**2.4*.09
hh[i:j,0]+=r; hh[i:j,1]+=np.roll(r,200); padc(17.0,20.5,(57,64,70),.022,900)
# 21.2 起：A 大调落下，A / B / C 每版一个和弦；26.6 收尾三小节
bars=[(21.2,(57,61,64,71),33),(23.0,(54,57,61,69),30),(24.8,(50,57,61,66),38),(26.6,(57,61,64,71),33),(28.4,(50,57,61,64),38),(30.2,(57,61,64,69),33)]
hook=[(0,76),(1.5,73),(2,71),(3,73)],[(0,73),(1.5,69),(2,68),(3,69)],[(0,69),(1.5,73),(2,74),(3,76)],[(0,81),(1.5,76),(2,73),(3,76)],[(0,78),(1.5,76),(2,73),(3,71)],[(0,73)]
for k,(a,ms,root) in enumerate(bars):
    last=k==5; padc(a,a+1.8,ms,.036,3200)
    for b_,m in hook[k]: put(arp,a+b_*B,pluck(m,1.1,2.2),.26); put(arp,a+b_*B+B*.75,pluck(m,.8,1.3),.075,.5)
    put(hh,a,CR,.07 if k in(0,3,5) else .03)
    if last: put(dr,a,K,.6); put(bs,a,bass(root,1.5),.26); continue
    for s in range(8):
        put(bs,a+s*B/2,bass(root+(12 if s in(3,6) else 0),.2),.24 if s else .27)
        put(hh,a+s*B/2,OH if s%2 else HAT,.05 if s%2 else .04,-.15)
        put(arp,a+s*B/2,pluck(ms[(0,2,1,3)[s%4]]+12,.4,1.2),.06,(-.5,.5)[s%2])
    for s in range(4):
        put(dr,a+s*B,K,.62)
        if s%2: put(hh,a+s*B,CL,.17)
# 侧链：底鼓一响，铺底和低音让一下
sc=np.ones(N)
for a in [bars[k][0]+s*B for k in range(5) for s in range(4)]:
    i=int(a*SR); n=int(.3*SR); sc[i:i+n]=np.minimum(sc[i:i+n],.35+.65*np.linspace(0,1,n)**1.4)[:len(sc[i:i+n])]
m=pad*sc[:,None]+arp+bs*(.3+.7*sc[:,None])+dr+hh
# 简单混响（分解和弦、铺底）
n=int(1.6*SR); ir=np.stack([filt(rng.standard_normal(n),250,6000)*np.exp(-np.arange(n)/SR/.42) for _ in range(2)],1); ir/=np.sqrt((ir**2).sum(0))
L=N+n
for ch in range(2): m[:,ch]+=.22*np.fft.irfft(np.fft.rfft(arp[:,ch]+.5*pad[:,ch],L)*np.fft.rfft(ir[:,ch],L),L)[:N]
gate=1-ramp(20.8,20.9)*(1-ramp(21.17,21.2)); m*=(.01+.99*gate)[:,None]
fx=np.frombuffer(wave.open('out/audio_v2.wav').readframes(N),'<i2').reshape(-1,2)/32768
rms=lambda x:np.sqrt((x**2).mean())
m/=np.abs(m).max(); fx=fx/np.abs(fx).max()
mix=(m*1.0+fx*.55)*(ramp(0,.05)*(1-ramp(31.3,31.97)))[:,None]
def write(x):
    with wave.open('out/audio_music.wav','wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(x,-1,1)*32767).round().astype('<i2').tobytes())
def meas():
    s=subprocess.run('ffmpeg -hide_banner -nostats -i out/audio_music.wav -af ebur128=peak=true -f null -',shell=True,capture_output=True,text=True).stderr; s=s[s.rindex('Summary:'):]
    return float(re.search(r'I:\s+(-?[\d.]+)',s)[1]),float(re.search(r'Peak:\s+(-?[\d.]+)',s)[1])
g=1.0; mix/=np.abs(mix).max()
for _ in range(5):                                       # 软饱和压峰值，响度对到 -14 LUFS
    y=np.tanh(mix*g)*.84; write(y); l,p=meas(); g*=10**((-14-l)/20)
print('LUFS',l,'peak',p,'g',round(g,2))
print('逐段响度(dB):',[(k*2,round(20*np.log10(rms(y[k*2*SR:(k+1)*2*SR])+1e-9),1)) for k in range(16)])
print('音乐/音效 RMS 比 17–21s',round(rms(m[17*SR:21*SR])/(rms(fx[17*SR:21*SR])*.55),2))
