# SK Target Travnik – upute za Claude

- S korisnikom komuniciraj na bosanskom.
- Naziv kluba je samo "SK Target" (puni: "SK Target Travnik"), nigdje "SSK" ni
  "Sportski streljački klub". Logo kluba (slika) ostaje kakav jeste.
- Repo: avision-digital/sktarget, hosting Vercel (push na `main` se sam objavi).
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
- Vijesti: svaka ima svoj članak na tri jezika (`/vijesti/<adresa>`, `/english/news/<adresa>`,
  `/german/news/<adresa>`), s tekstom i fotografijama iz admina. Adresa (slug) se pravi iz
  naslova pri čuvanju i poslije se ne mijenja. Članak je širine stranice; naslovna i dodatne
  fotografije su u traci sa strelicama, brojačem i sličicama; ispod su sve ostale vijesti u
  traci (bez dugmeta "Sve vijesti"). Nema linka na originalnu (Facebook) objavu.
- Izgled: nav je uvijek vidljiv, logo u navu je zlatni (`logo-gold.webp`); hero je video preko
  cijelog ekrana, nikad viši od ekrana, slogan u sredini najviše u dva reda (site.js `fitLines`
  smanji font); loader (pri svakom učitavanju početne) crta metu, pogodak pa zlatni logo; galerija
  se slaže u pune redove bez praznih mjesta; sponzori su u boji; Google mapa je bez filtera.
- Kursor (samo miš) je meta: krug, četiri kraka koji vire iz kruga i popunjena tačka u sredini;
  sistemski kursor je sakriven osim u poljima za tekst. Žuta dugmad na hover postaju tamnosiva.
- Naslovi sekcija nemaju nadnaslov: samo naslov, veliki broj u pozadini i sivi podnaslov.
- Travnik Kup: iznad "Tradicionalni državni kup", prva riječ naslova (Travnik) u svom redu,
  žuta i široka kao ostatak naslova (site.js `fitCup`).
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
