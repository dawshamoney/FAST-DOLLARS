import contextlib
import importlib.util
import io
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
from PIL import Image, ImageChops
import imageio_ffmpeg

ROOT=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('runner',ROOT/'procedural-runner/scripts/render.py')
runner=importlib.util.module_from_spec(spec); spec.loader.exec_module(runner)


class ProceduralRunnerTests(unittest.TestCase):
    def test_runner_body_pose_changes(self):
        def pose(t):
            im=Image.new('RGB',(480,854),'black')
            p=runner.Painter3D(im); runner.draw_runner(p,t,runner.COLORS['teal']); p.finish()
            return im
        self.assertIsNotNone(ImageChops.difference(pose(0),pose(.2)).getbbox())

    def test_real_vertical_mp4(self):
        with tempfile.TemporaryDirectory() as tmp:
            p=Path(tmp)/'video.mp4'
            runner.render(p,2,'vertical','neon','teal','NEON RUNNER')
            self.assertEqual(p.read_bytes()[4:8],b'ftyp')
            result=subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(),'-hide_banner','-i',str(p)],capture_output=True,text=True)
            self.assertIn('Duration: 00:00:02.00',result.stderr)
            self.assertIn('480x854',result.stderr)
            self.assertIn('24 fps',result.stderr)
            self.assertNotIn('Audio:',result.stderr)

    def test_real_horizontal_mp4(self):
        with tempfile.TemporaryDirectory() as tmp:
            p=Path(tmp)/'video.mp4'
            runner.render(p,2,'horizontal','sunset','orange')
            r=subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(),'-hide_banner','-i',str(p)],capture_output=True,text=True)
            self.assertIn('854x480',r.stderr)

    def test_reject_invalid_options_and_overwrite(self):
        with tempfile.TemporaryDirectory() as tmp:
            p=Path(tmp)/'video.mp4'
            for duration in (1,9):
                with self.assertRaises(ValueError): runner.render(p,duration)
            with self.assertRaises(ValueError): runner.render(p,2,title='مرحبا')
            p.write_bytes(b'original')
            with self.assertRaises(ValueError): runner.render(p,2)
            self.assertEqual(p.read_bytes(),b'original')

    def test_title_fit_and_cleanup(self):
        with tempfile.TemporaryDirectory() as tmp:
            p=Path(tmp)/'video.mp4'
            with self.assertRaises(ValueError): runner.render(p,2,title='W'*32)
            self.assertFalse(p.exists())

class MultiShotTests(unittest.TestCase):
    def test_multi_shot_real_mp4(self):
        scene={'layout':'vertical','title':'SPIRIT JOURNEY','shots':[
            {'world':'forest','character':'spirit','action':'float','color':'purple','duration':2},
            {'world':'space','character':'robot','action':'walk','color':'teal','duration':2}]}
        with tempfile.TemporaryDirectory() as tmp:
            p=Path(tmp)/'story.mp4'
            runner.render_scene(p,scene)
            metadata=subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(),'-hide_banner','-i',str(p)],capture_output=True,text=True).stderr
            self.assertIn('Duration: 00:00:04.00',metadata)
            self.assertIn('480x854',metadata)
            self.assertEqual(p.read_bytes()[4:8],b'ftyp')

    def test_validate_unknown_fields_types_and_budget(self):
        bad=[
            {'layout':[],'shots':[{}]},
            {'shots':[{'world':[]}]},
            {'shots':[{'duration':True}]},
            {'shots':[{'duration':8},{'duration':8}]},
            {'shots':[{'world':'forest','url':'https://example.com'}]},
            {'shots':[{}], 'execute':'arbitrary code'},
            {'shots':[]},
            {'shots':[{'character':'celebrity'}]},
        ]
        for scene in bad:
            with self.subTest(scene=scene), self.assertRaises(ValueError): runner.validate_scene(scene)

    def test_spirit_and_robot_are_distinct(self):
        a=runner.draw_frame((320,568),0,24,'forest','purple','','spirit','float')
        b=runner.draw_frame((320,568),0,24,'forest','purple','','robot','walk')
        self.assertIsNotNone(ImageChops.difference(a,b).getbbox())

    def test_all_presets_and_body_poses(self):
        for world in runner.WORLDS:
            for character in runner.CHARACTERS:
                for action in runner.ACTIONS:
                    with self.subTest(world=world, character=character, action=action):
                        image=runner.draw_frame((160,284),0,24,world,'teal','',character,action)
                        self.assertEqual(image.size,(160,284))
        for character in runner.CHARACTERS:
            for action in runner.ACTIONS:
                def pose(t):
                    image=Image.new('RGB',(320,568),'black')
                    painter=runner.Painter3D(image)
                    runner.draw_runner(painter,t,runner.COLORS['teal'],character,action)
                    painter.finish()
                    return image
                with self.subTest(character=character,action=action):
                    self.assertIsNotNone(ImageChops.difference(pose(0),pose(.25)).getbbox())

    def test_cli_rejects_invalid_json_without_output(self):
        with tempfile.TemporaryDirectory() as tmp:
            path=Path(tmp)/'scene.json'; path.write_text('{bad')
            out=Path(tmp)/'result.mp4'
            result=subprocess.run([sys.executable,str(ROOT/'procedural-runner/scripts/render.py'),'--scene',str(path),'--output',str(out)],capture_output=True,text=True)
            self.assertNotEqual(result.returncode,0)
            self.assertIn('Render failed',result.stderr)
            self.assertFalse(out.exists())

if __name__=='__main__': unittest.main()
