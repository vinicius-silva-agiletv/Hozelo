using Hozelo.Communication.Requests;

namespace Hozelo.Application.UseCases.Login.RequestCode;

public interface IRequestLoginCodeUseCase
{
    Task Execute(RequestLoginCodeJson request);
}
