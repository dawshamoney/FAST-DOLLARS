import contextlib
import importlib.util
import io
from pathlib import Path
import re
import subprocess
import tempfile
import unittest

import imageio_ffmpeg
from PIL import Image, ImageChops

ROOT = Path(__file__).resolve().parents[1]
SCRIPT = ROOT / 'fictional-motion-poster' / 'scripts' / 'render.py'
IMAGE = ROOT / 'fictional-motion-poster' / 'assets' / 'sample-character.jpg'
spec = importlib.util.spec_from_file_location('motion_render', SCRIPT)
render = importlib.util.module_from_spec(spec)
spec.loader.exec_module(render)


def video_metadata(path):
    proc = subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), '-hide_banner', '-i', str(path)], capture_output=True, text=True)
    return proc.stderr


class MotionPosterTests(unittest.TestCase):
    def test_render_vertical_mp4_with_camera_motion(self):
        with tempfile.TemporaryDirectory() as d:
            video = Path(d) / 'result.mp4'
            render.render(IMAGE, video, 3, 'vertical', 'NIGHT RUNNER')
            self.assertEqual(video.read_bytes()[4:8], b'ftyp')
            meta = video_metadata(video)
            self.assertIn('Duration: 00:00:03.00', meta)
            self.assertIn('480x854', meta)
            self.assertIn('24 fps', meta)
            self.assertNotIn('Audio:', meta)
            frames = []
            for t in ('0.1', '2.7'):
                target = Path(d) / f'{t}.png'
                subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), '-hide_banner', '-loglevel', 'error', '-ss', t,
                                '-i', str(video), '-frames:v', '1', str(target)], check=True)
                with Image.open(target) as im:
                    frames.append(im.convert('RGB').copy())
            self.assertIsNotNone(ImageChops.difference(*frames).getbbox(), 'Expected camera movement between frames')

    def test_horizontal_mp4(self):
        with tempfile.TemporaryDirectory() as d:
            video = Path(d) / 'horizontal.mp4'
            render.render(IMAGE, video, 3, 'horizontal', '')
            self.assertIn('854x480', video_metadata(video))

    def test_cannot_overwrite_existing_file(self):
        with tempfile.TemporaryDirectory() as d:
            video = Path(d) / 'result.mp4'
            video.write_bytes(b'original')
            with self.assertRaisesRegex(ValueError, 'already exists'):
                render.render(IMAGE, video, 3)
            self.assertEqual(video.read_bytes(), b'original')

    def test_reject_invalid_inputs(self):
        with tempfile.TemporaryDirectory() as d:
            out = Path(d) / 'out.mp4'
            for duration in (2, 16):
                with self.assertRaises(ValueError):
                    render.render(IMAGE, out, duration)
            with self.assertRaisesRegex(ValueError, 'Latin'):
                render.render(IMAGE, out, 3, caption='مرحبا')
            with self.assertRaises(ValueError):
                render.render(IMAGE, Path(d) / 'wrong.jpg', 3)
            self.assertFalse(out.exists())

    def test_requires_fictional_confirmation(self):
        with contextlib.redirect_stderr(io.StringIO()), self.assertRaises(SystemExit):
            render.main(['--image', str(IMAGE), '--output', 'x.mp4'])


if __name__ == '__main__':
    unittest.main()
