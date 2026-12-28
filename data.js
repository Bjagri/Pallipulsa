// Framhlið, hjálpartextar og tilbúnar tengingar.
function makeData() {
  const box = [], knobs = [], pins = [], sw = [], pads = [], leds = [], txt = [];
  const M = (x, y, w, h, t) => box.push({ x, y, w, h, t });
  const K = (id, x, y, l, d, h, r = 24) => knobs.push({ id, x, y, l, d, h, r });
  // dir: 'l','r','t','b' = hvert merkið fer
  const N = (id, x, y, l, h, side = 'b') => pins.push({ id, x, y, l, h, side });
  const S = (id, x, y, opts, d, h, labels) => sw.push({ id, x, y, opts, d, h, labels: labels || opts });
  const L = (id, x, y, c) => leds.push({ id, x, y, c });
  const NAMES = ['Bassatromma', 'Bassi', 'Snerill', 'Hi-hat'];

  // vinstri dálkur
  M(10, 10, 190, 150, 'SJÁ'); N('scope', 32, 137, 'IN', 'Sveiflusjá. Tengdu snúru hingað til að sjá spennuna í hvaða pinna sem er. Smelltu á skjáinn til að breyta tímaskalanum.', 'r');
  M(10, 170, 190, 70, 'MIDI CV');
  N('midi1', 36, 200, 'KTR', 'Fylgir tónhæð bassans (key tracking). Tengdu til dæmis í MOD við LPF svo sían opnist á hærri nótum.');
  for (let i = 2; i <= 4; i++) N('midi' + i, 36 + (i - 1) * 46, 200, String(i), 'CV-útgangur sem má tengja við MIDI-stýringu. Virkar aðeins þegar hljóðfærið er opnað sem skrá í vafra með MIDI.');
  M(10, 250, 92, 290, 'ÍHLUTIR');
  const cp = 'Þéttir hleypir aðeins breytingum í gegn: úr kantbylgju verður fallandi umslag. ';
  N('dioA', 28, 282, '+', 'Díóða, plúsmegin. Straumur fer bara frá vinstri til hægri. Prófaðu TRIG í vinstri pinnann og þríhyrning LFO í þann hægri: þá ræður LFO slagstyrknum.'); N('dioK', 84, 282, '−', 'Díóða, mínusmegin. Sjá vinstri pinnann.');
  N('c1a', 28, 336, '', cp + '0,1 µF gefur stutt fall. Tengdu klukkupinna 4 í annan endann og MOD á síu í hinn.'); N('c1b', 84, 336, '', cp + 'Hinn endinn á 0,1 µF þéttinum. Tengdur í GND verður úr honum lágtíðnisía.');
  N('c2a', 28, 390, '', cp + '10 µF gefur langt fall, um eina sekúndu.'); N('c2b', 84, 390, '', cp + 'Hinn endinn á 10 µF þéttinum.');
  for (let i = 1; i <= 2; i++) { const y = 390 + i * 54; N('p' + i + 'i', 28, y, 'IN', 'Púlsbreytir, inngangur. Gerir stuttan púls úr hverri kantbylgju, hentugt milli klukkudeilis og TRIG.'); N('p' + i + 'o', 84, y, 'OUT', 'Púlsbreytir, útgangur. Tengdu í TRIG á rödd.'); }
  txt.push([56, 322, '0,1 µF'], [56, 376, '10 µF']);

  M(108, 250, 92, 290, 'SHAOS');
  const sha = 'SHAOS býr til hálftilviljanakenndar runur með hliðrunargistum. ';
  N('shd1', 130, 284, '1BIT', sha + 'Tvö spennuþrep, beint út.'); N('shd2', 178, 284, '2BIT', sha + 'Fjögur spennuþrep, beint út.');
  N('shs1', 130, 322, '1 S/H', sha + 'Tvö þrep, haldið milli S/H-púlsa.'); N('shs3', 178, 322, '3 S/H', sha + 'Átta þrep, haldið milli S/H-púlsa. Bestur til að búa til laglínur.');
  S('shlen', 154, 368, ['63', '16', '217'], '63', 'Lengd rununnar. Í stöðu 16 læsist runan í hring sem þú getur breytt gegnum DATA.');
  N('shsh', 130, 402, 'S/H', 'Púls hér les nýtt gildi á S/H-útgangana. Ótengdur fylgir hann klukku SHAOS.'); N('shdata', 178, 402, 'DATA', 'Skrifar í minni rununnar. Tengdu við +10V eða klukku þegar rofinn er á 16.');
  N('shclk', 130, 440, 'CLK', 'Ytri klukka. Tengdu klukkudeili hingað til að fá SHAOS í takt.'); N('shfm', 178, 440, 'MOD', 'CV sem stýrir hraða innri klukkunnar.');
  K('shfreq', 154, 494, 'FREQ', .42, 'Hraði innri klukku SHAOS, frá hægum þrepum upp í suð.', 22); L('sh', 190, 512, 'g');
  for (let i = 0; i < 4; i++) {
    const x = 10 + (i % 2) * 98, y = 550 + (i >> 1) * 73; M(x, y, 92, 66, '');
    N('att' + (i + 1) + 'i', x + 13, y + 27, 'IN', 'Deyfir, inngangur. Hljóð eða CV.'); K('att' + (i + 1), x + 46, y + 27, 'ATT ' + (i + 1), .6, 'Deyfir. Ræður hve mikið af merkinu fer í gegn.', 17); N('att' + (i + 1) + 'o', x + 79, y + 27, 'OUT', 'Deyfir, útgangur.');
  }
  M(10, 700, 190, 80, 'UPPTAKA');
  pads.push({ id: 'B', x: 105, y: 747, r: 21, l: 'BANK', h: 'Haltu BANK (lykill 7) og ýttu á ADD eða DEL til að skipta um banka. BANK + L stöðvar. BANK + M + ADD/DEL byrjar frá einum af átta hlutum lúppunnar. BANK + L + M + ADD/DEL réttir nóturnar af í sextándupörtum. Stuttur smellur festir hnappinn niðri.' },
    { id: 'L', x: 43, y: 747, r: 21, l: 'L', h: 'Veikur slagur (lykill 5). Gildir um ADD og, í PLAY, líka um upptökuna. Stuttur smellur festir hnappinn.' },
    { id: 'M', x: 167, y: 747, r: 21, l: 'M', h: 'Miðlungs slagur (lykill 6). L og M saman gefa fullan styrk.' });

  // klukka
  M(210, 10, 184, 226, 'CLOCK');
  const nn = { clk: 'CLK', d16: '16', d8: '8', d4: '4', d2: '2', d1: '1', d05: '0.5', d025: '0.25' };
  Object.keys(nn).forEach((id, i) => N(id, 237 + (i % 4) * 43, 44 + (i >> 2) * 40, nn[id], id === 'clk' ? 'Aðalklukkan. Útgangur í INT og MIDI, en inngangur þegar rofinn er á EXT.' : `Klukkudeilir: kantbylgja á nótugildinu ${nn[id]}. ${id === 'd025' ? 'Hafðu þennan pinna tengdan í LRST svo lúppan haldist í takt.' : 'Tengdu í TRIG, helst gegnum púlsbreyti, eða í MOD.'}`));
  pads.push({ id: 'rst', x: 231, y: 131, r: 14, l: 'RST', h: 'Núllstillir klukkudeila og lúppu. Gott að ýta á áður en upptaka hefst.' });
  S('clksrc', 304, 130, ['INT', 'EXT', 'MIDI'], 'INT', 'Klukkugjafi. EXT stöðvar innri klukkuna og hlustar á CLK-pinnann: tengdu hvaða merki sem er. MIDI fylgir ytri MIDI-klukku.');
  N('clkmod', 375, 129, 'MOD', 'CV sem stýrir hraða klukkunnar. AMT ræður hve mikið.');
  K('temp', 252, 184, 'TEMP', .523, 'Hraði klukkunnar, frá 1 upp í 200 slög á sekúndu. Átta slög eru í fjórðapartsnótu.'); K('tempamt', 352, 184, 'AMT', 0, 'Hve mikið MOD breytir klukkuhraðanum.'); L('tempo', 302, 184, 'g');

  // tengistöð efst
  M(400, 10, 92, 116, 'BUS');
  N('lrst', 422, 40, 'LRST', 'Púls hér sendir lúppuna á byrjun. Tengdu við 0.25 nema þú viljir ósamstilltan takt.'); N('noise', 468, 40, 'NOISE', 'Bleikt suð.');
  N('v10', 422, 74, '+10V', 'Föst 10 volta spenna. Opnar VCA, kveikir á MAD! eða heldur TRIG opnu.'); N('gnd', 468, 74, 'GND', 'Jörð. Þaggar í hverju sem hún er tengd við.');
  N('mixin', 422, 106, 'MIX IN', 'Hljóð beint inn í aðalblönduna.', 'r');
  const util = (x, t, id, hs) => { M(x, 10, 42, 116, t); N(id + 'i', x + 10, 42, 'IN', hs[0], 'r'); N(id + 'o', x + 10, 72, 'OUT', hs[1], 'r'); if (hs[2]) N(id + 'c', x + 10, 102, 'CV', hs[2], 'r'); };
  const vh = ['Spennustýrður magnari, inngangur fyrir hljóð eða CV.', 'Útgangur magnarans.', 'Spennan hér ræður styrknum, frá 0 upp í 1.'];
  const shh = ['Spennustýrður rofi. Virkar í báðar áttir, fyrir hljóð og CV.', 'Hinn endi rofans.', 'Yfir 5 voltum lokast rofinn og tengir IN við OUT.'];
  util(497, 'VCA', 'vca1', vh); util(543, 'VCA', 'vca2', vh);
  util(590, 'INV', 'inv1', ['Speglar merkið um +5 volt.', 'Speglað merki.']); util(636, 'INV', 'inv2', ['Stýrður speglari fyrir púlsa.', 'Púlsútgangur, 0 eða 10 volt.', 'Yfir 5 voltum snýst púlsinn við.']);
  util(683, 'SW', 'sw1', shh); util(729, 'SW', 'sw2', shh);

  // raddir
  const vx = [210, 400, 590, 780], top = [246, 136, 136, 246], T = ['BD', 'BASS', 'SD', 'HHT'];
  vx.forEach((x, c) => {
    const r = [188, c % 3 ? 285 : 294, 380, 475, 570], nm = NAMES[c]; M(x, top[c], 184, 780 - top[c], T[c]);
    const a = x + 44, b = x + 140, m = x + 92;
    if (c === 0) {
      K('bdtune', a, r[1], 'TUNE', .22, 'Tónhæð bassatrommunnar.'); K('bdamt', b, r[1], 'AMT', .3, 'Hve mikið MOD breytir tónhæðinni.'); N('bdmod', m, r[1] - 6, 'MOD', 'CV fyrir tónhæð. Línulegt samband, gott fyrir FM með hljóðmerki.');
      K('bdpitch', a, r[2], 'PITCH', .35, 'Tónfallið í byrjun slagsins: bæði dýpt og lengd.'); K('bddrive', b, r[2], 'DRIVE', .55, 'Bylgjuformið fer úr þríhyrningi í sínus og yfir í kant.');
      N('wtf', m, r[2] - 20, 'WTF?', 'Sveigjupunktur í tónhæðarrásinni. Tengdu LFO, suð eða aðra rödd og sjáðu hvað gerist.'); N('omg', m, r[2] + 18, 'OMG!', 'Sveigjupunktur í sjálfri sveiflunni. Gefur þríhyrning út og tekur við hverju sem er.');
    } else if (c === 1) {
      S('bsmode', x + 126, 151, ['CV', 'MIDI', 'PRC'], 'MIDI', 'CV: tónhæð úr CV IN og TUNE. MIDI: tónhæð af hljómborðinu. PRC: slagverkshljóð með tónfalli, og MOD við AMT dempar þá bassann (sidechain).');
      K('shape', a, r[0] + 7, 'SHAPE', .45, 'Yfirtónar sveiflunnar, úr sínus í sagtönn.'); K('warp', b, r[0] + 7, 'WARP', .15, 'Yfirkeyrir bylgjumótarann á eftir sveiflunni.');
      N('shmod', m, r[0] - 11, '◂MOD', 'CV fyrir SHAPE.'); N('wpmod', m, r[0] + 24, 'MOD▸', 'CV fyrir WARP.');
      K('bstune', a, r[1], 'TUNE', .5, 'Tónhæð. Hálftónn upp eða niður í MIDI, fimm áttundir annars.'); K('bsamt', b, r[1], 'AMT', 0, 'Dýpt fasamótunar frá MOD.'); N('cvin', m, r[1] - 20, 'CV IN', 'Tónhæð, 1 volt á áttund. Virkar í CV og PRC. Settu deyfi á milli.'); N('bsmod', m, r[1] + 18, 'MOD', 'Fasamótun. Verður sidechain í PRC: tengdu ENV bassatrommunnar.');
      K('lpf', a, r[2], 'LPF FR', .5, 'Tíðni lágtíðnisíunnar.'); K('lpq', b, r[2], 'LPF Q', .45, 'Ómun síunnar.'); N('lpfmod', m, r[2] - 6, 'MOD', 'CV fyrir tíðni síunnar.');
    } else if (c === 2) {
      K('sdtune', a, r[0] + 7, 'TUNE', .6, 'Litur suðgjafans.'); K('sdamt', b, r[0] + 7, 'AMT', .4, 'Hve mikið MOD breytir suðinu.'); N('sdmod', m, r[0], 'MOD', 'CV fyrir lit suðsins.');
      K('clap', a, r[1], 'CLAP', .3, 'Klýfur byrjun slagsins svo úr verður klapp.'); K('sdmix', b, r[1], 'MIX', .35, 'Blanda af bleiku suði og stillta suðgjafanum.');
      K('bpf', a, r[2], 'BPF FR', .52, 'Tíðni bandsíunnar.'); K('bpq', b, r[2], 'BPF Q', .3, 'Ómun bandsíunnar.'); N('bpfmod', m, r[2] - 6, 'MOD', 'CV fyrir tíðni síunnar.');
    } else {
      K('hhtune', a, r[1], 'TUNE', .6, 'Litur málmhljóðsins.'); K('hhwarp', b, r[1], 'WARP', .15, 'Brettir upp á bylgjuna og breytir tíðnirófinu.'); N('hhmod', m, r[1] - 6, 'MOD', 'CV fyrir TUNE.');
      K('hpf', a, r[2], 'HPF FR', .8, 'Tíðni hátíðnisíunnar.'); K('hpq', b, r[2], 'HPF Q', .25, 'Ómun hátíðnisíunnar.'); N('hpfmod', m, r[2] - 6, 'MOD', 'CV fyrir tíðni síunnar.');
    }
    K('vol' + c, a, r[3], 'VOL', [.8, .6, .6, .4][c], `${nm}: styrkur í aðalblöndu.`); K('fx' + c, b, r[3], 'FX', [0, .2, .25, .1][c], `${nm}: sending í effekta. Tekin á undan VOL, svo röddin getur heyrst eingöngu gegnum effekta.`);
    N('ext' + c, m, r[3] - 20, 'EXT', `${nm}: hljóð inn í röddina, á undan ${['bylgjumótaranum', 'síunni', 'síunni', 'bylgjumótaranum'][c]}. Umslagið þarf að vera opið svo það heyrist.`); N('out' + c, m, r[3] + 18, 'OUT', `${nm}: hljóðútgangur, á undan VOL.`);
    K('att_' + c, a, r[4], 'ATT', 0, `${nm}: hve hægt hljóðið rís.`); K('rel_' + c, b, r[4], 'REL', [.45, .4, .36, .2][c], `${nm}: hve lengi hljóðið deyr út. Alveg upp verður úr því dróni.`);
    N('env' + c, m, r[4] - 20, 'ENV', `${nm}: umslagið sem CV.`); N('trig' + c, m, r[4] + 18, 'TRIG', `${nm}: kveikja. Gefur út nótur lúppunnar og tekur við púlsum. Spennan ræður slagstyrk.`);
    S('rec' + c, x + 62, 645, ['rec', 'mute', 'play'], 'play', `${nm}: REC tekur upp ofan í lúppuna, miðstaðan þaggar og PLAY spilar.`, ['REC', '–', 'PLAY']);
    S('src' + c, x + 38, 762, ['SYN', 'SMP'], 'SYN', `${nm}: hljóðgjafi. SYN er gervihljóðið, SMP er hljóð úr hljóðasafninu. Hljóðið fer áfram gegnum síu, umslag, effekta og snúrur, og TUNE breytir hraðanum.`);
    N('clk' + c, x + 157, 643, 'CLK', `${nm}: eigin klukka fyrir lúppu raddarinnar. Tengdu LFO, SHAOS eða suð til að losa hana úr takti.`); L('bank' + c, x + 126, 645, 'y');
    pads.push({ id: 'add', c, x: a, y: 710, r: 26, l: 'ADD', h: `${nm}: spilar nótu (lykill ${c + 1}). Í REC er hún tekin upp ásamt lengd.` }, { id: 'del', c, x: b, y: 710, r: 26, l: 'DEL', h: `${nm}: eyðir nótum í REC meðan haldið er (lykill ${'QWER'[c]}). Í PLAY þaggar hann bara á meðan.` }); L('act' + c, m, 710, 'r');
  });

  // út
  M(780, 10, 184, 226, 'OUT / DISTORTION'); K('volume', 872, 74, 'VOLUME', .7, 'Heildarstyrkur.', 32); L('pwr', 804, 40, 'g');
  K('drive', 824, 180, 'DRIVE', .3, 'Yfirkeyrsla á alla blönduna.'); K('distmix', 920, 180, 'MIX', .15, 'Blanda af hreinu og bjöguðu hljóði.');

  // effektar
  M(970, 10, 220, 430, 'FX');
  S('fxto', 1012, 42, ['DLY', 'REV'], 'DLY', 'Hvort FX-sendingar raddanna fara í bergmál eða enduróm.'); S('fxmode', 1112, 42, ['BPF', 'DBL', 'PCH'], 'BPF', 'BPF: bergmál með bandsíu. DBL: tvöfalt bergmál. PCH: tónfærsla í endurgjöfinni, líka í endurómnum.'); L('clip', 1174, 42, 'r');
  const xa = 1016, xb = 1144, xm = 1080;
  K('time', xa, 122, 'TIME', .62, 'Lengd bergmálsins.'); K('clkamt', xb, 122, 'CLK MOD', .4, 'Hve mikið MOD▸ hægir á klukku effektanna. Allt hljóðið í þeim sígur með.');
  N('timemod', xm, 92, '◂MOD', 'CV fyrir TIME.'); N('mad', xm, 122, 'MAD!', 'Spenna hér gerir effektana óða í BPF og PCH, en kveikir á víðómi í DBL. Tengdu +10V til að festa.'); N('ckmod', xm, 152, 'MOD▸', 'CV sem hægir á klukku effektanna.');
  K('fxtune', xa, 222, 'TUNE', .5, 'BPF: tíðni síunnar. DBL: tími seinna bergmálsins. PCH: tónbil, miðjan er engin færsla.'); K('fxfb', xb, 222, 'FB', .5, 'Endurgjöf bergmálsins og lengd endurómsins.');
  N('tunemod', xm, 206, '◂MOD', 'CV fyrir TUNE.'); N('fbmod', xm, 240, 'MOD▸', 'CV fyrir FB.');
  K('dlyout', xa, 322, 'DLY OUT', .6, 'Styrkur bergmálsins í blöndunni.'); K('revout', xb, 322, 'REV OUT', .5, 'Styrkur endurómsins í blöndunni.');
  N('dlyi', 1004, 400, 'DLY IN', 'Aukainngangur í bergmálið.'); N('revi', 1055, 400, 'REV IN', 'Aukainngangur í enduróminn.'); N('dlyo', 1106, 400, 'DLY', 'Bergmálið út. Gott í mótunarhringi.'); N('revo', 1157, 400, 'REV', 'Endurómurinn út.');

  M(970, 450, 220, 220, 'LFO');
  K('lfofreq', xa, 510, 'FREQ', .35, 'Tíðni LFO.'); K('lfoamt', xb, 510, 'AMT', .4, 'Hve mikið MOD breytir tíðninni.'); N('lfomod', xm, 500, 'MOD', 'CV fyrir tíðni LFO.'); L('lfo', xm, 540, 'g');
  K('lfoshape', xa, 612, 'FORM', .5, 'Form þríhyrningsins: fallandi sög, þríhyrningur eða rísandi sög.');
  N('lfosq', xm, 580, 'KANT', 'Kantbylgja LFO.'); N('lfotri', xm, 622, 'ÞRÍH', 'Þríhyrningur LFO, mótaður af FORM.'); N('lfosync', 1144, 580, 'SYNC', 'Púls hér byrjar sveifluna upp á nýtt.');
  S('lforange', 1144, 632, ['LOW', 'MID', 'HI'], 'LOW', 'Tíðnisvið LFO, frá broti úr riðum upp í heyranlegan tón.');

  for (let i = 0; i < 2; i++) { const x = 970 + i * 113; M(x, 680, 107, 100, 'CV'); pads.push({ id: 'cv', c: i, x: x + 60, y: 724, r: 0, l: '', h: 'Snertiflötur sem gefur CV. Því ofar sem þú snertir, því hærri spenna.' }); N('cv' + (i + 1), x + 16, 724, 'OUT', 'CV frá snertifletinum.'); }

  // ---- tilbúnar tengingar ----
  const cells = (str, len, vel, note) => [...str.replace(/[ |]/g, '')].flatMap((ch, i) => ch === '.' ? [] : [[i * 8, len, ch === 'x' ? .5 : vel, note || 36]]);
  const rep = (a, n) => Array.from({ length: n }, () => a).join('');
  const bassLine = (steps) => steps.map(([s, l, n, v = 1]) => [s * 8, l * 8 - 2, v, n]);
  const twice = a => [...a, ...a.map(([s, ...q]) => [s + 32, ...q])];
  const L0 = ['d025', 'lrst'];
  const presets = [
    { n: 'Lífræn lúppa', k: { rel_1: .34, lpf: .3, lpq: .6, fx1: .35, fx2: .4, fxtune: .62, lfofreq: .3, att1: .62, warp: .25, time: .72 }, s: {},
      w: [L0, ['lfotri', 'att1i'], ['att1o', 'lpfmod'], ['env0', 'scope']],
      p: [cells(rep('X...X...X...X.x.', 3) + 'X...X...X..XX.x.', 5, 1), bassLine(twice([[0, 2, 33], [3, 1, 33, .6], [6, 2, 36], [10, 1, 33], [12, 3, 40, .7], [16, 2, 33], [19, 1, 45, .6], [22, 2, 31], [26, 1, 31], [28, 3, 36, .8]])), cells(rep('....X.......X..x', 4), 4, .9), cells(rep('X.xXx.X.X.xXx.Xx', 4), 3, .8)] },
    { n: 'Grunntakt úr klukkudeili', k: { rel_3: .12, lpf: .25, lpq: .7, att1: .7, shfreq: .4, rel_1: .3 }, s: { rec0: 'mute', rec2: 'mute', rec3: 'mute', shlen: '16' },
      w: [L0, ['d2', 'p1i'], ['p1o', 'trig2'], ['d4', 'p2i'], ['p2o', 'trig0'], ['d16', 'trig3'], ['d8', 'shclk'], ['shs3', 'att1i'], ['att1o', 'lpfmod'], ['shs3', 'scope']],
      p: [[], bassLine(twice([[2, 2, 33], [6, 2, 33], [10, 2, 33], [14, 1, 45], [15, 1, 43], [18, 2, 33], [22, 2, 36], [26, 2, 31], [30, 2, 31]])), [], []] },
    { n: 'SHAOS-laglína', k: { bstune: .32, att2: .55, shape: .6, lpf: .32, lpq: .5, rel_1: .42, fx1: .6, fxfb: .62, time: .78, vol0: .75, att3: .6, bdpitch: .5 }, s: { bsmode: 'CV', shlen: '217', fxmode: 'DBL', rec1: 'mute' },
      w: [L0, ['d8', 'shclk'], ['shs3', 'att2i'], ['att2o', 'cvin'], ['d8', 'p1i'], ['p1o', 'trig1'], ['shd2', 'att3i'], ['att3o', 'lpfmod'], ['v10', 'mad'], ['att2o', 'scope']],
      p: [cells(rep('X.....X.X.......', 4), 5, 1), [], cells(rep('........X.......', 4), 4, .8), cells(rep('..X...X...X...Xx', 4), 3, .6)] },
    { n: 'Sveigðar rásir', k: { att1: .5, att2: .45, bdamt: .5, rel_0: .55, rel_2: .5, lfofreq: .6, fx0: .25, fx2: .5, fxtune: .7, fxfb: .7, clkamt: .5, rel_3: .3, bpq: .7 }, s: { fxmode: 'PCH', bsmode: 'PRC', lforange: 'LOW' },
      w: [L0, ['trig3', 'dioA'], ['dioK', 'lfotri'], ['d2', 'c1a'], ['c1b', 'bpfmod'], ['out3', 'att1i'], ['att1o', 'wtf'], ['env0', 'bsmod'], ['shs3', 'att2i'], ['att2o', 'ckmod'], ['omg', 'scope']],
      p: [cells(rep('X..X..X...X.X...', 4), 5, 1), cells(rep('..X..X..X..X..XX', 4), 6, .9), cells(rep('....X..X....X...', 4), 4, .9), cells(rep('X.XXX.XXX.XXX.XX', 4), 3, 1)] },
    { n: 'Dróni', k: { temp: .25, att_1: .8, rel_1: .85, att_2: .85, rel_2: .8, att_3: .7, rel_3: .7, fx1: .7, fx2: .8, fx3: .4, fxfb: .85, revout: .8, lpf: .25, lpq: .75, lfofreq: .12, bpq: .85, vol3: .15, vol2: .35, att1: .7, att2: .4, shfreq: .1, fxtune: .75, shape: .7 }, s: { fxto: 'REV', fxmode: 'PCH' },
      w: [L0, ['lfotri', 'att1i'], ['att1o', 'lpfmod'], ['shs3', 'att2i'], ['att2o', 'bpfmod'], ['lfotri', 'inv1i'], ['inv1o', 'shmod'], ['revo', 'scope']],
      p: [cells('X...............................X...............................', 16, .7), [[0, 200, .9, 33], [256, 200, .9, 28]], [[64, 180, .7, 36], [330, 150, .6, 36]], [[160, 90, .4, 36]]] },
    { n: 'Tómt borð', k: {}, s: {}, w: [L0], p: [[], [], [], []] },
  ];
  const state = i => {
    const p = presets[i], k = {}, s = {}; for (const q of knobs) k[q.id] = p.k[q.id] ?? q.d; for (const q of sw) s[q.id] = p.s[q.id] ?? q.d;
    return { k, s, w: p.w.map(a => [...a]), m: [null, null, null, null], p: Array.from({ length: 16 }, (_, j) => j < 4 ? p.p[j].map(a => [...a]) : []), bank: 0 };
  };
  return { box, knobs, pins, sw, pads, leds, txt, presets, state, NAMES };
}
if (typeof module === 'object') module.exports = { makeData };
