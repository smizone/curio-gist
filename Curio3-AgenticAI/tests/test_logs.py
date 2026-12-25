import unittest
from prepare_logs import transcript
from agent import run
from fixtures_curio import example, fixture_run
class CheckExports(unittest.TestCase):
    def test_rehearsal_is_rejected(self):
        with self.assertRaisesRegex(ValueError,'rehearsal'):transcript({'mode':'offline rehearsal'})
    def test_structure(self):
        events=[]
        fixture_run(example('plan'),events.append)
        with self.assertRaises(ValueError):transcript({'mode':'live','events':events})
        events[0]['model']='test-double'
        kind,body=transcript({'mode':'live','events':events})
        self.assertEqual(kind,'planner')
        self.assertIn('Query 4 · 7 messages',body)
        self.assertIn('fit_sessions',body)
        with self.assertRaises(ValueError):transcript({'mode':'live','events':events[:-1]})
