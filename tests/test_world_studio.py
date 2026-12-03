import importlib.util
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
import numpy as np
import imageio_ffmpeg

ROOT=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('world_studio',ROOT/'world-studio/scripts/render.py')
studio=importlib.util.module_from_spec(spec); spec.loader.exec_module(studio)

class WorldStudioTests(unittest.TestCase):
    def test_bundled_assets_and_genuine_animated_skeleton(self):
        robot=studio.GLB(studio.ASSETS/'robot/RobotExpressive.glb')
        self.assertTrue(set(studio.ACTIONS['robot'].values()).issubset(robot.animations))
        for action in studio.ACTIONS['robot'].values():
            with self.subTest(action=action):
                # Transformations are sampled from the source animation, not camera movement.
                at_start=robot.matrices(action,0)
                at_later=robot.matrices(action,.25)
                self.assertTrue(any(not np.allclose(at_start[k],at_later[k]) for k in at_start))
                for vertices,triangles,_ in robot.geometry(action,.25):
                    self.assertTrue(np.isfinite(vertices).all())
                    self.assertLess(triangles.max(),len(vertices))
        mage=studio.GLB(studio.ASSETS/'mage/Mage.glb')
        self.assertTrue(set(studio.ACTIONS['mage'].values()).issubset(mage.animations))
        for action in studio.ACTIONS['mage'].values():
            with self.subTest(character='mage',action=action):
                first=mage.matrices(action,0); later=mage.matrices(action,.25)
                self.assertTrue(any(not np.allclose(first[k],later[k]) for k in first))
                self.assertTrue(all(np.isfinite(v).all() for v,_,_ in mage.geometry(action,.25)))
        for name in ('tree_pineTallA','tree_oak','mushroom_redGroup','rock_largeA'):
            self.assertTrue(studio.GLB(studio.ASSETS/'nature'/f'{name}.glb').geometry())

    def test_traveler_motion_and_normalized_gltf_accessors(self):
        actor=studio.GLB(studio.ASSETS/'traveler/survivor.glb')
        self.assertTrue(set(studio.ACTIONS['traveler'].values()).issubset(actor.animations))
        self.assertIn('STEP', {s.get('interpolation','LINEAR') for a in actor.animations.values() for s in a['samplers']})
        normalized=[i for i,a in enumerate(actor.doc['accessors']) if a.get('normalized')]
        self.assertTrue(normalized)
        for i in normalized:
            values=actor.accessor(i)
            self.assertLessEqual(float(values.max()),1.0)
            self.assertGreaterEqual(float(values.min()),-1.0)
        for action in studio.ACTIONS['traveler'].values():
            with self.subTest(action=action):
                first=actor.matrices(action,0); later=actor.matrices(action,.25)
                self.assertTrue(any(not np.allclose(first[k],later[k]) for k in first))
                geometry=actor.geometry(action,.25)
                self.assertTrue(all(np.isfinite(v).all() and f.max()<len(v) for v,f,_ in geometry))
                extent=np.ptp(np.concatenate([v for v,_,_ in geometry]),axis=0)
                self.assertTrue(np.all(extent < 10),extent)
                self.assertGreater(extent.max(),.2)

    def test_cli_renders_traveler(self):
        with tempfile.TemporaryDirectory() as tmp:
            out=Path(tmp)/'traveler.mp4'
            cmd=[sys.executable,str(ROOT/'world-studio/scripts/render.py'),'--scene',str(ROOT/'world-studio/examples/traveler-walk.json'),'--output',str(out)]
            result=subprocess.run(cmd,env={**os.environ,'OPENBLAS_NUM_THREADS':'1'},text=True,capture_output=True,timeout=120)
            self.assertEqual(result.returncode,0,result.stderr)
            info=subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(),'-hide_banner','-i',str(out)],capture_output=True,text=True).stderr
            self.assertIn('640x360',info); self.assertIn('Duration: 00:00:03.00',info)
            result=subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(),'-v','error','-i',str(out),'-f','null','-'],capture_output=True,text=True)
            self.assertEqual(result.returncode,0,result.stderr)

    def test_story_validation_and_movement(self):
        legacy=studio.validate_story({'duration':2})
        self.assertEqual(legacy['shots'][0]['movement'],'still')
        valid=studio.validate_story({'layout':'horizontal','shots':[{'world':'spirit','character':'mage','action':'walk','duration':2,'movement':'across','effect':'sparkles'}]})
        shot=valid['shots'][0]
        class Actor:
            def geometry(self,action,time):
                return [(np.array([[0.,0.,0.],[1.,0.,0.],[0.,1.,0.]]),np.array([[0,1,2]]),np.array([1,1,1]))]
        start=studio.actor_geometry(Actor(),shot,0)[0][0]
        later=studio.actor_geometry(Actor(),shot,1)[0][0]
        self.assertAlmostEqual(float((later-start)[0,0]),2.0)
        bad=[{'shots':[]},{'shots':[{}]*4},{'shots':[{'duration':6}]*3},
             {'shots':[{'movement':'across','action':'idle'}]},
             {'shots':[{'world':'spirit','effect':[]}]},
             {'shots':[{'character':'mage','action':'dance'}]},
             {'shots':[{'duration':True}]},{'shots':[{'world':'spirit','url':'https://example.com'}]},
             {'shots':[{}],'code':'execute'}, {'shots':'bad'}]
        for scene in bad:
            with self.subTest(scene=scene), self.assertRaises(ValueError): studio.validate_story(scene)

    def test_story_renders_three_shots(self):
        with tempfile.TemporaryDirectory() as tmp:
            out=Path(tmp)/'story.mp4'
            cmd=[sys.executable,str(ROOT/'world-studio/scripts/render.py'),'--scene',str(ROOT/'world-studio/examples/spirit-story.json'),'--output',str(out)]
            result=subprocess.run(cmd,env={**os.environ,'OPENBLAS_NUM_THREADS':'1'},capture_output=True,text=True,timeout=120)
            self.assertEqual(result.returncode,0,result.stderr)
            info=subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(),'-hide_banner','-i',str(out)],capture_output=True,text=True).stderr
            self.assertIn('Duration: 00:00:06.00',info); self.assertIn('640x360',info); self.assertNotIn('Audio:',info)
            frames=[]
            for timestamp in ('0.5','2.5','4.5'):
                r=subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(),'-v','error','-ss',timestamp,'-i',str(out),'-frames:v','1','-f','rawvideo','-pix_fmt','rgb24','-'],capture_output=True,timeout=30)
                self.assertEqual(r.returncode,0,r.stderr); self.assertEqual(len(r.stdout),640*360*3)
                frames.append(r.stdout)
            self.assertNotEqual(frames[0],frames[1]); self.assertNotEqual(frames[1],frames[2])

    def test_validation_rejects_unsafe_or_unsupported_inputs(self):
        invalid=[{'action':'arbitrary'}, {'world':'space'}, {'layout':[]}, {'duration':True},
                 {'duration':7}, {'character':'mage','action':'dance'}, {'character':[]}, {'asset':'../../x'}, {'duration':2,'url':'https://example.com'}, []]
        for data in invalid:
            with self.subTest(data=data),self.assertRaises(ValueError): studio.validate(data)

    def test_cli_renders_actual_mp4_and_refuses_overwrite(self):
        with tempfile.TemporaryDirectory() as tmp:
            out=Path(tmp)/'output.mp4'
            cmd=[sys.executable,str(ROOT/'world-studio/scripts/render.py'),'--scene',str(ROOT/'world-studio/examples/enchanted.json'),'--output',str(out)]
            env={**os.environ,'OPENBLAS_NUM_THREADS':'1'}
            result=subprocess.run(cmd,env=env,text=True,capture_output=True,timeout=90)
            self.assertEqual(result.returncode,0,result.stderr)
            self.assertEqual(out.read_bytes()[4:8],b'ftyp')
            info=subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(),'-hide_banner','-i',str(out)],capture_output=True,text=True).stderr
            self.assertIn('Duration: 00:00:03.00',info)
            self.assertIn('360x640',info)
            self.assertIn('20 fps',info)
            self.assertNotIn('Audio:',info)
            decoded=subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(),'-v','error','-i',str(out),'-f','null','-'],capture_output=True,text=True)
            self.assertEqual(decoded.returncode,0,decoded.stderr)
            original=out.read_bytes()
            result=subprocess.run(cmd,env=env,text=True,capture_output=True,timeout=90)
            self.assertNotEqual(result.returncode,0)
            self.assertEqual(original,out.read_bytes())

if __name__=='__main__': unittest.main()
