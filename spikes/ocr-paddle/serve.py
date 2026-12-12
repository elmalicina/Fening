"""
Serves this folder like `python -m http.server`, plus two extra headers.

The headers make the page "cross-origin isolated". Only then may the browser
run the OCR model on several processor cores instead of one.

Run from this folder:  python serve.py
Then open:             http://127.0.0.1:5199  (laptop)
                       http://<laptop IP>:5199  (phone, same Wi-Fi)

Note: browsers switch isolation on only for secure pages (https or the
laptop's own 127.0.0.1). The test page shows whether it worked.
"""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

PORT = 5199


class IsolatedHandler(SimpleHTTPRequestHandler):
    def end_headers(self):
        # The two headers that allow several cores (see the ppu-paddle-ocr README).
        self.send_header("Cross-Origin-Opener-Policy", "same-origin")
        self.send_header("Cross-Origin-Embedder-Policy", "require-corp")
        super().end_headers()


if __name__ == "__main__":
    print(f"Serving on port {PORT}. Press Ctrl+C to stop.")
    ThreadingHTTPServer(("", PORT), IsolatedHandler).serve_forever()
