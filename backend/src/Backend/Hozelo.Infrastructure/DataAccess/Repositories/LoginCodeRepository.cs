using Hozelo.Domain.Entities;
using Hozelo.Domain.Repositories.LoginCode;
using Microsoft.EntityFrameworkCore;

namespace Hozelo.Infrastructure.DataAccess.Repositories;

/// <summary>Atualizações atômicas no banco (research.md §5).</summary>
public sealed class LoginCodeRepository(HozeloDbContext dbContext) : ILoginCodeRepository
{
    public Task<LoginCode?> GetByUser(long userId) =>
        dbContext.Set<LoginCode>().AsNoTracking().SingleOrDefaultAsync(c => c.UserId == userId);

    public Task Save(long userId, string codeHash, DateTime createdAtUtc, DateTime expiresAtUtc)
    {
        return dbContext.Database.ExecuteSqlInterpolatedAsync($"""
            INSERT INTO login_codes (user_id, code_hash, created_at_utc, expires_at_utc, failed_attempts, consumed_at_utc)
            VALUES ({userId}, {codeHash}, {createdAtUtc}, {expiresAtUtc}, 0, NULL)
            ON CONFLICT (user_id) DO UPDATE SET
                code_hash       = EXCLUDED.code_hash,
                created_at_utc  = EXCLUDED.created_at_utc,
                expires_at_utc  = EXCLUDED.expires_at_utc,
                failed_attempts = 0,
                consumed_at_utc = NULL
            """);
    }

    public Task RegisterFailure(long userId)
    {
        return dbContext.Database.ExecuteSqlInterpolatedAsync(
            $"UPDATE login_codes SET failed_attempts = failed_attempts + 1 WHERE user_id = {userId}");
    }

    public async Task<bool> TryConsume(long userId, DateTime nowUtc)
    {
        var affected = await dbContext.Database.ExecuteSqlInterpolatedAsync(
            $"UPDATE login_codes SET consumed_at_utc = {nowUtc} WHERE user_id = {userId} AND consumed_at_utc IS NULL");

        return affected == 1;
    }
}
