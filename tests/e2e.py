"""End-to-end test in Chromium via the virtual appassets origin (same origin the Android shell serves)."""
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from harness import Session, HOST
fails = []
def ok(c, m):
    print(('PASS ' if c else 'FAIL ') + m)
    if not c: fails.append(m)
OUT = os.environ.get('SHOTS', '/tmp/shots'); os.makedirs(OUT, exist_ok=True)

def flow(s, lang):
    p = s.page
    while p.query_selector('.back'): p.click('.back'); p.wait_for_timeout(80)
    p.click('[data-act=settings]'); p.click('[data-k=lang][data-v=%s]' % lang); p.wait_for_timeout(100)
    ok(p.evaluate('document.documentElement.dir') == ('rtl' if lang == 'fa' else 'ltr'), lang + ': dir attribute')
    p.click('.back'); p.wait_for_timeout(100)
    # ---- quick match full game
    p.click('[data-act=quick]'); p.click('[data-act=quickgo]'); p.wait_for_timeout(300)
    if p.query_selector('[data-a=skiptut]'): p.click('[data-a=skiptut]')
    p.click('[data-a=skipintro]'); p.wait_for_timeout(1200)
    for q in range(4):
        p.keyboard.down('ArrowRight'); p.keyboard.press('k'); p.wait_for_timeout(500); p.keyboard.up('ArrowRight')
        p.keyboard.down('j'); p.wait_for_timeout(420); p.keyboard.up('j'); p.wait_for_timeout(500)
        if q == 3: p.evaluate('window.__ibp.Game.m.teams[0].score += 7')
        p.evaluate('window.__ibp.Game.m.clock = 1.5'); p.wait_for_timeout(2500)
        ph = p.evaluate('window.__ibp.Game.m.phase')
        if q < 3:
            ok(ph == 'qbreak' or ph == 'live', lang + ': quarter %d ends (phase=%s)' % (q + 1, ph))
            if ph == 'qbreak' and p.query_selector('[data-a=cont]'): p.click('[data-a=cont]')
            else:
                p.wait_for_timeout(2000)
                if p.query_selector('[data-a=cont]'): p.click('[data-a=cont]')
        p.wait_for_timeout(600)
    for _ in range(20):
        if p.evaluate('window.__ibp.Game.m.phase') == 'ended': break
        if p.query_selector('[data-a=cont]'): p.click('[data-a=cont]')
        p.evaluate('window.__ibp.Game.m.clock = 1'); p.wait_for_timeout(1500)
    p.wait_for_timeout(600)
    ok(p.evaluate('window.__ibp.Game.m.phase') == 'ended' or p.evaluate('!!document.querySelector(".final")'), lang + ': game reaches final')
    ok(p.query_selector('.final') is not None, lang + ': final overlay shown')
    p.screenshot(path=OUT + '/final_%s.png' % lang)
    p.click('[data-a=finish]'); p.wait_for_timeout(300)
    ok(p.evaluate('window.__ibp.Game.isActive()') is False, lang + ': game closed after finish')

with Session(851, 393, touch=False) as s:
    p = s.open()
    ok(p.query_selector('.tile.big') is not None, 'home renders')
    flow(s, 'fa'); flow(s, 'en')
    print('errors', s.errors); print('external requests', s.external)
    ok(not s.errors, 'no JS errors'); ok(not s.external, 'no external requests')
print('FAILS' if fails else 'ALL E2E OK', fails)
sys.exit(1 if fails else 0)
