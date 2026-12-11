using Hozelo.Communication.Requests;
using Hozelo.Communication.Responses;

namespace Hozelo.Application.UseCases.Login.DoLoginWithCode;

public interface IDoLoginWithCodeUseCase
{
    Task<ResponseRegisteredUserJson> Execute(RequestLoginWithCodeJson request);
}
