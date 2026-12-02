using System.Net;
using Shouldly;

namespace WebApi.Tests.Health;

public class HealthTest(HozeloWebApplicationFactory factory) : HozeloClassFixture(factory)
{
    [Fact]
    public async Task Healthy_Without_Token_When_Database_Is_Up()
    {
        var response = await DoGet("health");

        response.StatusCode.ShouldBe(HttpStatusCode.OK);
        (await response.Content.ReadAsStringAsync()).ShouldBe("Healthy");
    }
}
