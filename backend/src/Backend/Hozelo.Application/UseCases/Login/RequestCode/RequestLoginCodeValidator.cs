using FluentValidation;
using Hozelo.Communication.Requests;

namespace Hozelo.Application.UseCases.Login.RequestCode;

public class RequestLoginCodeValidator : AbstractValidator<RequestLoginCodeJson>
{
    public RequestLoginCodeValidator()
    {
        RuleFor(r => r.Email).ValidEmail();
    }
}
