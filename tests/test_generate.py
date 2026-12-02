import contextlib
import io
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

from prototype import generate as gen

EXAMPLE = Path(__file__).resolve().parents[1] / 'examples' / 'fictional-character.jpg'


class VideoPrototypeTests(unittest.TestCase):
    def test_example_is_a_small_jpeg(self):
        self.assertTrue(gen.image_data_uri(EXAMPLE).startswith('data:image/jpeg;base64,'))

    def test_rejects_non_images_and_large_files(self):
        with tempfile.TemporaryDirectory() as d:
            p = Path(d) / 'test.jpg'
            p.write_bytes(b'not an image')
            with self.assertRaises(gen.GenerationError):
                gen.image_data_uri(p)
            p.write_bytes(b'\xff\xd8\xff' + b'x' * gen.MAX_IMAGE_BYTES)
            with self.assertRaises(gen.GenerationError):
                gen.image_data_uri(p)

    def test_requires_both_explicit_acknowledgements(self):
        with patch.object(gen, 'generate') as call, contextlib.redirect_stderr(io.StringIO()):
            with self.assertRaises(SystemExit):
                gen.main(['--image', str(EXAMPLE), '--prompt', 'run'])
        call.assert_not_called()

    def test_missing_secret_never_calls_provider(self):
        with patch.object(gen, 'api_request') as api:
            with self.assertRaisesRegex(gen.GenerationError, 'not configured'):
                gen.generate(EXAMPLE, 'run', '')
        api.assert_not_called()

    def test_poll_success_and_safety_settings_with_mock_provider(self):
        responses = [{'id': 'job123', 'status': 'starting'},
                     {'id': 'job123', 'status': 'processing'},
                     {'id': 'job123', 'status': 'succeeded', 'output': 'https://example.com/video.mp4'}]
        with patch.object(gen, 'api_request', side_effect=responses) as api, patch.object(gen.time, 'sleep'):
            url = gen.generate(EXAMPLE, 'run through Dubai at night', 'fake-test-token')
        self.assertEqual(url, 'https://example.com/video.mp4')
        payload = api.call_args_list[0].args[2]['input']
        self.assertFalse(payload['disable_safety_checker'])
        self.assertEqual(payload['resolution'], '480p')
        self.assertTrue(payload['image'].startswith('data:image/jpeg;base64,'))
        self.assertEqual(api.call_args_list[1].args[0], gen.PREDICTIONS_URL + 'job123')

    def test_provider_failure_is_not_success(self):
        with patch.object(gen, 'api_request', return_value={'id': 'job123', 'status': 'failed'}):
            with self.assertRaisesRegex(gen.GenerationError, 'failed'):
                gen.generate(EXAMPLE, 'run', 'fake-test-token')

    def test_bad_id_cannot_redirect_polling(self):
        with patch.object(gen, 'api_request', return_value={'id': '../elsewhere', 'status': 'processing'}) as api:
            with self.assertRaisesRegex(gen.GenerationError, 'valid job ID'):
                gen.generate(EXAMPLE, 'run', 'fake-test-token')
        self.assertEqual(api.call_count, 1)

    def test_bad_video_url_rejected(self):
        with patch.object(gen, 'api_request', return_value={'id': '123', 'status': 'succeeded', 'output': 'javascript:bad'}):
            with self.assertRaisesRegex(gen.GenerationError, 'video URL'):
                gen.generate(EXAMPLE, 'run', 'fake-test-token')

    def test_timeout_warns_job_may_continue(self):
        with patch.object(gen, 'api_request', return_value={'id': '123', 'status': 'processing'}):
            with self.assertRaisesRegex(gen.GenerationError, 'still be running or billable'):
                gen.generate(EXAMPLE, 'run', 'fake-test-token', timeout=0)


if __name__ == '__main__':
    unittest.main()
