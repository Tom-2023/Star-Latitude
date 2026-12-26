# Verify the H.264 review capture against its playback timeline, offline.
from pathlib import Path
from fractions import Fraction
import sys, json, subprocess, cv2, numpy as np
cv2.setNumThreads(1)
root = Path(__file__).resolve().parent.parent / 'out/qa1226'
target = root / 'galaxy-review/after'
if '--r3' in sys.argv:
    sys.argv.remove('--r3')
    target = root / 'galaxy-review/r3'
meta = json.loads((root / 'tour-voice-all/audio-build.json').read_text(encoding='utf-8-sig'))['files']
for role in (sys.argv[1:] or ['captain','pilot']):
    assert role in ('captain','pilot')
    file = target / ('rsigalaxy-'+role+'-60fps.mp4')
    info = json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-show_packets','-show_entries',
        'stream=index,codec_name,codec_type,profile,width,height,time_base,level,r_frame_rate,duration,nb_frames,pix_fmt,sample_rate:packet=stream_index,pts,dts,duration','-of','json',str(file)]))
    video, audio = info['streams']
    assert video['codec_name']=='h264' and video['profile']=='High' and video['level']==42
    assert (video['width'],video['height'],video['pix_fmt'])==(1920,1080,'yuv420p')
    assert audio['codec_name']=='aac' and audio['sample_rate']=='48000'
    assert Fraction(video['r_frame_rate'])==60 and abs(float(video['duration'])-float(audio['duration']))<1/60
    step = 1/Fraction(video['time_base'])/60
    seq = [p for p in info['packets'] if p['stream_index']==0]
    assert len(seq)==int(video['nb_frames'])
    for i,p in enumerate(seq):
        assert p['pts']==p['dts']==i*step and p['duration']==step,(role,i,p)
    cues = meta['galaxy.'+role]['cues']
    hold = int(np.ceil(cues[-1]['endMs']*.06))
    # Downsample only after decoding each original frame. Exclude the ticker,
    # side legend and subtitles to verify motion inside the ship itself.
    cap = cv2.VideoCapture(str(file),cv2.CAP_FFMPEG,[cv2.CAP_PROP_N_THREADS,2])
    assert cap.isOpened()
    diffs = []
    repeats = []
    for i in range(len(seq)):
        ok, frame = cap.read()
        assert ok, (role,i)
        crop = cv2.resize(frame[150:864,72:1512],(720,357),interpolation=cv2.INTER_AREA)
        if i:
            d = cv2.absdiff(crop,old)
            mae = sum(cv2.mean(d)[:3])/3
            n = cv2.countNonZero(cv2.threshold(cv2.cvtColor(d,cv2.COLOR_BGR2GRAY),10,255,cv2.THRESH_BINARY)[1])
            diffs.append((i,i/60,mae,n))
            if mae==0 and i<hold:repeats.append(i)
        old = crop
    assert not cap.read()[0]
    cap.release()
    a = np.array(diffs)
    def stat(x):
        return {'start':round(x[0,1],4),'end':round(x[-1,1],4),'count':len(x),
            'meanDiff':round(float(np.mean(x[:,2])),4),'peakDiff':round(float(x[:,2].max()),4),
            'peakTime':round(float(x[x[:,2].argmax(),1]),4),'minChanged':int(x[:,3].min()),
            'medianChanged':int(np.median(x[:,3])),'maxChanged':int(x[:,3].max()),'identical':int(np.sum(x[:,2]==0))}
    windows = {}
    for cue in cues[1:]:
        start = cue['startMs']/1000
        windows[cue['id']] = stat(a[(a[:,1]>=start)&(a[:,1]<=start+1.15)])
    for key in ['gal.eng','gal.hangar']:
        assert windows[key]['identical']==0 and windows[key]['minChanged']>0, (role,key,windows[key])
    report = {'role':role,'file':file.name,'video':video,'audio':audio,'step':int(step),'packetCount':len(seq),
              'missingPtsOrDts':0,'endOfSpeech':cues[-1]['endMs']/1000,'dialogue':stat(a[a[:,0]<hold]),
              'repeatsBeforeEnd':repeats,'postSpeechFade':stat(a[a[:,0]>=hold]),'transitions':windows}
    (target/(role+'-60fps-check.json')).write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf8')
    np.savetxt(target/(role+'-60fps-frames.csv'),a,delimiter=',',fmt=['%d','%.6f','%.6f','%d'],header='frame,second,meanAbsRgb,changedPixelsY10',comments='')
    print(role,len(seq),'frames',len(repeats),'identical before end of speech',video['duration'],audio['duration'],windows['gal.eng'],windows['gal.hangar'])
