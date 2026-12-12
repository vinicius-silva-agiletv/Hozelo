using CommonTestUtilities.Entities;
using CommonTestUtilities.Services;
using Hozelo.Application.UseCases.Installment.GetMonthly;
using Hozelo.Domain.Entities;
using Hozelo.Domain.Enums;
using Hozelo.Domain.Repositories.Installment;
using Hozelo.Domain.Repositories.Recurrence;
using Hozelo.Exception;
using Hozelo.Exception.ExceptionsBase;
using Moq;
using Shouldly;

namespace UseCases.Tests.Installment.GetMonthly;

public class GetMonthlyInstallmentsUseCaseTest
{
    private readonly Mock<IInstallmentReadOnlyRepository> _repository = new();
    private readonly Mock<IRecurrenceReadOnlyRepository> _recurrences = new();

    public GetMonthlyInstallmentsUseCaseTest() =>
        _recurrences.Setup(r => r.GetAll(It.IsAny<long>(), EntryKind.Expense, It.IsAny<long?>())).ReturnsAsync(new List<RecurringEntry>());

    [Fact]
    public async Task Defaults_To_Current_Month_And_Sums_Totals()
    {
        var expense = ExpenseBuilder.Build(count: 48);
        var ordered = expense.Installments.OrderBy(i => i.Number).ToList();
        var open = ordered[22];
        var advance = ordered[47];
        advance.PayInAdvance(new DateOnly(2026, 11, 21), 1000m);
        _repository.Setup(r => r.GetByMonth(It.IsAny<long>(), new DateOnly(2026, 11, 1), new DateOnly(2026, 12, 1), null))
            .ReturnsAsync([advance, open]);

        var result = await UseCase().Execute(null, null, null);

        result.Year.ShouldBe(2026);
        result.Month.ShouldBe(11);
        result.PaidAmount.ShouldBe(1000m);
        result.OpenAmount.ShouldBe(1250m);
        result.TotalAmount.ShouldBe(2250m);
        result.Installments.Select(i => (i.Number, i.PaidInAdvance)).ShouldBe([(23, false), (48, true)]);
        result.Installments[0].InstallmentsCount.ShouldBe(48);
    }

    [Fact]
    public async Task Filters_By_Expense_Type_Or_Without_Type_And_Totals_Follow()
    {
        var typed = ExpenseBuilder.Build(count: 1);
        typed.ExpenseTypeId = 77;
        var untyped = ExpenseBuilder.Build(count: 1);
        untyped.ExpenseTypeId = null;
        var typedInstallment = typed.Installments.Single();
        var untypedInstallment = untyped.Installments.Single();
        _repository.Setup(r => r.GetByMonth(It.IsAny<long>(), It.IsAny<DateOnly>(), It.IsAny<DateOnly>(), It.IsAny<long?>()))
            .ReturnsAsync([typedInstallment, untypedInstallment]);

        var byType = await UseCase().Execute(2026, 11, null, expenseTypeId: 77);
        byType.Installments.Select(i => i.ExpenseId).ShouldBe([typed.Id]);
        byType.TotalAmount.ShouldBe(typedInstallment.Amount);

        var withoutType = await UseCase().Execute(2026, 11, null, withoutExpenseType: true);
        withoutType.Installments.Select(i => i.ExpenseId).ShouldBe([untyped.Id]);
        withoutType.TotalAmount.ShouldBe(untypedInstallment.Amount);

        var all = await UseCase().Execute(2026, 11, null);
        all.Installments.Count.ShouldBe(2);
    }

    [Fact]
    public async Task Empty_Month_Has_Zero_Totals()
    {
        _repository.Setup(r => r.GetByMonth(It.IsAny<long>(), It.IsAny<DateOnly>(), It.IsAny<DateOnly>(), It.IsAny<long?>()))
            .ReturnsAsync(new List<ExpenseInstallment>());

        var result = await UseCase().Execute(2030, 2, null);

        result.Installments.ShouldBeEmpty();
        result.TotalAmount.ShouldBe(0m);
    }

    [Fact]
    public async Task Fixed_Bills_Of_The_Month_Are_Listed_And_Summed_Skipped_Listed_But_Not_Summed()
    {
        var expense = ExpenseBuilder.Build(count: 1);
        var installment = expense.Installments.Single();
        _repository.Setup(r => r.GetByMonth(It.IsAny<long>(), It.IsAny<DateOnly>(), It.IsAny<DateOnly>(), It.IsAny<long?>()))
            .ReturnsAsync([installment]);

        var internet = RecurringEntryBuilder.Build(amount: 120m, day: 10, kind: EntryKind.Expense, id: 1);
        var luz = RecurringEntryBuilder.Build(amount: 250m, day: 5, kind: EntryKind.Expense, id: 2);
        luz.Name = "Luz";
        luz.AdjustMonth(new DateOnly(2026, 11, 1), 300m);
        var skipped = RecurringEntryBuilder.Build(amount: 99m, day: 20, kind: EntryKind.Expense, id: 3);
        skipped.SkipMonth(new DateOnly(2026, 11, 1));
        var ended = RecurringEntryBuilder.Build(amount: 50m, day: 1, kind: EntryKind.Expense, id: 4, endMonth: new DateOnly(2026, 10, 1));
        _recurrences.Setup(r => r.GetAll(It.IsAny<long>(), EntryKind.Expense, null)).ReturnsAsync([internet, luz, skipped, ended]);

        var result = await UseCase().Execute(2026, 11, null);

        result.FixedBills.Select(f => (f.RecurrenceId, f.DueDate, f.Amount, f.NormalAmount, f.IsAdjusted, f.IsSkipped)).ShouldBe([
            (2L, new DateOnly(2026, 11, 5), 300m, 250m, true, false),
            (1L, new DateOnly(2026, 11, 10), 120m, 120m, false, false),
            (3L, new DateOnly(2026, 11, 20), 99m, 99m, false, true),
        ]);
        result.FixedBills[0].Name.ShouldBe("Luz");
        result.FixedBills[0].Category.Name.ShouldBe("Internet");
        result.OpenAmount.ShouldBe(installment.Amount + 420m);
        result.TotalAmount.ShouldBe(installment.Amount + 420m);
    }

    [Fact]
    public async Task Fixed_Bills_Follow_Category_And_Expense_Type_Filters()
    {
        _repository.Setup(r => r.GetByMonth(It.IsAny<long>(), It.IsAny<DateOnly>(), It.IsAny<DateOnly>(), It.IsAny<long?>()))
            .ReturnsAsync(new List<ExpenseInstallment>());
        var typed = RecurringEntryBuilder.Build(amount: 120m, kind: EntryKind.Expense, id: 1);
        typed.ExpenseTypeId = 77;
        var untyped = RecurringEntryBuilder.Build(amount: 80m, kind: EntryKind.Expense, id: 2);
        _recurrences.Setup(r => r.GetAll(It.IsAny<long>(), EntryKind.Expense, 9)).ReturnsAsync([typed, untyped]);

        var byType = await UseCase().Execute(2026, 11, 9, expenseTypeId: 77);
        byType.FixedBills.Select(f => f.RecurrenceId).ShouldBe([1L]);
        byType.TotalAmount.ShouldBe(120m);

        var withoutType = await UseCase().Execute(2026, 11, 9, withoutExpenseType: true);
        withoutType.FixedBills.Select(f => f.RecurrenceId).ShouldBe([2L]);
        withoutType.TotalAmount.ShouldBe(80m);
    }

    [Theory]
    [InlineData(2026, null)]
    [InlineData(null, 5)]
    [InlineData(2026, 13)]
    [InlineData(2026, 0)]
    [InlineData(1999, 5)]
    [InlineData(2101, 5)]
    public async Task Error_Invalid_Month(int? year, int? month)
    {
        var act = () => UseCase().Execute(year, month, null);

        (await act.ShouldThrowAsync<ErrorOnValidationException>()).GetErrorMessages()
            .ShouldBe([ResourceMessagesException.MONTH_INVALID]);
    }

    private GetMonthlyInstallmentsUseCase UseCase() =>
        new(LoggedUserBuilder.Build(UserBuilder.Build().user), _repository.Object, _recurrences.Object, CalendarBuilder.Build());
}
