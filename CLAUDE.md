# SK Target Travnik – upute za Claude

- S korisnikom komuniciraj na bosanskom.
- Naziv kluba je samo "SK Target" (puni: "SK Target Travnik"), nigdje "SSK" ni
  "Sportski streljački klub". Logo kluba (slika) ostaje kakav jeste.
- Repo: avision-digital/sktarget, hosting Vercel (push na `main` se sam objavi).
- Domena: glavna adresa je https://sktarget.ba (bez www). DNS je kod Globalhosta (A @ i CNAME www
  prema Vercelu, mail ostaje na Globalhostu). www se preusmjerava u Vercel Domains;
  sktarget.vercel.app je uklonjen iz projekta (korisnik ga ne želi vratiti). Canonical, hreflang, sitemap i security.txt
  uzimaju `SITE_URL`, a na Vercelu bez nje https://sktarget.ba (build.mjs).
- Sajt je statički, bez paketa: `node scripts/build.mjs` pravi `dist/` iz `content/site.json`
  (šablon `lib/render.mjs`, tekstovi `lib/i18n.mjs`, pravila sadržaja `lib/schema.mjs`).
- Svaki tekst postoji na tri jezika (bs, en, de); izmjena teksta ide u sve tri verzije.
  Admin nema izbor jezika u zaglavlju: ispod svakog tekstualnog polja su dugmad BOS / ENG / DEU,
  a čuvanje se odbije (i u `lib/schema.mjs`) dok polje s tekstom nema sva tri jezika.
- Sadržaj mijenja klub kroz admin (`/admin`), koji pravi commit u `content/site.json` i
  `public/uploads/`. Ne prepisuj te izmjene; prije rada povuci zadnji `main`.
- Tajne (`ADMIN_PASSWORD`, `GITHUB_TOKEN`, `SESSION_SECRET`) su samo u Vercel
  Environment Variables. Nikad ih ne upisuj u kod.
- `vercel.json` ima CSP. Bez inline skripti i inline `style` atributa; jedina inline
  skripta je BOOT_SCRIPT u `lib/render.mjs` i njen sha256 mora biti u CSP-u (build to provjerava).
- Animacije: GSAP u `public/js/site.js`, uvijek kroz `gsap.matchMedia` s
  `prefers-reduced-motion: no-preference`; sajt mora raditi i bez JS-a.
- Lokalno: `ADMIN_PASSWORD=... node scripts/dev.mjs` (bez `GITHUB_TOKEN` u okruženju admin
  piše u lokalne fajlove).
- Forme: `api/posalji.js` (+ `lib/server/mail.mjs`, SMTP bez paketa) šalje mail klubu; Vercel
  varijable SMTP_USER i SMTP_PASS (Gmail lozinka za aplikaciju), neobavezno MAIL_TO. Provjera bez
  slanja: `/api/posalji?provjera=1` (samo za prijavljenog admina). EmailJS se više ne koristi (ni u CSP-u). Datum rođenja ima
  vlastiti kalendar (`.field--date`, site.js): godina → mjesec → dan, budući datumi zaključani.
- Zaštita formi od botova (api/posalji.js + site.js `proofFor`/`send`): `GET ?izazov=1` daje
  HMAC-potpisan izazov (ključ FORM_SECRET, SESSION_SECRET ili izveden iz postojećih tajni),
  browser nađe n da SHA-256("c:n") ima 14 nula-bitova i šalje `c` i `n`; server traži bar 3 s
  od izdavanja, najviše 2 h, jednokratno (provjera tek poslije polja). Uz to polje-mamac
  `website`, filter linkova (tiho "uspije") i 5 slanja / 10 min po IP-u. Bez vanjskih servisa.
- Admin: najviše 15 vijesti (schema `autoDrop: 'date'`): 16. uklanja najstariju, "Otkaži" je vraća;
  fotografije se brišu bez "Sigurno?" (stavke liste i dalje traže potvrdu).
- Nigdje nema browserovih kontrola: u adminu padajući meni ide kroz `ddSelect`, datum i datum s
  vremenom kroz `datePicker` (vlastiti kalendar, prikaz DD.MM.GGGG, čuva GGGG-MM-DD[THH:MM]),
  potvrda kroz `confirmDialog` (ne `window.confirm`), a `title` iz `h()` postaje `data-tip` i
  vlastiti oblačić (`.tip`). Na sajtu je kalendar za datum rođenja vlastiti (`.field--date`).
- Scroller je zlatni i na sajtu i u adminu; označen tekst ima zlatnu, blago prozirnu podlogu
  (na zlatnim površinama tamnu); `-webkit-tap-highlight-color: transparent` na svemu.
- Manji ekran, manji tekst: `html` font-size 96.875% do 1000px, 93.75% do 600px, 90% do 380px
  (sve u rem-ovima se smanji); polja ostaju 16px da iOS ne zumira.
- Google mapa u Kontaktu se prikazuje uvijek, bez klika (klub tako želi): iframe se učita sam
  kad je blizu ekrana (IntersectionObserver u site.js). Politika privatnosti to navodi (Google
  dobija IP i može postaviti kolačiće); ako se mapa promijeni, ažurirati i politiku.
- Politika privatnosti: `/privatnost`, `/english/privacy`, `/german/datenschutz`. Tekst se uređuje
  u adminu (sekcija "Politika privatnosti", `content/site.json` → `privacy`: datum izmjene, uvod,
  odjeljci i tabela kolačića); `lib/privacy.mjs` ima samo natpise i izgled. U tekstu odjeljka
  "## " je podnaslov, "- " stavka liste, a email i https:// linkovi postaju klikabilni. Admin
  podržava listu unutar sekcije (`type: 'list'` u polju objekta). Link je u footeru i ispod
  forme Učlani se. Kad se doda kolačić, servis ili nova forma, ažurirati i politiku.
- Članstvo: treninzi od 11 godina (provjera u site.js i api/posalji.js, ne mijenjati). Za dijete
  mlađe od 16 prijavu šalje roditelj; mlađi od 18 prije učlanjenja donose pisanu saglasnost
  roditelja i rodni list (napomena ispod forme, FAQ i politika privatnosti).
- Svaka promjena na hover i otvaranje menija/kalendara/stavki ima glatki prelaz (bez "tvrdih").
- Header admina je uvijek u jednom redu: do 900px dugme glasi samo "Sačuvaj" (`.btn__short`),
  do 600px stanje je obojena tačka (tekst u `title`), a "Admin" pored loga se skriva.
- Vijesti: svaka ima svoj članak na tri jezika (`/vijesti/<adresa>`, `/english/news/<adresa>`,
  `/german/news/<adresa>`), s tekstom i fotografijama iz admina. Adresa (slug) se pravi iz
  naslova pri čuvanju i poslije se ne mijenja. Članak je širine stranice; naslovna i dodatne
  fotografije su u nižoj traci (cijela fotografija u sredini, ista zamućena iza nje) sa
  strelicama, brojačem i sličicama; ispod su sve ostale vijesti u traci (bez dugmeta "Sve
  vijesti"). Nema linka ni dugmeta za originalnu (Facebook) objavu, ni na sajtu ni u adminu.
- Izgled: nav je uvijek vidljiv, logo u navu je zlatni (`logo-gold.webp`); hero je video preko
  cijelog ekrana, nikad viši od ekrana, slogan u sredini uvijek u dva reda (širina najviše 78rem) (site.js `fitLines`
  smanji font); loader (pri svakom učitavanju, ali ne kad se promijeni jezik: site.js upiše
  `sk-nl` u sessionStorage, a BOOT_SCRIPT ga pročita) crta metu, pogodak pa zlatni logo. Pri
  promjeni jezika stranica se otvori na istom mjestu (`sk-pos`: sekcija + udio), a elementi iznad
  ekrana se odmah prikažu. Galerija se slaže u pune redove bez praznih mjesta; sponzori su u boji
  i sami klize (ispod miša sporije), mogu se ručno pomjerati (prevlačenje mišem sa zamahom, prst,
  točkić) i odmah nastave; Google mapa je bez filtera. Velika dugmad su magnetna (ne dugme u
  navu). U navu zlatna kapsula (bez tačke ispod linka) glatko klizi do linka aktivne sekcije (`.nav__ind`).
- Kursor (samo miš) je meta: krug, četiri kraka koji vire iz kruga i popunjena tačka u sredini;
  sistemski kursor je sakriven osim u poljima za tekst; iznad trake za skrolanje (i dok se vuče)
  meta nestane, a kad se miš vrati, blago se pojavi. Žuta dugmad na hover postaju tamnosiva.
- Naslovi sekcija nemaju nadnaslov: samo naslov, veliki broj u pozadini i sivi podnaslov.
- Travnik Kup: iznad "Tradicionalni državni kup", prva riječ naslova (Travnik) sama u svom
  redu i žuta, ostatak ("Kup je za...") iste veličine ispod i uvijek u jednom redu; bez dugmeta
  (site.js `fitCup` smanji naslov ako duži red ne stane).
  Kup traje jedan dan (site.js `LIVE = DAY`): tog dana je slavlje, zatim odbrojavanje do iduće godine.
- Hero na telefonu (do 600px): naslov clamp(2.9rem, 12.8vw, 4.5rem) uz `fitLines` (dva reda),
  dugmad 15.5rem široka i 3.1rem visoka.
- O klubu do 1000px: slike zauzimaju cijelu širinu sadržaja (druga slika ima tamni okvir kao
  `box-shadow`, ne `border`, da se ne suzi).
- Česta pitanja (od 1000px): lijeva strana je iste visine kao lista pitanja, kartica
  "Postavite nam pitanje" stoji na dnu.
- Pitanje se šalje u dva koraka: "Pošalji" otvara prozor za kontakt (`.askdlg`, `#ask-contact`):
  ime i email ili telefon (bar jedno). Server (`api/posalji.js`, kind "ask") odbija pitanje bez
  kontakta; Reply-To je email pošiljaoca ako ga je upisao.
- Kontakt: email i telefoni lijevo, mapa desno, ispod tanka kartica cijelom širinom
  (lokacija, radno vrijeme, dugme za Google Maps).
- Učlani se: lijevi okvir zadrži visinu kad se poruka razvuče, poruka ne može biti niža od
  početne (site.js `lockJoin`).
- Favicon je originalni okrugli logo (`public/favicon.ico`).
- Kontakti kluba: predsjednica Amila Repak +387 62 885 744, potpredsjednik Imran Kasumović
  +387 60 30 94 714, sekretar Munever Suljić +387 61 711 717. U footeru: logo kluba, ispod
  kratko o klubu (`footer.about` iz admina), mali slogan i društvene mreže; kontakt i bilten u
  karticama iste visine; logo Travnika sam u sredini ispod; istaknuto "U sjećanju na rahmetli
  Nedžada Šantu", a u dnu autorska prava lijevo, diskretan link na /admin u sredini i potpis
  "Dizajnirao i izradio – Avision Digital" s malim logom iza imena (https://avision.digital).
