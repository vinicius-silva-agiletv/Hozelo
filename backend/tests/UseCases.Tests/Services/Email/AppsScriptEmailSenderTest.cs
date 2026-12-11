using System.Net;
using System.Text;
using System.Text.Json;
using Hozelo.Domain.Services.Email;
using Hozelo.Infrastructure.Services.Email;
using Shouldly;

namespace UseCases.Tests.Services.Email;

public class AppsScriptEmailSenderTest
{
    private const string Url = "https://script.google.com/macros/s/abc/exec";

    private readonly EmailSettings _settings = new()
    {
        AppsScriptUrl = Url,
        AppsScriptSecret = "segredo-de-teste",
        FromName = "Hozelo"
    };

    private readonly EmailMessage _message = new("familia@exemplo.com", "Assunto", "<p>Oi</p>", "Oi");

    [Fact]
    public async Task Success_Posts_Message_With_Secret()
    {
        var handler = new FakeHandler(HttpStatusCode.OK, """{"ok":true}""");

        await CreateSender(handler).Send(_message, CancellationToken.None);

        handler.Request!.Method.ShouldBe(HttpMethod.Post);
        handler.Request.RequestUri!.ToString().ShouldBe(Url);
        using var body = JsonDocument.Parse(handler.Body!);
        body.RootElement.GetProperty("secret").GetString().ShouldBe("segredo-de-teste");
        body.RootElement.GetProperty("to").GetString().ShouldBe("familia@exemplo.com");
        body.RootElement.GetProperty("subject").GetString().ShouldBe("Assunto");
        body.RootElement.GetProperty("htmlBody").GetString().ShouldBe("<p>Oi</p>");
        body.RootElement.GetProperty("textBody").GetString().ShouldBe("Oi");
        body.RootElement.GetProperty("senderName").GetString().ShouldBe("Hozelo");
    }

    [Fact]
    public async Task Error_Script_Refuses()
    {
        var handler = new FakeHandler(HttpStatusCode.OK, """{"ok":false,"error":"Segredo inválido."}""");

        var act = () => CreateSender(handler).Send(_message, CancellationToken.None);

        var exception = await act.ShouldThrowAsync<InvalidOperationException>();
        exception.Message.ShouldContain("Segredo inválido.");
    }

    [Fact]
    public async Task Error_Html_Error_Page()
    {
        var handler = new FakeHandler(HttpStatusCode.OK, "<html>Erro do Google</html>");

        var act = () => CreateSender(handler).Send(_message, CancellationToken.None);

        await act.ShouldThrowAsync<InvalidOperationException>();
    }

    [Fact]
    public async Task Error_Http_Failure()
    {
        var handler = new FakeHandler(HttpStatusCode.InternalServerError, """{"ok":true}""");

        var act = () => CreateSender(handler).Send(_message, CancellationToken.None);

        await act.ShouldThrowAsync<InvalidOperationException>();
    }

    [Fact]
    public void Settings_Prefer_Apps_Script_Over_Smtp()
    {
        var both = new EmailSettings { AppsScriptUrl = Url, AppsScriptSecret = "s", UserName = "u", Password = "p" };
        var smtpOnly = new EmailSettings { UserName = "u", Password = "p" };
        var urlWithoutSecret = new EmailSettings { AppsScriptUrl = Url };

        both.UsesAppsScript.ShouldBeTrue();
        smtpOnly.UsesAppsScript.ShouldBeFalse();
        smtpOnly.UsesSmtp.ShouldBeTrue();
        urlWithoutSecret.UsesAppsScript.ShouldBeFalse();
    }

    private AppsScriptEmailSender CreateSender(FakeHandler handler) => new(_settings, new HttpClient(handler));

    private sealed class FakeHandler(HttpStatusCode status, string response) : HttpMessageHandler
    {
        public HttpRequestMessage? Request { get; private set; }

        public string? Body { get; private set; }

        protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
        {
            Request = request;
            Body = request.Content is null ? null : await request.Content.ReadAsStringAsync(cancellationToken);
            return new HttpResponseMessage(status) { Content = new StringContent(response, Encoding.UTF8, "application/json") };
        }
    }
}
