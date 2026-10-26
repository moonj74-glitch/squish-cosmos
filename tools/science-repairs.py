import json,sys,re
F=sys.argv[1]
h=open(F,encoding='utf-8').read()
Q=json.load(open(sys.argv[2]))

def js(s):
    # JSON quoting alone does not protect an HTML script raw-text context.
    return re.sub(r'[<>&\u2028\u2029]', lambda m: '\\u%04x' % ord(m[0]), json.dumps(s,ensure_ascii=False))
def row_span(t,q):
    # Accept historical literal JSON or already-safe JSON as lookup anchors only.
    keys={'['+encode(t)+','+encode(q)+',' for encode in (js, lambda v: json.dumps(v,ensure_ascii=False))}
    hits={m.start() for key in keys for m in re.finditer(re.escape(key),h)}
    assert hits,('row not found',t)
    assert len(hits)==1,('dup row',t)
    i=next(iter(hits))
    depth=0;j=i;ins=False;esc=False
    while True:
        c=h[j]
        if ins:
            if esc: esc=False
            elif c=='\\': esc=True
            elif c=='"': ins=False
        else:
            if c=='"': ins=True
            elif c=='[': depth+=1
            elif c==']':
                depth-=1
                if depth==0: return i,j+1
        j+=1
LOG=[]
def fix(qid,status,t=None,q=None,a=None,w=None,ex=None):
    global h
    r=Q[qid];i,j=row_span(r['t'],r['q'])
    n={'t':t or r['t'],'q':q or r['q'],'a':a or r['a'],'w':w or r['w'],'ex':ex or r['ex']}
    opts=[n['a']]+n['w'];assert len(opts)==4 and len(set(o.lower() for o in opts))==4,('options not distinct',qid)
    h=h[:i]+'['+','.join([js(n['t']),js(n['q']),js(n['a']),js(n['w']),js(n['ex'])])+']'+h[j:]
    LOG.append({'id':qid,'status':status,'before':r,'after':n,'changed':[k for k in n if n[k]!=r[k]]})

# ---------- ORBIT 1 ----------
fix('1-11','Clarify',a="A natural object orbiting a planet or other world",ex="A moon is a natural satellite. Planets, dwarf planets and even some asteroids have moons. Earth has one; Saturn has more than 280 known moons (count as of 2026, and still growing).")
fix('1-12','Clarify',ex="Normally about half of the Moon is lit by the Sun. As the Moon orbits Earth, we see more or less of that lit half. Earth's shadow only covers the Moon during a lunar eclipse.")
fix('1-13','Clarify',ex="In a solar eclipse, the Moon blocks the Sun's light for part of Earth. Only look at the Sun through approved solar viewers. Telescopes, binoculars and cameras need their own solar filters on the front, even if you wear eclipse glasses.")
fix('1-15','Clarify',ex="1 AU is about 150 million km (officially, exactly 149,597,870,700 meters). Earth's real distance from the Sun changes a little during the year. Astronomers use AU to measure distances inside the solar system.")
fix('1-18','Clarify',ex="Comets are \"dirty snowballs.\" Near the Sun, their ice turns to gas and they grow tails that point away from the Sun: a straight gas tail and often a curved dust tail.")
fix('1-21','Clarify',ex="Uranus is tilted about 98°, so it spins almost on its side as it orbits the Sun. Scientists think a giant collision long ago knocked it over.")
fix('1-22','Clarify',ex="Neptune is the eighth and farthest planet. Pluto is farther from the Sun on average, but it's a dwarf planet, and its stretched orbit sometimes brings it closer than Neptune.")
# ---------- ORBIT 2 ----------
fix('2-8','Clarify',ex="The Sun is a G-type main-sequence star, bigger and more massive than most stars in the Milky Way. Astronomers call it a yellow dwarf, though its light is really white.")
fix('2-20','Repair',q="In modern astronomy, what is an official constellation?",a="A defined region of the sky",ex="The IAU divides the entire sky into 88 official regions. Familiar star patterns, like Orion, help us recognize many of them, but those stars are usually at very different distances.")
fix('2-22','Clarify',ex="As Earth spins, the other stars seem to circle around Polaris. It isn't the brightest star in the night sky; Sirius is (and the Sun outshines them all).")
fix('2-29','Repair',a="Stars' luminosities and surface temperatures",ex="Luminosity is a star's true power output, not how bright it looks from Earth. Plot stars by surface temperature and luminosity, and patterns appear: the main sequence, giants and white dwarfs.")
fix('2-32','Clarify',ex="Brown dwarfs have roughly 13 to 80 times Jupiter's mass. The exact limits depend on what they're made of, and astronomers still debate where planets end. They're about as wide as Jupiter and too small to shine like a true star.")
# ---------- ORBIT 3 ----------
fix('3-0','Repair',q="About how fast does light travel through empty space (a vacuum)?",ex="In a vacuum, light travels about 300,000 km every second (299,792.458 km/s exactly). It could circle Earth more than 7 times in one second. Light slows down inside materials like glass and water.")
fix('3-3','Repair',q="Which listed type of light has the most energy per photon?",ex="Each gamma-ray photon carries more energy than any other kind of light. A whole beam's total energy also depends on how many photons it has. Gamma rays come from extreme events, like exploding stars.")
fix('3-5','Repair',q="Which invisible light do warm objects, like people, give off strongly? Thermal cameras detect it.",ex="Warm things, including you, glow in infrared. We often feel infrared as warmth, but it isn't the same thing as heat: other kinds of light can warm things too. The James Webb Space Telescope sees mainly infrared.")
fix('3-8','Repair',q="In the formula c = λ × f for light in a vacuum, what does λ (lambda) stand for?",ex="c is the speed of light in a vacuum, λ is wavelength, and f is frequency. That's your first real astrophysics formula!")
fix('3-9','Repair',q="For light in a vacuum, if the frequency goes up, the wavelength...",ex="In a vacuum, c is constant. Since c = λ × f, higher frequency means shorter wavelength: when f goes up, λ goes down.")
fix('3-10','Clarify',ex="Each color bends a different amount in the glass. Sunlight contains a broad range of visible wavelengths, which a prism spreads apart.")
fix('3-14','Repair',a="A wavelength shift from motion toward or away from you",ex="When a wave source and an observer move toward each other, the waves bunch up; moving apart, they stretch out. An ambulance siren sounds higher coming toward you and lower going away. Light does the same thing.")
fix('3-18','Clarify',ex="A telescope's aperture is the width of its main light-collecting mirror or lens. A bigger aperture collects more light, so it sees fainter, farther objects. It can also show finer detail.")
fix('3-19','Clarify',ex="Our air blurs starlight and blocks X-rays, most ultraviolet and a lot of infrared. Different space telescopes carry instruments for the different kinds of light the atmosphere blocks.")
fix('3-23','Repair',q="Why can many radio telescopes observe through clouds and in the daytime?",a="Many radio waves pass through clouds and daylight",w=["Radio waves bounce off the clouds","Clouds make radio signals stronger","They use night-vision cameras"],ex="At many radio wavelengths, signals pass through clouds and aren't drowned out by daylight. Not all radio light behaves the same: the shortest (millimeter) waves are absorbed by water vapor, so those telescopes sit high and dry.")
fix('3-31','Clarify',ex="The cosmic microwave background is the oldest light we can directly observe, released about 380,000 years after the Big Bang. Before that, the universe was too thick with hot plasma for light to travel freely.")
fix('3-34','Repair',ex="Sound needs air or another material to travel, so it can't cross a vacuum. Space is almost empty, but pressure waves can still travel through thin gas and plasma there.")
fix('3-37','Clarify',a="A planet outside our solar system",ex="Most known exoplanets orbit other stars; a few \"rogue planets\" drift through space with no star at all. Astronomers have confirmed more than 6,000 exoplanets (count as of 2026).")
# ---------- ORBIT 4 ----------
fix('4-5','Repair',a="The size of its orbit",ex="P² = a³, with P in years and a in AU, for things orbiting the Sun. Here a is the semimajor axis: half the longest width of the oval orbit. Farther planets take much longer: Neptune needs about 165 years.")
fix('4-7','Clarify',ex="Escape speed is the starting speed needed, from a given place, to coast away forever with no more pushing (ignoring air and other worlds). From Earth's surface it's about 11.2 km per second. Gravity never switches off; it just can't pull you back.")
fix('4-13','Clarify',ex="A flyby trades energy with the moving planet, so it can speed a spacecraft up or slow it down, depending on the path. Voyager 2 used gravity assists from Jupiter, Saturn and Uranus to reach Neptune.")
fix('4-19','Clarify',a="Matter and energy curving space and time",ex="Picture a bowling ball on a trampoline, but that's only an analogy. Matter and energy curve spacetime, and other objects follow the curves.")
fix('4-22','Clarify',q="According to Einstein, compared with a clock farther away, a clock closer to a massive object ticks...",ex="GPS satellites must correct for this, and for their speed, or their positions would drift off by kilometers every day.")
# ---------- ORBIT 5 ----------
fix('5-12','Clarify',a="Unseen matter detected only through its gravity",ex="Dark matter doesn't give off, absorb or reflect light in any way we can detect. Galaxy spins, gravitational lensing and the cosmic background all point to it, but nobody knows yet what it's made of.")
# ---------- ORBIT 6 ----------
fix('6-5','Clarify',ex="Measurements based on the early universe (using our standard cosmology model) disagree with some measurements of nearby galaxies. The cause could be hidden measurement errors, new physics, or both. Nobody knows yet: a puzzle for future astrophysicists!")
fix('6-7','Repair',t="CMB temperature",q="What is the temperature of the cosmic microwave background today?",ex="That's about −270 °C (2.7 K): the afterglow of the Big Bang, cooled as space expanded. It's the temperature of that leftover light. Gas, dust and planets in space can be much hotter or colder.")
fix('6-11','Repair',q="What does the cosmic inflation hypothesis propose?",ex="Inflation is a leading idea that could explain why the universe looks so smooth in every direction. It makes testable predictions, but it hasn't been confirmed.")
fix('6-13','Repair',q="In today's standard cosmology model, what makes up most of the universe's total matter and energy?",ex="Roughly 68% dark energy, 27% dark matter and about 5% ordinary matter (the stuff made of atoms). That 5% is ordinary matter's share of the whole matter-and-energy budget.")
fix('6-14','Repair',q="In today's standard cosmology model, everything made of atoms (stars, planets and you) is about what share of the universe's total matter and energy?",ex="The rest is dark matter (about 27%) and dark energy (about 68%), which scientists still don't fully understand.")
fix('6-16','Clarify',ex="In general, the farther the galaxy, the bigger its redshift. The exact link between distance and redshift depends on the cosmology model, and nearby galaxies' own motions add a little extra shift.")
fix('6-19','Repair',a="Their peak brightness can be calibrated to measure distance",ex="Type Ia supernovae aren't all identical, but astronomers correct for how fast each one fades and its color to work out its true peak brightness. Then how dim it looks tells you how far away it is.")
# ---------- ORBIT 7 ----------
fix('7-3','Clarify',q="If you move 3 times farther from the same light, with nothing in the way, it looks...",a="One-ninth as bright",w=["One-third as bright","One-sixth as bright","Exactly as bright"],ex="The light spreads over an area 3² = 9 times bigger, so you receive one-ninth as much.")
fix('7-5','Repair',q="Using P² = a³ (P in years, a in AU), an object whose orbit around the Sun has a semimajor axis of 4 AU takes how long to orbit?",ex="a³ = 4³ = 64, and P = √64 = 8 years. The semimajor axis is half the longest width of the orbit.")
fix('7-6','Repair',q="An asteroid takes 27 years to orbit the Sun. Using P² = a³, what is the semimajor axis of its orbit?",ex="P² = 27² = 729, and the cube root of 729 is 9 AU. The semimajor axis is half the longest width of the orbit.")
fix('7-7','Repair',q="With L ∝ R²T⁴, if a star's temperature in kelvins doubles and its size stays the same, its luminosity becomes...",ex="Luminosity depends on temperature to the fourth power: 2⁴ = 16. This only works with kelvins; doubling a Celsius reading doesn't double the real temperature.")
fix('7-13','Clarify',ex="For a simple black hole that isn't spinning or charged: the Sun's would have a radius of about 3 km, and Earth's about 9 mm, marble-sized.")
fix('7-14','Clarify',ex="For a simple black hole that isn't spinning or charged, the radius grows in direct proportion to the mass.")
fix('7-15','Repair',q="If a galaxy's spectral lines are redshifted because of its motion along our line of sight, it is moving...",ex="For speeds much less than light, v ≈ c × (Δλ ÷ λ). Redshift can also come from gravity or from the expansion of space, so not every redshift means ordinary motion.")
fix('7-16','Clarify',q="Light emitted at 500 nm arrives at 510 nm. If the shift comes from the source moving away, using v ≈ c × Δλ/λ it moves at about...",ex="Δλ/λ = 10 ÷ 500 = 0.02 (divide by the emitted wavelength), and 0.02 × 300,000 km/s = 6,000 km/s.")
# ---------- ORBIT 8 ----------
fix('8-1','Clarify',ex="That's for a cold, non-spinning white dwarf held up by electron degeneracy pressure. It limits mass, not size. Subrahmanyan Chandrasekhar worked it out at age 19 on a ship to England and later won a Nobel Prize.")
fix('8-4','Clarify',q="In hotter main-sequence stars (roughly over 1.3 times the Sun's mass), carbon, nitrogen and oxygen help fuse hydrogen into helium. This is the...")
fix('8-5','Clarify',a="Nuclei capturing neutrons, slowly in giant stars or rapidly in violent events")
fix('8-7','Clarify',ex="As gas spirals inward, it releases energy and heats up. Near a black hole, the inner disk can reach millions of degrees and glow in X-rays.")
fix('8-8','Repair',q="Some black holes swallowing gas launch narrow beams of particles, from just outside the event horizon, at nearly light speed. These are...",ex="Jets form outside the event horizon, so nothing escapes from inside. The jet from the black hole in galaxy M87 stretches about 5,000 light-years.")
fix('8-20','Clarify',a="The imprint of early-universe sound waves in how galaxies are spread out",ex="Sound waves rippled through the hot plasma of the early universe. They left a favorite spacing between galaxies that cosmologists use as a cosmic ruler.")
fix('8-21','Repair',q="How do astronomers know the Big Bang made about 25% helium (by mass) in ordinary matter?",ex="The theory predicted about 25% helium by mass. Measurements of the most pristine gas, barely changed by stars, agree. That's strong evidence.")
fix('8-25','Repair',ex="No measurement is perfect. Error bars show a stated measure of uncertainty or spread. Read the label: they might show a standard deviation, a standard error or a confidence interval.")

# ---------- Parallel surfaces (lessons, narration, scenes, pet facts, chat, boss lines) ----------
P=[]
def par(old,new,where):
    global h
    n=h.count(old);assert n==1,(n,old[:70]);h=h.replace(old,new);P.append({'where':where,'old':old,'new':new})
par("Half the Moon is always lit. We see different amounts of that half.","About half the Moon is normally sunlit. We see different amounts of that half.","Phases scene caption")
par("The Moon doesn't make its own light. Half of it is always lit by the Sun.","The Moon doesn't make its own light. Normally, about half of it is lit by the Sun.","Lesson o1-moon narration")
par("The tail always points away from the Sun',{s:11,c:'#ffd76a'}","Tails point away from the Sun',{s:11,c:'#ffd76a'}","Comet scene caption")
par("When one gets near the Sun, its ice turns to gas and forms a glowing tail that always points away from the Sun.","When one gets near the Sun, its ice turns to gas and forms glowing tails that point away from the Sun: a straight gas tail and often a curved dust tail.","Lesson o1-small narration")
par("A comet's tail always points away from the Sun, pushed by sunlight and the solar wind.","A comet's tails point away from the Sun, pushed by sunlight and the solar wind.","Comet creature fact")
par("Uranus rolls around the Sun on its side, tilted about 98°.","Uranus spins almost on its side as it orbits the Sun, tilted about 98°.","Uranus creature fact")
par("Uranus spins on its side. Rolling through life. A vibe.","Uranus spins almost on its side. Tilted and thriving. A vibe.","Creature chat line")
par("Our Sun is a medium-sized, middle-aged star with a surface around 5,500 degrees Celsius.","Our Sun is a middle-aged G-type star, bigger than most stars in our galaxy, with a surface around 5,500 degrees Celsius.","Lesson o2-color narration")
par("plots stars' brightness against their temperature.","plots stars' luminosity, meaning their true power output, against their surface temperature.","Lesson o2-color narration (H–R)")
par(">Brightness →</text>",">Luminosity →</text>","H–R scene axis label")
par("It's heavier than any planet but too small to shine like a true star.","It's usually more massive than a planet, but too small to shine like a true star.","Lesson o2-small narration")
par("\"A constellation is a pattern of stars as seen from Earth, like Orion the hunter. Today astronomers divide the whole sky into 88 official constellations.\"","\"People have long seen patterns of stars, like Orion the hunter. In modern astronomy, a constellation is an official region of the sky, and the whole sky is divided into 88 of them.\"","Lesson o2-sky narration")
par("{text:'Orion the hunter: one of 88 constellations'}","{text:'Orion: a star pattern inside one of 88 sky regions'}","Lesson o2-sky scene caption")
par("\"Light is the fastest thing in the universe: about 300,000 kilometers every second. That's fast enough","\"In empty space, light travels about 300,000 kilometers every second, faster than anything else. That's fast enough","Lesson o3-waves narration")
par("C is the speed of light, the Greek letter lambda","C is the speed of light in a vacuum, the Greek letter lambda","Lesson o3-waves narration (formula)")
par("sub:'c = speed of light · λ (lambda) = wavelength'","sub:'c = speed of light (vacuum) · λ (lambda) = wavelength'","Lesson o3-waves formula card")
par("Short waves are blue and high energy. Long waves are red and lower energy.","Shorter waves are bluer, with more energy per photon. Longer waves are redder, with less.","Lesson o3-waves narration (try it)")
par("Gamma rays have the shortest wavelengths and carry the most energy.\"","Gamma rays have the shortest wavelengths and the most energy per photon.\"","Lesson o3-spectrum narration")
par("TX(260,166,'more energy →',{s:10,c:'#cfc3ff'})","TX(254,166,'more energy per photon →',{s:10,c:'#cfc3ff'})","Spectrum scene label")
par("['title',{big:'Space is silent',sub:'Sound needs air or another material to travel.',sub2:'Sound is NOT light.'},\"Sound is not a kind of light. Sound is a vibration that needs air or another material to travel through. Space is nearly empty, so there's nothing to carry sound. Space is silent.\"]","['title',{big:'No sound in a vacuum',sub:'Sound needs air or another material to travel.',sub2:'Sound is NOT light.'},\"Sound is not a kind of light. Sound is a vibration that needs air or another material to travel through, so it can't cross a vacuum. In the nearly empty space between planets, you'd hear nothing, though pressure waves can still ripple through clouds of gas.\"]","Lesson o3-spectrum slide")
par("{hi:'ir',text:'Infrared: we feel it as heat'},\"Infrared light has wavelengths just longer than red. We can't see it, but we feel it as heat. Warm things, including you, glow in infrared.\"","{hi:'ir',text:'Infrared: warm things glow in it'},\"Infrared light has wavelengths just longer than red. We can't see it, but we often feel it as warmth. Warm things, including you, glow in infrared, and thermal cameras see that glow.\"","Lesson o3-invisible slide")
par("Infrared light lies just past red. We feel it as heat, and Webb uses it to see through dust.","Infrared light lies just past red. Warm things glow in it, and Webb uses it to see through dust.","Spectrum info text")
par("The cosmic microwave background is the oldest light in the universe.\"","The cosmic microwave background is the oldest light we can directly observe.\"","CMB creature fact")
par("win:\"The oldest light in the universe comes through loud and clear!\"","win:\"The oldest light we can see comes through loud and clear!\"","Orbit 6 boss win line")
par("Radio waves pass right through clouds, so these telescopes can work on cloudy days and even in the daytime.","Many radio waves pass right through clouds, so these telescopes can often work on cloudy days and even in the daytime.","Lesson o3-scopes narration")
par("'Works on cloudy days and in daytime'","'Often works on cloudy days and in daytime'","Radio scene caption")
par("\"An exoplanet is a planet that orbits a star other than the Sun. Astronomers have found thousands of them, many with the transit method.\"","\"An exoplanet is a planet outside our solar system. Most orbit other stars. Astronomers have found thousands of them, many with the transit method.\"","Lesson o3-sky narration")
par("Exoplanets orbit other stars. Some are","Most exoplanets orbit other stars. Some are","Exoplanet creature about")
par("blurb:'Research-level ideas for future Dr. Captains'","blurb:'A first look at research ideas, for future Dr. Captains'","Q04 PhD Track subtitle")
open(F,'w',encoding='utf-8').write(h)
json.dump({'questions':LOG,'parallel':P},open(sys.argv[3],'w'),ensure_ascii=False,indent=1)
print(len(LOG),'question records changed;',len(P),'parallel edits')
