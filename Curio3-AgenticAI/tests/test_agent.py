import unittest, json, threading
from copy import deepcopy
from http.client import HTTPConnection
from unittest.mock import patch
from agent import run, gemini, pack
from tools_curio import Tools, S
from fixtures_curio import example, fixture_run
import server

class Curio(unittest.TestCase):
    def test_planner_rehearsal(self):
        log=[]
        fixture_run(example('plan'),log.append)
        p=log[-1]['proposal']
        self.assertEqual(p['total'],30)
        self.assertEqual([(e['time'],e['minutes']) for e in p['sessions']],[('18:00',8),('18:30',22)])
        self.assertEqual(log[0]['model'],'offline rehearsal')
    def test_passage(self):
        log=[]
        fixture_run(example('study'),log.append)
        self.assertEqual(next(e for e in log if e.get('tool')=='check_change')['result']['percent_change'],-60)
        self.assertIn('quality',log[-1]['excerpts']['3'])
    def test_full_history_and_recovery(self):
        log=[]; history=[]
        seq=iter([{'final':'Guess'}, {'tool':'read_queue','args':{'query':''}},
                  {'tool':'inspect_day','args':{'day':'2026-12-26'}},
                  {'tool':'fit_sessions','args':{'focus':'all'}},{'final':'30 minutes'}])
        def ask(system,msgs):
            history.append(deepcopy(msgs))
            return pack(next(seq))
        run(example('plan'),ask,log.append,'test double')
        self.assertEqual([len(h) for h in history],[1,3,5,7,9])
        for old,new in zip(history,history[1:]):
            self.assertEqual(new[:-2],old)
            self.assertEqual([a['role'] for a in new[-2:]],['model','user'])
        self.assertIn('error',history[1][-1]['parts'][0]['text'])
        self.assertEqual(log[-1]['calls'],5)
    def test_gemini_request_and_key_separation(self):
        with patch('urllib.request.urlopen') as f:
            f.return_value.__enter__.return_value.read.return_value=pack({'candidates':[{'content':{'parts':[{'text':'private','thought':True},{'text':'ok'}]}}]}).encode()
            self.assertEqual(gemini('prompt',[],'gemini-test','testsecret'),'ok')
            self.assertNotIn(b'testsecret',f.call_args.args[0].data)
    def test_bounds(self):
        with self.assertRaisesRegex(ValueError,'10 calls'):
            run(example('plan'),lambda *_:'bad output',lambda _:None)
    def test_tool_schema(self):
        self.assertEqual(len(S),6)
        for spec in S.values():
            self.assertTrue(spec['description'])
            for field in spec['parameters']['properties'].values():self.assertTrue(field['description'])
        t=Tools(example('study'))
        for name,args in [('read_queue',{}),('check_change',{'before':True,'after':4}),('read_context',{}),('find_passage',{'phrase':'absent'}),('check_change',{'before':100,'after':40})]:
            with self.assertRaises(ValueError):t.call(name,args)
    def test_empty_and_wrong_date(self):
        t=Tools(example('plan'))
        with self.assertRaises(ValueError):t.call('inspect_day',{'day':'2026-12-25'})
        t.call('read_queue',{'query':'no-match'})
        t.call('inspect_day',{'day':t.day})
        self.assertEqual(t.call('fit_sessions',{'focus':'all'})['sessions'],[])
    def test_next_year_and_merged_conflicts(self):
        data=example('plan','2027-01-01')
        data['busy']+=[{'day':data['day'],'time':'18:15','minutes':42},{'day':'2026-12-31','time':'18:00','minutes':60}]
        t=Tools(data)
        self.assertEqual(t.inspect_day(t.day)['free'],[['18:00','18:10'],['18:57','19:00']])
    def test_over_budget(self):
        d=example('plan');d['budget']=7
        out=[];fixture_run(d,out.append)
        self.assertEqual(out[-1]['proposal']['total'],0)
    def test_http(self):
        with server.ThreadingHTTPServer(('127.0.0.1',0),server.Handler) as http:
            t=threading.Thread(target=http.serve_forever,daemon=True);t.start()
            try:
                for origin,code,status,last in [('https://example.org',server.CODE,403,None),('chrome-extension://'+'b'*32,'bad',200,'error'),('chrome-extension://'+'a'*32,server.CODE,200,'error')]:
                    client=HTTPConnection(*http.server_address,timeout=4)
                    client.request('POST','/run',pack({'mode':'plan'}),{'Host':server.HOST,'Origin':origin,'X-Curio':code,'Content-Type':'application/json'})
                    response=client.getresponse()
                    self.assertEqual(response.status,status)
                    if last:self.assertEqual(json.loads(response.read().splitlines()[-1])['kind'],last)
                    client.close()
            finally:http.shutdown()
