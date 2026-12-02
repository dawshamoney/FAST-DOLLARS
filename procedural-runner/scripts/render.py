#!/usr/bin/env python3
"""A tiny CPU-only 3D animated fictional runner, rendered with Pillow + FFmpeg.

It is a procedural template, not generative AI, an avatar from a photo, or
photorealistic 3D. It makes no network calls. Intended for testing, not sale yet.
"""
import argparse
import json
import math
from pathlib import Path
import subprocess
import sys
from PIL import Image, ImageDraw, ImageFont
import imageio_ffmpeg

WORLDS = {
    'neon': {'sky': (9, 14, 39), 'horizon': (37, 38, 80), 'road': (20, 31, 52), 'accent': (62, 225, 230), 'accent2': (227, 91, 179), 'building': (29, 40, 71)},
    'sunset': {'sky': (42, 20, 54), 'horizon': (139, 58, 84), 'road': (50, 27, 55), 'accent': (255, 175, 81), 'accent2': (255, 92, 124), 'building': (65, 34, 67)},
    'forest': {'sky': (14, 30, 57), 'horizon': (43, 89, 91), 'road': (35, 73, 62), 'accent': (133, 213, 171), 'accent2': (216, 154, 233), 'building': (37, 96, 77)},
    'space': {'sky': (8, 9, 34), 'horizon': (37, 27, 87), 'road': (45, 37, 72), 'accent': (138, 204, 249), 'accent2': (219, 137, 246), 'building': (71, 64, 111)},
}
COLORS = {'teal': (22, 183, 178), 'purple': (153, 108, 212), 'orange': (230, 139, 51)}
SIZES = {'vertical': (480, 854), 'horizontal': (854, 480)}
CHARACTERS = ('hero', 'robot', 'spirit')
ACTIONS = ('run', 'walk', 'float', 'idle')


def add(a, b): return (a[0]+b[0], a[1]+b[1], a[2]+b[2])
def sub(a, b): return (a[0]-b[0], a[1]-b[1], a[2]-b[2])
def mul(a, s): return (a[0]*s, a[1]*s, a[2]*s)
def dot(a, b): return sum(x*y for x,y in zip(a,b))
def cross(a,b): return (a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0])
def norm(a):
    n=math.sqrt(dot(a,a)); return mul(a,1/n) if n else (0,0,1)


class Painter3D:
    def __init__(self, image):
        self.image=image; self.w,self.h=image.size
        self.eye=(5.7,-11.4,4.4); target=(0,0,1.3)
        self.forward=norm(sub(target,self.eye)); self.right=norm(cross(self.forward,(0,0,1))); self.up=cross(self.right,self.forward)
        self.focal=min(self.w,self.h)*3.4; self.faces=[]
    def project(self, p):
        p=sub(p,self.eye); depth=dot(p,self.forward)
        if depth <= .15: return None
        return (self.w/2+self.focal*dot(p,self.right)/depth, self.h*.52-self.focal*dot(p,self.up)/depth, depth)
    def polygon(self, points, color, light=True):
        v=[self.project(p) for p in points]
        if any(p is None for p in v): return
        n=norm(cross(sub(points[1],points[0]),sub(points[2],points[0])))
        shade=.65+.35*abs(dot(n,norm((1,-2,4)))) if light else 1
        rgb=tuple(min(255,int(c*shade)) for c in color)
        self.faces.append((sum(p[2] for p in v)/len(v),[(p[0],p[1]) for p in v],rgb))
    def box(self, center, size, color):
        x,y,z=center; a,b,c=(v/2 for v in size)
        p=[(x+i*a,y+j*b,z+k*c) for i,j,k in [(-1,-1,-1),(1,-1,-1),(1,1,-1),(-1,1,-1),(-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1)]]
        for face in [(0,1,2,3),(4,7,6,5),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)]: self.polygon([p[i] for i in face],color)
    def ellipsoid(self, center, radii, color, rings=5, steps=8):
        r=[]
        for i in range(rings+1):
            theta=math.pi*i/rings
            r.append([add(center,(radii[0]*math.sin(theta)*math.cos(2*math.pi*j/steps),radii[1]*math.sin(theta)*math.sin(2*math.pi*j/steps),radii[2]*math.cos(theta))) for j in range(steps)])
        for i in range(rings):
            for j in range(steps): self.polygon([r[i][j],r[i][(j+1)%steps],r[i+1][(j+1)%steps],r[i+1][j]],color)
    def limb(self,a,b,r,color,steps=8):
        axis=norm(sub(b,a)); base=norm(cross(axis,(0,1,0)))
        if abs(dot(base,axis))>.99: base=norm(cross(axis,(1,0,0)))
        side=norm(cross(axis,base)); ends=[]
        for p in (a,b): ends.append([add(p,add(mul(base,r*math.cos(j*2*math.pi/steps)),mul(side,r*math.sin(j*2*math.pi/steps)))) for j in range(steps)])
        for j in range(steps): self.polygon([ends[0][j],ends[0][(j+1)%steps],ends[1][(j+1)%steps],ends[1][j]],color)
        self.ellipsoid(b,(r,r,r),color,rings=3,steps=6)
    def finish(self):
        d=ImageDraw.Draw(self.image)
        for _,points,color in sorted(self.faces,key=lambda f:f[0],reverse=True): d.polygon(points,fill=color)


def background(size, theme):
    w,h=size; im=Image.new('RGB',size); d=ImageDraw.Draw(im)
    for y in range(h):
        t=min(1,y/(h*.76)); c=tuple(int(a*(1-t)+b*t) for a,b in zip(theme['sky'],theme['horizon']))
        d.line((0,y,w,y),fill=c)
    return im


def draw_runner(p, time, outfit, character='hero', action='run'):
    speed = {'run': 6.3, 'walk': 3.2, 'float': 2.0, 'idle': 1.4}[action]
    angle=time*speed
    bob=(.10*math.sin(angle) if action=='float' else .06*math.sin(angle*2))
    skin=(245,185,126); dark=(29,33,57); shoe=(238,239,240)
    if character == 'spirit':
        p.ellipsoid((0,0,1.9+bob),(.34,.29,.43),outfit)
        p.ellipsoid((0,0,2.34+bob),(.25,.23,.25),outfit)
        for side in (-1,1):
            p.ellipsoid((.22,side*.11,2.38+bob),(.036,.035,.035),(244,248,255),rings=3,steps=6)
            p.ellipsoid((-.08,side*.23,1.68+bob),(.15,.14,.18),outfit,rings=4,steps=6)
        p.ellipsoid((-.12,0,1.4+bob),(.18,.16,.24),outfit,rings=4,steps=6)
        return
    if character == 'robot':
        p.box((0,0,1.65+bob),(.62,.48,.77),outfit)
        p.box((0,0,2.27+bob),(.49,.43,.49),(151,164,180))
        p.box((.255,-.10,2.3+bob),(.025,.10,.075),(85,240,247))
        p.box((.255,.10,2.3+bob),(.025,.10,.075),(85,240,247))
        skin=(151,164,180)
    else:
        p.ellipsoid((0,0,1.65+bob),(.31,.24,.48),outfit)
        p.ellipsoid((0,0,2.27+bob),(.24,.22,.27),skin)
        p.ellipsoid((.0,.0,2.42+bob),(.245,.225,.12),dark)
        p.ellipsoid((.21,-.12,2.27+bob),(.035,.035,.035),(10,15,25),rings=3,steps=6)
    for side in (-1,1):
        phase=math.sin(angle)*side*(0.22 if action in ('float','idle') else 1.0)
        shoulder=(-.03,side*.27,1.96+bob)
        elbow=(.12-.37*phase,side*.34,1.55+bob+.08*phase)
        wrist=(.40-.55*phase,side*.34,1.58+bob+.16*phase)
        p.limb(shoulder,elbow,.115,outfit); p.limb(elbow,wrist,.09,outfit); p.ellipsoid(wrist,(.095,.09,.09),skin,rings=3,steps=6)
        hip=(0,side*.15,1.30+bob)
        knee=(.40*phase,side*.16,.88+bob+.12*max(phase,0))
        foot=(.50*phase-.16,side*.16,.35+bob+.23*max(-phase,0))
        p.limb(hip,knee,.14,dark); p.limb(knee,foot,.115,dark)
        p.ellipsoid(add(foot,(.10,0,-.02)),(.21,.13,.095),shoe,rings=4,steps=6)


def draw_frame(size, frame, fps, style, color, title, character='hero', action='run'):
    theme=WORLDS[style]; im=background(size,theme); p=Painter3D(im); t=frame/fps
    # Built-in stylized geometry; no downloaded asset or network service.
    for i in range(-8,9):
        x=((i*2.2-t*2.8+18.7)%37.4)-18.7
        for y in (5.4,8.7):
            height=2.7+((i*7+int(y))%5)*.45
            if style in ('neon','sunset'):
                p.box((x,y,height/2), (1.65,1.5,height), theme['building'])
                for row in range(1,4):
                    p.box((x+.835,y-.28,row*.68+.55),(.035,.45,.14),theme['accent'] if (i+row)%3==0 else theme['accent2'])
            elif style == 'forest':
                p.box((x,y,height*.35),(.23,.23,height*.7),(75,54,48))
                p.ellipsoid((x,y,height*.78),(.7,.7,.85),theme['building'],rings=4,steps=6)
            else:
                p.ellipsoid((x,y,1.3+(i%3)*.7),(.45,.42,.42),theme['building'],rings=4,steps=6)
    p.polygon([(-30,-6,0),(30,-6,0),(30,12,0),(-30,12,0)],theme['road'],False)
    for i in range(-8,9):
        x=((i*2.2-t*4+18.7)%37.4)-18.7
        p.box((x,-2.1,.016),(.9,.08,.025),theme['accent'])
    draw_runner(p,t,COLORS[color],character,action); p.finish()
    if title:
        d=ImageDraw.Draw(im,'RGBA'); w,h=size
        try: f=ImageFont.truetype('DejaVuSans-Bold.ttf',max(18,w//20))
        except OSError: f=ImageFont.load_default()
        box=d.textbbox((0,0),title,font=f)
        if box[2]>w-50: raise ValueError('Title is too long to fit.')
        d.rounded_rectangle((15,h-70,w-15,h-15),radius=12,fill=(9,13,28,190))
        d.text((27,h-60),title,font=f,fill=(255,255,255,255))
    return im


def validate_scene(scene):
    """Validate untrusted structured plans; no arbitrary code, paths or network."""
    if not isinstance(scene, dict) or set(scene) - {'layout', 'title', 'shots'}:
        raise ValueError('Scene accepts only layout, title, and shots.')
    layout=scene.get('layout','vertical'); title=scene.get('title',''); shots=scene.get('shots')
    if not isinstance(layout,str) or layout not in SIZES or not isinstance(title,str) or len(title)>32 or (title and (not title.isascii() or not title.isprintable())):
        raise ValueError('Invalid layout or title; title must be Latin text up to 32 characters.')
    if not isinstance(shots,list) or not 1<=len(shots)<=3:
        raise ValueError('Scene needs 1–3 shots.')
    checked=[]
    for shot in shots:
        if not isinstance(shot,dict) or set(shot)-{'world','character','action','color','duration'}:
            raise ValueError('Each shot accepts only world, character, action, color and duration.')
        world=shot.get('world','neon'); character=shot.get('character','hero'); action=shot.get('action','run'); color=shot.get('color','teal'); duration=shot.get('duration',4)
        if not all(isinstance(v,str) for v in (world,character,action,color)) or world not in WORLDS or character not in CHARACTERS or action not in ACTIONS or color not in COLORS or type(duration) is not int or not 2<=duration<=8:
            raise ValueError('Invalid shot: use supported world, character, action, color and 2–8 second duration.')
        checked.append({'world':world,'character':character,'action':action,'color':color,'duration':duration})
    if sum(s['duration'] for s in checked)>12:
        raise ValueError('Total scene length must not exceed 12 seconds.')
    return {'layout':layout,'title':title,'shots':checked}


def render_scene(output, scene):
    scene=validate_scene(scene)
    dest=Path(output)
    if dest.suffix.lower()!='.mp4' or dest.exists(): raise ValueError('Choose a new .mp4 output path.')
    dest.parent.mkdir(parents=True,exist_ok=True)
    size=SIZES[scene['layout']]; fps=24
    cmd=[imageio_ffmpeg.get_ffmpeg_exe(),'-hide_banner','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{size[0]}x{size[1]}','-r',str(fps),'-i','-','-an','-c:v','libx264','-preset','veryfast','-crf','23','-pix_fmt','yuv420p','-movflags','+faststart',str(dest)]
    process=subprocess.Popen(cmd,stdin=subprocess.PIPE,stderr=subprocess.PIPE)
    try:
        for shot in scene['shots']:
            for frame in range(shot['duration']*fps):
                im=draw_frame(size,frame,fps,shot['world'],shot['color'],scene['title'],shot['character'],shot['action'])
                process.stdin.write(im.tobytes())
        process.stdin.close(); errors=process.stderr.read().decode('utf-8','replace'); code=process.wait(timeout=120)
        if code: raise RuntimeError('Encoder failed: '+errors[-800:])
    except Exception:
        if process.poll() is None: process.kill()
        process.wait(); dest.unlink(missing_ok=True); raise
    finally:
        if process.stdin and not process.stdin.closed: process.stdin.close()
        if process.stderr: process.stderr.close()
    if not dest.is_file() or dest.stat().st_size<1000: raise RuntimeError('Output is missing or empty.')
    return dest


def render(output, duration=4, layout='vertical', world='neon', color='teal', title='', character='hero', action='run'):
    """Backward-compatible single-shot entry point."""
    return render_scene(output,{'layout':layout,'title':title,'shots':[{'world':world,'character':character,'action':action,'color':color,'duration':duration}]})


def main(argv=None):
    p=argparse.ArgumentParser(description='Render a procedural fictional 3D scene; not AI video generation.')
    p.add_argument('--output',required=True); p.add_argument('--duration',type=int,default=4,choices=range(2,9))
    p.add_argument('--layout',choices=SIZES,default='vertical'); p.add_argument('--world',choices=WORLDS,default='neon'); p.add_argument('--color',choices=COLORS,default='teal'); p.add_argument('--character',choices=CHARACTERS,default='hero'); p.add_argument('--action',choices=ACTIONS,default='run'); p.add_argument('--title',default='')
    p.add_argument('--scene',help='Optional JSON scene plan with 1–3 bounded shots; overrides single-shot options.')
    args=p.parse_args(argv)
    try:
        if args.scene:
            path=Path(args.scene)
            if path.stat().st_size>16384: raise ValueError('Scene JSON exceeds 16 KiB.')
            scene=json.loads(path.read_text(encoding='utf-8'))
            out=render_scene(args.output,scene)
            print(f'Created {out}: fictional procedural multi-shot animation, silent.')
        else:
            out=render(args.output,args.duration,args.layout,args.world,args.color,args.title,args.character,args.action)
            print(f'Created {out}: {args.duration}s, {args.layout}, {args.world}; fictional 3D animation, silent, preset scene.')
    except (ValueError,RuntimeError,OSError,subprocess.TimeoutExpired) as e: p.exit(1,f'Render failed: {e}\n')

if __name__=='__main__': main()
