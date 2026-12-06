using Hozelo.Domain.Repositories;
using Hozelo.Exception;
using Hozelo.Exception.ExceptionsBase;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace Hozelo.Infrastructure.DataAccess;

public sealed class UnitOfWork(HozeloDbContext dbContext) : IUnitOfWork
{
    private const string UniqueViolation = "23505";
    private const string CategoryNameConstraint = "ux_categories_user_type_name";
    private const string PersonNameConstraint = "ux_people_user_name";
    private const string EmailConstraint = "ux_users_email";

    public async Task Commit()
    {
        try
        {
            await dbContext.SaveChangesAsync();
        }
        catch (DbUpdateException ex) when (ex.InnerException is PostgresException
        {
            SqlState: UniqueViolation,
            ConstraintName: EmailConstraint
        })
        {
            // Cadastro concorrente com o mesmo e-mail (research.md §6).
            throw new AccountAlreadyExistsException();
        }
        catch (DbUpdateException ex) when (ex.InnerException is PostgresException
        {
            SqlState: UniqueViolation,
            ConstraintName: CategoryNameConstraint
        })
        {
            // Nome de categoria gravado em paralelo (research.md 002 §8).
            throw new ConflictException(ResourceMessagesException.CATEGORY_NAME_ALREADY_EXISTS);
        }
        catch (DbUpdateException ex) when (ex.InnerException is PostgresException
        {
            SqlState: UniqueViolation,
            ConstraintName: PersonNameConstraint
        })
        {
            throw new ConflictException(ResourceMessagesException.PERSON_NAME_ALREADY_EXISTS);
        }
    }
}
