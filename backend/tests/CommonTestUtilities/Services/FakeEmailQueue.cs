using System.Collections.Concurrent;
using System.Text.RegularExpressions;
using Hozelo.Domain.Services.Email;

namespace CommonTestUtilities.Services;

/// <summary>Guarda os e-mails enfileirados para os testes lerem o código enviado.</summary>
public sealed partial class FakeEmailQueue : IEmailQueue
{
    private readonly ConcurrentQueue<EmailMessage> _messages = new();

    public IReadOnlyList<EmailMessage> Messages => [.. _messages];

    public void Enqueue(EmailMessage message) => _messages.Enqueue(message);

    public void Clear() => _messages.Clear();

    /// <summary>Código de 6 dígitos do último e-mail enviado para <paramref name="to"/>.</summary>
    public string LastCodeSentTo(string to)
    {
        var message = _messages.Last(m => m.To == to);
        return SixDigits().Match(message.TextBody).Value;
    }

    [GeneratedRegex(@"\b\d{6}\b")]
    private static partial Regex SixDigits();
}
