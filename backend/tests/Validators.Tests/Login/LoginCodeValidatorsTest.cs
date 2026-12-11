using Hozelo.Application.UseCases.Login.DoLoginWithCode;
using Hozelo.Application.UseCases.Login.RequestCode;
using Hozelo.Communication.Requests;
using Hozelo.Exception;
using Shouldly;

namespace Validators.Tests.Login;

public class LoginCodeValidatorsTest
{
    [Fact]
    public void Request_Success()
    {
        new RequestLoginCodeValidator().Validate(new RequestLoginCodeJson { Email = "familia@exemplo.com" })
            .IsValid.ShouldBeTrue();
    }

    [Theory]
    [InlineData("", "EMAIL_EMPTY")]
    [InlineData("   ", "EMAIL_EMPTY")]
    [InlineData("sem-arroba", "EMAIL_INVALID")]
    public void Request_Error_Email(string email, string messageKey)
    {
        var result = new RequestLoginCodeValidator().Validate(new RequestLoginCodeJson { Email = email });

        result.IsValid.ShouldBeFalse();
        result.Errors.Select(e => e.ErrorMessage).ShouldBe([Message(messageKey)]);
    }

    [Theory]
    [InlineData("000000")]
    [InlineData("482913")]
    [InlineData(" 482913 ")]
    public void Login_Success(string code)
    {
        new LoginWithCodeValidator().Validate(new RequestLoginWithCodeJson { Email = "familia@exemplo.com", Code = code })
            .IsValid.ShouldBeTrue();
    }

    [Theory]
    [InlineData("")]
    [InlineData("12345")]
    [InlineData("1234567")]
    [InlineData("12a456")]
    [InlineData("12 456")]
    public void Login_Error_Code_Format(string code)
    {
        var result = new LoginWithCodeValidator().Validate(
            new RequestLoginWithCodeJson { Email = "familia@exemplo.com", Code = code });

        result.Errors.Select(e => e.ErrorMessage).ShouldBe([ResourceMessagesException.LOGIN_CODE_FORMAT]);
    }

    [Fact]
    public void Login_Error_Email_And_Code_Together()
    {
        var result = new LoginWithCodeValidator().Validate(new RequestLoginWithCodeJson { Email = "x", Code = "1" });

        result.Errors.Select(e => e.ErrorMessage).ShouldBe(
            [ResourceMessagesException.EMAIL_INVALID, ResourceMessagesException.LOGIN_CODE_FORMAT]);
    }

    private static string Message(string key) => key == "EMAIL_EMPTY"
        ? ResourceMessagesException.EMAIL_EMPTY
        : ResourceMessagesException.EMAIL_INVALID;
}
