using System.Threading.Channels;
using Hozelo.Domain.Services.Email;

namespace Hozelo.Infrastructure.Services.Email;

/// <summary>Fila em memória consumida pelo <see cref="EmailDispatcher"/> (research.md §2).</summary>
public sealed class ChannelEmailQueue : IEmailQueue
{
    private readonly Channel<EmailMessage> _channel =
        Channel.CreateUnbounded<EmailMessage>(new UnboundedChannelOptions { SingleReader = true });

    public ChannelReader<EmailMessage> Reader => _channel.Reader;

    public void Enqueue(EmailMessage message) => _channel.Writer.TryWrite(message);
}
