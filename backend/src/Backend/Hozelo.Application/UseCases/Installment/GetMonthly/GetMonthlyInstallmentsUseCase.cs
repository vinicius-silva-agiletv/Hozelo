using Hozelo.Application.Summaries;
using Hozelo.Communication.Responses;
using Hozelo.Domain.Calculations;
using Hozelo.Domain.Entities;
using Hozelo.Domain.Enums;
using Hozelo.Domain.Repositories.Installment;
using Hozelo.Domain.Repositories.Recurrence;
using Hozelo.Domain.Services.Calendar;
using Hozelo.Domain.Services.LoggedUser;
using Hozelo.Exception;
using Hozelo.Exception.ExceptionsBase;

namespace Hozelo.Application.UseCases.Installment.GetMonthly;

public sealed class GetMonthlyInstallmentsUseCase(
    ILoggedUser loggedUser,
    IInstallmentReadOnlyRepository readOnlyRepository,
    IRecurrenceReadOnlyRepository recurrenceRepository,
    ICalendar calendar) : IGetMonthlyInstallmentsUseCase
{
    private const int MinYear = 2000;
    private const int MaxYear = 2100;

    public async Task<ResponseMonthlyInstallmentsJson> Execute(
        int? year, int? month, long? categoryId, long? expenseTypeId = null, bool withoutExpenseType = false)
    {
        var (targetYear, targetMonth) = ResolveMonth(year, month);

        var user = await loggedUser.User();

        var monthStart = new DateOnly(targetYear, targetMonth, 1);
        var installments = await readOnlyRepository.GetByMonth(user.Id, monthStart, monthStart.AddMonths(1), categoryId);

        var items = installments
            // Filtro por tipo de despesa (natureza), como na lista de despesas: um tipo ou "sem tipo".
            .Where(i => !withoutExpenseType || i.Expense.ExpenseTypeId is null)
            .Where(i => expenseTypeId is null || i.Expense.ExpenseTypeId == expenseTypeId)
            .Select(i => (Installment: i, PaidInAdvance: IsPaidInAdvance(i)))
            .OrderBy(x => x.PaidInAdvance ? x.Installment.PaidOn!.Value : x.Installment.DueDate)
            .ThenBy(x => x.Installment.Expense.Name)
            .ThenBy(x => x.Installment.Number)
            .ToList();

        // Contas fixas do mês (recorrências de despesa), com os mesmos filtros; entram nos totais.
        var recurrences = await recurrenceRepository.GetAll(user.Id, EntryKind.Expense, categoryId);
        var fixedBills = recurrences
            .Where(r => !withoutExpenseType || r.ExpenseTypeId is null)
            .Where(r => expenseTypeId is null || r.ExpenseTypeId == expenseTypeId)
            .Where(r => r.IsWithinPeriod(monthStart))
            .Select(r => ToFixedBill(r, monthStart))
            .OrderBy(x => x.Bill.DueDate)
            .ThenBy(x => x.Bill.Name)
            .ToList();
        var countedBills = fixedBills.Where(x => !x.Bill.IsSkipped).ToList();

        var paidAmount = items.Where(x => x.Installment.IsPaid).Sum(x => x.Installment.PaidAmount!.Value)
            + countedBills.Where(x => x.IsSettled).Sum(x => x.Bill.Amount);
        var openAmount = items.Where(x => !x.Installment.IsPaid).Sum(x => x.Installment.Amount)
            + countedBills.Where(x => !x.IsSettled).Sum(x => x.Bill.Amount);

        return new ResponseMonthlyInstallmentsJson
        {
            Year = targetYear,
            Month = targetMonth,
            TotalAmount = paidAmount + openAmount,
            PaidAmount = paidAmount,
            OpenAmount = openAmount,
            Installments = items.Select(x => new ResponseMonthlyInstallmentJson
            {
                ExpenseId = x.Installment.ExpenseId,
                ExpenseName = x.Installment.Expense.Name,
                Category = ExpenseMapper.ToCategorySummary(x.Installment.Expense.Category),
                ExpenseType = x.Installment.Expense.ExpenseType is null
                    ? null
                    : ExpenseMapper.ToCategorySummary(x.Installment.Expense.ExpenseType),
                Number = x.Installment.Number,
                InstallmentsCount = x.Installment.Expense.InstallmentsCount,
                DueDate = x.Installment.DueDate,
                Amount = x.Installment.Amount,
                IsPaid = x.Installment.IsPaid,
                PaidOn = x.Installment.PaidOn,
                PaidAmount = x.Installment.PaidAmount,
                Prepaid = x.Installment.Prepaid,
                PaidInAdvance = x.PaidInAdvance
            }).ToList(),
            FixedBills = fixedBills.Select(x => x.Bill).ToList()
        };
    }

    /// <summary>Conta fixa no mês: a ocorrência (research.md §4) ou, quando pulada, o valor normal marcado como pulado.</summary>
    private static (ResponseMonthlyFixedBillJson Bill, bool IsSettled) ToFixedBill(RecurringEntry recurrence, DateOnly month)
    {
        var occurrence = RecurrenceCalculator.For(recurrence, month);
        var normal = recurrence.RuleAmount(month);
        var day = Math.Min(recurrence.DayOfMonth, DateTime.DaysInMonth(month.Year, month.Month));

        var bill = new ResponseMonthlyFixedBillJson
        {
            RecurrenceId = recurrence.Id,
            Name = recurrence.Name,
            Category = ExpenseMapper.ToCategorySummary(recurrence.Category),
            ExpenseType = recurrence.ExpenseType is null ? null : ExpenseMapper.ToCategorySummary(recurrence.ExpenseType),
            DueDate = occurrence?.Date ?? new DateOnly(month.Year, month.Month, day),
            Amount = occurrence?.Amount ?? normal,
            NormalAmount = normal,
            IsAdjusted = occurrence?.IsAdjusted ?? false,
            IsSkipped = occurrence is null,
            Person = recurrence.Person is null ? null : new ResponsePersonSummaryJson { Id = recurrence.Person.Id, Name = recurrence.Person.Name },
            PersonPercent = recurrence.PersonPercent
        };

        return (bill, occurrence?.IsSettled ?? false);
    }

    private (int Year, int Month) ResolveMonth(int? year, int? month)
    {
        if (year.HasValue != month.HasValue)
            throw new ErrorOnValidationException([ResourceMessagesException.MONTH_INVALID]);

        var today = calendar.Today();
        var targetYear = year ?? today.Year;
        var targetMonth = month ?? today.Month;

        if (targetMonth is < 1 or > 12 || targetYear is < MinYear or > MaxYear)
            throw new ErrorOnValidationException([ResourceMessagesException.MONTH_INVALID]);

        return (targetYear, targetMonth);
    }

    /// <summary>Paga em mês anterior ao do vencimento (research.md §12).</summary>
    private static bool IsPaidInAdvance(ExpenseInstallment installment) =>
        installment.PaidOn.HasValue
        && installment.PaidOn.Value < new DateOnly(installment.DueDate.Year, installment.DueDate.Month, 1);
}
