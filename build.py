"""Build with Python 3.9+ using only local files."""
from pathlib import Path
root = Path(__file__).resolve().parent
def source(name):
    return (root / 'src' / name).read_text(encoding='utf-8')
html = source('layout.html')
for tag, path in [('STYLES','style.css'),('MODEL','model.js'),('APP','app.js')]:
    html = html.replace('/*'+tag+'*/',source(path))
(root / 'UPI-Reliability-Lab.html').write_text(html,encoding='utf-8')
