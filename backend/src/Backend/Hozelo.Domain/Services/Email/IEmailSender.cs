namespace Hozelo.Domain.Services.Email;

public interface IEmailSender
{
    Task Send(EmailMessage message, CancellationToken cancellationToken);
}
