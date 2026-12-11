using System.Net;
using CommonTestUtilities.Requests;
using Hozelo.Communication.Requests;
using Hozelo.Exception;
using Shouldly;

namespace WebApi.Tests.Login.LoginCode;

public class LoginCodeTest(HozeloWebApplicationFactory factory) : HozeloClassFixture(factory)
{
    private const string RequestMethod = "login/code/request";
    private const string LoginMethod = "login/code";

    [Fact]
    public async Task Success_Request_Then_Login_And_Code_Is_Single_Use()
    {
        var account = await CreateAccount();

        (await RequestCode(account.Email)).StatusCode.ShouldBe(HttpStatusCode.NoContent);
        var code = Factory.EmailQueue.LastCodeSentTo(account.Email);

        var response = await LoginWithCode($" {account.Email.ToUpperInvariant()} ", code);

        response.StatusCode.ShouldBe(HttpStatusCode.OK);
        var json = await ReadJson(response);
        json.GetProperty("name").GetString().ShouldBe(account.Name);
        var token = json.GetProperty("tokens").GetProperty("accessToken").GetString()!;
        (await DoGet("users", token)).StatusCode.ShouldBe(HttpStatusCode.OK);

        await ShouldBeRefused(await LoginWithCode(account.Email, code));
    }

    [Fact]
    public async Task Stored_Code_Is_Only_A_Hash()
    {
        var account = await CreateAccount();
        await RequestCode(account.Email);
        var code = Factory.EmailQueue.LastCodeSentTo(account.Email);

        var stored = await Factory.ExecuteScalarAsync<string>("SELECT code_hash FROM login_codes LIMIT 1");

        stored.ShouldNotContain(code);
    }

    [Fact]
    public async Task Resend_After_60_Seconds_Invalidates_Previous_Code()
    {
        var account = await CreateAccount();
        await RequestCode(account.Email);
        var first = Factory.EmailQueue.LastCodeSentTo(account.Email);

        Factory.TimeProvider.Advance(TimeSpan.FromSeconds(60));
        await RequestCode(account.Email);
        var second = Factory.EmailQueue.LastCodeSentTo(account.Email);

        Factory.EmailQueue.Messages.Count.ShouldBe(2);
        if (first != second)
            await ShouldBeRefused(await LoginWithCode(account.Email, first));
        (await LoginWithCode(account.Email, second)).StatusCode.ShouldBe(HttpStatusCode.OK);
    }

    [Fact]
    public async Task Request_Within_60_Seconds_Sends_Nothing_New()
    {
        var account = await CreateAccount();
        await RequestCode(account.Email);
        var code = Factory.EmailQueue.LastCodeSentTo(account.Email);

        Factory.TimeProvider.Advance(TimeSpan.FromSeconds(30));
        (await RequestCode(account.Email)).StatusCode.ShouldBe(HttpStatusCode.NoContent);

        Factory.EmailQueue.Messages.Count.ShouldBe(1);
        (await LoginWithCode(account.Email, code)).StatusCode.ShouldBe(HttpStatusCode.OK);
    }

    [Fact]
    public async Task Unknown_Email_Gets_Same_Response_And_No_Email()
    {
        await CreateAccount();

        var response = await RequestCode("ninguem@exemplo.com");

        response.StatusCode.ShouldBe(HttpStatusCode.NoContent);
        Factory.EmailQueue.Messages.ShouldBeEmpty();
        await ShouldBeRefused(await LoginWithCode("ninguem@exemplo.com", "123456"));
    }

    [Fact]
    public async Task Five_Wrong_Codes_Lock_Login_And_Exhaust_The_Code()
    {
        var account = await CreateAccount();
        await RequestCode(account.Email);
        var code = Factory.EmailQueue.LastCodeSentTo(account.Email);
        var wrong = code == "000000" ? "111111" : "000000";

        for (var i = 0; i < 5; i++)
            await ShouldBeRefused(await LoginWithCode(account.Email, wrong));

        var locked = await LoginWithCode(account.Email, code);
        locked.StatusCode.ShouldBe(HttpStatusCode.TooManyRequests);
        (await ReadErrors(locked)).ShouldBe([ResourceMessagesException.TOO_MANY_LOGIN_ATTEMPTS]);

        Factory.TimeProvider.Advance(TimeSpan.FromMinutes(15));

        await ShouldBeRefused(await LoginWithCode(account.Email, code));
    }

    [Fact]
    public async Task Invalid_Format_Returns_400()
    {
        var badEmail = await RequestCode("sem-arroba");
        badEmail.StatusCode.ShouldBe(HttpStatusCode.BadRequest);
        (await ReadErrors(badEmail)).ShouldBe([ResourceMessagesException.EMAIL_INVALID]);

        var badCode = await LoginWithCode("familia@exemplo.com", "12a");
        badCode.StatusCode.ShouldBe(HttpStatusCode.BadRequest);
        (await ReadErrors(badCode)).ShouldBe([ResourceMessagesException.LOGIN_CODE_FORMAT]);
    }

    private Task<HttpResponseMessage> RequestCode(string email) =>
        DoPost(RequestMethod, new RequestLoginCodeJson { Email = email });

    private Task<HttpResponseMessage> LoginWithCode(string email, string code) =>
        DoPost(LoginMethod, new RequestLoginWithCodeJson { Email = email, Code = code });

    private async Task ShouldBeRefused(HttpResponseMessage response)
    {
        response.StatusCode.ShouldBe(HttpStatusCode.Unauthorized);
        (await ReadErrors(response)).ShouldBe([ResourceMessagesException.LOGIN_CODE_INVALID]);
    }

    private async Task<RequestRegisterUserJson> CreateAccount()
    {
        var request = RequestRegisterUserJsonBuilder.Build();
        (await DoPost("users", request)).StatusCode.ShouldBe(HttpStatusCode.Created);
        return request;
    }
}
