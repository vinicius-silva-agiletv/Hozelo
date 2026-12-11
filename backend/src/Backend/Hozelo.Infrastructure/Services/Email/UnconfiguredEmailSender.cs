using Hozelo.Domain.Services.Email;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace Hozelo.Infrastructure.Services.Email;

/// <summary>
/// Usado quando a conta remetente não está configurada: a API sobe normalmente e o e-mail não sai.
/// Só em Development o conteúdo vai para o log, para testar o login por código sem Gmail.
/// </summary>
public sealed class UnconfiguredEmailSender(IHostEnvironment environment, ILogger<UnconfiguredEmailSender> logger) : IEmailSender
{
    public Task Send(EmailMessage message, CancellationToken cancellationToken)
    {
        if (environment.IsDevelopment())
            logger.LogWarning("Envio de e-mail não configurado. E-mail para {To}:\n{Body}", message.To, message.TextBody);
        else
            logger.LogWarning("Envio de e-mail não configurado (Settings:Email). O e-mail \"{Subject}\" não foi enviado.", message.Subject);

        return Task.CompletedTask;
    }
}
