"""Portable auditions of the default in-app mix, including the opening and tail."""
from pathlib import Path
import subprocess

out = Path(__file__).resolve().parents[1] / 'audio'
for lang in ['es','en']:
    voice = out / lang / 'santamaria.m4a'
    length = float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration',
                                           '-of','csv=p=0',str(voice)]))
    # Same gain envelope as Guide. Music and river share one narration clock.
    env = (f'.24+.4*clip((1.85-t)/1.3,0,1)+.4*clip((t-{length-3.2})/1.2,0,1)')
    graph = (f"[1:a][2:a]amix=inputs=2:normalize=0:weights='0.8 0.65',"
             f"volume='{env}':eval=frame,afade=t=out:st={length-2}:d=2[bed];"
             "[0:a]pan=stereo|c0=c0|c1=c0[voice];"
             "[voice][bed]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.93:level=false")
    subprocess.run(['ffmpeg','-loglevel','error','-y','-i',str(voice),'-i',str(out/'organ.m4a'),
                    '-i',str(out/'river.m4a'),'-filter_complex',graph, '-ar','44100',
                    '-b:a','160k',str(out/lang/f'Santa-Maria-{lang.upper()}.mp3')],check=True)
