"""Run python3 scripts/build_services.py after editing this catalog or the shared site shell."""
from pathlib import Path
import re
import json
from build_neighborhoods import (SITE, TOWNS, BTN_SMS, BTN_TEL, SPLASH, chrome,
                                 crumbs, e, faq_html, faq_ld, head)
import version_assets

ROOT = Path(__file__).resolve().parents[1]

# Form value, canonical slug, illustration, display name, scope, three photo tips, answers.
SERVICES = [
    ('driveway', 'driveway-cleaning', 'driveway', 'Driveway & paver cleaning',
     'We wash concrete and brick paver driveways in Jupiter, FL. Show us the tire tracks, dark edges and any oil spots so we can discuss what may remain.',
     [('From the street', 'Include both edges, the apron and the garage doors. For a circular drive, show both entrances.'),
      ('At the surface', 'Take a close-up where a tire mark or oil spot meets clean pavement. Tell us how long it has been there.'),
      ('Along the edges', 'Show the joints between pavers and any loose sand. Include the front walk if you want it washed too.')],
     [('Will pressure washing remove old oil stains?', 'Deep oil marks can remain after washing. Send a close-up before booking so we can discuss the likely result for your concrete or pavers.'),
      ('Does the driveway quote include the front walk?', 'Select both Driveway and Sidewalks on the estimate form. We will review the combined area and confirm which visit fits before scheduling.')]),
    ('pool', 'pool-deck-cleaning', 'cage', 'Pool deck & screen cleaning',
     'We clean pool decks, coping and screened enclosures in Jupiter, FL. Tell us whether you want just the deck washed or the cage included too.',
     [('Across the pool', 'From a doorway, show the full deck and the width of the paving on the opposite side.'),
      ('Under the screen', 'Show the bottom rail, screen doors and damp corners where green buildup collects. Flag loose screens.'),
      ('At the waterline', 'Include the coping and a close-up of the deck finish. Mention travertine or a recent sealer if you know the material.')],
     [('Can you wash a travertine pool deck?', 'Yes. We use our lighter electric washer for travertine and pool decks. Tell us about loose stones, worn joints or coatings before the visit.'),
      ('Can I include the covered lanai?', 'Yes. Send a view from the pool toward the house so we can see where the open deck meets the covered patio. Select both areas for a combined estimate.')]),
    ('house', 'house-washing', 'villa', 'House washing',
     'We wash single-story homes in Jupiter, FL, including stucco walls, hurricane shutters, windows and doors. Show us where salt film or mildew has collected.',
     [('Around the house', 'Send a view of each side you want washed, from ground level. Include the full wall up to the eaves.'),
      ('Behind the plants', 'Show narrow side yards, gates and landscaping close to the stucco so we can plan access.'),
      ('By the openings', 'Include shutters, doors and sills. Point out any gaps, loose paint or damaged seals you already know about.')],
     [('Do you wash two-story houses?', 'No. Our house washing service is limited to single-story homes. Send a street view if the height or layout is hard to describe.'),
      ('How do you handle plants next to the walls?', 'We wet plants before washing and rinse them afterward. If stubborn mildew calls for a stronger treatment, we discuss it with you first.')]),
    ('patio', 'patio-cleaning', 'patio', 'Patio & lanai cleaning',
     'We wash patios and lanais in Jupiter, FL, including shaded paving where algae and mildew collect. Show us the covered and open sections together.',
     [('From the doorway', 'Capture the whole floor, including any steps down to the yard. Include fixed furniture or an outdoor kitchen in the view.'),
      ('Under the roof', 'Show the shaded edges behind planters and the line where rain reaches the covered floor.'),
      ('At the gate', 'Show the route from the driveway into the lanai. Mention a locked gate or access through a screen door.')],
     [('Should I move patio furniture before the estimate?', 'Leave it in place for the pictures. Tell us what can move and what needs to stay so we can agree on access and preparation before the wash.'),
      ('What if the patio connects to a pool cage?', 'Photograph the transition and select Pool area as well as Patio if you want the enclosure or pool deck included. We review the spaces together.')]),
    ('walkway', 'sidewalk-cleaning', 'sidewalk', 'Sidewalk & walkway cleaning',
     'We wash residential sidewalks, entry paths and garden walks in Jupiter, FL. Show us the route from the driveway to the door and any paths around back.',
     [('Start and finish', 'Show where the requested stretch begins and ends. For a corner lot, include a view down each side.'),
      ('Around the bend', 'Photograph hidden turns, side gates and steps separately so the full run is visible.'),
      ('Under the trees', 'Include shaded sections with green growth and flag lifted slabs or broken edges before the crew arrives.')],
     [('Can I include a path behind my house?', 'Yes. Include the back path in your photos and mention any narrow gates. We will confirm the accessible sections in the estimate.'),
      ('Do you also wash shopping center sidewalks?', 'Yes. Retail walkways and office sidewalks receive a separate commercial quote. Send photos of the frontage and entrances or request a walkthrough.')]),
    ('fence', 'fence-cleaning', 'fence', 'Fence cleaning',
     'We clean vinyl, wood and aluminum fences in Jupiter, FL. Tell us which sides need washing and where algae or mildew has collected along the fence line.',
     [('Count the panels', 'Send one view down each run and an approximate panel count. Include gates and any changes in height.'),
      ('Show the finish', 'Take a close-up of the material, especially weathered wood, peeling finishes or stained vinyl near the ground.'),
      ('Check both sides', 'Show the side you can access. Mention hedges, tight gaps or a shared boundary before requesting the other side.')],
     [('How do I request both sides of a fence?', 'List the sections you want washed on each side and confirm where access is available. We can scope just the face inside your yard if the other side is inaccessible.'),
      ('What if my fence has more than one material?', 'Send a separate picture of each material. A vinyl run with an aluminum gate and a weathered wood section needs a closer look than a single continuous run.')]),
    ('windows', 'exterior-window-cleaning', 'windows', 'Exterior window cleaning',
     'We clean outside glass, frames, sills and screens on single-story homes in Jupiter, FL. Send a view of the windows with salt film, pollen or water spots.',
     [('Count the openings', 'Send one picture of each wall with windows you want cleaned. Include sliding glass doors if you want them reviewed.'),
      ('Show the screens', 'Include screens, shutters and any damaged mesh. Tell us if a panel is fixed or difficult to reach.'),
      ('Catch the light', 'Take a close-up at an angle so we can see the difference between a film across the pane and individual spots.')],
     [('Do you clean the inside of windows?', 'Our window service covers the exterior glass, frames, sills and screens on single-story homes. Interior glass is outside that scope.'),
      ('Can I request windows with a house wash?', 'Yes. Select Windows and House exterior together and tell us which openings need attention. We confirm the combined scope and visit price up front.')])
]

def main():
    home = (ROOT / 'index.html').read_text()
    nav, foot = chrome()
    business = json.loads(home.split('<script type="application/ld+json">')[1].split('</script>')[0])
    for key, slug, art, name, scope, tips, answers in SERVICES:
        path = '/' + slug
        quote = '/?service=' + key + '#contact'
        qs = [*answers, (f'How much does {name.lower()} cost in Jupiter?',
              'Jupiter Power Wash prices residential work by time. A half day costs $495 for up to 5 hours and a full day costs $995 for up to 10 hours. Send photos and your street address for a free estimate before scheduling.')]
        offers = [{k: o[k] for k in ('@type','name','description','price','priceCurrency')}
                  for o in business['hasOfferCatalog']['itemListElement'][:2]]
        service = {'@context':'https://schema.org', '@type':'Service', '@id':SITE+path+'#service',
                   'name': name+' in Jupiter, FL', 'serviceType': name, 'description':scope,
                   'url':SITE+path, 'provider':{k:business[k] for k in ('@id','name','telephone','url')} | {'@type':'Organization'},
                   'offers':offers, 'areaServed':business['areaServed']}
        title = name + ' in Jupiter, FL | Jupiter Power Wash'
        if len(title) > 60:
            title = name + ' | Jupiter Power Wash, FL'
        top = head(title, scope, path, [service, faq_ld(qs), crumbs([('Home','/'),(name,path)])])
        photo = re.search(r'<img src="/images/coastal/'+art+r'-[^>]+>', home)[0]
        photo = re.sub('sizes="[^"]+"', 'sizes="(max-width: 920px) 92vw, 440px"', photo)
        photo = photo.replace('loading="lazy"', 'fetchpriority="high"')
        cards = '\n'.join(f'<div class="why-card"><h3>{e(t)}</h3><p>{e(p)}</p></div>' for t,p in tips)
        related = ''.join(f'<li><a href="/{s}">{e(n)}</a></li>' for _,s,_,n,*_ in SERVICES if s != slug)
        towns = ''.join(f'<li><a href="/{t["slug"]}">{e(t["name"])}</a></li>' for t in TOWNS)
        body = f'''
    <main id="main">
      <section class="page-hero">
        <div class="section-container hood-hero">
          <div>
            <nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a> / <span aria-current="page">{e(name)}</span></nav>
            <p class="hood-tag">Family owned · All electric</p>
            <h1>{e(name)} <span class="highlight">in Jupiter, FL</span></h1>
            <p class="page-lead">{e(scope)}</p>
            <ul class="page-facts"><li>Half day $495 · up to 5 hours</li><li>Full day $995 · up to 10 hours</li></ul>
            <div class="hero-ctas">{BTN_SMS}<a class="btn-secondary" href="{quote}">Get a free quote</a>{BTN_TEL}</div>
          </div>
          <figure class="hood-art"><picture>{photo}</picture><figcaption>Service illustration</figcaption></figure>
        </div>
      </section>
      <section class="page-section">
        <div class="section-container">
          <div class="section-header"><span class="section-label">Your estimate</span>
            <h2 class="section-title">Three views that help us quote</h2>
            <p class="section-subtitle">Text photos and your street address to 561.532.7120. We’ll confirm the work and price before scheduling.</p>
          </div>
          <div class="comm-grid">{cards}</div>
        </div>
      </section>
      <section class="page-section alt">
        <div class="section-container">
          <div class="section-header"><h2 class="section-title">{e(name)} questions</h2></div>
          {faq_html(qs)}
          <h2 class="hood-near-title">Plan your visit</h2>
          <ul class="hood-near"><li><a href="/#pricing">Compare visit prices</a></li><li><a href="/clean-report">See a sample Clean Report</a></li><li><a href="/commercial">Commercial quotes</a></li></ul>
          <h2 class="hood-near-title">Other areas we clean</h2><ul class="hood-near">{related}</ul>
          <h2 class="hood-near-title">Jupiter and nearby communities</h2><ul class="hood-near">{towns}</ul>
        </div>
      </section>
      <section class="page-cta"><div class="section-container"><h2>Ready for an estimate?</h2>
        <p>Your visit includes a Clean Report. Choose any additional surfaces on the form.</p>
        <div class="hero-ctas"><a class="btn-primary" href="{quote}">Request a free estimate</a>{BTN_TEL}</div>
      </div></section>
    </main>'''
        (ROOT / (slug+'.html')).write_text(top + nav.replace('/#contact',quote) + body + foot.replace('/#contact', quote) + SPLASH + '</body>\n</html>\n')
    version_assets.main()


if __name__ == '__main__':
    main()
