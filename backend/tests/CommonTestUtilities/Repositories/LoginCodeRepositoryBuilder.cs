using Hozelo.Domain.Entities;
using Hozelo.Domain.Repositories.LoginCode;

namespace CommonTestUtilities.Repositories;

public static class LoginCodeRepositoryBuilder
{
    /// <summary>Fake em memória com as mesmas regras do repositório real (uma linha por conta).</summary>
    public static InMemoryLoginCodeRepository Build() => new();

    public sealed class InMemoryLoginCodeRepository : ILoginCodeRepository
    {
        public Dictionary<long, LoginCode> Codes { get; } = [];

        public int SaveCalls { get; private set; }

        public Task<LoginCode?> GetByUser(long userId) =>
            Task.FromResult(Codes.TryGetValue(userId, out var code) ? Copy(code) : null);

        public Task Save(long userId, string codeHash, DateTime createdAtUtc, DateTime expiresAtUtc)
        {
            SaveCalls++;
            Codes[userId] = new LoginCode
            {
                UserId = userId,
                CodeHash = codeHash,
                CreatedAtUtc = createdAtUtc,
                ExpiresAtUtc = expiresAtUtc
            };
            return Task.CompletedTask;
        }

        public Task RegisterFailure(long userId)
        {
            if (Codes.TryGetValue(userId, out var code))
                code.FailedAttempts++;

            return Task.CompletedTask;
        }

        public Task<bool> TryConsume(long userId, DateTime nowUtc)
        {
            if (!Codes.TryGetValue(userId, out var code) || code.ConsumedAtUtc is not null)
                return Task.FromResult(false);

            code.ConsumedAtUtc = nowUtc;
            return Task.FromResult(true);
        }

        private static LoginCode Copy(LoginCode code) => new()
        {
            Id = code.Id,
            UserId = code.UserId,
            CodeHash = code.CodeHash,
            CreatedAtUtc = code.CreatedAtUtc,
            ExpiresAtUtc = code.ExpiresAtUtc,
            FailedAttempts = code.FailedAttempts,
            ConsumedAtUtc = code.ConsumedAtUtc
        };
    }
}
