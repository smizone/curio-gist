"""Reproduce the live failure pattern offline, without making model calls."""
import json, unittest
from agent import run, pack
from prepare_logs import transcript

SOURCE="""00:10 A company conducted an experiment involving 50 developers.
01:20 The company announced that AI improved developer productivity by 75%.
01:45 Before using AI, developers took 120 minutes to complete a task. After using AI, they took 30 minutes.
02:10 Code quality, defects and review time were not measured."""
REQUEST='Investigate the 75% productivity claim. Find the claim, examine its surrounding context, calculate the actual percentage change using the appropriate tool and explain what the evidence supports and what it leaves out.'
FIND={'tool':'find_passage','args':{'phrase':'120 minutes'}}
READ={'tool':'read_context','args':{'section':3}}
CALC={'tool':'check_change','args':{'before':120,'after':30}}
END={'final':'Task time fell by 75% [3]. Overall productivity was not established [4].'}

class Recovery(unittest.TestCase):
    def simulate(self,actions,question=REQUEST):
        data=dict(mode='study',source=SOURCE,query=question,overview=True)
        events=[]; requests=[]
        def ask(system,messages):
            if requests:self.assertEqual(messages[:-2],requests[-1])
            requests.append(messages)
            return pack(actions[len(requests)-1])
        run(data,ask,events.append,'test double')
        self.assertEqual([len(r) for r in requests],list(range(1,2*len(actions),2)))
        inputs=[json.loads(r[-1]['parts'][0]['text']) for r in requests]
        return events,inputs
    def test_wrong_order_and_premature_answer(self):
        events,inputs=self.simulate([CALC,READ,FIND,CALC,END,READ,END,CALC,END])
        for i in (0,1,2):self.assertIn('find_passage',inputs[i]['next_action'])
        for i in (3,4,5):self.assertIn('"section": 3',inputs[i]['next_action'])
        for i in (6,7):self.assertIn('check_change',inputs[i]['next_action'])
        self.assertIn('error',inputs[7]['result'])
        self.assertEqual(inputs[8]['result']['percent_change'],-75.0)
        self.assertEqual(events[-1]['kind'],'final')
        self.assertIn('4',events[-1]['excerpts'])
    def test_clean_study(self):
        events,inputs=self.simulate([FIND,READ,CALC,END])
        self.assertEqual([x['tool'] for x in inputs[1:]],['find_passage','read_context','check_change'])
        self.assertEqual(events[-1]['calls'],4)
        self.assertEqual(inputs[-1]['result']['percent_change'],-75.0)
        self.assertIn('Query 4 · 7 messages',transcript(dict(mode='live',events=events))[1])
    def test_qualitative_task(self):
        events,inputs=self.simulate([FIND,READ,{'final':'The study left out quality [4].'}],'Assess the caveats.')
        self.assertFalse(inputs[0]['requires_calculation'])
        self.assertEqual(events[-1]['calls'],3)
