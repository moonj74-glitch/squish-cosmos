# v7 claim check against authoritative reference values (Part 13.6: "use accessible ... authoritative alternatives").
# The build machine cannot open the lesson source pages (network policy), but it can install astropy from PyPI. astropy ships
# the CODATA 2022 constants, the IAU 2012 B2 / 2015 B3 nominal values and the Planck 2018 cosmology (Planck Collaboration 2020,
# A&A 641, A6, Table 2 "TT,TE,EE+lowE+lensing+BAO"). Each lesson claim below is compared with that value at the stated rounding.
# Usage: pip install astropy==8.0.2 scipy ; python3 tools/check-constants.py   -> docs/v7-constants-check.md (exit 1 if any claim fails)
import json, math, os, sys
here = os.path.dirname(os.path.abspath(__file__))
if os.environ.get('PYLIB'): sys.path.insert(0, os.environ['PYLIB'])
import astropy, astropy.constants as k, astropy.units as u
from astropy.cosmology import Planck18 as P

fix = json.load(open(os.path.join(here, 'v7-content.json'), encoding='utf8'))
text = {L['id']: ' '.join([s['cap'] for s in L['slides']] + [x for c in L.get('checks', []) for x in (c['q'], c['a'], c['ex'])]) for L in fix['lessons']}

au_km = k.au.to(u.km).value; c_kms = k.c.to(u.km / u.s).value; ly_km = (1 * u.lyr).to(u.km).value
pc_ly = (1 * u.pc).to(u.lyr).value; yr_s = (1 * u.yr).to(u.s).value
teff = 5772.0  # IAU 2015 Resolution B3 nominal solar effective temperature, K
b_um = k.b_wien.to(u.um * u.K).value
age = P.age(0).to(u.Gyr).value; t_rec = P.age(1089.9).to(u.yr).value
horizon_gly = P.comoving_distance(1e6).to(u.lyr).value / 1e9 * 2   # diameter of the observable universe today
earth_circ = 2 * math.pi * k.R_earth.to(u.km).value
v_earth = 2 * math.pi * au_km / yr_s

# [lesson, text that must appear in the lesson, reference value, lesson's value, allowed relative difference, what]
C = [
  ['o1-sun', 'about 8 minutes', au_km / c_kms / 60, 8, 0.05, 'light travel time Sun to Earth, minutes (1 AU / c)'],
  ['o1-sun', '150 million km', au_km / 1e6, 150, 0.01, 'astronomical unit, million km (IAU 2012 B2)'],
  ['o2-distance', '9.5 trillion', ly_km / 1e12, 9.5, 0.01, 'light-year, trillion km'],
  ['o3-waves', '300,000 km', c_kms, 300000, 0.001, 'speed of light, km/s (CODATA 2022)'],
  ['o3-waves', 'more than 7 times', c_kms / earth_circ, 7, None, 'times light circles Earth in 1 s (must exceed 7)'],
  ['o3-sky', 'about 1.3 seconds', 384000 / c_kms, 1.3, 0.02, 'Moon light time for 384,000 km, s'],
  ['o6-ladder', 'about 3.26 light-years', pc_ly, 3.26, 0.001, 'parsec in light-years'],
  ['o6-ladder', 'about 3.26 million light-years', pc_ly, 3.26, 0.001, 'megaparsec in million light-years'],
  ['o7-orbitmath', 'about 6.5 light-years', 2 * pc_ly, 6.5, 0.01, '2 parsecs in light-years'],
  ['o7-orbitmath', 'about 82 light-years', 25 * pc_ly, 82, 0.01, '25 parsecs in light-years'],
  ['o7-starlight', 'about 5,800 K', teff, 5800, 0.01, 'Sun surface temperature, K (IAU 2015 B3 nominal 5,772 K)'],
  ['o7-starlight', 'near 0.5 micrometers', b_um / teff, 0.5, 0.02, 'Sun peak wavelength, um (Wien b / Teff)'],
  ['o7-starlight', '2,900', b_um, 2900, 0.001, "Wien's constant, um K (CODATA 2022: 2,897.77)"],
  ['o7-light', '500 seconds', au_km / c_kms, 500, 0.002, 'light travel time 1 AU, s'],
  ['o7-light', '9.5 trillion', ly_km / 1e12, 9.5, 0.01, 'light-year, trillion km'],
  ['o6-cmb', '2.7 K', P.Tcmb0.value, 2.7, 0.01, 'CMB temperature today, K (Planck 2018 / FIRAS 2.7255)'],
  ['o7-scales', 'minus 270 degrees Celsius', P.Tcmb0.value - 273.15, -270, 0.002, 'CMB temperature, deg C'],
  ['o6-redshift', 'about 67', P.H0.value, 67, 0.01, 'Hubble constant from the early-universe (Planck 2018) method, km/s/Mpc'],
  ['o6-expanding', 'about 13.8 billion years', age, 13.8, 0.005, 'age of the universe, Gyr (Planck 2018)'],
  ['o6-redshift', 'about 93 billion light-years', horizon_gly, 93, 0.01, 'diameter of the observable universe today, Gly (Planck 2018)'],
  ['o6-early', 'about 380,000 years', t_rec, 380000, 0.03, 'age at recombination (z = 1090), years (Planck 2018)'],
]
rows, bad = [], 0
for cid, needle, ref, val, tol, what in C:
    present = needle in text.get(cid, '')
    ok = present and ((ref > val) if tol is None else abs(ref - val) <= abs(ref) * tol)
    bad += not ok
    rows.append(f"| {cid} | \"{needle}\" | {what} | {ref:,.4g} | {'ok' if ok else ('NOT IN LESSON' if not present else 'DIFFERS')} |")
md = '\n'.join([
  '# v7 constants check (authoritative reference values)', '',
  f'Run with astropy {astropy.__version__} (constants: CODATA 2022 and IAU 2012 B2 / 2015 B3 nominal values; cosmology: Planck 2018, '
  'Planck Collaboration 2020, A&A 641, A6, as packaged in astropy `Planck18`). Command: `python3 tools/check-constants.py`.', '',
  'Each row: the lesson, the wording that must appear in it, what was computed, the reference value, and the result. '
  'This supports the standard numbers in the lessons; it does not replace opening the cited pages, which the build machine cannot reach (see `docs/v7-source-check.md`).', '',
  f'**Result:** {len(C) - bad} of {len(C)} claims agree with the reference values at the lessons\' stated rounding.', '',
  '| Lesson | Wording | Quantity | Reference value | Result |', '|---|---|---|---|---|', *rows, ''])
open(os.path.join(here, '..', 'docs', 'v7-constants-check.md'), 'w', encoding='utf8').write(md)
print(f'{len(C) - bad} of {len(C)} claims agree')
for r in rows:
    if '| ok |' not in r: print(r)
sys.exit(1 if bad else 0)
