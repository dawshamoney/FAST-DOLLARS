#!/usr/bin/env python3
"""Experimental, fictional-only test against a third-party public ZeroGPU Space.

This is NOT a Capafy integration or production renderer; quotas and availability vary.
"""
import argparse
from pathlib import Path
import shutil
import sys

SPACE = 'Gojoosama/wan22-i2v'


def run_demo(image, prompt, output, client_factory, handle_file):
    path = Path(image)
    if not path.is_file():
        raise ValueError('Reference image not found.')
    if not prompt.strip() or len(prompt) > 2000:
        raise ValueError('The prompt must contain 1–2000 characters.')
    client = client_factory(SPACE)
    # Endpoint name and argument order taken from the Space's public /config on 2026-12-02.
    result = client.predict(handle_file(str(path)), prompt, 480, 832, 49, 5, -1, api_name='/generate')
    if isinstance(result, dict):
        result = result.get('video')
    if not isinstance(result, (str, Path)):
        raise ValueError('The Space did not return a local video file.')
    video = Path(result)
    if not video.is_file() or video.stat().st_size < 12:
        raise ValueError('The Space returned an empty or missing file.')
    with video.open('rb') as f:
        if f.read(12)[4:8] != b'ftyp':
            raise ValueError('The returned file does not appear to be an MP4.')
    target = Path(output)
    if target.resolve() != video.resolve():
        shutil.copyfile(video, target)
    return target


def main(argv=None):
    p = argparse.ArgumentParser(description='Free-quota fictional image-to-video experiment; no service guarantee.')
    p.add_argument('--image', required=True)
    p.add_argument('--prompt', required=True)
    p.add_argument('--output', default='free-demo.mp4')
    p.add_argument('--fictional-subject', action='store_true')
    p.add_argument('--approve-third-party-transfer', action='store_true')
    args = p.parse_args(argv)
    if not args.fictional_subject or not args.approve_third_party_transfer:
        p.error('Confirm a fictional subject and transfer to the third-party Space; do not upload real people.')
    try:
        from gradio_client import Client, handle_file
    except ImportError:
        print('Install the optional gradio_client package first. See prototype/FREE_TEST.md.', file=sys.stderr)
        return 1
    try:
        output = run_demo(args.image, args.prompt, args.output, Client, handle_file)
    except Exception as exc:
        print(f'The free demo failed or is unavailable ({type(exc).__name__}). No video was produced. Quota, service access, API compatibility, or model errors may be responsible.', file=sys.stderr)
        return 1
    print(f'Video saved to {output}. Review quality and rights; do not sell based on this demo.')
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
