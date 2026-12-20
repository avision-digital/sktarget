// Politika privatnosti (tri jezika). Podatke o klubu potvrdio je klub (decembar 2026).
// Tekst je u kodu, ne u adminu: izmjena ide kroz pravnika/klub, pa kroz ovaj fajl.
// Tokeni u tekstu: {email} (mailto link), {azlp} (link na Agenciju), {maps} (Googleova pravila o kolačićima).

import { LANGS, UI, formatDate } from './i18n.mjs';
import { esc, headHtml, navHtml, footerHtml, toTopHtml, pageDataHtml, ICON, NAME } from './render.mjs';

export const PRIVACY_UPDATED = '2026-12-20';

export const PRIVACY = {
  bs: {
    title: 'Politika privatnosti',
    updated: 'Posljednja izmjena',
    intro: 'Ovdje piše koje lične podatke Streljački klub Target prikuplja preko ovog sajta, zašto, koliko dugo ih čuva i koja prava imate.',
    sections: [
      { h: 'Ko je odgovoran za vaše podatke', blocks: [
        { p: 'Streljački klub Target, Pirota bb, 72270 Travnik, Bosna i Hercegovina.' },
        { p: 'Email: {email}' },
        { p: 'Osoba zadužena za zaštitu ličnih podataka: Amila Repak.' },
      ] },
      { h: 'Koje podatke prikupljamo i zašto', blocks: [
        { h3: 'Prijava za učlanjenje' },
        { ul: ['ime i prezime', 'email adresa', 'broj telefona', 'datum rođenja', 'napomena, ako je upišete'] },
        { p: 'Ove podatke koristimo samo da vas kontaktiramo u vezi s učlanjenjem, treninzima ili radionicom "Sigurnosno rukovanje oružjem". Obrađujemo ih na vaš zahtjev, jer ste sami poslali prijavu. Datum rođenja tražimo jer članstvo i treninzi zavise od uzrasta.' },
        { h3: 'Maloljetnici' },
        { ul: [
          'Treninzi su dostupni od 11 godina.',
          'Za dijete mlađe od 16 godina prijavu šalje roditelj ili staratelj.',
          'Za sve mlađe od 18 godina, prije učlanjenja roditelj ili staratelj potpisuje pisanu saglasnost i donosi rodni list djeteta.',
        ] },
        { h3: 'Pitanje (Česta pitanja)' },
        { p: 'Forma za pitanje šalje samo tekst pitanja, bez imena i kontakta. Molimo da u pitanje ne upisujete lične podatke.' },
        { h3: 'Tehnički podaci pri posjeti' },
        { p: 'Pri svakoj posjeti server obrađuje vašu IP adresu, vrijeme pristupa i podatke o pregledniku. To je potrebno da sajt radi i da bude zaštićen od zloupotrebe (npr. ograničenje broja slanja forme s jedne adrese). Te podatke ne koristimo za praćenje ni za oglašavanje.' },
      ] },
      { h: 'Kome se podaci prosljeđuju', blocks: [
        { ul: [
          'Google (Gmail): poruke iz formi stižu kao email u sandučić kluba kod Googlea.',
          'Vercel Inc.: hosting sajta. Obrađuje tehničke podatke i kratko sadržaj forme dok se email šalje. Podaci iz formi se ne pohranjuju na sajtu.',
          'Google Maps: mapa u odjeljku Kontakt učitava se tek kad kliknete "Prikaži mapu". Tek tada Google dobija vašu IP adresu i podatke o pregledniku.',
        ] },
        { p: 'Podatke iz formi na sajtu ne šaljemo savezu ni drugim organizacijama. Ako kao član kluba učestvujete na takmičenjima, klub savezu dostavlja potrebne podatke u okviru članstva; to se ne radi preko ovog sajta.' },
        { p: 'Vaše podatke ne prodajemo i ne koristimo za oglašavanje.' },
      ] },
      { h: 'Prijenos podataka van Bosne i Hercegovine', blocks: [
        { p: 'Google i Vercel mogu obrađivati podatke i van Bosne i Hercegovine, uključujući Evropsku uniju i SAD, u skladu sa svojim pravilima o zaštiti podataka.' },
      ] },
      { h: 'Koliko dugo čuvamo podatke', blocks: [
        { ul: [
          'Prijave osoba koje ne postanu članovi brišemo najkasnije 12 mjeseci nakon prijema.',
          'Podatke članova čuvamo u evidenciji članstva dok traje članstvo.',
          'Pitanja iz forme čuvamo dok ne odgovorimo, a najduže 12 mjeseci.',
          'Tehničke zapise čuva hosting provajder kratko, prema svojim pravilima.',
        ] },
      ] },
      { h: 'Kolačići i slične tehnologije', blocks: [
        { p: 'Sajt ne koristi kolačiće za analitiku ni oglašavanje i ne prati posjetioce. Zato nema ni bannera za kolačiće. Koristimo samo sljedeće:' },
        { table: {
          head: ['Naziv', 'Pružalac', 'Svrha', 'Vrsta', 'Trajanje'],
          rows: [
            ['sk-nl, sk-pos (sessionStorage)', 'ovaj sajt', 'pri promjeni jezika ostaje ista pozicija na stranici i ne ponavlja se uvodna animacija', 'neophodno', 'do zatvaranja kartice'],
            ['sk-map (sessionStorage)', 'ovaj sajt', 'pamti da ste kliknuli "Prikaži mapu"', 'neophodno', 'do zatvaranja kartice'],
            ['ssk_admin (kolačić)', 'ovaj sajt', 'prijava u administraciju; dobijaju ga samo osobe koje uređuju sajt', 'neophodno', '12 sati'],
            ['Google Maps', 'Google', 'prikaz mape, tek nakon klika na "Prikaži mapu"', 'treća strana', 'prema pravilima Googlea ({maps})'],
          ],
        } },
      ] },
      { h: 'Vaša prava', blocks: [
        { p: 'Možete zatražiti uvid u svoje podatke, njihovu ispravku ili brisanje, ograničenje obrade i uložiti prigovor na obradu. Zahtjev pošaljite na {email}. Odgovaramo bez odgađanja, najkasnije u roku od 30 dana.' },
        { p: 'Pritužbu možete podnijeti i Agenciji za zaštitu ličnih podataka u Bosni i Hercegovini ({azlp}).' },
      ] },
      { h: 'Sigurnost', blocks: [
        { p: 'Sajt radi isključivo preko sigurne veze (HTTPS). Forme su zaštićene od automatskog slanja, a podaci iz njih se ne čuvaju u bazi na sajtu nego se šalju direktno na email kluba.' },
      ] },
      { h: 'Izmjene', blocks: [
        { p: 'Ako promijenimo način obrade podataka, ažuriramo ovu stranicu i datum posljednje izmjene.' },
      ] },
    ],
  },

  en: {
    title: 'Privacy Policy',
    updated: 'Last updated',
    intro: 'This page explains which personal data Shooting Club Target collects through this website, why, how long it is kept and what rights you have.',
    sections: [
      { h: 'Who is responsible for your data', blocks: [
        { p: 'Streljački klub Target (Shooting Club Target), Pirota bb, 72270 Travnik, Bosnia and Herzegovina.' },
        { p: 'Email: {email}' },
        { p: 'Person responsible for data protection: Amila Repak.' },
      ] },
      { h: 'What data we collect and why', blocks: [
        { h3: 'Membership application' },
        { ul: ['first and last name', 'email address', 'phone number', 'date of birth', 'a note, if you write one'] },
        { p: 'We use this data only to contact you about membership, training or the "Safe Firearm Handling" workshop. We process it at your request, because you sent the application yourself. We ask for your date of birth because membership and training depend on age.' },
        { h3: 'Minors' },
        { ul: [
          'Training is available from the age of 11.',
          'For a child under 16, the application is sent by a parent or guardian.',
          'For everyone under 18, a parent or guardian signs a written consent and brings the child\'s birth certificate before membership.',
        ] },
        { h3: 'Question (FAQ)' },
        { p: 'The question form sends only the text of your question, without a name or contact details. Please do not include personal data in your question.' },
        { h3: 'Technical data when visiting' },
        { p: 'On every visit the server processes your IP address, time of access and browser details. This is needed for the website to work and to protect it from abuse (for example, limiting how often a form can be sent from one address). We do not use this data for tracking or advertising.' },
      ] },
      { h: 'Who receives the data', blocks: [
        { ul: [
          'Google (Gmail): form messages arrive as email in the club\'s Google mailbox.',
          'Vercel Inc.: website hosting. It processes technical data and briefly the form content while the email is sent. Form data is not stored on the website.',
          'Google Maps: the map in the Contact section loads only when you click "Show map". Only then does Google receive your IP address and browser details.',
        ] },
        { p: 'We do not send data from the website forms to any federation or other organisation. If you take part in competitions as a club member, the club provides the necessary data to the federation as part of membership; this is not done through this website.' },
        { p: 'We do not sell your data or use it for advertising.' },
      ] },
      { h: 'Transfers outside Bosnia and Herzegovina', blocks: [
        { p: 'Google and Vercel may process data outside Bosnia and Herzegovina, including in the European Union and the USA, in line with their own data protection rules.' },
      ] },
      { h: 'How long we keep data', blocks: [
        { ul: [
          'Applications from people who do not become members are deleted no later than 12 months after receipt.',
          'Members\' data is kept in the membership records for as long as the membership lasts.',
          'Questions are kept until we answer them, and for no more than 12 months.',
          'Technical logs are kept briefly by the hosting provider under its own rules.',
        ] },
      ] },
      { h: 'Cookies and similar technologies', blocks: [
        { p: 'The website does not use cookies for analytics or advertising and does not track visitors, so there is no cookie banner. We only use the following:' },
        { table: {
          head: ['Name', 'Provider', 'Purpose', 'Type', 'Duration'],
          rows: [
            ['sk-nl, sk-pos (sessionStorage)', 'this website', 'keeps your position on the page and skips the intro animation when you switch language', 'necessary', 'until the tab is closed'],
            ['sk-map (sessionStorage)', 'this website', 'remembers that you clicked "Show map"', 'necessary', 'until the tab is closed'],
            ['ssk_admin (cookie)', 'this website', 'login to the site administration; only set for people who edit the website', 'necessary', '12 hours'],
            ['Google Maps', 'Google', 'shows the map, only after you click "Show map"', 'third party', 'according to Google\'s rules ({maps})'],
          ],
        } },
      ] },
      { h: 'Your rights', blocks: [
        { p: 'You can request access to your data, its correction or deletion, restriction of processing, and object to processing. Send your request to {email}. We reply without delay and within 30 days at the latest.' },
        { p: 'You can also file a complaint with the Personal Data Protection Agency of Bosnia and Herzegovina ({azlp}).' },
      ] },
      { h: 'Security', blocks: [
        { p: 'The website runs only over a secure connection (HTTPS). The forms are protected against automated submissions, and their data is not stored in a database on the website but sent directly to the club\'s email.' },
      ] },
      { h: 'Changes', blocks: [
        { p: 'If we change how we process data, we will update this page and the date of the last update.' },
      ] },
    ],
  },

  de: {
    title: 'Datenschutzerklärung',
    updated: 'Zuletzt aktualisiert',
    intro: 'Hier steht, welche personenbezogenen Daten der Schützenverein Target über diese Website erhebt, wozu, wie lange sie gespeichert werden und welche Rechte Sie haben.',
    sections: [
      { h: 'Verantwortlich für Ihre Daten', blocks: [
        { p: 'Streljački klub Target (Schützenverein Target), Pirota bb, 72270 Travnik, Bosnien und Herzegowina.' },
        { p: 'E-Mail: {email}' },
        { p: 'Zuständig für den Datenschutz: Amila Repak.' },
      ] },
      { h: 'Welche Daten wir erheben und wozu', blocks: [
        { h3: 'Mitgliedsanmeldung' },
        { ul: ['Vor- und Nachname', 'E-Mail-Adresse', 'Telefonnummer', 'Geburtsdatum', 'eine Anmerkung, falls Sie eine schreiben'] },
        { p: 'Diese Daten nutzen wir nur, um Sie wegen der Mitgliedschaft, des Trainings oder des Workshops „Sicherer Umgang mit Waffen“ zu kontaktieren. Wir verarbeiten sie auf Ihre Anfrage, weil Sie die Anmeldung selbst gesendet haben. Das Geburtsdatum fragen wir ab, weil Mitgliedschaft und Training vom Alter abhängen.' },
        { h3: 'Minderjährige' },
        { ul: [
          'Das Training ist ab 11 Jahren möglich.',
          'Für ein Kind unter 16 Jahren sendet ein Elternteil oder Erziehungsberechtigter die Anmeldung.',
          'Für alle unter 18 Jahren unterschreibt ein Elternteil oder Erziehungsberechtigter vor der Mitgliedschaft eine schriftliche Einwilligung und bringt die Geburtsurkunde des Kindes mit.',
        ] },
        { h3: 'Frage (Häufige Fragen)' },
        { p: 'Das Frageformular sendet nur den Text Ihrer Frage, ohne Namen oder Kontaktdaten. Bitte schreiben Sie keine personenbezogenen Daten in Ihre Frage.' },
        { h3: 'Technische Daten beim Besuch' },
        { p: 'Bei jedem Besuch verarbeitet der Server Ihre IP-Adresse, die Zugriffszeit und Angaben zum Browser. Das ist nötig, damit die Website funktioniert und vor Missbrauch geschützt ist (z. B. Begrenzung, wie oft ein Formular von einer Adresse gesendet werden kann). Wir nutzen diese Daten nicht für Tracking oder Werbung.' },
      ] },
      { h: 'Wer die Daten erhält', blocks: [
        { ul: [
          'Google (Gmail): Nachrichten aus den Formularen kommen als E-Mail im Postfach des Vereins bei Google an.',
          'Vercel Inc.: Hosting der Website. Verarbeitet technische Daten und kurz den Formularinhalt, während die E-Mail gesendet wird. Formulardaten werden auf der Website nicht gespeichert.',
          'Google Maps: Die Karte im Bereich Kontakt wird erst geladen, wenn Sie auf „Karte anzeigen“ klicken. Erst dann erhält Google Ihre IP-Adresse und Angaben zum Browser.',
        ] },
        { p: 'Daten aus den Formularen der Website geben wir nicht an einen Verband oder andere Organisationen weiter. Wenn Sie als Vereinsmitglied an Wettkämpfen teilnehmen, übermittelt der Verein dem Verband die nötigen Daten im Rahmen der Mitgliedschaft; das geschieht nicht über diese Website.' },
        { p: 'Wir verkaufen Ihre Daten nicht und nutzen sie nicht für Werbung.' },
      ] },
      { h: 'Übermittlung außerhalb von Bosnien und Herzegowina', blocks: [
        { p: 'Google und Vercel können Daten auch außerhalb von Bosnien und Herzegowina verarbeiten, auch in der Europäischen Union und in den USA, gemäß ihren eigenen Datenschutzregeln.' },
      ] },
      { h: 'Wie lange wir Daten speichern', blocks: [
        { ul: [
          'Anmeldungen von Personen, die nicht Mitglied werden, löschen wir spätestens 12 Monate nach Eingang.',
          'Daten von Mitgliedern bewahren wir in der Mitgliederverwaltung auf, solange die Mitgliedschaft besteht.',
          'Fragen bewahren wir auf, bis wir sie beantwortet haben, höchstens 12 Monate.',
          'Technische Protokolle speichert der Hosting-Anbieter kurzzeitig nach seinen eigenen Regeln.',
        ] },
      ] },
      { h: 'Cookies und ähnliche Technologien', blocks: [
        { p: 'Die Website verwendet keine Cookies für Analyse oder Werbung und verfolgt keine Besucher, deshalb gibt es auch keinen Cookie-Banner. Wir verwenden nur Folgendes:' },
        { table: {
          head: ['Name', 'Anbieter', 'Zweck', 'Art', 'Dauer'],
          rows: [
            ['sk-nl, sk-pos (sessionStorage)', 'diese Website', 'beim Sprachwechsel bleibt die Position auf der Seite erhalten und die Einleitungsanimation entfällt', 'notwendig', 'bis der Tab geschlossen wird'],
            ['sk-map (sessionStorage)', 'diese Website', 'merkt sich, dass Sie auf „Karte anzeigen“ geklickt haben', 'notwendig', 'bis der Tab geschlossen wird'],
            ['ssk_admin (Cookie)', 'diese Website', 'Anmeldung in der Verwaltung; nur für Personen, die die Website bearbeiten', 'notwendig', '12 Stunden'],
            ['Google Maps', 'Google', 'Anzeige der Karte, erst nach Klick auf „Karte anzeigen“', 'Drittanbieter', 'nach den Regeln von Google ({maps})'],
          ],
        } },
      ] },
      { h: 'Ihre Rechte', blocks: [
        { p: 'Sie können Auskunft über Ihre Daten, deren Berichtigung oder Löschung und die Einschränkung der Verarbeitung verlangen sowie der Verarbeitung widersprechen. Senden Sie Ihre Anfrage an {email}. Wir antworten unverzüglich, spätestens innerhalb von 30 Tagen.' },
        { p: 'Sie können sich auch bei der Agentur für den Schutz personenbezogener Daten in Bosnien und Herzegowina beschweren ({azlp}).' },
      ] },
      { h: 'Sicherheit', blocks: [
        { p: 'Die Website läuft ausschließlich über eine sichere Verbindung (HTTPS). Die Formulare sind gegen automatisches Absenden geschützt, und ihre Daten werden nicht in einer Datenbank auf der Website gespeichert, sondern direkt an die E-Mail des Vereins gesendet.' },
      ] },
      { h: 'Änderungen', blocks: [
        { p: 'Wenn wir die Verarbeitung von Daten ändern, aktualisieren wir diese Seite und das Datum der letzten Änderung.' },
      ] },
    ],
  },
};

// Stranica politike privatnosti, u istom rasporedu kao članak.

const LINKS = {
  azlp: ['https://azlp.ba', 'azlp.ba'],
  maps: ['https://policies.google.com/technologies/cookies', 'policies.google.com'],
};

function inline(text, email) {
  return esc(text).replace(/\{(email|azlp|maps)\}/g, (_, k) => k === 'email'
    ? `<a href="mailto:${esc(email)}">${esc(email)}</a>`
    : `<a href="${LINKS[k][0]}" target="_blank" rel="noopener noreferrer">${LINKS[k][1]}</a>`);
}

function block(b, email) {
  if (b.h3) return `<h3>${esc(b.h3)}</h3>`;
  if (b.p) return `<p>${inline(b.p, email)}</p>`;
  if (b.ul) return `<ul>${b.ul.map((li) => `<li>${inline(li, email)}</li>`).join('')}</ul>`;
  if (b.table) return `<div class="policy__table" tabindex="0" role="region" aria-label="${esc(b.table.head[0])}"><table>
            <thead><tr>${b.table.head.map((h) => `<th scope="col">${esc(h)}</th>`).join('')}</tr></thead>
            <tbody>${b.table.rows.map((r) => `<tr>${r.map((v, i) => (i ? `<td data-label="${esc(b.table.head[i])}">${inline(v, email)}</td>` : `<th scope="row">${inline(v, email)}</th>`)).join('')}</tr>`).join('')}</tbody>
          </table></div>`;
  return '';
}

export function renderPrivacy(c, lang, opts = {}) {
  const ui = UI[lang];
  const P = PRIVACY[lang];
  const L = LANGS[lang];
  const s = c.settings || {};
  const email = s.email || '';
  const year = opts.year || new Date().getFullYear();
  const hrefs = Object.fromEntries(Object.entries(LANGS).map(([k, l]) => [k, l.privacy]));
  const home = L.path === '/' ? '/' : L.path;
  const jsonLd = { '@context': 'https://schema.org', '@type': 'WebPage', name: P.title, inLanguage: L.htmlLang, dateModified: PRIVACY_UPDATED };

  return `<!DOCTYPE html>
<html lang="${L.htmlLang}">
${headHtml({ lang, ui, title: `${P.title} | ${NAME}`, description: P.intro, path: L.privacy, alternates: hrefs, opts, jsonLd })}
<body class="page-article page-policy">
  <a class="skip" href="#main">${esc(ui.skip)}</a>

  ${navHtml({ lang, ui, s, home: false, langHrefs: hrefs })}

  ${toTopHtml(ui, '#main')}

  <main id="main">
    <article class="article policy">
      <header class="article__head wrap">
        <a class="article__back" href="${home}">${ICON.left}<span>${esc(ui.home)}</span></a>
        <p class="article__meta" data-reveal><span class="article__tag">${esc(P.updated)}</span><time datetime="${PRIVACY_UPDATED}">${esc(formatDate(PRIVACY_UPDATED, lang))}</time></p>
        <h1 class="article__title" data-split>${esc(P.title)}</h1>
      </header>
      <div class="article__content wrap">
        <div class="article__body policy__body">
          <p class="policy__intro">${esc(P.intro)}</p>
          ${P.sections.map((sec, i) => `<section aria-labelledby="pp-${i + 1}">
            <h2 id="pp-${i + 1}">${esc(sec.h)}</h2>
            ${sec.blocks.map((b) => block(b, email)).join('\n            ')}
          </section>`).join('\n          ')}
        </div>
      </div>
    </article>
  </main>

  ${footerHtml({ c, lang, ui, home: false, year })}

  ${pageDataHtml(c, lang, opts)}
</body>
</html>
`;
}
