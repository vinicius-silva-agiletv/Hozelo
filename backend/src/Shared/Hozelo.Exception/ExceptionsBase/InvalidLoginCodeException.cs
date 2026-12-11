using System.Net;

namespace Hozelo.Exception.ExceptionsBase;

/// <summary>Mesma resposta para qualquer motivo de recusa do código (spec FR-012).</summary>
public class InvalidLoginCodeException() : HozeloException(ResourceMessagesException.LOGIN_CODE_INVALID)
{
    public override IList<string> GetErrorMessages() => [Message];

    public override HttpStatusCode GetStatusCode() => HttpStatusCode.Unauthorized;
}
