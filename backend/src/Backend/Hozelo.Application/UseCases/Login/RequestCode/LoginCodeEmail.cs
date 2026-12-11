using Hozelo.Domain.Services.Email;

namespace Hozelo.Application.UseCases.Login.RequestCode;

/// <summary>Texto do e-mail com o código (spec FR-014).</summary>
public static class LoginCodeEmail
{
    public const string Subject = "Seu código de acesso ao Hozelo";

    public static EmailMessage Build(string to, string code, int expirationMinutes)
    {
        var text =
            $"""
            Seu código de acesso ao Hozelo é: {code}

            Ele vale por {expirationMinutes} minutos e só pode ser usado uma vez.

            Se você não pediu este código, pode ignorar este e-mail.
            """;

        var html =
            $"""
            <div style="font-family:Arial,Helvetica,sans-serif;color:#1f2937;max-width:420px">
              <p>Seu código de acesso ao <strong>Hozelo</strong> é:</p>
              <p style="font-size:32px;font-weight:bold;letter-spacing:8px;margin:16px 0">{code}</p>
              <p>Ele vale por {expirationMinutes} minutos e só pode ser usado uma vez.</p>
              <p style="color:#6b7280;font-size:13px">Se você não pediu este código, pode ignorar este e-mail.</p>
            </div>
            """;

        return new EmailMessage(to, Subject, html, text);
    }
}
