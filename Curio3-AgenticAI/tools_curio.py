"""Curio tools. All time arithmetic runs in Python. No model can write to the planner."""
import re
from datetime import date

def tool(description, **fields):
    properties={}
    for name,(kind,help_text) in fields.items():
        properties[name]=dict(type=kind,description=help_text)
    return dict(description=description,parameters=dict(type="object",properties=properties,
                required=list(fields),additionalProperties=False))

S={
 "read_queue":tool("List eligible queue entries with IDs and duration in minutes.",
                   query=("string","Case-insensitive title/category substring. Empty string lists all.")),
 "inspect_day":tool("Check timed and untimed commitments for the selected date.",
                    day=("string","The requested local date, YYYY-MM-DD.")),
 "fit_sessions":tool("Optimise a non-overlapping selection under the exact time budget. A long item may be skipped.",
                     focus=("string","Use all or favourites. Uses the latest successful queue search.")),
 "find_passage":tool("Search the supplied source for a phrase and return matching section IDs.",
                     phrase=("string","Literal words or digits, or empty to sample the start.")),
 "read_context":tool("Read a matched section and the sections just before and after it.",
                     section=("integer","A positive section ID returned by find_passage.")),
 "check_change":tool("Compute percent change between two positive or zero measurements from the excerpts.",
                     before=("number","Original value greater than zero."),after=("number","New value, at least zero."))
}
def clock(v):
    return f"{v//60:02}:{v%60:02}"
def parse(t):
    if not isinstance(t,str) or not re.fullmatch(r"(?:[01]\d|2[0-3]):[0-5]\d",t):
        raise ValueError("Use a 24-hour time such as 18:30.")
    return int(t[:2])*60+int(t[3:])

def clean_min(v):
    if type(v)!=int or not 1<=v<=1440:
        raise ValueError("Enter whole minutes between 1 and 1440.")
    return v

def sections(src):
    chunks=[]
    for line in src.splitlines():
        line=line.strip()
        while line:
            split=line.rfind(' ',0,580) if len(line)>580 else len(line)
            if split<1: split=580
            chunks.append(line[:split])
            line=line[split:].strip()
    return chunks

class Tools:
    def __init__(self,data):
        self.data=data
        self.mode=data['mode']
        self.seen=set()
        self.context={}
        self.matches=[]
        self.result=None
        if self.mode=='plan':
            self.names=list(S)[:3]
            self.day=date.fromisoformat(data['day']).isoformat()
            self.begin=parse(data['start'])
            self.end=parse(data['end'])
            self.limit=clean_min(data['budget'])
            if self.end<=self.begin:
                raise ValueError('Set an end time after the start time on the same day.')
            if len(data['items'])>40: raise ValueError('Choose at most 40 queue items for a run.')
            self.items=[]
            for n,item in enumerate(data['items']):
                self.items.append(dict(id=n+1,title=str(item['title'])[:150],minutes=clean_min(item['minutes']),
                                 favourite=bool(item.get('favourite')),category=str(item.get('category',''))[:60]))
        elif self.mode=='study':
            self.names=list(S)[3:]
            self.parts=sections(data['source'])
            if not self.parts: raise ValueError('Paste an article or timestamped transcript first.')
        else: raise ValueError('Choose plan or study.')

    def call(self,name,args):
        if name not in self.names: raise ValueError("Choose a tool listed for this mode.")
        fields=S[name]['parameters']['properties']
        if not isinstance(args,dict) or set(args)!=set(fields):
            raise ValueError('Supply exactly these fields: '+', '.join(fields))
        for key,field in fields.items():
            if type(args[key]) not in {'integer':(int,), 'number':(float,int),'string':(str,)}[field['type']]:
                raise ValueError(key+' must be '+field['type']+'. '+field['description'])
        answer=getattr(self,name)(**args)
        self.seen.add(name)
        return answer

    def read_queue(self,query):
        q=query.strip().casefold()
        self.pool=[x for x in self.items if q in (x['title']+' '+x['category']).casefold()]
        self.result=None
        return {'items':self.pool,'hint':'Try an empty query for all items.' if not self.pool else 'Use IDs as shown.'}

    def inspect_day(self,day):
        if day!=self.day: raise ValueError('Inspect only the requested local day '+self.day+'.')
        busy=[]; untimed=0
        for row in self.data['busy']:
            if row.get('day')!=day: continue
            if not row.get('time'):
                untimed+=1
                continue
            t=parse(row['time'])
            busy.append((t,t+clean_min(row['minutes'])))
        self.gaps=[]
        at=self.begin
        for start,end in sorted(busy):
            if start>=self.end: break
            if start>at:self.gaps.append((at,start))
            at=max(at,end)
        if at<self.end:self.gaps.append((at,self.end))
        return dict(day=day,free=[[clock(a),clock(b)] for a,b in self.gaps],untimed=untimed,
                    note='Untimed tasks need review and do not block a slot.' if untimed else 'Timed conflicts excluded.')

    def fit_sessions(self,focus):
        if focus not in ('all','favourites'):raise ValueError('Choose all or favourites.')
        if not {'read_queue','inspect_day'}<=self.seen:raise ValueError('Run read_queue and inspect_day before fitting sessions.')
        pool=[i for i in self.pool if focus=='all' or i['favourite']]
        remaining=self.limit
        chosen=[]
        for start,end in self.gaps:
            cap=min(end-start,remaining)
            # 0/1 knapsack per free interval. On ties favour more favourites.
            fits={0:[]}
            for item in pool:
                for used,subset in sorted(fits.items(),reverse=True):
                    total=used+item['minutes']
                    if total>cap:continue
                    test=subset+[item]
                    if total not in fits or sum(x['favourite'] for x in test)>sum(x['favourite'] for x in fits[total]):
                        fits[total]=test
            for item in fits[max(fits)]:
                chosen.append(dict(id=item['id'],time=clock(start),minutes=item['minutes'],title=item['title']))
                start+=item['minutes'];remaining-=item['minutes'];pool.remove(item)
        self.result=dict(day=self.day,sessions=chosen,total=self.limit-remaining,unused=remaining,
                         status='Proposal only. User approval required.' if chosen else 'No whole item fits. Try a larger window.')
        return self.result

    def find_passage(self,phrase):
        ids=[j for j,text in enumerate(self.parts,1) if phrase.casefold() in text.casefold()]
        if not ids: raise ValueError('No literal match. Shorten the phrase or search for an empty string.')
        self.matches=ids[:5]
        return dict(sections=len(self.parts),hits=[dict(section=j,text=self.parts[j-1]) for j in self.matches])
    def read_context(self,section):
        if section not in self.matches:raise ValueError('Use a section ID from the most recent search.')
        excerpts={str(j):self.parts[j-1] for j in range(max(1,section-1),min(len(self.parts),section+1)+1)}
        self.context.update(excerpts)
        return excerpts
    def check_change(self,before,after):
        if before<=0 or after<0 or max(before,after)>1e12:raise ValueError('Use a positive baseline and non-negative measurements up to 1 trillion.')
        values=[float(x) for x in re.findall(r'(?<![\w.-])\d+(?:\.\d+)?(?!\w)', ' '.join(self.context.values()))]
        if before not in values or after not in values:raise ValueError('Both numbers must appear in read_context excerpts. Retrieve the source first.')
        return dict(before=before,after=after,percent_change=round((after-before)/before*100,3),
                    caution='Check units and comparability. This calculation alone cannot establish causation.')
