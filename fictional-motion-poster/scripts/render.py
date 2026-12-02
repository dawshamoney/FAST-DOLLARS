#!/usr/bin/env python3
"""Render a short silent motion poster from an original fictional image.

This tool animates the camera over a still image; it is not an AI video model.
No networking, identity verification or content moderation is provided.
"""
import argparse
from pathlib import Path
import subprocess
import tempfile
import textwrap

from PIL import Image, ImageDraw, ImageFont, ImageOps, UnidentifiedImageError
import imageio_ffmpeg

MAX_BYTES = 15 * 1024 * 1024
MAX_PIXELS = 16_000_000
SIZES = {'vertical': (480, 854), 'horizontal': (854, 480)}


def validate_image(path):
    path = Path(path)
    if not path.is_file() or path.stat().st_size > MAX_BYTES:
        raise ValueError('Image missing or larger than 15 MiB.')
    try:
        with Image.open(path) as src:
            if src.format not in {'JPEG', 'PNG', 'WEBP'}:
                raise ValueError('Use a JPEG, PNG, or WebP image.')
            if src.width * src.height > MAX_PIXELS or min(src.size) < 128:
                raise ValueError('Image must be at least 128 pixels on each side and under 16 megapixels.')
            image = ImageOps.exif_transpose(src).convert('RGB')
            image.load()
            return image
    except (UnidentifiedImageError, OSError, Image.DecompressionBombError) as exc:
        raise ValueError('Unable to read the image safely.') from exc


def make_overlay(size, caption, dest):
    width, height = size
    overlay = Image.new('RGBA', size, (0, 0, 0, 0))
    if caption:
        # English/Latin text only: no shaping engines or font dependencies assumed.
        if not caption.isascii() or not caption.isprintable() or len(caption) > 70:
            raise ValueError('Caption must be printable Latin text, at most 70 characters.')
        try:
            font = ImageFont.truetype('DejaVuSans-Bold.ttf', max(20, width // 18))
        except OSError:
            font = ImageFont.load_default()
        draw = ImageDraw.Draw(overlay)
        words, lines, line = caption.split(), [], ''
        for word in words:
            test = f'{line} {word}'.strip()
            if draw.textbbox((0, 0), test, font=font)[2] > width - 80 and line:
                lines.append(line)
                line = word
            else:
                line = test
        if line:
            lines.append(line)
        if len(lines) > 3 or any(draw.textbbox((0, 0), line, font=font)[2] > width - 80 for line in lines):
            raise ValueError('Caption is too long to fit; use shorter words or text.')
        line_height = max(26, width // 15)
        top = height - (len(lines) * line_height + 65)
        draw.rounded_rectangle((20, top - 18, width - 20, height - 25), radius=16, fill=(8, 12, 28, 205))
        for i, line in enumerate(lines):
            draw.text((40, top + i * line_height), line, font=font, fill=(255, 255, 255, 255), stroke_width=1, stroke_fill=(0, 0, 0, 100))
    overlay.save(dest)


def render(image_path, output, duration=6, layout='vertical', caption=''):
    if layout not in SIZES or not isinstance(duration, int) or not 3 <= duration <= 15:
        raise ValueError('Choose vertical or horizontal and a duration of 3–15 seconds.')
    image = validate_image(image_path)
    width, height = SIZES[layout]
    out = Path(output)
    if out.suffix.lower() != '.mp4':
        raise ValueError('Output file must end in .mp4.')
    if out.exists():
        raise ValueError('Output already exists; choose a new filename.')
    out.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix='fictional-poster-') as tmp:
        tmp = Path(tmp)
        still, overlay = tmp / 'still.jpg', tmp / 'overlay.png'
        # Work at 1.25x target resolution to give the simulated camera room to zoom.
        image = ImageOps.fit(image, (int(width * 1.25), int(height * 1.25)), method=Image.Resampling.LANCZOS)
        image.save(still, quality=90)
        make_overlay((width, height), caption, overlay)
        expression = (
            f"[0:v]zoompan=z='min(1.0+0.0009*on,1.18)':"
            f"x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':"
            f"d=1:s={width}x{height}:fps=24[bg];"
            '[bg][1:v]overlay=0:0:shortest=1,format=yuv420p[out]'
        )
        cmd = [imageio_ffmpeg.get_ffmpeg_exe(), '-hide_banner', '-loglevel', 'error', '-y',
               '-loop', '1', '-framerate', '24', '-i', str(still),
               '-loop', '1', '-framerate', '24', '-i', str(overlay),
               '-filter_complex', expression, '-map', '[out]', '-t', str(duration),
               '-an', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '23',
               '-movflags', '+faststart', str(out)]
        result = subprocess.run(cmd, capture_output=True, text=True, timeout=180)
        if result.returncode != 0:
            out.unlink(missing_ok=True)
            raise RuntimeError('Video encoding failed: ' + result.stderr[-1000:])
    if not out.is_file() or out.stat().st_size < 1000:
        raise RuntimeError('Encoder returned no usable output.')
    return out


def main(argv=None):
    p = argparse.ArgumentParser(description='Silent fictional-character motion poster; not AI animation.')
    p.add_argument('--image', required=True)
    p.add_argument('--output', required=True)
    p.add_argument('--duration', type=int, default=6)
    p.add_argument('--layout', choices=SIZES, default='vertical')
    p.add_argument('--caption', default='')
    p.add_argument('--fictional-only', action='store_true', help='Confirm the artwork is fictional, authorized, and not based on a real person.')
    args = p.parse_args(argv)
    if not args.fictional_only:
        p.error('Confirm --fictional-only before rendering.')
    try:
        path = render(args.image, args.output, args.duration, args.layout, args.caption)
    except (ValueError, RuntimeError, subprocess.TimeoutExpired) as exc:
        p.exit(1, f'Render failed: {exc}\n')
    print(f'Created {path}: {args.duration}s, {args.layout}, silent; animated camera over a still image.')


if __name__ == '__main__':
    main()
