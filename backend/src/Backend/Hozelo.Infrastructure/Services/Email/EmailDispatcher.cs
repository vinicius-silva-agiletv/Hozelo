using Hozelo.Domain.Services.Email;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace Hozelo.Infrastructure.Services.Email;

/// <summary>
/// Envia os e-mails da fila em segundo plano. Uma falha só é registrada no log (sem o conteúdo,
/// que pode ter um código de acesso): quem pediu já recebeu a resposta neutra e pode pedir de novo.
/// </summary>
public sealed class EmailDispatcher(ChannelEmailQueue queue, IEmailSender sender, ILogger<EmailDispatcher> logger)
    : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        try
        {
            await foreach (var message in queue.Reader.ReadAllAsync(stoppingToken))
            {
                try
                {
                    await sender.Send(message, stoppingToken);
                }
                catch (System.Exception ex) when (ex is not OperationCanceledException)
                {
                    logger.LogError(ex, "Falha ao enviar o e-mail \"{Subject}\".", message.Subject);
                }
            }
        }
        catch (OperationCanceledException)
        {
            // Encerramento da aplicação.
        }
    }
}
