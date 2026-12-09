"""E2E for league, manager, career, cup, training, shop, settings."""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from harness import Session
fails = []
def ok(c, m):
    print(('PASS ' if c else 'FAIL ') + m)
    if not c: fails.append(m)
def home(p):
    while p.query_selector('.back'): p.click('.back'); p.wait_for_timeout(60)
def ev(p, js): return p.evaluate(js)

with Session(851, 393, touch=False) as s:
    p = s.open()
    # ---- league
    p.click('[data-act=league]'); p.wait_for_timeout(100)
    p.click('[data-act=pickteam][data-id=ths]'); p.click('[data-act=leaguego]'); p.wait_for_timeout(200)
    ok(p.query_selector('.match') is not None, 'league hub shows next game')
    for tab in ['table', 'sched', 'roster', 'tac', 'club', 'stats', 'next']:
        p.click('[data-k=%s].tab' % tab); p.wait_for_timeout(80)
        ok(p.query_selector('.body') is not None, 'league tab ' + tab)
    p.click('[data-k=roster].tab'); p.click('[data-act=pinfo]'); p.wait_for_timeout(100)
    ok(p.query_selector('.mcard .attrs') is not None, 'player card opens'); p.click('.mcard [data-act=modalclose]'); p.wait_for_timeout(100)
    p.click('[data-k=next].tab')
    p.click('[data-act=simgame]'); p.wait_for_timeout(200)
    ok(p.query_selector('.bigscore') is not None, 'sim result screen'); p.click('[data-act=simdone]'); p.wait_for_timeout(100)
    rnd = ev(p, 'window.__ibp.save.slots.league.round'); ok(rnd == 1, 'round advanced after sim (round=%s)' % rnd)
    # play one match for real, quickly
    p.click('[data-act=playgame]'); p.wait_for_timeout(300)
    if p.query_selector('[data-a=skiptut]'): p.click('[data-a=skiptut]')
    p.click('[data-a=skipintro]'); p.wait_for_timeout(800)
    for q in range(4):
        if q == 3: ev(p, 'window.__ibp.Game.m.teams[0].score += 9')
        ev(p, 'window.__ibp.Game.m.clock = 1'); p.wait_for_timeout(1800)
        if p.query_selector('[data-a=cont]'): p.click('[data-a=cont]')
    for _ in range(12):
        if p.query_selector('[data-a=finish]'): break
        if p.query_selector('[data-a=cont]'): p.click('[data-a=cont]')
        ev(p, 'window.__ibp.Game.m.teams[0].score += 3'); ev(p, 'window.__ibp.Game.m.clock = 1'); p.wait_for_timeout(1500)
    ok(p.query_selector('[data-a=finish]') is not None, 'league match final overlay')
    p.click('[data-a=finish]'); p.wait_for_timeout(200)
    rnd = ev(p, 'window.__ibp.save.slots.league.round'); ok(rnd == 2, 'round advanced after played game (round=%s)' % rnd)
    p.click('[data-act=simseason]'); p.wait_for_timeout(300)
    ph = ev(p, 'window.__ibp.save.slots.league.phase'); ok(ph == 'playoffs', 'regular season simulated, phase=' + ph)
    p.click('[data-k=po].tab'); ok(p.query_selector('.rnd') is not None, 'playoff bracket visible')
    p.click('[data-k=next].tab')
    for _ in range(30):
        ph = ev(p, 'window.__ibp.save.slots.league.phase')
        if ph == 'done': break
        b = p.query_selector('[data-act=simgame]') or p.query_selector('[data-act=simpo]')
        if b:
            b.click(); p.wait_for_timeout(120)
            if p.query_selector('[data-act=simdone]'): p.click('[data-act=simdone]'); p.wait_for_timeout(80)
        else: break
    ok(ev(p, 'window.__ibp.save.slots.league.phase') == 'done', 'playoffs finished, champion crowned')
    p.click('[data-act=nextseason]'); p.wait_for_timeout(150)
    ok(ev(p, 'window.__ibp.save.slots.league.season') == 2, 'next season starts')
    home(p)
    # ---- manager
    p.click('[data-act=manager]'); p.click('[data-act=pickteam][data-id=iza]'); p.click('[data-act=leaguego]'); p.wait_for_timeout(150)
    ok(p.query_selector('[data-act=playgame]') is None and p.query_selector('[data-act=simgame]') is not None, 'manager mode: sim only')
    p.click('[data-k=club].tab'); p.click('[data-act=upgrade]'); p.wait_for_timeout(100)
    ok(ev(p, 'window.__ibp.save.slots.manager.teams.iza.facility') == 2, 'facility upgrade'); 
    p.click('[data-act=sign]'); p.wait_for_timeout(100)
    ok(ev(p, 'window.__ibp.save.slots.manager.teams.iza.players.length') == 13, 'free agent signed')
    home(p)
    # ---- career
    p.click('[data-act=career]'); p.wait_for_timeout(150)
    p.fill('[data-act=crname]', 'Tester'); p.click('[data-k=pos][data-v=PG]'); p.click('[data-act=careergo]'); p.wait_for_timeout(200)
    ok(ev(p, '!!window.__ibp.save.slots.career.me') , 'career player created')
    p.click('[data-k=me].tab'); p.wait_for_timeout(100)
    ok(p.query_selector('.attrs') is not None, 'player tab visible')
    p.click('[data-act=train][data-k=shoot]'); p.wait_for_timeout(100)
    pts = ev(p, 'window.__ibp.save.slots.career.me.pts'); ok(pts == 3, 'career has 3 points to spend')
    p.click('[data-act=spend]'); p.wait_for_timeout(80)
    ok(ev(p, 'window.__ibp.save.slots.career.me.pts') == 2, 'attribute point spent')
    p.click('[data-k=next].tab'); p.click('[data-act=playgame]'); p.wait_for_timeout(300)
    if p.query_selector('[data-a=skiptut]'): p.click('[data-a=skiptut]')
    p.click('[data-a=skipintro]'); p.wait_for_timeout(1200)
    ok(ev(p, 'window.__ibp.Game.m.ctrl && window.__ibp.Game.m.ctrl.id') == ev(p, 'window.__ibp.save.slots.career.me.pid') or ev(p, 'window.__ibp.Game.m.ctrl === null'), 'career controls only own player')
    p.click('#b-pause'); p.wait_for_timeout(150); ok(p.query_selector('.pause') is not None, 'pause menu'); p.click('[data-a=quit]'); p.wait_for_timeout(200)
    home(p)
    # ---- cup
    p.click('[data-act=cup]'); p.click('[data-act=pickteam][data-id=taz]'); p.click('[data-act=cupgo]'); p.wait_for_timeout(150)
    ok(p.query_selector('.bracket') is not None, 'cup bracket')
    for _ in range(8):
        if ev(p, '!!window.__ibp.save.slots.cup.champ'): break
        b = p.query_selector('[data-act=cupsim]') or p.query_selector('[data-act=cupsimall]')
        if not b: break
        b.click(); p.wait_for_timeout(100)
    ok(ev(p, '!!window.__ibp.save.slots.cup.champ'), 'cup completed')
    p.click('[data-act=cupend]'); p.wait_for_timeout(100)
    # ---- training drills
    p.click('[data-act=training]'); p.wait_for_timeout(100)
    for d in ['ft', 'mid', 'three', 'layup', 'slalom']:
        p.click('[data-act=drill][data-id=%s]' % d); p.wait_for_timeout(300)
        ok(ev(p, 'window.__ibp.Game.isActive()'), 'drill starts: ' + d)
        if p.query_selector('[data-a=startdrill]'): p.click('[data-a=startdrill]')
        p.keyboard.down('j'); p.wait_for_timeout(400); p.keyboard.up('j'); p.wait_for_timeout(400)
        p.click('#b-pause'); p.wait_for_timeout(100); p.click('[data-a=quit]'); p.wait_for_timeout(200)
        ok(not ev(p, 'window.__ibp.Game.isActive()'), 'drill quits: ' + d)
    home(p)
    # ---- shop & settings
    p.click('[data-act=shop]'); p.wait_for_timeout(100)
    w0 = ev(p, 'window.__ibp.save.wallet')
    p.click('[data-act=buy]'); p.wait_for_timeout(100)
    ok(ev(p, 'window.__ibp.save.wallet') < w0, 'shop purchase spends coins'); home(p)
    p.click('[data-act=settings]')
    for k, v in [('quality', 'low'), ('quality', 'ultra'), ('cam', 'follow'), ('layout', 'left'), ('fps', 90)]:
        p.click('[data-k=%s][data-v="%s"]' % (k, v)); p.wait_for_timeout(60)
    ok(ev(p, 'window.__ibp.save.settings.layout') == 'left', 'settings persist in memory')
    # persistence across reload
    p.evaluate('window.__ic.save()')
    p.reload(); p.wait_for_selector('#boot', state='hidden', timeout=15000)
    ok(ev(p, 'window.__ibp.save.settings.layout') == 'left' and ev(p, '!!window.__ibp.save.slots.career'), 'localStorage save survives reload')
    # back handler
    p.click('[data-act=about]') if p.query_selector('[data-act=about]') else None
    r = ev(p, 'window.__ic.back()')
    while r == 'menu': r = ev(p, 'window.__ic.back()')
    ok(r == 'exit', 'back() returns exit on home (got %s)' % r)
    print('errors', s.errors); print('external', s.external)
    ok(not s.errors, 'no JS errors'); ok(not s.external, 'no external requests')
print('FAILS' if fails else 'ALL MODES OK', fails)
sys.exit(1 if fails else 0)
