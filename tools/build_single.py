"""Inline the site into one HTML file (for the private Claude page copy).
Usage: python3 tools/build_single.py OUT.html [--claude]
--claude adds the Claude page's share button and drops the service worker and manifest links."""
import re, sys, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
out, claude = sys.argv[1], "--claude" in sys.argv
html = (root / "index.html").read_text()
css = (root / "styles.css").read_text()
html = html.replace('<link rel="stylesheet" href="styles.css">', "<style>\n" + css + "</style>")
def inline(m):
    return "<script>\n" + (root / m.group(1)).read_text() + "\n</script>"
html = re.sub(r'<script src="([^"]+)"></script>', inline, html)
if claude:
    for pat in [r'<link rel="manifest"[^>]*>\n', r'<link rel="icon"[^>]*>\n', r'<link rel="apple-touch-icon"[^>]*>\n', r'<meta name="robots"[^>]*>\n', r'<script>if\("serviceWorker".*?</script>\n']:
        html = re.sub(pat, "", html)
    html = html.replace('<h1>Park day helper</h1>', '<h1>Park day helper</h1><claude-share></claude-share>')
pathlib.Path(out).write_text(html)
print("wrote", out, len(html), "bytes")
