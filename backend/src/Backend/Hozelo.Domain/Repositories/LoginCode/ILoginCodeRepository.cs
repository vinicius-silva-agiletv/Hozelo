namespace Hozelo.Domain.Repositories.LoginCode;

/// <summary>
/// Operações atômicas sobre o código de acesso. Gravam imediatamente, sem depender do
/// IUnitOfWork, para que uso único e contagem de tentativas valham sob concorrência.
/// </summary>
public interface ILoginCodeRepository
{
    Task<Entities.LoginCode?> GetByUser(long userId);

    /// <summary>Grava o código vigente da conta, substituindo o anterior (zera tentativas e uso).</summary>
    Task Save(long userId, string codeHash, DateTime createdAtUtc, DateTime expiresAtUtc);

    Task RegisterFailure(long userId);

    /// <summary>Marca o código como usado. Retorna false se ele já tinha sido usado.</summary>
    Task<bool> TryConsume(long userId, DateTime nowUtc);
}
