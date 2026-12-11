using Hozelo.Application.Settings;
using Hozelo.Communication.Requests;
using Hozelo.Communication.Responses;
using Hozelo.Domain.Repositories.LoginCode;
using Hozelo.Domain.Repositories.LoginThrottle;
using Hozelo.Domain.Repositories.User;
using Hozelo.Domain.Security.Cryptography;
using Hozelo.Domain.Security.Tokens;
using Hozelo.Exception.ExceptionsBase;

namespace Hozelo.Application.UseCases.Login.DoLoginWithCode;

public sealed class DoLoginWithCodeUseCase(
    IUserReadOnlyRepository userRepository,
    ILoginCodeRepository loginCodeRepository,
    ILoginThrottleRepository throttleRepository,
    IPasswordEncripter encripter,
    IAccessTokenGenerator accessTokenGenerator,
    TimeProvider timeProvider,
    LoginCodeSettings codeSettings,
    LoginLockoutSettings lockoutSettings) : IDoLoginWithCodeUseCase
{
    public async Task<ResponseRegisteredUserJson> Execute(RequestLoginWithCodeJson request)
    {
        Validate(request);

        var now = timeProvider.GetUtcNow().UtcDateTime;

        // Bloqueio global compartilhado com o login por senha (spec FR-013).
        var throttle = await throttleRepository.Get();
        if (throttle.IsLocked(now))
            throw new TooManyLoginAttemptsException();

        var email = LoginEmailRules.Normalize(request.Email);
        var code = request.Code.Trim();

        var user = await userRepository.GetActiveByEmail(email);
        var loginCode = user is null ? null : await loginCodeRepository.GetByUser(user.Id);

        if (user is null || loginCode is null)
        {
            // Gasta o mesmo tempo de uma verificação real, para o tempo não revelar se o e-mail existe.
            encripter.Encrypt(code);
            throw await Refuse(now);
        }

        var matches = encripter.IsValid(code, loginCode.CodeHash);
        if (!matches || !loginCode.IsUsable(now, codeSettings.MaxFailedAttempts))
        {
            if (loginCode.ConsumedAtUtc is null)
                await loginCodeRepository.RegisterFailure(user.Id);

            throw await Refuse(now);
        }

        // Duas requisições com o mesmo código: só a primeira consome (spec FR-010).
        if (!await loginCodeRepository.TryConsume(user.Id, now))
            throw await Refuse(now);

        if (throttle.FailedAttempts > 0)
            await throttleRepository.Reset();

        return new ResponseRegisteredUserJson
        {
            Name = user.Name,
            Tokens = new ResponseTokensJson { AccessToken = accessTokenGenerator.Generate(user.UserIdentifier) }
        };
    }

    /// <summary>Conta a falha no bloqueio global e devolve a recusa padrão (spec FR-012, FR-013).</summary>
    private async Task<InvalidLoginCodeException> Refuse(DateTime now)
    {
        await throttleRepository.RegisterFailure(
            lockoutSettings.MaxFailedAttempts, now.AddMinutes(lockoutSettings.LockoutMinutes));

        return new InvalidLoginCodeException();
    }

    private static void Validate(RequestLoginWithCodeJson request)
    {
        var result = new LoginWithCodeValidator().Validate(request);

        if (!result.IsValid)
            throw new ErrorOnValidationException(result.Errors.Select(e => e.ErrorMessage).ToList());
    }
}
