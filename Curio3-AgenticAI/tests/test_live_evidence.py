"""Replay the two published runs without network access or browser storage."""
import json
from pathlib import Path
import unittest

from agent import run
from prepare_logs import transcript


class LiveEvidence(unittest.TestCase):
    def replay(self, kind):
        logs = Path(__file__).resolve().parents[1] / 'logs'
        export = json.loads((logs / (kind + '.json')).read_text(encoding='utf8'))
        events = export['events']
        messages = export['transcript']
        start = events[0]
        request = start['request']
        self.assertEqual(transcript(export), (kind, (logs / (kind + '.md')).read_text(encoding='utf8')))

        if kind == 'learning':
            source = '\n'.join(request['overview'].values())
            data = dict(mode='study', query=request['question'], overview=True, source=source)
        else:
            queue = next(e for e in events if e.get('tool') == 'read_queue')
            # The export gives the free windows. Recreate the intervening block
            # without any private calendar record or meeting title.
            day = request['day']
            data = dict(mode='plan', query=request['question'], day=day,
                        start=request['start'], end=request['end'], budget=request['budget'],
                        items=queue['result']['items'],
                        busy=[dict(day=day, time='18:08', minutes=30)])

        lengths = []

        def replay_reply(system, history):
            self.assertEqual(system, start['system'])
            self.assertEqual(history, messages[:len(history)])
            lengths.append(len(history))
            reply = messages[len(history)]
            self.assertEqual(reply['role'], 'model')
            return reply['parts'][0]['text']

        actual = []
        run(data, replay_reply, actual.append, start['model'])
        self.assertEqual(lengths, list(range(1, len(messages), 2)))
        # Mirror the HTTP JSON round trip (numbered object keys become strings).
        self.assertEqual(json.loads(json.dumps(actual)), events)

    def test_learning_history_and_tool_results(self):
        self.replay('learning')

    def test_planning_history_and_tool_results(self):
        self.replay('planner')
