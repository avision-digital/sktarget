// Slanje maila preko SMTP-a (Gmail: smtp.gmail.com, port 465, lozinka za aplikaciju).
// Bez paketa: samo ugrađeni moduli Node.js-a.
import tls from 'node:tls';
import crypto from 'node:crypto';

export const smtpConfig = () => ({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: Number(process.env.SMTP_PORT || 465),
  user: process.env.SMTP_USER || '',
  pass: (process.env.SMTP_PASS || '').replace(/\s+/g, ''), // Google lozinku za aplikaciju prikazuje s razmacima
});

// Šalje jedan mail; bez `raw` se samo prijavi na server (provjera postavki).
export function smtpSend(o) {
  return new Promise((resolve, reject) => {
    const s = tls.connect({ host: o.host, port: o.port, servername: o.host });
    let buf = '';
    let waiting = null;
    let done = false;
    const fail = (e) => { if (done) return; done = true; clearTimeout(timer); s.destroy(); reject(e); };
    const timer = setTimeout(() => fail(new Error(`SMTP: isteklo vrijeme (nema veze sa ${o.host}:${o.port})`)), o.timeout || 9000);
    s.setEncoding('utf8');
    s.on('data', (d) => { buf += d; pump(); });
    s.on('error', fail);
    s.on('close', () => { if (!done) fail(new Error('SMTP: veza je prekinuta')); });
    function pump() {
      if (!waiting) return;
      const lines = buf.split('\r\n');
      for (let i = 0; i < lines.length - 1; i++) {
        if (/^\d{3}(?: |$)/.test(lines[i])) {
          const reply = lines.slice(0, i + 1).join('\n');
          buf = lines.slice(i + 1).join('\r\n');
          const w = waiting; waiting = null; w(reply);
          return;
        }
      }
    }
    const read = () => new Promise((r) => { waiting = r; pump(); });
    async function cmd(line, code, label) {
      if (line != null) s.write(`${line}\r\n`);
      const rep = await read();
      if (!rep.startsWith(String(code))) throw new Error(`SMTP ${label}: ${rep.slice(0, 200)}`);
      return rep;
    }
    (async () => {
      await cmd(null, 220, 'pozdrav');
      await cmd('EHLO sktarget.ba', 250, 'EHLO');
      await cmd(`AUTH PLAIN ${Buffer.from(`\0${o.user}\0${o.pass}`, 'utf8').toString('base64')}`, 235, 'prijava');
      if (o.raw) {
        await cmd(`MAIL FROM:<${o.from}>`, 250, 'MAIL FROM');
        await cmd(`RCPT TO:<${o.to}>`, 250, 'RCPT TO');
        await cmd('DATA', 354, 'DATA');
        await cmd(`${o.raw.replace(/\r?\n/g, '\r\n').replace(/^\./gm, '..')}\r\n.`, 250, 'slanje');
      }
      done = true;
      clearTimeout(timer);
      s.end('QUIT\r\n');
      resolve();
    })().catch(fail);
  });
}

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// Ime u zaglavlju: obično ASCII ide u navodnicima, sve ostalo kodirano (zarez, < ili " ne mogu dodati adresu).
const enc = (s) => (/^[\x20-\x7e]*$/.test(s) && !/["\\]/.test(s) ? `"${s}"` : `=?UTF-8?B?${Buffer.from(s, 'utf8').toString('base64')}?=`);
const encSubject = (s) => (/^[\x20-\x7e]*$/.test(s) ? s : `=?UTF-8?B?${Buffer.from(s, 'utf8').toString('base64')}?=`);
const b64 = (s) => Buffer.from(s, 'utf8').toString('base64').replace(/.{1,76}/g, '$&\r\n');

// Mail s tabelom polja (tekst + HTML). replyTo: odgovor ide direktno pošiljaocu.
export function buildMail({ from, to, fromName, subject, title, rows, replyTo, note }) {
  const list = rows.filter((r) => r[1]);
  const text = `${list.map(([k, v]) => `${k}: ${v}`).join('\n')}\n${note ? `\n${note}\n` : ''}`;
  const td = 'padding:10px 14px;border-bottom:1px solid #e5e5e5;vertical-align:top;font-size:14px';
  const html = `<!doctype html><html><body style="margin:0;padding:24px;background:#f4f4f4;font-family:Arial,Helvetica,sans-serif;color:#111">
<table role="presentation" style="max-width:640px;width:100%;margin:0 auto;background:#fff;border:1px solid #e5e5e5;border-radius:12px;border-collapse:separate;border-spacing:0">
<tr><td colspan="2" style="padding:18px 14px;font-size:18px;font-weight:bold;border-bottom:3px solid #ffd700">${esc(title)}</td></tr>
${list.map(([k, v]) => `<tr><td style="${td};width:150px;color:#666;white-space:nowrap">${esc(k)}</td><td style="${td};white-space:pre-wrap">${esc(v)}</td></tr>`).join('\n')}
${note ? `<tr><td colspan="2" style="padding:14px;font-size:13px;color:#666">${esc(note)}</td></tr>` : ''}
</table></body></html>`;
  const bnd = `skt-${crypto.randomBytes(12).toString('hex')}`;
  return [
    `From: ${enc(fromName)} <${from}>`,
    `To: <${to}>`,
    ...(replyTo ? [`Reply-To: ${enc(replyTo.name)} <${replyTo.email}>`] : []),
    `Subject: ${encSubject(subject)}`,
    `Date: ${new Date().toUTCString().replace('GMT', '+0000')}`,
    `Message-ID: <${crypto.randomUUID()}@sktarget>`,
    'MIME-Version: 1.0',
    `Content-Type: multipart/alternative; boundary="${bnd}"`,
    '',
    `--${bnd}`, 'Content-Type: text/plain; charset=UTF-8', 'Content-Transfer-Encoding: base64', '', b64(text),
    `--${bnd}`, 'Content-Type: text/html; charset=UTF-8', 'Content-Transfer-Encoding: base64', '', b64(html),
    `--${bnd}--`, '',
  ].join('\r\n');
}
