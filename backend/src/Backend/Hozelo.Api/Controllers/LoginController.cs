using Hozelo.Application.UseCases.Login.DoLogin;
using Hozelo.Application.UseCases.Login.DoLoginWithCode;
using Hozelo.Application.UseCases.Login.RequestCode;
using Hozelo.Communication.Requests;
using Hozelo.Communication.Responses;
using Microsoft.AspNetCore.Mvc;

namespace Hozelo.Api.Controllers;

[Route("[controller]")]
[ApiController]
public class LoginController : ControllerBase
{
    /// <summary>Entra na conta com e-mail e senha.</summary>
    [HttpPost]
    [ProducesResponseType(typeof(ResponseRegisteredUserJson), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ResponseErrorJson), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ResponseErrorJson), StatusCodes.Status429TooManyRequests)]
    public async Task<IActionResult> Login(
        [FromServices] IDoLoginUseCase useCase,
        [FromBody] RequestLoginJson request)
    {
        var response = await useCase.Execute(request);

        return Ok(response);
    }

    /// <summary>
    /// Pede um código de acesso por e-mail. Responde sempre 204 quando o e-mail é válido, exista a
    /// conta ou não.
    /// </summary>
    [HttpPost("code/request")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ResponseErrorJson), StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> RequestCode(
        [FromServices] IRequestLoginCodeUseCase useCase,
        [FromBody] RequestLoginCodeJson request)
    {
        await useCase.Execute(request);

        return NoContent();
    }

    /// <summary>Entra na conta com o código recebido por e-mail.</summary>
    [HttpPost("code")]
    [ProducesResponseType(typeof(ResponseRegisteredUserJson), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ResponseErrorJson), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ResponseErrorJson), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ResponseErrorJson), StatusCodes.Status429TooManyRequests)]
    public async Task<IActionResult> LoginWithCode(
        [FromServices] IDoLoginWithCodeUseCase useCase,
        [FromBody] RequestLoginWithCodeJson request)
    {
        var response = await useCase.Execute(request);

        return Ok(response);
    }
}
