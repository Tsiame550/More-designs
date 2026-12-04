from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from functools import partial
if __name__ == '__main__':
    handler = partial(SimpleHTTPRequestHandler, directory=str(Path(__file__).resolve().parent))
    with ThreadingHTTPServer(('127.0.0.1', 8765), handler) as server:
        print('Local classroom lab: http://127.0.0.1:8765/ (Ctrl+C to stop)', flush=True)
        server.serve_forever()
