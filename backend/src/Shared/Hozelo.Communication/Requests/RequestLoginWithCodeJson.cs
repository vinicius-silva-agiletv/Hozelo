namespace Hozelo.Communication.Requests;

public class RequestLoginWithCodeJson
{
    public string Email { get; set; } = string.Empty;

    public string Code { get; set; } = string.Empty;
}
