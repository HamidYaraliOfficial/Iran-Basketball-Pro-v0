"""Captures 1600x900 store screenshots (fa + en) from the real game running in headless Chromium.
These are renders of the actual game at 1600x900, not photos of a physical phone."""
import sys, os, json
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
sys.path.insert(0, os.path.join(ROOT, 'tests'))
from harness import Session
OUT = os.path.join(ROOT, 'store', 'screenshots')

BOT = """
(() => {
  if (window.__bot) clearInterval(window.__bot);
  const G = window.__ibp.Game; let held = 0;
  window.__bot = setInterval(() => {
    const m = G.m; if (!m || !G.ctl) return; const c = m.ctrl, ctl = G.ctl;
    if (!c || m.phase !== 'live' || G.overlay || G.replay) { ctl.ax = ctl.ay = 0; return; }
    const dir = m.teams[0].dir, hx = dir > 0 ? 26.425 : 1.575, hy = 7.5;
    if (c.hasBall) {
      const dx = hx - c.x, dy = hy - c.y, d = Math.hypot(dx, dy); held += 0.03;
      if (c.st !== 'shoot') {
        ctl.ax = dx / d; ctl.ay = dy / d * 0.8; ctl.sprint = d > 7;
        if (d < 6.4 || held > 3.2) { ctl.edge.aDown = true; held = 0; }
      } else { ctl.ax = ctl.ay = 0; if (c.sh && c.sh.user && c.sh.t >= c.sh.apex - 0.01) ctl.edge.aUp = true; }
    } else {
      held = 0; const r = m.ball.holder || m.ball, dx = r.x - c.x, dy = r.y - c.y, d = Math.hypot(dx, dy) || 1;
      ctl.ax = dx / d; ctl.ay = dy / d; ctl.sprint = d > 4;
    }
  }, 30);
})()
"""

def run(lang):
    d = os.path.join(OUT, lang); os.makedirs(d, exist_ok=True)
    n = [0]
    with Session(1600, 900, touch=False) as s:
        p = s.open()
        def shot(name):
            n[0] += 1; p.wait_for_timeout(250); p.screenshot(path=os.path.join(d, '%02d-%s.png' % (n[0], name)))
        p.click('[data-act=settings]'); p.click('[data-k=lang][data-v=%s]' % lang); p.click('[data-k=quality][data-v=ultra]'); p.click('[data-k=replays][data-v=true]')
        p.click('.back'); p.wait_for_timeout(200)
        shot('home')
        p.click('[data-act=quick]'); p.select_option('[data-k=away]', 'taz'); shot('quick-match')
        p.click('[data-act=quickgo]'); p.wait_for_timeout(300)
        p.click('[data-a=skiptut]'); p.wait_for_timeout(300); shot('starting-five')
        p.click('[data-a=skipintro]'); p.wait_for_timeout(500)
        p.evaluate(BOT)
        # gameplay scenes: wait for an interesting moment
        got = {'drive': False, 'shot': False, 'def': False}
        for _ in range(400):
            st = p.evaluate("(()=>{const m=window.__ibp.Game.m;const c=m.ctrl;return {ph:m.phase,b:m.ball.state,bx:m.ball.x,bz:m.ball.z,hb:!!(c&&c.hasBall),cx:c?c.x:0,sp:c?Math.hypot(c.vx,c.vy):0,poss:m.poss,sc:[m.teams[0].score,m.teams[1].score],t:m.time}})()")
            if st['ph'] == 'live':
                if not got['drive'] and st['hb'] and st['sp'] > 3.5 and 9 < st['cx'] < 20: got['drive'] = True; shot('gameplay-drive')
                elif got['drive'] and not got['shot'] and st['b'] == 'shot' and st['bz'] > 2.2: got['shot'] = True; shot('gameplay-shot')
                elif got['shot'] and not got['def'] and st['poss'] == 1 and st['b'] == 'held': got['def'] = True; shot('gameplay-defense')
            if all(got.values()): break
            p.wait_for_timeout(120)
        # replay scene
        p.evaluate("window.__ibp.Game.startReplay()"); p.wait_for_timeout(900); shot('instant-replay')
        p.evaluate("window.__ibp.Game.endReplay()")
        # free throw with the shot meter
        p.evaluate("(()=>{const m=window.__ibp.Game.m;const u=m.teams[0].on[1];const o=m.teams[1].on[1];m.callFoul(o,u,'shooting',2);})()")
        p.wait_for_timeout(1400)
        p.evaluate("window.__ibp.Game.ctl.edge.aDown=true; window.__ibp.Game.ctl.held.a=true"); p.wait_for_timeout(330); shot('free-throw-meter')
        p.evaluate("window.__ibp.Game.ctl.edge.aUp=true"); p.wait_for_timeout(2500)
        # halftime / break
        p.evaluate("window.__ibp.Game.m.teams[0].score+=12; window.__ibp.Game.m.teams[1].score+=9; window.__ibp.Game.m.qs=window.__ibp.Game.m.qs")
        p.evaluate("clearInterval(window.__bot); window.__ibp.Game.m.q=2; window.__ibp.Game.m.clock=1"); p.wait_for_timeout(3500)
        shot('halftime')
        if p.query_selector('[data-a=box]'): p.click('[data-a=box]'); shot('box-score'); p.click('[data-a=back]') if p.query_selector('[data-a=back]') else None
        p.evaluate("(()=>{const m=window.__ibp.Game.m;m.q=4;m.teams[0].score+=8;})()")
        p.evaluate("window.__ibp.Game.closeOv(); window.__ibp.Game.paused=false; window.__ibp.Game.m.phase='live'; window.__ibp.Game.m.clock=1"); p.wait_for_timeout(2500)
        for _ in range(10):
            if p.query_selector('[data-a=finish]'): break
            p.wait_for_timeout(600)
        if p.query_selector('[data-a=finish]'): shot('final-result'); p.click('[data-a=finish]'); p.wait_for_timeout(300)
        while p.query_selector('.back'): p.click('.back'); p.wait_for_timeout(80)
        # league
        p.click('[data-act=league]'); p.click('[data-act=pickteam][data-id=ths]'); shot('league-team-select') if False else None
        p.click('[data-act=leaguego]'); p.wait_for_timeout(300); shot('league-next-game')
        p.click('[data-act=simseason]'); p.wait_for_timeout(3000)
        p.click('[data-k=table].tab'); shot('league-standings')
        p.click('[data-k=roster].tab'); p.wait_for_timeout(200); p.click('[data-act=pinfo]'); shot('player-card'); p.click('.mcard [data-act=modalclose]')
        p.click('[data-k=po].tab'); shot('playoffs')
        while p.query_selector('.back'): p.click('.back'); p.wait_for_timeout(80)
        # career creator
        p.click('[data-act=career]'); p.fill('[data-act=crname]', 'Kaveh' if lang == 'en' else 'کاوه'); p.click('[data-k=pos][data-v=PG]'); shot('career-creator')
        p.click('.back')
        p.click('[data-act=training]'); shot('training')
        p.click('[data-act=drill][data-id=three]'); p.wait_for_timeout(300); p.click('[data-a=startdrill]'); p.wait_for_timeout(600)
        p.keyboard.down('j'); p.wait_for_timeout(380); p.keyboard.up('j'); p.wait_for_timeout(300); shot('three-point-drill')
        p.click('#b-pause'); p.click('[data-a=quit]'); p.wait_for_timeout(200)
        while p.query_selector('.back'): p.click('.back'); p.wait_for_timeout(80)
        p.click('[data-act=shop]'); shot('store')
        print(lang, 'screens', n[0], 'errors', s.errors)
        return s.errors

if __name__ == '__main__':
    errs = []
    for l in ('fa', 'en'): errs += run(l)
    sys.exit(1 if errs else 0)
