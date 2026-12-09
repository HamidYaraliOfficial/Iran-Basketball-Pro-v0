"""Store feature banners (1600x900) from real gameplay screenshots."""
import os
from playwright.sync_api import sync_playwright
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
FONT = os.path.join(ROOT, 'src', 'fonts')
LOGO = open(os.path.join(ROOT, 'assets', 'logo.svg')).read().replace('width="1024" height="1024"', 'width="100%" height="100%"')
TXT = {
  'fa': dict(dir='rtl', title='ایران بسکتبال پرو', sub='Iran Basketball Pro', tag='لیگ، جام، کریر بازیکن و مدیریت باشگاه — کاملاً آفلاین', by='ساخته‌شده توسط Hamid &amp; Hamed Yarali', chips=['۵ در ۵ واقعی', 'تمرین تعاملی', 'بدون تبلیغ']),
  'en': dict(dir='ltr', title='Iran Basketball Pro', sub='بسکتبال حرفه‌ای ایران', tag='League, cup, player career and club management — fully offline', by='Made by Hamid &amp; Hamed Yarali', chips=['Real 5-on-5', 'Interactive training', 'No ads']),
}
def html(lang):
    t = TXT[lang]; shots = os.path.join(ROOT, 'store', 'screenshots', lang)
    a = 'file://' + os.path.join(shots, '05-gameplay-shot.png'); b = 'file://' + os.path.join(shots, '12-league-standings.png'); c = 'file://' + os.path.join(shots, '04-gameplay-drive.png')
    chips = ''.join('<span>%s</span>' % x for x in t['chips'])
    return """<!doctype html><meta charset=utf-8><style>
@font-face{font-family:V;font-weight:400;src:url(file://%(f)s/Vazirmatn-Regular.woff2)}@font-face{font-family:V;font-weight:900;src:url(file://%(f)s/Vazirmatn-Black.woff2)}@font-face{font-family:V;font-weight:700;src:url(file://%(f)s/Vazirmatn-Bold.woff2)}
*{box-sizing:border-box}html{background:#0a0a0d;overflow:hidden}body{margin:0;width:1600px;height:900px;background:radial-gradient(1200px 800px at 80%% 10%%,#2a1608,#0a0a0d 60%%);font-family:V,Arial;color:#f5f3ef;position:relative;overflow:hidden;direction:%(dir)s}
.l{position:absolute;%(side)s:80px;top:100px;width:640px}.logo{width:150px;height:150px}h1{font-size:%(fs)spx;font-weight:900;margin:18px 0 0;line-height:1.15;white-space:nowrap}.sub{color:#ff6a13;font-size:36px;font-weight:700;letter-spacing:.04em;direction:ltr;text-align:%(al)s;margin-top:6px}
.tag{font-size:30px;margin-top:26px;color:#cfcfd8;line-height:1.7}.chips{margin-top:26px}.chips span{display:inline-block;background:#ff6a13;color:#160800;font-weight:900;font-size:28px;border-radius:40px;padding:8px 26px;margin:0 0 10px 14px}
.by{position:absolute;bottom:34px;%(side)s:80px;font-size:28px;color:#a4a4b2;direction:ltr}
.s{position:absolute;border-radius:26px;overflow:hidden;border:3px solid #ffffff22;box-shadow:0 30px 70px #000a}.s img{display:block;width:100%%;height:100%%;object-fit:cover}
.s1{%(oside)s:45px;top:90px;width:700px;height:394px;transform:rotate(%(r1)s)}.s2{%(oside)s:200px;top:440px;width:600px;height:338px;transform:rotate(%(r2)s)}.s3{%(oside)s:-10px;top:600px;width:360px;height:203px;transform:rotate(%(r1)s)}
</style><div class=l><div class=logo>%(logo)s</div><h1>%(title)s</h1><div class=sub>%(sub)s</div><div class=tag>%(tag)s</div><div class=chips>%(chips)s</div></div>
<div class="s s1"><img src="%(a)s"></div><div class="s s2"><img src="%(b)s"></div><div class="s s3"><img src="%(c)s"></div><div class=by>%(by)s</div>""" % dict(
        f=FONT, fs=88 if lang == 'fa' else 64, dir=t['dir'], side='right' if t['dir'] == 'rtl' else 'left', oside='left' if t['dir'] == 'rtl' else 'right', al='right' if t['dir'] == 'rtl' else 'left', r1='-3deg' if t['dir'] == 'rtl' else '3deg', r2='2deg' if t['dir'] == 'rtl' else '-2deg',
        logo=LOGO, title=t['title'], sub=t['sub'], tag=t['tag'], chips=chips, by=t['by'], a=a, b=b, c=c)
os.makedirs(os.path.join(ROOT, 'store', 'images'), exist_ok=True)
with sync_playwright() as pw:
    br = pw.chromium.launch(args=['--allow-file-access-from-files']); ctx = br.new_context(viewport={'width': 1600, 'height': 900})
    for lang in TXT:
        p = ctx.new_page(); open('/tmp/banner_%s.html' % lang, 'w').write(html(lang)); p.goto('file:///tmp/banner_%s.html' % lang); p.wait_for_timeout(700)
        p.screenshot(path=os.path.join(ROOT, 'store', 'images', 'banner-%s-1600x900.png' % lang)); p.close()
    br.close()
print('banners ok')
