# SK Target Travnik

Sajt kluba SK Target Travnik, na tri jezika (bosanski, engleski, njemački), s admin panelom za uređivanje sadržaja.

- Statički sajt bez paketa: HTML se pravi iz `content/site.json` skriptom `scripts/build.mjs` (samo Node, bez `npm install`).
- Animacije: GSAP, ScrollTrigger i SplitText, lokalno u `public/js/vendor/`.
- Forme (Učlani se, Pitanje) šalju mail klubu preko naše Vercel funkcije `/api/posalji` (SMTP, bez vanjskih servisa). Kod pitanja se nakon klika na "Pošalji" otvori prozor za ime i email ili telefon, da klub može odgovoriti. Datum rođenja ima vlastiti kalendar (godina → mjesec → dan), a može se i upisati rukom.
- Google mapa u Kontaktu se prikazuje uvijek (učita se sama kad joj posjetilac priđe). Sajt sam ne koristi kolačiće ni analitiku.
- Politika privatnosti je na `/privatnost` (EN `/english/privacy`, DE `/german/datenschutz`); tekst se uređuje u adminu, sekcija "Politika privatnosti".
- Admin panel je na `/admin`. Sadržaj se čuva kao commit u ovaj GitHub repo, a Vercel tada sam objavi novu verziju.

## Domena sktarget.ba

Glavna adresa je **https://sktarget.ba** (bez www); `www.sktarget.ba` i `sktarget.vercel.app` se trajno (301) preusmjeravaju na nju.

1. Vercel → projekat sktarget → **Settings → Domains → Add Domain** → `sktarget.ba` → izabrati da se `www.sktarget.ba` preusmjerava na `sktarget.ba`.
2. DNS je kod Globalhosta (global.ba → Domene → sktarget.ba → DNS Management), nameserveri ostaju njihovi. Upisano je:
   - `A` `sktarget.ba` → `216.198.79.1` (Vercel)
   - `CNAME` `www.sktarget.ba` → `c561b47d9571c97d.vercel-dns-017.com` (Vercel)
   - `MX` `sktarget.ba` → `mail.sktarget.ba` i `A` `mail.sktarget.ba` → `185.99.0.241` (mail ostaje na Globalhostu)
   Panel ne dozvoljava da se CNAME u istom snimanju zamijeni A zapisom istog imena: prvo obrisati i snimiti, pa dodati.
3. HTTPS certifikat Vercel pravi sam kad su obje domene zelene. Canonical, sitemap i hreflang uzimaju `SITE_URL`, a na Vercelu bez nje https://sktarget.ba.
4. `sktarget.vercel.app` se trajno preusmjerava na sktarget.ba (`vercel.json`).

## Vercel

Projekat je već povezan s ovim repoom. Svaki push na `main` se objavljuje sam. Postavke iz `vercel.json` (build komanda, folder `dist`, sigurnosna zaglavlja) ne treba dirati u Vercelu.

U Vercelu, **Settings → Environment Variables**, dodati (za Production):

| Varijabla | Obavezna | Šta je |
| --- | --- | --- |
| `ADMIN_PASSWORD` | da | Lozinka za admin panel, najmanje 10 znakova. |
| `GITHUB_TOKEN` | da | GitHub token kojim admin čuva izmjene u repo (vidi ispod). |
| `SMTP_USER` | da, za forme | Gmail adresa s koje forme šalju mail (npr. email kluba). |
| `SMTP_PASS` | da, za forme | Google **lozinka za aplikaciju** za taj nalog (vidi ispod), ne obična lozinka. |
| `MAIL_TO` | ne | Kome stižu prijave i pitanja. Zadano: ista adresa kao `SMTP_USER`. |
| `SESSION_SECRET` | ne | Dug nasumičan tekst za potpis prijave. Ako ga nema, izvodi se iz lozinke i tokena. |
| `SITE_URL` | ne | Glavna adresa sajta, npr. `https://sktarget.ba`. Koristi se za canonical, hreflang i sitemap. Na Vercelu je bez nje https://sktarget.ba. |
| `GITHUB_REPO` | ne | Zadano `avision-digital/sktarget`. |
| `GITHUB_BRANCH` | ne | Zadano `main`. |

Nakon dodavanja varijabli treba pokrenuti novi deploy (Deployments → zadnji deploy → Redeploy).

### Mail za forme (SMTP_USER i SMTP_PASS)

1. Na Google nalogu kluba uključite **2-Step Verification** (myaccount.google.com → Security).
2. Otvorite https://myaccount.google.com/apppasswords, upišite naziv (npr. "Sajt") i kliknite Create.
3. Dobijenu lozinku od 16 slova upišite u Vercel kao `SMTP_PASS`, a adresu tog naloga kao `SMTP_USER`. Zatim Redeploy.
4. Provjera bez slanja maila: prvo se prijavite na https://sktarget.ba/admin, pa u istom pregledniku otvorite https://sktarget.ba/api/posalji?provjera=1 (treba pisati "prijava uspjela"). Bez prijave adresa javlja da je provjera samo za admina.

Mail stiže na `MAIL_TO` (ako ga nema, na `SMTP_USER`); kod prijave za učlanjenje "Odgovori" ide direktno osobi koja se prijavila. Zaštita od botova (bez vanjskih servisa i bez "klikni slike" provjere):
- Server izda potpisan izazov, a browser u pozadini (dok osoba popunjava formu) izračuna mali zadatak (proof-of-work). Bot koji šalje direktno na `/api/posalji` bez toga biva odbijen.
- Slanje prije 3 sekunde od početka popunjavanja se odbija (čovjek ne popuni formu tako brzo); svaki izazov vrijedi za jedno slanje i najviše 2 sata.
- Skriveno polje-mamac i filter za linkove (link u imenu ili telefonu, ili više od jednog linka u poruci): takav upit tiho "uspije", ali mail se ne šalje.
- Najviše 5 slanja u 10 minuta s iste adrese.

### GitHub token

GitHub → Settings → Developer settings → Personal access tokens → **Fine-grained tokens** → Generate new token:

- Resource owner: **avision-digital** (ne lični nalog, inače token ne vidi repo za upis)
- Repository access: **Only select repositories** → `avision-digital/sktarget`
- Permissions → Repository permissions → **Contents: Read and write**
- Ostalo ostaje "No access".

Ako organizacija traži odobrenje tokena, vlasnik ga odobri u avision-digital → Settings → Personal access tokens → Pending requests. Repo je javan, pa se sadržaj čita i bez dobrog tokena; greška se vidi tek pri čuvanju ili slanju slike ("GitHub token ne smije pisati…").

Token ide samo u Vercel (nikad u kod ni u chat). Kad istekne, napraviti novi i zamijeniti ga u Vercelu.

## Admin panel

Adresa: `/admin`. Prijava lozinkom iz `ADMIN_PASSWORD`.

- Lijevo su sekcije sajta (postavke, početna, kup, o klubu, statistika, vijesti, učlani se, priče, citat, galerija, česta pitanja, sponzori, telefoni, radno vrijeme, footer).
- Ispod svakog tekstualnog polja su dugmad BOS / ENG / DEU za jezik tog polja (upisani jezik je zelen, trenutni žut). Izmjene se ne mogu sačuvati dok tekst nije upisan na sva tri jezika; brojač pored sekcije pokazuje koliko polja nije prevedeno.
- Slike se same smanje i pretvore u WebP prije slanja. Galerija prima više slika odjednom (i povlačenjem mišem).
- Bilten (PDF) se dodaje u sekciji Postavke. Dok ga nema, u footeru piše "Uskoro".
- Vijesti: svaka vijest ima svoj članak (naslovna slika, naslov, tekst i dodatne fotografije koje se u članku listaju strelicama). Vijesti može biti najviše 15: kad dodate 16., najstarija (po datumu) se sama ukloni, a „Otkaži” je vraća dok ne sačuvate. Fotografije se brišu odmah, bez potvrde. Nova objava koja još nije sačuvana može se ukloniti dugmetom „Otkaži” (u zaglavlju stavke ili „Otkaži dodavanje objave” na dnu); to važi i za ostale liste. Dugme s okom u listi vijesti otvara pregled članka. Adresa članka se napravi sama iz naslova kad se sačuva; poslije objave je ne treba mijenjati.
- Datum Travnik Kupa je u sekciji Postavke; odbrojavanje se samo prebaci na sljedeću godinu dan nakon početka kupa (kup traje jedan dan; tog dana sajt prikazuje da je kup u toku).
- "Pregled" otvara sajt s neobjavljenim izmjenama u novom tabu.
- "Sačuvaj" (ili Ctrl+S) pravi commit u repo; nova verzija sajta je online za otprilike minutu.
- Ako je neko drugi u međuvremenu sačuvao izmjene, admin to javi i ne prepiše ih.

Zaštita: kolačić prijave je HttpOnly i vrijedi 12 sati, poslije 5 pogrešnih lozinki prijava je zaključana 10 minuta, a server provjerava svaki sadržaj i svaki fajl (vrsta, veličina) prije commita.

## Rad na računaru

```bash
node scripts/build.mjs
```

```bash
ADMIN_PASSWORD=neka-lokalna-lozinka node scripts/dev.mjs
```

Sajt je tada na `http://localhost:3000`, admin na `http://localhost:3000/admin`. Bez `GITHUB_TOKEN`-a lokalni admin piše direktno u `content/site.json` i `public/uploads/`.

## Struktura

```
content/site.json     sav sadržaj sajta (uređuje se kroz admin)
lib/render.mjs        HTML šablon stranica (početna, članci vijesti, 404)
lib/i18n.mjs          jezici i fiksni tekstovi
lib/schema.mjs        pravila za sadržaj (dijele ih build, admin i server)
lib/server/           prijava, HTTP pomoćne funkcije, čuvanje preko GitHuba
api/                  Vercel funkcije za admin (login, logout, session, content, upload, save)
admin/                admin panel
public/               slike, video, fontovi, CSS, JS
scripts/build.mjs     pravi dist/
scripts/dev.mjs       lokalni server
vercel.json           build, zaglavlja, CSP, keširanje
```

Ako se doda vanjski servis (skripta, font, API), mora se dodati u CSP u `vercel.json`, inače ga browser blokira.

Izradio [Avision Digital](https://avision.digital).
