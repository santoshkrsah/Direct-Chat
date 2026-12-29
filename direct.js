// Opens a WhatsApp chat with a number that is not in the contacts. Everything happens in the browser.
const $ = id => document.getElementById(id);

// Country and calling code. Where countries share a code, the first one is used for a pasted number.
const DIAL = Object.fromEntries(`IN 91,AF 93,AL 355,DZ 213,AS 1684,AD 376,AO 244,AI 1264,AG 1268,AR 54,AM 374,AW 297,AU 61,AT 43,AZ 994,
BS 1242,BH 973,BD 880,BB 1246,BY 375,BE 32,BZ 501,BJ 229,BM 1441,BT 975,BO 591,BA 387,BW 267,BR 55,VG 1284,BN 673,BG 359,BF 226,BI 257,
KH 855,CM 237,US 1,CA 1,CV 238,KY 1345,CF 236,TD 235,CL 56,CN 86,CO 57,KM 269,CG 242,CD 243,CK 682,CR 506,CI 225,HR 385,CU 53,CW 599,CY 357,CZ 420,
DK 45,DJ 253,DM 1767,DO 1809,EC 593,EG 20,SV 503,GQ 240,ER 291,EE 372,SZ 268,ET 251,FK 500,FO 298,FJ 679,FI 358,FR 33,GF 594,PF 689,GA 241,GM 220,GE 995,
DE 49,GH 233,GI 350,GR 30,GL 299,GD 1473,GP 590,GU 1671,GT 502,GN 224,GW 245,GY 592,HT 509,HN 504,HK 852,HU 36,IS 354,ID 62,IR 98,IQ 964,IE 353,IL 972,IT 39,
JM 1876,JP 81,JO 962,RU 7,KZ 7,KE 254,KI 686,XK 383,KW 965,KG 996,LA 856,LV 371,LB 961,LS 266,LR 231,LY 218,LI 423,LT 370,LU 352,MO 853,MG 261,MW 265,MY 60,MV 960,
ML 223,MT 356,MH 692,MQ 596,MR 222,MU 230,MX 52,FM 691,MD 373,MC 377,MN 976,ME 382,MS 1664,MA 212,MZ 258,MM 95,NA 264,NR 674,NP 977,NL 31,NC 687,NZ 64,NI 505,
NE 227,NG 234,NU 683,KP 850,MK 389,MP 1670,NO 47,OM 968,PK 92,PW 680,PS 970,PA 507,PG 675,PY 595,PE 51,PH 63,PL 48,PT 351,PR 1787,QA 974,RE 262,RO 40,RW 250,
KN 1869,LC 1758,VC 1784,WS 685,SM 378,ST 239,SA 966,SN 221,RS 381,SC 248,SL 232,SG 65,SX 1721,SK 421,SI 386,SB 677,SO 252,ZA 27,KR 82,SS 211,ES 34,LK 94,SD 249,
SR 597,SE 46,CH 41,SY 963,TW 886,TJ 992,TZ 255,TH 66,TL 670,TG 228,TO 676,TT 1868,TN 216,TR 90,TM 993,TC 1649,UG 256,UA 380,AE 971,GB 44,UY 598,UZ 998,VU 678,
VE 58,VN 84,VI 1340,YE 967,ZM 260,ZW 263`.split(',').map(s => s.trim().split(' ')));
const LENGTH = { IN:10, US:10, CA:10 }; // digits after the calling code, where it is always the same
const KEEP_ZERO = ['IT', 'SM'];         // here the first 0 belongs to the number
const names = new Intl.DisplayNames('en', { type:'region' });

const country = $('country'), number = $('number'), text = $('text');
const saved = () => { try { return localStorage.getItem('chat-country'); } catch { return null; } };
const save = () => { try { localStorage.setItem('chat-country', country.value); } catch {} };

// Finds the calling code at the start of the digits; a code the chosen country shares wins.
function split(digits) {
  if (digits.startsWith(DIAL[country.value]) && !(DIAL[country.value] === '1' && other1(digits))) return country.value;
  let best = null;
  for (const c in DIAL) if (digits.startsWith(DIAL[c]) && DIAL[c].length > (best ? DIAL[best].length : 0)) best = c;
  return best;
}
const other1 = digits => Object.values(DIAL).some(d => d.length === 4 && d[0] === '1' && digits.startsWith(d));

// Reads whatever was typed or pasted: { c: country, n: digits after the calling code }.
function read(raw) {
  // Hindi, Bengali and Arabic digits become 0-9.
  let s = raw.replace(/[\u0660-\u0669\u06f0-\u06f9\u0966-\u096f\u09e6-\u09ef]/g, d => {
    const n = d.charCodeAt(0); return n - [0x9e6, 0x966, 0x6f0, 0x660].find(z => n >= z); });
  const link = s.match(/(?:wa\.me\/|phone=)(?:\+|%2B)?(\d+)/i);
  if (link) s = '+' + link[1];
  else if (/\p{L}|[/,;]/u.test(s)) s = (s.match(/\+?\(?\d[\d\s().-]{5,}\d/) || [s])[0]; // a number inside other text
  s = s.replace(/\(0\)/, ''); // +44 (0)20...
  let digits = s.replace(/\D/g, ''), c = country.value;
  let abroad = /^\D*\+/.test(s);
  if (!abroad && digits.startsWith('00')) { abroad = true; digits = digits.slice(2); }
  if (abroad) {
    const found = split(digits);
    if (!found) return { c, n:digits, unknown:digits.length > 3 };
    c = found; digits = digits.slice(DIAL[c].length);
  }
  if (!KEEP_ZERO.includes(c)) digits = digits.replace(/^0+/, '');
  // 91 98765 43210 without the +
  if (LENGTH[c] && digits.length === LENGTH[c] + DIAL[c].length && digits.startsWith(DIAL[c])) digits = digits.slice(DIAL[c].length);
  // Russia and Kazakhstan write 8 before the number at home
  if (DIAL[c] === '7' && digits.length === 11 && digits[0] === '8') digits = digits.slice(1);
  return { c, n:digits };
}

function problem({ c, n, unknown }) {
  if (!n) return 'Type a phone number first.';
  if (unknown) return 'This country code is not known. Check the digits after the +.';
  const want = LENGTH[c];
  if (want && n.length !== want) return `${names.of(c)} numbers have ${want} digits. This one has ${n.length}.`;
  if (n.length + DIAL[c].length > 15) return 'This number is too long.';
  if (n.length < 5) return 'This number is too short.';
  return '';
}

const spaced = (c, n) => c === 'IN' ? n.replace(/^(\d{5})(?=\d)/, '$1 ')
  : DIAL[c][0] === '1' && n.length === 10 ? n.replace(/(\d{3})(\d{3})/, '$1 $2 ')
  : n.replace(/(\d{3})(?=\d{3})/g, '$1 ');

let link = '';
function show(strict) {
  const got = read(number.value), wrong = problem(got), ready = !wrong;
  const message = text.value.trim().replace(/[\ud800-\udbff]$/, ''); // half an emoji, cut by the length limit
  link = ready ? `https://wa.me/${DIAL[got.c]}${got.n}${message ? '?text=' + encodeURIComponent(message) : ''}` : '';
  $('dial').textContent = '+' + DIAL[country.value];
  $('hero').textContent = got.n && !got.unknown ? `+${DIAL[got.c]} ${spaced(got.c, got.n)}` : 'No number yet';
  $('hero').classList.toggle('empty', !ready);
  $('where').textContent = names.of(got.c);
  // Say what is wrong when the person is done typing, or at once when there are too many digits.
  const tooLong = LENGTH[got.c] ? got.n.length > LENGTH[got.c] : got.n.length + DIAL[got.c].length > 15;
  $('error').textContent = strict || tooLong ? wrong : '';
  number.setAttribute('aria-invalid', !!$('error').textContent);
  $('landline').hidden = !(ready && got.c === 'IN' && /^[1-5]/.test(got.n));
  const open = $('open');
  if (ready) open.href = link; else open.removeAttribute('href');
  open.setAttribute('aria-disabled', !ready);
  $('copy').disabled = !ready;
  $('clear').disabled = !number.value && !text.value;
  return got;
}

// Puts the cleaned number in the box and picks its country.
function tidy() {
  const got = read(number.value);
  if (got.n && !got.unknown) {
    if (got.c !== country.value) { country.value = got.c; save(); }
    number.value = spaced(got.c, got.n);
  }
  show(!!number.value);
}

const codes = Object.keys(DIAL).sort((a, b) => (b === 'IN') - (a === 'IN') || names.of(a).localeCompare(names.of(b)));
country.append(...codes.map(c => new Option(`${names.of(c)} (+${DIAL[c]})`, c)));
country.value = DIAL[saved()] ? saved() : 'IN';

country.onchange = () => { save(); show(!!number.value); };
number.oninput = e => e.inputType === 'insertFromPaste' ? tidy() : show();
number.onchange = tidy;
number.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); tidy(); $('open').click(); } };
text.oninput = () => show();

// Phones open the app straight from this page; a computer gets a new tab.
if (matchMedia('(pointer:fine)').matches) $('open').target = '_blank';
$('open').onclick = e => { if (!link) { e.preventDefault(); show(true); number.focus(); } };
$('open').onkeydown = e => { if (!link && e.key === 'Enter') $('open').click(); };

let timer;
$('copy').onclick = async () => {
  let done = true;
  try { await navigator.clipboard.writeText(link); } catch { done = false; }
  $('copy').textContent = done ? 'Copied' : 'Could not copy';
  clearTimeout(timer); timer = setTimeout(() => { $('copy').textContent = 'Copy link'; }, 1600);
};
$('clear').onclick = () => { number.value = text.value = ''; show(); number.focus(); };

$('paste').hidden = !navigator.clipboard?.readText;
$('paste').onclick = async () => {
  let copied = null;
  try { copied = (await navigator.clipboard.readText()).replace(/\s+/g, ' ').trim().slice(0, 300); } catch {}
  if (copied && /\p{Nd}/u.test(copied)) { number.value = copied; return tidy(); }
  number.focus();
  $('error').textContent = copied === null ? 'The browser did not allow pasting. Paste into the box yourself.' : 'No number is copied yet.';
};
addEventListener('pageshow', () => show()); // the browser may fill in the old values
show();
