"""Run the local agent. Python standard library and a live Gemini key."""
import json, os, re, secrets, getpass, sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from agent import run, gemini, pack

PORT=8765
HOST='127.0.0.1:'+str(PORT)
CODE=secrets.token_urlsafe(10)
KEY=''

class Handler(BaseHTTPRequestHandler):
    def allowed(self):
        origin=self.headers.get('Origin','')
        if self.headers.get('Host')!=HOST or self.path!='/run' or not re.fullmatch(r'chrome-extension://[a-p]{32}',origin):
            self.send_error(403,'Use the Curio Chrome extension.');return False
        return True
    def headers_for_curio(self):
        self.send_header('Access-Control-Allow-Origin',self.headers.get('Origin'))
        self.send_header('Access-Control-Allow-Headers','Content-Type, X-Curio')
        self.send_header('Access-Control-Allow-Methods','POST, OPTIONS')
        self.send_header('Cache-Control','no-store')
    def do_OPTIONS(self):
        if self.allowed():
            self.send_response(204);self.headers_for_curio(); self.end_headers()
    def do_POST(self):
        if not self.allowed():return
        self.send_response(200);self.headers_for_curio()
        self.send_header('Content-Type','application/x-ndjson; charset=utf-8');self.end_headers()
        def emit(record):
            self.wfile.write((pack(record)+'\n').encode());self.wfile.flush()
        try:
            if not secrets.compare_digest(self.headers.get('X-Curio','').encode(),CODE.encode()):
                raise ValueError('Enter the pairing code shown in the running Python terminal.')
            size=int(self.headers.get('Content-Length','0'))
            if not 1<=size<=900000 or self.headers.get_content_type()!='application/json':
                raise ValueError('Send a smaller JSON request (under 900 KB).')
            data=json.loads(self.rfile.read(size))
            if not isinstance(data,dict):raise ValueError('Send an object with mode and query.')
            if data.get('live') is not True:
                raise ValueError('This version requires a live request. Reload Curio and use Run with Gemini.')
            if not KEY:raise ValueError('Stop Python with Control+C and run python3 server.py --live to enter your Gemini key privately.')
            model=data['model']
            if not re.fullmatch('gemini-[A-Za-z0-9.-]{3,80}',model):raise ValueError('Enter just the Gemini model ID.')
            run(data,lambda s,h:gemini(s,h,model,KEY),emit,model)
        except (BrokenPipeError,ConnectionResetError):return
        except ValueError as e:emit(dict(kind='error',message=str(e)))
        except (KeyError,TypeError,AttributeError,IndexError,OverflowError):
            emit(dict(kind='error',message='Check dates, minutes and source text. A field is missing or invalid.'))
    def log_message(self,*args):pass

def start_live(check=False, model='gemini-3.1-flash-lite'):
    from agent import clean_key, msg
    import warnings
    # --check ignores an old shell credential and prompts in the terminal.
    supplied='' if check else os.getenv('GEMINI_API_KEY','')
    if not supplied:
        with warnings.catch_warnings():
            warnings.simplefilter('error',getpass.GetPassWarning)
            try:
                supplied=getpass.getpass('Gemini API key (hidden, this session only): ')
            except (getpass.GetPassWarning,EOFError):
                raise ValueError('Use an interactive terminal with hidden input.') from None
    key=clean_key(supplied)
    if check:
        if not re.fullmatch('gemini-[A-Za-z0-9.-]{3,80}',model):
            raise ValueError('Enter the Gemini model ID only.')
        print('Checking '+model+' with one short generation. No library data is sent.')
        gemini('Return a short JSON object.',[msg('user','Reply with {"ok":true}.')],model,key)
        print('Gemini connection verified')
    return key

if __name__=='__main__':
    import argparse
    parser=argparse.ArgumentParser(description='Curio Python helper')
    parser.add_argument('--live',action='store_true',help='Enable Gemini')
    parser.add_argument('--check',action='store_true',help='Prompt for a fresh key and test one short generation before starting live mode')
    parser.add_argument('--model',default='gemini-3.1-flash-lite',help='Model ID to test. Select the same ID in the extension.')
    args=parser.parse_args()
    if not args.live:parser.error('Start the agent with python3 server.py --live. Local Gist works without the server.')
    try:server=ThreadingHTTPServer(('127.0.0.1',PORT),Handler)
    except OSError:sys.exit('Port 8765 is busy. Stop the other Curio server with Control+C.')
    try:
        try:KEY=start_live(args.check,args.model)
        except ValueError as e:sys.exit(str(e))
        status='Gemini verified' if args.check else 'Gemini key loaded, untested'
        print('Curio ready · '+status)
        print('Pairing code:',CODE,flush=True)
        print('Keep this window open. Press Control+C to stop.')
        server.serve_forever()
    except KeyboardInterrupt:print('Curio stopped.')
    finally:server.server_close()
