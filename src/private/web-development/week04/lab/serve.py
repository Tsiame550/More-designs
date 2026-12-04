from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from functools import partial
ROOT=Path(__file__).resolve().parent
class Handler(SimpleHTTPRequestHandler):
    extensions_map={**SimpleHTTPRequestHandler.extensions_map, '.vtt':'text/vtt; charset=utf-8', '.mp4':'video/mp4', '.wav':'audio/wav'}
    def list_directory(self,path):
        self.send_error(403);return None
if __name__=='__main__':
    print('Classroom server: http://127.0.0.1:8765/ (Ctrl+C to stop)')
    with ThreadingHTTPServer(('127.0.0.1',8765),partial(Handler,directory=str(ROOT))) as server: server.serve_forever()
