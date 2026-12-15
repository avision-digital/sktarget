// Tekstovi interfejsa (meni, dugmad, poruke) koji se ne uređuju u adminu.
// Sadržaj kluba (vijesti, galerija, FAQ...) je u content/site.json.

export const LANGS = {
  bs: { path: '/', newsBase: '/vijesti', htmlLang: 'bs', label: 'BOS', flag: 'flag-bs', name: 'Bosanski' },
  en: { path: '/english', newsBase: '/english/news', htmlLang: 'en', label: 'ENG', flag: 'flag-en', name: 'English' },
  de: { path: '/german', newsBase: '/german/news', htmlLang: 'de', label: 'DEU', flag: 'flag-de', name: 'Deutsch' },
};

export const MONTHS = {
  bs: ['januar', 'februar', 'mart', 'april', 'maj', 'juni', 'juli', 'august', 'septembar', 'oktobar', 'novembar', 'decembar'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  de: ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'],
};

export function formatDate(iso, lang) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
  if (!m) return '';
  const [, y, mo, d] = m;
  const day = Number(d), month = MONTHS[lang][Number(mo) - 1];
  if (lang === 'en') return `${month} ${day}, ${y}`;
  if (lang === 'de') return `${day}. ${month} ${y}`;
  return `${day}. ${month} ${y}.`;
}

export const UI = {
  bs: {
    founded: 'Osnovan', cupEyebrow: 'Tradicionalni Travnik Kup', storiesEyebrow: 'Naši strijelci', eyebrows: { news: 'Iz života kluba', join: 'Postani član', gallery: 'Trenuci iz streljane', faq: 'Imate pitanje?', contact: 'Javite nam se' }, addressTitle: 'Adresa', followUs: 'Pratite nas', menuTitle: 'Navigacija',
    title: 'SK Target Travnik | Streljački klub u Travniku',
    description: 'SK Target Travnik, streljački klub iz Travnika: vazdušna puška i pištolj, praktično streljaštvo i streličarstvo. Učlanite se, prijavite se na obuku za sigurno rukovanje oružjem ili nas posjetite u streljani.',
    ogLocale: 'bs_BA',
    skip: 'Preskoči na sadržaj',
    nav: { about: 'O klubu', news: 'Vijesti', join: 'Učlani se', gallery: 'Galerija', faq: 'Česta pitanja', contact: 'Kontaktirajte nas' },
    menu: 'Meni', closeMenu: 'Zatvori meni', language: 'Jezik', backToTop: 'Nazad na vrh', loading: 'Učitavanje',
    learnMore: 'Saznaj više', scrollDown: 'Skrolaj dalje',
    cupUnits: ['DANA', 'SATI', 'MINUTA', 'SEKUNDI'], cupButton: 'Kako to izgleda?',
    aboutTitle: ['Šta je to', 'SK Target?'], aboutButton: 'Budi i ti dio tima!',
    aboutAlt1: 'Strijelac vježba gađanje u streljani', aboutAlt2: 'Strijelac sa puškom',
    newsTitle: 'Vijesti', newsSubtitle: 'Pogledajte najnovija dešavanja u klubu', newsMore: 'Detaljnije', prev: 'Prethodna', next: 'Sljedeća',
    joinTitle: 'Učlani se', joinSubtitle: 'Pridruži se "Target Team Travnik"',
    form: {
      name: 'Ime i prezime', email: 'Email', phone: 'Broj telefona', birth: 'Datum rođenja (DD/MM/GGGG)',
      message: 'Dodatna pitanja ili napomene... (nije obavezno)', send: 'Pošalji prijavu', sending: 'Šaljem...',
    },
    storiesTitle: 'Inspirativne priče naših strijelaca',
    galleryTitle: 'Galerija', gallerySubtitle: 'Kroz slike doživite dio atmosfere Targeta', galleryAlt: 'Fotografija iz galerije',
    showMore: 'Prikaži više', showLess: 'Prikaži manje',
    close: 'Zatvori', download: 'Preuzmi sliku', photo: 'Fotografija',
    faqTitle: 'Česta pitanja', faqSubtitle: 'Zanimaju vas detalji? Netko je već pitao.',
    askTitle: 'Postavite nam i vi neko pitanje', askPlaceholder: 'Šta vas zanima?', askSend: 'Pošalji',
    sponsorsTitle: 'Naši ponosni sponzori',
    contactTitle: 'Kontakt', contactSubtitle: 'Vaše mišljenje nam je bitno',
    emailTitle: 'Email', emailNote: 'Oficijelni email kluba', phonesTitle: 'Brojevi telefona',
    location: 'Naša lokacija', hoursTitle: 'Radno vrijeme streljane:', openMap: 'Otvori u Google Maps', mapTitle: 'Mapa: SK Target Travnik',
    bilten: 'Preuzmi', biltenSoon: 'Uskoro',
    quickLinks: 'Brzi linkovi', home: 'Početna', contact: 'Kontakt', notFound: 'Stranica koju tražite ne postoji.',
    rights: 'Sva prava zadržana.', madeBy: 'Dizajnirao i izradio', admin: 'Admin',
    article: { back: 'Sve vijesti', original: 'Originalna objava', photos: 'Fotografije', more: 'Još vijesti', read: 'Pročitaj članak' },
    travnikAlt: 'Travnik, grad heroja',
    msg: {
      required: 'Molimo popunite sva polja!', email: 'Molimo unesite ispravan email!', phone: 'Molimo unesite ispravan broj telefona!',
      dateFormat: 'Molimo unesite datum u formatu DD/MM/GGGG!', date: 'Molimo unesite ispravan datum!',
      age: 'Nažalost, morate imati najmanje 11 godina da bi postali član', sent: 'Prijava uspješno poslana!',
      error: 'Imamo problema sa slanjem, molimo probajte kasnije!', askEmpty: 'Molimo prvo postavite pitanje!', askSent: 'Pitanje uspješno poslano!',
      slow: 'Sačekajte malo prije ponovnog slanja.',
    },
  },
  en: {
    founded: 'Founded', cupEyebrow: 'The traditional Travnik Cup', storiesEyebrow: 'Our shooters', eyebrows: { news: 'Club life', join: 'Become a member', gallery: 'Moments from the range', faq: 'Got a question?', contact: 'Get in touch' }, addressTitle: 'Address', followUs: 'Follow us', menuTitle: 'Navigation',
    title: 'SK Target Travnik | Shooting Club in Travnik',
    description: 'SK Target Travnik, a shooting club from Travnik, Bosnia and Herzegovina: air rifle and pistol, practical shooting and archery. Join the club, sign up for safe gun handling training or visit our shooting range.',
    ogLocale: 'en_US',
    skip: 'Skip to content',
    nav: { about: 'About Us', news: 'News', join: 'Join Us', gallery: 'Gallery', faq: 'FAQ', contact: 'Contact Us' },
    menu: 'Menu', closeMenu: 'Close menu', language: 'Language', backToTop: 'Back to top', loading: 'Loading',
    learnMore: 'Learn More', scrollDown: 'Scroll down',
    cupUnits: ['DAYS', 'HOURS', 'MINUTES', 'SECONDS'], cupButton: 'What does it look like?',
    aboutTitle: ['What is', 'SK Target?'], aboutButton: 'Be Part of the Team!',
    aboutAlt1: 'Person practicing shooting at a target', aboutAlt2: 'Shooter holding a rifle',
    newsTitle: 'News', newsSubtitle: 'See the latest events in the club', newsMore: 'More Details', prev: 'Previous', next: 'Next',
    joinTitle: 'Join Us', joinSubtitle: 'Join the "Target Team Travnik"',
    form: {
      name: 'Full Name', email: 'Email', phone: 'Phone Number', birth: 'Date of Birth (DD/MM/YYYY)',
      message: 'Additional questions or notes... (not required)', send: 'Send Application', sending: 'Sending...',
    },
    storiesTitle: 'Inspiring Stories of Our Shooters',
    galleryTitle: 'Gallery', gallerySubtitle: "Experience part of Target's atmosphere through photos", galleryAlt: 'Gallery photo',
    showMore: 'Show More', showLess: 'Show Less',
    close: 'Close', download: 'Download image', photo: 'Photo',
    faqTitle: 'Frequently Asked Questions', faqSubtitle: 'Interested in details? Someone already asked.',
    askTitle: 'Ask us a question too', askPlaceholder: 'What interests you?', askSend: 'Send',
    sponsorsTitle: 'Our Proud Sponsors',
    contactTitle: 'Contact', contactSubtitle: 'Your opinion matters to us',
    emailTitle: 'Email', emailNote: 'Official club email', phonesTitle: 'Phone Numbers',
    location: 'Our Location', hoursTitle: 'Shooting range hours:', openMap: 'Open in Google Maps', mapTitle: 'Map: SK Target Travnik',
    bilten: 'Download', biltenSoon: 'Coming soon',
    quickLinks: 'Quick Links', home: 'Home', contact: 'Contact', notFound: 'The page you are looking for does not exist.',
    rights: 'All rights reserved.', madeBy: 'Designed and developed by', admin: 'Admin',
    article: { back: 'All news', original: 'Original post', photos: 'Photos', more: 'More news', read: 'Read the article' },
    travnikAlt: 'Travnik logo',
    msg: {
      required: 'Please fill in all fields!', email: 'Please enter a valid email!', phone: 'Please enter a valid phone number!',
      dateFormat: 'Please enter the date in DD/MM/YYYY format!', date: 'Please enter a valid date!',
      age: 'Unfortunately, you must be at least 11 years old to become a member', sent: 'Application sent successfully!',
      error: 'We are having trouble sending, please try again later!', askEmpty: 'Please ask a question first!', askSent: 'Question sent successfully!',
      slow: 'Please wait a moment before sending again.',
    },
  },
  de: {
    founded: 'Gegründet', cupEyebrow: 'Der traditionelle Travnik-Cup', storiesEyebrow: 'Unsere Schützen', eyebrows: { news: 'Aus dem Vereinsleben', join: 'Mitglied werden', gallery: 'Momente vom Schießstand', faq: 'Haben Sie Fragen?', contact: 'Schreiben Sie uns' }, addressTitle: 'Adresse', followUs: 'Folgen Sie uns', menuTitle: 'Navigation',
    title: 'SK Target Travnik | Schützenverein in Travnik',
    description: 'SK Target Travnik, ein Schützenverein aus Travnik, Bosnien und Herzegowina: Luftgewehr und Luftpistole, praktisches Schießen und Bogenschießen. Werden Sie Mitglied, melden Sie sich zur Schulung im sicheren Umgang mit Waffen an oder besuchen Sie unseren Schießstand.',
    ogLocale: 'de_DE',
    skip: 'Zum Inhalt springen',
    nav: { about: 'Über uns', news: 'Neuigkeiten', join: 'Mitglied werden', gallery: 'Galerie', faq: 'FAQ', contact: 'Kontaktieren Sie uns' },
    menu: 'Menü', closeMenu: 'Menü schließen', language: 'Sprache', backToTop: 'Zurück nach oben', loading: 'Lädt',
    learnMore: 'Mehr erfahren', scrollDown: 'Weiter scrollen',
    cupUnits: ['TAGE', 'STUNDEN', 'MINUTEN', 'SEKUNDEN'], cupButton: 'Wie sieht das aus?',
    aboutTitle: ['Was ist', 'SK Target?'], aboutButton: 'Werden Sie Teil des Teams!',
    aboutAlt1: 'Person übt Schießen auf ein Ziel', aboutAlt2: 'Schütze hält ein Gewehr',
    newsTitle: 'Neuigkeiten', newsSubtitle: 'Sehen Sie die neuesten Ereignisse im Verein', newsMore: 'Mehr Details', prev: 'Zurück', next: 'Weiter',
    joinTitle: 'Mitglied werden', joinSubtitle: 'Treten Sie dem "Target Team Travnik" bei',
    form: {
      name: 'Vor- und Nachname', email: 'E-Mail', phone: 'Telefonnummer', birth: 'Geburtsdatum (TT/MM/JJJJ)',
      message: 'Zusätzliche Fragen oder Anmerkungen... (nicht erforderlich)', send: 'Bewerbung senden', sending: 'Wird gesendet...',
    },
    storiesTitle: 'Inspirierende Geschichten unserer Schützen',
    galleryTitle: 'Galerie', gallerySubtitle: 'Erleben Sie durch Bilder einen Teil der Target-Atmosphäre', galleryAlt: 'Galeriefoto',
    showMore: 'Mehr anzeigen', showLess: 'Weniger anzeigen',
    close: 'Schließen', download: 'Bild herunterladen', photo: 'Foto',
    faqTitle: 'Häufig gestellte Fragen', faqSubtitle: 'Interessieren Sie Details? Jemand hat schon gefragt.',
    askTitle: 'Stellen Sie uns auch eine Frage', askPlaceholder: 'Was interessiert Sie?', askSend: 'Senden',
    sponsorsTitle: 'Unsere stolzen Sponsoren',
    contactTitle: 'Kontakt', contactSubtitle: 'Ihre Meinung ist uns wichtig',
    emailTitle: 'E-Mail', emailNote: 'Offizielle E-Mail des Vereins', phonesTitle: 'Telefonnummern',
    location: 'Unser Standort', hoursTitle: 'Öffnungszeiten des Schießstands:', openMap: 'In Google Maps öffnen', mapTitle: 'Karte: SK Target Travnik',
    bilten: 'Herunterladen', biltenSoon: 'Demnächst',
    quickLinks: 'Schnelllinks', home: 'Startseite', contact: 'Kontakt', notFound: 'Die gesuchte Seite existiert nicht.',
    rights: 'Alle Rechte vorbehalten.', madeBy: 'Gestaltet und entwickelt von', admin: 'Admin',
    article: { back: 'Alle Neuigkeiten', original: 'Originalbeitrag', photos: 'Fotos', more: 'Weitere Neuigkeiten', read: 'Artikel lesen' },
    travnikAlt: 'Logo der Stadt Travnik',
    msg: {
      required: 'Bitte füllen Sie alle Felder aus!', email: 'Bitte geben Sie eine gültige E-Mail ein!', phone: 'Bitte geben Sie eine gültige Telefonnummer ein!',
      dateFormat: 'Bitte geben Sie das Datum im Format TT/MM/JJJJ ein!', date: 'Bitte geben Sie ein gültiges Datum ein!',
      age: 'Leider müssen Sie mindestens 11 Jahre alt sein, um Mitglied zu werden', sent: 'Bewerbung erfolgreich gesendet!',
      error: 'Beim Senden ist ein Problem aufgetreten, bitte versuchen Sie es später erneut!', askEmpty: 'Bitte stellen Sie zuerst eine Frage!', askSent: 'Frage erfolgreich gesendet!',
      slow: 'Bitte warten Sie einen Moment, bevor Sie erneut senden.',
    },
  },
};
