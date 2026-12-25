"""Convert a reviewed Curio browser export to a Markdown transcript. No network access."""
import json
import sys
from pathlib import Path

def transcript(data):
    if data['mode']!='live':
        raise ValueError('This is a rehearsal. Use Run with Gemini and export a successful live run.')
    events=data['events']
    if not events or events[0].get('model')=='offline rehearsal' or events[-1]['kind']!='final':
        raise ValueError('Incomplete run. Export a successful run before creating submission logs.')
    rows=[r for r in events if r['kind']=='request']
    if len(rows)<2 or [r['messages'] for r in rows]!=list(range(1,2*len(rows),2)):
        raise ValueError('The request history is missing or incomplete.')
    calls=[r for r in events if r['kind']=='tool' and 'error' not in r['result']]
    names=list(dict.fromkeys(r['tool'] for r in calls))
    kind='planner' if events[-1]['proposal'] is not None else 'learning'
    need={'read_queue','inspect_day','fit_sessions'} if kind=='planner' else {'find_passage','read_context','check_change'}
    if not need.issubset(names):
        raise ValueError('The showcase example still needs '+', '.join(sorted(need-set(names)))+'. Use the matching prompt in README.md.')
    chunks=['# Curio · '+kind.title()+' run',f"Model {events[0]['model']} · {len(rows)} requests", 'Tools used in this example — '+', '.join(names)]
    for e in events:
        k=e['kind']
        if k=='request':header=f"Query {e['turn']} · {e['messages']} messages so far"
        elif k=='response':header=f"Model response {e['turn']}"
        elif k=='tool':header='Tool call and result'
        elif k=='start':header='Instructions and original request'
        else:header='Final answer and evidence'
        chunks.append('## '+header+'\n\n'+'\n'.join('    '+line for line in json.dumps(e,ensure_ascii=False,indent=2).splitlines()))
    return kind,'\n\n'.join(chunks)+'\n'
if __name__=='__main__':
    try:
        if len(sys.argv)!=2:raise ValueError('Use python3 prepare_logs.py followed by the downloaded JSON file path.')
        path=Path(sys.argv[1])
        kind,md=transcript(json.loads(path.read_text(encoding='utf8')))
        dst=Path(__file__).resolve().parent/'logs'/(kind+'.md')
        dst.parent.mkdir(exist_ok=True)
        index=2
        while dst.exists():
            dst=dst.with_name(kind+'-'+str(index)+'.md')
            index+=1
        with dst.open('x',encoding='utf8') as f:f.write(md)
        print('Created',dst,'\nReview for private details and compare the README tool list before committing.')
    except (OSError,KeyError,ValueError,TypeError) as exc:sys.exit(str(exc))
