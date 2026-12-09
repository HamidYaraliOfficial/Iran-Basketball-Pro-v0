import os, mimetypes, json, sys
from playwright.sync_api import sync_playwright
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'www')
HOST = 'https://appassets.androidplatform.net'
UA = 'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36'

class Session:
    def __init__(self, w=851, h=393, init_script=None, touch=True, lang=None):
        self.w, self.h, self.init_script, self.touch, self.lang = w, h, init_script, touch, lang
        self.errors, self.external = [], []
    def __enter__(self):
        self.pw = sync_playwright().start()
        self.br = self.pw.chromium.launch(args=['--autoplay-policy=no-user-gesture-required', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
        self.ctx = self.br.new_context(viewport={'width': self.w, 'height': self.h}, user_agent=UA, has_touch=self.touch, is_mobile=self.touch, device_scale_factor=1)
        self.ctx.route('**/*', self.route)
        self.page = self.ctx.new_page()
        self.page.on('console', lambda m: self.errors.append('console.' + m.type + ': ' + m.text) if m.type in ('error',) else None)
        self.page.on('pageerror', lambda e: self.errors.append('pageerror: ' + str(e)))
        if self.init_script: self.page.add_init_script(self.init_script)
        return self
    def route(self, route):
        url = route.request.url
        if url.startswith(HOST):
            p = url[len(HOST):].split('?')[0]
            if p in ('', '/'): p = '/index.html'
            fp = os.path.join(ROOT, p.lstrip('/'))
            if os.path.isfile(fp):
                ct = mimetypes.guess_type(fp)[0] or 'application/octet-stream'
                route.fulfill(status=200, body=open(fp, 'rb').read(), headers={'content-type': ct, 'cache-control': 'no-store'})
            else:
                route.fulfill(status=404, body='nf')
        elif url.startswith('data:') or url.startswith('blob:'):
            route.continue_()
        else:
            self.external.append(url); route.abort()
    def open(self):
        self.page.goto(HOST + '/index.html')
        self.page.wait_for_selector('#boot', state='hidden', timeout=15000)
        return self.page
    def __exit__(self, *a):
        self.br.close(); self.pw.stop()
