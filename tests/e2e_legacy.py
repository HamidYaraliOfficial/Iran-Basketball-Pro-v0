"""Old-WebView simulation: strip modern APIs, then verify the app boots; and verify the boot error screen."""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import harness
from harness import Session
fails = []
def ok(c, m):
    print(('PASS ' if c else 'FAIL ') + m)
    if not c: fails.append(m)
STRIP = """
delete window.WeakRef; delete window.FinalizationRegistry;
delete Element.prototype.replaceChildren; delete Array.prototype.flat; delete Array.prototype.flatMap; delete Array.prototype.at; delete String.prototype.at;
delete Object.fromEntries; delete String.prototype.replaceAll; delete Promise.allSettled; delete globalThis.globalThis;
"""
with Session(640, 360, init_script=STRIP) as s:
    p = s.open()
    ok(p.evaluate('typeof Array.prototype.flat') == 'function', 'boot.js polyfilled Array.flat')
    ok(p.evaluate('typeof WeakRef') == 'function', 'boot.js polyfilled WeakRef')
    p.tap('[data-act=quick]') if False else p.click('[data-act=quick]'); p.click('[data-act=quickgo]'); p.wait_for_timeout(300)
    if p.query_selector('[data-a=skiptut]'): p.click('[data-a=skiptut]')
    p.click('[data-a=skipintro]'); p.wait_for_timeout(1500)
    ok(p.evaluate('window.__ibp.Game.isActive()'), 'match runs on stripped engine at 640x360')
    ok(not s.errors, 'no errors on stripped engine: %s' % s.errors)
# broken bundle -> readable status page
class Broken(Session):
    def route(self, route):
        if route.request.url.endswith('/game.js'):
            return route.fulfill(status=200, body='throw new Error("deliberate test failure");', headers={'content-type': 'text/javascript'})
        return super().route(route)
with Broken(640, 360) as s:
    s.page.goto(harness.HOST + '/index.html'); s.page.wait_for_timeout(800)
    txt = s.page.inner_text('#bt-log')
    ok('deliberate test failure' in txt and 'Chrome' in txt and 'screen:' in txt, 'boot error page shows error + diagnostics')
print('FAILS' if fails else 'LEGACY OK', fails)
sys.exit(1 if fails else 0)
