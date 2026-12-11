namespace Hozelo.Infrastructure.Services.Email;

/// <summary>
/// Como os e-mails saem (data-model.md § EmailSettings). Dois caminhos:
/// <list type="bullet">
/// <item>Apps Script (AppsScriptUrl + AppsScriptSecret): o Gmail envia a partir de um script publicado
/// na conta do Hozelo, chamado por HTTPS. Usado em produção, porque o Render gratuito bloqueia as
/// portas de SMTP.</item>
/// <item>SMTP (UserName + Password): conexão direta com o Gmail, útil na máquina local.</item>
/// </list>
/// Senhas, URL e segredo vêm de user-secrets ou de variáveis de ambiente, nunca do repositório.
/// </summary>
public sealed class EmailSettings
{
    public const string Section = "Settings:Email";

    public string Host { get; init; } = "smtp.gmail.com";

    public int Port { get; init; } = 587;

    public string UserName { get; init; } = string.Empty;

    public string Password { get; init; } = string.Empty;

    public string FromAddress { get; init; } = string.Empty;

    public string FromName { get; init; } = "Hozelo";

    public string AppsScriptUrl { get; init; } = string.Empty;

    public string AppsScriptSecret { get; init; } = string.Empty;

    public bool UsesAppsScript =>
        !string.IsNullOrWhiteSpace(AppsScriptUrl) && !string.IsNullOrWhiteSpace(AppsScriptSecret);

    public bool UsesSmtp => !string.IsNullOrWhiteSpace(UserName) && !string.IsNullOrWhiteSpace(Password);

    public string SenderAddress => string.IsNullOrWhiteSpace(FromAddress) ? UserName : FromAddress;
}
