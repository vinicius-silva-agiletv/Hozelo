namespace Hozelo.Infrastructure.Services.Email;

/// <summary>
/// Conta remetente (data-model.md § EmailSettings). UserName e Password são segredos: vêm de
/// user-secrets ou de variáveis de ambiente, nunca do repositório.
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

    public bool IsConfigured => !string.IsNullOrWhiteSpace(UserName) && !string.IsNullOrWhiteSpace(Password);

    public string SenderAddress => string.IsNullOrWhiteSpace(FromAddress) ? UserName : FromAddress;
}
