using FluentValidation;
using Hozelo.Exception;

namespace Hozelo.Application.UseCases.Login;

internal static class LoginEmailRules
{
    public static void ValidEmail<T>(this IRuleBuilderInitial<T, string> rule)
    {
        rule.Cascade(CascadeMode.Stop)
            .NotEmpty().WithMessage(ResourceMessagesException.EMAIL_EMPTY)
            .EmailAddress().WithMessage(ResourceMessagesException.EMAIL_INVALID);
    }

    public static string Normalize(string? email) => email?.Trim().ToLowerInvariant() ?? string.Empty;
}
