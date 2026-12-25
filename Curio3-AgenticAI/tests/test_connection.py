import io, json, unittest
from contextlib import redirect_stdout
from unittest.mock import patch
from urllib.error import HTTPError
import agent, server

class GeminiSetup(unittest.TestCase):
    def test_refuses_pairing_code(self):
        with self.assertRaisesRegex(ValueError,'pairing code'):agent.clean_key(server.CODE)
    def test_reason_is_safe(self):
        for body in [b'bad: secret123',json.dumps({'error':{'status':'UNAUTHENTICATED','message':'secret123','details':[{'reason':'ACCESS_TOKEN_TYPE_UNSUPPORTED','metadata':{'key':'secret123'}}]}}).encode()]:
            http=HTTPError('https://example.invalid',401,'secret123',{},io.BytesIO(body))
            with patch('urllib.request.urlopen',side_effect=http):
                with self.assertRaises(ValueError) as e:agent.gemini('text',[],'gemini-test','secret123')
            self.assertIn('401',str(e.exception))
            self.assertNotIn('secret123',str(e.exception))
            if body.startswith(b'{'):self.assertIn('ACCESS_TOKEN_TYPE_UNSUPPORTED',str(e.exception))
    @patch.dict('os.environ',{'GEMINI_API_KEY':'old-test-secret-should-never-be-used'})
    @patch('getpass.getpass',return_value=' test-credential-123456 ')
    @patch('server.gemini',return_value='{"ok":true}')
    def test_verify_fresh(self,gemini,prompt):
        buf=io.StringIO()
        with redirect_stdout(buf):key=server.start_live(True)
        prompt.assert_called_once()
        gemini.assert_called_once()
        self.assertEqual(key,'test-credential-123456')
        self.assertEqual(gemini.call_args.args[-1],key)
        self.assertNotIn(key,buf.getvalue())
        self.assertIn('connection verified',buf.getvalue())
    @patch('getpass.getpass',return_value='synthetic-credential')
    @patch('server.gemini',side_effect=ValueError('Gemini HTTP 401'))
    def test_failed_generation(self,gemini,prompt):
        buf=io.StringIO()
        with redirect_stdout(buf),self.assertRaisesRegex(ValueError,'401'):server.start_live(True)
        self.assertNotIn('verified',buf.getvalue())
