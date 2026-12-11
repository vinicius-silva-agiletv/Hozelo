namespace Hozelo.Domain.Services.Email;

/// <summary>
/// Entrega o e-mail para envio fora da requisição, para o tempo de resposta não revelar se o
/// e-mail tem conta (research.md §2).
/// </summary>
public interface IEmailQueue
{
    void Enqueue(EmailMessage message);
}
