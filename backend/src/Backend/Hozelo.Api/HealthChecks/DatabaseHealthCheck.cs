using Hozelo.Infrastructure.DataAccess;
using Microsoft.Extensions.Diagnostics.HealthChecks;

namespace Hozelo.Api.HealthChecks;

/// <summary>
/// Verifica se a API consegue falar com o PostgreSQL. Usado pelo endpoint <c>/health</c>,
/// que o Docker, o CI e a hospedagem consultam para saber se a aplicação está no ar.
/// </summary>
public sealed class DatabaseHealthCheck(HozeloDbContext dbContext) : IHealthCheck
{
    public async Task<HealthCheckResult> CheckHealthAsync(HealthCheckContext context, CancellationToken cancellationToken = default) =>
        await dbContext.Database.CanConnectAsync(cancellationToken)
            ? HealthCheckResult.Healthy()
            : HealthCheckResult.Unhealthy("Sem conexão com o banco de dados.");
}
