/* Squish Cosmos 3D world: hands-on experiment benches, one per original v7 lesson (keyed by the lesson's stable id).
   Each bench: physical dials (ctrls) the player turns with USE, a 3D model built with the kit K, a readout (view),
   and goals checked by the TEST button. A failed test gives a hint (never a penalty), so players try again.
   The lesson text itself is NOT here: it stays word for word on the 📘 post (curriculum.js). These are simplified
   teaching models; each readout says so where a number is rounded or not to scale. */
window.SQC_BENCHES = function (K) {
  const { T, PI, TAU } = K;
  const B = {};

  /* =============================== ORBIT 2: STARS =============================== */
  B['o2-shine'] = {
    name: 'Fusion Furnace',
    ctrls: [{ n: 'Process', v: ['Join small nuclei', 'Split a big nucleus'] }, { n: 'Core heat', v: ['5,500 °C', '1 million °C', '15 million °C'] }, { n: 'Star', v: ['the Sun', 'Rigel'] }],
    build(K, g) {
      const core = K.sph(g, .55, 0xffb84d, 0, 0, 0, { em: 0xff7a1a, ei: .2 }), halo = K.glow(g, 0xffb84d, 2.4, .25);
      const nuc = [0, 1, 2, 3].map((i) => K.sph(g, .13, i % 2 ? 0xff7fbf : 0x7de0ff, 0, 0, 0));
      const big = K.sph(g, .3, 0x8fd16b, 0, 0, 0), flash = K.glow(g, 0xffffff, 1.2, 0);
      return { core, halo, nuc, big, flash };
    },
    view(s, R) {
      const fus = s[0] === 0, hot = s[1] === 2, star = s[2];
      R.core.scale.setScalar(star ? 1.45 : 1); R.core.material.color.setHex(star ? 0x9fd0ff : 0xffb84d); R.halo.scale.setScalar(star ? 4.2 : 2.4);
      R.big.visible = !fus; R.nuc.forEach((n) => (n.visible = fus));
      const lum = star ? 'Rigel gives off tens of thousands of times more energy each second than the Sun.' : 'Luminosity: the Sun = 1 Sun (total energy given off each second).';
      if (!fus) return ['Fission: a big uranium nucleus splits into pieces.', 'That is how nuclear power plants work, not how stars shine.'];
      if (!hot) return [`Hydrogen nuclei at ${['5,500 °C', '1 million °C'][s[1]]}: they bounce apart.`, 'Not hot and squeezed enough to fuse. ' + lum];
      return ['Fusion! Hydrogen nuclei join to make helium.', 'A tiny bit of mass becomes a lot of energy: the star shines. ' + lum];
    },
    anim(R, t, Bn) {
      const fus = Bn.st[0] === 0, hot = Bn.st[1] === 2;
      R.nuc.forEach((n, i) => { const a = t * (hot ? 5 : 2) + i * PI / 2, r = hot ? .35 + .3 * Math.abs(Math.sin(t * 3 + i)) : .95; n.position.set(Math.cos(a) * r, Math.sin(a * 1.3) * .3, Math.sin(a) * r); });
      R.flash.material.opacity = fus && hot ? .5 + .5 * Math.sin(t * 9) : 0; R.big.position.x = Math.sin(t * 2) * .05;
      R.halo.material.opacity = fus && hot ? .55 : .2;
    },
    goals: [
      { ask: 'Make the furnace shine the way the Sun\'s core does.', ok: (s) => s[0] === 0 && s[1] === 2, hint: (s) => s[0] !== 0 ? 'Stars join small nuclei together. Splitting is fission.' : 'The nuclei repel each other. Raise the core heat to the Sun\'s core value.', yes: 'Fusion at about 15 million °C: hydrogen becomes helium and mass becomes energy.' },
      { ask: 'Now set the process a nuclear power plant uses.', ok: (s) => s[0] === 1, hint: () => 'Power plants split big atoms apart.', yes: 'Fission splits a big nucleus; fusion joins small ones.' },
      { ask: 'Switch to fusion and pick the star with the far greater luminosity.', ok: (s) => s[0] === 0 && s[1] === 2 && s[2] === 1, hint: (s) => s[2] !== 1 ? 'Luminosity is total energy per second. Which star outshines the Sun tens of thousands of times?' : 'Keep the furnace fusing (join nuclei, core heat 15 million °C).', yes: 'Rigel: tens of thousands of times the Sun\'s luminosity.' }],
    done: 'Stars shine by fusion; luminosity is the energy given off each second.',
  };

  B['o2-distance'] = {
    name: 'Light-Travel Beacon',
    ctrls: [{ n: 'Look at', v: ['the Moon', 'the Sun', 'Proxima Centauri', 'a star 100 light-years away', 'the Andromeda Galaxy'] }],
    build(K, g) {
      const earth = K.sph(g, .3, 0x3d7fd6, 1.7, -.3, 0), src = K.sph(g, .35, 0xffd76a, -1.7, .3, 0, { em: 0xffb84d, ei: .5 });
      const pulse = K.sph(g, .1, 0xffffff, 0, 0, 0, { basic: true }), beam = K.line(g, [[-1.7, .3, 0], [1.7, -.3, 0]], 0xffe6a8, .5);
      const tag = K.label(g, '', 0, 1.25, 0, .3); tag.visible = false;
      return { earth, src, pulse, beam };
    },
    data: [
      ['The Moon', 'about 1.3 light-seconds', 'Its light left 1.3 seconds ago.', 1.3 / 3.15e7, 0xcfc3ff, .25],
      ['The Sun', 'about 8 light-minutes', 'You see the Sun as it was about 8 minutes ago.', 8.3 / 525600, 0xffd76a, .45],
      ['Proxima Centauri', 'about 4.2 light-years', 'The nearest star after the Sun: its light left about 4.2 years ago.', 4.2, 0xff8a5c, .28],
      ['A star 100 light-years away', '100 light-years', 'The light you see tonight left it 100 years ago.', 100, 0xfff1d0, .3],
      ['The Andromeda Galaxy', 'about 2.5 million light-years', 'This light left before humans existed: you see the galaxy as it was then.', 2.5e6, 0xb58cff, .5]],
    view(s, R, Bn) {
      const d = this.data[s[0]]; R.src.material.color.setHex(d[4]); R.src.scale.setScalar(d[5] / .35);
      return [`${d[0]}: ${d[1]} away.`, d[2] + ' A light-year is a distance: how far light goes in a year (about 9.5 trillion km).'];
    },
    anim(R, t, Bn) { const sp = [3, 1.6, .8, .6, .35][Bn.st[0]], f = (t * sp) % 1; R.pulse.position.set(-1.7 + 3.4 * f, .3 - .6 * f, 0); },
    goals: [
      { ask: 'Point the beacon at the nearest star after the Sun.', ok: (s) => s[0] === 2, hint: (s) => s[0] < 2 ? 'The Moon is not a star, and the Sun does not count here. Keep turning.' : 'Nearer than that! The nearest is a little over 4 light-years away.', yes: 'Proxima Centauri, about 4.2 light-years: its light left over 4 years ago.' },
      { ask: 'Find light that left its source about a century ago.', ok: (s) => s[0] === 3, hint: () => 'A light-year is one year of light travel. 100 years of travel means 100 light-years.', yes: 'Looking 100 light-years away is looking 100 years into the past.' },
      { ask: 'Find the light that has been travelling the longest.', ok: (s) => s[0] === 4, hint: () => 'The farther away, the further back in time. Look beyond our own galaxy.', yes: 'Andromeda\'s light set out about 2.5 million years ago.' }],
    done: 'Looking far away is looking back in time.',
  };

  B['o2-color'] = {
    name: 'Star Colour Forge',
    ctrls: [{ n: 'Surface heat', v: ['3,000 °C', '4,500 °C', '5,500 °C', '10,000 °C', '30,000 °C'] }, { n: 'Star type', v: ['main-sequence star', 'giant', 'white dwarf'] }],
    build(K, g) {
      const star = K.sph(g, .55, 0xffffff, -.9, .1, 0, { em: 0xffffff, ei: .35 }), halo = K.glow(g, 0xffffff, 2.2, .45, -.9, .1, 0);
      const hr = K.screen(g, 1.5, 1.5, .95, .1, .05, 300);
      return { star, halo, hr };
    },
    temps: [3273, 4773, 5773, 10273, 30273],
    view(s, R) {
      const T = this.temps[s[0]], c = K.tcol(T), type = s[1];
      R.star.material.color.setHex(c); R.star.material.emissive.setHex(c); R.halo.material.color.setHex(c);
      const size = type === 1 ? 1.5 : type === 2 ? .35 : (.6 + .25 * s[0] / 4); R.star.scale.setScalar(size); R.halo.scale.setScalar(2.2 * size + .6);
      const lum = type === 1 ? .85 : type === 2 ? .12 : .12 + .7 * s[0] / 4, x = .9 - .8 * s[0] / 4;
      R.hr.draw((c2, w, h) => {
        c2.fillStyle = '#120b33'; c2.fillRect(0, 0, w, h); c2.strokeStyle = '#8f80d6'; c2.lineWidth = 3; c2.strokeRect(30, 10, w - 40, h - 45);
        c2.strokeStyle = 'rgba(255,255,255,.35)'; c2.lineWidth = 14; c2.beginPath(); c2.moveTo(40, 30); c2.quadraticCurveTo(w * .5, h * .45, w - 20, h - 50); c2.stroke();
        c2.fillStyle = '#cfc3ff'; c2.font = '700 20px system-ui'; c2.fillText('hot ← temperature → cool', 40, h - 12); c2.save(); c2.translate(22, h - 40); c2.rotate(-PI / 2); c2.fillText('luminosity →', 0, 0); c2.restore();
        c2.fillStyle = K.hex(c); c2.beginPath(); c2.arc(35 + x * (w - 60), 15 + (1 - lum) * (h - 65), 13, 0, TAU); c2.fill(); c2.strokeStyle = '#fff'; c2.lineWidth = 3; c2.stroke();
      });
      const name = ['red', 'orange', 'yellow-white', 'white-blue', 'blue'][s[0]];
      return [`A ${name} ${['main-sequence star', 'giant', 'white dwarf'][type]} at about ${this.ctrls[0].v[s[0]]}.`, 'Colour tells surface heat: red is coolest, blue is hottest. On the H–R diagram, hot is left, luminous is up.'];
    },
    goals: [
      { ask: 'Forge a star like our Sun.', ok: (s) => s[0] === 2 && s[1] === 0, hint: (s) => s[1] !== 0 ? 'The Sun is a middle-aged main-sequence star.' : 'The Sun\'s surface is about 5,500 °C, a yellow-white G-type star.', yes: 'A G-type main-sequence star, about 5,500 °C: the Sun.' },
      { ask: 'Make the hottest kind of star the forge can make.', ok: (s) => s[0] === 4, hint: () => 'Hotter stars glow bluer. Turn the heat all the way up.', yes: 'Blue stars are the hottest, over 30,000 °C.' },
      { ask: 'Put a dot in the top right of the H–R diagram: a cool star with a huge luminosity.', ok: (s) => s[0] <= 1 && s[1] === 1, hint: (s) => s[1] !== 1 ? 'To be very luminous while cool, a star must be enormous.' : 'Top right means cool: make it red or orange.', yes: 'A red giant: cool surface, huge size, very luminous.' }],
    done: 'A star\'s colour is a thermometer, and the H–R diagram sorts stars by heat and power.',
  };

  B['o2-small'] = {
    name: 'Star Lifetime Race',
    ctrls: [{ n: 'Star mass', v: ['0.05 Sun (brown dwarf)', '0.2 Sun (red dwarf)', '1 Sun', '20 Suns (blue giant)'] }, { n: 'Partner', v: ['single star', 'binary pair'] }],
    build(K, g) {
      const a = K.sph(g, .4, 0xffd76a, 0, .2, 0, { em: 0xffd76a, ei: .3 }), b = K.sph(g, .3, 0xff9a5c, 0, .2, 0, { em: 0xff9a5c, ei: .3 });
      const com = K.cyl(g, .05, .05, .9, 0xffffff, 0, .2, 0, { basic: true });
      const tankBg = K.box(g, 2.6, .18, .1, 0x2a1f66, 0, -1.1, .9), tank = K.box(g, 2.5, .12, .12, 0x45d6a6, 0, -1.1, .92);
      return { a, b, com, tank };
    },
    stars: [[0.05, 0x8a3b2a, .25, 'never fuses hydrogen steadily: a failed star, still glowing a little from its formation.'], [.2, 0xff6a3a, .35, 'sips its fuel slowly: it can shine for trillions of years. Red dwarfs are about 3 of every 4 stars.'], [1, 0xffd76a, .45, 'shines for about 10 billion years.'], [20, 0x9fd0ff, .75, 'burns through its fuel in just a few million years.']],
    view(s, R) {
      const S = this.stars[s[0]]; R.a.material.color.setHex(S[1]); R.a.material.emissive.setHex(S[1]); R.a.scale.setScalar(S[2] / .4);
      R.b.visible = R.com.visible = s[1] === 1; R.tank.scale.x = [1, 1, .45, .06][s[0]]; R.tank.material.color.setHex(s[0] === 0 ? 0x666688 : 0x45d6a6);
      return [`A ${this.ctrls[0].v[s[0]]} star ${s[1] ? 'with a partner' : 'on its own'}.`, `It ${S[3]}${s[1] ? ' The pair circles a shared center of mass (the white post).' : ''}`];
    },
    anim(R, t, Bn) {
      if (Bn.st[1] === 1) { const m1 = this.stars[Bn.st[0]][0], m2 = .6, r = 1.1, a = t * .9; const x1 = -r * m2 / (m1 + m2), x2 = r * m1 / (m1 + m2); R.a.position.set(Math.cos(a) * x1, .2, Math.sin(a) * x1); R.b.position.set(Math.cos(a) * x2, .2, Math.sin(a) * x2); }
      else R.a.position.set(0, .2, 0);
    },
    goals: [
      { ask: 'Pick the star that will shine the longest.', ok: (s) => s[0] === 1, hint: (s) => s[0] === 0 ? 'A brown dwarf never really gets going. Choose a real star.' : 'Bigger stars burn faster. Go smaller.', yes: 'Red dwarfs sip fuel and can last trillions of years.' },
      { ask: 'Now make a failed star.', ok: (s) => s[0] === 0, hint: () => 'A failed star never gets enough mass to keep hydrogen fusion going.', yes: 'A brown dwarf: more massive than a planet, too light to be a true star.' },
      { ask: 'Make two real stars circling a shared balance point.', ok: (s) => s[1] === 1 && s[0] > 0, hint: (s) => s[1] !== 1 ? 'Give the star a partner.' : 'A brown dwarf is not a real star. Pick a star that fuses hydrogen.', yes: 'A binary star: both circle the center of mass, the heavier one closer to it.' }],
    done: 'Small stars live long, big stars live fast, and many stars come in pairs.',
  };

  B['o2-death'] = {
    name: 'Star Ending Chamber',
    ctrls: [{ n: 'Star mass', v: ['1 Sun', '15 Suns', '40 Suns'] }, { n: 'Leftover core', v: ['not spinning', 'spinning fast'] }],
    build(K, g) {
      const shell = K.sph(g, 1.1, 0xff8a5c, 0, 0, 0, { basic: true, op: .25 }), core = K.sph(g, .22, 0xffffff, 0, 0, 0, { em: 0xffffff, ei: .6 });
      const beams = K.group(g); K.cone(beams, .12, 1.6, 0xb8f0ff, 0, .95, 0, { basic: true, op: .7 }); K.cone(beams, .12, 1.6, 0xb8f0ff, 0, -.95, 0, { basic: true, op: .7 }).rotation.x = PI;
      const hole = K.sph(g, .3, 0x000000, 0, 0, 0, { basic: true }), disk = K.ring(g, .35, .75, 0xffa94b, 0, 0, 0, { op: .8 }); disk.rotation.x = PI / 2.3;
      return { shell, core, beams, hole, disk };
    },
    view(s, R) {
      const m = s[0], spin = s[1] === 1; R.shell.material.color.setHex([0xb58cff, 0xff8a5c, 0xff5c5c][m]);
      R.core.visible = m < 2; R.core.scale.setScalar(m === 0 ? 1.2 : .6); R.hole.visible = R.disk.visible = m === 2; R.beams.visible = m === 1 && spin;
      if (m === 0) return ['1 Sun: no supernova. It swells, puffs off a planetary nebula and leaves a white dwarf.', 'Only stars much more massive than the Sun explode.'];
      if (m === 1) return ['15 Suns: the core collapses and the star explodes as a supernova!', spin ? 'The core is a neutron star spinning fast: its beams sweep space. That is a pulsar.' : 'The core is a neutron star: a teaspoon would weigh about a billion tons.'];
      return ['40 Suns: supernova, and the core is so heavy it collapses into a black hole.', 'Not even light escapes from inside its boundary, the event horizon.'];
    },
    anim(R, t, Bn) { R.beams.rotation.z = .5; R.beams.rotation.y = t * 6; R.shell.scale.setScalar(Bn.st[0] ? 1 + .25 * ((t * .6) % 1) : 1); R.shell.material.opacity = Bn.st[0] ? .35 * (1 - ((t * .6) % 1)) : .25; R.disk.rotation.z = t; },
    goals: [
      { ask: 'Make a star end in a supernova that leaves a neutron star.', ok: (s) => s[0] === 1, hint: (s) => s[0] === 0 ? 'A Sun-like star does not explode. Add mass.' : 'Too heavy: that core became a black hole. Try less mass.', yes: 'Supernova, then a neutron star.' },
      { ask: 'Turn that neutron star into a pulsar.', ok: (s) => s[0] === 1 && s[1] === 1, hint: (s) => s[0] !== 1 ? 'Go back to the neutron star first.' : 'A pulsar spins and sweeps beams across space.', yes: 'A pulsar: a spinning neutron star sweeping beams.' },
      { ask: 'Leave behind a black hole.', ok: (s) => s[0] === 2, hint: () => 'Only the heaviest cores collapse into black holes.', yes: 'The heaviest cores collapse into black holes.' }],
    done: 'Massive stars explode and spread elements like carbon and oxygen into space.',
  };

  B['o2-sky'] = {
    name: 'Night Sky Dome',
    ctrls: [{ n: 'Air above you', v: ['Earth\'s atmosphere', 'space (no air)'] }, { n: 'Hours of watching', v: ['0 h', '3 h', '6 h'] }, { n: 'Spotlight star', v: ['Polaris', 'Sirius', 'a faint star'] }],
    build(K, g) {
      const dome = K.sph(g, 1.5, 0x10173d, 0, -.2, 0, { op: .55 }); dome.material.side = T.BackSide;
      const sky = K.group(g, 0, -.2, 0); const stars = [];
      for (let i = 0; i < 26; i++) { const a = i * 2.39, r = .25 + (i % 7) * .17; stars.push(K.sph(sky, .045, 0xffffff, Math.cos(a) * r, 1.0 - r * .45, Math.sin(a) * r, { basic: true })); }
      const polaris = K.sph(sky, .08, 0xfff4c0, 0, 1.15, 0, { basic: true }), sirius = K.sph(sky, .11, 0xcfe6ff, .95, .5, .3, { basic: true }), faint = K.sph(sky, .035, 0xcccccc, -.7, .6, -.5, { basic: true });
      const spot = K.torus(g, .14, .02, 0xffd76a, 0, 0, 0, { basic: true });
      return { sky, stars, polaris, sirius, faint, spot };
    },
    view(s, R) {
      R.sky.rotation.y = -s[1] * PI / 12; const pick = [R.polaris, R.sirius, R.faint][s[2]];
      const mag = ['about +2.0', 'about −1.5 (the brightest star in the night sky)', 'about +5 (just visible from a dark place)'][s[2]];
      const moved = s[2] === 0 ? 'barely moves: it sits almost above Earth\'s North Pole' : `wheeled ${s[1] * 45}° around Polaris`;
      return [`${['Polaris', 'Sirius', 'A faint star'][s[2]]}: magnitude ${mag}.`, `${s[0] ? 'In space the stars shine steadily.' : 'Moving air bends starlight: the stars twinkle.'} After ${s[1] * 3 ? s[1] * 3 : 0} h it ${moved}. Lower magnitude = brighter.`];
    },
    anim(R, t, Bn) {
      const tw = Bn.st[0] === 0; R.stars.forEach((st, i) => (st.material.opacity = tw ? .55 + .45 * Math.abs(Math.sin(t * (3 + i % 5) + i)) : 1)); R.stars.forEach((st) => (st.material.transparent = tw));
      const pick = [R.polaris, R.sirius, R.faint][Bn.st[2]]; pick.getWorldPosition(R.spot.position); R.spot.parent.worldToLocal(R.spot.position); R.spot.rotation.set(0, 0, 0); R.spot.scale.setScalar(1 + .15 * Math.sin(t * 4));
    },
    goals: [
      { ask: 'Stop the stars twinkling.', ok: (s) => s[0] === 1, hint: () => 'Twinkling comes from moving air. Where is there no air?', yes: 'Above the atmosphere, astronauts see steady stars.' },
      { ask: 'Watch for 6 hours and spotlight the star that stays put.', ok: (s) => s[1] === 2 && s[2] === 0, hint: (s) => s[1] !== 2 ? 'Let the hours run all the way to 6.' : 'Find the star almost directly above Earth\'s North Pole.', yes: 'Polaris barely moves while the other stars wheel around it.' },
      { ask: 'Spotlight the brightest star in the night sky.', ok: (s) => s[2] === 1, hint: () => 'Magnitudes run backwards: the lowest number is the brightest.', yes: 'Sirius, magnitude about −1.5, in Canis Major.' }],
    done: 'Constellations are sky regions; magnitudes run backwards.',
  };

  B['o2-sun'] = {
    name: 'Solar Storm Desk',
    ctrls: [{ n: 'Sun activity', v: ['quiet', 'sunspots', 'solar flare', 'huge storm (like May 2024)'] }, { n: 'Where you watch', v: ['Alaska (65° N)', 'Arizona (33° N)', 'the equator'] }],
    build(K, g) {
      const sun = K.sph(g, .65, 0xffb84d, -1.1, .1, 0, { em: 0xff8a1a, ei: .45 }), spots = [K.sph(g, .1, 0x5a2a10, -.5, .25, .2), K.sph(g, .08, 0x5a2a10, -.55, -.05, .3)];
      const flare = K.cone(g, .12, .7, 0xffffff, -.35, .5, 0, { basic: true, op: .9 }); flare.rotation.z = -1;
      const earth = K.sph(g, .32, 0x3d7fd6, 1.3, 0, 0), auN = K.torus(g, .18, .04, 0x45ff9a, 1.3, .27, 0, { basic: true, op: .9 }), auS = K.torus(g, .18, .04, 0x45ff9a, 1.3, -.27, 0, { basic: true, op: .9 });
      auN.rotation.x = auS.rotation.x = PI / 2; const wide = K.torus(g, .3, .04, 0xff5c9a, 1.3, .14, 0, { basic: true, op: .8 }); wide.rotation.x = PI / 2;
      const wind = [0, 1, 2, 3, 4].map(() => K.sph(g, .04, 0xffe6a8, 0, 0, 0, { basic: true }));
      return { sun, spots, flare, earth, auN, auS, wide, wind };
    },
    view(s, R) {
      const a = s[0], where = s[1]; R.spots.forEach((p) => (p.visible = a >= 1)); R.flare.visible = a >= 2; R.auN.visible = R.auS.visible = a >= 2; R.wide.visible = a === 3; R.wind.forEach((w) => (w.visible = a >= 2));
      const seen = a >= 2 && (where === 0 || (where === 1 && a === 3));
      const st = ['The Sun is quiet today.', 'Sunspots: cooler, darker patches made by tangled magnetic fields.', 'A solar flare: twisted magnetic fields snap and burst.', 'A huge solar storm sends a big blast of charged particles.'][a];
      return [st, a < 2 ? 'No extra particles are heading for Earth.' : `Earth's magnetic field guides the particles toward the poles. From ${this.ctrls[1].v[where]}: ${seen ? 'auroras glow in your sky!' : 'no aurora in your sky tonight.'}`];
    },
    anim(R, t) { R.wind.forEach((w, i) => { const f = (t * .5 + i / 5) % 1; w.position.set(-.4 + 1.5 * f, Math.sin(i * 2) * .25 * (1 - f), 0); }); R.flare.scale.y = 1 + .3 * Math.sin(t * 8); },
    goals: [
      { ask: 'Show the cooler, darker patches on the Sun.', ok: (s) => s[0] === 1, hint: () => 'They come from tangled magnetic fields: sunspots.', yes: 'Sunspots are cooler and darker, but still super hot.' },
      { ask: 'Make auroras glow over Alaska.', ok: (s) => s[0] >= 2 && s[1] === 0, hint: (s) => s[0] < 2 ? 'Auroras need a burst of charged particles from the Sun.' : 'Watch from near the pole, where the field guides the particles.', yes: 'Charged particles hit the upper air near the poles: auroras!' },
      { ask: 'Show auroras as far south as Arizona.', ok: (s) => s[0] === 3 && s[1] === 1, hint: (s) => s[1] !== 1 ? 'Watch from Arizona.' : 'An ordinary flare is not enough that far south. It took a huge storm in May 2024.', yes: 'The May 2024 storm made auroras visible as far south as Arizona and Florida.' }],
    done: 'The Sun\'s magnetic activity reaches Earth as auroras.',
  };

  /* =============================== ORBIT 3: LIGHT =============================== */
  const C = 299792458, NM = [700, 600, 500, 400];
  B['o3-waves'] = {
    name: 'Wave Machine',
    ctrls: [{ n: 'Wavelength', v: ['700 nm', '600 nm', '500 nm', '400 nm'] }],
    build(K, g) { const scr = K.screen(g, 3.6, 1.4, 0, .1, .2, 640); const bulb = K.glow(g, 0xff0000, 1.1, .8, -1.9, .1, .3); return { scr, bulb }; },
    nm: [700, 600, 500, 400],
    view(s, R, Bn) {
      const nm = this.nm[s[0]], f = C / (nm * 1e-9), E = 6.626e-34 * f / 1.602e-19, col = K.wcol(nm); R.bulb.material.color.setHex(col); Bn.data.nm = nm;
      return [`λ = ${nm} nm → f = c ÷ λ ≈ ${(f / 1e14).toFixed(1)} × 10^14 Hz`, `Each photon carries about ${E.toFixed(2)} eV. Shorter waves: higher frequency, more energy per photon. Speed stays c.`];
    },
    anim(R, t, Bn) {
      const nm = Bn.data.nm || 700, col = K.hex(K.wcol(nm)); R.scr.draw((c, w, h) => {
        c.fillStyle = '#0d0828'; c.fillRect(0, 0, w, h); c.strokeStyle = col; c.lineWidth = 6; c.beginPath(); const lam = nm / 700 * 150;
        for (let x = 0; x <= w; x += 4) { const y = h / 2 + Math.sin((x - t * 120) / lam * TAU) * h * .32; x ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
        c.fillStyle = '#fff'; c.font = '700 22px system-ui'; c.fillText(`one wavelength = ${nm} nm (drawn much bigger)`, 12, 26);
      });
    },
    goals: [
      { ask: 'Make the visible light with the most energy per photon.', ok: (s) => s[0] === 3, hint: () => 'Energy per photon goes up as the wavelength gets shorter.', yes: 'Violet, 400 nm: the shortest waves here carry the most energy.' },
      { ask: 'Make the wave with the lowest frequency.', ok: (s) => s[0] === 0, hint: () => 'c = λ × f: with c fixed, a longer wave means fewer crests pass each second.', yes: 'Red, 700 nm: the longest wave has the lowest frequency.' },
      { ask: 'Set a frequency of about 6.0 × 10^14 Hz.', ok: (s) => s[0] === 2, hint: (s) => `Use f = c ÷ λ = 3 × 10^8 ÷ λ. Now you have ${(C / (NM[s[0]] * 1e-9) / 1e14).toFixed(1)} × 10^14 Hz.`, yes: '3 × 10^8 ÷ (500 × 10^−9) = 6.0 × 10^14 Hz: green light.' }],
    done: 'c = λ × f; shorter waves carry more energy per photon.',
  };

  const BANDS = ['radio', 'microwave', 'infrared', 'visible', 'ultraviolet', 'X-ray', 'gamma ray'];
  const BCOL = [0xff9a5c, 0xffc05a, 0xff6a6a, 0xffffff, 0xb58cff, 0x7de0ff, 0x45d6a6];
  B['o3-spectrum'] = {
    name: 'Spectrum Sorter',
    ctrls: [{ n: 'Pick a band', label: (Bn) => `Pick a band (holding: ${BANDS[Bn.data.hold]})`, act: (Bn) => { Bn.data.hold = (Bn.data.hold + 1) % 7; } },
      { n: 'Place it', label: (Bn) => `Place "${BANDS[Bn.data.hold]}" in slot ${Bn.data.row.length + 1}`, act: (Bn) => { if (Bn.data.row.length < 7 && !Bn.data.row.includes(Bn.data.hold)) Bn.data.row.push(Bn.data.hold); else if (Bn.data.row.includes(Bn.data.hold)) Bn.msg = '✗ That band is already in the row.'; } },
      { n: 'Undo', label: () => 'Undo the last card', act: (Bn) => { Bn.data.row.pop(); } },
      { n: 'Bell jar', v: ['full of air', 'air pumped out'] }],
    init(Bn) { Bn.data.hold = 0; Bn.data.row = []; },
    // test helper: lays the cards out through the same controls a player uses
    solve(Bn, press) { if (Bn.goal !== 0) return false; while (Bn.data.row.length) press(2); for (let b = 0; b < 7; b++) { while (Bn.data.hold !== b) press(0); press(1); } return true; },
    build(K, g) {
      const cards = BANDS.map((b, i) => { const c = K.box(g, .42, .55, .06, BCOL[i], -1.65 + i * .55, .55, .4); c.visible = false; return c; });
      const jar = K.cyl(g, .45, .45, .9, 0xbadfff, 1.3, -.7, .2, { op: .25 }), bell = K.sph(g, .14, 0xffd76a, 1.15, -.75, .2), lamp = K.glow(g, 0xffffff, .5, .9, 1.45, -.75, .2);
      const waves = K.torus(g, .25, .02, 0xffffff, 1.15, -.75, .2, { basic: true, op: .7 });
      return { cards, jar, bell, lamp, waves };
    },
    view(s, R, Bn) {
      const row = Bn.data.row; R.cards.forEach((c, i) => (c.visible = false)); row.forEach((b, i) => { const c = R.cards[b]; c.visible = true; c.position.x = -1.65 + i * .55; });
      const vac = s[3] === 1;
      return [`Row (longest → shortest wavelength): ${row.length ? row.map((b) => BANDS[b]).join(' · ') : 'empty'}`, `Bell jar ${vac ? 'pumped out: the bell rings silently, but the lamp\'s light still shines through.' : 'full of air: you hear the bell and see the lamp.'}`];
    },
    anim(R, t, Bn) { const vac = Bn.st[3] === 1; R.waves.visible = !vac; R.waves.scale.setScalar(1 + (t * 2 % 1) * 1.5); R.waves.material.opacity = .7 * (1 - (t * 2 % 1)); },
    goals: [
      { ask: 'Lay out all 7 bands from the longest wavelength to the shortest.', ok: (s, Bn) => Bn.data.row.join() === '0,1,2,3,4,5,6', hint: (s, Bn) => { const r = Bn.data.row, k = r.findIndex((b, i) => b !== i); return r.length < 7 && k < 0 ? `So far so good (${r.length} of 7). Keep placing.` : `Card ${k + 1} is out of order. Radio waves are the longest; gamma rays the shortest. Use Undo.`; }, yes: 'Radio, microwave, infrared, visible, ultraviolet, X-ray, gamma: one family of light.' },
      { ask: 'Pump the air out of the bell jar. What still gets through?', ok: (s) => s[3] === 1, hint: () => 'Turn the Bell jar dial to pump out the air.', yes: 'Sound needs a material to travel through; light crosses a vacuum.' }],
    done: 'Light from radio to gamma rays crosses empty space; sound cannot.',
  };

  B['o3-invisible'] = {
    name: 'Invisible Light Camera',
    ctrls: [{ n: 'Camera sees', v: ['visible', 'infrared', 'ultraviolet', 'X-ray', 'microwave'] }, { n: 'Camera is', v: ['on the ground', 'in space'] }],
    build(K, g) {
      const pet = K.sph(g, .3, 0xff7fbf, -1.2, -.4, .3), sun = K.sph(g, .3, 0xffd76a, 0, .5, 0, { em: 0xffd76a, ei: .4 }), bh = K.sph(g, .15, 0x000000, 1.2, .2, 0, { basic: true }), disk = K.ring(g, .2, .5, 0xffa94b, 1.2, .2, 0, { op: .8 }); disk.rotation.x = 1.2;
      const bg = K.sph(g, 1.9, 0x445599, 0, 0, 0, { basic: true, op: 0 }); bg.material.side = T.BackSide;
      const tint = K.box(g, 3.8, .08, .9, 0x000000, 0, -1.2, 0, { basic: true, op: .5 });
      return { pet, sun, bh, disk, bg };
    },
    view(s, R) {
      const f = s[0], space = s[1] === 1, xblock = f === 3 && !space;
      R.pet.material.emissive.setHex(f === 1 ? 0xff5a20 : 0); R.pet.material.emissiveIntensity = f === 1 ? .9 : 0;
      R.sun.material.emissiveIntensity = f === 2 ? 1.2 : .4; R.disk.material.opacity = f === 3 && space ? 1 : .15; R.disk.material.color.setHex(f === 3 ? 0x7de0ff : 0xffa94b);
      R.bg.material.opacity = f === 4 ? .35 : 0;
      const what = ['Ordinary visible light: the pet, the Sun and a dark spot.', 'Infrared: warm things glow. Your pet shines with its own warmth!', 'Ultraviolet: the Sun blazes. UV carries more energy than visible light and causes sunburn.', xblock ? 'X-ray: nothing! Earth\'s atmosphere blocks X-rays.' : 'X-ray: super-hot gas swirling around the black hole blazes.', 'Microwave: a faint glow from every direction: the cosmic microwave background.'][f];
      return [what, `Camera ${space ? 'in space, above the atmosphere' : 'on the ground'}.`];
    },
    goals: [
      { ask: 'See your pet glow with its own warmth.', ok: (s) => s[0] === 1, hint: () => 'Warm things glow in light just longer than red.', yes: 'Infrared: we feel it as warmth.' },
      { ask: 'See the hot gas around the black hole.', ok: (s) => s[0] === 3 && s[1] === 1, hint: (s) => s[0] !== 3 ? 'Super-hot gas glows brightly in X-rays.' : 'The atmosphere blocks X-rays. Where must an X-ray telescope work?', yes: 'X-ray telescopes have to work from space.' },
      { ask: 'Find the faint glow that comes from every direction.', ok: (s) => s[0] === 4, hint: () => 'Leftover light from the early universe, stretched into microwaves.', yes: 'The cosmic microwave background.' }],
    done: 'Each kind of invisible light reveals something different.',
  };

  const LINES = { hydrogen: [656, 486, 434, 410], helium: [447, 471, 492, 502, 588, 668], sodium: [589, 590] };
  const EL = ['no gas', 'hydrogen', 'helium', 'sodium'];
  B['o3-spectra'] = {
    name: 'Spectroscope',
    ctrls: [{ n: 'Cool gas in front', v: EL }, { n: 'Star surface', v: ['3,000 K', '6,000 K', '20,000 K'] }],
    build(K, g) { const mine = K.screen(g, 3.6, .55, 0, .45, .3, 720), myst = K.screen(g, 3.6, .55, 0, -.35, .3, 720), prism = K.cone(g, .3, .5, 0xbadfff, -2.05, .45, .3, { op: .6 }); K.label(g, 'your star', -1.5, .85, .3, .22); K.label(g, 'mystery star', -1.4, .05, .3, .22); return { mine, myst }; },
    strip(scr, lines, T, t) {
      scr.draw((c, w, h) => {
        for (let x = 0; x < w; x++) { const nm = 380 + 370 * x / w, peak = 2.898e6 / T, I = Math.exp(-Math.pow((nm - peak) / 260, 2)) * .7 + .3; const col = K.wcol(nm); c.fillStyle = `rgb(${(col >> 16) * I | 0},${((col >> 8) & 255) * I | 0},${(col & 255) * I | 0})`; c.fillRect(x, 0, 1, h); }
        c.fillStyle = '#000'; for (const nm of lines) c.fillRect((nm - 380) / 370 * w - 2, 0, 5, h);
      });
    },
    view(s, R) {
      const T = [3000, 6000, 20000][s[1]], el = EL[s[0]]; this.strip(R.mine, el === 'no gas' ? [] : LINES[el], T); this.strip(R.myst, LINES.hydrogen, 9000);
      const peak = Math.round(2.898e6 / T);
      return [`${el === 'no gas' ? 'No gas: a smooth rainbow.' : `Cool ${el} soaks up its own colours: dark absorption lines.`}`, `Wien's law: a ${T.toLocaleString('en-US')} K star's light peaks near ${peak.toLocaleString('en-US')} nm${peak > 750 ? ' (infrared)' : peak < 380 ? ' (ultraviolet)' : ''}. Hotter peaks bluer.`];
    },
    goals: [
      { ask: 'Match the mystery star\'s dark lines: which gas is it?', ok: (s) => s[0] === 1, hint: (s) => s[0] === 0 ? 'Put a gas in front and compare the dark gaps.' : `${EL[s[0]]}'s lines don't match. Each element has its own fingerprint.`, yes: 'Same lines, same element: the mystery star has hydrogen.' },
      { ask: 'Find the element first discovered in the Sun\'s light.', ok: (s) => s[0] === 2, hint: () => 'It was found in sunlight in 1868, named after Helios, the Sun.', yes: 'Helium: seen in the Sun decades before it was found on Earth.' },
      { ask: 'Make the star whose light peaks at the bluest (shortest) wavelength.', ok: (s) => s[1] === 2, hint: () => 'Wien\'s law: hotter objects peak at shorter wavelengths.', yes: 'The 20,000 K star peaks in the ultraviolet: hottest = bluest.' }],
    done: 'Spectra reveal what stars are made of and how hot they are.',
  };

  B['o3-doppler'] = {
    name: 'Doppler Track',
    ctrls: [{ n: 'Source', v: ['ambulance siren (sound)', 'galaxy (light)'] }, { n: 'Motion', v: ['coming toward you', 'standing still', 'moving away'], start: 1 }, { n: 'Speed', v: ['slow', 'fast'] }],
    build(K, g) { const src = K.sph(g, .22, 0xff4d6d, 0, .1, 0, { em: 0xff2040, ei: .4 }), you = K.cyl(g, .12, .15, .5, 0x45d6a6, 1.75, -.1, 0); const rings = [0, 1, 2, 3, 4].map(() => { const r = K.torus(g, 1, .02, 0xffffff, 0, .1, 0, { basic: true, op: .7 }); r.rotation.x = PI / 2; return r; }); const strip = K.screen(g, 2.6, .35, 0, -1.05, .5, 520); return { src, you, rings, strip }; },
    view(s, R, Bn) {
      const light = s[0] === 1, dir = [1, 0, -1][s[1]], v = s[2] ? .5 : .2, shift = -dir * v; Bn.data.v = dir * v;
      R.src.material.color.setHex(light ? 0xb58cff : 0xff4d6d);
      R.strip.draw((c, w, h) => { for (let x = 0; x < w; x++) { const col = K.wcol(380 + 370 * x / w); c.fillStyle = K.hex(col); c.fillRect(x, 0, 1, h); } c.fillStyle = '#000'; const nm = 486 * (1 + shift * .25); c.fillRect((nm - 380) / 370 * w - 2, 0, 5, h); c.fillStyle = 'rgba(255,255,255,.8)'; c.fillRect((486 - 380) / 370 * w - 1, 0, 2, h / 3); });
      if (!light) return [`Siren ${['coming toward you', 'standing still', 'moving away'][s[1]]}${dir ? ' ' + (s[2] ? 'fast' : 'slowly') : ''}.`, dir > 0 ? 'Waves squish in front: you hear a higher pitch.' : dir < 0 ? 'Waves stretch behind: you hear a lower pitch.' : 'Same pitch as the siren itself.'];
      return [`Galaxy ${['coming toward us', 'standing still', 'moving away'][s[1]]}${dir ? ' ' + (s[2] ? 'fast' : 'slowly') : ''}.`, dir > 0 ? 'Light squishes to shorter, bluer waves: blueshift (the dark line moves left).' : dir < 0 ? `Light stretches redder: redshift${s[2] ? ', a big one' : ''} (the dark line moves right).` : 'No shift: the dark line sits at its lab position.'];
    },
    anim(R, t, Bn) { const v = Bn.data.v || 0; R.src.position.x = -.6 + Math.sin(t * .2) * 0; R.rings.forEach((r, i) => { const age = ((t * .8 + i / 5) % 1), rad = .1 + age * 1.4; r.scale.setScalar(rad); r.position.x = R.src.position.x + v * (1 - age) * -2.2 * 1; r.material.opacity = .7 * (1 - age); }); },
    goals: [
      { ask: 'Make the siren sound higher.', ok: (s) => s[0] === 0 && s[1] === 0, hint: (s) => s[0] !== 0 ? 'Switch the source to the siren.' : 'Pitch goes up when the waves are squished: the siren must come toward you.', yes: 'Coming toward you squishes the waves: higher pitch.' },
      { ask: 'Make a galaxy\'s light redshift.', ok: (s) => s[0] === 1 && s[1] === 2, hint: (s) => s[0] !== 1 ? 'Switch the source to the galaxy.' : 'Redshift means the waves stretch: which way must it move?', yes: 'Moving away stretches light toward red.' },
      { ask: 'Make the biggest redshift, like the most distant galaxies.', ok: (s) => s[0] === 1 && s[1] === 2 && s[2] === 1, hint: () => 'More distant galaxies have bigger redshifts: they recede faster.', yes: 'Faster away = bigger redshift: key evidence for the expanding universe.' }],
    done: 'Doppler shifts tell how fast things move toward or away from us.',
  };

  B['o3-scopes'] = {
    name: 'Telescope Workshop',
    ctrls: [{ n: 'Telescope', v: ['mirror (reflector)', 'one radio dish', 'radio dishes linked across Earth'] }, { n: 'Mirror width', v: ['0.1 m', '1 m', '8 m'] }, { n: 'Weather', v: ['clear night', 'cloudy'] }],
    build(K, g) { const tube = K.cyl(g, .25, .3, 1.4, 0xcfc3ff, -.8, 0, 0); tube.rotation.z = .6; const mirror = K.cyl(g, .3, .3, .05, 0xeaf6ff, -1.2, -.55, 0, { em: 0x88aaff, ei: .3 }); const dish = K.sph(g, .6, 0xdddddd, .6, -.2, 0); dish.scale.set(1, .35, 1); const dishes = [0, 1, 2].map((i) => { const d = K.sph(g, .25, 0xdddddd, .3 + i * .5, -.7, .6); d.scale.set(1, .35, 1); return d; }); const cloud = K.sph(g, .7, 0xcccccc, 0, 1.1, 0, { op: .7 }); cloud.scale.set(2, .5, 1); const gal = K.glow(g, 0xb58cff, .6, .6, 0, 1.6, -.5); return { tube, mirror, dish, dishes, cloud, gal }; },
    view(s, R) {
      const t = s[0], D = [.1, 1, 8][s[1]], cloudy = s[2] === 1, optical = t === 0; R.tube.visible = R.mirror.visible = optical; R.mirror.scale.setScalar([.4, .8, 1.6][s[1]]); R.dish.visible = t === 1; R.dishes.forEach((d) => (d.visible = t === 2)); R.cloud.visible = cloudy;
      const gather = (D / .1) ** 2; const sees = optical ? (cloudy ? 'Clouds block the visible light: nothing to see.' : D === 8 ? 'The faint, distant galaxy shows up!' : 'Too little light: the faint galaxy stays hidden.') : 'Radio waves pass right through clouds.';
      R.gal.material.opacity = optical && !cloudy ? (D === 8 ? .9 : D === 1 ? .25 : .05) : t ? .5 : 0;
      return [optical ? `A ${D} m mirror collects ${gather.toLocaleString('en-US')}× the light of a 0.1 m mirror (area grows with width squared).` : t === 1 ? 'A radio dish catches radio waves.' : 'Dishes all over the world linked into one Earth-sized telescope (the Event Horizon Telescope).', sees + (t === 2 ? ' Sharp enough to image the shadow of a black hole (2019).' : '')];
    },
    goals: [
      { ask: 'Reveal the faint, distant galaxy with a mirror telescope.', ok: (s) => s[0] === 0 && s[1] === 2 && s[2] === 0, hint: (s) => s[0] !== 0 ? 'Use the mirror telescope.' : s[2] ? 'Visible light can\'t get through clouds.' : 'Bigger mirrors collect more light: widen the aperture.', yes: 'An 8 m mirror collects 6,400× the light of a 0.1 m one.' },
      { ask: 'Keep observing on a cloudy day.', ok: (s) => s[0] >= 1 && s[2] === 1, hint: (s) => s[2] !== 1 ? 'Make it cloudy first.' : 'Which kind of light passes through clouds?', yes: 'Many radio waves pass through clouds.' },
      { ask: 'Build a telescope sharp enough to image a black hole\'s shadow.', ok: (s) => s[0] === 2, hint: () => 'Link radio dishes across the whole planet.', yes: 'The Event Horizon Telescope, 2019.' }],
    done: 'Bigger apertures see fainter; linked dishes see sharper.',
  };

  B['o3-space'] = {
    name: 'Space Telescope Launcher',
    ctrls: [{ n: 'Telescope is', v: ['on the ground', 'in space'] }, { n: 'Camera', v: ['visible (like Hubble)', 'infrared (like Webb)'] }, { n: 'Target', v: ['a star cluster', 'a dusty star nursery', 'the most distant galaxies'] }],
    build(K, g) { const air = K.box(g, 3.8, .5, 1.2, 0x7aa6ff, 0, -.3, 0, { op: .3 }), scope = K.cyl(g, .18, .18, .7, 0xffd76a, 0, -.9, 0); const gold = [0, 1, 2, 3, 4, 5].map((i) => K.cyl(g, .08, .08, .03, 0xffd76a, Math.cos(i) * .14, -.6, Math.sin(i) * .14, { em: 0xffb84d, ei: .4 })); const target = K.glow(g, 0xffffff, .9, .8, 0, 1.2, 0), dust = K.sph(g, .45, 0x6b4a3a, 0, 1.2, .25, { op: .85 }); return { air, scope, gold, target, dust }; },
    view(s, R) {
      const space = s[0] === 1, ir = s[1] === 1, tg = s[2]; R.scope.position.y = space ? .45 : -.9; R.gold.forEach((m) => { m.visible = ir; m.position.y = space ? .8 : -.55; }); R.dust.visible = tg === 1; R.dust.material.opacity = tg === 1 ? (ir ? .15 : .85) : 0;
      R.target.material.color.setHex(tg === 2 ? 0xff7a5c : 0xffffff); R.target.material.opacity = tg === 2 ? (ir && space ? .9 : .08) : (space ? .95 : .5);
      const img = tg === 0 ? (space ? 'Sharp, steady stars.' : 'Blurry: moving air smears the starlight.') : tg === 1 ? (ir ? 'Infrared slips through the dust: baby stars appear!' : 'Thick dust hides what is inside.') : (ir && space ? 'Faint, very distant galaxies appear: their light was stretched into the infrared.' : 'Nothing: that faint, stretched light needs an infrared camera above the air.');
      return [`${space ? 'Above the atmosphere' : 'Under the atmosphere'}, ${ir ? 'infrared camera (Webb: 6.5 m mirror, 18 gold-coated segments)' : 'visible camera (Hubble, launched 1990)'}.`, img];
    },
    goals: [
      { ask: 'Get a sharp, unblurred picture of the star cluster.', ok: (s) => s[0] === 1 && s[2] === 0, hint: (s) => s[2] !== 0 ? 'Aim at the star cluster.' : 'Earth\'s air blurs starlight. Get above it.', yes: 'Above the atmosphere, nothing blurs the starlight.' },
      { ask: 'See the baby stars hidden inside the dusty nursery.', ok: (s) => s[1] === 1 && s[2] === 1, hint: (s) => s[2] !== 1 ? 'Aim at the dusty star nursery.' : 'Which light passes through dust clouds?', yes: 'Infrared light passes through dust.' },
      { ask: 'Find the most distant galaxies, the way Webb does.', ok: (s) => s[0] === 1 && s[1] === 1 && s[2] === 2, hint: (s) => s[2] !== 2 ? 'Aim at the most distant galaxies.' : s[0] !== 1 ? 'The atmosphere blocks much infrared light. Launch it.' : 'Their light is stretched into the infrared.', yes: 'Webb: infrared, in space, with a gold-coated 6.5 m mirror.' }],
    done: 'Space telescopes escape the blur and the blocking of our air.',
  };

  B['o3-sky'] = {
    name: 'Home Sky Lab',
    ctrls: [{ n: 'Air', v: ['Earth\'s air', 'no air (like the Moon)'] }, { n: 'Town lights', v: ['bright city lights', 'dark-sky lighting'] }, { n: 'Planet passing its star', v: ['no planet', 'Earth-sized planet', 'Jupiter-sized planet'] }],
    build(K, g) { const skyd = K.sph(g, 1.2, 0x4a8fe0, -1.1, .2, 0, { op: .8 }); skyd.material.side = T.BackSide; const glowc = K.glow(g, 0xffb84d, 1.6, .0, -1.1, -.6, 0); const fstars = [0, 1, 2, 3, 4].map((i) => K.sph(g, .035, 0xffffff, -1.5 + i * .2, .9 - (i % 2) * .2, -.3, { basic: true })); const star = K.sph(g, .45, 0xffe6a8, 1.1, .3, 0, { em: 0xffd76a, ei: .5 }), pl = K.sph(g, .08, 0x222222, 1.1, .3, .5); const curve = K.screen(g, 1.6, .55, 1.1, -.8, .3, 400); return { skyd, glowc, fstars, star, pl, curve }; },
    view(s, R, Bn) {
      const air = s[0] === 0, lit = s[1] === 0, p = s[2]; R.skyd.material.color.setHex(air ? 0x4a8fe0 : 0x05050f); R.glowc.material.opacity = lit ? .7 : 0; R.fstars.forEach((f) => (f.visible = !lit)); R.pl.visible = p > 0; R.pl.scale.setScalar(p === 2 ? 2.4 : 1);
      const depth = p === 0 ? 0 : p === 1 ? .0084 : 1.0; Bn.data.depth = depth;
      R.curve.draw((c, w, h) => { c.fillStyle = '#0d0828'; c.fillRect(0, 0, w, h); c.strokeStyle = '#ffd76a'; c.lineWidth = 4; c.beginPath(); for (let x = 0; x < w; x++) { const inT = Math.abs(((x / w) % .5) - .25) < .05; const y = 20 + (inT ? depth * 120 : 0); x ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); c.fillStyle = '#fff'; c.font = '700 20px system-ui'; c.fillText('star brightness over time', 10, h - 10); });
      return [`Daytime sky: ${air ? 'blue, because air scatters blue light most' : 'black: no air to scatter sunlight'}. Night: ${lit ? 'city glow hides the faint stars' : 'dark-sky lighting lets faint stars show'}.`, p ? `Transit: the star dims by about ${depth >= 1 ? '1%' : '0.008%'} each orbit. Bigger planet, deeper dip.` : 'No planet passing: steady starlight.'];
    },
    goals: [
      { ask: 'Make the daytime sky black, the way it looks from the Moon.', ok: (s) => s[0] === 1, hint: () => 'The sky is blue because air scatters blue light. Remove the scatterer.', yes: 'No air, nothing to scatter sunlight: a black sky even in daytime.' },
      { ask: 'Bring back the faint stars over town.', ok: (s) => s[1] === 1, hint: () => 'Light pollution brightens the sky. Change the town\'s lighting.', yes: 'Dark-sky lighting, as in Flagstaff, the first International Dark Sky City.' },
      { ask: 'Find the planet that makes about a 1% dip.', ok: (s) => s[2] === 2, hint: (s) => s[2] === 0 ? 'Put a planet in front of the star.' : 'That dip is tiny. A bigger planet blocks more light.', yes: 'A Jupiter-sized planet blocks about 1% of a Sun-like star.' }],
    done: 'Scattering, light pollution and transits: light here at home.',
  };

  /* ---------- two reusable apparatus: card sorting (into labelled bins) and ordering (into a row) ---------- */
  const CARD_COLS = [0x45d6a6, 0xff7fbf, 0x5aaeff, 0xffd76a, 0xb58cff, 0xff8a5c, 0x7de0ff, 0xcfc3ff];
  function sortBench(o) {
    return Object.assign({
      name: o.name,
      ctrls: [{ n: 'Next card', label: (Bn) => `Next card (now: "${o.cards[Bn.data.k].t}")`, act: (Bn) => { Bn.data.k = (Bn.data.k + 1) % o.cards.length; } },
        { n: 'Label', v: o.bins },
        { n: 'File it', label: (Bn) => `File "${o.cards[Bn.data.k].t}" as ${o.bins[Bn.st[1]]}`, act: (Bn) => { Bn.data.filed[Bn.data.k] = Bn.st[1]; Bn.data.k = (Bn.data.k + 1) % o.cards.length; } }].concat(o.extra || []),
      init(Bn) { Bn.data.k = 0; Bn.data.filed = o.cards.map(() => -1); },
      solve(Bn, press) { if (Bn.goal !== 0) return false; o.cards.forEach((c, i) => { let n = 0; while (Bn.data.k !== i && n++ < 20) press(0); n = 0; while (Bn.st[1] !== c.bin && n++ < 20) press(1); press(2); }); return true; },
      build(K, g) { const bins = o.bins.map((b, i) => { const x = (i - (o.bins.length - 1) / 2) * 1.5; K.box(g, 1.2, .1, .8, CARD_COLS[i], x, -1.0, .3); K.label(g, b, x, -.75, .75, .24); return x; });
        const cards = o.cards.map((c, i) => K.box(g, .3, .42, .05, 0xffffff, 0, 0, 0)); const cur = K.box(g, .6, .8, .06, 0xfff4c0, 0, .7, .2); return { bins, cards, cur, extra: o.build ? o.build(K, g) : null }; },
      view(s, R, Bn) { const per = o.bins.map(() => 0); o.cards.forEach((c, i) => { const f = Bn.data.filed[i], m = R.cards[i]; m.visible = f >= 0; if (f >= 0) { m.position.set(R.bins[f] - .4 + (per[f] % 3) * .4, -.7 + Math.floor(per[f] / 3) * .1, .3); m.material.color.setHex(CARD_COLS[f]); per[f]++; } });
        const left = Bn.data.filed.filter((f) => f < 0).length; const ex = o.view ? o.view(s, R.extra, Bn) : null;
        return ex || [`Card: "${o.cards[Bn.data.k].t}"`, `${o.cards.length - left} of ${o.cards.length} filed. ${o.note || ''}`]; },
      goals: [{ ask: o.ask, ok: (s, Bn) => o.cards.every((c, i) => Bn.data.filed[i] === c.bin), hint: (s, Bn) => { const un = Bn.data.filed.filter((f) => f < 0).length, wrong = o.cards.filter((c, i) => Bn.data.filed[i] >= 0 && Bn.data.filed[i] !== c.bin).length; return un ? `${un} card${un > 1 ? 's' : ''} still to file.` : `${wrong} card${wrong > 1 ? 's are' : ' is'} in the wrong bin. ${o.why || ''}`; }, yes: o.yes }].concat(o.goals || []),
      done: o.done,
    }, o.more || {});
  }
  function orderBench(o) {
    const N = o.items.length;
    return Object.assign({
      name: o.name,
      ctrls: [{ n: 'Pick', label: (Bn) => `Pick a card (holding: "${o.items[Bn.data.hold]}")`, act: (Bn) => { Bn.data.hold = (Bn.data.hold + 1) % N; } },
        { n: 'Place', label: (Bn) => `Place "${o.items[Bn.data.hold]}" in spot ${Bn.data.row.length + 1}`, act: (Bn) => { if (Bn.data.row.includes(Bn.data.hold)) Bn.msg = '✗ That card is already placed.'; else if (Bn.data.row.length < N) Bn.data.row.push(Bn.data.hold); } },
        { n: 'Undo', label: () => 'Undo the last card', act: (Bn) => { Bn.data.row.pop(); } }].concat(o.extra || []),
      init(Bn) { Bn.data.hold = 1 % N; Bn.data.row = []; },
      solve(Bn, press) { if (Bn.goal !== 0) return false; while (Bn.data.row.length) press(2); for (let i = 0; i < N; i++) { let n = 0; while (Bn.data.hold !== i && n++ < 20) press(0); press(1); } return true; },
      build(K, g) { const cards = o.items.map((t, i) => K.box(g, 3.4 / N - .08, .5, .06, CARD_COLS[i % 8], 0, 0, .4)); const ex = o.build ? o.build(K, g) : null; return { cards, extra: ex }; },
      view(s, R, Bn) { R.cards.forEach((c) => (c.visible = false)); Bn.data.row.forEach((k, i) => { const c = R.cards[k]; c.visible = true; c.position.set(-1.7 + (i + .5) * 3.4 / N, .9, .4); });
        const ex = o.view ? o.view(s, R.extra, Bn) : null; return ex || [`Row: ${Bn.data.row.length ? Bn.data.row.map((k) => o.items[k]).join(' → ') : 'empty'}`, o.note || '']; },
      goals: [{ ask: o.ask, ok: (s, Bn) => Bn.data.row.length === N && Bn.data.row.every((k, i) => k === i), hint: (s, Bn) => { const r = Bn.data.row, k = r.findIndex((b, i) => b !== i); return k < 0 ? `So far so good (${r.length} of ${N}). Keep placing.` : `Spot ${k + 1} is out of order. ${o.why || ''} Use Undo.`; }, yes: o.yes }].concat(o.goals || []),
      done: o.done,
    }, o.more || {});
  }
  // an ellipse point for orbit drawings (a, e, angle from perihelion; Sun at the focus at the origin)
  const ell = (a, e, th) => { const r = a * (1 - e * e) / (1 + e * Math.cos(th)); return [r * Math.cos(th), 0, r * Math.sin(th)]; };

  /* =============================== ORBIT 4: ORBITS =============================== */
  B['o4-orbits'] = {
    name: 'Kepler Orbit Track',
    ctrls: [{ n: 'Orbit shape', v: ['circle (e = 0)', 'oval (e = 0.5)', 'long oval (e = 0.8)'] }, { n: 'Spotlight', v: ['nothing', 'perihelion', 'aphelion'] }, { n: 'Orbit size a', v: ['1 AU', '4 AU', '9 AU'] }],
    build(K, g) { const sun = K.sph(g, .18, 0xffd76a, 0, 0, 0, { em: 0xffb84d, ei: .7 }); const path = K.line(g, [[0, 0, 0], [1, 0, 0]], 0xcfc3ff, .8); const pl = K.sph(g, .1, 0x5aaeff, 0, 0, 0); const spot = K.torus(g, .16, .025, 0xffd76a, 0, 0, 0, { basic: true }); spot.rotation.x = PI / 2; return { sun, path, pl, spot }; },
    E: [0, .5, .8], A: [1, 4, 9],
    sc(s) { return 1.0 / (1 + this.E[s[0]]); },
    view(s, R, Bn) {
      const e = this.E[s[0]], a = this.A[s[2]], sc = this.sc(s); const pts = []; for (let i = 0; i <= 64; i++) { const p = ell(1, e, i / 64 * TAU); pts.push([p[0] * sc, 0, p[2] * sc]); } K.setLine(R.path, pts);
      R.spot.visible = s[1] > 0; const sp = ell(1, e, s[1] === 2 ? PI : 0); R.spot.position.set(sp[0] * sc, 0, sp[2] * sc);
      const P = Math.pow(a, 1.5), ratio = (1 + e) / (1 - e);
      return [`a = ${a} AU, e = ${e}: period P = a^1.5 = ${+P.toFixed(1)} year${P === 1 ? '' : 's'} (P² = a³).`, `The Sun sits at a focus, not the center. ${e ? `Fastest at perihelion, slowest at aphelion: ${ratio.toFixed(1)}× faster.` : 'A circle: same speed all the way round.'} ${s[1] === 1 ? 'Spotlight: perihelion (closest to the Sun).' : s[1] === 2 ? 'Spotlight: aphelion (farthest).' : ''}`];
    },
    anim(R, t, Bn) { const e = this.E[Bn.st[0]], sc = this.sc(Bn.st); const Mn = (t * .7) % TAU; let E = Mn; for (let i = 0; i < 8; i++) E = Mn + e * Math.sin(E); const th = 2 * Math.atan2(Math.sqrt(1 + e) * Math.sin(E / 2), Math.sqrt(1 - e) * Math.cos(E / 2)); const p = ell(1, e, th); R.pl.position.set(p[0] * sc, 0, p[2] * sc); },
    goals: [
      { ask: 'Make an orbit where the planet\'s speed changes a lot.', ok: (s) => s[0] === 2, hint: () => 'On a circle the speed never changes. Stretch the orbit as far as it goes.', yes: 'On a long oval the planet races near the Sun and crawls far away.' },
      { ask: 'Spotlight the point where the planet moves fastest.', ok: (s) => s[0] > 0 && s[1] === 1, hint: (s) => !s[0] ? 'Use an oval orbit first.' : 'Equal areas in equal times: it moves fastest closest to the Sun.', yes: 'Perihelion: closest to the Sun, fastest.' },
      { ask: 'Make an orbit with an 8-year period.', ok: (s) => s[2] === 1, hint: (s) => `P² = a³. Now P = ${+Math.pow([1, 4, 9][s[2]], 1.5).toFixed(1)} years.`, yes: 'a = 4 AU: a³ = 64 = P², so P = 8 years.' }],
    done: 'Kepler\'s three laws, felt by hand.',
  };

  B['o4-falling'] = {
    name: 'Newton\'s Cannon',
    ctrls: [{ n: 'Sideways speed', v: ['slow (0.6 × orbit speed)', 'orbit speed', '1.25 × orbit speed', '1.5 × orbit speed'] }],
    build(K, g) { const pl = K.sph(g, .55, 0x3d7fd6, 0, -.1, 0); const mt = K.cone(g, .12, .25, 0x8a6a4a, 0, .52, 0); const path = K.line(g, [[0, 0, 0], [1, 0, 0]], 0xffd76a, .9); path.rotation.x = PI / 2; const probe = K.sph(g, .06, 0xffffff, 0, .7, 0, { basic: true }); return { pl, path, probe }; },
    V: [.6, 1, 1.25, 1.5],
    traj(v) { const r0 = .7, GM = r0 * 1; let x = 0, y = r0, vx = v * Math.sqrt(GM / r0), vy = 0; const pts = [[x, y - .1, 0]]; let res = 'orbit'; for (let i = 0; i < 1600; i++) { const dt = .01, r = Math.hypot(x, y), a = -GM / (r * r * r); vx += a * x * dt; vy += a * y * dt; x += vx * dt; y += vy * dt; if (i % 6 === 0) pts.push([x, y - .1, 0]); if (Math.hypot(x, y) < .55) { res = 'crash'; break; } if (Math.hypot(x, y) > 2.4) { res = 'escape'; break; } } return { pts, res }; },
    view(s, R, Bn) { const v = this.V[s[0]], T = this.traj(v); K.setLine(R.path, T.pts); R.path.rotation.x = 0; Bn.data.pts = T.pts; Bn.data.res = T.res;
      return [`Launched sideways at ${this.ctrls[0].v[s[0]]}: ${T.res === 'crash' ? 'it falls back and hits the ground.' : T.res === 'escape' ? 'it escapes the planet\'s pull!' : v === 1 ? 'a circular orbit: it falls around and around.' : 'an oval orbit: still falling, never landing.'}`, 'Gravity never switches off. An orbiting probe and everything in it fall together: that is why astronauts float. (Model: one round planet, no air.)']; },
    anim(R, t, Bn) { const p = Bn.data.pts || [[0, .6, 0]], k = Math.floor((t * 60) % p.length); R.probe.position.set(p[k][0], p[k][1], 0); },
    goals: [
      { ask: 'Make the probe fall all the way around the planet.', ok: (s) => s[0] === 1 || s[0] === 2, hint: (s) => s[0] === 0 ? 'Too slow: it hits the ground. Give it more sideways speed.' : 'Too fast: it escaped. Bring it back down a little.', yes: 'Fast enough sideways, the ground curves away as fast as it falls.' },
      { ask: 'Now make it escape the planet for good.', ok: (s) => s[0] === 3, hint: () => 'Escape needs about 1.41 × the circular orbit speed (the square root of 2).', yes: 'Above √2 × orbit speed, it never comes back.' },
      { ask: 'Make a perfectly circular orbit.', ok: (s) => s[0] === 1, hint: () => 'Exactly orbit speed: no faster, no slower.', yes: 'At exactly orbit speed the path is a circle.' }],
    done: 'An orbit is falling while moving sideways fast enough to miss.',
  };

  B['o4-tides'] = {
    name: 'Tide Table',
    ctrls: [{ n: 'Partner', v: ['the Moon', 'a twin Earth'] }, { n: 'Distance', v: ['60 Earth radii (today)', '30 Earth radii', '2 Earth radii'] }],
    build(K, g) { const earth = K.sph(g, .38, 0x3d7fd6, 0, 0, 0); const sea = K.sph(g, .41, 0x7de0ff, 0, 0, 0, { op: .45 }); const moon = K.sph(g, .14, 0xcfc3ff, 1.4, 0, 0); const bary = K.cyl(g, .025, .025, .9, 0xffffff, 0, 0, 0, { basic: true }); const bits = [0, 1, 2, 3, 4, 5].map((i) => K.sph(g, .05, 0xcfc3ff, 0, 0, 0)); return { earth, sea, moon, bary, bits }; },
    view(s, R) {
      const twin = s[0] === 1, d = [60, 30, 2][s[1]], m = twin ? 81.3 : 1, tide = m * Math.pow(60 / d, 3); const torn = d === 2 && !twin;
      const dx = [1.6, 1.0, .62][s[1]]; R.moon.position.x = dx; R.moon.scale.setScalar(twin ? 2.7 : 1); R.moon.visible = !torn; R.bits.forEach((b, i) => { b.visible = torn; b.position.set(Math.cos(i) * .7, Math.sin(i * 2) * .03, Math.sin(i) * .7); });
      R.sea.scale.set(1 + Math.min(.6, .06 * Math.cbrt(tide) * 2), 1, 1);
      const bc = d * m / (m + 81.3) * 6371; R.bary.position.x = dx * m / (m + 81.3) * (twin ? 1 : 1);
      return [`${twin ? 'Twin Earth' : 'Moon'} at ${d} Earth radii: tide-raising pull ${tide < 10 ? tide.toFixed(1) : Math.round(tide).toLocaleString('en-US')}× today's.`, torn ? 'Too close! Its near side is pulled much harder than its far side: the Moon is torn into a ring of pieces.' : `The pull is uneven across Earth, raising two bulges. Shared center (barycenter): ${Math.round(bc).toLocaleString('en-US')} km from Earth's center${bc < 6371 ? ', inside Earth' : ', outside Earth'}.`];
    },
    anim(R, t, Bn) { R.bits.forEach((b, i) => { const a = t * .5 + i; b.position.x = Math.cos(a) * .7; b.position.z = Math.sin(a) * .7; }); },
    goals: [
      { ask: 'Make the tides much bigger than today.', ok: (s) => s[0] === 0 && s[1] === 1, hint: (s) => s[1] === 2 ? 'That close, the Moon does not survive. Try a middle distance.' : s[0] ? 'Keep the real Moon for this one.' : 'Tides depend on the difference in pull across Earth. Move the Moon closer.', yes: 'Half the distance, 8× the tides: the tidal effect goes as 1 ÷ distance³.' },
      { ask: 'Move the shared balance point (barycenter) out of Earth.', ok: (s) => s[0] === 1 && s[1] < 2, hint: () => 'With the Moon, the barycenter is about 4,700 km from Earth\'s center, inside Earth. A heavier partner pulls it outward.', yes: 'Two equal bodies share a center halfway between them.' },
      { ask: 'Bring the Moon so close that tides pull it apart.', ok: (s) => s[0] === 0 && s[1] === 2, hint: () => 'Use the real Moon and the closest distance.', yes: 'Inside a few Earth radii, tides beat the Moon\'s own gravity.' }],
    done: 'Uneven pulls make tides, lock spins and can tear moons apart.',
  };

  B['o4-routes'] = {
    name: 'Mission Control',
    ctrls: [{ n: 'Flyby path', v: ['pass in front of the planet', 'pass behind the planet'] }, { n: 'Satellite height', v: ['400 km', '35,786 km'] }, { n: 'Satellite plane', v: ['tilted 30°', 'over the equator'] }, { n: 'L2 thrusters', v: ['off', 'small regular burns'] }],
    build(K, g) { const pl = K.sph(g, .32, 0xd7ab7d, -1.2, .4, 0); const fly = K.line(g, [[0, 0, 0], [1, 0, 0]], 0xffd76a, .9); const earth = K.sph(g, .3, 0x3d7fd6, .9, .4, 0); const sat = K.sph(g, .06, 0xffffff, 0, 0, 0, { basic: true }); const ring = K.torus(g, .5, .01, 0xcfc3ff, .9, .4, 0, { basic: true, op: .6 }); const l2 = K.sph(g, .05, 0x45d6a6, 1.3, -.8, 0, { basic: true }); const scope = K.box(g, .12, .12, .12, 0xffd76a, 1.3, -.8, 0, { em: 0xffb84d, ei: .4 }); return { pl, fly, earth, sat, ring, l2, scope }; },
    view(s, R) {
      const behind = s[0] === 1, geoH = s[1] === 1, eq = s[2] === 1, burns = s[3] === 1; const pts = []; for (let i = -10; i <= 10; i++) { const x = i / 10; pts.push([-1.2 + x * .9, .4 + (behind ? 1 : -1) * (.55 - .25 * Math.exp(-x * x * 4)) * (behind ? -1 : 1) * -1, 0]); } K.setLine(R.fly, pts);
      R.ring.scale.setScalar(geoH ? 1.3 : .75); R.ring.rotation.x = eq ? PI / 2 : PI / 2 - .52;
      const geo = geoH && eq;
      return [`Flyby ${behind ? 'behind' : 'in front of'} the planet: the probe ${behind ? 'gains' : 'loses'} speed relative to the Sun (borrowed from the planet's motion, never free). Satellite: ${geo ? 'geostationary! It stays over one spot.' : 'not geostationary.'}`, `${geo ? 'Circular, eastward, 35,786 km, over the equator: one orbit per day.' : `Needs a circular eastward orbit at 35,786 km over the equator (now ${s[1] ? '35,786 km' : '400 km'}, ${eq ? 'equator' : 'tilted'}).`} L2: ${burns ? 'regular small burns keep the telescope near L2.' : 'no burns: the telescope slowly drifts off. L2 is unstable.'}`];
    },
    anim(R, t, Bn) { const r = (Bn.st[1] ? 1.3 : .75) * .5, sp = Bn.st[1] && Bn.st[2] ? .3 : 1.6; R.sat.position.set(.9 + Math.cos(t * sp) * r, .4 + (Bn.st[2] ? 0 : Math.sin(t * sp) * r * .5), Math.sin(t * sp) * r); R.scope.position.x = 1.3 + (Bn.st[3] ? Math.sin(t) * .05 : ((t * .1) % 1) * .6); },
    goals: [
      { ask: 'Use a flyby to speed the probe up relative to the Sun.', ok: (s) => s[0] === 1, hint: () => 'Pass behind the moving planet, so its motion drags you along.', yes: 'Behind the planet: the probe gains speed and the planet loses a tiny bit.' },
      { ask: 'Put the satellite in a geostationary orbit.', ok: (s) => s[1] === 1 && s[2] === 1, hint: (s) => !s[1] ? 'At 400 km a satellite laps Earth in 90 minutes. Go much higher.' : 'It must sit over the equator, or it drifts north and south.', yes: '35,786 km over the equator, circular and eastward: one lap per day.' },
      { ask: 'Keep the telescope parked near L2.', ok: (s) => s[3] === 1, hint: () => 'L2 is unstable: without help, a spacecraft drifts away.', yes: 'Stationkeeping burns, like Webb\'s, keep it near L2.' }],
    done: 'Flybys, Lagrange points and geostationary orbits: route planning.',
  };

  B['o4-relativity'] = {
    name: 'Spacetime Lab',
    ctrls: [{ n: 'Between us and a far galaxy', v: ['empty space', 'a massive galaxy cluster'] }, { n: 'Second clock', v: ['on the ground', 'high in orbit (like GPS)'] }, { n: 'Two black holes', v: ['far apart', 'spiralling together'] }],
    build(K, g) { const gal = K.glow(g, 0xb58cff, .4, .9, -1.6, .8, 0); const cl = K.sph(g, .3, 0xffd76a, -.6, .8, 0, { op: .7 }); const arcs = [K.torus(g, .45, .03, 0xb58cff, -.6, .8, .01, { basic: true }), K.torus(g, .5, .02, 0xb58cff, -.6, .8, .01, { basic: true })]; const ck1 = K.cyl(g, .14, .14, .05, 0xffffff, .6, -.8, 0), ck2 = K.cyl(g, .14, .14, .05, 0xffffff, .6, -.8, 0); ck1.rotation.x = ck2.rotation.x = PI / 2; const h1 = K.sph(g, .1, 0x000000, 1.3, .6, 0, { basic: true }), h2 = K.sph(g, .1, 0x000000, 1.3, .6, 0, { basic: true }); const wv = [0, 1, 2].map(() => { const r = K.torus(g, .3, .015, 0x7de0ff, 1.3, .6, 0, { basic: true, op: .7 }); return r; }); return { gal, cl, arcs, ck1, ck2, h1, h2, wv }; },
    view(s, R) {
      const lens = s[0] === 1, high = s[1] === 1, spiral = s[2] === 1; R.cl.visible = lens; R.arcs.forEach((a) => (a.visible = lens)); R.gal.visible = !lens; R.ck2.position.set(.6, high ? .4 : -.8, high ? 0 : .35);
      return [`${lens ? 'The cluster\'s mass curves spacetime: the far galaxy\'s light bends into arcs (gravitational lensing).' : 'Empty space: the far galaxy\'s light comes straight.'} ${spiral ? 'Black holes spiralling together send out gravitational waves.' : 'Black holes far apart: almost no waves.'}`, high ? 'The high clock ticks faster: weaker gravity up there. For GPS satellites the net gain is about 38 microseconds a day, so they are corrected.' : 'Both clocks sit in the same gravity: they agree. Newton works fine here; relativity matters near huge masses, for precise clocks and for light.'];
    },
    anim(R, t, Bn) { const sp = Bn.st[2] === 1, a = t * (sp ? 6 : .6), r = sp ? .12 + .08 * Math.abs(Math.sin(t * .3)) : .35; R.h1.position.set(1.3 + Math.cos(a) * r, .6, Math.sin(a) * r); R.h2.position.set(1.3 - Math.cos(a) * r, .6, -Math.sin(a) * r); R.wv.forEach((w, i) => { const f = (t * .8 + i / 3) % 1; w.visible = sp; w.scale.setScalar(.3 + f * 2.2); w.material.opacity = .7 * (1 - f); }); R.ck1.rotation.z = t * 2; R.ck2.rotation.z = t * 2 * (Bn.st[1] ? 1.15 : 1); },
    goals: [
      { ask: 'Bend a far galaxy\'s light into arcs.', ok: (s) => s[0] === 1, hint: () => 'Put a huge mass between us and the galaxy: mass curves spacetime.', yes: 'Gravitational lensing: light follows curved spacetime.' },
      { ask: 'Make one clock tick faster than the other.', ok: (s) => s[1] === 1, hint: () => 'Clocks tick at different rates in different gravity. Move one clock up.', yes: 'Higher clocks tick faster; GPS must correct for it.' },
      { ask: 'Make ripples in spacetime that LIGO could detect.', ok: (s) => s[2] === 1, hint: () => 'Massive objects spiralling together send out gravitational waves.', yes: 'Spiralling black holes send out gravitational waves.' }],
    done: 'Three tested predictions of general relativity.',
  };

  /* =============================== ORBIT 5: GALAXIES =============================== */
  const spiral = (K, g, n, col, r, bar) => { const grp = K.group(g); for (let i = 0; i < n; i++) { const arm = i % 2, tt = (i / n) * 3, rr = .08 + tt * r / 3, a = tt * 2.1 + arm * PI; K.sph(grp, .03 + Math.random() * .02, col, Math.cos(a) * rr, (Math.random() - .5) * .03, Math.sin(a) * rr, { basic: true }); } if (bar) K.box(grp, .5, .04, .1, 0xffe6a8, 0, 0, 0, { basic: true }); K.glow(grp, 0xffe6a8, .6, .9); return grp; };
  B['o5-address'] = {
    name: 'Galactic Address Map',
    ctrls: [{ n: 'Zoom', v: ['Earth', 'Solar System', 'Milky Way', 'Local Group'] }, { n: 'Marker', v: ['off', 'central bar', 'Orion Spur', 'far edge of the disk'] }],
    build(K, g) { const earth = K.sph(g, .4, 0x3d7fd6, 0, 0, 0); const ss = K.group(g); K.sph(ss, .12, 0xffd76a, 0, 0, 0, { basic: true }); [.3, .45, .6, .8, 1.1, 1.3].forEach((r) => { K.torus(ss, r, .006, 0xcfc3ff, 0, 0, 0, { basic: true, op: .5 }).rotation.x = PI / 2; }); const mw = spiral(K, g, 160, 0xcfe0ff, 1.5, true); const lg = K.group(g); [[0, 0, .25], [1.2, .3, .3], [1.5, -.4, .12], [-.9, .5, .07], [-1.1, -.6, .07]].forEach(([x, z, r]) => K.glow(lg, 0xcfe0ff, r * 2.2, .9, x, 0, z)); const mk = K.cone(g, .08, .25, 0xff4d6d, 0, .3, 0, { em: 0xff4d6d, ei: .6 }); mk.rotation.x = PI; return { earth, ss, mw, lg, mk }; },
    view(s, R) { const z = s[0]; R.earth.visible = z === 0; R.ss.visible = z === 1; R.mw.visible = z === 2; R.lg.visible = z === 3; R.mk.visible = z === 2 && s[1] > 0; R.mk.position.set([0, 0, .85, 1.45][s[1]], .25, [0, 0, .3, 0][s[1]]);
      const t = ['Earth: our home planet.', 'The Solar System: the Sun, 8 planets and many small worlds.', 'The Milky Way: a barred spiral galaxy, roughly 100,000 light-years across (drawn from observations: we live inside it).', 'The Local Group: the Milky Way, Andromeda, Triangulum and dozens of small galaxies.'][z];
      return [t, z === 2 && s[1] ? (s[1] === 2 ? 'Marker on the Orion Spur: that is where our Solar System lies, away from the central bar.' : s[1] === 1 ? 'Marker on the central bar: our Sun is not here.' : 'Marker at the far edge: our Sun is not out there.') : 'Each zoom shows our address one step bigger.']; },
    anim(R, t) { R.mw.rotation.y = t * .1; R.ss.rotation.y = t * .3; },
    goals: [
      { ask: 'Zoom out until you see our galaxy\'s shape.', ok: (s) => s[0] === 2, hint: () => 'Earth → Solar System → our galaxy.', yes: 'The Milky Way is a barred spiral galaxy.' },
      { ask: 'Mark where our Solar System sits in the Milky Way.', ok: (s) => s[0] === 2 && s[1] === 2, hint: (s) => s[0] !== 2 ? 'Zoom to the Milky Way first.' : 'Not in the bar, not at the very edge: in a small arm called the Orion Spur.', yes: 'Our address: the Orion Spur.' },
      { ask: 'Zoom out to see our galaxy\'s neighbours.', ok: (s) => s[0] === 3, hint: () => 'One more zoom: the group our galaxy belongs to.', yes: 'The Local Group, with Andromeda and Triangulum.' }],
    done: 'Earth, Solar System, Orion Spur, Milky Way, Local Group.',
  };

  B['o5-shapes'] = sortBench({
    name: 'Galaxy Sorter', bins: ['spiral', 'elliptical', 'irregular', 'can\'t tell yet'], ask: 'File each galaxy by what you can actually see.',
    cards: [{ t: 'disk with winding arms and a bulge', bin: 0 }, { t: 'arms with a bar across the center', bin: 0 }, { t: 'smooth, round, old stars, little gas', bin: 1 }, { t: 'smooth oval glow', bin: 1 }, { t: 'no regular pattern, but full of stars', bin: 2 }, { t: 'thin edge-on streak, too blurry to see arms', bin: 3 }],
    why: 'Sort by visible features. If the evidence can\'t decide, say so.', note: 'Classify only what the picture shows.', yes: 'Classified by appearance, honest about what the view hides.',
    goals: [{ ask: 'Turn the tuning-fork dial: is it a path every galaxy must follow?', ok: (s) => s[3] === 1, hint: () => 'Turn the Tuning fork dial to read what the diagram really is.', yes: 'The Hubble tuning fork groups galaxies by appearance; it is not a compulsory life path.' }],
    extra: [{ n: 'Tuning fork', v: ['a life path?', 'a sorting chart'] }], done: 'Shapes are clues, not the whole story.',
  });

  B['o5-starmaking'] = {
    name: 'Star Factory',
    ctrls: [{ n: 'Gas cloud', v: ['warm and thin', 'cold and dense'] }, { n: 'Star group', v: ['young open cluster', 'old globular cluster'] }, { n: 'Where in the galaxy', v: ['between spiral arms', 'in a spiral arm'] }],
    build(K, g) { const cloud = K.sph(g, .6, 0x8a5cff, -1.2, .3, 0, { op: .35 }); const born = [0, 1, 2].map((i) => K.sph(g, .06, 0x9fd0ff, -1.2 + (i - 1) * .2, .3, .1, { em: 0x9fd0ff, ei: .8 })); const cl = K.group(g, .2, .3, 0); const stars = []; for (let i = 0; i < 40; i++) stars.push(K.sph(cl, .03, 0xffffff, 0, 0, 0, { basic: true })); const arm = K.box(g, .6, .05, 1.5, 0x5aaeff, 1.3, -.6, 0, { op: .4 }); const blue = [0, 1, 2, 3].map((i) => K.sph(g, .05, 0x9fd0ff, 1.3 + (i % 2) * .2 - .1, -.5, -.4 + i * .25, { em: 0x9fd0ff, ei: 1 })); return { cloud, born, cl, stars, arm, blue }; },
    view(s, R) { const cold = s[0] === 1, glob = s[1] === 1, inArm = s[2] === 1; R.cloud.scale.setScalar(cold ? .7 : 1.2); R.cloud.material.opacity = cold ? .6 : .2; R.born.forEach((b) => (b.visible = cold));
      R.stars.forEach((st, i) => { const a = i * 2.4, r = glob ? .05 + .25 * Math.sqrt(i / 40) : .1 + .45 * (i % 7) / 7; st.position.set(Math.cos(a) * r, Math.sin(i * 1.7) * (glob ? r : .15), Math.sin(a) * r); st.material.color.setHex(glob ? 0xffd2a0 : 0xbfe0ff); });
      R.blue.forEach((b) => (b.visible = inArm && cold)); R.arm.material.opacity = inArm ? .5 : .15;
      return [`${cold ? 'Cold, dense cloud: gravity pulls clumps together and new stars form!' : 'Warm, thin gas: too spread out for gravity to make stars.'} ${glob ? 'A globular cluster: a tight ball of hundreds of thousands of very old stars.' : 'An open cluster: a young group that slowly drifts apart (like the Pleiades).'}`, inArm ? 'In the arm, gas piles up like cars in a traffic jam, so new stars form there; the bright blue ones die young, so arms look blue.' : 'Between the arms: fewer newborn stars.']; },
    goals: [
      { ask: 'Make new stars form in the cloud.', ok: (s) => s[0] === 1, hint: () => 'Stars form in the coldest, densest clouds.', yes: 'Cold and dense: gravity wins and stars are born.' },
      { ask: 'Show a tight ball of very old stars.', ok: (s) => s[1] === 1, hint: () => 'That is not an open cluster.', yes: 'A globular cluster: often more than 10 billion years old.' },
      { ask: 'Light up the bright blue young stars of a spiral arm.', ok: (s) => s[0] === 1 && s[2] === 1, hint: (s) => s[2] !== 1 ? 'Look inside a spiral arm.' : 'Stars need cold, dense gas to form.', yes: 'Spiral arms glow blue with short-lived, hot young stars.' }],
    done: 'Galaxies make stars where cold gas piles up.',
  };

  B['o5-darkmatter'] = {
    name: 'Rotation Curve Rig',
    ctrls: [{ n: 'Mass model', v: ['only the visible matter', 'visible matter + dark halo'] }, { n: 'Measure the star', v: ['near the center', 'halfway out', 'far out'] }],
    build(K, g) { const gal = spiral(K, g, 90, 0xcfe0ff, 1.0, false); gal.position.set(-1.1, 0, 0); const halo = K.sph(g, 1.1, 0x8a5cff, -1.1, 0, 0, { op: .12 }); const st = K.sph(g, .07, 0xffd76a, -1.1, 0, 0, { basic: true }); const plot = K.screen(g, 1.7, 1.3, 1.05, .1, .2, 340); return { gal, halo, st, plot }; },
    vis(r) { return 230 * Math.sqrt(r) / Math.pow(1 + r, 1.5) * 2.6; }, obs(r) { return 220 * (1 - Math.exp(-r * 3)); },
    view(s, R, Bn) { const halo = s[0] === 1, r = [.25, 1, 2][s[1]]; R.halo.visible = halo; const pv = halo ? this.obs(r) : this.vis(r), ov = this.obs(r); Bn.data.r = r;
      R.plot.draw((c, w, h) => { c.fillStyle = '#0d0828'; c.fillRect(0, 0, w, h); const X = (x) => 20 + x / 2.2 * (w - 30), Y = (v) => h - 25 - v / 260 * (h - 40); c.lineWidth = 4; c.strokeStyle = '#ff7fbf'; c.beginPath(); for (let x = .02; x <= 2.2; x += .04) { const v = halo ? this.obs(x) : this.vis(x); x < .05 ? c.moveTo(X(x), Y(v)) : c.lineTo(X(x), Y(v)); } c.stroke(); c.fillStyle = '#ffd76a'; [.25, 1, 2].forEach((x) => { c.beginPath(); c.arc(X(x), Y(this.obs(x)), 7, 0, TAU); c.fill(); }); c.fillStyle = '#fff'; c.font = '700 18px system-ui'; c.fillText('dots: measured · line: model', 10, 20); c.fillText('distance from center →', 10, h - 6); });
      return [`Star ${this.ctrls[1].v[s[1]]}: measured ${Math.round(ov)} km/s; the ${halo ? 'halo' : 'visible-only'} model predicts ${Math.round(pv)} km/s.`, Math.abs(pv - ov) < 25 ? 'Model and measurement agree here.' : 'Big mismatch: far out, stars orbit much faster than the visible mass can explain. (Illustrative numbers.)']; },
    anim(R, t, Bn) { const r = (Bn.data.r || 1) * .45, a = t * (Bn.st[0] ? .9 : .9); R.st.position.set(-1.1 + Math.cos(a) * r, 0, Math.sin(a) * r); R.gal.rotation.y = t * .3; },
    goals: [
      { ask: 'Find the star where the visible-only model fails worst.', ok: (s) => s[0] === 0 && s[1] === 2, hint: (s) => s[0] ? 'Use the visible-only model.' : 'Near the bright middle the model works. Look farther out.', yes: 'Far out, the visible-only model predicts slow orbits; measured stars move fast.' },
      { ask: 'Switch to the model that matches the far-out star.', ok: (s) => s[0] === 1 && s[1] === 2, hint: () => 'Add extra unseen mass around the galaxy.', yes: 'A dark matter halo matches the measured, flat rotation.' }],
    done: 'Fast outer orbits reveal unseen mass; what it is made of is still unknown.',
  };

  B['o5-centers'] = {
    name: 'Galactic Core Viewer',
    ctrls: [{ n: 'Galaxy', v: ['an active galaxy', 'a quasar', 'the Milky Way today'] }, { n: 'Camera', v: ['visible light', 'radio'] }, { n: 'Gas falling in', v: ['a trickle', 'lots'] }],
    build(K, g) { const bh = K.sph(g, .08, 0x000000, 0, 0, 0, { basic: true }); const disk = K.ring(g, .12, .5, 0xffa94b, 0, 0, 0, { op: .9 }); disk.rotation.x = PI / 2.2; const jets = K.group(g); K.cyl(jets, .03, .08, 1.6, 0x7de0ff, 0, .9, 0, { basic: true, op: .8 }); K.cyl(jets, .08, .03, 1.6, 0x7de0ff, 0, -.9, 0, { basic: true, op: .8 }); const core = K.glow(g, 0xffffff, 1, .8); const host = spiral(K, g, 80, 0xcfe0ff, 1.4, false); const orbs = [0, 1, 2].map((i) => K.sph(g, .04, 0xffd76a, 0, 0, 0, { basic: true })); return { bh, disk, jets, core, host, orbs }; },
    view(s, R) { const gx = s[0], radio = s[1] === 1, lots = s[2] === 1, mw = gx === 2; R.disk.visible = !mw || lots; R.jets.visible = !mw && lots && radio; R.core.scale.setScalar(gx === 1 && lots ? 4 : lots && !mw ? 1.6 : .6); R.orbs.forEach((o) => (o.visible = mw)); R.host.visible = !(gx === 1 && lots && !radio);
      if (mw) return ['The Milky Way\'s center, about 27,000 light-years away: stars race around an invisible point of about 4 million Suns: Sagittarius A*.', 'A black hole gives off no light itself; any glow comes from gas outside it. (EHT image: 2022.)'];
      return [`${gx === 1 ? 'A quasar' : 'An active galactic nucleus'}${lots ? ' swallowing lots of gas' : ' on a trickle of gas'}, seen in ${radio ? 'radio' : 'visible light'}.`, `${lots ? 'The hot accretion disk blazes.' : 'A dim disk.'} ${radio && lots && gx !== 2 ? 'Radio shows huge jets.' : ''} ${gx === 1 && lots ? 'The tiny center outshines all its galaxy\'s stars.' : ''}`]; },
    anim(R, t) { R.disk.rotation.z = t * 2; R.orbs.forEach((o, i) => { const a = t * (2 + i) + i * 2, r = .3 + i * .15; o.position.set(Math.cos(a) * r, Math.sin(a) * r * .3, Math.sin(a) * r); }); },
    goals: [
      { ask: 'Show stars racing around our galaxy\'s invisible center.', ok: (s) => s[0] === 2, hint: () => 'Look at our own galaxy, the Milky Way.', yes: 'Sagittarius A*: about 4 million Suns packed into a tiny space.' },
      { ask: 'Reveal giant jets from an active galaxy.', ok: (s) => s[0] === 0 && s[1] === 1 && s[2] === 1, hint: (s) => s[0] !== 0 ? 'Use the active galaxy.' : !s[2] ? 'Jets need a black hole swallowing lots of gas.' : 'Jets show up best in radio.', yes: 'Some AGN launch jets, seen best in radio.' },
      { ask: 'Make the center outshine every star in its galaxy.', ok: (s) => s[0] === 1 && s[2] === 1, hint: (s) => s[0] !== 1 ? 'The most powerful AGN have their own name.' : 'Feed it lots of gas.', yes: 'A quasar: a tiny center brighter than a whole galaxy.' }],
    done: 'Black holes are dark; the gas around them blazes.',
  };

  B['o5-time'] = {
    name: 'Deep Field Window',
    ctrls: [{ n: 'Look out to', v: ['10 million light-years', '1 billion light-years', '10 billion light-years'], start: 1 }, { n: 'Structure', v: ['a small group', 'a galaxy cluster', 'the cosmic web'] }],
    build(K, g) { const win = K.screen(g, 2.2, 1.6, -.6, .2, .1, 400); const web = K.group(g, 1.4, .1, 0); for (let i = 0; i < 26; i++) K.sph(web, .03, 0xcfe0ff, 0, 0, 0, { basic: true }); return { win, web }; },
    view(s, R, Bn) { const d = s[0], st = s[1]; R.win.draw((c, w, h) => { c.fillStyle = '#05030f'; c.fillRect(0, 0, w, h); for (let i = 0; i < [8, 26, 60][d]; i++) { const x = (i * 97) % w, y = (i * 53) % h, r = [10, 6, 3][d]; c.fillStyle = d === 2 ? `hsl(${10 + i % 20},80%,60%)` : '#cfe0ff'; c.beginPath(); c.ellipse(x, y, r, r * .6, i, 0, TAU); c.fill(); } });
      R.web.children.forEach((m, i) => { const a = i * .9, r = st === 0 ? .15 : st === 1 ? .35 : .2 + (i % 5) * .15; m.position.set(Math.cos(a) * r * (st === 2 ? 2 : 1), st === 2 ? Math.sin(i * 1.3) * .5 : Math.sin(a) * r * .5, Math.sin(a) * r); });
      return [`Looking ${this.ctrls[0].v[d]} out: the light left ${['about 10 million years ago', 'about a billion years ago', 'billions of years ago, when galaxies were young'][d]}${d === 2 ? ' (space stretched on the way, so distance and travel time differ)' : ''}.`, ['A small group: a few galaxies, like our Local Group.', 'A galaxy cluster: hundreds to thousands of galaxies bound by gravity.', 'The cosmic web: filaments of galaxies around huge, nearly empty voids.'][st]]; },
    goals: [
      { ask: 'See galaxies as they were about 10 million years ago.', ok: (s) => s[0] === 0, hint: () => 'Light from 10 million light-years left about 10 million years ago.', yes: 'Distance in light-years = years into the past (nearby).' },
      { ask: 'Show a family of hundreds to thousands of galaxies.', ok: (s) => s[1] === 1, hint: () => 'Bigger than a group, smaller than the web.', yes: 'A galaxy cluster, like Virgo.' },
      { ask: 'See the youngest-looking galaxies the window can show.', ok: (s) => s[0] === 2, hint: () => 'Farther away = further back in time.', yes: 'The most distant galaxies look young: we see them as they were.' }],
    done: 'Far away is long ago.',
  };

  /* =============================== ORBIT 6: COSMOLOGY =============================== */
  B['o6-expanding'] = {
    name: 'Balloon Universe',
    ctrls: [{ n: 'Time', v: ['now', 'later (space stretched ×2)', 'run backward (early)'] }, { n: 'Watch from galaxy', v: ['A', 'B', 'C'] }],
    build(K, g) { const bal = K.sph(g, 1, 0xff8a5c, 0, 0, 0, { op: .25 }); const gx = []; const P0 = [[.3, .5], [1.2, .1], [2.1, .9], [2.9, -.4], [4.1, .6], [5, -.2]]; P0.forEach(([a, b], i) => gx.push(K.glow(g, i === 0 ? 0x45d6a6 : 0xffe6a8, .35, .95))); return { bal, gx, P0 }; },
    view(s, R) { const sc = [1, 1.6, .45][s[0]], w = s[1]; R.bal.scale.setScalar(sc); R.bal.material.color.setHex(s[0] === 2 ? 0xffffff : 0xff8a5c); R.bal.material.opacity = s[0] === 2 ? .7 : .25;
      R.P0.forEach(([a, b], i) => { R.gx[i].position.set(Math.cos(a) * Math.cos(b) * sc, Math.sin(b) * sc, Math.sin(a) * Math.cos(b) * sc); R.gx[i].material.color.setHex(i === [0, 2, 4][w] ? 0x45d6a6 : 0xffe6a8); });
      if (s[0] === 2) return ['Running time backward: everything squeezes together, hotter and denser.', 'The Big Bang theory: the universe was once extremely hot and dense, and space has stretched ever since. Not an explosion from one point.'];
      return [`Watching from galaxy ${'ABC'[w]} (green): ${s[0] ? 'every other galaxy moved away, and twice-as-far ones moved twice as far.' : 'press Time to let space stretch.'}`, s[0] ? 'Galaxies don\'t race through space: space itself stretches. From every galaxy, the others recede, so no galaxy is the center.' : 'Each dot is a galaxy on stretchy space.']; },
    goals: [
      { ask: 'Let space stretch and see what happens to the distances.', ok: (s) => s[0] === 1, hint: () => 'Move time forward.', yes: 'Every distance doubled: farther galaxies moved away faster.' },
      { ask: 'Watch from a different galaxy. Is there a center?', ok: (s) => s[0] === 1 && s[1] !== 0, hint: (s) => s[0] !== 1 ? 'Stretch space first (later).' : 'Change which galaxy you watch from.', yes: 'From every galaxy, all others recede: no center.' },
      { ask: 'Run the expansion backward.', ok: (s) => s[0] === 2, hint: () => 'Turn time back toward the start.', yes: 'Backward, the universe gets hotter and denser: the Big Bang.' }],
    done: 'Space is stretching everywhere at once.',
  };

  const EARLY = ['hot plasma soup', 'neutrinos fly free (~1 s)', 'helium nuclei form (minutes)', 'atoms form, light escapes (380,000 yr)', 'first stars'];
  B['o6-early'] = orderBench({
    name: 'Cosmic Timeline', items: EARLY,
    ask: 'Put the early universe\'s events in order, first to last.', why: 'It cools as it expands: particles first, nuclei, then atoms, then stars.', yes: 'Plasma → neutrinos free → helium nuclei → atoms and the CMB → first stars.',
    extra: [{ n: 'Fog', v: ['free electrons (light trapped)', 'neutral atoms (light travels)'] }],
    build(K, g) { const fog = K.sph(g, .6, 0xffb84d, 0, -.6, 0, { op: .7 }); const ray = K.line(g, [[-1.6, -.6, 0], [1.6, -.6, 0]], 0xffffff, .9); return { fog, ray }; },
    view(s, R, Bn) { const clear = s[3] === 1; R.fog.material.opacity = clear ? .08 : .75; R.ray.visible = clear; return [`Row: ${Bn.data.row.length ? Bn.data.row.map((k) => EARLY[k]).join(' → ') : 'empty'}`, clear ? 'Neutral atoms: light travels freely. That released light is the cosmic microwave background.' : 'Free electrons scatter light like headlights in fog.']; },
    goals: [{ ask: 'Clear the fog so light can cross the universe.', ok: (s) => s[3] === 1, hint: () => 'Light bounces off free electrons. What changed at 380,000 years?', yes: 'When atoms formed, light escaped: the CMB.' }],
    more: {}, done: 'The first 380,000 years, in order.',
  });

  B['o6-cmb'] = {
    name: 'Microwave Sky Scanner',
    ctrls: [{ n: 'Map', v: ['raw', 'cleaned (our motion and galaxy removed)'] }, { n: 'Colours', v: ['true contrast', 'exaggerated contrast'] }, { n: 'When', v: ['when released', 'today'] }],
    build(K, g) { const map = K.screen(g, 3, 1.5, 0, -.2, .2, 600); const sat = K.group(g, 0, 1.1, .3); K.box(sat, .3, .3, .3, 0xcfc3ff, 0, 0, 0); K.box(sat, 1.1, .03, .3, 0x3a5fbf, 0, 0, 0); const dish = K.cone(sat, .2, .2, 0xffffff, 0, -.25, 0); dish.rotation.x = PI; return { map, sat }; },
    anim(R, t) { R.sat.rotation.y = t * .8; },
    view(s, R) { const clean = s[0] === 1, ex = s[1] === 1, now = s[2] === 1;
      R.map.draw((c, w, h) => { c.fillStyle = '#05030f'; c.fillRect(0, 0, w, h); c.save(); c.beginPath(); c.ellipse(w / 2, h / 2, w / 2 - 6, h / 2 - 6, 0, 0, TAU); c.clip(); const img = c.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let v = .5; if (!clean) v += .35 * (x / w - .5) + (Math.abs(y - h / 2) < 12 ? .3 : 0); const n = Math.sin(x * .09 + Math.sin(y * .07) * 3) * Math.cos(y * .11 + Math.sin(x * .05) * 2); v += (ex ? .3 : .003) * n; v = Math.max(0, Math.min(1, v)); const i = (y * w + x) * 4; img.data[i] = 60 + 195 * v; img.data[i + 1] = 80 + 100 * (1 - Math.abs(v - .5) * 2); img.data[i + 2] = 255 - 195 * v; img.data[i + 3] = 255; } c.putImageData(img, 0, 0); c.restore(); });
      return [`${clean ? 'Cleaned map' : 'Raw map: one side warmer (our own motion) and a stripe (our galaxy\'s glow)'}; ${ex ? 'colours hugely exaggerated' : 'true contrast: differences of about 1 part in 100,000 are invisible'}.`, now ? 'Today this light is about 2.7 K, stretched into microwaves by expanding space.' : 'When released, it was about as hot as a star\'s surface (about 3,000 K).']; },
    goals: [
      { ask: 'Remove the effects of our own motion and our galaxy\'s glow.', ok: (s) => s[0] === 1, hint: () => 'Clean the map.', yes: 'Cleaned: almost perfectly even in every direction.' },
      { ask: 'Make the tiny temperature differences visible.', ok: (s) => s[0] === 1 && s[1] === 1, hint: (s) => !s[0] ? 'Clean the map first.' : 'They are only about 1 part in 100,000. Exaggerate the colours.', yes: 'Denser spots became the seeds of galaxies.' },
      { ask: 'Show this light\'s temperature today.', ok: (s) => s[2] === 1, hint: () => 'Space has been stretching it ever since.', yes: 'About 2.7 kelvins: a property of this light, not of everything in space.' }],
    done: 'The CMB: an almost even glow with tiny, important ripples. (Inflation is still a hypothesis.)',
  };

  B['o6-ladder'] = {
    name: 'Distance Ladder',
    ctrls: [{ n: 'Target', v: ['a nearby star (10 light-years)', 'the Andromeda Galaxy (2.5 million ly)', 'a far galaxy (1 billion ly)'] }, { n: 'Method', v: ['parallax', 'Cepheid variable stars', 'Type Ia supernova'], start: 1 }],
    build(K, g) { const rungs = [0, 1, 2].map((i) => K.box(g, 2.6, .07, .2, [0x45d6a6, 0xffd76a, 0xff8a5c][i], 0, -.8 + i * .75, 0)); K.box(g, .08, 2.2, .2, 0xcfc3ff, -1.3, -.1, 0); K.box(g, .08, 2.2, .2, 0xcfc3ff, 1.3, -.1, 0); const tg = K.glow(g, 0xffffff, .5, .95, 0, 0, .3); return { rungs, tg }; },
    ok: [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
    view(s, R) { const t = s[0], m = s[1], ok = this.ok[t][m] === 1; R.tg.position.y = -.8 + t * .75 + .25; R.rungs.forEach((r, i) => (r.material.color.setHex(i === m ? [0x45d6a6, 0xffd76a, 0xff8a5c][i] : 0x555577)));
      const why = [['Parallax: the star shifts as Earth orbits. p < 1 arcsecond even for the nearest stars (Gaia measures them).', 'Too close for this rung: Cepheids are for galaxies.', 'Too close: you\'d need a supernova to happen in it.'], ['Parallax shifts this far are far too tiny to measure.', 'Cepheids: Leavitt\'s period–brightness rule gives true brightness; compare with how bright it looks.', 'Works only if a supernova happens there; Cepheids are the better rung.'], ['Far too far for parallax.', 'Single Cepheids are too faint to pick out this far.', 'Type Ia supernovas are bright, calibrated standard candles that reach billions of light-years.']][t][m];
      return [`${this.ctrls[0].v[t]} with ${this.ctrls[1].v[m]}: ${ok ? 'a good choice!' : 'not the right rung.'}`, why]; },
    goals: [
      { ask: 'Measure the nearby star with the right method.', ok: (s) => s[0] === 0 && s[1] === 0, hint: (s) => s[0] !== 0 ? 'Target the nearby star.' : 'Use the method based on Earth\'s yearly shift in viewpoint.', yes: 'Parallax for nearby stars.' },
      { ask: 'Measure Andromeda using pulsing stars.', ok: (s) => s[0] === 1 && s[1] === 1, hint: (s) => s[0] !== 1 ? 'Target Andromeda.' : 'Which stars pulse with a period linked to their true brightness?', yes: 'Cepheid variables, calibrated by parallax.' },
      { ask: 'Measure the far galaxy.', ok: (s) => s[0] === 2 && s[1] === 2, hint: (s) => s[0] !== 2 ? 'Target the far galaxy.' : 'You need the brightest calibrated beacon.', yes: 'Type Ia supernovas, calibrated by Cepheids: each rung rests on the one below.' }],
    done: 'Each rung of the ladder is calibrated by the rung below.',
  };

  B['o6-redshift'] = {
    name: 'Hubble Law Plotter',
    ctrls: [{ n: 'Galaxy distance', v: ['50 Mpc', '100 Mpc', '200 Mpc'] }, { n: 'Hubble constant H₀', v: ['67 (early-universe method)', '70 (round value)', '73 (Cepheid method)'] }],
    build(K, g) { const plot = K.screen(g, 2.6, 1.3, 0, .35, .2, 520); K.box(g, 3.4, .04, .12, 0x8f80d6, 0, -.85, .5); const mw = K.glow(g, 0xcfe0ff, .5, .9, -1.6, -.7, .5); const gal = K.glow(g, 0xff9a5c, .6, .95, 0, -.7, .5); const tag = K.label(g, 'you', -1.6, -.4, .5, .2); return { plot, gal }; },
    anim(R, t, Bn) { const x = -1.6 + [.8, 1.6, 3.2][Bn.st[0]]; R.gal.position.x += (x - R.gal.position.x) * .05; R.gal.material.opacity = .7 + .25 * Math.sin(t * 3); },
    view(s, R) { const d = [50, 100, 200][s[0]], H = [67, 70, 73][s[1]], v = H * d;
      R.plot.draw((c, w, h) => { c.fillStyle = '#0d0828'; c.fillRect(0, 0, w, h); c.strokeStyle = '#8f80d6'; c.lineWidth = 3; c.strokeRect(40, 10, w - 50, h - 45); const X = (x) => 40 + x / 220 * (w - 50), Y = (y) => h - 35 - y / 16000 * (h - 45); [67, 70, 73].forEach((Hh, i) => { c.strokeStyle = ['#ff7fbf', '#ffd76a', '#45d6a6'][i]; c.lineWidth = i === s[1] ? 5 : 1.5; c.beginPath(); c.moveTo(X(0), Y(0)); c.lineTo(X(220), Y(Hh * 220)); c.stroke(); }); c.fillStyle = '#fff'; c.beginPath(); c.arc(X(d), Y(v), 9, 0, TAU); c.fill(); c.font = '700 20px system-ui'; c.fillText('speed vs distance', 50, 34); });
      return [`v = H₀ × d = ${H} × ${d} = ${v.toLocaleString('en-US')} km/s.`, `Twice as far, twice as fast. The light's redshift comes from space stretching while it travels. ${s[1] !== 1 ? 'Early-universe (~67) and Cepheid (~73) methods disagree: the Hubble tension, still debated.' : ''}`]; },
    goals: [
      { ask: 'Make a galaxy recede at about 7,000 km/s.', ok: (s) => s[0] === 1 && s[1] === 1, hint: (s) => `v = H₀ × d. Now ${[67, 70, 73][s[1]] * [50, 100, 200][s[0]]} km/s.`, yes: '70 × 100 = 7,000 km/s.' },
      { ask: 'Double the distance with H₀ = 70: what happens to the speed?', ok: (s) => s[0] === 2 && s[1] === 1, hint: () => 'Keep H₀ = 70 and go to 200 Mpc.', yes: '14,000 km/s: twice as far, twice as fast.' },
      { ask: 'Set the value the 2018 early-universe method gave.', ok: (s) => s[1] === 0, hint: () => 'Planck\'s early-universe method gave about 67.', yes: 'About 67; nearby Cepheids give about 73. The tension is real research.' }],
    done: 'Hubble\'s law: v = H₀ × d.',
  };

  B['o6-budget'] = {
    name: 'Cosmic Pie',
    ctrls: [{ n: 'Spotlight slice', v: ['none', 'dark energy', 'dark matter', 'ordinary matter'] }, { n: 'Future', v: ['not run yet', 'run: dark energy stays constant'] }],
    build(K, g) { const pie = K.screen(g, 1.6, 1.6, -.8, .1, .2, 360); const gx = [0, 1, 2, 3].map((i) => K.glow(g, 0xffe6a8, .3, .9, 1, 0, 0)); return { pie, gx }; },
    view(s, R, Bn) { const parts = [['dark energy', 68, '#ff8a5c'], ['dark matter', 27, '#b58cff'], ['ordinary matter', 5, '#45d6a6']], sel = s[0] - 1;
      R.pie.draw((c, w, h) => { c.clearRect(0, 0, w, h); let a = -PI / 2; parts.forEach((p, i) => { const b = a + p[1] / 100 * TAU; c.fillStyle = p[2]; c.globalAlpha = sel < 0 || sel === i ? 1 : .3; c.beginPath(); c.moveTo(w / 2, h / 2); c.arc(w / 2, h / 2, w / 2 - 8 + (sel === i ? 6 : 0), a, b); c.fill(); a = b; }); c.globalAlpha = 1; });
      Bn.data.fut = s[1];
      return [sel < 0 ? 'Today\'s standard model: about 68% dark energy, 27% dark matter, 5% ordinary matter.' : `${parts[sel][0]}: about ${parts[sel][1]}%. ${['It speeds up the expansion; nobody knows yet what it is.', 'Unseen mass revealed by its gravity.', 'Atoms and plasma: stars, planets, gas, you.'][sel]}`, s[1] ? 'If dark energy stays constant, expansion goes on forever and distant galaxies drift out of view. Still being tested.' : 'Found in 1998: distant Type Ia supernovas looked dimmer than expected; the expansion is speeding up.']; },
    anim(R, t, Bn) { R.gx.forEach((g2, i) => { const f = Bn.data.fut ? 1 + (t * .2 % 1) * 1.5 : 1; g2.position.set(1 + Math.cos(i * 1.6) * .3 * f, Math.sin(i * 1.6) * .3 * f, 0); }); },
    goals: [
      { ask: 'Spotlight the biggest part of the universe.', ok: (s) => s[0] === 1, hint: () => 'It is not anything made of atoms.', yes: 'Dark energy, about 68%.' },
      { ask: 'Spotlight everything made of atoms.', ok: (s) => s[0] === 3, hint: () => 'Stars, planets, gas, you: ordinary matter.', yes: 'Only about 5% of the total.' },
      { ask: 'Run the future if dark energy stays constant.', ok: (s) => s[1] === 1, hint: () => 'Turn the Future dial.', yes: 'Expansion forever, if dark energy stays constant: still being tested.' }],
    done: 'Mostly dark energy and dark matter; a little of what we are made of.',
  };

  /* =============================== ORBIT 7: MATH AND ENGINEERING =============================== */
  B['o7-light'] = {
    name: 'Light Stopwatch',
    ctrls: [{ n: 'Find', v: ['light time from the Moon', 'light time from the Sun', 'size of a light-year', 'Earth\'s orbital speed'] }],
    build(K, g) { const a = K.sph(g, .25, 0x3d7fd6, 1.5, 0, 0), b = K.sph(g, .3, 0xffd76a, -1.5, 0, 0, { em: 0xffb84d, ei: .5 }); const dot = K.sph(g, .07, 0xffffff, 0, 0, 0, { basic: true }); const ring = K.torus(g, 1.1, .01, 0xcfc3ff, 0, 0, 0, { basic: true, op: .4 }); ring.rotation.x = PI / 2; return { a, b, dot, ring }; },
    view(s, R) { R.ring.visible = s[0] === 3; R.b.material.color.setHex([0xcfc3ff, 0xffd76a, 0xffffff, 0xffd76a][s[0]]);
      return [['t = d ÷ v = 384,000 km ÷ 300,000 km/s ≈ 1.3 s', 't = d ÷ v = 150,000,000 km ÷ 300,000 km/s = 500 s (about 8.3 minutes)', 'd = v × t = 300,000 km/s × 31,500,000 s ≈ 9.5 trillion km', 'v = d ÷ t = (2π × 150,000,000 km) ÷ 31,500,000 s ≈ 30 km/s'][s[0]], 'Units must match: km/s × s gives km.']; },
    anim(R, t, Bn) { if (Bn.st[0] === 3) { R.a.position.set(Math.cos(t * .5) * 1.1, 0, Math.sin(t * .5) * 1.1); R.b.position.set(0, 0, 0); } else { R.a.position.set(1.5, 0, 0); R.b.position.set(-1.5, 0, 0); } const f = (t * .5) % 1; R.dot.position.set(-1.5 + 3 * f, 0, 0); R.dot.visible = Bn.st[0] !== 3; },
    goals: [
      { ask: 'Find how long sunlight takes to reach Earth.', ok: (s) => s[0] === 1, hint: () => 'Divide the Sun\'s distance by light\'s speed.', yes: '500 seconds: about 8.3 minutes.' },
      { ask: 'Find the size of a light-year.', ok: (s) => s[0] === 2, hint: () => 'Distance = speed × time, with a year in seconds.', yes: 'About 9.5 trillion km.' },
      { ask: 'Find how fast Earth moves around the Sun.', ok: (s) => s[0] === 3, hint: () => 'Speed = the orbit\'s length ÷ one year.', yes: 'About 30 km/s.' }],
    done: 'distance = speed × time, with matching units.',
  };

  B['o7-forces'] = {
    name: 'Force Calculator',
    ctrls: [{ n: 'Mass m₁', v: ['×1', '×2'] }, { n: 'Mass m₂', v: ['×1', '×2'] }, { n: 'Distance r', v: ['×1', '×2', '×3'] }, { n: 'Planet', v: ['Earth', 'same mass, twice the radius', 'twice the mass, same radius'] }],
    build(K, g) { const a = K.sph(g, .25, 0x5aaeff, -.8, .4, 0), b = K.sph(g, .25, 0xff7fbf, .8, .4, 0); const arr = K.box(g, 1, .05, .05, 0xffd76a, 0, .4, 0, { basic: true }); const pl = K.sph(g, .3, 0x3d7fd6, 0, -.8, 0); return { a, b, arr, pl }; },
    view(s, R) { const m1 = s[0] + 1, m2 = s[1] + 1, r = s[2] + 1, F = m1 * m2 / (r * r); R.a.scale.setScalar(m1 === 2 ? 1.26 : 1); R.b.scale.setScalar(m2 === 2 ? 1.26 : 1); R.a.position.x = -.4 * r - .2; R.b.position.x = .4 * r + .2; R.arr.scale.x = Math.max(.1, F / 2); R.pl.scale.setScalar([1, 2, 1.1][s[3]]);
      const esc = 11.2 * Math.sqrt([1, .5, 2][s[3]]);
      return [`F = G m₁ m₂ ÷ r² → ${m1} × ${m2} ÷ ${r}² = ${F === Math.round(F) ? F : (F < 1 ? '1/' + Math.round(1 / F) : F.toFixed(2))} × the starting pull.`, `Escape speed v = √(2GM ÷ r): ${this.ctrls[3].v[s[3]]} → about ${esc.toFixed(1)} km/s (Earth: 11.2).`]; },
    goals: [
      { ask: 'Make the pull 4 times stronger.', ok: (s) => s[0] === 1 && s[1] === 1 && s[2] === 0, hint: (s) => s[2] ? 'Keep the distance at ×1.' : 'Doubling one mass doubles the pull. What about both?', yes: '2 × 2 = 4 times stronger.' },
      { ask: 'Make the pull one-ninth of the start.', ok: (s) => s[0] === 0 && s[1] === 0 && s[2] === 2, hint: () => 'Masses back to ×1; the pull goes as 1 ÷ r².', yes: '3² = 9: one-ninth the pull.' },
      { ask: 'Raise the escape speed above Earth\'s.', ok: (s) => s[3] === 2, hint: (s) => s[3] === 1 ? 'A bigger radius with the same mass lowers it.' : 'More mass packed into the same size.', yes: 'Twice the mass, same radius: about 15.8 km/s.' }],
    done: 'F = m × a, F = G m₁ m₂ ÷ r², v = √(2GM ÷ r).',
  };

  B['o7-orbitmath'] = {
    name: 'Kepler Calculator',
    ctrls: [{ n: 'Semimajor axis a', v: ['1 AU', '4 AU', '9 AU'] }, { n: 'Parallax p', v: ['0.77″', '0.5″', '0.1″'] }],
    build(K, g) { const sun = K.sph(g, .14, 0xffd76a, -.8, 0, 0, { em: 0xffb84d, ei: .7 }); const orb = K.torus(g, .5, .01, 0xcfc3ff, -.8, 0, 0, { basic: true }); orb.rotation.x = PI / 2; const pl = K.sph(g, .07, 0x5aaeff, 0, 0, 0); const star = K.glow(g, 0xffffff, .4, .9, 1.3, 0, 0); return { orb, pl, star }; },
    view(s, R) { const a = [1, 4, 9][s[0]], P = Math.pow(a, 1.5), p = [.77, .5, .1][s[1]], d = 1 / p; R.orb.scale.setScalar([.8, 1.4, 2][s[0]] * .7); R.star.position.x = .6 + d * .12;
      return [`P² = a³: a = ${a} → a³ = ${a ** 3} → P = √${a ** 3} = ${P} year${P === 1 ? '' : 's'}.`, `Distance = 1 ÷ p = 1 ÷ ${p} = ${+d.toFixed(2)} parsecs${s[1] === 0 ? ' (about Proxima Centauri)' : ''}.`]; },
    anim(R, t, Bn) { const r = [.8, 1.4, 2][Bn.st[0]] * .35, sp = 1 / Math.pow([1, 4, 9][Bn.st[0]], 1.5); R.pl.position.set(-.8 + Math.cos(t * sp * 2) * r, 0, Math.sin(t * sp * 2) * r); },
    goals: [
      { ask: 'Find the orbit with an 8-year period.', ok: (s) => s[0] === 1, hint: (s) => `P = a^1.5. Now ${Math.pow([1, 4, 9][s[0]], 1.5)} years.`, yes: '4³ = 64 = 8²: P = 8 years.' },
      { ask: 'Find the orbit with a 27-year period.', ok: (s) => s[0] === 2, hint: () => 'P² = 729: which a has a³ = 729?', yes: 'a = 9 AU: 9³ = 729 = 27².' },
      { ask: 'Make the star exactly 10 parsecs away.', ok: (s) => s[1] === 2, hint: () => 'd = 1 ÷ p. Which parallax gives 10?', yes: '1 ÷ 0.1″ = 10 parsecs.' }],
    done: 'P² = a³ and d = 1 ÷ p.',
  };

  B['o7-starlight'] = {
    name: 'Star Power Dial',
    ctrls: [{ n: 'Radius', v: ['×1 (the Sun)', '×2'] }, { n: 'Temperature', v: ['5,800 K', '11,600 K', '2,900 K'] }],
    build(K, g) { const st = K.sph(g, .4, 0xffffff, -.8, 0, 0, { em: 0xffffff, ei: .4 }); const halo = K.glow(g, 0xffffff, 1.5, .5, -.8, 0, 0); const bar = K.box(g, .3, 1, .3, 0xffd76a, 1.1, -.6, 0, { em: 0xffd76a, ei: .3 }); return { st, halo, bar }; },
    view(s, R) { const Rr = s[0] + 1, T = [5800, 11600, 2900][s[1]], L = Rr * Rr * Math.pow(T / 5800, 4), lam = 2900 / T; const c = K.tcol(T); R.st.material.color.setHex(c); R.st.material.emissive.setHex(c); R.halo.material.color.setHex(c); R.st.scale.setScalar(Rr === 2 ? 1.6 : 1); R.halo.scale.setScalar(1.5 * Math.min(4, Math.cbrt(L)) + .3); R.bar.scale.y = Math.min(6, .2 + Math.log2(L + 1) * .45); R.bar.position.y = -1.1 + R.bar.scale.y / 2;
      return [`L ∝ R² T⁴ = ${Rr}² × (${T.toLocaleString('en-US')} ÷ 5,800)⁴ = ${L >= 1 ? +L.toFixed(2) : '1/' + Math.round(1 / L)} × the Sun.`, `Wien: λpeak ≈ 2,900 ÷ ${T.toLocaleString('en-US')} K ≈ ${+lam.toFixed(2)} µm${lam > .75 ? ' (infrared)' : lam < .38 ? ' (ultraviolet)' : ' (visible)'}. Use kelvins, never °C.`]; },
    goals: [
      { ask: 'Make the star 4 times as luminous as the Sun.', ok: (s) => s[0] === 1 && s[1] === 0, hint: (s) => s[1] ? 'Keep the Sun\'s temperature.' : 'Double the radius: 2² = 4 times the glowing area.', yes: '2² = 4: four times the area, four times the power.' },
      { ask: 'Make it 16 times as luminous with the Sun\'s radius.', ok: (s) => s[0] === 0 && s[1] === 1, hint: () => 'Temperature counts to the 4th power: 2⁴ = 16.', yes: 'Double the temperature: 2⁴ = 16 times the power.' },
      { ask: 'Make its light peak at about 1 micrometre (infrared).', ok: (s) => s[1] === 2, hint: () => 'λpeak ≈ 2,900 ÷ T. Which T gives 1?', yes: '2,900 ÷ 2,900 K = 1 µm.' }],
    done: 'L ∝ R²T⁴ and λpeak ≈ 2,900 ÷ T.',
  };

  B['o7-scales'] = {
    name: 'Units and Brightness Bench',
    ctrls: [{ n: 'Thermometer', v: ['100 °C', '0 °C', '−270 °C'] }, { n: 'Lamp distance', v: ['×1', '×3', '×10'] }, { n: 'Magnitude gap', v: ['1', '5', '10'] }],
    build(K, g) { const lamp = K.glow(g, 0xffe6a8, .8, .95, -1.5, .4, 0); const card = K.box(g, .05, .5, .5, 0xffffff, 0, .4, 0, { em: 0xffffff, ei: .5 }); const th = K.cyl(g, .06, .06, 1.2, 0xff4d6d, 1.4, -.4, 0, { em: 0xff4d6d, ei: .3 }); return { lamp, card, th }; },
    view(s, R) { const C = [100, 0, -270][s[0]], Kv = C + 273, d = [1, 3, 10][s[1]], m = [1, 5, 10][s[2]], ratio = Math.pow(100, m / 5); R.card.position.x = -1.5 + .35 * d; R.card.material.emissiveIntensity = .5 / (d * d); R.th.scale.y = Math.max(.05, (C + 273) / 373);
      return [`${C} °C = ${Kv} K (add 273). Lamp ×${d} away: the card gets 1/${d * d} as much light ("one-${['', '', '', 'ninth', '', '', '', '', '', '', 'hundredth'][d] || d * d + 'th'} as bright").`, `A ${m}-magnitude gap = ${ratio >= 10 ? Math.round(ratio).toLocaleString('en-US') : ratio.toFixed(1)}× in brightness (5 magnitudes = exactly 100×).`]; },
    goals: [
      { ask: 'Set the thermometer to about the cosmic background\'s temperature.', ok: (s) => s[0] === 2, hint: () => 'The CMB is about 2.7 K. Subtract 273 to get °C.', yes: '−270 °C ≈ 3 K, close to the CMB\'s 2.7 K.' },
      { ask: 'Make the card one-ninth as bright.', ok: (s) => s[1] === 1, hint: () => 'Brightness goes as 1 ÷ distance².', yes: '3² = 9: one-ninth as bright.' },
      { ask: 'Find the magnitude gap that means exactly 100× brighter.', ok: (s) => s[2] === 1, hint: () => 'One special gap gives exactly 100.', yes: '5 magnitudes = 100×.' }],
    done: 'Kelvins, inverse squares and magnitudes.',
  };

  B['o7-redshift'] = {
    name: 'Redshift Ruler',
    ctrls: [{ n: 'Hydrogen line measured at', v: ['656.3 nm (rest)', '649.7 nm', '662.9 nm', '669.4 nm'] }],
    build(K, g) { const scr = K.screen(g, 3.4, .7, 0, .55, .2, 680); const prism = K.cone(g, .35, .6, 0xbadfff, 0, -.6, .3, { op: .7 }); prism.rotation.z = PI / 2; const gal = K.glow(g, 0xffffff, .7, .95, -1.4, -.6, .3); const beam = K.line(g, [[-1.2, -.6, .3], [-.3, -.6, .3]], 0xffffff, .8); const fan = [0, 1, 2].map((i) => K.line(g, [[.3, -.6, .3], [1.6, -.9 + i * .3, .3]], [0xff4d4d, 0x45d6a6, 0x5aaeff][i], .9)); return { scr, gal }; },
    view(s, R) { const L = [656.3, 649.7, 662.9, 669.4][s[0]], z = (L - 656.3) / 656.3, v = 299792 * z, d = v / 70;
      R.gal.material.color.setHex([0xffffff, 0xb8d0ff, 0xffd0b0, 0xffa080][s[0]]);
      R.scr.draw((c, w, h) => { for (let x = 0; x < w; x++) { c.fillStyle = K.hex(K.wcol(600 + 100 * x / w)); c.fillRect(x, 0, 1, h); } const X = (nm) => (nm - 600) / 100 * w; c.fillStyle = '#000'; c.fillRect(X(L) - 3, 0, 6, h); c.fillStyle = '#fff'; c.fillRect(X(656.3) - 1, 0, 2, h * .3); c.font = '700 22px system-ui'; c.fillText('rest 656.3 nm', X(656.3) + 6, 24); });
      return [`z = Δλ ÷ λ = (${L} − 656.3) ÷ 656.3 = ${z.toFixed(3)} → v ≈ c × z ≈ ${Math.round(v).toLocaleString('en-US')} km/s${z < 0 ? ' (toward us: blueshift)' : ''}.`, z > 0 ? `Hubble's law with H₀ = 70: d = v ÷ H₀ ≈ ${Math.round(d)} Mpc. (Low-redshift shortcut only.)` : 'At rest: no shift.']; },
    goals: [
      { ask: 'Make z = 0.01.', ok: (s) => s[0] === 2, hint: (s) => `z = Δλ ÷ λ. 0.01 × 656.3 = 6.6 nm of shift. Now z = ${(([656.3, 649.7, 662.9, 669.4][s[0]] - 656.3) / 656.3).toFixed(3)}.`, yes: '6.6 ÷ 656.3 = 0.010: about 3,000 km/s.' },
      { ask: 'Make the galaxy recede at about 6,000 km/s.', ok: (s) => s[0] === 3, hint: () => 'v ≈ c × z: you need z ≈ 0.02.', yes: 'z = 0.02 → about 6,000 km/s → about 86 Mpc.' },
      { ask: 'Make the line show something coming toward us.', ok: (s) => s[0] === 1, hint: () => 'Toward us, waves squish shorter.', yes: 'A shorter wavelength: blueshift, negative z.' }],
    done: 'z = Δλ ÷ λ and v ≈ c × z for nearby galaxies.',
  };

  B['o7-energy'] = {
    name: 'Energy Converter',
    ctrls: [{ n: 'Formula', v: ['E = mc²', 'E = h × f', 'r = 2GM ÷ c²'] }, { n: 'Amount', v: ['×1', '×2', '×10'] }],
    build(K, g) { const box = K.box(g, .5, .5, .5, 0xffd76a, -1, 0, 0, { em: 0xffb84d, ei: .3 }); const ph = K.glow(g, 0xff4d4d, .5, .95, -1, 0, 0); const bh = K.sph(g, .2, 0x000000, -1, 0, 0, { basic: true }); const out = K.box(g, .3, 1, .3, 0x45d6a6, 1, -.6, 0, { em: 0x45d6a6, ei: .3 }); return { box, ph, bh, out }; },
    view(s, R) { const f = s[0], k = [1, 2, 10][s[1]]; R.box.visible = f === 0; R.ph.visible = f === 1; R.bh.visible = f === 2; R.ph.material.color.setHex(k === 1 ? 0xff4d4d : k === 2 ? 0x8a5cff : 0xffffff); R.bh.scale.setScalar(k === 10 ? 2.2 : k === 2 ? 1.3 : 1); R.out.scale.y = k === 10 ? 2.5 : k === 2 ? 1.4 : .8;
      if (f === 0) return [`E = mc²: ${k} g of mass → ${(9e13 * k).toExponential(1).replace('e+', ' × 10^')} J.`, 'c² is enormous: the Sun turns about 4 million tonnes of mass into energy every second.'];
      if (f === 1) return [`E = h × f with f = ${k}× that of red light (4.3 × 10^14 Hz): E = ${(1.78 * k).toFixed(2)} eV per photon.`, 'Higher frequency, more energy per photon: blue beats red, UV beats blue.'];
      return [`r = 2GM ÷ c²: a ${k}-Sun black hole has a ${(2.95 * k).toFixed(1)} km event horizon.`, 'r grows in direct proportion to M (simple, non-spinning black hole).']; },
    goals: [
      { ask: 'With E = mc², double the energy.', ok: (s) => s[0] === 0 && s[1] === 1, hint: (s) => s[0] ? 'Choose E = mc².' : 'E is proportional to m.', yes: 'Double the mass, double the energy.' },
      { ask: 'Make a black hole with a horizon about 29.5 km across in radius.', ok: (s) => s[0] === 2 && s[1] === 2, hint: (s) => s[0] !== 2 ? 'Choose r = 2GM ÷ c².' : '1 Sun gives 2.95 km. How many Suns for 29.5?', yes: '10 Suns → 29.5 km: r ∝ M.' },
      { ask: 'Give a photon twice the energy of red light.', ok: (s) => s[0] === 1 && s[1] === 1, hint: (s) => s[0] !== 1 ? 'Choose E = h × f.' : 'E ∝ f.', yes: 'Twice the frequency, twice the energy.' }],
    done: 'E = mc², E = hf, r = 2GM ÷ c².',
  };

  /* =============================== ORBIT 8: RESEARCH =============================== */
  B['o8-balance'] = {
    name: 'Star Balance Scale',
    ctrls: [{ n: 'Core fusion', v: ['slowed a little', 'balanced', 'sped up a little'] }, { n: 'Star mass', v: ['1 Sun', '5 Suns'] }, { n: 'Spectral class', v: ['O', 'B', 'A', 'F', 'G', 'K', 'M'] }],
    build(K, g) { const st = K.sph(g, .55, 0xffd76a, 0, 0, 0, { em: 0xffb84d, ei: .3, op: .9 }); const ins = [0, 1, 2, 3].map((i) => { const c = K.cone(g, .08, .25, 0xff7fbf, 0, 0, 0, { basic: true }); return c; }); const outs = [0, 1, 2, 3].map((i) => K.cone(g, .08, .25, 0x7de0ff, 0, 0, 0, { basic: true })); return { st, ins, outs }; },
    view(s, R) { const f = s[0] - 1, M = s[1] ? 5 : 1, cls = 'OBAFGKM'[s[2]]; R.st.scale.setScalar(1 - f * .12); R.st.material.color.setHex([0x9bb0ff, 0xaabfff, 0xcad7ff, 0xf8f7ff, 0xfff4ea, 0xffd2a1, 0xffcc6f][s[2]]);
      [R.ins, R.outs].forEach((set, k) => set.forEach((c, i) => { const a = i * PI / 2, r = k ? .85 : .75; c.position.set(Math.cos(a) * r, Math.sin(a) * r, 0); c.rotation.z = a + (k ? -PI / 2 : PI / 2); c.scale.setScalar(k ? 1 + f * .3 : 1); }));
      const life = 10 * Math.pow(M, -2.5);
      return [f === 0 ? 'Balanced: inward gravity equals outward pressure in every layer.' : f < 0 ? 'Fusion slowed: pressure drops, the core squeezes and heats, and fusion speeds back up.' : 'Fusion sped up: pressure rises, the core expands and cools, and fusion slows back down.', `${M} Sun${M > 1 ? 's' : ''}: ${M > 1.3 ? 'the CNO cycle (hotter core)' : 'mostly the proton–proton chain'}; lifetime about ${life >= 1 ? life + ' billion' : Math.round(life * 1000) + ' million'} years. Class ${cls}${cls === 'G' ? ' (like the Sun)' : ''}.`]; },
    goals: [
      { ask: 'Set the star in steady balance.', ok: (s) => s[0] === 1, hint: () => 'Gravity in, pressure out: neither should win.', yes: 'Hydrostatic balance: a thermostat keeps it steady.' },
      { ask: 'Give the star a core hot enough for the CNO cycle.', ok: (s) => s[1] === 1, hint: () => 'Above about 1.3 Sun masses, the CNO cycle takes over.', yes: '5 Suns: CNO cycle, and only about 180 million years of life.' },
      { ask: 'Set the Sun\'s spectral class.', ok: (s) => s[2] === 4, hint: (s) => `O B A F G K M runs hottest to coolest. Now: ${'OBAFGKM'[s[2]]}.`, yes: 'The Sun is a G star.' }],
    done: 'Gravity vs pressure, fusion routes, classes and lifetimes.',
  };

  B['o8-remnants'] = {
    name: 'Pressure Press',
    ctrls: [{ n: 'Core mass', v: ['0.6 Sun', '1.2 Suns', '1.6 Suns', '3 Suns'] }, { n: 'Glow of infalling gas', v: ['gentle', 'at the Eddington limit', 'beyond it'] }],
    build(K, g) { const core = K.sph(g, .5, 0xffffff, -.7, 0, 0, { em: 0xcfe0ff, ei: .4 }); const press = K.box(g, 1.2, .15, 1.2, 0x8f80d6, -.7, .9, 0); const gas = [0, 1, 2, 3, 4, 5].map((i) => K.sph(g, .05, 0xffa94b, 0, 0, 0, { basic: true })); const src = K.sph(g, .15, 0xffffff, 1.2, 0, 0, { em: 0xffffff, ei: .8 }); return { core, press, gas, src }; },
    view(s, R, Bn) { const m = [.6, 1.2, 1.6, 3][s[0]], kind = m <= 1.4 ? 'wd' : m <= 2.2 ? 'ns' : 'bh'; R.core.scale.setScalar(kind === 'wd' ? 1 - (m - .6) * .4 : kind === 'ns' ? .3 : .15); R.core.material.color.setHex(kind === 'bh' ? 0x000000 : kind === 'ns' ? 0xb8f0ff : 0xffffff); R.press.position.y = .9 - (kind === 'wd' ? 0 : .4); Bn.data.ed = s[1];
      return [kind === 'wd' ? `${m} Suns: a white dwarf held up by electron degeneracy pressure (no two electrons share a state).` : kind === 'ns' ? `${m} Suns: over the 1.4 Chandrasekhar limit, electrons and protons merge: a neutron star held up by neutron pressure and the strong force.` : '3 Suns: probably too heavy for neutron pressure; the true maximum (over 2 Suns) is uncertain. It likely collapses to a black hole.', ['Gentle glow: gas keeps falling in.', 'At the Eddington limit, the push of light balances gravity.', 'Beyond it, light pressure blows infalling gas away.'][s[1]]]; },
    anim(R, t, Bn) { const out = Bn.data.ed === 2; R.gas.forEach((g2, i) => { const f = (t * .5 + i / 6) % 1, r = out ? .25 + f * .8 : 1.05 - f * .8, a = i; g2.position.set(1.2 + Math.cos(a) * r, Math.sin(a) * r, 0); }); },
    goals: [
      { ask: 'Make a white dwarf right below the limit.', ok: (s) => s[0] === 1, hint: (s) => s[0] === 0 ? 'Push the mass up, but stay under the limit.' : 'That is over the 1.4 Sun-mass limit.', yes: '1.2 Suns: still a white dwarf, under the Chandrasekhar limit.' },
      { ask: 'Push past the Chandrasekhar limit.', ok: (s) => s[0] === 2, hint: () => 'The limit is about 1.4 Sun masses. Go just over it.', yes: 'A neutron star.' },
      { ask: 'Make light push infalling gas away.', ok: (s) => s[1] === 2, hint: () => 'Go past the Eddington limit.', yes: 'Beyond the Eddington limit, radiation pressure beats gravity.' }],
    done: 'Degeneracy pressure, the 1.4 limit and the Eddington limit.',
  };

  B['o8-messengers'] = {
    name: 'Multi-Messenger Observatory',
    ctrls: [{ n: 'Source', v: ['two black holes merging', 'two neutron stars merging'] }, { n: 'Instruments on', v: ['LIGO lasers only', 'LIGO + gamma-ray satellite', 'LIGO + gamma rays + telescopes'] }],
    build(K, g) { const armX = K.box(g, 1.6, .06, .1, 0xcfc3ff, -.2, -.8, 0); const armZ = K.box(g, .1, .06, 1.6, 0xcfc3ff, -1, -.8, .8); const a = K.sph(g, .12, 0x000000, .9, .5, 0), b = K.sph(g, .12, 0x000000, .9, .5, 0); const flash = K.glow(g, 0xb8f0ff, .9, 0, .9, .5, 0); const kn = K.glow(g, 0xff8a5c, .7, 0, .9, .5, 0); return { armX, armZ, a, b, flash, kn }; },
    view(s, R, Bn) { const ns = s[0] === 1, ins = s[1]; Bn.data.ns = ns; R.a.material.color.setHex(ns ? 0xb8f0ff : 0x000000); R.b.material.color.setHex(ns ? 0xb8f0ff : 0x000000); R.flash.material.opacity = ns && ins >= 1 ? .9 : 0; R.kn.material.opacity = ns && ins === 2 ? .8 : 0;
      return [`${ns ? 'Neutron stars' : 'Black holes'} merging: LIGO's 4 km arms stretch and squeeze as the gravitational wave passes.`, ns ? (ins === 0 ? 'Only the wave is recorded.' : ins === 1 ? 'About 1.7 s after the wave, a gamma-ray burst (as on August 17, 2017).' : 'Telescopes find a kilonova about 130 million light-years away: fresh heavy elements like gold.') : 'Black holes merging: a strong wave but, as expected, no light.']; },
    anim(R, t) { const k = Math.sin(t * 6) * .12; R.armX.scale.x = 1 + k; R.armZ.scale.z = 1 - k; const a = t * 4; R.a.position.set(.9 + Math.cos(a) * .2, .5, Math.sin(a) * .2); R.b.position.set(.9 - Math.cos(a) * .2, .5, -Math.sin(a) * .2); },
    goals: [
      { ask: 'Catch a merger that also gives a flash of gamma rays.', ok: (s) => s[0] === 1 && s[1] >= 1, hint: (s) => s[0] !== 1 ? 'Black hole mergers give no light. Try neutron stars.' : 'Switch on the gamma-ray satellite.', yes: 'Waves, then gamma rays 1.7 s later: two messengers.' },
      { ask: 'Find where the gold was made.', ok: (s) => s[0] === 1 && s[1] === 2, hint: () => 'Telescopes must find the glowing aftermath: a kilonova.', yes: 'The kilonova made heavy elements by rapid neutron capture.' }],
    done: 'One event, many messengers: waves, gamma rays, visible light.',
  };

  B['o8-blackholes'] = {
    name: 'Accretion Disk Rig',
    ctrls: [{ n: 'Gas supply', v: ['none', 'some', 'lots'] }, { n: 'Magnetic field', v: ['weak', 'strong and twisted'] }, { n: 'View', v: ['from the side', 'Earth-sized radio telescope'] }],
    build(K, g) { const bh = K.sph(g, .25, 0x000000, 0, 0, 0, { basic: true }); const disk = K.ring(g, .32, 1.1, 0xffa94b, 0, 0, 0, { op: .9 }); disk.rotation.x = PI / 2.15; const jets = K.group(g); K.cyl(jets, .02, .07, 1.5, 0x7de0ff, 0, .9, 0, { basic: true, op: .85 }); K.cyl(jets, .07, .02, 1.5, 0x7de0ff, 0, -.9, 0, { basic: true, op: .85 }); const ringv = K.ring(g, .3, .6, 0xffa94b, 0, 0, .3, { op: .9 }); return { bh, disk, jets, ringv }; },
    view(s, R) { const gas = s[0], field = s[1] === 1, eht = s[2] === 1; R.disk.visible = gas > 0 && !eht; R.disk.material.color.setHex(gas === 2 ? 0xb8f0ff : 0xffa94b); R.jets.visible = gas > 0 && field && !eht; R.ringv.visible = eht && gas > 0;
      return [gas ? `Gas swirls into a disk, rubs and squeezes, and heats up${gas === 2 ? ': the inner disk shines in X-rays' : ''}.${field && gas ? ' Twisted magnetic fields launch jets from just outside the event horizon.' : ''}` : 'No gas: nothing glows. A black hole alone gives off no light we have seen.', eht ? 'An Earth-sized radio telescope sees a glowing ring around a dark shadow (EHT, 2019). Hawking radiation: predicted in 1974, never observed.' : 'Hawking radiation is predicted, far too faint to detect so far.']; },
    anim(R, t) { R.disk.rotation.z = t * 2.5; },
    goals: [
      { ask: 'Make the inner disk shine in X-rays.', ok: (s) => s[0] === 2 && s[2] === 0, hint: (s) => s[2] ? 'View it from the side.' : 'Feed it lots of gas.', yes: 'Lots of gas, rubbing and squeezing: X-ray hot.' },
      { ask: 'Launch jets.', ok: (s) => s[0] > 0 && s[1] === 1 && s[2] === 0, hint: (s) => !s[0] ? 'Jets need infalling gas.' : s[2] ? 'View it from the side.' : 'Jets need strong, twisted magnetic fields.', yes: 'Jets start just outside the event horizon.' },
      { ask: 'See the shadow like the 2019 image.', ok: (s) => s[0] > 0 && s[2] === 1, hint: (s) => !s[0] ? 'With no gas, there is nothing to glow around the shadow.' : 'Use the Earth-sized radio telescope.', yes: 'A bright ring around a dark shadow.' }],
    done: 'Black holes are dark; their surroundings are some of the brightest places in the universe.',
  };

  B['o8-exoplanets'] = {
    name: 'Exoplanet Detective',
    ctrls: [{ n: 'Planet', v: ['Earth-mass', 'Jupiter-mass'] }, { n: 'Method', v: ['radial-velocity wobble', 'transit spectrum'] }, { n: 'Air', v: ['no atmosphere', 'water vapour', 'methane'] }, { n: 'Orbit', v: ['too close', 'habitable zone', 'too far'] }],
    build(K, g) { const st = K.sph(g, .4, 0xffd76a, 0, 0, 0, { em: 0xffb84d, ei: .5 }); const pl = K.sph(g, .1, 0x5aaeff, 0, 0, 0); const hz = K.torus(g, 1.1, .12, 0x45d6a6, 0, 0, 0, { basic: true, op: .25 }); hz.rotation.x = PI / 2; const spec = K.screen(g, 2.4, .5, 0, -1.1, .5, 480); return { st, pl, hz, spec }; },
    view(s, R, Bn) { const jup = s[0] === 1, rv = s[1] === 0, air = s[2], orb = s[3]; R.pl.scale.setScalar(jup ? 2.4 : 1); Bn.data.r = [.6, 1.1, 1.6][orb]; Bn.data.jup = jup;
      R.spec.draw((c, w, h) => { for (let x = 0; x < w; x++) { c.fillStyle = K.hex(K.wcol(400 + 350 * x / w)); c.fillRect(x, 0, 1, h); } if (!rv && air) { c.fillStyle = 'rgba(0,0,0,.75)'; (air === 1 ? [.55, .8] : [.35, .7, .9]).forEach((f) => c.fillRect(f * w - 4, 0, 8, h)); } });
      return [rv ? `Wobble: the star circles the shared center of mass. ${jup ? 'A Jupiter-mass planet: a big wobble (about 13 m/s for a Sun-like star).' : 'An Earth-mass planet: a tiny wobble (about 0.1 m/s).'}` : `Transit spectrum: ${air ? `dark bands where ${['', 'water vapour', 'methane'][air]} soaks up starlight.` : 'no atmosphere, no extra dark bands.'}`, `Orbit: ${['too close: too hot for liquid surface water.', 'in the habitable zone: liquid water could exist on the surface. That does not mean there is water or life.', 'too far: too cold for liquid surface water.'][orb]}`]; },
    anim(R, t, Bn) { const r = Bn.data.r || 1.1, a = t * .6; R.pl.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); const wob = Bn.st[1] === 0 ? (Bn.data.jup ? .08 : .015) : 0; R.st.position.set(-Math.cos(a) * wob, 0, -Math.sin(a) * wob); },
    goals: [
      { ask: 'Make the star wobble as much as possible.', ok: (s) => s[0] === 1 && s[1] === 0, hint: (s) => s[1] ? 'Use the radial-velocity method.' : 'A heavier planet pulls its star more.', yes: 'A Jupiter-mass planet makes a big, regular wobble.' },
      { ask: 'Detect water vapour in the planet\'s air.', ok: (s) => s[1] === 1 && s[2] === 1, hint: (s) => s[1] !== 1 ? 'Gases are found from starlight filtered through the air during a transit.' : 'Give the planet water vapour.', yes: 'Water vapour absorbs its own colours of starlight.' },
      { ask: 'Place the planet where liquid surface water could exist.', ok: (s) => s[3] === 1, hint: () => 'Not too hot, not too cold.', yes: 'The habitable zone: possible, not promised.' }],
    done: 'Wobbles, transit spectra and the habitable zone.',
  };

  B['o8-clues'] = sortBench({
    name: 'Claim Checker', bins: ['measured', 'proposed explanation'], ask: 'File each statement: is it measured, or a proposed explanation?',
    cards: [{ t: 'Outer stars in galaxies orbit faster than visible mass predicts', bin: 0 }, { t: 'Dark matter is made of WIMPs', bin: 1 }, { t: 'Dark matter is made of axions', bin: 1 }, { t: 'Galaxies prefer a spacing of about 490 million light-years', bin: 0 }, { t: 'About a quarter of early ordinary matter by mass became helium', bin: 0 }, { t: 'Cosmic inflation stretched the infant universe', bin: 1 }],
    why: 'A measurement is observed data; a candidate explains it but still needs testing.', note: 'Underground xenon detectors test proposals; finding nothing rules some out.', yes: 'Measurements are evidence; WIMPs, axions and inflation are ideas still being tested.',
    done: 'Measurements constrain ideas; ideas must be testable.',
  });

  B['o8-research'] = {
    name: 'Error Bar Lab',
    ctrls: [{ n: 'Claim', v: ['"Invisible fairies push galaxies, but no test could detect them"', '"Outer stars orbit faster than the visible mass predicts"'] }, { n: 'Error bars', v: ['large (±10)', 'small (±2)'] }, { n: 'Result B', v: ['close to A', 'far from A'] }, { n: 'Status', v: ['draft', 'peer reviewed'] }],
    build(K, g) { const plot = K.screen(g, 2.4, 1.3, 0, .35, .2, 480); const scopes = [-1.5, 1.5].map((x, i) => { const t = K.cyl(g, .12, .16, .7, i ? 0xff7fbf : 0x45d6a6, x, -.6, .3); t.rotation.z = i ? -.5 : .5; return t; }); const stamp = K.cyl(g, .25, .25, .12, 0x666688, 0, -.95, .6); return { plot, scopes, stamp }; },
    view(s, R) { R.stamp.material.color.setHex(s[3] ? 0x45d6a6 : 0x666688); R.scopes[1].rotation.z = s[2] ? -.9 : -.5; const e = s[1] ? 2 : 10, A = 50, Bv = s[2] ? 64 : 54, diff = Math.abs(Bv - A), comb = Math.sqrt(2) * e, sig = diff / comb;
      R.plot.draw((c, w, h) => { c.fillStyle = '#0d0828'; c.fillRect(0, 0, w, h); const Y = (v) => h - 20 - (v - 30) / 50 * (h - 40); [[A, '#45d6a6', w * .35], [Bv, '#ff7fbf', w * .65]].forEach(([v, col, x]) => { c.strokeStyle = col; c.lineWidth = 5; c.beginPath(); c.moveTo(x, Y(v - e)); c.lineTo(x, Y(v + e)); c.stroke(); c.fillStyle = col; c.beginPath(); c.arc(x, Y(v), 9, 0, TAU); c.fill(); }); c.fillStyle = '#fff'; c.font = '700 20px system-ui'; c.fillText(s[3] ? 'peer reviewed ✓' : 'draft', 12, 26); });
      return [`${s[0] ? 'Testable: it says what we would measure, and what would show it wrong.' : 'Untestable: no observation could ever show it wrong.'}`, `A = 50 ± ${e}, B = ${Bv} ± ${e}: difference ${diff} vs combined uncertainty ${comb.toFixed(1)} → ${sig > 3 ? 'they disagree (more than 3×)' : 'consistent within uncertainty'}. Error bars must say what they show.`]; },
    goals: [
      { ask: 'Choose the claim science can test.', ok: (s) => s[0] === 1, hint: () => 'A scientific claim says what would show it wrong.', yes: 'Testable: it predicts what we\'d measure.' },
      { ask: 'Make two results that truly disagree.', ok: (s) => s[1] === 1 && s[2] === 1, hint: (s) => !s[2] ? 'Move result B far from A.' : 'With big error bars, the difference is within the uncertainty. Measure more precisely.', yes: 'The difference is many times the combined uncertainty.' },
      { ask: 'Send the finished result through peer review.', ok: (s) => s[3] === 1, hint: () => 'Other experts check the methods before publication.', yes: 'Peer review catches many mistakes; a PhD trains you to do this research.' }],
    done: 'Testable claims, honest error bars and peer review.',
  };

  return B;
};
