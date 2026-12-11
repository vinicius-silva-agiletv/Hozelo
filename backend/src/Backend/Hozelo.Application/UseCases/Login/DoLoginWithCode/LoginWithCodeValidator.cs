using System.Text.RegularExpressions;
using FluentValidation;
using Hozelo.Communication.Requests;
using Hozelo.Exception;

namespace Hozelo.Application.UseCases.Login.DoLoginWithCode;

public partial class LoginWithCodeValidator : AbstractValidator<RequestLoginWithCodeJson>
{
    public LoginWithCodeValidator()
    {
        RuleFor(r => r.Email).ValidEmail();

        RuleFor(r => r.Code)
            .Must(code => code is not null && SixDigits().IsMatch(code.Trim()))
            .WithMessage(ResourceMessagesException.LOGIN_CODE_FORMAT);
    }

    [GeneratedRegex(@"^\d{6}$")]
    private static partial Regex SixDigits();
}
