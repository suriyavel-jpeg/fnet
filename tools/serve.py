"""Serve only the study app's files over loopback."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from io import BytesIO
import os
import webbrowser
from papers import PAPERS, local_paper

ROOT = Path(__file__).resolve().parents[1]
class AppFiles(SimpleHTTPRequestHandler):
    def send_head(self):
        path = Path(self.translate_path(self.path)).resolve()
        try:
            name = path.relative_to(ROOT).parts
        except ValueError:
            self.send_error(404)
            return
        if name in ((),('index.html',)):
            html=(ROOT/'index.html').read_bytes().replace(b'src="app.js?', b'src="js/app.js?')
            self.send_response(200)
            self.send_header('Content-Type','text/html; charset=utf-8')
            self.send_header('Content-Length',str(len(html)))
            self.end_headers()
            return BytesIO(html)
        if name[0] not in ('fnet.css','math.js','math.css','js','data','img','exams','pdf.min.mjs','pdf.worker.min.mjs'):
            self.send_error(404)
            return
        if name and name[0]=='exams':
            if len(name)!=2 or name[1] not in PAPERS:
                self.send_error(404)
                return
            try:
                local_paper(name[1])
            except (ValueError, OSError) as exc:
                self.log_error('Paper unavailable: %s',exc)
                self.send_error(502,'Could not load the verified AAPT paper')
                return
        return super().send_head()

    def list_directory(self, path):
        self.send_error(404)

    def guess_type(self,path):
        if path.endswith(('.js','.mjs')):
            return 'text/javascript'
        return super().guess_type(path)

if __name__ == '__main__':
    os.chdir(ROOT)
    address='http://localhost:8765/#home'
    try:
        server=ThreadingHTTPServer(('127.0.0.1',8765),AppFiles)
    except OSError:
        raise SystemExit('Could not use port 8765. Close the previous fnet server and try again.')
    print('Open',address,'in your original browser profile. Press Ctrl+C to stop.')
    webbrowser.open(address)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()
