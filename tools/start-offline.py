"""Serve an extracted production build locally; no external network or packages."""
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from functools import partial
import webbrowser

root = Path(__file__).resolve().parent
if not (root / "index.html").is_file() or not (root / "sw.js").is_file():
    raise SystemExit("Extract the entire production build before launching.")
address = ("127.0.0.1", 8765)
server = ThreadingHTTPServer(address, partial(SimpleHTTPRequestHandler, directory=str(root)))
url = "http://127.0.0.1:8765/"
print("INFINITY offline: " + url + " (Ctrl+C to exit)", flush=True)
webbrowser.open(url)
try:
    server.serve_forever()
except KeyboardInterrupt:
    pass
finally:
    server.server_close()
