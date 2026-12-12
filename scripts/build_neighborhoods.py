#!/usr/bin/env python3
"""Build the neighborhood pages: /neighborhoods/ (hub) and one top-level page per town (/tequesta, /jupiter-island, ...).

Run from the repo root:  python3 scripts/build_neighborhoods.py
The nav and footer are copied from commercial.html so every page stays in step.
Edit TOWNS below, re-run, commit the generated HTML.

Geographic domains (TequestaPowerWash.com etc.) should 301 to these pages;
see DOMAINS. Redirects are configured at the registrar/host, not in this repo.
"""
import html
import json
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = 'https://jupiterpowerwash.com'
SPLASH = '    <script src="/js/splash.js" defer></script>\n'  # Ask Splash chat on every town page
# js/track.js (conversion tracking) arrives with the footer copied from commercial.html.
AREA = ['Jupiter', 'Jupiter Island', 'Jupiter Inlet Colony', 'Tequesta', 'Palm Beach Gardens', 'Juno Beach']


def area_except(name):
    others = [a for a in AREA if a != name]
    return ', '.join(others[:-1]) + ' and ' + others[-1]
TEL, SMS = 'tel:+15615327120', 'sms:+15615327120'

IMG = {
    'jetty': ('/images/jupiter/jetty-480w', 480, 270, 'Illustration of a sportfishing boat heading out past the Jupiter Inlet jetty, with the lighthouse behind'),
    'beach': ('/images/jupiter/beach-480w', 480, 270, 'Illustration of a wooden dune walkover leading to a sunny Jupiter beach'),
    'harbor': ('/images/jupiter/harbor-480w', 480, 270, 'Illustration of boats on the Intracoastal past waterfront homes, with a pelican on a piling'),
    'mangroves': ('/images/jupiter/mangroves-480w', 480, 270, 'Illustration of a heron in the mangroves and a manatee in clear river water'),
    'home': ('/images/services/home-exterior-960w', 960, 540, 'Illustration of a single-story Florida home with a clean stucco exterior, tile roof and driveway'),
    'pool': ('/images/services/pool-deck-960w', 960, 540, 'Illustration of a clean Jupiter pool patio: sparkling pool, clean stone deck and lounge chairs ready for entertaining'),
    'patio': ('/images/services/patio-640w', 640, 360, 'Illustration of a clean paver patio with a table and umbrella outside a Florida home'),
    'walk': ('/images/services/walkway-640w', 640, 360, 'Illustration of a clean stone walkway through a lawn to a Florida home entrance'),
    # South Florida living photos (founder-supplied, Dec 2026). Not job photos: captioned as such.
    'modern-drive': ('/images/homes/modern-drive-800w', 800, 450, 'Photo of a white South Florida home with a metal roof, glass entry, paver driveway and palms'),
    'paver-drive': ('/images/homes/paver-drive-800w', 800, 450, 'Photo of a curved paver driveway leading to a white South Florida home'),
    'pool-terrace': ('/images/homes/pool-terrace-800w', 800, 450, 'Photo of a pool with a spillway, travertine deck and a covered lanai among palms'),
    'pool-deck': ('/images/homes/pool-deck-800w', 800, 450, 'Photo of a stone pool deck with lounge chairs and palms'),
    'covered-lanai': ('/images/homes/covered-lanai-800w', 800, 450, 'Photo of a covered lanai with wicker patio furniture and a stone floor'),
    'garden-lanai': ('/images/homes/garden-lanai-800w', 800, 450, 'Photo of a covered patio with outdoor seating facing a tropical garden'),
}

SV = {
    'house': ('Home exteriors', 'Stucco walls, hurricane shutters, windows and doors on single-story homes. Salt film and mildew off.'),
    'drive': ('Driveways and pavers', 'Concrete and brick pavers: oil stains, tire marks and black mildew lifted.'),
    'pool': ('Pool decks and cages', 'Decks, coping and screen enclosures cleared of algae and slip hazards.'),
    'patio': ('Patios and lanais', 'Outdoor living space back to guest-ready.'),
    'walk': ('Walkways and entries', 'Front walks and entries, so the first impression is the right one.'),
}

# Only towns in the published service area. North Palm Beach and Hobe Sound are held
# until they are added to the service area.
TOWNS = [
    dict(slug='tequesta', name='Tequesta', domains=['TequestaPowerWash.com'], img='garden-lanai', place='Tequesta',
         tag='The village on the Loxahatchee',
         lead='Just north of Jupiter along the Loxahatchee River. Rental turnovers, seasonal homes and river-side pool decks, with a Clean Report for owners who are out of town.',
         services=['pool', 'patio', 'drive'],
         notes=['Away for the season? Text us photos and approve the job from wherever you are.',
                'Rental turnover: tell us the guest arrival date and we schedule ahead of it.',
                'Shaded, river-side decks grow algae fastest. Book a clean before peak season.'],
         story=('From a Tequesta job, December 2026',
                'While cleaning a rental’s patio and pool deck, we noticed the owner’s garden hose was damaged. We showed them, offered a replacement hose and nozzle at a set price, and they approved it on the spot. Fixed before the guests arrived, on the same invoice. We tell you what we see. You decide.')),
    dict(slug='jupiter-island', name='Jupiter Island', domains=['JupiterIslandPowerWash.com'], img='modern-drive', place='Jupiter Island',
         tag='The barrier island',
         lead='Long drives, large pool decks and full exposure to the ocean breeze. Quiet electric equipment and a crew that works discreetly.',
         services=['pool', 'drive', 'walk'],
         notes=['Oceanfront salt load is heavy: the fresh-water rinse matters as much as the clean.',
                'Gate codes and access instructions are kept on file so every visit runs the same way.',
                'Away from home? Your Clean Report shows what was done.']),
    dict(slug='jupiter-inlet-colony', name='Jupiter Inlet Colony', domains=['JupiterInletColonyPowerWash.com', 'InletColonyPowerWash.com'], img='jetty', place='Jupiter Inlet Colony',
         tag='At the Jupiter Inlet',
         lead='A small oceanfront town at the inlet. Coastal homes, pavers and pool decks that take the salt spray first.',
         services=['house', 'pool', 'drive'],
         notes=['Spray off the inlet coats glass and screens quickly; regular fresh-water rinses help.',
                'Plant beds are soaked before and rinsed after every clean.',
                'Single-story home exteriors, driveways and pool areas, one crew, one visit.']),
    dict(slug='juno-beach', name='Juno Beach', domains=['JunoBeachPowerWash.com'], img='covered-lanai', place='Juno Beach',
         tag='Oceanfront, just south of Jupiter',
         lead='Beachside homes: entries, walkways, pool decks and the salt film that builds up between storms.',
         services=['walk', 'pool', 'house'],
         notes=['Salt film on windows and screens is the most common request near the ocean.',
                'During sea turtle nesting season our work stays on your property, and we pack up the same day.',
                'Text a photo and we tell you half day or full day up front.']),
    dict(slug='palm-beach-gardens', name='Palm Beach Gardens', domains=['PalmBeachGardensPowerWash.com'], img='paver-drive', place='Palm Beach Gardens',
         tag='Golf country',
         lead='Home of PGA National and some of the best-kept neighborhoods on the coast. Driveways, entries and pool areas, held to a clubhouse standard.',
         services=['drive', 'house', 'pool'],
         notes=['Many communities hold exteriors to a standard: your Clean Report is a record of the work.',
                'Paver driveways and entries are the first thing a guest sees.',
                'Electric equipment: no gas engine noise in the neighborhood.']),
    dict(slug='abacoa', name='Abacoa', domains=['AbacoaPowerWash.com'], img='pool-deck', place='Jupiter',
         tag='Jupiter’s town-center neighborhood',
         lead='Walkable streets near the spring-training ballpark and FAU’s Jupiter campus. Front walks, porches, driveways and courtyard patios.',
         services=['walk', 'drive', 'patio'],
         notes=['In a walkable neighborhood, front porches and walks are on display every day.',
                'Courtyard patios hold shade and moisture, so mildew comes back faster.',
                'Abacoa is part of Jupiter: same crew, same two prices.']),
    dict(slug='admirals-cove', name='Admiral’s Cove', domains=['AdmiralsCovePowerWash.com'], img='pool-terrace', place='Jupiter',
         tag='Waterfront and golf homes in Jupiter',
         lead='Waterfront and golf homes with large pool decks and outdoor living. We schedule entry ahead of time and follow the community’s work rules.',
         services=['pool', 'patio', 'drive'],
         notes=['Gated community: we arrange access in advance and follow the rules on site.',
                'Pool decks and lanais are where most of the outdoor living happens.',
                'An independent service, not affiliated with the club or association.']),
]

DISCLAIMER = 'Community names describe where we work. Jupiter Power Wash is independent and not affiliated with or endorsed by any town, club or homeowners association.'


def e(s):
    return html.escape(s, quote=True)


def chrome():
    src = open(os.path.join(ROOT, 'commercial.html'), encoding='utf-8').read()
    nav = src[src.index('<body>') + len('<body>'):src.index('<main id="main">')]
    nav = nav.replace('/?service=commercial#contact', '/#contact')
    nav = nav.replace(' aria-current="page"', '')
    foot = src[src.index('</main>') + len('</main>'):src.index('</body>')]
    foot = foot.replace('<li><a href="/careers">', '<li><a href="/neighborhoods/">Neighborhoods</a></li>\n                        <li><a href="/careers">', 1)
    return nav, foot


def head(title, desc, path, ld):
    blocks = '\n'.join('    <script type="application/ld+json">\n%s\n    </script>' % json.dumps(b, indent=2, ensure_ascii=False) for b in ld)
    return f'''<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{e(title)}</title>
    <meta name="description" content="{e(desc)}">
    <meta name="robots" content="index, follow">
    <link rel="canonical" href="{SITE}{path}">
    <link rel="icon" href="/favicon.ico" sizes="48x48">
    <link rel="icon" type="image/svg+xml" href="/images/brand/favicon.svg">
    <link rel="icon" type="image/png" sizes="32x32" href="/images/brand/jpw-favicon-32.png">
    <link rel="apple-touch-icon" href="/images/brand/jpw-apple-touch-icon-180.png">
    <link rel="manifest" href="/site.webmanifest">
    <link rel="alternate" type="text/plain" href="/llms.txt" title="LLM-friendly summary">
    <meta name="theme-color" content="#0B5D3B">
    <meta property="og:type" content="website">
    <meta property="og:url" content="{SITE}{path}">
    <meta property="og:title" content="{e(title)}">
    <meta property="og:description" content="{e(desc)}">
    <meta property="og:image" content="{SITE}/images/brand/jpw-og-1200x630.jpg">
    <meta property="og:image:width" content="1200">
    <meta property="og:image:height" content="630">
    <meta property="og:locale" content="en_US">
    <meta property="og:site_name" content="Jupiter Power Wash">
    <meta name="twitter:card" content="summary_large_image">
{blocks}
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@100..125,500..800&family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="/css/site.css">
</head>
<body>'''


def picture(key, cls='', lazy=True, sizes='(max-width: 920px) 92vw, 480px'):
    base, w, h, alt = IMG[key]
    load = ' loading="lazy" decoding="async"' if lazy else ''
    return (f'<picture><source type="image/webp" srcset="{base}.webp">'
            f'<img src="{base}.jpg" width="{w}" height="{h}" alt="{e(alt)}"{load}{cls}></picture>')


def caption(key):
    if IMG[key][3].startswith('Photo of '):
        return 'South Florida living. Not a job photo.'
    return 'Illustration, not a job photo.'


def crumbs(items):
    return {'@context': 'https://schema.org', '@type': 'BreadcrumbList', 'itemListElement': [
        {'@type': 'ListItem', 'position': i + 1, 'name': n, 'item': SITE + p} for i, (n, p) in enumerate(items)]}


def faq_ld(qs):
    return {'@context': 'https://schema.org', '@type': 'FAQPage', 'mainEntity': [
        {'@type': 'Question', 'name': q, 'acceptedAnswer': {'@type': 'Answer', 'text': a}} for q, a in qs]}


def faq_html(qs):
    items = '\n'.join(f'''                <details class="faq-item">
                    <summary><h3>{e(q)}</h3></summary>
                    <p>{e(a)}</p>
                </details>''' for q, a in qs)
    return f'<div class="faq-list">\n{items}\n            </div>'


CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" width="18" height="18" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>'
BTN_SMS = '<a href="sms:+15615327120" class="btn-primary"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="20" height="20" aria-hidden="true"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg> Text Us a Photo</a>'
BTN_TEL = '<a href="tel:+15615327120" class="btn-secondary"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="20" height="20" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg> Call 561.532.7120</a>'


def cta(title, text):
    return f'''    <section class="page-cta">
        <div class="section-container">
            <h2>{title}</h2>
            <p>{e(text)}</p>
            <div class="hero-ctas">
                {BTN_SMS}
                <a href="mailto:cleanit@jupiterpowerwash.com" class="btn-secondary">Email cleanit@jupiterpowerwash.com</a>
            </div>
        </div>
    </section>'''


def town_page(t, nav, foot):
    quote = f'/?area={t["slug"]}#contact'
    nav = nav.replace('/#contact', quote)
    path = f'/{t["slug"]}'
    title = f'{t["name"]} Pressure Washing | Jupiter Power Wash'
    desc = f'Electric pressure washing in {t["name"]}, FL: driveways, pavers, pool decks and patios. $495 half day, $995 full day. Text a photo to 561.532.7120.'
    qs = [
        (f'Do you serve {t["name"]}?', f'Yes. {t["name"]} is in our service area, along with {area_except(t["name"])}.'),
        (f'How much does pressure washing cost in {t["name"]}?', 'Two prices: $495 for a half day (up to 5 hours) and $995 for a full day (up to 10 hours), full service. Text a photo and the street address to 561.532.7120 and we tell you which one it is, up front.'),
        ('Is your equipment loud?', 'No. Our pressure washers are electric: much quieter than gas machines, with no exhaust fumes at your home. We plug into an outdoor outlet, or bring our own charged battery power stations.'),
    ]
    ld = [{
        '@context': 'https://schema.org', '@type': 'Service', '@id': f'{SITE}{path}#service',
        'name': f'Pressure washing in {t["name"]}', 'serviceType': 'Pressure washing',
        'provider': {'@id': f'{SITE}/#business'}, 'url': SITE + path,
        'areaServed': [{'@type': 'Place', 'name': f'{t["name"]}, FL'}],
        'offers': [{'@type': 'Offer', 'name': 'Half day, full service', 'description': 'Up to 5 hours on site.', 'price': '495', 'priceCurrency': 'USD'},
                   {'@type': 'Offer', 'name': 'Full day, full service', 'description': 'Up to 10 hours on site.', 'price': '995', 'priceCurrency': 'USD'}],
    }, faq_ld(qs), crumbs([('Home', '/'), ('Neighborhoods', '/neighborhoods/'), (t['name'], path)])]
    cards = '\n'.join(f'                <div class="why-card"><h3>{e(SV[k][0])}</h3><p>{e(SV[k][1])}</p></div>' for k in t['services'])
    notes = '\n'.join(f'                    <li>{CHECK}{e(n)}</li>' for n in t['notes'])
    story = ''
    if t.get('story'):
        story = f'''
            <div class="callout">
                <h3>{e(t["story"][0])}</h3>
                <p>{e(t["story"][1])}</p>
            </div>'''
    others = [o for o in TOWNS if o['slug'] != t['slug']]
    near = '\n'.join(f'                <li><a href="/{o["slug"]}">{e(o["name"])}</a></li>' for o in others)
    body = f'''
    <main id="main">
    <section class="page-hero">
        <div class="section-container hood-hero">
            <div>
                <nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a> <span aria-hidden="true">/</span> <a href="/neighborhoods/">Neighborhoods</a> <span aria-hidden="true">/</span> <span aria-current="page">{e(t["name"])}</span></nav>
                <p class="hood-tag">{e(t["tag"])}</p>
                <h1>{e(t["name"])} power washing. <span class="highlight">All electric.</span></h1>
                <p class="page-lead">{e(t["lead"])}</p>
                <ul class="page-facts"><li>Half day $495 &middot; up to 5 hrs</li><li>Full day $995 &middot; up to 10 hrs</li><li>Quiet electric equipment</li></ul>
                <div class="hero-ctas">
                    {BTN_SMS}
                    <a href="{quote}" class="btn-secondary">Get a free quote</a>
                    {BTN_TEL}
                </div>
            </div>
            <figure class="hood-art">{picture(t["img"], lazy=False)}<figcaption>{caption(t["img"])}</figcaption></figure>
        </div>
    </section>

    <section class="page-section">
        <div class="section-container">
            <div class="section-header">
                <span class="section-label">In {e(t["name"])}</span>
                <h2 class="section-title">What we clean here</h2>
            </div>
            <div class="comm-grid">
{cards}
            </div>
        </div>
    </section>

    <section class="page-section alt">
        <div class="section-container">
            <div class="section-header">
                <span class="section-label">Local Notes</span>
                <h2 class="section-title">Cleaning in {e(t["name"])}</h2>
            </div>
            <div class="hood-notes">
                <ul class="price-list">
{notes}
                </ul>
            </div>{story}
        </div>
    </section>

    <section class="page-section">
        <div class="section-container">
            <div class="section-header">
                <span class="section-label">Questions</span>
                <h2 class="section-title">{e(t["name"])} FAQ</h2>
            </div>
            {faq_html(qs)}
            <h2 class="hood-near-title">Nearby neighborhoods</h2>
            <ul class="hood-near">
{near}
                <li><a href="/">Jupiter</a></li>
            </ul>
            <p class="hood-note">{e(DISCLAIMER)}</p>
        </div>
    </section>

{cta(f'Send us a photo from {e(t["name"])}.', 'Text a photo of what needs cleaning and your street address to 561.532.7120. We tell you half day or full day, up front.')}
    </main>'''
    return path, head(title, desc, path, ld) + nav + body + foot + SPLASH + '</body>\n</html>\n'


def hub_page(nav, foot):
    path = '/neighborhoods/'
    title = 'Neighborhoods We Serve | Jupiter Power Wash'
    desc = 'Pressure washing in Jupiter, Tequesta, Jupiter Island, Jupiter Inlet Colony, Juno Beach, Palm Beach Gardens, Abacoa and Admiral’s Cove. $495 or $995.'
    ld = [crumbs([('Home', '/'), ('Neighborhoods', path)]), {
        '@context': 'https://schema.org', '@type': 'ItemList', 'name': 'Neighborhoods served by Jupiter Power Wash',
        'itemListElement': [{'@type': 'ListItem', 'position': i + 1, 'url': f'{SITE}/{t["slug"]}', 'name': t['name']} for i, t in enumerate(TOWNS)]}]
    tiles = ['''                <a class="town-tile hood-tile" href="/">
                    <figure>%s<figcaption>Jupiter <span>Home base</span></figcaption></figure>
                </a>''' % picture('harbor')]
    for t in TOWNS:
        tiles.append(f'''                <a class="town-tile hood-tile" href="/{t["slug"]}">
                    <figure>{picture(t["img"])}<figcaption>{e(t["name"])} <span>{e(t["tag"])}</span></figcaption></figure>
                </a>''')
    tiles = '\n'.join(tiles)
    body = f'''
    <main id="main">
    <section class="page-hero">
        <div class="section-container">
            <nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a> <span aria-hidden="true">/</span> <span aria-current="page">Neighborhoods</span></nav>
            <h1>A tradition unlike <span class="highlight">any driveway.</span></h1>
            <p class="page-lead">From the Loxahatchee to the fairways of the Gardens, this stretch of coast keeps a high standard. So do we. <strong>Same crew, same two prices, quiet electric equipment</strong>, in every neighborhood we serve.</p>
            <ul class="page-facts"><li>Half day $495 &middot; up to 5 hrs</li><li>Full day $995 &middot; up to 10 hrs</li><li>Mon&ndash;Sat 8am&ndash;6pm</li></ul>
            <div class="hero-ctas">
                {BTN_SMS}
                {BTN_TEL}
            </div>
        </div>
    </section>

    <section class="page-section">
        <div class="section-container">
            <div class="section-header">
                <span class="section-label">Where We Work</span>
                <h2 class="section-title">Your neighborhood. Our standard.</h2>
            </div>
            <div class="hood-grid">
{tiles}
            </div>
            <p class="hood-note">{e(DISCLAIMER)} Images are illustrations or South Florida lifestyle photos, not job photos.</p>
        </div>
    </section>

    <section class="page-section alt">
        <div class="section-container">
            <div class="section-header">
                <span class="section-label">The Local Standard</span>
                <h2 class="section-title">Best in class, right here at home.</h2>
            </div>
            <ol class="process">
                <li><span>1</span><h3>Quiet</h3><p>Electric pressure washers. No gas engine, no exhaust at your door.</p></li>
                <li><span>2</span><h3>Discreet</h3><p>We never name our clients. Your home stays your business.</p></li>
                <li><span>3</span><h3>Documented</h3><p>A Clean Report on your phone: what we cleaned, crew notes, next clean.</p></li>
                <li><span>4</span><h3>Two prices</h3><p>$495 half day or $995 full day. We tell you which from your photo.</p></li>
            </ol>
        </div>
    </section>

{cta('Tell us your neighborhood.', 'Text a photo of what needs cleaning and your street address to 561.532.7120. We tell you half day or full day, up front.')}
    </main>'''
    return path, head(title, desc, path, ld) + nav + body + foot + SPLASH + '</body>\n</html>\n'


DOMAINS = {d: f'/{t["slug"]}' for t in TOWNS for d in t['domains']}
# Domains we own that have no page of their own (yet). Outside the service area -> the hub, so
# nobody lands on a town page promising service we don't offer there.
DOMAINS.update({
    'NorthPalmBeachPowerWash.com': '/neighborhoods/',
    'HobeSoundPowerWash.com': '/neighborhoods/',
    'JupiterSmartHome.com': '/#smart-home',
    'JupiterSmartSensors.com': '/#smart-home',
})


def forward_url(domain, path):
    # utm_source lets analytics show which domain sent each visit; the page's canonical tag keeps
    # the clean URL as the one search engines index.
    base, _, frag = path.partition('#')
    src = domain.lower().replace('.com', '')
    return f'{SITE}{base}?utm_source={src}&utm_medium=domain' + (f'#{frag}' if frag else '')


def main():
    nav, foot = chrome()
    os.makedirs(os.path.join(ROOT, 'neighborhoods'), exist_ok=True)
    out = [hub_page(nav, foot)] + [town_page(t, nav, foot) for t in TOWNS]
    for path, page in out:
        f = os.path.join(ROOT, 'neighborhoods', 'index.html') if path.endswith('/') else os.path.join(ROOT, path.lstrip('/') + '.html')
        with open(f, 'w', encoding='utf-8') as fh:
            fh.write(page)
        print('wrote', os.path.relpath(f, ROOT))
    with open(os.path.join(ROOT, 'seo', 'neighborhood-domains.json'), 'w', encoding='utf-8') as fh:
        json.dump({'note': 'Each domain (apex and www) should 301, single hop, over HTTPS, to forward_to. Not configured by this repo.', 'site': SITE, 'redirects': DOMAINS, 'forward_to': {d: forward_url(d, p) for d, p in DOMAINS.items()}}, fh, indent=2)
        fh.write('\n')
    print('wrote seo/neighborhood-domains.json')
    # Short, no-hyphen aliases (people type /jupiterisland) -> permanent redirect to the real page.
    lines = ['# Generated by scripts/build_neighborhoods.py']
    for t in TOWNS:
        alias = t['slug'].replace('-', '')
        if alias != t['slug']:
            lines.append(f'/{alias} /{t["slug"]} 301')
        lines.append(f'/neighborhoods/{t["slug"]} /{t["slug"]} 301')
    with open(os.path.join(ROOT, '_redirects'), 'w', encoding='utf-8') as fh:
        fh.write('\n'.join(lines) + '\n')
    print('wrote _redirects')


if __name__ == '__main__':
    main()
    import version_assets  # keep ?v= cache-bust tags current on the regenerated pages
    version_assets.main()
