"""Generate launcher icons, store icons and logos (PNG) from assets/logo.svg using headless Chromium."""
import os, sys
from playwright.sync_api import sync_playwright
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
SVG = open(os.path.join(ROOT, 'assets', 'logo.svg')).read()
RES = os.path.join(ROOT, 'android', 'app', 'src', 'main', 'res')
STORE = os.path.join(ROOT, 'store', 'images')
for d in [STORE] + [os.path.join(RES, 'mipmap-' + k) for k in ('mdpi', 'hdpi', 'xhdpi', 'xxhdpi', 'xxxhdpi')] + [os.path.join(RES, 'mipmap-anydpi-v26'), os.path.join(ROOT, 'docs')]:
    os.makedirs(d, exist_ok=True)

def page_html(size, mode):
    glyph = SVG.replace('width="1024" height="1024"', 'width="100%" height="100%"')
    if mode == 'transparent':
        return '<body style="margin:0;background:transparent"><div style="width:%dpx;height:%dpx">%s</div></body>' % (size, size, glyph)
    if mode == 'fg':  # adaptive foreground: glyph in the central 60 %
        pad = int(size * 0.2)
        return '<body style="margin:0;background:transparent"><div style="width:%dpx;height:%dpx;padding:%dpx;box-sizing:border-box">%s</div></body>' % (size, size, pad, glyph)
    radius = {'square': 0, 'round': size // 2, 'rounded': int(size * 0.22)}[mode]
    pad = int(size * 0.10)
    return ('<body style="margin:0;background:transparent"><div style="width:%dpx;height:%dpx;border-radius:%dpx;overflow:hidden;'
            'background:radial-gradient(circle at 50%% 38%%,#2a1608 0%%,#0a0a0d 62%%);box-shadow:inset 0 0 0 %dpx rgba(255,106,19,.55);padding:%dpx;box-sizing:border-box">%s</div></body>'
            % (size, size, radius, max(2, size // 64), pad, glyph))

jobs = []
for k, px in (('mdpi', 48), ('hdpi', 72), ('xhdpi', 96), ('xxhdpi', 144), ('xxxhdpi', 192)):
    jobs.append((os.path.join(RES, 'mipmap-' + k, 'ic_launcher.png'), px, 'rounded'))
    jobs.append((os.path.join(RES, 'mipmap-' + k, 'ic_launcher_round.png'), px, 'round'))
    jobs.append((os.path.join(RES, 'mipmap-' + k, 'ic_launcher_fg.png'), int(px * 108 / 48), 'fg'))
jobs += [(os.path.join(STORE, 'icon-512.png'), 512, 'rounded'), (os.path.join(STORE, 'icon-1024.png'), 1024, 'rounded'), (os.path.join(STORE, 'icon-512-square.png'), 512, 'square'),
         (os.path.join(STORE, 'logo-transparent-1024.png'), 1024, 'transparent'), (os.path.join(STORE, 'logo-transparent-512.png'), 512, 'transparent'), (os.path.join(ROOT, 'docs', 'logo.png'), 256, 'rounded')]
with sync_playwright() as pw:
    b = pw.chromium.launch(); ctx = b.new_context(device_scale_factor=1)
    for path, size, mode in jobs:
        pg = ctx.new_page(); pg.set_viewport_size({'width': size, 'height': size}); pg.set_content(page_html(size, mode))
        pg.screenshot(path=path, omit_background=True, clip={'x': 0, 'y': 0, 'width': size, 'height': size}); pg.close()
    b.close()
print('icons:', len(jobs))
