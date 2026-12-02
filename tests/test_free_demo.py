from pathlib import Path
import tempfile
import unittest
from unittest.mock import Mock
from prototype import free_demo


class FreeDemoTests(unittest.TestCase):
    def test_copies_mock_mp4_and_passes_documented_parameters(self):
        with tempfile.TemporaryDirectory() as d:
            image = Path(d) / 'image.jpg'
            video = Path(d) / 'remote.mp4'
            result = Path(d) / 'out.mp4'
            image.write_bytes(b'fictional test')
            video.write_bytes(b'\x00\x00\x00\x18ftypisom1234')
            client = Mock()
            client.predict.return_value = {'video': str(video)}
            factory = Mock(return_value=client)
            handle = Mock(return_value='test-file')
            self.assertEqual(free_demo.run_demo(image, 'run', result, factory, handle), result)
            self.assertEqual(result.read_bytes(), video.read_bytes())
            factory.assert_called_once_with(free_demo.SPACE)
            client.predict.assert_called_once_with('test-file', 'run', 480, 832, 49, 5, -1, api_name='/generate')

    def test_invalid_output_is_not_a_video(self):
        with tempfile.TemporaryDirectory() as d:
            image = Path(d) / 'image.jpg'
            video = Path(d) / 'remote.mp4'
            image.write_bytes(b'image')
            video.write_bytes(b'not-a-video-file')
            client = Mock()
            client.predict.return_value = str(video)
            with self.assertRaisesRegex(ValueError, 'MP4'):
                free_demo.run_demo(image, 'run', Path(d) / 'out.mp4', lambda _: client, lambda x: x)

    def test_missing_consent_stops_before_provider(self):
        with self.assertRaises(SystemExit):
            free_demo.main(['--image', 'fake.jpg', '--prompt', 'run'])

    def test_no_image_does_not_call_provider(self):
        factory = Mock()
        with self.assertRaises(ValueError):
            free_demo.run_demo('missing.jpg', 'run', 'out.mp4', factory, lambda x: x)
        factory.assert_not_called()


if __name__ == '__main__':
    unittest.main()
