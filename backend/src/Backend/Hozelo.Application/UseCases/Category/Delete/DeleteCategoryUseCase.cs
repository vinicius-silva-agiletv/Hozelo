using Hozelo.Domain.Enums;
using Hozelo.Domain.Repositories;
using Hozelo.Domain.Repositories.Category;
using Hozelo.Domain.Services.LoggedUser;
using Hozelo.Exception;
using Hozelo.Exception.ExceptionsBase;

namespace Hozelo.Application.UseCases.Category.Delete;

public sealed class DeleteCategoryUseCase(
    ILoggedUser loggedUser,
    ICategoryReadOnlyRepository readOnlyRepository,
    ICategoryUpdateOnlyRepository updateOnlyRepository,
    ICategoryWriteOnlyRepository writeOnlyRepository,
    IUnitOfWork unitOfWork) : IDeleteCategoryUseCase
{
    public async Task Execute(long id)
    {
        var user = await loggedUser.User();

        var category = await updateOnlyRepository.GetById(user.Id, id)
            ?? throw new NotFoundException(ResourceMessagesException.CATEGORY_NOT_FOUND);

        // Fonte (Expense/Income) com lançamentos não pode ser removida. Já o tipo de despesa
        // (ExpenseType) sempre pode: as referências em expense_type_id são zeradas (ON DELETE SET NULL).
        if (category.Type != CategoryType.ExpenseType && await readOnlyRepository.HasEntries(user.Id, id))
            throw new ConflictException(ResourceMessagesException.CATEGORY_HAS_ENTRIES);

        writeOnlyRepository.Delete(category);

        await unitOfWork.Commit();
    }
}
