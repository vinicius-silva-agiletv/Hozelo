using System.Security.Cryptography;
using Hozelo.Application.Settings;
using Hozelo.Communication.Requests;
using Hozelo.Domain.Repositories.LoginCode;
using Hozelo.Domain.Repositories.User;
using Hozelo.Domain.Security.Cryptography;
using Hozelo.Domain.Services.Email;
using Hozelo.Exception.ExceptionsBase;

namespace Hozelo.Application.UseCases.Login.RequestCode;

/// <summary>
/// Gera e envia o código. Fora erros de formato, termina sempre do mesmo jeito, para não revelar se o
/// e-mail tem conta (spec FR-004, FR-005).
/// </summary>
public sealed class RequestLoginCodeUseCase(
    IUserReadOnlyRepository userRepository,
    ILoginCodeRepository loginCodeRepository,
    IPasswordEncripter encripter,
    IEmailQueue emailQueue,
    TimeProvider timeProvider,
    LoginCodeSettings settings) : IRequestLoginCodeUseCase
{
    public async Task Execute(RequestLoginCodeJson request)
    {
        Validate(request);

        var now = timeProvider.GetUtcNow().UtcDateTime;
        var email = LoginEmailRules.Normalize(request.Email);

        // O hash é calculado antes de saber se a conta existe, para o tempo de resposta ser o mesmo.
        var code = RandomNumberGenerator.GetInt32(0, 1_000_000).ToString("D6");
        var codeHash = encripter.Encrypt(code);

        var user = await userRepository.GetActiveByEmail(email);
        if (user is null)
            return;

        var current = await loginCodeRepository.GetByUser(user.Id);
        if (current is not null && !current.CanResend(now, settings.ResendIntervalSeconds))
            return;

        await loginCodeRepository.Save(user.Id, codeHash, now, now.AddMinutes(settings.ExpirationMinutes));

        emailQueue.Enqueue(LoginCodeEmail.Build(user.Email, code, settings.ExpirationMinutes));
    }

    private static void Validate(RequestLoginCodeJson request)
    {
        var result = new RequestLoginCodeValidator().Validate(request);

        if (!result.IsValid)
            throw new ErrorOnValidationException(result.Errors.Select(e => e.ErrorMessage).ToList());
    }
}
