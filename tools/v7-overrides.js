// Part 13 binding corrections (13.4 A-H) and the build's documented additions, applied by packet-to-fixture.js
// on top of the parsed packet. Every text edit names the exact original wording; if that wording is not found
// exactly once, the fixture build fails, so an edit can never silently miss. Each edit is recorded in the
// fixture's provenance list with its source (for example "13.4 A") and the reason.
'use strict';
const T = (tag, kind, prompt, choices, extra = {}) => ({ tag, kind, kindRaw: kind, steps: null, prompt, scene: null, choices, items: [], fields: {}, ...extra });
const ok = t => ({ t, ok: true, fb: null }), no = (t, fb) => ({ t, ok: false, fb });

module.exports = {
  apply(lessons, ctx) {
    const { fail, provenance } = ctx;
    const L = id => lessons.find(x => x.id === id);
    const rec = (lesson, field, from, to, by, why) => provenance.push({ lesson, field, from, to, by, why: why || null });
    const swap = (s, from, to, where) => {
      const n = s.split(from).length - 1;
      if (n !== 1) { fail(where, `expected the text once, found it ${n} times: "${from.slice(0, 70)}"`); return s; }
      return s.replace(from, to);
    };
    // caption (cap) or description (desc) of slide n
    const slide = (id, n, from, to, by, why, key = 'cap') => {
      const s = L(id).slides[n - 1]; if (!s) return fail(id, `no slide ${n}`);
      const before = s[key] || ''; s[key] = swap(before, from, to, `${id} slide ${n} ${key}`); if (s[key] !== before) { s.edited = by; rec(id, `slide ${n} ${key === 'cap' ? 'caption' : 'description'}`, before, s[key], by, why); }
    };
    const task = (id, k, fn, by, why) => {
      const lab = L(id).labs[0], t = lab && lab.tasks[k - 1]; if (!t) return fail(id, `no lab task ${k}`);
      const before = JSON.stringify(t); fn(t); t.edited = by; rec(id, `lab task ${k}`, before, JSON.stringify(t), by, why);
    };
    const tfield = (t, key, from, to, id) => { t[key] = swap(t[key], from, to, `${id} task ${key}`); };
    const opt = (t, from, to, fb) => { const c = t.choices.find(c => c.t === from); if (!c) return fail('task', `no option "${from}"`); c.t = to; if (fb !== undefined) c.fb = fb; };
    const check = (id, xid, fn, by, why) => {
      const c = L(id).checks.find(c => c.id === xid); if (!c) return fail(id, `no check ${xid}`);
      const before = JSON.stringify(c); fn(c); c.edited = by; rec(id, `check ${xid}`, before, JSON.stringify(c), by, why);
    };
    const cOpt = (c, from, to, fb) => { if (from === c.a) { c.a = to; return; } const i = c.w.indexOf(from); if (i < 0) return fail(c.id, `no option "${from}"`); const f = fb !== undefined ? fb : c.fb[from]; delete c.fb[from]; c.w[i] = to; c.fb[to] = f; };
    const limits = (id, fn, by, why) => { const x = L(id), before = JSON.stringify(x.limits); fn(x.limits); rec(id, 'limits', before, JSON.stringify(x.limits), by, why); };
    const field = (id, key, from, to, by, why) => { const x = L(id), before = x[key]; x[key] = swap(before, from, to, `${id} ${key}`); rec(id, key, before, x[key], by, why); };

    // ======================= Part 6: GPT's O5 L1-L2, completed to the Part 2.1 standard =======================
    // GPT's captions, transfer checks and feedback are kept verbatim. The build adds what the standard needs and
    // Part 6 does not spell out: a "Today's goal" slide from GPT's objective, a refresher from its prerequisite list,
    // scenes, the lab tasks described in its Visual/lab prose (plus one New situation task each), explanations
    // (GPT's feedback on the correct option), a limits slide from its limits notes, Teaches lines and sources.
    const gpt = (id, spec) => {
      const x = L(id), G = x.gpt; delete x.gpt;
      const caps = G.captions.filter(c => !c.lab), labCap = G.captions.find(c => c.lab);
      const slides = [{ n: 1, scene: 'title', cap: "Today's goal: " + spec.objective, add: 'build: goal slide (Part 2.1) from GPT objective' }];
      caps.forEach((c, i) => slides.push({ n: i + 2, scene: spec.scenes[i][0], desc: spec.scenes[i][1], cap: c.cap, gpt: true }));
      slides.push({ n: slides.length + 1, scene: 'lab', cap: labCap.cap, gpt: true });
      slides.push({ n: slides.length + 1, scene: 'title', cap: spec.limitsSlide, add: 'build: limits slide (Part 2.1) from GPT limits notes' });
      const checks = G.checks.map(c => ({ id: c.id, q: c.q, a: c.a, w: c.w, fb: c.fb, ex: c.afb, afb: c.afb, teaches: spec.teachesChecks[c.id], teachesText: 'slides ' + spec.teachesChecks[c.id].join(', '), exFrom: 'GPT feedback on the correct option' }));
      Object.assign(x, { source: 'Part 6 (GPT verbatim) + build additions', objective: spec.objective, refresher: spec.refresher, teaches: spec.teaches, slides,
        labs: [{ id: spec.labId, title: spec.labTitle, tasks: spec.tasks, end: spec.labEnd, add: 'build: tasks from GPT Visual/lab and Prediction tasks prose' }], checks,
        limits: spec.limits, testout: spec.testout, sources: spec.sources, gptVerbatim: { head: G.fields.head, visualLab: G.fields['Visual/lab'], limitsNotes: G.fields['Limits/source notes'] || G.fields.Limits, predictionTasks: G.fields.predictionTasks || null, optional: G.fields.optional || null, prose: G.paras } });
      rec(id, 'whole lesson', null, `GPT captions ${caps.length} + lab intro, checks ${checks.length}; build added goal, refresher, scenes, ${spec.tasks.length} lab tasks, limits, Teaches, sources`, 'Part 6 + build', 'Part 6 gives captions and checks; Part 2.1 requires the rest');
    };
    const G = (t, u) => ({ t, u, tag: 'G', tagNote: null, note: null });
    gpt('o5-address', {
      objective: 'locate our Solar System within the Milky Way and distinguish neighboring galaxies and the Local Group.',
      refresher: 'A star makes its own light, and a planet orbits a star. Gravity pulls things that have mass toward each other. A light-year is the distance light travels in one year.',
      scenes: [['address', 'zoom view: Earth → Solar System → Milky Way, with a scale label in each frame. Tag: "illustration; object sizes enlarged".'],
        ['galaxy', 'a spiral galaxy of stars, gas and dust, labeled "held together by gravity". Tag: "illustration".'],
        ['milkyway', 'outside view of a barred spiral with its central bar labeled; Sun marked in the Orion Spur, away from the bar. Tag: "illustration built from observations".'],
        ['milkyband', 'the Milky Way band across our night sky, with a sightline from the Sun through the disk. Label: "our inside view".'],
        ['milkyway', 'the same illustration with a scale bar "about 100,000 light-years (approximate)".'],
        ['lightyear', 'a light pulse travelling for one year along a ruler labeled "1 light-year = a distance".'],
        ['localgroup', 'the Milky Way and Andromeda as separate galaxies with "about 2.5 million light-years" between them. Tag: "illustration; sizes enlarged".'],
        ['localgroup', 'the Large and Small Magellanic Clouds beside the Milky Way, labeled "small galaxies". Tag: "illustration; sizes enlarged".'],
        ['localgroup', 'the Local Group: the Milky Way, Andromeda and many smaller galaxies inside one dashed boundary. Tag: "illustration; not to scale".']],
      limitsSlide: "Assumptions and limits: the outside view of the Milky Way is an illustration, and its 100,000-light-year disk width is approximate. Object sizes are enlarged, and each zoom has its own scale.",
      teaches: { '5-1': { slides: [2, 5], text: 'slides 2 and 5' }, '5-0': { slides: [3], text: 'slide 3' }, '5-2': { slides: [4], text: 'slide 4' }, '5-3': { slides: [6], text: 'slide 6' }, '5-5': { slides: [8], text: 'slide 8' }, '5-9': { slides: [9], text: 'slide 9' }, '5-10': { slides: [10], text: 'slide 10' } },
      teachesChecks: { 'x-o5l1-a': [2, 10], 'x-o5l1-b': [9], 'x-o5l1-c': [7] },
      labId: 'address', labTitle: 'Galactic address lab',
      tasks: [
        T('Guided practice', 'order', 'Build our address: put these in order from the smallest home to the largest surroundings. Each one fits inside the next.', [], {
          items: [{ t: 'Earth', to: '1' }, { t: 'Solar System', to: '2' }, { t: 'Milky Way', to: '3' }, { t: 'Local Group', to: '4' }],
          fields: { 'Correct order': 'Earth → Solar System → Milky Way → Local Group.', 'First-misplaced-item feedback': { text: '', sub: [
            { key: 'Solar System', text: 'Earth orbits the Sun, so Earth fits inside the Solar System.' },
            { key: 'Milky Way', text: 'The Solar System is one small part of the Milky Way galaxy.' },
            { key: 'Local Group', text: 'The Local Group contains the Milky Way and other galaxies, so it comes last.' }] },
            'On success': 'Each next label contains the previous part of our address.' } }),
        T('Guided practice', 'sort', 'Predict where each object belongs, then reveal the map.', [], {
          items: [{ t: 'Andromeda Galaxy', to: 'Beside the Milky Way, in the Local Group' }, { t: 'Large Magellanic Cloud', to: 'Beside the Milky Way, in the Local Group' },
            { t: 'A glowing gas cloud in Orion', to: 'Inside the Milky Way' }, { t: 'Neptune', to: 'Inside our Solar System' }],
          fields: { 'Wrong-placement feedback': { text: '', sub: [
            { key: 'Andromeda Galaxy', text: 'Andromeda is a separate large galaxy, about 2.5 million light-years away.' },
            { key: 'Large Magellanic Cloud', text: 'Despite its name, it is a small galaxy beside ours, not a cloud in our Solar System.' },
            { key: 'A glowing gas cloud in Orion', text: 'Gas clouds like this sit inside our own galaxy, among its stars.' },
            { key: 'Neptune', text: 'Neptune is a planet orbiting our Sun.' }] },
            'On success': 'Revealed: Andromeda and the Magellanic Clouds are separate galaxies near the Milky Way. The gas cloud is inside our galaxy.' } }),
        T('Guided practice', 'predict', "Before revealing a ruler, predict: Andromeda's distance is closer to how many Milky Way disk widths?",
          [no('About 1 disk width', "Andromeda is far beyond our galaxy's edge: about 2,500,000 ÷ 100,000 = 25 widths."), ok('About 25 disk widths'), no('About 250 disk widths', 'That is ten times too many: 2,500,000 ÷ 100,000 = 25.')],
          { fields: { Control: 'Ruler: hidden / shown.', 'Required change': 'show the ruler.',
            'On success': "Measured: 2,500,000 ÷ 100,000 = 25. This compares Andromeda's distance with our disk's approximate width. It doesn't measure Andromeda's size or the Milky Way's halo." } }),
        T('New situation', 'choose', 'A poster shows the Sun right at the center of the Milky Way. What is the best correction?',
          [ok('The Sun is in the Orion Spur, away from the central bar'), no('The Sun is at the center of the Local Group', 'The Local Group is a family of galaxies; the Sun is one star inside the Milky Way.'),
            no('The Sun is outside every galaxy', 'The Sun is one of the many stars in the Milky Way.'), no('The poster is right', 'Our Solar System lies in the Orion Spur, well away from the central bar.')]),
      ],
      labEnd: 'Earth is inside the Solar System, inside the Milky Way, inside the Local Group. Each zoom needs its own scale.',
      limits: ["The Milky Way's disk width is approximate; its halo extends farther.", 'The outside view is an illustration built from observations, not a photograph.', 'Object sizes are enlarged, and each zoom has its own scale.'],
      testout: { A: ['5-0', '5-1', '5-2', '5-3'], B: ['5-5', '5-9', '5-10'] },
      sources: [G('NASA galaxies overview', 'https://science.nasa.gov/universe/galaxies/'), G('NASA Milky Way location', 'https://www.nasa.gov/image-article/milky-way-our-location/'),
        G('NASA Solar System facts', 'https://science.nasa.gov/solar-system/solar-system-facts/'), G('NASA Andromeda', 'https://science.nasa.gov/photojournal/andromeda/'),
        G('OpenStax Astronomy 2e, 25.1', 'https://openstax.org/books/astronomy-2e/pages/25-1-the-architecture-of-the-galaxy'), G('OpenStax Astronomy 2e, 26.2', 'https://openstax.org/books/astronomy-2e/pages/26-2-types-of-galaxies')],
    });
    gpt('o5-shapes', {
      objective: 'classify broad visible forms and explain why orientation and incomplete evidence limit a classification.',
      refresher: 'A disk is a flat, spinning layer of stars, gas and dust. A bulge is a round crowd of stars in the middle. The direction we look from can change how a shape appears.',
      scenes: [['shapes', 'three illustrated galaxies side by side with feature labels (arms, bulge, smooth glow, patchy). Tag: "illustration".'],
        ['spiral', 'a spiral disk with winding arms, a central bulge and a bar crossing the center, each labeled. Tag: "illustration".'],
        ['elliptical', 'a smooth round-to-oval glow labeled "mostly older stars, little cold gas". Tag: "illustration".'],
        ['irregular', 'a patchy galaxy with no regular pattern, labeled "still a real galaxy". Tag: "illustration".'],
        ['tuningfork', "Hubble's tuning fork: ellipticals on the handle, spirals and barred spirals on the two prongs. Label: \"groups by appearance, not a timeline\"."],
        ['spiral', 'one spiral model shown face-on, tilted and edge-on. Label: "same galaxy, different views".'],
        ['sombrero', 'the Sombrero Galaxy, nearly edge-on, with "bright bulge" and "dark dust lane" labels. Tag: "illustration".']],
      limitsSlide: 'Assumptions and limits: a picture shows a projected shape, not a complete 3-D measurement. Broad classes simplify very different galaxies, and the tuning fork is not a path every galaxy follows.',
      teaches: { '5-7': { slides: [4], text: 'slide 4' }, '5-8': { slides: [5], text: 'slide 5' }, '5-20': { slides: [6], text: 'slide 6' }, '5-22': { slides: [8], text: 'slide 8' } },
      teachesChecks: { 'x-o5l2-a': [6], 'x-o5l2-b': [7], 'x-o5l2-c': [4] },
      labId: 'shapes', labTitle: 'Galaxy shapes lab',
      tasks: [
        T('Guided practice', 'predict', 'Predict what will change when we rotate this spiral model from face-on to edge-on.',
          [ok('Only our view changes; its structure stays the same'), no('It turns into an elliptical galaxy', 'Changing our view does not change the galaxy’s underlying structure.'),
            no('Its arms really disappear', 'The arms are still there; the edge-on view hides them.'), no('A bar grows across its middle', 'Turning the model doesn’t add a bar. Only the view changes.')],
          { fields: { Control: 'View: face-on / tilted / edge-on.', 'Required change': 'edge-on.', 'On success': 'Measured: the same model looks like a thin line edge-on. The viewing direction changed, not the galaxy.' } }),
        T('Guided practice', 'sort', 'Classify each illustrated galaxy by the features you can see, not by color alone.', [], {
          items: [{ t: 'A disk with winding arms and a bar across the middle', to: 'Spiral' }, { t: 'A smooth, round-to-oval glow with no arms', to: 'Elliptical' },
            { t: 'A patchy collection of stars with no regular pattern', to: 'Irregular' }, { t: 'A thin edge-on disk with no visible arms', to: 'Need more evidence' }],
          fields: { 'Wrong-placement feedback': { text: '', sub: [
            { key: 'Spiral', text: 'Winding arms and a bar are spiral features.' },
            { key: 'Elliptical', text: 'A smooth oval with no arms fits the elliptical example.' },
            { key: 'Irregular', text: 'No regular spiral or elliptical pattern: irregular.' },
            { key: 'Need more evidence', text: 'An edge-on disk can hide its arms. This view alone may not settle the type.' }] },
            'On success': 'Classified by visible features. Saying "need more evidence" for the edge-on disk is the careful answer.' } }),
        T('Guided practice', 'match', 'Label the Sombrero Galaxy: match each feature to what it is.', [], {
          items: [{ t: 'Bright, round glow in the middle', to: 'Central bulge' }, { t: 'Dark band across the middle', to: 'Dust lane' }, { t: 'Thin bright rim seen nearly edge-on', to: 'Disk' }],
          fields: { 'Wrong-pair feedback': { text: '', sub: [
            { key: 'Central bulge', text: 'The bulge is the bright, round crowd of stars in the middle.' },
            { key: 'Dust lane', text: 'The dark band is dust blocking the light behind it.' },
            { key: 'Disk', text: 'The thin rim is the disk, seen nearly edge-on.' }] },
            'On success': 'The bright bulge and the dark dust lane give the Sombrero its hat-like look.' } }),
        T('New situation', 'choose', 'A survey image shows a tilted galaxy with a central bulge and winding arms, but no bar across its center. Which description fits best?',
          [ok('A spiral galaxy without a bar'), no('A barred spiral galaxy', 'A barred spiral has a bar crossing its center, and this one has none.'),
            no('An elliptical galaxy', 'Ellipticals look smooth, with no arms. This one has winding arms.'), no('An irregular galaxy', 'Its arms make a regular spiral pattern.')]),
      ],
      labEnd: 'Use several visible features to classify a galaxy, and remember that the view can hide structure.',
      limits: ['Projected shape is not a complete three-dimensional measurement.', 'Broad classes simplify diverse galaxies; ellipticals are not all identical or completely without gas, dust or young stars.', 'Classification is not a guaranteed evolution sequence.'],
      testout: { A: ['5-7', '5-8'], B: ['5-20', '5-22'] },
      sources: [G('NASA galaxy types', 'https://science.nasa.gov/universe/galaxies/types/'), G('NASA galaxies overview', 'https://science.nasa.gov/universe/galaxies/'),
        G('OpenStax Astronomy 2e, 26.2', 'https://openstax.org/books/astronomy-2e/pages/26-2-types-of-galaxies'), G('NASA Hubble, Messier 104', 'https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/messier-104/')],
    });

    // ======================= 13.4 A: O8-L2 remnant mass is not a unique classifier =======================
    const A = '13.4 A';
    { const lab = L('o8-remnants').labs[0], i = (lab.extra || []).findIndex(e => e.label === 'Slider bands');
      if (i < 0) fail('o8-remnants', 'Slider bands block not found');
      else { const before = JSON.stringify(lab.extra[i]);
        lab.extra[i] = { label: 'Support-limit display', text: 'An ideal white-dwarf support limit marked near 1.4 Sun masses; a separate neutron-star illustration with an uncertain maximum-mass band, about 2–3 Sun masses, labeled "model guide, uncertain". The display is labeled "support limits, not a classifier".' };
        rec('o8-remnants', 'lab model', before, JSON.stringify(lab.extra[i]), A, 'remove the three exclusive slider bands'); } }
    slide('o8-remnants', 6, 'The heaviest neutron star measured so far is about 2.35 Sun masses. The true maximum is likely between about 2 and 3 Sun masses, and it\'s still uncertain. Beyond it, the core becomes a black hole.',
      'Neutron stars above two Sun masses have been measured. Their maximum stable mass is uncertain and depends on very dense matter. A collapsing core above its support limit can form a black hole.', A, 'replace the moving-record claim (GPT text)');
    slide('o8-remnants', 6, '(mass scale with a shaded band from about 2 to 3 labeled "uncertain")', '(mass scale with a shaded band from about 2 to 3 labeled "model guide, uncertain")', A, 'range only as a labeled model guide', 'desc');
    task('o8-remnants', 1, t => {
      const it = t.items.find(x => x.t === "A black hole's collapsed core"); it.to = 'No known support can stop the collapse (in this model)';
      t.fields['Wrong-placement feedback'].sub.find(s => s.key === 'black hole').text = 'In this model, a core beyond every known support collapses to form a black hole.';
    }, A, 'black-hole formation as collapse beyond known stellar support in this model');
    task('o8-remnants', 2, t => { Object.assign(t, { kind: 'choose', kindRaw: 'choose', prompt: 'An existing cold, non-spinning white dwarf has a mass of 1.2 Suns. Is it below the approximate 1.4-Sun-mass support limit?',
      choices: [ok('Yes; electron degeneracy pressure can support this white dwarf'), no('No; a white dwarf needs more than 1.4 Suns', 'The limit is an upper limit, not a minimum.'),
        no('Its mass proves it is a neutron star', 'Mass alone does not identify every remnant; this object is specified to be a white dwarf.'), no('It must restart core fusion', 'Degeneracy pressure does not require core fusion.')] }); }, A, 'replace lab task 2 (GPT text)');
    task('o8-remnants', 3, t => { Object.assign(t, { kind: 'choose', kindRaw: 'choose', prompt: 'A collapsing stellar remnant keeps 5 Sun masses, loses no more mass, and is above the neutron-star support limit we adopted. What do you predict it forms?',
      choices: [ok('A black hole'), no('A white dwarf', '5 Sun masses is far above the ideal white-dwarf limit of about 1.4.'),
        no('A neutron star', 'In this model, 5 Sun masses is above the neutron-star support limit we adopted.'), no('It bounces back into a star', 'In this model, no known support can stop the collapse.')] }); }, A, 'task 3: a collapsing remnant retaining five solar masses');
    task('o8-remnants', 4, t => { tfield(t, 'prompt', 'A very massive star brightens above its Eddington limit. What happens?', 'In our simple model, a very massive star brightens above its Eddington limit. What can happen?', 'o8-remnants');
      opt(t, 'Its light drives gas off its outer layers', 'Its light can drive gas off its outer layers'); opt(t, 'It collapses at once', 'It collapses at once', 'Light pushes outward, so it can lose gas instead.'); }, A, 'Eddington: outflow made possible in a simple model');
    task('o8-remnants', 5, t => { tfield(t, 'prompt', 'A white dwarf pulls gas from a partner star and creeps toward 1.4 Sun masses. What is the leading expectation?', 'A carbon–oxygen white dwarf pulls gas from a partner star and creeps toward 1.4 Sun masses. What can happen?', 'o8-remnants');
      t.fields['On success'] = 'Runaway carbon fusion can destroy a white dwarf in a Type Ia supernova. This is one formation channel; other channels can explode below the ideal mass limit.'; }, A, 'Type Ia task (GPT success text)');
    slide('o8-remnants', 7, 'Light pushes on gas too. At the Eddington limit, the push of a star\'s light outward equals gravity\'s pull inward. Stars shining above that limit tend to blow away their outer layers.',
      'Light pushes on gas too. In a simple model, with light flowing steadily outward and the gas blocking it by a fixed amount, the Eddington limit is where that push equals gravity\'s pull. Above it, light can drive gas away.', A, 'explicit simple steady, spherical model with fixed opacity');
    check('o8-remnants', 'x-o8l2-b', c => Object.assign(c, { q: 'A compact remnant has 1.8 Sun masses. Which statement correctly describes the support limits we studied?',
      a: 'It is above the ideal white-dwarf limit, but a neutron star can have this mass',
      w: ['It must be a white dwarf because all remnants have electron support', 'Anything above 1.4 Sun masses must be a black hole', 'Its mass proves it has restarted hydrogen fusion'],
      fb: { 'It must be a white dwarf because all remnants have electron support': 'The ideal white-dwarf limit is about 1.4 Sun masses; neutron stars have different support.',
        'Anything above 1.4 Sun masses must be a black hole': 'Neutron stars can exceed the white-dwarf limit.', 'Its mass proves it has restarted hydrogen fusion': 'Mass does not demonstrate fusion, and these are compact remnants.' },
      ex: 'Support limits constrain possibilities. Formation history and composition also matter; mass alone is not a complete classification.' }), A, 'replace x-o8l2-b (GPT text)');
    check('o8-remnants', 'x-o8l2-c', c => Object.assign(c, { q: 'In our simple model, two stars are alike except that star A shines far above its Eddington limit and star B far below it. Which has stronger radiative driving relative to gravity?',
      a: 'Star A', w: ['Star B', 'Both exactly the same', 'Neither: light cannot push on gas'],
      fb: { 'Star B': "B shines far below its limit, so its light's push is weaker than gravity's pull.", 'Both exactly the same': "A's light pushes much harder relative to gravity than B's does.", 'Neither: light cannot push on gas': 'Light does push on gas. That push is what the Eddington limit compares with gravity.' },
      ex: 'Above the Eddington limit, light pushes on the modeled gas harder than gravity pulls, which makes an outflow possible. In real stars, other mechanisms and geometry also matter.' }), A, 'radiative driving relative to gravity, other conditions equal; correct answer A');
    limits('o8-remnants', a => { a[1] = 'The neutron-star maximum is uncertain; about 2–3 Sun masses is a rough model guide. A 2022 study of PSR J0952−0607 estimated about 2.35 Sun masses, with uncertainty.';
      a.push('Mass alone cannot classify every remnant: formation history and composition matter too.', 'The Eddington limit here uses a simple model: steady outward light and gas that blocks it by a fixed amount.'); }, A, 'dated, attributed 2.35 estimate; mass is not a classifier; Eddington model');

    // ======================= 13.4 B: O8-L3 detection chronology =======================
    const B = '13.4 B';
    slide('o8-messengers', 5, 'timeline from 0 seconds to 16 days, log-spaced, with icons for each signal.', 'timeline titled "When the signals were detected after GW170817": 0 s shown separately, then a log-spaced axis from 1 second to 16 days (broken axis), with icons for each signal.', B, 'zero cannot sit on a log axis', 'desc');
    slide('o8-messengers', 7, "Each messenger tells us something the others can't.", "Each messenger tells us something the others can't. These are observation times, not a race between colors of light. Emission changes with time, and telescopes observe at different times.", B, 'GPT wording');
    task('o8-messengers', 1, t => { t.prompt = 'When the signals were detected after GW170817: put them in order.';
      t.fields['On success'] = 'Each wave of signals told a new part of the story. These are observation times, not a race between colors of light. Emission changes with time, and telescopes observe at different times.'; }, B, 'rename the order task; observation times, not light-speed ordering');
    slide('o8-messengers', 3, 'bespoke: an L-shaped detector with two arms, a laser and mirrors. Tag: "arm change hugely exaggerated".', 'bespoke: an L-shaped detector with two arms, a laser and mirrors; the wave arrives from straight overhead, lined up with the arms (plus polarization). Tag: "arm change hugely exaggerated".', B, 'specify wave orientation/polarization', 'desc');
    slide('o8-messengers', 4, 'Detectors far apart must agree, which rules out local shaking.', 'Detectors far apart must agree, with the right wave shape and arrival times, and teams check for local noise too.', B, 'agreement is one check among several');
    task('o8-messengers', 2, t => { t.prompt = "A gravitational wave arrives from straight overhead, lined up with LIGO's arms. At one moment it stretches the east arm. What does the north arm do at that moment?";
      opt(t, 'It stretches too', 'It stretches too', 'For a wave lined up with the arms, one arm stretches while the other squeezes.'); }, B, 'specify the chosen wave orientation');
    check('o8-messengers', 'x-o8l3-b', c => { c.ex = 'Opposite stretching and squeezing, matched at two distant sites with the expected wave shape and timing, is the signature of a gravitational wave. Teams also check for local noise.'; }, B, 'agreement combined with waveform, timing and noise checks');

    // ======================= 13.4 C: parallax and calibrated candles (O6-L4, O7-L3) =======================
    const C = '13.4 C';
    slide('o6-ladder', 3, 'The closer the star, the bigger its shift. A parsec is the distance at which a star shifts by one arcsecond, a tiny angle. One parsec is about 3.26 light-years.',
      'The closer the star, the bigger its shift. The parallax angle p is half the largest annual back-and-forth shift. It corresponds to a baseline of one astronomical unit. A parsec is the distance at which p is one arcsecond, about 3.26 light-years.', C, 'GPT definition of p; parsec defined by p');
    slide('o6-ladder', 3, '(two stars: the closer one shifts more)', '(two stars: the closer one shifts more; the full six-month shift is labeled 2p and half of it p)', C, 'label both angles', 'desc');
    slide('o6-ladder', 4, 'Even the nearest stars shift by less than one arcsecond, so parallax takes very precise measuring.', 'Even for the nearest stars, p is less than one arcsecond, so parallax takes very precise measuring.', C, '"less than one arcsecond" refers to p');
    slide('o6-ladder', 6, 'Measure a Cepheid\'s pulse, and you know its true brightness. Compare that with how bright it looks, and you get its distance.',
      "Measure a Cepheid's pulse, and a calibrated period–brightness rule gives its true brightness. Compare that with how bright it looks, after correcting for dust, and you get its distance.", C, 'calibrated relation and corrections, including extinction');
    task('o6-ladder', 3, t => { t.prompt = "Two Cepheids pulse with the same period. We receive one-quarter as much light from Cepheid X as from Cepheid Y. How do their distances compare?";
      opt(t, 'X is 4 times farther away', 'X is 4 times farther away', 'Received light falls with the distance squared, so one-quarter as much light means √4 = 2 times farther.');
      t.fields['On success'] = 'Same period means the same true brightness. Light spreads with the distance squared, so one-quarter as much received light means 2 times farther.'; }, C, '"one-quarter as much received flux", not "four times dimmer"');
    limits('o6-ladder', a => a.push('Cepheid distances need a calibrated period–brightness relation and corrections, such as for dust.'), C, 'calibration and extinction');
    field('o7-orbitmath', 'refresher', "Parallax is a nearby star's tiny yearly shift (Orbit 6).", "The parallax angle p is half a nearby star's largest yearly back-and-forth shift (Orbit 6).", C, 'definition of p');
    slide('o7-orbitmath', 6, 'For nearby stars, distance in parsecs equals 1 divided by the parallax in arcseconds.', 'For nearby stars, distance in parsecs equals 1 divided by the parallax angle p in arcseconds, where p is half the largest yearly shift.', C, 'definition of p');
    task('o7-orbitmath', 3, t => { t.prompt = 'A beacon star has a parallax angle p of 0.2 arcsecond.'; }, C, 'p, not the full shift');

    // ======================= 13.4 D: O8-L4 horizon, shadow, jets, Hawking radiation =======================
    const D = '13.4 D';
    slide('o8-blackholes', 2, 'bespoke: a dark horizon, a swirling disk colored by temperature with labels, and two jets. Tag: "illustration, not to scale".', 'bespoke: a simplified cross-section with a schematic boundary labeled "event horizon (schematic)", a swirling disk colored by temperature with labels, and two jets. Tag: "illustration, not to scale".', D, 'label a schematic horizon boundary', 'desc');
    slide('o8-blackholes', 5, '(a ring around a dark center, labeled "2019 image of M87\'s black hole")', '(an EHT-style ring around a dark central region labeled "shadow", titled "2019 image of M87\'s black hole")', D, 'label the dark region "shadow"', 'desc');
    slide('o8-blackholes', 5, 'The black hole itself gives off no light we can see.', 'The dark shadow in the middle is bigger than the event horizon, because gravity bends and captures light near the black hole.', D, 'shadow is a lensing/capture feature larger than the horizon');
    slide('o8-blackholes', 6, 'labeled diagram: the horizon with faint arrows leaving it, tagged "predicted, not yet observed".', 'labeled diagram: the horizon with faint arrows starting just outside it (none cross from inside), tagged "predicted, not yet observed".', D, 'no paths from inside to outside', 'desc');
    slide('o8-blackholes', 6, "It's a prediction that hasn't been observed yet.", "It's a quantum effect linked to the region just outside the horizon, not light escaping from inside. It hasn't been directly detected from any black hole in space.", D, 'theoretical exterior effect; not directly detected');
    task('o8-blackholes', 1, t => { t.prompt = 'Label the parts of the simplified cross-section.'; t.items[0].t = 'dark circle at the center of the cross-section'; t.items[0].to = 'event horizon (schematic)';
      t.fields['Wrong-pair feedback'].sub.find(s => s.key === 'horizon').text = 'In this cross-section, the dark circle marks the horizon: the boundary light can’t get back out of.'; }, D, 'match a schematic horizon, not an image\'s dark center');
    task('o8-blackholes', 2, t => { t.prompt = 'In this simplified model, with everything else held fixed, turn the inflow of gas up. What happens?';
      const i = t.choices.findIndex(c => c.t === 'The jets turn off'); t.choices[i] = no('The infalling gas vanishes before it can heat', 'Gas heats up and glows as it spirals in, before it reaches the horizon.'); }, D, 'label the model; remove "the jets turn off"');
    limits('o8-blackholes', a => a.push('The dark center in an image is the shadow, which is larger than the event horizon.', 'The inflow slider is a simplified model with other conditions fixed.'), D, 'shadow vs horizon; simplified accretion model');

    // ======================= 13.4 E: uncertainty without false certainty (O8-L7, O6-L5) =======================
    const E = '13.4 E';
    slide('o8-research', 5, 'If two error bars are far apart and don\'t overlap, the measurements likely disagree. If they overlap a lot, the data can\'t tell them apart. Close calls need a proper statistics test.',
      'Read what the bars mean. Overlap alone is not a test of agreement. Compare the difference with the combined uncertainty, using the assumptions of the measurement.', E, 'replace the overlap rule (GPT text)');
    slide('o8-research', 4, 'Always read the label: it might show a standard deviation, a standard error or a confidence interval.', 'Always read the label: it might show a standard deviation, a standard error or a confidence interval. These are different things.', E, 'sd, se and CI differ');
    slide('o8-research', 9, 'Overlap rules are rough guides; scientists use statistics to decide.', 'Overlapping bars alone don\'t settle agreement; scientists compare differences with the combined uncertainty.', E, 'no overlap rule');
    check('o8-research', 'x-o8l7-b', c => Object.assign(c, { q: 'Team 1 measures 72 ± 1 and Team 2 measures 68 ± 1, in the same units. The measurements are independent, with roughly normal errors, and each ± 1 is one standard error. What can you say?',
      a: 'The difference is worth investigating; it is about 2.8 combined standard errors',
      w: ['They agree, because both are close to 70', 'Team 1 must be wrong because its number is bigger', 'Error bars mean neither number tells us anything'],
      fb: { 'They agree, because both are close to 70': 'The 4-unit difference is about 2.8 times the combined uncertainty, √(1² + 1²) ≈ 1.4. That is too big to brush aside.',
        'Team 1 must be wrong because its number is bigger': 'The combined uncertainty tells us how surprising the difference is, not which team is right.',
        'Error bars mean neither number tells us anything': 'The combined uncertainty, about 1.4, is what lets us judge the 4-unit difference.' },
      ex: 'Combined error = √(1² + 1²) ≈ 1.4, and 4 ÷ √2 ≈ 2.8. Under these assumptions, that is evidence of tension, not proof that either team is wrong.' }), E, 'x-o8l7-b as specified; keep 72 and 68');
    task('o8-research', 1, t => { Object.assign(t, { kind: 'predict', ungraded: true, prompt: 'Before revealing the data, record your prediction: which model will the measurements follow? Any honest prediction is accepted.',
      choices: [{ t: 'Model A, falling with distance', ok: true, fb: null, reflect: 'You predicted Model A. The measured points stay roughly flat instead: a surprise worth explaining.' },
        { t: 'Model B, staying flat', ok: true, fb: null, reflect: 'You predicted Model B, and the points stay roughly flat. Next, check how well it really fits.' },
        { t: 'Neither: the speeds rise forever', ok: true, fb: null, reflect: 'You predicted rising speeds. The measured points level off instead.' },
        { t: "I'm not sure yet", ok: true, fb: null, reflect: 'Being unsure is honest. The measured points stay roughly flat.' }] });
      t.fields['On success'] = 'Data revealed. Compare them with your prediction before you move on.'; }, E, 'research-lab task 1 becomes an ungraded prediction');
    task('o8-research', 2, t => { tfield(t, 'prompt', 'At 15 kpc the measurement is 210 ± 20 km/s, a bar from 190 to 230. Model A predicts 150. What do you conclude?', 'At 15 kpc the measurement is 210 ± 20 km/s, where ± 20 is one standard error. Model A predicts 150. Ignoring the model\'s own uncertainty, what do you conclude?', 'o8-research');
      opt(t, 'Model A disagrees with this point: 150 is far outside the bar', 'This point is evidence against Model A: 150 is 3 standard errors below 210');
      opt(t, 'They agree, because error bars mean anything could be true', 'They agree, because error bars mean anything could be true', 'The bar shows one standard error, 20. Model A is 60 below the measurement: 3 standard errors.');
      t.fields['On success'] = '(210 − 150) ÷ 20 = 3 standard errors. That is evidence against Model A at this point, not proof that values outside one error bar are impossible.'; }, E, 'three-standard-error residual; evidence, not impossibility');
    task('o8-research', 3, t => { t.prompt = 'Which illustrated model stays within all five displayed bars?';
      t.fields['On success'] = 'Model B stays within every displayed bar. This is a visual comparison, not a formal goodness-of-fit test, and it doesn’t identify what dark matter is made of.'; }, E, 'visual comparison only; keep invented-data label');
    limits('o8-research', a => { a[1] = 'Overlap alone is not a test of agreement; compare a difference with the combined uncertainty.'; }, E, 'no overlap rule');
    task('o6-redshift', 3, t => { Object.assign(t, { prompt: 'The two methods give 67.4 ± 0.5 and 73.0 ± 1.0 km/s per Mpc, with each ± as one standard error. How big is the 5.6 difference compared with the combined uncertainty?',
      choices: [ok('About 5 times the combined uncertainty: a real puzzle'), no('About the same size, so they agree', 'The combined uncertainty is √(0.5² + 1.0²) ≈ 1.1, and 5.6 is about 5 times that.'),
        no('One of them must be fake', 'Both are careful measurements. The puzzle is why they differ.'), no("Uncertainties don't matter here", 'Comparing the difference with the combined uncertainty is how we know the gap is real.')] });
      t.fields['On success'] = 'Combined uncertainty ≈ √(0.5² + 1.0²) ≈ 1.1, and 5.6 ÷ 1.1 ≈ 5. Under these assumptions, that is a strong tension, though it doesn\'t tell us which side is off.'; }, E, 'replace the overlap question with a combined-uncertainty comparison');

    // ======================= 13.4 F: O7-L6 redshift scope =======================
    const F = '13.4 F';
    check('o7-redshift', 'x-o7l6-b', c => { c.q = 'Assuming the shift is caused by the source\'s motion along our line of sight, a spectral line shows up at a shorter wavelength than normal. What is the source doing?'; }, F, 'GPT wording');
    slide('o7-redshift', 4, 'For speeds much slower than light, the speed is about c times z: v ≈ c × Δλ ÷ λ.', 'For motion much slower than light, the speed is about c times z: v ≈ c × Δλ ÷ λ. This is a low-redshift shortcut.', F, 'v ≈ cz is a low-redshift approximation');
    task('o7-redshift', 3, t => { t.prompt = "Treat the shift as G's motion along our line of sight, with gravity's and the expansion's parts negligible. Calculate G's speed: v ≈ 300,000 × (6.6 ÷ 656) km/s."; }, F, 'state Doppler-dominated motion');
    task('o7-redshift', 5, t => { opt(t, 'Yes: it moves at 900,000 km/s', 'Yes: it moves at 900,000 km/s', 'The shortcut works only for small z. At z = 3 the stretching of space dominates, so you need an expansion model.'); }, F, 'do not explain the failure as "recession can never exceed c"');

    // ======================= 13.4 G: O8-L6 BAO and indirect evidence =======================
    const Gc = '13.4 G';
    slide('o8-clues', 6, 'They left a favorite spacing between galaxies, about 150 megaparsecs, close to 500 million light-years.', 'They left a slightly favored spacing between galaxies, about 150 megaparsecs, close to 500 million light-years, measured in today\'s stretched-out (comoving) terms. Galaxies are not evenly spaced beads.', Gc, 'comoving scale; not regular beads');
    slide('o8-clues', 7, 'Because we know that spacing, it works like a cosmic ruler.', 'Its characteristic scale is measured statistically and calibrated using early-universe physics, so it works like a cosmic ruler.', Gc, 'calibrated characteristic scale, not "known true spacing"');
    slide('o8-clues', 5, 'It rules out some kinds of particle.', 'It rules out some particle masses and interaction strengths, under the search\'s assumptions.', Gc, 'a null result constrains particular particles');
    check('o8-clues', 'x-o8l6-b', c => { cOpt(c, c.a, 'Its characteristic scale can be calibrated');
      c.fb['All galaxies are exactly the same size'] = 'The ruler is a statistical spacing between galaxies, calibrated with early-universe physics, not galaxy size.';
      c.fb["It's a real metal rod floating in space"] = "It's a calibrated pattern in how galaxies are spread out, not an object.";
      c.fb["It's measured inside our solar system"] = 'Its characteristic scale spans hundreds of millions of light-years.';
      c.ex = 'A calibrated characteristic scale that looks smaller farther away lets cosmologists measure distances and the expansion history.'; }, Gc, 'intended reason, propagated to feedback');
    task('o8-clues', 1, t => { t.fields['Wrong-pair feedback'] = { text: '', sub: [
      { key: '"Is there unseen mass in galaxies?"', text: "Star speeds far from a galaxy's center measure how much mass pulls on them." },
      { key: '"How has the expansion changed over time?"', text: "The cosmic ruler's apparent size at different distances tracks the expansion history." },
      { key: '"Did the Big Bang make helium?"', text: "Pristine gas still holds the early universe's helium share." },
      { key: '"What is dark matter made of?"', text: 'Only a direct detection, like an underground detector search, could reveal the particle itself.' }] }; }, Gc, 'each incorrect pair gets its own feedback');
    task('o8-clues', 4, t => { opt(t, "Some kinds of WIMP are ruled out, and dark matter's gravity is still measured", "Some WIMP masses and interaction strengths are ruled out; dark matter's gravity is still measured"); }, Gc, 'null result constrains particular masses/interactions');
    limits('o8-clues', a => a.push("The ruler's absolute calibration depends on model assumptions.", 'Gravity and lensing measure how mass is spread out; they do not identify a dark-matter particle.'), Gc, 'calibration assumptions; indirect evidence');

    // ======================= 13.4 H: remaining bounded wording corrections =======================
    const H = '13.4 H';
    // O1-L2 rocky planets
    task('o1-rocky', 2, t => { opt(t, 'No solid surface at all', 'No solid surface at all', "It's made of rock and metal, not mostly gas like the giant planets. The thick carbon dioxide is the clue: it traps heat."); }, H, 'no promise of a solid surface for every rocky planet');
    limits('o1-rocky', a => a.push('Rocky planets are made of rock and metal. A very hot one could even have a molten surface.'), H, 'hot worlds may be molten');
    // O1-L4 satellites and jumps
    check('o1-gravity', 'x-o1l4-c', c => { c.q = 'Which of these is a natural satellite of Earth?'; }, H, 'natural satellite of Earth');
    slide('o1-gravity', 6, 'With the same jump, you would rise about six times higher there, if you weren\'t wearing a heavy spacesuit.', 'Jumping up at the same speed, you would rise about six times higher there, if you weren\'t wearing a heavy spacesuit.', H, 'equal initial vertical speed');
    // O1-L5 seasons
    slide('o1-spin', 2, 'One day, from noon to noon, takes 24 hours.', 'An average solar day, from noon to noon, takes 24 hours.', H, 'average solar day');
    slide('o1-spin', 4, 'That tilt, not our distance from the Sun, causes the seasons.', "That tilt, not our distance from the Sun, is the main cause of Earth's seasons.", H, 'main cause of Earth\'s seasons');
    slide('o1-spin', 5, 'Slide the tilt to zero, and the seasons disappear.', 'Slide the tilt to zero, and the seasons almost disappear.', H, 'zero-tilt lab on a nearly circular orbit');
    task('o1-spin', 1, t => { t.prompt = "Before you move the slider: Earth's orbit is nearly circular. What happens to the seasons if Earth's tilt is zero?";
      opt(t, 'Nothing changes at all', 'Nothing changes at all', "The tilt is the main cause of Earth's seasons, so removing it almost removes them."); }, H, 'state the nearly circular orbit');
    check('o1-spin', 'x-o1l5-c', c => { c.q = 'A planet on a nearly circular orbit, like Earth\'s, has no axis tilt at all. What are its seasons like?'; c.ex = 'On a nearly circular orbit, tilt is what makes seasons. With no tilt, sunlight stays nearly the same all year.'; }, H, 'eccentric orbits can make seasons without tilt');
    limits('o1-spin', a => a.push("Earth's orbit is nearly circular. A planet on a very stretched orbit could have seasons from its changing distance, even with no tilt."), H, 'eccentric orbits');
    // O1-L6 Moon phases
    slide('o1-moon', 4, 'Normally, about half of it is lit by the Sun.', 'Outside a lunar eclipse, about half the Moon is sunlit.', H, 'GPT wording');
    task('o1-moon', 1, t => { t.prompt = "Move the Moon toward the Sun's direction, as seen from Earth. Which phase do you predict we see?";
      t.fields.Controls = "Moon position: toward the Sun's direction / quarter / opposite the Sun."; t.fields['Required change'] = '"toward the Sun\'s direction".'; }, H, 'new Moon is near the Sun\'s direction; no perfect alignment');
    check('o1-moon', 'x-o1l6-b', c => { c.q = 'Outside a lunar eclipse, about half the Moon is sunlit. Why do we see phases?'; }, H, 'GPT wording');
    // O1-L7 meteors and comets
    slide('o1-small', 6, "It's a meteor, a space rock burning up as it rushes through our air.", "It's a meteor: the streak of light from a space rock rushing into our air so fast that it heats up and glows.", H, 'no oxygen combustion as the cause');
    slide('o1-small', 5, 'forms glowing tails that point away from the Sun: a straight gas tail and often a curved dust tail.', 'forms glowing tails that generally point away from the Sun: a straighter gas tail and often a curved dust tail.', H, 'tails generally extend away from the Sun');
    // O2-L3 stellar temperature units
    task('o2-color', 1, t => { t.prompt = 'Before you move the slider: what color will a star at 25,000 °C look?'; t.fields['Required change'] = 'set the temperature to 25,000 °C or more.';
      opt(t, 'Red', 'Red', 'Red stars are the coolest, around 3,000 °C.'); opt(t, 'Yellow', 'Yellow', 'Yellow-white stars like the Sun are about 5,500 °C.');
      t.fields['On success'] = 'Measured: at 25,000 °C the star glows blue-white. The hotter the star, the bluer it looks.'; }, H, 'label the slider\'s Celsius units explicitly');
    // O2-L7 zodiac
    check('o2-sky', 'x-o2l7-b', c => { c.fb['12'] = 'Twelve is the number of traditional zodiac signs. The Sun’s yearly path crosses 13 official constellations, including Ophiuchus, and the whole sky has 88.'; }, H, '12 signs vs 13 constellations');
    // O3-L1 and O7-L7 brightness
    check('o3-waves', 'x-o3l1-b', c => { c.fb['It depends only on how bright the light is'] = "Brightness depends on how many photons arrive and how much energy each carries. One photon's energy depends on its wavelength."; }, H, 'brightness is not just a photon count');
    task('o7-energy', 4, t => { opt(t, 'Whichever source is brighter', 'Whichever source is brighter', 'Brightness depends on how many photons arrive and on the energy each carries. One photon’s energy depends only on its frequency.'); }, H, 'brightness is not just a photon count');
    // O3-L4 spectrum
    slide('o3-spectra', 6, "Wien's law says hotter objects glow brightest at shorter, bluer wavelengths.", "Wien's law says hotter objects give off the most light per unit of wavelength at shorter, bluer wavelengths.", H, 'peak per unit wavelength');
    task('o3-spectra', 1, t => { t.prompt = 'Before you move the slider: if a star gets hotter, where will the peak of its light, per unit of wavelength, move?'; opt(t, 'Toward blue', 'Toward shorter, bluer wavelengths'); }, H, 'peak per unit wavelength, not a single color');
    check('o3-spectra', 'x-o3l4-c', c => { c.fb["Shadows cast by the star's planets"] = "In this star's spectrum, the dark lines come from gas in the star's outer layers absorbing light, not from planets' shadows."; }, H, 'narrow "planets cannot make lines" to the illustrated spectrum');
    // O5-L3 spiral pattern
    task('o5-starmaking', 3, t => { opt(t, 'The arm moves while the stars stay still', 'The arm moves while the stars stay still', 'Both move. In this model, the stars go around faster than the arm pattern, so they pass through it.'); }, H, 'different angular rates in the illustrated model');
    limits('o5-starmaking', a => a.push('Real spiral arms vary: in some places stars and the pattern move together, and not every spiral works this way.'), H, 'corotation and other spiral structures exist');
    // O5-L5 quasar size
    task('o5-centers', 4, t => { t.fields['On success'] = 'Right. Its brightness changes in days, so in a simple model the glowing region can be no more than a few light-days across: tiny for something brighter than a galaxy. Redshift and beamed jets can change this estimate.'; }, H, 'variability gives an upper bound');
    // O6-L2 early universe
    slide('o6-early', 3, 'About one second after the Big Bang, they stopped interacting and have streamed freely ever since.', 'About one second after the Big Bang, their interactions became rare, and they have streamed almost freely ever since.', H, 'decoupling: rare, not impossible');
    slide('o6-early', 4, 'In the first few minutes, protons and neutrons fused into the first nuclei: mostly hydrogen and helium, with a tiny bit of lithium.', 'In the first few minutes, some protons and neutrons fused into helium nuclei, with a tiny bit of lithium. Most protons stayed single, as hydrogen nuclei.', H, 'surviving hydrogen nuclei are protons');
    slide('o6-early', 7, 'made only of hydrogen and helium.', 'made almost entirely of hydrogen and helium, with only traces of other light elements.', H, 'traces of other primordial elements');
    task('o6-early', 1, t => { t.prompt = 'Put these events in order: neutrinos stream almost freely; first nuclei form; atoms form and light travels freely; first stars shine.'; }, H, 'decoupling: rare, not impossible');
    // O6-L3 CMB map
    slide('o6-cmb', 4, 'Satellites have mapped it in detail. It is almost perfectly smooth:', "Satellites have mapped it in detail. After removing the effect of our own motion and the glow of our galaxy, it is almost perfectly smooth:", H, 'cleaned map, dipole and foregrounds removed');
    task('o6-cmb', 1, t => { t.prompt = 'Before you turn up the contrast, what does the cleaned background map look like?'; }, H, 'cleaned map, not the raw sky');
    task('o6-cmb', 5, t => { t.items.find(x => /1 part in 100,000/.test(x.t)).t = 'On the cleaned map, its spots differ by about 1 part in 100,000'; }, H, 'cleaned map');
    limits('o6-cmb', a => a.push('The map is cleaned: the large effect of our motion (the dipole) and the glow of our galaxy are removed.'), H, 'cleaned map');
    // O6-L5 Hubble tension
    slide('o6-redshift', 4, 'Methods based on the early universe give about 67. Methods using nearby Cepheids and supernovas give about 73.', "In 2018, the Planck team's early-universe method gave about 67. In 2022, the SH0ES team, using nearby Cepheids and supernovas, gave about 73.", H, 'date and attribute the estimates');
    slide('o6-redshift', 4, 'chart: two values with error bars: 67.4 ± 0.5 (early-universe method) and 73.0 ± 1.0 (Cepheid + supernova).', 'chart: two values with error bars: 67.4 ± 0.5 (Planck 2018, early-universe method) and 73.0 ± 1.0 (SH0ES 2022, Cepheid + supernova).', H, 'date and attribute', 'desc');
    slide('o6-redshift', 5, "Both sides have checked their work carefully, and Webb's measurements agree with the earlier Cepheid results.", 'Both sides have checked their work carefully. Some Webb studies agree with the earlier Cepheid results, while other analyses find values in between.', H, 'not every Webb analysis gives one value');
    check('o6-redshift', 'x-o6l5-c', c => { c.ex = 'In recent studies, early-universe methods gave about 67 and nearby-galaxy methods about 73. The cause is still unknown.'; }, H, 'dated estimates');
    task('o6-redshift', 4, t => { t.fields['On success'] = "Right. Light from beyond today's edge hasn't reached us yet. Some of it may arrive later, but some never will: observable now isn't the same as ever observable."; }, H, '"observable now" vs "ever observable"');
    limits('o6-redshift', a => a.push("A nearby galaxy's own motion adds to its shift; the expansion redshift is separate from that motion."), H, 'peculiar velocities');
    // O6-L6 acceleration and ordinary matter
    slide('o6-budget', 2, 'They looked dimmer than expected, meaning farther away: the universe\'s expansion is speeding up.', 'At the same redshift, they looked dimmer than models without a speed-up predicted, meaning farther away: the universe\'s expansion is speeding up.', H, 'same redshift, against stated models');
    slide('o6-budget', 5, 'Ordinary matter means everything made of atoms: stars, planets, gas and you.', 'Ordinary matter means atoms and their parts, including hot, electrically charged gas called plasma: stars, planets, gas and you.', H, 'ordinary matter includes plasma');
    slide('o6-budget', 6, 'Galaxies will drift apart, stars will burn out, and it will slowly grow cold and dark.', 'Distant galaxies will drift apart while gravity keeps bound systems like our galaxy together. Stars will burn out, and it will slowly grow cold and dark.', H, 'bound systems are not separated');
    task('o6-budget', 3, t => { t.prompt = 'Two supernovas have the same true brightness. Compare them with a no-speed-up model at the same redshift. If the expansion is speeding up, will the far one look brighter or dimmer than that model predicts?'; }, H, 'same redshift');
    // O7-L5 temperature sorting
    task('o7-scales', 5, t => { const it = t.items.find(x => x.t === 'Weather report in Phoenix'); it.t = 'A weather report from a Celsius thermometer';
      t.fields['Wrong-placement feedback'].sub.find(s => s.key === 'Celsius item').text = 'This weather report comes from a Celsius thermometer, so it is given in °C.'; }, H, 'explicitly Celsius-labeled weather report');
    // O8-L1 stellar thermostat and class bins
    slide('o8-balance', 2, 'Hot gas pressure pushes outward.', 'Pressure that rises toward the hot center pushes outward on each layer.', H, 'a pressure gradient supports the layers');
    slide('o8-balance', 3, 'If fusion slows, pressure drops and gravity squeezes the core.', 'In a stable star with hydrogen fuel left in its core, if fusion slows a little, pressure drops and gravity squeezes the core.', H, 'stable core-hydrogen-burning star, small change');
    slide('o8-balance', 3, 'Squeezing heats it, fusion speeds up, and balance returns.', "Squeezing heats it, fusion speeds up, and balance returns. This can't restart fuel that has run out.", H, 'cannot restart exhausted fuel');
    task('o8-balance', 1, t => { t.prompt = 'A stable star with plenty of hydrogen left in its core has its fusion slow down a little. What happens next?'; }, H, 'stable star with available fuel, small perturbation');
    check('o8-balance', 'x-o8l1-a', c => { c.q = "A stable star with hydrogen fuel left in its core has its fusion briefly slow a little. What keeps the star from collapsing?"; c.ex = 'Squeezing heats the core, the hotter core fuses faster, and pressure rises until balance returns. This works only while fuel is left.'; }, H, 'stable star with available fuel');
    check('o8-balance', 'x-o8l1-b', c => { c.ex = 'The classes run from hottest (O) to coolest (M). B stars are roughly 10,000–30,000 K, and K stars roughly 3,700–5,200 K.'; }, H, 'rounded ranges');
    { const lab = L('o8-balance').labs[0], m = (lab.extra || []).find(e => e.label === 'Model');
      if (!m) fail('o8-balance', 'Model block not found'); else { const before = JSON.stringify(m);
        m.bins = [['O', 30000, null], ['B', 10000, 30000], ['A', 7500, 10000], ['F', 6000, 7500], ['G', 5200, 6000], ['K', 3700, 5200], ['M', 2400, 3700]];
        m.binsNote = 'Rounded ranges. For calculations each class includes its lower bound and excludes its upper bound, so the bins do not overlap. The boundaries are approximate, not exact.';
        rec('o8-balance', 'lab model', before, JSON.stringify(m), H, 'non-overlapping computational bins; boundaries not exact'); } }
    task('o8-balance', 2, t => { t.fields.Feedback = 'names the first misplaced card, for example "K comes after G: K stars are cooler, roughly 3,700–5,200 K."'; }, H, 'rounded ranges');
    // O8-L5 exoplanets
    task('o8-exoplanets', 1, t => { t.prompt = "Double the planet's mass, keeping its orbit the same. The planet is still far lighter than its star. What happens to the star's wobble speed?";
      t.fields['On success'] = 'Measured: the wobble speed doubled. Because we usually don’t know how the orbit is tilted, the wobble gives the planet’s minimum mass.'; }, H, 'planet mass small vs star; minimum mass');
    slide('o8-exoplanets', 3, 'A heavier planet makes a bigger wobble, and the pattern repeats once per orbit.', "A heavier planet makes a bigger wobble, and the pattern repeats once per orbit. Since the orbit's tilt is usually unknown, this gives the planet's minimum mass.", H, 'unknown inclination: minimum mass');
    slide('o8-exoplanets', 5, 'At those colors, the planet blocks a bit more light, so it looks slightly bigger.', 'Astronomers compare the starlight during the transit with the starlight outside it. At those colors, the planet blocks a bit more light, so it looks slightly bigger.', H, 'in-transit vs out-of-transit');
    check('o8-exoplanets', 'x-o8l5-a', c => { c.q = "A quiet star's spectral lines shift toward blue, then red, then blue again, every 10 days, and other causes have been checked. What's the best explanation?"; }, H, 'quiet star with alternatives checked');
    limits('o8-exoplanets', a => a.push('One spectral feature alone is not proof of a particular gas or of life; astronomers look for several matching features.', "The wobble's size grows with the planet's mass when the planet is much lighter than its star; an unknown tilt means it gives a minimum mass."), H, 'one feature is not proof; minimum mass');

    // ======================= build: Part 2.1 sentence length =======================
    // Part 4's own O3-L6 correction makes a 200-character sentence; Part 2.1 requires every caption sentence to be under 200.
    slide('o3-scopes', 6, 'the Event Horizon Telescope, and made the first image', 'the Event Horizon Telescope. It made the first image', 'build: Part 2.1', 'the corrected sentence was exactly 200 characters; split in two, wording unchanged');

    // ======================= build: Orbit 4 retry links and test-out groups =======================
    // Part 2.2 needs a "Teaches" slide for every check's Review link and A/B test-out groups for every lesson. The packet gives
    // neither for the six existing Orbit 4 lessons, so the build adds them: groups by the Part 4.0 rule (first half rounded up,
    // then the rest) and Teaches slides chosen from each lesson's own slides.
    const O4T = { 'o4-gravity': { 'x-o4l1-a': [3], 'x-o4l1-b': [6], 'x-o4l1-c': [4] }, 'o4-orbits': { 'x-o4l2-a': [2], 'x-o4l2-b': [4], 'x-o4l2-c': [6] },
      'o4-falling': { 'x-o4l3-a': [4], 'x-o4l3-b': [5], 'x-o4l3-c': [3] }, 'o4-tides': { 'x-o4l4-a': [3], 'x-o4l4-b': [5], 'x-o4l4-c': [6] },
      'o4-routes': { 'x-o4l5-a': [3], 'x-o4l5-b': [5], 'x-o4l5-c': [6] }, 'o4-relativity': { 'x-o4l6-a': [2], 'x-o4l6-b': [6], 'x-o4l6-c': [7] } };
    Object.entries(O4T).forEach(([id, m]) => { const x = L(id), h = Math.ceil(x.qs.length / 2);
      x.testout = { A: x.qs.slice(0, h), B: x.qs.slice(h) };
      x.checks.forEach(c => { c.teaches = m[c.id]; c.teachesText = 'slide ' + m[c.id].join(', '); });
      rec(id, 'test-out groups and check Teaches', null, JSON.stringify({ testout: x.testout, teaches: m }), 'build: Part 2.2', 'the packet gives none for Orbit 4'); });

    // ======================= build: lab gaps found while building the labs =======================
    // O6-L6 lab task 1 is "predict, then build" (tap each label, then its value), but the packet lists the cards only in prose
    // and gives no wrong-pair feedback. The build adds the three cards from that prose and one feedback line per card (Part 2.1:
    // every wrong placement has its own feedback). The "Ordinary matter" option feedback follows the corrected slide 5 wording.
    task('o6-budget', 1, t => {
      opt(t, 'Ordinary matter', 'Ordinary matter', 'Ordinary matter, atoms and their parts, is only about 5 percent.');
      t.items = [{ t: 'Dark energy', to: '68%' }, { t: 'Dark matter', to: '27%' }, { t: 'Ordinary matter', to: '5%' }];
      t.fields['Wrong-pair feedback'] = { text: '', sub: [
        { key: 'Dark energy', text: 'Dark energy is the biggest share, about 68 percent.' },
        { key: 'Dark matter', text: 'Dark matter is big, about 27 percent, but not the biggest.' },
        { key: 'Ordinary matter', text: 'Ordinary matter is the smallest share, about 5 percent.' }] };
    }, 'build addition (Part 2.1) + 13.4 H', 'cards from the packet\'s "Then build" prose; one wrong-pair line per card; option feedback matches the corrected slide 5');
    // O5-L5 lab task 3 (sort): the packet gives no feedback for "the galaxy's stars" placed under "no light".
    task('o5-centers', 3, t => {
      const f = t.fields['Wrong-placement feedback']; if (!f || !Array.isArray(f.sub)) return fail('o5-centers', 'no wrong-placement feedback list');
      f.sub.push({ key: "the galaxy's stars", text: "Stars shine by fusion, so the galaxy's stars give off light." });
    }, 'build addition (Part 2.1)', 'every wrong placement needs its own feedback');

    // ======================= mission-bank wording (13.3: smallest clarification, answer identity kept) =======================
    ctx.bankEdits = [
      { id: '1-20', field: 'a', from: 'A space rock burning up in Earth\'s atmosphere', to: 'A space rock heating up and glowing in Earth\'s air', by: H, why: 'no oxygen combustion as the cause; same keyed option' },
      { id: '1-19', field: 'ex', from: 'Meteor: the streak of light as it burns in the air.', to: 'Meteor: the streak of light as it heats up and glows in the air.', by: H, why: 'no oxygen combustion as the cause' },
      { id: '3-29', field: 'q', from: 'According to Wien\'s law, a hotter object glows with a peak color that is...', to: "According to Wien's law, a hotter object's light peaks at a wavelength that is...", by: H, why: 'peak per unit wavelength, not a perceived single color' },
      { id: '8-13', field: 'ex', from: 'Stars shining above this limit tend to blow away their outer layers.', to: 'In a simple model, stars shining above this limit can drive gas off their outer layers.', by: A, why: 'not a universal hard ceiling' },
      { id: '8-0', field: 'ex', from: 'If fusion slows, gravity squeezes the core until it heats up and balance returns.', to: 'In a stable star with fuel left, if fusion slows, gravity squeezes the core until it heats up and balance returns.', by: H, why: 'stable star with available fuel' },
    ];
  },
};
