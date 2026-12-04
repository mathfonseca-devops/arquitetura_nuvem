import contextlib
import importlib.util
import io
import json
import os
from pathlib import Path
import unittest
from unittest.mock import patch
import urllib.error

spec = importlib.util.spec_from_file_location('health_handler', Path(__file__).with_name('handler.py'))
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)

class Reply:
    status = 200
    def __enter__(self): return self
    def __exit__(self, *args): pass
    def read(self, limit): return b'ok'

class HealthTests(unittest.TestCase):
    def setUp(self):
        self.context = type('Context', (), {'aws_request_id': 'synthetic-unit-test'})()
        self.env = patch.dict(os.environ, {'TARGET_URL': 'https://example.com'})
        self.env.start()
        self.addCleanup(self.env.stop)

    def test_three_services_and_emf_metrics(self):
        log = io.StringIO()
        with patch.object(module.urllib.request, 'urlopen', return_value=Reply()) as call, contextlib.redirect_stdout(log):
            result = module.lambda_handler({}, self.context)
        self.assertEqual(result['statusCode'], 200)
        self.assertEqual(call.call_count, 3)
        entries = [json.loads(line) for line in log.getvalue().splitlines()]
        self.assertEqual(entries[-1]['Available'], 1)
        self.assertIn('_aws', entries[-1])

    def test_http_failure_is_reported(self):
        with patch.object(module.urllib.request, 'urlopen', side_effect=urllib.error.HTTPError('https://example.com', 503, 'unavailable', {}, None)), contextlib.redirect_stdout(io.StringIO()):
            result = module.lambda_handler({}, self.context)
        self.assertEqual(result['statusCode'], 503)
        self.assertFalse(result['available'])

    def test_event_does_not_override_target(self):
        with patch.object(module.urllib.request, 'urlopen', return_value=Reply()) as call, contextlib.redirect_stdout(io.StringIO()):
            module.lambda_handler({'url': 'http://169.254.169.254'}, self.context)
        self.assertTrue(all(args.args[0].full_url.startswith('https://example.com/') for args in call.call_args_list))

    def test_configuration_requires_https(self):
        os.environ['TARGET_URL'] = 'http://example.com'
        with self.assertRaises(ValueError): module.lambda_handler({}, self.context)

if __name__ == '__main__': unittest.main()
