using CommonTestUtilities.Cryptography;
using CommonTestUtilities.Entities;
using CommonTestUtilities.Repositories;
using CommonTestUtilities.Services;
using Hozelo.Application.Settings;
using Hozelo.Application.UseCases.Login.RequestCode;
using Hozelo.Communication.Requests;
using Hozelo.Exception;
using Hozelo.Exception.ExceptionsBase;
using Microsoft.Extensions.Time.Testing;
using Shouldly;
using UserEntity = Hozelo.Domain.Entities.User;

namespace UseCases.Tests.Login.RequestCode;

public class RequestLoginCodeUseCaseTest
{
    private readonly LoginCodeSettings _settings = new() { ExpirationMinutes = 10, MaxFailedAttempts = 5, ResendIntervalSeconds = 60 };
    private readonly FakeTimeProvider _time = new(new DateTimeOffset(2026, 12, 11, 12, 0, 0, TimeSpan.Zero));
    private readonly LoginCodeRepositoryBuilder.InMemoryLoginCodeRepository _codes = LoginCodeRepositoryBuilder.Build();
    private readonly FakeEmailQueue _emails = new();
    private readonly UserEntity _user = UserBuilder.Build().user;

    [Fact]
    public async Task Success_Saves_Only_Hash_And_Sends_Email()
    {
        await Execute($"  {_user.Email.ToUpperInvariant()} ");

        var message = _emails.Messages.ShouldHaveSingleItem();
        message.To.ShouldBe(_user.Email);
        message.Subject.ShouldBe("Seu código de acesso ao Hozelo");
        message.TextBody.ShouldContain("10 minutos");
        message.TextBody.ShouldContain("Se você não pediu este código, pode ignorar este e-mail.");

        var code = _emails.LastCodeSentTo(_user.Email);
        code.Length.ShouldBe(6);
        message.HtmlBody.ShouldContain(code);

        var saved = _codes.Codes[_user.Id];
        saved.CodeHash.ShouldBe(PasswordEncripterBuilder.Build().Encrypt(code));
        saved.CodeHash.ShouldNotBe(code);
        saved.CreatedAtUtc.ShouldBe(_time.GetUtcNow().UtcDateTime);
        saved.ExpiresAtUtc.ShouldBe(_time.GetUtcNow().UtcDateTime.AddMinutes(10));
    }

    [Fact]
    public async Task Unknown_Email_Does_Nothing_And_Does_Not_Fail()
    {
        await Execute("ninguem@exemplo.com");

        _emails.Messages.ShouldBeEmpty();
        _codes.Codes.ShouldBeEmpty();
    }

    [Fact]
    public async Task Request_Within_Interval_Keeps_Current_Code()
    {
        await Execute(_user.Email);
        var first = _codes.Codes[_user.Id].CodeHash;

        _time.Advance(TimeSpan.FromSeconds(59));
        await Execute(_user.Email);

        _emails.Messages.Count.ShouldBe(1);
        _codes.SaveCalls.ShouldBe(1);
        _codes.Codes[_user.Id].CodeHash.ShouldBe(first);
    }

    [Fact]
    public async Task Request_After_Interval_Replaces_Code()
    {
        await Execute(_user.Email);
        _codes.Codes[_user.Id].FailedAttempts = 3;

        _time.Advance(TimeSpan.FromSeconds(60));
        await Execute(_user.Email);

        _emails.Messages.Count.ShouldBe(2);
        var current = _codes.Codes[_user.Id];
        current.CodeHash.ShouldBe(PasswordEncripterBuilder.Build().Encrypt(_emails.LastCodeSentTo(_user.Email)));
        current.FailedAttempts.ShouldBe(0);
        current.CreatedAtUtc.ShouldBe(_time.GetUtcNow().UtcDateTime);
    }

    [Fact]
    public async Task Error_Invalid_Email()
    {
        var act = () => Execute("sem-arroba");

        var exception = await act.ShouldThrowAsync<ErrorOnValidationException>();
        exception.GetErrorMessages().ShouldBe([ResourceMessagesException.EMAIL_INVALID]);
        _emails.Messages.ShouldBeEmpty();
    }

    private Task Execute(string email)
    {
        var useCase = new RequestLoginCodeUseCase(
            new UserReadOnlyRepositoryBuilder().GetActiveByEmail(_user).Build(),
            _codes,
            PasswordEncripterBuilder.Build(),
            _emails,
            _time,
            _settings);

        return useCase.Execute(new RequestLoginCodeJson { Email = email });
    }
}
