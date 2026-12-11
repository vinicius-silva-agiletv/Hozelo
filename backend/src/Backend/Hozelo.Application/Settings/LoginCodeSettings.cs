namespace Hozelo.Application.Settings;

/// <summary>data-model.md § LoginCodeSettings.</summary>
public sealed class LoginCodeSettings
{
    public const string Section = "Settings:LoginCode";

    public int ExpirationMinutes { get; init; } = 10;

    public int MaxFailedAttempts { get; init; } = 5;

    public int ResendIntervalSeconds { get; init; } = 60;
}
