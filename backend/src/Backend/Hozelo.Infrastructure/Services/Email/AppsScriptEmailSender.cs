using System.Net.Http.Json;
using System.Text.Json;
using Hozelo.Domain.Services.Email;

namespace Hozelo.Infrastructure.Services.Email;

/// <summary>
/// Envia pelo script do Gmail publicado como app da web (backend/scripts/gmail-relay). A chamada é
/// HTTPS (porta 443), que o Render gratuito não bloqueia, ao contrário das portas de SMTP.
/// </summary>
public sealed class AppsScriptEmailSender(EmailSettings settings, HttpClient httpClient) : IEmailSender
{
    public static readonly TimeSpan Timeout = TimeSpan.FromSeconds(30);

    public async Task Send(EmailMessage message, CancellationToken cancellationToken)
    {
        var payload = new
        {
            secret = settings.AppsScriptSecret,
            to = message.To,
            subject = message.Subject,
            htmlBody = message.HtmlBody,
            textBody = message.TextBody,
            senderName = settings.FromName
        };

        // O Apps Script responde com um redirecionamento para o resultado; o HttpClient segue sozinho.
        using var response = await httpClient.PostAsJsonAsync(settings.AppsScriptUrl, payload, cancellationToken);
        var body = await response.Content.ReadAsStringAsync(cancellationToken);

        if (!response.IsSuccessStatusCode || !IsOk(body))
            throw new InvalidOperationException(
                $"O script de e-mail recusou o envio (HTTP {(int)response.StatusCode}): {Describe(body)}");
    }

    private static bool IsOk(string body)
    {
        try
        {
            using var json = JsonDocument.Parse(body);
            return json.RootElement.TryGetProperty("ok", out var ok) && ok.ValueKind == JsonValueKind.True;
        }
        catch (JsonException)
        {
            return false;
        }
    }

    /// <summary>Resumo da resposta para o log, sem despejar páginas HTML inteiras.</summary>
    private static string Describe(string body)
    {
        try
        {
            using var json = JsonDocument.Parse(body);
            if (json.RootElement.TryGetProperty("error", out var error))
                return error.ToString();
        }
        catch (JsonException)
        {
            // Não é JSON (ex.: página de erro do Google).
        }

        return body.Length > 200 ? body[..200] + "..." : body;
    }
}
