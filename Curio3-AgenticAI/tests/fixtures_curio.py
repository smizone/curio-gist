"""Test-only fixtures. Never imported by the running app."""
def example(mode,day='2026-12-26'):
    if mode=='plan':
        return dict(mode='plan',day=day,start='18:00',end='19:00',budget=30,
            query='Fit the most study minutes from my whole queue without moving my existing appointment.',
            items=[dict(title=t,minutes=m,favourite=(m==22),category='AI') for t,m in
                [('Long',42),('Short',8),('Medium',22)]],
            busy=[dict(day=day,time='18:10',minutes=20)])
    return dict(mode='study',query='Was productivity up 60%? Check the time change from 100 to 40 and explain the caveat.',
                source='00:10 Twelve people tried one coding task.\n01:20 A headline claimed productivity rose 60%.\n01:45 Task time dropped from 100 to 40 minutes. Review time and quality were not measured.')

def fixture_run(data,emit):
    from agent import run,pack
    actions=([('read_queue',dict(query='')),('inspect_day',dict(day=data.get('day'))),('fit_sessions',dict(focus='all'))]
            if data['mode']=='plan' else [('find_passage',dict(phrase='60%')),('read_context',dict(section=2)),('check_change',dict(before=100,after=40))])
    replies=iter([pack(dict(tool=k,args=v)) for k,v in actions]+[pack(dict(final='Finished test.'))])
    run(data,lambda *_:next(replies),emit,'offline rehearsal')
