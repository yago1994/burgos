"""Original 96-second cues. Shared stems limit downloads along the walk."""
import sys
import json
from score import OUT, SR, time, TAU, rng, np, room, noise, add, pipe, pluck, subprocess

BEDS = {
    'intro': ['trees'], 'miranda':['court','vihuela'], 'santamaria':['river','organ'],
    'cid':['horses','low'], 'cordon':['quill','consort'], 'sanjuan':['stream','choir'],
    'haro':['harbour'], 'capitania':['room'], 'sangil':['court','choir'], 'flora':['garden'],
    'tenebregosa':['workshop'], 'esteban':['gate','dance'], 'retablo':['hill'], 'mirador':['wind'],
    'sanmartin':['bow'], 'solar':['quiet'], 'empecinado':['reed'], 'fgonzalez':['pipes'],
    'celestina':['press','vihuela'], 'coroneria':['stairs'], 'llana':['market'],
    'paloma':[], 'sarmental':['crowd'], 'catedral':['masonry','choir'], 'gadea':['low'],
    'isla':[], 'consulado':['wool'], 'mayor':['rain']
}
MUSIC = {'vihuela','low','consort','choir','dance','bow','reed','pipes','organ'}
LENGTH = 96
N = LENGTH * SR

def tone(note, length, kind):
    if kind == 'pipes':
        return pipe(note,length,True)
    t = time(length+.4)
    freq = 440*2**((note-69)/12)
    y = np.zeros_like(t)
    for detune in ([-.003,0,.0036] if kind in ('choir','consort') else [0]):
        phase = TAU*freq*((1+detune)*t+.0001*np.sin(TAU*rng.uniform(4.4,5.3)*t))
        for k in range(1,13):
            f = freq*k
            if kind in ('choir','low'):
                amp = (1+4*np.exp(-((f-520)/130)**2)+2*np.exp(-((f-980)/125)**2))/k**1.8
            elif kind == 'reed':
                amp = (1+.9*(k%2))/k**1.18
            else:
                amp = (1+.6*np.sin(k*1.9))/k**1.35
            y += amp*np.sin(phase*k + rng.uniform(0, TAU))
    y += .022*noise(len(t),430,2900)
    return y*np.minimum(1,t/.35)*np.exp(-10*np.maximum(0,t-length))*(.86+.14*np.sin(t*2))

def music(name,x):
    line = [62,65,64,60,62,57,58,60,62,69,67,65,64,62,60,57,58,62,65,64,60,61,62]
    if name == 'low': line = [50]
    for j,key in enumerate(line):
        start = .25+j*4
        if name in ('vihuela','dance'):
            for beat,interval in enumerate([-12,-5,0,3,0,-5] if name=='dance' else [-12,0,-5,0,7]):
                add(x,start+beat*.62+rng.uniform(0,.06),pluck(key+interval)*rng.uniform(.5,.9),rng.uniform(-.45,.45))
            if name=='dance':
                t=time(.38)
                for beat in [0,1.86]:
                    add(x,start+beat,.2*np.sin(TAU*132*t)*np.exp(-14*t)*np.clip(t*480,0,1),0)
        else:
            if name in ('bow','reed','pipes') and j%4==3: continue
            add(x,start,tone(key-(12 if name=='bow' else 0), 9 if name=='low' else 3.64,name),.1)
            if name in ('choir','consort','pipes'):
                add(x,start+.21,tone(key-12 if j%3 else key-7,3.54,name)*.55,-.34)
    return room(x,3.1,.64)

def effects(name,x):
    t = np.arange(N)/SR
    def air(lo,hi,level,env=1):
        for pan in (-.7,.7):
            swell = np.interp(t,np.linspace(0,LENGTH,81),rng.uniform(.38,1,81))
            add(x,0,level*noise(N,lo,hi)*swell*env,pan)
    def hit(at,f,weight,pan=0,tail=.21,metal=False):
        a=time(tail)
        y = noise(len(a),f*.5,f*4)*.36
        for k in ([1,2.4,4.1] if metal else [1,1.58]):
            y+=np.sin(TAU*a*f*k)/k
        add(x,at,y*np.minimum(1,a*640)*np.exp(-a*7/tail)*weight,pan)
    def bell(at):
        a=time(6)
        y=sum(np.sin(TAU*294*k*a)*np.exp(-a*k*.76)/k for k in [1,2,2.39,3,4.2])
        add(x,at,y*.16*np.minimum(1,a*72),-.38)
    air(95,440,.017)
    if name in ('wind','trees','garden','hill','horses'):
        air(130,840,.028)
        air(940,3200,.006)
    if name in ('stream','garden','wool','rain','harbour'):
        env = 1 if name in ('garden','stream') else np.clip((t-(16 if name!='wool' else 30))/16,0,1)
        if name == 'rain': env *= np.clip((69-t)/15,0,1)
        air(230,2800,.035,env)
        for at in rng.uniform(0,LENGTH,1600):
            a=time(.058)
            f=rng.uniform(490,2300)
            vol=env if np.isscalar(env) else env[round(at*SR)%N]
            add(x,at,vol*.038*np.sin(TAU*f*a*(1+a))*np.exp(-95*a)*np.clip(a*510,0,1),rng.uniform(-1,1))
    if name in ('trees','garden','hill'):
        for at in rng.uniform(1,LENGTH,15):
            a=time(.18)
            for i in range(2):
                add(x,at+.24*i,.026*np.sin(TAU*rng.uniform(1690,2690)*a*(1-.83*a))*np.sin(np.pi*a/.18)**2,.7-i*.2)
    if name in ('stream','hill'): bell(1.6); bell(46)
    if name in ('stairs','horses','wool','gate'):
        for at in [0,21,52,79]:
            if name=='wool' and at>30: break
            if name=='gate' and at>0: break
            for i in range(17):
                pos=at+.4+i*.52+rng.uniform(-.04,.04)
                hit(pos,135,.134,i/14-.6)
                if name=='horses': hit(pos+.14,265,.11,i/14-.6,.13)
                if name=='gate': hit(pos+1.5,84,.086,-.15,.42)
    if name in ('quill','press'):
        for at in rng.uniform(.3,LENGTH,55):
            a=time(rng.uniform(.09,.38))
            add(x,at,.043*noise(len(a),860,2920)*np.sin(np.pi*a/a[-1])**2,.12)
            if name=='press': hit(at+.35,130,.096,-.16,.33)
    if name in ('workshop','masonry','market','harbour'):
        for at in rng.uniform(0,14 if name=='harbour' else LENGTH,13 if name=='harbour' else 46):
            for i in range(3):
                hit(at+i*rng.uniform(.25,.32),rng.uniform(610,1250),.052,rng.uniform(-.65,.65),.37,True)
    if name in ('crowd','market','workshop','rain','masonry'):
        # Filtered overlapping vowels, with no words or quotations.
        for at in rng.uniform(0,16 if name=='crowd' else LENGTH,65 if name=='crowd' else 240):
            a=time(rng.uniform(.4,1.75))
            p=TAU*rng.uniform(98,201)*a*(1+.022*np.sin(7*a))
            add(x,at,.012*(np.sin(p)+.68*np.sin(3*p)+.31*np.sin(5*p))*np.sin(np.pi*a/a[-1])**2,rng.uniform(-1,1))
        if name=='crowd': x *= np.clip((17-t)/2,0,1)[:,None]
    return room(x,1.7,.35) if name in ('stairs','court','press','quill','gate') else x

def make(name):
    x=np.zeros((N,2))
    musical=name in MUSIC
    x=music(name,x) if musical else effects(name,x)
    level=-19 if musical else (-36 if name in ('quiet','room') else -23)
    subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(SR),'-ac','2',
        '-i','pipe:0','-af',f'loudnorm=I={level}:TP=-3:LRA=14,afade=t=in:d=1,afade=t=out:st=94:d=2',
        '-ar','24000','-c:a','aac','-b:a','64k','-movflags','+faststart',
        str(OUT/(name+'.m4a'))],input=x.astype('<f4').tobytes(),check=True)

if __name__=='__main__':
    settings={key:{'organ' if n in MUSIC else 'river':n for n in group} for key,group in BEDS.items()}
    (OUT.parent/'js/beds.js').write_text('export const beds = '+json.dumps(settings,indent=2)+';\n')
    for name in sorted(set(sum(BEDS.values(),[]))-{'organ','river'}):
        if len(sys.argv)>1 and name not in sys.argv[1:]: continue
        rng.bit_generator.state=np.random.default_rng(int.from_bytes(name.encode(),'big')).bit_generator.state
        print(name,flush=True)
        make(name)
