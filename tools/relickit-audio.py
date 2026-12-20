"""Build replacement audio from CC0 Kenney clicks, procedural tones and stock Flite.
Only the replacement tree is written. The live repository is not changed."""
import hashlib, json, math, os, random, subprocess, sys, tempfile, wave, zipfile
from array import array
from pathlib import Path

source, archive, output = map(Path, sys.argv[1:4])
expected='2f7e2036e35e983fd9459a805d25f96bb95d169edf07368d70253810abf13207'
assert hashlib.sha256(archive.read_bytes()).hexdigest()==expected
sr=22050
cuts='belfry brass_pick chain crystal damp dial_detent distant drum flame_ignite flint_spark frost hall hammer harp hasp hinges hoof1 hoof2 hoof3 horn iron key_latch knock leaf mist paddle pool rainfall ring_hollow ring_kindle ring_seal ring_wake row scratch shine slide snap stone stone-b tap torrent tumblers washi_glide wax_peel wax_seat'.split()
detents=dict(zip('brass_pick damp dial_detent hasp key_latch knock snap tap tumblers wax_seat'.split(),'click1 click4 click3 switch12 click2 switch13 mouseclick1 click5 switch14 mouserelease1'.split()))
metal='belfry chain crystal flint_spark frost hammer harp iron ring_seal shine'.split()
contact='drum hoof1 hoof2 hoof3 paddle row stone stone-b'.split()
air='flame_ignite hall hinges leaf mist pool rainfall ring_kindle ring_wake scratch slide torrent washi_glide wax_peel'.split()
tones='distant horn ring_hollow'.split()
assert set(cuts)==set(detents)|set(metal)|set(contact)|set(air)|set(tones)
dur={'ring_kindle':6.4,'ring_hollow':6.4,'ring_wake':1.1,'ring_seal':2.1,'rainfall':4.6,'hall':3.4,'torrent':5.1,'horn':1.5,'distant':1.7,'belfry':1.8,'harp':.7,'pool':1.1,'mist':1.8}
f0s={'belfry':354,'chain':450,'crystal':842,'flint_spark':1100,'frost':664,'hammer':192,'harp':329.63,'iron':128,'ring_seal':293.66,'shine':734,'horn':147,'distant':98,'ring_hollow':88,'stone':110,'stone-b':89,'drum':66}
og={(output / 'sound' / 'cuts'), (output / 'sound' / 'voices')}
for p in og:p.mkdir(parents=True,exist_ok=True)
def run(*args): subprocess.run(args,check=True,stdin=subprocess.DEVNULL,stdout=subprocess.DEVNULL)
ff=('ffmpeg','-hide_banner','-loglevel','error','-y')
def export(inp,out,*filters):
    af=(','.join(filters)+',' if filters else '')+'alimiter=limit=0.76:level=0'
    run(*ff,'-i',str(inp),'-map_metadata','-1','-af',af,'-c:a','libmp3lame','-ar',str(sr),'-ac','1','-b:a','48k','-write_xing','0',str(out))
def write_synth(name,p):
    rng=random.Random(name); duration=dur.get(name,.55 if name in metal else .44 if name in contact else .72)
    freq=f0s.get(name,100+sum(map(ord,name))%180); long=name in {'rainfall','torrent','ring_kindle','ring_hollow','hall'}
    result=array('h')
    filt=0; tau=math.tau; size=round(sr*duration)
    for i in range(size):
        t=i/sr
        white=rng.uniform(-1,1);filt+=(white-filt)*(.035 if name in {'hall','torrent','pool'} else .13)
        up=min(1,t/(.18 if name in tones else .008))
        if name in metal:
            x=sum(w*math.sin(tau*t*freq*f)*math.exp(-t/(duration*k)) for f,w,k in [(1,.39,.30),(2.43,.19,.21),(3.91,.10,.11),(5.2,.05,.065)])+.11*white*math.exp(-38*t)
        elif name in contact:
            x=(.49*math.sin(tau*(freq*t-17*t*t))+.26*filt+.04*white)*math.exp(-t*13)
        elif name in tones:
            sweep=.035*math.sin(tau*.27*t)
            x=sum(w*math.sin(tau*freq*f*(t+sweep)) for f,w in [(1,.27),(2,.094),(3.004,.031)])+.04*filt
        else:
            water=name in {'rainfall','torrent','pool','paddle','row'}
            grit=.44*filt+.12*(white-filt)+.09*math.sin(tau*freq*t)*(1 if name=='hinges' else .12)
            x=grit*(.57+.27*math.sin(tau*(2.2 if water else 4.2)*t)**2)
            if name in {'ring_kindle','flame_ignite','ring_wake'}:
                phase=(t*(37 if long else 29))%1
                x+=.20*white*math.exp(-27*phase)
        envelope=up*min(1,(duration-t)/(.16 if long else .07))
        if not long and name not in (metal+contact): envelope*=math.exp(-t/(duration*.6))
        result.append(round(max(-1,min(1,x*envelope*.76))*32767))
    if sys.byteorder!='little':result.byteswap()
    with wave.open(str(p),'wb') as f:
        f.setparams((1,2,sr,len(result),'NONE','not compressed'));f.writeframes(result.tobytes())

base='kenney-ui-audio-8c3d81b9159d058c444f89d12d518276b0b09345/addons/kenney_ui_audio/'
assert {p.stem for p in (source/'sound/cuts').glob('*.mp3')}==set(cuts)
with tempfile.TemporaryDirectory() as tmp:
    d=Path(tmp)
    with zipfile.ZipFile(archive) as z:
        notice=z.read(base+'LICENSE.txt'); assert b'CC0' in notice
        (output/'KENNEY-CC0.txt').write_bytes(notice)
        for name in cuts:
            out=output/'sound/cuts'/f'{name}.mp3'
            if name in detents:
                p=d/(detents[name]+'.wav');p.write_bytes(z.read(base+p.name))
                export(p,out,'highpass=f=75','lowpass=f=4200','volume=0.64')
            else:
                p=d/'procedural.wav';write_synth(name,p);export(p,out)
    lines=json.loads((source/'sound/voices/lines.json').read_text())
    allowed={'sword','bow','axe','staff','shield','dagger','sling','spear','ring'}
    assert len(lines)==9 and {row[0] for row in lines}==allowed
    voices=['kal16','slt','rms','awb','slt','kal16','rms','awb','slt']
    for i,(name,line,slot) in enumerate(lines):
        p=d/'words.txt';p.write_text(line); raw=d/'voice.wav'
        run(*ff,'-f','lavfi','-i',f'flite=textfile={p}:voice={voices[i]}','-c:a','pcm_s16le',str(raw))
        with wave.open(str(raw),'rb') as f:
            seconds=f.getnframes()/f.getframerate()
        pace=max(.90,min(1.45,seconds/(slot-.14)))
        if seconds/pace>slot: raise ValueError(f'Voice would exceed {name} timing slot')
        export(raw,output/'sound/voices'/f'{name}.mp3',f'atempo={pace:.5f}','highpass=f=75','lowpass=f=4400','volume=0.76','apad',f'atrim=duration={slot:.4f}')
    (output/'sound/voices/lines.json').write_text(json.dumps(lines,ensure_ascii=False,indent=1)+'\n')
for p in (output/'sound').rglob('*.mp3'):
    old=source/p.relative_to(output)
    if p.read_bytes()==old.read_bytes():raise ValueError(f'Original clip was retained: {old.name}')
print(f'{len(cuts)} replacement effects + nine newly spoken lines; no original MP3 is used.')
