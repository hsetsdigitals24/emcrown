// Node-only template contracts and input lookup tests using the existing TSX loader.
/* eslint-disable @typescript-eslint/no-require-imports -- Existing CommonJS test loader avoids a new package. */
require('./design-system.cjs');
// Keep template checks independent of deployment credentials and real database contents.
const Module = require('node:module');
const originalLoad = Module._load;
let bookingPageData;
let contactConfiguration;
Module._load = function(name, ...args) {
  if (name.endsWith(".css")) return {};
  if (name === "@/features/physicians/repository") return { publicPhysicians: async () => [] };
  if (name === 'server-only') return {};
  if (name === 'next/headers') return { headers: async () => new Headers() };
  if (name === '@/features/cms/public') return { publishedContent: async (_path, seed) => seed, publicValues: async () => undefined, publicCollection: async () => ({}) };
  if (name === '@/features/appointments/public-page') return { loadBookingPage: async () => bookingPageData };
  if (name === '@/features/contact/env') return { contactEnv: () => contactConfiguration };
  return originalLoad.call(this, name, ...args);
};
const PublishedPage = require('../src/features/cms/PublishedPage.tsx').default;
const assert = require('node:assert/strict');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { findPublicEntry } = require('../src/lib/public-entry.ts');
const { searchPublicPages } = require('../src/lib/page-search.ts');
const { PUBLIC_PAGES } = require('../src/config/pages/recovery.ts');
const { SERVICE_ENTRIES, PHYSICIAN_ENTRIES, ARTICLE_ENTRIES } = require('../src/config/pages/catalogs.ts');
const { PRACTICE_SERVICES, SERVICES_SEED } = require('../src/config/pages/services.ts');
const { PRACTICE } = require('../src/config/practice.ts');
const { SITE_NAVIGATION, SITE_FOOTER } = require('../src/config/site-shell.ts');
const SiteLayout = require('../src/components/layout/SiteLayout.tsx').default;
const InsurancePlans = require('../src/components/pages/InsurancePlans.tsx').default;
const PracticeLocations = require('../src/components/pages/PracticeLocations.tsx').default;
const { serializeStructuredData } = require('../src/lib/structured-data.ts');
const serialized = serializeStructuredData({ text: '</script><img src=x onerror=alert(1)>&\u2028' });
assert.doesNotMatch(serialized, /<|>|&/);
assert.equal(JSON.parse(serialized).text, '</script><img src=x onerror=alert(1)>&\u2028');
const { proxy } = require('../src/proxy.ts');
const { NextRequest } = require('next/server');
assert.equal(proxy(new NextRequest('https://example.test/services/service-1')).headers.get('x-middleware-next'), '1');
assert.equal(proxy(new NextRequest('https://example.test/services/telehealth')).headers.get('x-middleware-request-x-emcrown-content-path'), '/services/telehealth');
const bookedPath = proxy(new NextRequest('https://example.test/book', { headers: { 'x-emcrown-content-path': '/' } }));
assert.equal(bookedPath.headers.get('x-middleware-request-x-emcrown-content-path'), '/book');
const contactPath = proxy(new NextRequest('https://example.test/contact'));
assert.equal(contactPath.headers.get('x-middleware-request-x-emcrown-content-path'), '/contact');
assert.match(contactPath.headers.get('Content-Security-Policy'), /frame-src https:\/\/www\.google\.com https:\/\/challenges\.cloudflare\.com/);
assert.equal(contactPath.headers.get('X-Robots-Tag'), null);
const missingResponse = proxy(new NextRequest('https://example.test/services/missing?private=value'));
assert.equal(missingResponse.status, 404);
assert.equal(missingResponse.headers.get('x-middleware-rewrite'), 'https://example.test/404');
const { INSURANCE_SETTINGS } = require('../src/config/pages/information.ts');
assert.equal(findPublicEntry(SERVICE_ENTRIES, 'service-1').slug, 'service-1');
for (const slug of ['../service-1','service-1?name=test','SERVICE-1','unknown']) assert.equal(findPublicEntry(SERVICE_ENTRIES, slug), undefined);
assert.deepEqual(searchPublicPages(PUBLIC_PAGES, ' BLOG ').map((page) => page.href), ['/resources']);
assert.deepEqual(searchPublicPages(PUBLIC_PAGES, 'zzzz'), []);
assert.equal(searchPublicPages(PUBLIC_PAGES, '').length, PUBLIC_PAGES.length);
const comingSoon = renderToStaticMarkup(React.createElement(InsurancePlans, { settings: { ...INSURANCE_SETTINGS, plans: [{ id:'hidden', name:'MUST NOT RENDER', description:'hidden' }] } }));
assert.doesNotMatch(comingSoon, /MUST NOT RENDER/);
const available = renderToStaticMarkup(React.createElement(InsurancePlans, { settings: { ...INSURANCE_SETTINGS, state:'available', plans:[{id:'mock',name:'[APPROVED PLAN]',description:'[APPROVED DESCRIPTION]'}] } }));
assert.match(available, /\[APPROVED PLAN\]/);
const locations = renderToStaticMarkup(React.createElement(PracticeLocations, { practice:PRACTICE }));
assert.doesNotMatch(locations, /Jensen Beach/);
assert.doesNotMatch(locations, /Free parking|ADA accessible/);
assert.match(locations, /www.google.com\/maps/);
assert.equal(PRACTICE.locations.length, 1);
assert.equal(PRACTICE.locationSelectorEnabled, false);
const single = renderToStaticMarkup(React.createElement(PracticeLocations, { practice:{...PRACTICE,locationSelectorEnabled:false} }));
assert.doesNotMatch(single, /Jensen Beach|name="practice-location"/);
async function checkRoutes() {
  const { CMS_DEFINITIONS } = require('../src/config/cms/registry.ts');
  const { validateValues, storedValues } = require('../src/features/cms/validation.ts');
  const { applyContent } = require('../src/features/cms/fields.ts');
  const { ABOUT_SEED } = require('../src/config/pages/about.ts');
  for (const definition of CMS_DEFINITIONS) {
    assert.ok(validateValues(definition.path, definition.initial), `Invalid CMS seed: ${definition.path}`);
    assert.deepEqual(storedValues(definition.path, definition.initial), definition.initial);
  }
  const { RETIRED_STARTER_COPY } = require('../src/features/cms/legacy-copy.ts');
  for (const change of RETIRED_STARTER_COPY) {
    const definition = CMS_DEFINITIONS.find(entry => entry.path === change.path);
    if (!definition.fields.some(field => field.key === change.key)) {
      assert.equal(storedValues(change.path, { ...definition.initial, [change.key]: change.before })[change.key], undefined);
      continue;
    }
    const previous = { ...definition.initial, [change.key]: change.before };
    assert.equal(storedValues(change.path, previous)[change.key], definition.initial[change.key]);
    const field = definition.fields.find(field => field.key === change.key);
    const editedValue = field.media ? '/media/cms/custom.webp' : field.link ? '/contact?topic=visit' : 'Staff-authored copy';
    previous[change.key] = editedValue;
    assert.equal(storedValues(change.path, previous)[change.key], editedValue);
  }
  const { BOOKING_SEED, HOME_SEED, SITE_SEED } = require('../src/config/cms/content.ts');
  const BookingUnavailable = require('../src/features/booking/BookingUnavailable.tsx').default;
  const unavailable = renderToStaticMarkup(React.createElement(BookingUnavailable, { content: BOOKING_SEED, site: SITE_SEED }));
  assert.doesNotMatch(unavailable, /<form|demo|sample times/i);
  assert.match(unavailable, /href="tel:/);
  const HomeContent = require('../src/features/cms/HomeContent.tsx').default;
  const record = { id: 'fixture', fullName: 'Published fixture', title: '', credentials: '', specialties: 'Published specialty', slug: 'published-fixture', photo: '', bookingAvailable: false };
  const BookPage = require('../src/app/(public)/book/page.tsx').default;
  const request = { searchParams: Promise.resolve({ physician: record.slug }) };
  bookingPageData = { content: BOOKING_SEED, site: SITE_SEED };
  assert.match(renderToStaticMarkup(await BookPage(request)), /booking-unavailable/);
  const provider = { ...record, bookingAvailable: true };
  const location = SITE_SEED.practice.locations[0];
  bookingPageData.availability = { providers: [provider], location, siteKey: 'fixture', smsEnabled: false, slots: [{
    physicianId: provider.id, locationId: location.id, typeId: 'new-patient', startUtc: '2030-01-07T15:00:00Z',
  }] };
  const booking = await BookPage(request);
  assert.equal(booking.props.children.props.initialPhysicianId, provider.id);
  assert.match(renderToStaticMarkup(booking), /name="appointmentType"/, 'Eligible slots open the booking form');
  const rendered = renderToStaticMarkup(React.createElement(HomeContent, { content: HOME_SEED, records: [record] }));
  assert.match(rendered, /Published fixture/);
  assert.match(rendered, /href="\/physicians\/published-fixture"/);
  const cmsHome = CMS_DEFINITIONS.find(entry => entry.path === '/');
  for (const prefix of ['principles.', 'insurance.items.']) assert.ok(!cmsHome.fields.some(field => field.key.startsWith(prefix)), `Retired homepage CMS fields remain: ${prefix}`);
  for (const key of ['insurance.subheading', 'location.badges']) assert.ok(!cmsHome.fields.some(field => field.key === key), `Retired homepage CMS field remains: ${key}`);
  assert.ok(!cmsHome.fields.some(field => ['insurance.buttonLabel', 'insurance.buttonLink'].includes(field.key)));
  const cmsHomeValues = { ...cmsHome.initial, 'about.buttonLabel': 'CMS about action', 'physicians.labels.profile': 'CMS profile action', 'closing.buttonLabel': 'CMS shared booking action' };
  const editedHome = applyContent(HOME_SEED, cmsHomeValues);
  const cmsHomeHtml = renderToStaticMarkup(React.createElement(SiteLayout, { navigation: SITE_NAVIGATION, footer: SITE_FOOTER, closing: editedHome.closing },
    React.createElement(HomeContent, { content: editedHome, records: [record] })));
  assert.match(cmsHomeHtml, /id="top" data-site-layout/);
  assert.match(cmsHomeHtml, /href="\/physicians#top"/);
  for (const label of ['Privacy', 'Terms', 'Accessibility', 'Notice of Privacy Practices']) assert.ok(cmsHomeHtml.includes(`<span>${label}</span>`));
  assert.doesNotMatch(cmsHomeHtml, /href="\/(?:privacy|terms|accessibility|notice-of-privacy-practices)"/);
  const legacyFooter = { ...SITE_FOOTER, panels: { ...SITE_FOOTER.panels, cta: { ...SITE_FOOTER.panels.cta, href: "/physicians" } } };
  const legacyFooterHtml = renderToStaticMarkup(React.createElement(SiteLayout, { navigation: SITE_NAVIGATION, footer: legacyFooter, closing: null }, null));
  assert.match(legacyFooterHtml, /href="\/physicians#top"/);
  for (const label of ['CMS about action', 'CMS profile action', 'CMS shared booking action']) assert.ok(cmsHomeHtml.includes(label));
  assert.doesNotMatch(cmsHomeHtml, /Verify your insurance|CMS insurance action/);
  assert.doesNotMatch(cmsHomeHtml, /stock imagery|not emcrown staff|demonstration|website demo/i);
  assert.doesNotMatch(cmsHomeHtml, /Our approach|Please bring to each appointment|Free parking|ADA accessible/);
  const { Window } = await import('happy-dom');
  const cmsWindow = new Window();
  cmsWindow.document.body.innerHTML = cmsHomeHtml;
  const { fieldAtElement } = require('../src/features/cms/preview-selection.ts');
  assert.equal(cmsWindow.document.querySelector('#insurance a[data-cms-field="insurance.buttonLabel"]'), null);
  for (const [selector, key] of [
    ['#about h2', 'about.headline'],
    ['.reference-service:nth-child(3) a span', 'services.items.2.link.label'],
    ['#about .reference-values li:first-child span[data-cms-field]', 'about.items.0.title'],
    ['.editorial-physician-actions a span', 'physicians.labels.profile'],
    ['#next-step a span', 'closing.buttonLabel'],
  ]) assert.equal(fieldAtElement(cmsWindow.document.querySelector(selector), cmsHome, cmsHomeValues), key);
  await cmsWindow.happyDOM.close();
  const stale = { ...HOME_SEED, physicians: { ...HOME_SEED.physicians, physicians: [{ id: 'stale', name: 'STALE IDENTITY' }] } };
  assert.doesNotMatch(renderToStaticMarkup(React.createElement(HomeContent, { content: stale, records: [] })), /STALE IDENTITY/);
  const about = CMS_DEFINITIONS.find(entry => entry.path === '/about');
  assert.ok(!about.fields.some(field => ['insurance.buttonLabel', 'insurance.buttonLink'].includes(field.key)));
  // A saved four-item menu gains the physician link without moving edited labels onto other routes.
  const fourItemMenu = { ...require('../src/config/cms/registry.ts').findDefinition('/_site').initial, 'navigation.items.2.label': 'Visits', 'navigation.items.2.href': '/book', 'navigation.items.3.label': 'Say hello', 'navigation.items.3.href': '/contact' };
  delete fourItemMenu['navigation.items.4.label'];
  delete fourItemMenu['navigation.items.4.href'];
  const migratedMenu = storedValues('/_site', fourItemMenu);
  assert.deepEqual([2, 3, 4].map(index => [migratedMenu[`navigation.items.${index}.label`], migratedMenu[`navigation.items.${index}.href`]]),
    [['Find your physician', '/physicians'], ['Visits', '/book'], ['Say hello', '/contact']]);
  const legacyAbout = storedValues('/about', {
    'content.hero.headline': 'Previous published hero',
    'content.hero.image.src': '/media/hero-care.jpg',
    'content.hero.image.alt': 'A clinician taking a blood pressure reading',
    'content.hero.body': 'Previous published introduction',
    'content.sections.0.body': 'Retired paragraph',
  });
  assert.equal(legacyAbout['hero.headline'], 'About Us');
  assert.equal(legacyAbout['hero.image.src'], ABOUT_SEED.hero.image.src);
  assert.equal(legacyAbout['hero.body'], ABOUT_SEED.hero.body);
  assert.equal(legacyAbout['team.buttonLabel'], 'View all physicians');
  assert.equal(legacyAbout['team.buttonLink'], '/physicians');
  assert.equal(legacyAbout['content.sections.0.body'], undefined);
  assert.ok(!about.fields.some(field => field.key.endsWith('.icon')));
  const edited = { ...about.initial, 'hero.body': 'Staff-edited introduction', 'team.people.0.bio': 'Staff-edited biography', 'team.people.0.photo': '/media/cms/headshot.webp',
    'team.buttonLabel': 'Browse clinicians', 'team.buttonLink': '/physicians?from=about' };
  assert.ok(validateValues('/about', edited));
  assert.equal(validateValues('/about', { ...edited, 'team.people.1.photo': 'https://example.test/portrait.jpg' }), null);
  const updated = applyContent(ABOUT_SEED, edited);
  assert.equal(updated.hero.body, 'Staff-edited introduction');
  assert.equal(updated.team.people[0].bio, 'Staff-edited biography');
  const AboutContent = require('../src/features/cms/AboutContent.tsx').default;
  const approved = { ...record, fullName: 'Susan Thyme', photo: '/media/cms/approved.webp' };
  const aboutHtml = renderToStaticMarkup(React.createElement(AboutContent, { content: updated, records: [approved] }));
  for (const value of ['Staff-edited introduction', 'Staff-edited biography', 'Susan Thyme', '/media/cms/headshot.webp', '/media/cms/approved.webp']) assert.ok(aboutHtml.includes(value));
  cmsWindow.document.body.innerHTML = aboutHtml;
  const action = cmsWindow.document.querySelector('#our-team a[data-cms-field="team.buttonLabel"]');
  assert.equal(action?.getAttribute('href'), '/physicians?from=about');
  assert.match(action?.textContent ?? '', /Browse clinicians/);

  const paths = ['about','services','physicians','resources','insurance','contact','faq','legal','privacy','terms','accessibility','notice-of-privacy-practices'];
  for (const path of paths) {
    const group = ['about', 'services'].includes(path) ? path : 'public';
    const route = require(`../src/app/(${group})/${path}/page.tsx`);
    const html = renderToStaticMarkup(React.createElement(SiteLayout, {navigation:SITE_NAVIGATION,footer:SITE_FOOTER}, await PublishedPage((await route.default()).props)));
    assert.equal((html.match(/<h1 /g)||[]).length,1,path);
    assert.equal((html.match(/<header[^>]+ data-page-hero=/g) ?? []).length, 1, path);
    assert.equal((html.match(/<main /g)||[]).length,1,path);
    assert.equal((html.match(/id="next-step"/g) ?? []).length, 1, path);
    assert.match(html, /Need to see <span[^>]*>a doctor\?<\/span>/);
    assert.match(html, /<\/section><\/main><footer id="legal-notice"/);
    assert.doesNotMatch(html, /pb-24/);
    assert.doesNotMatch(html,/\[(?:SERVICE NAME|ARTICLE TITLE|APPROVED PRIVACY|PRACTICE INTRODUCTION)/);
    const metadata = await route.generateMetadata();
    assert.equal(metadata.robots.index,false,path);
    assert.match(metadata.alternates.canonical, new RegExp(`/${path}$`));
    assert.doesNotMatch(html,/dangerouslySetInnerHTML/);
    if (path === 'services') {
      assert.ok(html.includes(SERVICES_SEED.hero.headline));
      assert.match(html, /class="page-hero-photo" data-cms-field="hero.image.src"/);
      assert.doesNotMatch(html, /Explore visit guides|Your first appointment/);
      assert.equal((html.match(/class="practice-service-card"/g) ?? []).length, 13);
      assert.equal((html.match(/class="practice-service-card-action"/g) ?? []).length, 6);
      assert.ok(html.indexOf('id="telehealth-title"') < html.indexOf('id="suboxone-title"'));
      assert.deepEqual(PRACTICE_SERVICES.filter(service => service.showExplore === false).map(service => service.slug),
        ['suboxone', 'medical-marijuana', 'weight-management', 'hormone-therapy', 'flu-pneumonia-immunization', 'drug-screening', 'va-screening']);
      for (const entry of PRACTICE_SERVICES) assert.ok(html.includes(`href="${entry.path}"`), entry.path);
    }
    if (path === 'about') {
      for (const value of ['About Us', '24/7 doctor support', 'Respect for every patient', 'Margaret Mgbemena, MPH, MD', 'Susan Thyme', 'A valid photo ID for each appointment']) assert.ok(html.includes(value), value);
      assert.doesNotMatch(html, /Verify your insurance|about-insurance-link|insurance\.buttonLabel/);
      for (const id of ['our-values', 'our-team', 'insurance']) {
        assert.ok(!html.includes(`href="#${id}"`));
        assert.equal(html.split(`id="${id}"`).length, 2);
      }
      assert.match(html, /\/media\/dr-margaret-mgbemena\.jpg/);
      assert.doesNotMatch(html, /Care starts with|Understanding is part of care|A little preparation makes a difference/);
    }
    if (path === 'physicians') {
      assert.match(html, /href="\/physicians\/margaret-mgbemena"/);
      // No stated role or biography: not presented as a physician.
      assert.doesNotMatch(html, /Susan Thyme/);
    }
    if (path === "contact") {
      assert.equal((html.match(/<iframe/g) ?? []).length, 1);
      assert.match(html, /src="https:\/\/www.google.com\/maps\?/);
    } else assert.doesNotMatch(html, /<iframe/);
    if (path==='contact') {
      assert.doesNotMatch(html, /<form/);
      assert.match(html, /href="tel:/);
      assert.doesNotMatch(html, /href="mailto:/);
      contactConfiguration = { TURNSTILE_SITE_KEY: "public-fixture-key", TURNSTILE_SECRET_KEY: "private-fixture-key" };
      const configured = renderToStaticMarkup(await PublishedPage({ path: "/contact" }));
      contactConfiguration = undefined;
      assert.match(configured, /<form [^>]*action="\/api\/contact"/);
      for (const field of ["name", "email", "message"]) assert.match(configured, new RegExp(`name="${field}"`));
      assert.doesNotMatch(configured, /href="#contact-message"/);
      assert.match(configured, /id="contact-message"/);
      assert.doesNotMatch(configured, /private-fixture-key/);
    }
    if (path==='contact') assert.doesNotMatch(html, /Free parking|ADA accessible/);
  }
  for (const [family, entries] of [['services',[...PRACTICE_SERVICES, ...SERVICE_ENTRIES]],['physicians',PHYSICIAN_ENTRIES],['resources',ARTICLE_ENTRIES]]) {
    const group = family === 'services' ? 'services' : 'public';
    const route = require(`../src/app/(${group})/${family}/[slug]/page.tsx`);
    assert.equal(route.generateStaticParams().length, entries.length);
    for (const entry of entries) {
      const page = await route.default({params:Promise.resolve({slug:entry.slug})});
      const html = renderToStaticMarkup(await PublishedPage(page.props));
      assert.equal((html.match(/<h1 /g)||[]).length,1);
      assert.equal((html.match(/<header[^>]+ data-page-hero=/g) ?? []).length, 1, entry.path);
      assert.doesNotMatch(html,/\[(?:SERVICE NAME|ARTICLE TITLE|ARTICLE BODY|MEDICAL REVIEW DATE)/);
      if (PRACTICE_SERVICES.includes(entry)) {
        assert.equal((html.match(/class="practice-service-detail-card"/g) ?? []).length, entry.items.length, entry.path);
        for (const index of entry.items.keys()) assert.ok(html.includes(`data-cms-field="content.items.${index}"`), entry.path);
        assert.doesNotMatch(html, /href="#service-options"|Explore care options/, entry.path);
        assert.equal(html.includes('id="service-options"'), entry.items.length > 0, entry.path);
        assert.doesNotMatch(html, /href="\/book"/, entry.path);
      }
      if (entry.slug === 'telehealth') {
        assert.match(html, /Video visits for follow-ups and non-emergency concerns/);
        assert.match(html, /href="\/contact"/);
        assert.doesNotMatch(html, /href="\/book"/);
      }
      if (family==='physicians') { assert.match(html,/APPROVED CREDENTIALS/); assert.doesNotMatch(html,/licence|license/i); }
      if (family==='resources') { assert.doesNotMatch(html,/Medically reviewed<\/dt>/); assert.match(html,/Further reading/); }
      const metadata = await route.generateMetadata({params:Promise.resolve({slug:entry.slug})});
      assert.equal(metadata.robots.index,false);
      assert.ok(metadata.alternates.canonical.endsWith(entry.path));
    }
    await assert.rejects(route.default({params:Promise.resolve({slug:'missing'})}), error=>error.digest==='NEXT_HTTP_ERROR_FALLBACK;404');
  }
  const physicianRoute = require('../src/app/(public)/physicians/[slug]/page.tsx');
  const physicianPage = { params: Promise.resolve({ slug: 'margaret-mgbemena' }) };
  const physicianHtml = renderToStaticMarkup(await physicianRoute.default(physicianPage));
  assert.match(physicianHtml, /<h1[^>]*>Margaret Mgbemena<\/h1>/);
  assert.match(physicianHtml, /Lead Physician/);
  assert.match(physicianHtml, /href="\/book"/);
  assert.match((await physicianRoute.generateMetadata(physicianPage)).alternates.canonical, /\/physicians\/margaret-mgbemena$/);
  const PageContent = require('../src/features/cms/PageContent.tsx').default;
  const customService = renderToStaticMarkup(React.createElement(PageContent, {
    path: PRACTICE_SERVICES[0].path, siteValues: {}, values: {
      'content.items.0': ' ', 'content.items.1': 'Edited service detail',
      'content.action.href': '/book?service=primary-care',
    },
  }));
  assert.doesNotMatch(customService, /content\.items\.0|href="\/book\?/);
  assert.match(customService, /data-cms-field="content\.items\.1">Edited service detail<\/li>/);
  const ErrorFallback = require('../src/components/recovery/ErrorFallback.tsx').default;
  let retries=0;
  const fallback = ErrorFallback({retry:()=>retries++});
  const retryButton = fallback.props.action;
  retryButton.props.onClick();
  assert.equal(retries,1);
  const errorHtml=renderToStaticMarkup(fallback);
  assert.match(errorHtml,/Try again/);
  assert.match(errorHtml,/page-search-input/);
  assert.doesNotMatch(errorHtml,/stack|digest/i);
  const bookingError = renderToStaticMarkup(React.createElement(ErrorFallback, { booking: true }));
  assert.match(bookingError, /couldn’t load appointment times/);
  assert.match(bookingError, /href="tel:/);
  console.log('Passed: public editorial pages, metadata, invalid slugs, insurance states, location configuration, private local search and retry callback.');
}
checkRoutes().catch(error=>{console.error(error);process.exitCode=1;});
