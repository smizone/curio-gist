"""Local planner regression tests. The Gemini transport is mocked."""
import json, unittest
from unittest.mock import patch
from agent import run, pack, gemini, plan_schema
from fixtures_curio import example, fixture_run

def scenario():
    data=example('plan')
    data['busy']=[dict(day=data['day'],time='18:08',minutes=30)]
    data['query']='Review my entire reading queue. Prioritise favourites where possible.'
    data['items'].extend([dict(title='Short A',minutes=2),dict(title='Short B',minutes=2)])
    return data

READ=dict(tool='read_queue',args=dict(query=''),purpose='Read all')
DAY=dict(tool='inspect_day',args=dict(day='2026-12-26'),purpose='Find free time')
FIT=dict(tool='fit_sessions',args=dict(focus='all'),purpose='Fit whole lessons')
FAV=dict(tool='fit_sessions',args=dict(focus='favourites'),purpose='Favourites only')
END=dict(final='Proposed 30 minutes in two sessions.')

class PlannerSteps(unittest.TestCase):
    def simulate(self,answers,data=None):
        output=[]; histories=[]; schemas=[]
        def ask(system,h):
            if histories:self.assertEqual(h[:-2],histories[-1])
            histories.append(h)
            schemas.append(plan_schema(h))
            return pack(answers[len(histories)-1])
        run(data or scenario(),ask,output.append,'test double')
        self.assertEqual([len(h) for h in histories],list(range(1,len(answers)*2,2)))
        self.assertEqual(output[-1]['kind'],'final')
        return output,schemas

    def test_order_and_window(self):
        for first,second in ((READ,DAY),(DAY,READ)):
            events,schemas=self.simulate([first,second,FIT,END])
            self.assertEqual(len(schemas[0]['anyOf']),2)
            self.assertEqual(schemas[1]['properties']['tool']['enum'],[second['tool']])
            self.assertEqual(schemas[2]['properties']['tool']['enum'],['fit_sessions'])
            self.assertEqual(schemas[3]['required'],['final'])
            proposal=events[-1]['proposal']
            self.assertEqual(proposal['total'],30)
            self.assertEqual([(s['time'],s['minutes'],s['title']) for s in proposal['sessions']],
                [('18:00',8,'Short'),('18:38',22,'Medium')])
            self.assertIn('approval',proposal['status'])

    def test_recover_from_batch_guess_and_exclusive_filter(self):
        events,schemas=self.simulate([[READ,DAY,FAV],dict(final='No appointments'),READ,DAY,FAV,FIT,END])
        calls=[r for r in events if r['kind']=='tool']
        self.assertEqual([r['turn'] for r in calls if 'error' in r['result']],[1,2,5])
        self.assertEqual(schemas[0],schemas[2])
        self.assertEqual(events[-1]['proposal']['total'],30)

    def test_favourites_only_preserved(self):
        data=scenario()
        data['query']='Only schedule favourites.'
        events,_=self.simulate([READ,DAY,FAV,dict(final='Proposed 22 minutes')],data)
        self.assertEqual(events[-1]['proposal']['total'],22)

    def test_gemini_schema_sent(self):
        with patch('urllib.request.urlopen') as f:
            f.return_value.__enter__.return_value.read.return_value=pack({'candidates':[{'content':{'parts':[{'text':pack(READ)}]}}]}).encode()
            h=[dict(role='user',parts=[dict(text=pack({'planner_step':{'allowed':['read_queue','inspect_day']}}))])]
            gemini('test',h,'gemini-test','mock')
            payload=json.loads(f.call_args.args[0].data)
            self.assertEqual(payload['generationConfig']['responseJsonSchema'],plan_schema(h))
            self.assertEqual(payload['contents'],h)
            self.assertIsNone(plan_schema([dict(role='user',parts=[dict(text='connection test')])]))

    def test_missing_content(self):
        with patch('urllib.request.urlopen') as f:
            f.return_value.__enter__.return_value.read.return_value=b'{"candidates":[{"finishReason":"MAX_TOKENS"}]}'
            with self.assertRaisesRegex(ValueError,'MAX_TOKENS'):gemini('test',[],'gemini-test','mock')
