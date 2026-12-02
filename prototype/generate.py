#!/usr/bin/env python3
"""Owner-operated experimental image-to-video runner, not a production service.

Only use fictional subjects for this prototype. No dependency beyond Python 3.9+.
"""
import argparse
import base64
import json
import os
from pathlib import Path
import re
import sys
import time
from urllib.error import HTTPError, URLError
from urllib.parse import urlparse
from urllib.request import Request, urlopen

MODEL_URL = 'https://api.replicate.com/v1/models/wan-video/wan-2.2-i2v-fast/predictions'
PREDICTIONS_URL = 'https://api.replicate.com/v1/predictions/'
MAX_IMAGE_BYTES = 1024 * 1024


class GenerationError(Exception):
    pass


def image_data_uri(path):
    path = Path(path)
    try:
        data = path.read_bytes()
    except OSError as exc:
        raise GenerationError(f'Cannot read image: {exc.strerror or "file error"}') from exc
    if not data or len(data) > MAX_IMAGE_BYTES:
        raise GenerationError('Use a nonempty JPEG or PNG no larger than 1 MiB.')
    if data.startswith(b'\xff\xd8\xff'):
        mime = 'image/jpeg'
    elif data.startswith(b'\x89PNG\r\n\x1a\n'):
        mime = 'image/png'
    else:
        raise GenerationError('Input must be a JPEG or PNG image.')
    return f'data:{mime};base64,{base64.b64encode(data).decode("ascii")}'


def api_request(url, token, payload=None):
    headers = {'Authorization': f'Bearer {token}', 'Accept': 'application/json'}
    data = None
    if payload is not None:
        headers['Content-Type'] = 'application/json'
        data = json.dumps(payload).encode('utf-8')
    req = Request(url, data=data, headers=headers, method='POST' if data else 'GET')
    try:
        with urlopen(req, timeout=30) as response:
            result = json.load(response)
    except HTTPError as exc:
        # Avoid printing provider bodies, image data, or credentials.
        raise GenerationError(f'Provider returned HTTP {exc.code}; check account, billing, and request settings.') from None
    except (URLError, TimeoutError, OSError):
        raise GenerationError('Could not reach the video provider. Check network access; a submitted job may still incur a charge.') from None
    except (ValueError, UnicodeError):
        raise GenerationError('Provider returned an invalid response.') from None
    if not isinstance(result, dict):
        raise GenerationError('Provider returned an unexpected response.')
    return result


def generate(image, prompt, token, *, timeout=600, poll_interval=5):
    if not token:
        raise GenerationError('REPLICATE_API_TOKEN is not configured in the environment.')
    if not prompt.strip() or len(prompt) > 2000:
        raise GenerationError('Enter a scene prompt of 1–2000 characters.')
    payload = {'input': {'image': image_data_uri(image), 'prompt': prompt,
                         'resolution': '480p', 'num_frames': 81,
                         'frames_per_second': 16, 'go_fast': True,
                         'disable_safety_checker': False}}
    prediction = api_request(MODEL_URL, token, payload)
    prediction_id = prediction.get('id')
    if not isinstance(prediction_id, str) or not re.fullmatch(r'[A-Za-z0-9_-]{1,100}', prediction_id):
        raise GenerationError('Provider did not return a valid job ID; check the provider dashboard before retrying.')
    print(f'Job {prediction_id} submitted. It may be billable even if this process stops.', file=sys.stderr)
    deadline = time.monotonic() + timeout
    while True:
        status = prediction.get('status')
        if status == 'succeeded':
            output = prediction.get('output')
            if isinstance(output, list):
                output = output[0] if len(output) == 1 else None
            if not isinstance(output, str) or urlparse(output).scheme != 'https' or not urlparse(output).hostname:
                raise GenerationError(f'Job {prediction_id} succeeded but did not return a video URL.')
            return output
        if status in ('failed', 'canceled'):
            raise GenerationError(f'Job {prediction_id} {status}; check the provider dashboard for details.')
        if status not in ('starting', 'processing', 'queued'):
            raise GenerationError(f'Job {prediction_id} returned an unknown state; check the provider dashboard.')
        remaining = deadline - time.monotonic()
        if remaining <= 0:
            raise GenerationError(f'Timed out waiting for job {prediction_id}. Check its provider dashboard before retrying; it may still be running or billable.')
        time.sleep(min(poll_interval, remaining))
        prediction = api_request(PREDICTIONS_URL + prediction_id, token)


def main(argv=None):
    parser = argparse.ArgumentParser(description='Experimental fictional-character video test (paid external service).')
    parser.add_argument('--image', required=True, help='JPEG or PNG up to 1 MiB')
    parser.add_argument('--prompt', required=True, help='Scene and motion description')
    parser.add_argument('--fictional-subject', action='store_true', help='Confirm the reference is an original fictional character')
    parser.add_argument('--approve-provider-and-cost', action='store_true', help='Approve sending the image and prompt to Replicate and paying any charges')
    args = parser.parse_args(argv)
    if not args.fictional_subject or not args.approve_provider_and_cost:
        parser.error('Both --fictional-subject and --approve-provider-and-cost are required. This is not a real-person or production workflow.')
    try:
        output = generate(args.image, args.prompt, os.environ.get('REPLICATE_API_TOKEN'))
    except GenerationError as exc:
        print(f'Error: {exc}', file=sys.stderr)
        return 1
    print(f'Video URL: {output}')
    print('Review the video, provider retention and licensing before use. This prototype does not delete provider data.')
    return 0


if __name__ == '__main__':
    sys.exit(main())
