using CommonTestUtilities.Cryptography;
using CommonTestUtilities.Entities;
using CommonTestUtilities.Repositories;
using CommonTestUtilities.Tokens;
using Hozelo.Application.Settings;
using Hozelo.Application.UseCases.Login.DoLoginWithCode;
using Hozelo.Communication.Requests;
using Hozelo.Exception;
using Hozelo.Exception.ExceptionsBase;
using Microsoft.Extensions.Time.Testing;
using Shouldly;
using UserEntity = Hozelo.Domain.Entities.User;

namespace UseCases.Tests.Login.DoLoginWithCode;

public class DoLoginWithCodeUseCaseTest
{
    private const string Code = "482913";

    private readonly LoginCodeSettings _codeSettings = new() { ExpirationMinutes = 10, MaxFailedAttempts = 5, ResendIntervalSeconds = 60 };
    private readonly LoginLockoutSettings _lockout = new() { MaxFailedAttempts = 5, LockoutMinutes = 15 };
    private readonly FakeTimeProvider _time = new(new DateTimeOffset(2026, 12, 11, 12, 0, 0, TimeSpan.Zero));
    private readonly LoginCodeRepositoryBuilder.InMemoryLoginCodeRepository _codes = LoginCodeRepositoryBuilder.Build();
    private readonly LoginThrottleRepositoryBuilder.InMemoryLoginThrottleRepository _throttle = LoginThrottleRepositoryBuilder.Build();
    private readonly UserEntity _user = UserBuilder.Build().user;

    public DoLoginWithCodeUseCaseTest()
    {
        var now = _time.GetUtcNow().UtcDateTime;
        _codes.Save(_user.Id, PasswordEncripterBuilder.Build().Encrypt(Code), now, now.AddMinutes(10));
    }

    [Fact]
    public async Task Success_Returns_Token_And_Consumes_Code()
    {
        _throttle.State.FailedAttempts = 2;

        var result = await Execute($" {_user.Email.ToUpperInvariant()} ", $" {Code} ");

        result.Name.ShouldBe(_user.Name);
        result.Tokens.AccessToken.ShouldBe($"token-{_user.UserIdentifier}");
        _codes.Codes[_user.Id].ConsumedAtUtc.ShouldBe(_time.GetUtcNow().UtcDateTime);
        _throttle.State.FailedAttempts.ShouldBe(0);
    }

    [Fact]
    public async Task Error_Code_Used_Twice()
    {
        await Execute(_user.Email, Code);

        await ShouldRefuse(_user.Email, Code);
    }

    [Fact]
    public async Task Error_Expired_Code()
    {
        _time.Advance(TimeSpan.FromMinutes(10));

        await ShouldRefuse(_user.Email, Code);
    }

    [Fact]
    public async Task Error_Wrong_Code_Counts_On_Code_And_Global_Lock()
    {
        await ShouldRefuse(_user.Email, "000000");

        _codes.Codes[_user.Id].FailedAttempts.ShouldBe(1);
        _throttle.State.FailedAttempts.ShouldBe(1);
    }

    [Fact]
    public async Task Error_Code_Exhausted_After_Max_Failures()
    {
        _codes.Codes[_user.Id].FailedAttempts = 5;

        await ShouldRefuse(_user.Email, Code);
        _codes.Codes[_user.Id].ConsumedAtUtc.ShouldBeNull();
    }

    [Fact]
    public async Task Error_Unknown_Email_Same_Message_And_Counts_On_Global_Lock()
    {
        await ShouldRefuse("ninguem@exemplo.com", Code);

        _throttle.State.FailedAttempts.ShouldBe(1);
    }

    [Fact]
    public async Task Error_Account_Without_Code()
    {
        _codes.Codes.Clear();

        await ShouldRefuse(_user.Email, Code);
    }

    [Fact]
    public async Task Error_Global_Lock_Refuses_Even_Correct_Code()
    {
        _throttle.State.LockedUntilUtc = _time.GetUtcNow().UtcDateTime.AddMinutes(5);

        var act = () => Execute(_user.Email, Code);

        var exception = await act.ShouldThrowAsync<TooManyLoginAttemptsException>();
        exception.GetErrorMessages().ShouldBe([ResourceMessagesException.TOO_MANY_LOGIN_ATTEMPTS]);
        _codes.Codes[_user.Id].ConsumedAtUtc.ShouldBeNull();
    }

    [Fact]
    public async Task Fifth_Wrong_Code_Locks_Login()
    {
        for (var i = 0; i < 5; i++)
            await ShouldRefuse(_user.Email, "000000");

        var act = () => Execute(_user.Email, Code);

        await act.ShouldThrowAsync<TooManyLoginAttemptsException>();
    }

    [Fact]
    public async Task Error_Invalid_Format_Does_Not_Count_As_Attempt()
    {
        var act = () => Execute(_user.Email, "12a");

        var exception = await act.ShouldThrowAsync<ErrorOnValidationException>();
        exception.GetErrorMessages().ShouldBe([ResourceMessagesException.LOGIN_CODE_FORMAT]);
        _throttle.State.FailedAttempts.ShouldBe(0);
        _codes.Codes[_user.Id].FailedAttempts.ShouldBe(0);
    }

    private async Task ShouldRefuse(string email, string code)
    {
        var act = () => Execute(email, code);

        var exception = await act.ShouldThrowAsync<InvalidLoginCodeException>();
        exception.GetErrorMessages().ShouldBe([ResourceMessagesException.LOGIN_CODE_INVALID]);
    }

    private Task<Hozelo.Communication.Responses.ResponseRegisteredUserJson> Execute(string email, string code)
    {
        var useCase = new DoLoginWithCodeUseCase(
            new UserReadOnlyRepositoryBuilder().GetActiveByEmail(_user).Build(),
            _codes,
            _throttle,
            PasswordEncripterBuilder.Build(),
            AccessTokenGeneratorBuilder.Build(),
            _time,
            _codeSettings,
            _lockout);

        return useCase.Execute(new RequestLoginWithCodeJson { Email = email, Code = code });
    }
}
