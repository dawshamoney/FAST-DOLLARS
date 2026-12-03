#!/usr/bin/env python3
"""Experimental offline, CPU-only animated glTF scene renderer (not generative AI)."""
import argparse
import json
import io
import math
import struct
import subprocess
import sys
from pathlib import Path

import imageio_ffmpeg
import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / 'assets'
SIZES = {'vertical': (360, 640), 'horizontal': (640, 360)}
ACTIONS = {'robot': {'walk': 'Walking', 'run': 'Running', 'dance': 'Dance', 'wave': 'Wave', 'idle': 'Idle', 'jump': 'Jump'},
           'mage': {'walk': 'Walking_A', 'run': 'Running_A', 'idle': 'Idle', 'cast': 'Spellcast_Long', 'cheer': 'Cheer', 'jump': 'Jump_Full_Short'},
           'traveler': {'idle': 'Idle_Loop', 'walk': 'Walk_Loop', 'run': 'Sprint_Loop', 'cast': 'Spell_Simple_Shoot', 'interact': 'Interact'}}
WORLDS = {'enchanted': ((12, 18, 48), (69, 66, 117), (54, 87, 75)),
          'daylight': ((73, 145, 201), (191, 219, 211), (95, 149, 78)),
          'spirit': ((13, 9, 43), (72, 42, 112), (55, 41, 79))}


def normalize(v):
    return v / max(np.linalg.norm(v), 1e-12)


def trs(t, q, s):
    x, y, z, w = normalize(np.asarray(q, dtype=float))
    r = np.array([[1-2*(y*y+z*z), 2*(x*y-z*w), 2*(x*z+y*w)],
                  [2*(x*y+z*w), 1-2*(x*x+z*z), 2*(y*z-x*w)],
                  [2*(x*z-y*w), 2*(y*z+x*w), 1-2*(x*x+y*y)]])
    m = np.eye(4); m[:3,:3] = r * np.asarray(s); m[:3,3] = t
    return m


def interpolate(times, values, t, rotation=False):
    index = max(0, min(len(times)-2, int(np.searchsorted(times, t, side='right'))-1))
    if len(times) == 1: return values[0]
    f = np.clip((t-times[index]) / max(float(times[index+1]-times[index]), 1e-9), 0, 1)
    a, b = values[index], values[index+1]
    if rotation and np.dot(a,b) < 0: b = -b
    result = a*(1-f)+b*f
    return normalize(result) if rotation else result


class GLB:
    """Reader limited to trusted bundled glTF assets, not arbitrary uploaded models."""
    TYPES = {5120:'i1', 5121:'u1', 5122:'<i2', 5123:'<u2', 5125:'<u4', 5126:'<f4'}
    COUNTS = {'SCALAR':1, 'VEC2':2, 'VEC3':3, 'VEC4':4, 'MAT4':16}

    def __init__(self, path):
        raw = path.read_bytes()
        if raw[:4] != b'glTF' or struct.unpack_from('<I',raw,4)[0] != 2:
            raise ValueError('Expected a glTF 2.0 binary')
        length, typ = struct.unpack_from('<I4s',raw,12)
        if typ != b'JSON': raise ValueError('Missing glTF JSON')
        self.doc = json.loads(raw[20:20+length])
        binary_pos = 20+length
        bin_len, typ = struct.unpack_from('<I4s', raw, binary_pos)
        if typ != b'BIN\x00': raise ValueError('Missing glTF binary')
        self.binary = raw[binary_pos+8:binary_pos+8+bin_len]
        self.cache = {}
        self.parents = {}
        for i,node in enumerate(self.doc['nodes']):
            for child in node.get('children',[]): self.parents[child] = i
        self.primitives = []
        for node_id,node in enumerate(self.doc['nodes']):
            if 'mesh' not in node or node.get('name') in ('Spellbook','Spellbook_open','1H_Wand'): continue
            for primitive in self.doc['meshes'][node['mesh']]['primitives']:
                attrs = primitive['attributes']
                positions = self.accessor(attrs['POSITION']).astype(float)
                triangles = self.accessor(primitive['indices']).reshape(-1,3).astype(int)
                mat = self.doc['materials'][primitive.get('material',0)]
                color = mat.get('pbrMetallicRoughness',{}).get('baseColorFactor',[.7,.7,.7,1])[:3]
                # glTF color factors are linear; display approximately in sRGB.
                color = np.array(color, dtype=float)**(1/2.2)*255
                texture = mat.get('pbrMetallicRoughness',{}).get('baseColorTexture')
                if texture is not None and 'TEXCOORD_0' in attrs:
                    img_index = self.doc['textures'][texture['index']]['source']
                    img_info = self.doc['images'][img_index]
                    if 'bufferView' not in img_info: raise ValueError('External textures are not supported')
                    view = self.doc['bufferViews'][img_info['bufferView']]
                    start=view.get('byteOffset',0); raw_img=self.binary[start:start+view['byteLength']]
                    pixels=np.asarray(Image.open(io.BytesIO(raw_img)).convert('RGB'))
                    uv=self.accessor(attrs['TEXCOORD_0'])[triangles].mean(axis=1) % 1
                    x=np.minimum((uv[:,0]*pixels.shape[1]).astype(int), pixels.shape[1]-1)
                    y=np.minimum((uv[:,1]*pixels.shape[0]).astype(int), pixels.shape[0]-1)
                    color=pixels[y,x].astype(float)*(color/255)
                skin = None
                if 'skin' in node and 'JOINTS_0' in attrs:
                    skin=(node['skin'],self.accessor(attrs['JOINTS_0']).astype(int),self.accessor(attrs['WEIGHTS_0']).astype(float))
                self.primitives.append((node_id,positions,triangles,color,skin))
        self.animations = {a.get('name',''):a for a in self.doc.get('animations',[])}

    def accessor(self, idx):
        if idx in self.cache: return self.cache[idx]
        a=self.doc['accessors'][idx]; view=self.doc['bufferViews'][a['bufferView']]
        count=self.COUNTS[a['type']]; dtype=np.dtype(self.TYPES[a['componentType']]); offset=view.get('byteOffset',0)+a.get('byteOffset',0)
        stride=view.get('byteStride',dtype.itemsize*count)
        array=np.ndarray((a['count'],count),dtype=dtype,buffer=self.binary,offset=offset,strides=(stride,dtype.itemsize)).copy()
        if a.get('normalized',False) and np.issubdtype(dtype, np.integer):
            bounds=np.iinfo(dtype)
            array=np.maximum(array.astype(float)/bounds.max,-1.0)
        self.cache[idx]=array
        return array

    def matrices(self, name=None, time=0):
        nodes=self.doc['nodes']; channels={}
        if name:
            anim=self.animations[name]
            lengths=[float(self.accessor(s['input'])[-1,0]) for s in anim['samplers']]
            duration=max(lengths); time = time % duration if duration else 0
            for ch in anim['channels']:
                path=ch['target']['path']; node=ch['target']['node']
                if path not in ('translation','rotation','scale'): continue  # facial morph targets not yet supported
                sampler=anim['samplers'][ch['sampler']]
                interpolation=sampler.get('interpolation','LINEAR')
                times=self.accessor(sampler['input'])[:,0]; vals=self.accessor(sampler['output'])
                if interpolation == 'STEP':
                    channels[(node,path)]=vals[max(0,min(len(times)-1,int(np.searchsorted(times,time,side='right'))-1))]
                elif interpolation == 'LINEAR':
                    channels[(node,path)]=interpolate(times,vals,time,path=='rotation')
                else: raise ValueError('Unsupported animation interpolation')
        result={}
        def matrix(i):
            if i not in result:
                n=nodes[i]
                if 'matrix' in n: local=np.array(n['matrix']).reshape(4,4).T
                else: local=trs(channels.get((i,'translation'),n.get('translation',[0,0,0])), channels.get((i,'rotation'),n.get('rotation',[0,0,0,1])), channels.get((i,'scale'),n.get('scale',[1,1,1])))
                result[i]=matrix(self.parents[i])@local if i in self.parents else local
            return result[i]
        for i in range(len(nodes)): matrix(i)
        return result

    def geometry(self, action=None, time=0):
        matrices=self.matrices(action,time); result=[]
        for node_id,positions,triangles,color,skin in self.primitives:
            vec=np.c_[positions,np.ones(len(positions))]
            if skin is None:
                vertices=(matrices[node_id]@vec.T).T[:,:3]
            else:
                skin_id,joints,weights=skin; descriptor=self.doc['skins'][skin_id]
                weights = weights / np.maximum(weights.sum(axis=1, keepdims=True), 1e-12)
                inverse=self.accessor(descriptor['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1)
                joint_mats=np.stack([matrices[j]@inv for j,inv in zip(descriptor['joints'],inverse)])
                vertices=np.zeros((len(vec),4))
                for k in range(4):
                    vertices += np.einsum('nij,nj->ni',joint_mats[joints[:,k]],vec)*weights[:,k,None]
                vertices=vertices[:,:3]
            result.append((vertices,triangles,color))
        return result


def validate(data):
    if not isinstance(data,dict) or set(data)-{'world','action','duration','layout','character'}:
        raise ValueError('Only world, character, action, duration and layout are allowed.')
    world=data.get('world','enchanted'); character=data.get('character','robot'); action=data.get('action','idle'); layout=data.get('layout','vertical'); duration=data.get('duration',3)
    if not all(isinstance(v,str) for v in (world,character,action,layout)) or world not in WORLDS or character not in ACTIONS or action not in ACTIONS[character] or layout not in SIZES or type(duration) is not int or not 2<=duration<=6:
        raise ValueError('Unsupported world, action, layout or duration (2–6 seconds).')
    return world,character,action,layout,duration


def validate_story(scene):
    """Normalize legacy single-shot plans and new bounded storyboards."""
    if not isinstance(scene,dict): raise ValueError('Scene must be an object.')
    if 'shots' not in scene:
        world,character,action,layout,duration=validate(scene)
        return {'layout':layout,'shots':[{'world':world,'character':character,'action':action,'duration':duration,'movement':'still','effect':'none'}]}
    if set(scene)-{'layout','shots'}: raise ValueError('Story accepts only layout and shots.')
    layout=scene.get('layout','vertical'); shots=scene['shots']
    if not isinstance(layout,str) or layout not in SIZES or not isinstance(shots,list) or not 1<=len(shots)<=3:
        raise ValueError('Choose a valid layout and 1–3 shots.')
    normalized=[]
    for shot in shots:
        if not isinstance(shot,dict) or set(shot)-{'world','character','action','duration','movement','effect'}:
            raise ValueError('Shot contains an unsupported field.')
        world,character,action,_,duration=validate({**{k:v for k,v in shot.items() if k not in ('movement','effect')},'layout':layout})
        movement=shot.get('movement','still'); effect=shot.get('effect','none')
        if not isinstance(movement,str) or movement not in ('still','across') or not isinstance(effect,str) or effect not in ('none','sparkles'):
            raise ValueError('Unsupported movement or effect.')
        if movement=='across' and action not in ('walk','run'):
            raise ValueError('Moving across is only supported with walk or run.')
        normalized.append({'world':world,'character':character,'action':action,'duration':duration,'movement':movement,'effect':effect})
    if sum(s['duration'] for s in normalized)>12: raise ValueError('Story must not exceed 12 seconds.')
    return {'layout':layout,'shots':normalized}


def actor_geometry(actor, shot, time):
    """Sample the skeletal animation and optionally translate the whole character."""
    geom=actor.geometry(ACTIONS[shot['character']][shot['action']],time)
    scale={'mage':1.55,'traveler':2.0,'robot':1.0}[shot['character']]
    if shot['movement']=='across':
        progress=min(max(time/shot['duration'],0),1)
        angle=math.pi/2
        rotation=np.array([[math.cos(angle),0,math.sin(angle)],[0,1,0],[-math.sin(angle),0,math.cos(angle)]])
        return [((v*scale)@rotation.T+np.array([-2.0+4.0*progress,0,0]),f,c) for v,f,c in geom]
    return [(v*scale,f,c) for v,f,c in geom]


def box_geometry(center, size, color):
    x,y,z=center; a,b,c=np.array(size)/2
    v=np.array([(x-a,y-b,z-c),(x+a,y-b,z-c),(x+a,y+b,z-c),(x-a,y+b,z-c),
                (x-a,y-b,z+c),(x+a,y-b,z+c),(x+a,y+b,z+c),(x-a,y+b,z+c)])
    f=np.array([(0,1,2),(0,2,3),(4,6,5),(4,7,6),(0,4,5),(0,5,1),
                (3,2,6),(3,6,7),(1,5,6),(1,6,2),(0,3,7),(0,7,4)])
    return v,f,np.array(color)


def prepare_world(world, width, height, assets):
    sky,horizon,ground=WORLDS[world]
    bg=Image.new('RGB',(width,height)); draw=ImageDraw.Draw(bg)
    for y in range(height):
        f=min(1,y/(height*.75)); draw.line((0,y,width,y),fill=tuple(int(a*(1-f)+b*f) for a,b in zip(sky,horizon)))
    tree,oak,rock,shroom=assets
    if world=='spirit':
        # A stylized portal and stones instead of the forest; all generated locally.
        fixed=[box_geometry((-3.8,2,-5),(.45,4,.55),(149,124,191)),box_geometry((3.8,2,-5),(.45,4,.55),(149,124,191)),
               box_geometry((0,4,-5),(8,.45,.55),(174,150,208)),
               box_geometry((0,2,-5.2),(7.2,3.7,.1),(101,72,160))]
        settings=[(rock,(-3,0,.3),1.5),(rock,(3,0,-1),1.5),(shroom,(-1.9,0,1.1),1.8),(shroom,(2.3,0,.6),1.5)]
    else:
        fixed=[]
        settings=[(tree,(-4.5,0,-2),3.5),(tree,(4.5,0,-2.5),3.8),(tree,(-5.5,0,1),3.2),
                  (oak,(3.2,0,-5),3.8),(tree,(-2.6,0,-6),3.2),(rock,(-2.8,0,.3),1.6),(rock,(2.8,0,-1.1),1.3),
                  (shroom,(-1.9,0,1.1),1.8),(shroom,(2.3,0,.6),1.5)]
    for meshes,pos,scale in settings:
        for vertices,faces,color in meshes: fixed.append((vertices*scale+pos,faces,color))
    floor=(np.array([[-10,-.01,-25],[-10,-.01,8],[10,-.01,8],[10,-.01,-25]]),np.array([[0,1,2],[0,2,3]]),np.array(ground))
    return bg,[floor]+fixed


def render_frames(scene, output):
    story=validate_story(scene)
    dest=Path(output)
    if dest.suffix.lower()!='.mp4' or dest.exists(): raise ValueError('Output must be a new .mp4 file.')
    dest.parent.mkdir(parents=True,exist_ok=True)
    actor_path={'robot':'robot/RobotExpressive.glb','mage':'mage/Mage.glb','traveler':'traveler/survivor.glb'}
    actors={name:GLB(ASSETS/actor_path[name]) for name in {s['character'] for s in story['shots']}}
    assets=[GLB(ASSETS/('nature/'+name+'.glb')).geometry() for name in ('tree_pineTallA','tree_oak','rock_largeA','mushroom_redGroup')]
    w,h=SIZES[story['layout']]; fps=20
    worlds={name:prepare_world(name,w,h,assets) for name in {s['world'] for s in story['shots']}}
    cmd=[imageio_ffmpeg.get_ffmpeg_exe(),'-hide_banner','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{w}x{h}','-r',str(fps),'-i','-','-an','-c:v','libx264','-preset','veryfast','-crf','21','-pix_fmt','yuv420p','-movflags','+faststart',str(dest)]
    process=subprocess.Popen(cmd,stdin=subprocess.PIPE,stderr=subprocess.PIPE)
    try:
        for shot in story['shots']:
            bg,fixed=worlds[shot['world']]
            for frame in range(shot['duration']*fps):
                t=frame/fps; im=bg.copy(); painter=ImageDraw.Draw(im)
                if shot['world'] in ('enchanted','spirit'):
                    painter.ellipse((w*.70,h*.10,w*.82,h*.10+w*.12),fill=(204,200,182))
                camera=np.array([4.3+0.3*math.sin(t*.35),4.1,12.0]); target=np.array([0,2.0,0])
                forward=normalize(target-camera); right=normalize(np.cross(forward,[0,1,0])); up=np.cross(right,forward)
                light=normalize(np.array([-.5,1.2,1.0])); faces_to_draw=[]
                for vertices,faces,color in fixed+actor_geometry(actors[shot['character']],shot,t):
                    rel=vertices-camera; depth=rel@forward; projected=np.c_[w/2+(rel@right)*(min(w,h)*1.9)/np.maximum(depth,.01),h*.56-(rel@up)*(min(w,h)*1.9)/np.maximum(depth,.01)]
                    tri=vertices[faces]; normals=np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]); norms=np.linalg.norm(normals,axis=1); good=norms>1e-8
                    normals[good]/=norms[good,None]
                    shade=.48+.52*np.clip(normals@light,0,1)
                    depths=depth[faces].mean(axis=1)
                    for i in np.flatnonzero(good & (depth[faces].min(axis=1)>.1)):
                        face_color=color[i] if color.ndim==2 else color
                        rgb=tuple(np.clip(face_color*shade[i],0,255).astype(np.uint8).tolist())
                        points=projected[faces[i]]
                        if points[:,0].max() < 0 or points[:,0].min()>w or points[:,1].max()<0 or points[:,1].min()>h: continue
                        faces_to_draw.append((depths[i],points,rgb))
                for _,points,color in sorted(faces_to_draw,key=lambda f:f[0],reverse=True):
                    painter.polygon([tuple(p) for p in points],fill=color)
                if shot['effect']=='sparkles':
                    for i in range(14):
                        x=w*(.18+((i*73)%64)/100); y=h*(.22+((i*37+int(t*20))%53)/100)
                        radius=1+(i%3); painter.ellipse((x-radius,y-radius,x+radius,y+radius),fill=(234,205,255))
                process.stdin.write(im.tobytes())
        process.stdin.close(); errors=process.stderr.read().decode('utf-8','replace'); code=process.wait(timeout=120)
        if code: raise RuntimeError('Encoder failed: '+errors[-800:])
        if not dest.is_file() or dest.stat().st_size<1000: raise RuntimeError('No usable video produced')
    except Exception:
        if process.poll() is None: process.kill()
        process.wait(); dest.unlink(missing_ok=True); raise
    finally:
        if process.stdin and not process.stdin.closed: process.stdin.close()
        if process.stderr: process.stderr.close()
    return dest


def main():
    p=argparse.ArgumentParser(description=__doc__); p.add_argument('--scene',required=True); p.add_argument('--output',required=True)
    args=p.parse_args()
    try:
        path=Path(args.scene)
        if path.stat().st_size>8192: raise ValueError('Scene plan is too large')
        scene=json.loads(path.read_text(encoding='utf-8'))
        print('Created',render_frames(scene,args.output),'— silent, preset 3D, not AI generation')
    except (OSError,ValueError,RuntimeError,subprocess.TimeoutExpired) as exc: p.exit(1,f'Render failed: {exc}\n')

if __name__=='__main__': main()
