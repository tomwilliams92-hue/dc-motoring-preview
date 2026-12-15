#!/usr/bin/env python3
"""Builds the three DC Motoring canvas options (A Paper, B Obsidian, C Split) and the chooser page.

Same DC content in all three; only tones, logo, hero treatment and the cinematic moments differ.
Run: python3 build_options.py
"""
from pathlib import Path

ROOT = Path(__file__).resolve().parent
CREDIT = (Path.home() / "AI Integration/brand/site-credit/tomoni-credit.html").read_text().strip()

SIZES = {  # name: (widths, full w, full h)
    "hero": ((960, 1600, 2400), 2400, 1601),
    "porsche": ((600, 1000), 1000, 1250),
    "bentley": ((800, 1400), 1400, 637),
    "audi": ((800, 1400), 1400, 636),
    "aston": ((720, 1200), 1200, 1500),
    "dan": ((480, 720), 720, 900),
    "dbs": ((960, 1600), 1600, 917),
    "gt3-10": ((720, 1280), 1280, 853),
    "gt3-13": ((720, 1280), 1280, 853),
    "gt3-14": ((720, 1280), 1280, 853),
    "gt3-17": ((720, 1280), 1280, 853),
    "gt3-23": ((720, 1280), 1280, 1919),
    "gt3-25c": ((720, 1280), 1280, 853),
    "gt3-26": ((720, 1280), 1280, 853),
}


def img(name, alt, sizes="(max-width: 899px) 100vw, 50vw", lazy=True, extra=""):
    widths, w, h = SIZES[name]
    srcset = ", ".join(f"img/{name}-{x}.webp {x}w" for x in widths)
    load = ' loading="lazy" decoding="async"' if lazy else ' fetchpriority="high"'
    return (f'<img src="img/{name}-{widths[-1]}.webp" srcset="{srcset}" sizes="{sizes}" '
            f'width="{w}" height="{h}" alt="{alt}"{load}{extra}>')


ARR = ('<span class="arr" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" '
       'stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span>')
ERR_SVG = ('<svg viewBox="0 0 20 20" role="img" aria-label="Error"><circle cx="10" cy="10" r="9" fill="currentColor"/>'
           '<path class="k" d="M10 5.5v5.5" stroke-width="2" stroke-linecap="round"/>'
           '<circle class="k" cx="10" cy="14.25" r="1.25"/></svg>')
ICON = ('<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" '
        'stroke-linejoin="round" aria-hidden="true">{}</svg>')


def h2(*lines, cls=""):
    out = []
    for i, t in enumerate(lines):
        out.append(f'<span class="ln{" mute" if i else ""}"><span>{t}</span></span>')
    return f'<h2 class="mr{(" " + cls) if cls else ""}">{"".join(out)}</h2>'


NAV = [("What I source", "#cars"), ("How it works", "#how"), ("About Dan", "#about"), ("Questions", "#questions")]

CFG = {
    "a": dict(file="a-paper.html", name="Paper", title="Version A, Paper canvas", body='data-v="a"',
              logo="logo-light-480", hdr="hdr",
              how="pnl t-green", checks="pnl t-white", cmp="pnl t-white", report="pnl t-white",
              call="pnl t-green", ftr="ftr", hpin=False, statement=False, hero="hero hero-a", clean=True),
    "b": dict(file="b-obsidian.html", name="Obsidian", title="Version B, Obsidian canvas",
              body='data-v="b" data-ground="dark"', logo="logo-dark-480", hdr="hdr hdr-dark",
              how="pnl t-green", checks="pnl t-paper", cmp="pnl t-dark2", report="pnl t-dark2",
              call="pnl t-cream", ftr="ftr stone", hpin=True, statement=False, hero="hero"),
    "c": dict(file="c-split.html", name="Split", title="Version C, Split canvas",
              body='data-v="c" data-ground="dark" data-shift', logo="logo-light-480", hdr="hdr",
              how="pnl t-green", checks="pnl t-white", cmp="pnl t-cream", report="pnl t-tint",
              call="pnl t-dark2", ftr="ftr", hpin=False, statement=True, hero="hero hero-c"),
}
ORDER = ["a", "b", "c"]


def arr(c):
    """Arrow circles on buttons: kept on B and C, dropped on A (clean)."""
    return "" if c.get("clean") else ARR


INTRO = """<script>(function(d){try{if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;d.classList.add('mo');if(!sessionStorage.getItem('dcIntro'))d.classList.add('intro')}catch(e){}window.dcT=setTimeout(function(){d.classList.remove('intro');d.classList.add('mo-go')},6000)})(document.documentElement)</script>
"""
LOADER = """<div class="loader" id="loader" aria-hidden="true"><div class="loader__panel"></div><div class="loader__panel"></div><div class="loader__progress"><span class="loader__line"></span><span class="loader__count">0%</span></div></div>
"""


def g(c, tone):
    """data-ground attribute, only used by C (page colour shift)."""
    return f' data-ground="{tone}"' if c["statement"] else ""


def head(title, hero=True, intro=False):
    pre = ""
    if hero:
        pre = ('<link rel="preload" as="image" type="image/webp" '
               'imagesrcset="img/hero-960.webp 960w, img/hero-1600.webp 1600w, img/hero-2400.webp 2400w" '
               'imagesizes="(max-width: 899px) 170vw, 100vw" fetchpriority="high">\n')
    return f"""<!doctype html>
<html lang="en-GB" class="no-js">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex">
<title>DC Motoring · {title}</title>
<script>document.documentElement.classList.replace('no-js','js')</script>
{INTRO if intro else ""}<link rel="preload" href="fonts/Geist-Variable.woff2" as="font" type="font/woff2" crossorigin>
{pre}<link rel="icon" href="img/icon-32.png" type="image/png">
<link rel="stylesheet" href="shared/canvas.css">
</head>
"""


def header(c):
    links = "".join(f'<li><a href="{h}">{t}</a></li>' for t, h in NAV)
    if c.get("clean"):
        links += '<li><a class="nav-call" href="#call">Request a call</a></li>'
        return f"""<a class="skip" href="#main">Skip to content</a>
<header class="hdr">
  <a class="logo" href="#top" aria-label="DC Motoring, back to the top"><img class="on-dark" src="img/logo-dark-480.webp" width="480" height="310" alt="DC Motoring"><img class="on-light" src="img/logo-light-480.webp" width="480" height="310" alt=""></a>
  <nav aria-label="Main"><ul>{links}</ul></nav>
  <button class="menu-btn" type="button" aria-expanded="false" aria-controls="sheet" aria-label="Open menu"><span></span></button>
</header>
<div class="sheet" id="sheet" hidden>
  <ul>{links}</ul>
</div>
"""
    return f"""<a class="skip" href="#main">Skip to content</a>
<header class="{c['hdr']}">
  <a class="logo" href="#top" aria-label="DC Motoring, back to the top"><img src="img/{c['logo']}.webp" width="480" height="310" alt="DC Motoring"></a>
  <nav aria-label="Main"><ul>{links}</ul></nav>
  <a class="btn" href="#call">Request a call{ARR}</a>
  <button class="menu-btn" type="button" aria-expanded="false" aria-controls="sheet" aria-label="Open menu"><span></span></button>
</header>
<div class="sheet" id="sheet" hidden>
  <ul>{links}</ul>
  <a class="btn" href="#call">Request a call{ARR}</a>
</div>
"""


def hero(c):
    if c.get("clean"):
        return f"""<section class="hero hero-a" id="top" aria-labelledby="hero-h">
  <div class="hero-media">{img('hero', 'Dark green Porsche 911 GT3 on a mountain road', '(max-width: 899px) 170vw, 100vw', lazy=False)}</div>
  <div class="hero-scrim"></div>
  <div class="hero-in">
    <div class="hero-top">
      <h1 id="hero-h"><span class="ln"><span>The car you want</span></span><span class="ln"><span>The service you deserve</span></span></h1>
      <p class="hero-sub">Professional car sourcing</p>
    </div>
    <div class="hero-foot">
      <p class="lede">Found, checked and driven before you commit, anywhere in the UK.</p>
      <div class="btns"><a class="btn" href="#call">Request a call</a><a class="tl" href="#how">How it works</a></div>
    </div>
  </div>
</section>
"""
    return f"""<section class="{c['hero']}" id="top"{g(c, 'dark')} aria-labelledby="hero-h">
  <div class="hero-media">{img('hero', 'Dark green Porsche 911 GT3 on a mountain road', '(max-width: 899px) 170vw, 100vw', lazy=False)}</div>
  <div class="hero-fade"></div><div class="hero-scrim"></div>
  <div class="hero-in">
    <div>
      <span class="chip">UK-wide car search</span>
      <h1 id="hero-h"><span class="ln"><span>The car you want.</span></span><span class="ln mute"><span>The service you deserve.</span></span></h1>
      <p class="hero-sub">Professional car sourcing</p>
    </div>
    <div class="hero-foot">
      <p class="lede">Found, checked and driven before you commit, anywhere in the UK.</p>
      <div class="btns">
        <a class="btn" href="#call">Request a call{ARR}</a>
        <a class="btn btn-alt" href="#how">How it works{ARR}</a>
      </div>
    </div>
  </div>
</section>
"""


def facts(c):
    return f"""<div class="facts"{g(c, 'dark')}>
  <div class="fact rv"><b>Ex-Porsche</b><span>specialist, where my love for cars started</span></div>
  <div class="fact rv" style="--d:.06s"><b>Nearly <span class="big-n" data-count="10">10</span> years</b><span>of relationship management experience</span></div>
  <div class="fact rv" style="--d:.12s"><b>UK-wide</b><span>car search</span></div>
</div>
"""


CARS = [
    ("porsche", "4/5", "Sports car", "Porsche 911 Turbo S", "Grey Porsche 911 Turbo S parked on a cobbled street"),
    ("bentley", "2.2/1", "Grand tourer", "Bentley Continental GT", "Dark blue Bentley Continental GT seen from the side"),
    ("audi", "2.2/1", "Performance estate", "Audi RS6 Avant", "Two grey Audi RS cars parked side by side"),
    ("aston", "4/5", "Sports car", "Aston Martin Vantage", "Aston Martin Vantage seen from the front"),
]


def cars(c):
    cards = "".join(
        f'<figure class="card"><div class="ph" style="--ar:{ar}">{img(n, alt, "(max-width: 899px) 80vw, 960px")}</div>'
        f'<figcaption><span class="lbl">{lbl}</span><b>{model}</b></figcaption></figure>'
        for n, ar, lbl, model, alt in CARS)
    ask = ('<figure class="card card-ask"><div class="ph" style="--ar:4/5"><h3>After something else?</h3>'
           f'<a class="btn btn-line" href="#call">Tell me what you’re after{arr(c)}</a></div></figure>')
    hp = " data-hpin" if c["hpin"] else ""
    return f"""<section class="t-ground sec cars" id="cars"{hp}{g(c, 'paper')} aria-labelledby="cars-h">
  <div class="in">
    <div class="sec-head">
      <div>
        {h2('Supercars, sports cars, high-end SUVs and saloons').replace('<h2 ', '<h2 id="cars-h" ')}
        <p class="lede rv">Porsche, Ferrari, Lamborghini, Aston Martin, Range Rover, BMW&nbsp;M and top-end Audi and Mercedes.</p>
      </div>
      <div class="rail-ctl">
        <button class="rnd" type="button" data-dir="-1" aria-controls="rail" aria-label="Previous cars"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
        <button class="rnd" type="button" data-dir="1" aria-controls="rail" aria-label="Next cars"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>
      </div>
    </div>
  </div>
  <div class="rail" id="rail" role="region" tabindex="0" aria-label="Examples of cars I source">
    <div class="track">{cards}{ask}</div>
  </div>
  <div class="in rail-foot">
    <div class="rail-bar"><span></span></div>
    <p class="note">Photos show the kind of car I source</p>
  </div>
</section>
"""


def statement(c):
    if not c["statement"]:
        return ""
    words = "You tell me the car you want. I find it and look after you until it’s yours.".split()
    spans = " ".join(f'<span class="w">{w}</span>' for w in words)
    return f"""<section class="t-ground sec statement"{g(c, 'paper')} aria-label="What I do">
  <div class="in"><p>{spans}</p></div>
</section>
"""


STEPS = [
    ("Tell me the car", "gt3-14", "Dark green Porsche 911 GT3 parked beside a mountain road with shrubs behind",
     "One call. Make, model, spec, colour, mileage, budget and when you need it by.", "a written brief we both agree on"),
    ("I search the UK", "gt3-13", "Dark green Porsche 911 GT3 driving round a hairpin bend on a mountain road",
     "Dealers, specialists, auctions and private sellers, including cars that never reach the big websites.", "updates from me as I go"),
    ("I shortlist the best few", "gt3-17", "Dark green Porsche 911 GT3 parked on a road beneath low cloud and misty hills",
     "Not a hundred adverts. The few cars worth your time, and what I honestly think of each one.", "a short report on each car and what I’d do next"),
    ("I see it, check it and drive it", "gt3-23", "Close-up of a Porsche 911 GT3 automatic gear selector with stitched black leather",
     'Before you commit, I go and see the car in person, go through my checks and take it for a proper test drive. <a href="#checks">See what I check</a>',
     "a PDF report on the car, with photos and the result of every check"),
    ("I negotiate", "gt3-26", "Black leather rear seats and stitched bucket seat inside a Porsche 911 GT3",
     "I agree the price and the terms with the seller, so you don’t have to haggle.", "a final price to say yes or no to"),
    ("You get the keys", "gt3-10", "Dark green Porsche 911 GT3 in side profile on a misty mountain road",
     "Collected or delivered to your door, with the paperwork done.", "your car"),
]


def how(c):
    tabs, panels = [], []
    for i, (t, ph, alt, p, get) in enumerate(STEPS, 1):
        on = i == 1
        no = str(i) if c.get("clean") else f"0{i}"
        tabs.append(f'<button role="tab" id="how-t{i}" aria-controls="how-p{i}" aria-selected="{str(on).lower()}" '
                    f'tabindex="{0 if on else -1}"><span class="no">{no}</span><span class="t">{t}</span></button>')
        panels.append(f"""<div class="tp how-p{' on' if on else ''}" role="tabpanel" id="how-p{i}" aria-labelledby="how-t{i}">
        <div class="ph">{img(ph, alt, '(max-width: 899px) 100vw, 55vw')}</div>
        <div class="txt">
          <h3><span class="no">{no}</span>{t}</h3>
          <p>{p}</p>
          <div class="get"><span class="lbl">You get</span><b>{get}</b></div>
        </div>
      </div>""")
    return f"""<section class="{c['how']} how" id="how"{g(c, 'paper')} aria-labelledby="how-h">
  <div class="in">
    <div>
      {h2('How it works').replace('<h2 ', '<h2 id="how-h" ')}
      <p class="lede rv">Six steps from the first call to handing you the keys. You know where things stand at every one.</p>
      <div class="how-list" role="tablist" aria-label="Steps">{''.join(tabs)}</div>
    </div>
    <div class="tps">
      {''.join(panels)}
    </div>
  </div>
</section>
"""


CHECKS = [
    ("The paperwork", '<path d="M6.5 3h8l4 4v14h-12z"/><path d="M14.5 3v4h4"/><path d="M9.5 12h6M9.5 15.5h6M9.5 8.5h2.5"/>',
     ["MOT history and advisories on the DVSA record", "Mileage matches the MOT and service records",
      "Finance, stolen and write-off check", "V5C logbook matches the seller and the car", "Service history and invoices",
      "Recalls and software updates done", "Number of previous owners", "Both keys and the handbook"]),
    ("On the car", '<path d="M2.5 15.5v-2.2l3-1.3 3.2-3.4h5.6l3.9 3.4 3.3.9v2.6"/><path d="M8.7 8.6l-.9 3.4h9.7"/><circle cx="7" cy="16" r="2"/><circle cx="17" cy="16" r="2"/><path d="M9 16h6M2.5 16H5M19 16h2.5"/>',
     ["Paint depth on every panel", "Panel gaps and signs of accident repair", "Tyres: matching brand, tread and age",
      "Brake discs and pads", "Wheels for kerb damage and cracks", "Underneath for leaks and rust",
      "Engine bay, oil and coolant", "Interior wear matches the mileage"]),
    ("On the road", '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.5"/><path d="M3.3 10.3c3.2-.9 5.7-.6 6.4 1M20.7 10.3c-3.2-.9-5.7-.6-6.4 1M12 14.5V21"/>',
     ["Starts cleanly from cold", "No warning lights once it’s running", "Gearbox and clutch through every gear",
      "Brakes pull up straight with no judder", "Steering runs true with no pull",
      "No knocks or clunks from the suspension", "Every electric works", "Air conditioning blows cold"]),
]


def checks(c):
    tabs, panels = [], []
    for i, (t, icon, items) in enumerate(CHECKS, 1):
        on = i == 1
        tabs.append(f'<button role="tab" id="chk-t{i}" aria-controls="chk-p{i}" aria-selected="{str(on).lower()}" '
                    f'tabindex="{0 if on else -1}">{ICON.format(icon)}{t}</button>')
        lis = "".join(f"<li>{x}</li>" for x in items)
        panels.append(f'<div class="tp chk-p{" on" if on else ""}" role="tabpanel" id="chk-p{i}" aria-labelledby="chk-t{i}">'
                      f'<h3>{t}</h3><ul class="chk">{lis}</ul></div>')
    return f"""<section class="{c['checks']} checks" id="checks"{g(c, 'paper')} aria-labelledby="checks-h">
  <div class="in">
    <div class="checks-head">
      <div>
        {h2('What I check before you buy').replace('<h2 ', '<h2 id="checks-h" ')}
        <p class="lede rv">Before you commit to a car, I see it in person, go through these checks and take it for a drive.</p>
      </div>
      <p class="count rv"><b class="big-n" data-count="24">24</b><span>checks on every car, written up for you</span></p>
    </div>
    <div class="pills" role="tablist" aria-label="Groups of checks">{''.join(tabs)}</div>
    <div class="tps">{''.join(panels)}</div>
  </div>
</section>
"""


ROWS = [
    ("Finding it", "Evenings on the big websites, chasing adverts that have already sold",
     "I search dealers, specialists, auctions and private sellers across the UK"),
    ("Checking it", "A quick look round and the seller’s word",
     "I see it in person and go through 24 checks, then send you a PDF report"),
    ("Driving it", "A short drive with the seller in the passenger seat", "A proper test drive on different roads"),
    ("The price", "You haggle on your own", "I negotiate the price and terms for you"),
    ("Your time", "Days off and long drives to see cars that aren’t right",
     "One call to start, then updates from me until it’s yours"),
    ("Paperwork", "Yours to sort", "Done before you get the keys"),
]


def compare(c):
    rows = "".join(f'<tr><th scope="row">{r}</th><td data-label="On your own">{a}</td>'
                   f'<td class="me" data-label="With me">{b}</td></tr>' for r, a, b in ROWS)
    return f"""<section class="{c['cmp']} compare"{g(c, 'paper')} aria-labelledby="cmp-h">
  <div class="in">
    {h2('On your own, or with me').replace('<h2 ', '<h2 id="cmp-h" ')}
    <p class="lede rv">What changes when I find the car for you.</p>
    <table class="cmp rv">
      <caption class="vh">Buying a car on your own compared with buying through DC Motoring</caption>
      <thead><tr><td></td><th scope="col">On your own</th><th scope="col" class="me">With me</th></tr></thead>
      <tbody>{rows}</tbody>
    </table>
  </div>
</section>
"""


def report(c):
    items = ["Photos of the car, inside and out", "A score out of 100, so you know where it stands",
             "The official DVLA and DVSA records", "MOT history, with the miles at every test",
             "The result of every check I’ve done", "My honest view, and what I’d do next"]
    lis = "".join(f"<li>{x}</li>" for x in items)
    return f"""<section class="{c['report']} report"{g(c, 'paper')} aria-labelledby="rep-h">
  <div class="in two">
    <div class="ph-r wipe">{img('gt3-25c', 'Close-up of dark Porsche 911 GT3 dashboard trim, perforated leather and air vent')}</div>
    <div>
      {h2('See what you get').replace('<h2 ', '<h2 id="rep-h" ')}
      <p class="lede rv">Every car I find comes with a report like this, before you decide anything.</p>
      <ol class="olist rv">{lis}</ol>
    </div>
  </div>
</section>
"""


def about(c):
    return f"""<section class="t-ground sec about" id="about"{g(c, 'paper')} aria-labelledby="about-h">
  <div class="in two">
    <div class="ph-r wipe">{img('dan', 'Dan Carroll, who runs DC Motoring', '(max-width: 899px) 100vw, 45vw')}</div>
    <div>
      {h2('I’m Dan Carroll').replace('<h2 ', '<h2 id="about-h" ')}
      <p class="lede rv">I started out running online sales for a Porsche parts specialist, and I’ve been around specialist cars ever since.</p>
      <div class="body rv">
        <p>For nearly ten years since, I’ve worked in financial services, looking after clients. It taught me to listen and to keep people informed at every step.</p>
        <p>DC Motoring brings the two together. You tell me the car you want. I find it and look after you until it’s yours.</p>
      </div>
      <dl class="dl rv"><div><dt>Based in</dt><dd>Chorley, Lancashire</dd></div><div><dt>Favourite car</dt><dd>Lamborghini Aventador</dd></div></dl>
      <a class="btn btn-line" href="../about/">Read my story{arr(c)}</a>
    </div>
  </div>
</section>
"""


QS = [
    ("What cars do you source?", "cars", True,
     "Supercars, sports cars and high-end SUVs and saloons. If you’re after something else, just ask."),
    ("Do you cover my area?", "service", False, "Yes. I’m based in Chorley and search the whole UK."),
    ("Can you arrange finance?", "cost", False, "No, I don’t arrange finance."),
    ("How does your fee work?", "cost", False, "I’ll explain it on our first call, before you commit to anything."),
]


def faq(c):
    qs = "".join(f'<details data-cat="{cat}"{" open" if op else ""}><summary>{q}<span class="pm" aria-hidden="true"></span></summary><p>{a}</p></details>'
                 for q, cat, op, a in QS)
    pills = "" if c.get("clean") else """<div class="pills" data-filter="#qs" role="group" aria-label="Filter questions">
        <button type="button" data-f="all" aria-pressed="true">All</button>
        <button type="button" data-f="cars" aria-pressed="false">Cars</button>
        <button type="button" data-f="service" aria-pressed="false">Service</button>
        <button type="button" data-f="cost" aria-pressed="false">Cost and process</button>
      </div>"""
    return f"""<section class="t-ground sec faq" id="questions"{g(c, 'paper')} aria-labelledby="faq-h">
  <div class="in">
    <div class="faq-h">{h2('Questions people ask').replace('<h2 ', '<h2 id="faq-h" ')}</div>
    <div>
      {pills}
      <div class="qs" id="qs">{qs}</div>
    </div>
  </div>
</section>
"""


def call(c):
    times = "".join(f'<label class="opt"><input type="radio" name="best_time" value="{t.lower()}"{" checked" if t == "Anytime" else ""}>{t}</label>'
                    for t in ["Anytime", "Morning", "Afternoon", "Evening"])
    return f"""<section class="{c['call']} call" id="call"{g(c, 'dark')} aria-labelledby="call-h">
  <div class="in">
    <div>
      {h2('Tell me the car you’re after').replace('<h2 ', '<h2 id="call-h" ')}
      <p class="lede rv">Leave your details and the best time to ring. I’ll call you back.</p>
      <ul class="reach rv"><li><a class="ul" href="tel:+447791513695">07791&nbsp;513695</a></li></ul>
      <div class="ph-r wipe">{img('dbs', 'Dark Aston Martin DBS in a garage, doors raised, headlights on', '(max-width: 899px) 100vw, 45vw')}</div>
    </div>
    <div class="form-card">
      <form id="call-form" method="post" action="#call" data-webhook="">
        <div class="f">
          <label for="cf-name">Your name</label>
          <input id="cf-name" type="text" name="name" maxlength="80" autocomplete="name" required aria-invalid="false" aria-describedby="cf-name-err" data-error="cf-name-err" data-missing="Enter your name.">
          <p class="error-msg" id="cf-name-err">{ERR_SVG}<span>Enter your name.</span></p>
        </div>
        <div class="f">
          <label for="cf-tel">Phone number</label>
          <input id="cf-tel" type="tel" name="tel" autocomplete="tel" required pattern="[0-9+ \\(\\)\\-]{{9,20}}" aria-invalid="false" aria-describedby="cf-tel-err" data-error="cf-tel-err" data-missing="Enter your phone number." data-mismatch="That doesn’t look like a phone number. Use digits only, for example 07700 900123.">
          <p class="error-msg" id="cf-tel-err">{ERR_SVG}<span>Enter your phone number.</span></p>
        </div>
        <fieldset class="f"><legend>Best time to ring</legend><div class="opts">{times}</div></fieldset>
        <div class="f">
          <label for="cf-car">What car are you after? <span class="opt-word">(optional)</span></label>
          <textarea id="cf-car" name="car" rows="3" maxlength="600"></textarea>
        </div>
        <div class="hp" aria-hidden="true"><label for="cf-website">Website</label><input id="cf-website" name="website" tabindex="-1" autocomplete="off"></div>
        <div class="form-foot">
          <button class="btn btn-plain" type="submit">Request a call</button>
          <p>I’ll only use your details to call you back and help with your car. <a href="../privacy/">Privacy</a></p>
          <p class="form-status" role="status"></p>
        </div>
        <p class="vh" id="cf-live" aria-live="polite"></p>
      </form>
      <div class="done" id="call-done" tabindex="-1" hidden>
        <h3>Thanks</h3>
        <p class="lede">I’ve got your details and I’ll ring you back.</p>
        <p class="grey" id="call-example" hidden>This is the example website, so nothing was sent.</p>
      </div>
      <p class="nojs-note">This form needs JavaScript. Ring me on <a href="tel:+447791513695">07791&nbsp;513695</a> instead.</p>
    </div>
  </div>
</section>
"""


def footer(c):
    pages = "".join(f'<li><a class="ul" href="{h}">{t}</a></li>' for t, h in NAV[:2] + NAV[3:])
    return f"""<footer class="{c['ftr']}"{g(c, 'dark')}>
  <div class="in">
    <div class="ftr-top">
      <div>
        <img src="img/logo-cream-full-440.webp" width="651" height="440" alt="DC Motoring" loading="lazy">
        <p>Chorley, Lancashire. Sourcing across the UK.</p>
      </div>
      <div>
        <p class="lbl">Contact</p>
        <ul>
          <li><a class="ul" href="tel:+447791513695">07791&nbsp;513695</a></li>
          <li><a class="ul" href="mailto:dan@dcmotoring.co.uk">dan@dcmotoring.co.uk</a></li>
          <li><a class="ul" href="https://www.instagram.com/dcmotoringltd/" rel="noopener">Instagram: @dcmotoringltd</a></li>
        </ul>
      </div>
      <div>
        <p class="lbl">Pages</p>
        <ul>{pages}<li><a class="ul" href="../about/">About Dan</a></li></ul>
      </div>
    </div>
    <div class="legal">
      <p>DC Motoring Ltd. Registered in England and Wales, company number 17519090. Registered office: 1&nbsp;Suffolk Court, Buckshaw Village, Chorley PR7&nbsp;7HN.</p>
      <p><a class="ul" href="../privacy/">Privacy policy</a></p>
      {CREDIT}
    </div>
  </div>
  {"" if c.get("clean") else '<span class="wordmark" aria-hidden="true">DC Motoring</span>'}
</footer>
"""


def switcher(k):
    i = ORDER.index(k)
    prev_k, next_k = ORDER[i - 1], ORDER[(i + 1) % 3]
    c = CFG[k]
    return f"""<nav class="sw" aria-label="Design options">
  <span class="nm">{i + 1} of 3<span class="long"> · {c['name']}</span></span>
  <a href="{CFG[prev_k]['file']}" aria-label="Previous option: {CFG[prev_k]['name']}">←</a>
  <a href="index.html">All three</a>
  <a href="{CFG[next_k]['file']}" aria-label="Next option: {CFG[next_k]['name']}">→</a>
  <button class="pick" type="button" data-v="{k}" aria-pressed="false">Choose this one</button>
</nav>
"""


SCRIPTS = """<script src="vendor/gsap.min.js" defer></script>
<script src="vendor/ScrollTrigger.min.js" defer></script>
<script src="vendor/lenis.min.js" defer></script>
<script src="shared/canvas-main.js" defer></script>
"""


def page(k):
    c = CFG[k]
    main = "".join([hero(c), facts(c), cars(c), statement(c), how(c), checks(c), compare(c), report(c),
                    about(c), faq(c), call(c)])
    return (head(c["title"], intro=bool(c.get("clean"))) + f"<body {c['body']}>\n" + (LOADER if c.get("clean") else "") + header(c) + f'<main id="main">\n{main}</main>\n'
            + footer(c) + switcher(k) + SCRIPTS + "</body>\n</html>\n")


CHOOSER = [
    ("a", "Light paper ground, cream and white panels, one racing green band.",
     "Best for: the calmest, cleanest read. Closest to the Calibre site you both liked.",
     ["A short intro, then the words ease in over the full-screen photo", "How it works pins and steps through as you scroll"]),
    ("b", "Dark obsidian ground with paper and green panels. Moody and premium.",
     "Best for: making the cars glow. Feels like a showroom at night.",
     ["The hero pulls back from a close crop to the whole car", "The cars slide sideways as you scroll down"]),
    ("c", "Dark at the top and bottom, paper in the middle. The page colour changes as you go.",
     "Best for: a bit of both. Dramatic first impression, easy reading in the middle.",
     ["The whole page shifts from dark to paper and back", "One big sentence fills in word by word as you scroll"]),
]


def chooser():
    cards = []
    for k, line, best, moments in CHOOSER:
        c = CFG[k]
        ms = "".join(f"<li>{m}</li>" for m in moments)
        cards.append(f"""<article class="ch-card" data-v="{k}">
    <a class="ch-shot" href="{c['file']}" aria-label="Open option {k.upper()}, {c['name']}">
      <img src="posters/{k}-desk.webp" width="1440" height="900" alt="Option {k.upper()} on a laptop screen" loading="lazy">
      <span class="ph-phone{' ph-top' if k=='c' else ''}"><img src="posters/{k}-phone.webp" width="390" height="844" alt="Option {k.upper()} on a phone" loading="lazy"></span>
    </a>
    <div class="ch-body">
      <span class="lbl">Option {k.upper()}</span>
      <h2>{c['name']}</h2>
      <p>{line}</p>
      <p>{best}</p>
      <ul>{ms}</ul>
      <div class="ch-acts">
        <a class="btn" href="{c['file']}">Open full page{ARR}</a>
        <div class="seg" role="group" aria-label="Your decision on {c['name']}">
          <button type="button" data-s="choose" aria-pressed="false">Choose</button>
          <button type="button" data-s="hold" aria-pressed="false">Hold</button>
        </div>
      </div>
      <label class="vh" for="note-{k}">Notes on {c['name']}</label>
      <textarea id="note-{k}" placeholder="Anything to change?"></textarea>
    </div>
  </article>""")
    return (head("Three canvas options", hero=False) + """<body>
<a class="skip" href="#main">Skip to content</a>
<header class="hdr"><a class="logo" href="index.html"><img src="img/logo-dark-480.webp" width="480" height="310" alt="DC Motoring"></a></header>
<main class="ch" id="main">
  <h1>Three canvas options</h1>
  <p class="lede">Same words, same photos, three looks. All built on the Calibre canvas layout with the DC brand book. Open each one, scroll it on your phone too, then choose one or hold it with a note.</p>
  <div class="ch-grid">
  """ + "\n  ".join(cards) + """
  </div>
  <div class="ch-copy">
    <button class="btn" type="button">Copy my choice""" + ARR + """</button>
    <p role="status"></p>
  </div>
</main>
<script src="shared/canvas-main.js" defer></script>
</body>
</html>
""")


def main():
    out = {CFG[k]["file"]: page(k) for k in ORDER}
    out["index.html"] = chooser()
    for name, html in out.items():
        assert "{{" not in html and "}}" not in html, f"leftover braces in {name}"
        (ROOT / name).write_text(html)
        print(f"wrote {name} ({len(html) // 1024} KB)")


if __name__ == "__main__":
    main()
