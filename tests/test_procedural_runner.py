import contextlib
import importlib.util
import io
from pathlib import Path
import subprocess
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

if __name__=='__main__': unittest.main()
