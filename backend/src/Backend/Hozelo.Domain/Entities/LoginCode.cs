namespace Hozelo.Domain.Entities;

/// <summary>
/// Código temporário para entrar numa conta (data-model.md § LoginCode). Uma linha por usuário:
/// pedir um código novo sobrescreve o anterior.
/// </summary>
public class LoginCode
{
    public long Id { get; set; }

    public long UserId { get; set; }

    /// <summary>Hash do código de 6 dígitos; o código em texto nunca é gravado.</summary>
    public string CodeHash { get; set; } = string.Empty;

    public DateTime CreatedAtUtc { get; set; }

    public DateTime ExpiresAtUtc { get; set; }

    public int FailedAttempts { get; set; }

    public DateTime? ConsumedAtUtc { get; set; }

    public bool IsUsable(DateTime nowUtc, int maxFailedAttempts) =>
        ConsumedAtUtc is null && nowUtc < ExpiresAtUtc && FailedAttempts < maxFailedAttempts;

    public bool CanResend(DateTime nowUtc, int resendIntervalSeconds) =>
        nowUtc >= CreatedAtUtc.AddSeconds(resendIntervalSeconds);
}
