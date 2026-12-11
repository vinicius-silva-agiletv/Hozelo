/**
 * Hozelo — envio de e-mail pelo Gmail via Apps Script.
 *
 * Publicado como "App da Web" na conta Gmail do Hozelo, recebe da API um POST com
 * { secret, to, subject, htmlBody, textBody, senderName } e envia o e-mail pela própria conta.
 * Existe porque o Render gratuito bloqueia as portas de SMTP; a chamada aqui é HTTPS.
 *
 * Configuração (uma vez): em "Configurações do projeto" > "Propriedades do script", crie a
 * propriedade HOZELO_SECRET com o mesmo valor de Settings:Email:AppsScriptSecret na API.
 * Passo a passo completo no README.md desta pasta.
 */
function doPost(e) {
  try {
    var expected = PropertiesService.getScriptProperties().getProperty('HOZELO_SECRET');
    if (!expected) return reply_({ ok: false, error: 'HOZELO_SECRET não configurado no script.' });

    var data = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (data.secret !== expected) return reply_({ ok: false, error: 'Segredo inválido.' });

    var to = String(data.to || '');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) return reply_({ ok: false, error: 'Destinatário inválido.' });

    MailApp.sendEmail(to, String(data.subject || ''), String(data.textBody || ''), {
      htmlBody: data.htmlBody ? String(data.htmlBody) : undefined,
      name: String(data.senderName || 'Hozelo'),
    });

    return reply_({ ok: true });
  } catch (error) {
    return reply_({ ok: false, error: String(error) });
  }
}

/** Execute uma vez pelo editor para autorizar o envio de e-mails pela conta. */
function autorizar() {
  MailApp.getRemainingDailyQuota();
}

function reply_(body) {
  return ContentService.createTextOutput(JSON.stringify(body)).setMimeType(ContentService.MimeType.JSON);
}
