from pathlib import Path
import re
root = Path(__file__).resolve().parent
web = root / 'web'
html = re.sub(r'<script src="([a-z]+\.js)"></script>',
              lambda m: '<script>\n' + (web / m[1]).read_text() + '\n</script>',
              (web / 'index.html').read_text())
assert '<script src' not in html
(root / 'Choinka.html').write_text(html)
