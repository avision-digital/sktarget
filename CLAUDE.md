# SSK Target Travnik – upute za Claude

- S korisnikom komuniciraj na bosanskom.
- Repo: avision-digital/sktarget, hosting Vercel (push na `main` se sam objavi).
- Sajt je statički, bez paketa: `node scripts/build.mjs` pravi `dist/` iz `content/site.json`
  (šablon `lib/render.mjs`, tekstovi `lib/i18n.mjs`, pravila sadržaja `lib/schema.mjs`).
- Svaki tekst postoji na tri jezika (bs, en, de); izmjena teksta ide u sve tri verzije.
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
- Kontakti kluba: predsjednica Amila Repak +387 62 885 744, potpredsjednik Imran Kasumović
  +387 60 30 94 714, sekretar Munever Suljić +387 61 711 717. U footeru potpis
  "Izradio Avision Digital" s linkom na https://avision.digital.
