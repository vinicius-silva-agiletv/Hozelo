using Hozelo.Domain.Calculations;
using Hozelo.Domain.Enums;
using Shouldly;

namespace Domain.Tests.Calculations;

public class BalanceCalculatorTest
{
    private static readonly DateOnly Oct = new(2026, 10, 1);
    private static readonly DateOnly Nov = new(2026, 11, 1);
    private static readonly DateOnly Dec = new(2026, 12, 1);
    private static readonly DateOnly Jan = new(2027, 1, 1);

    private static LedgerEntry Entry(EntryKind direction, DateOnly date, decimal amount, DateOnly? settledOn = null, string name = "x") => new()
    {
        Direction = direction,
        Source = LedgerSource.Recurrence,
        SourceId = 1,
        Name = name,
        CategoryId = 1,
        CategoryName = "c",
        Month = YearMonth.FirstDay(date),
        Date = date,
        Amount = amount,
        SettledOn = settledOn,
        SettledAmount = settledOn.HasValue ? amount : 0m
    };

    private static LedgerEntry In(DateOnly date, decimal amount, bool settled = false) =>
        Entry(EntryKind.Income, date, amount, settled ? date : null);

    private static LedgerEntry Out(DateOnly date, decimal amount, bool settled = false, string name = "x") =>
        Entry(EntryKind.Expense, date, amount, settled ? date : null, name);

    [Fact]
    public void Totals_Forecast_And_Realized()
    {
        var totals = BalanceCalculator.Totals(
        [
            In(Nov.AddDays(4), 6000m, settled: true), In(Nov.AddDays(29), 2500m),
            Out(Nov.AddDays(9), 4870m, settled: true), Out(Nov.AddDays(14), 1250m)
        ]);

        totals.ForecastIncomes.ShouldBe(8500m);
        totals.ForecastExpenses.ShouldBe(6120m);
        totals.ForecastBalance.ShouldBe(2380m);
        totals.Received.ShouldBe(6000m);
        totals.Paid.ShouldBe(4870m);
        totals.RealizedBalance.ShouldBe(1130m);
    }

    [Fact]
    public void Negative_Balance_And_Empty_Month()
    {
        BalanceCalculator.Totals([In(Nov, 100m), Out(Nov, 300m)]).ForecastBalance.ShouldBe(-200m);
        BalanceCalculator.Totals([]).ForecastBalance.ShouldBe(0m);
    }

    [Fact]
    public void Every_Month_Counts_The_Forecast_Regardless_Of_Settlement()
    {
        var opening = new OpeningPoint(3200m, Oct);
        LedgerEntry[] entries =
        [
            In(Oct.AddDays(4), 6000m, settled: true), Out(Oct.AddDays(9), 7000m),
            Out(Oct.AddDays(20), 500m, settled: true),
            In(Nov.AddDays(4), 6000m), Out(Nov.AddDays(9), 1000m),
            In(Dec.AddDays(4), 6000m), Out(Dec.AddDays(9), 7500m)
        ];

        // Outubro conta o lançado, pago ou não: 6000 - 7500 = -1500.
        BalanceCalculator.Accumulated(entries, opening, Oct).ShouldBe(new AccumulatedBalance(3200m, 1700m));
        BalanceCalculator.Accumulated(entries, opening, Nov).ShouldBe(new AccumulatedBalance(1700m, 6700m));
        BalanceCalculator.Accumulated(entries, opening, Dec).ShouldBe(new AccumulatedBalance(6700m, 5200m));
        // Janeiro sem lançamentos mantém o saldo.
        BalanceCalculator.Accumulated(entries, opening, Jan).ShouldBe(new AccumulatedBalance(5200m, 5200m));
    }

    [Fact]
    public void Settling_Does_Not_Change_The_Accumulated()
    {
        var opening = new OpeningPoint(0m, Oct);
        var internet = Out(Oct.AddDays(14), 120m, name: "Internet");
        LedgerEntry[] open = [internet, In(Oct.AddDays(9), 500m), In(Nov.AddDays(4), 6000m)];
        LedgerEntry[] paid = [internet with { SettledOn = Nov.AddDays(2), SettledAmount = 120m }, open[1], open[2]];

        BalanceCalculator.Accumulated(open, opening, Nov).ShouldBe(new AccumulatedBalance(380m, 6380m));
        BalanceCalculator.Accumulated(paid, opening, Nov).ShouldBe(new AccumulatedBalance(380m, 6380m));
    }

    [Fact]
    public void Previous_Balance_Always_Equals_Previous_End()
    {
        var random = new Random(3);
        var opening = new OpeningPoint(1000m, new DateOnly(2025, 3, 15));
        var entries = Enumerable.Range(0, 300).Select(_ =>
        {
            var date = new DateOnly(2025, 1, 1).AddDays(random.Next(0, 900));
            var amount = random.Next(1, 100000) / 100m;
            var settled = random.Next(2) == 0;
            return random.Next(2) == 0 ? In(date, amount, settled) : Out(date, amount, settled);
        }).ToList();

        AccumulatedBalance? last = null;
        for (var month = opening.Month; month <= new DateOnly(2027, 6, 1); month = month.AddMonths(1))
        {
            var result = BalanceCalculator.Accumulated(entries, opening, month)!;
            if (last is not null)
                result.PreviousBalance.ShouldBe(last.EndBalance);
            last = result;
        }
    }

    [Fact]
    public void Pending_Lists_Unsettled_Past_Entries_Except_Exempt()
    {
        var opening = new OpeningPoint(0m, Oct);
        var charge = In(Oct.AddDays(9), 300m) with { PendingExempt = true, Source = LedgerSource.Reimbursement };
        LedgerEntry[] entries = [Out(Oct.AddDays(14), 120m), Out(Oct.AddDays(15), 80m, settled: true), charge];

        BalanceCalculator.Pending(entries, opening, Nov).Count.ShouldBe(1);
        // A cobrança de reembolso conta no previsto do mês dela.
        BalanceCalculator.Accumulated(entries, opening, Oct)!.EndBalance.ShouldBe(100m);
    }

    [Fact]
    public void Opening_Month_Counts_Only_From_Reference_Date_And_Earlier_Months_Have_No_Accumulated()
    {
        var opening = new OpeningPoint(1000m, Nov.AddDays(14));
        LedgerEntry[] entries = [In(Nov.AddDays(4), 6000m), Out(Nov.AddDays(19), 200m), Out(Oct.AddDays(1), 50m)];

        BalanceCalculator.Accumulated(entries, opening, Nov).ShouldBe(new AccumulatedBalance(1000m, 800m));
        BalanceCalculator.Accumulated(entries, opening, Oct).ShouldBeNull();
        BalanceCalculator.Pending(entries, opening, Dec).Count.ShouldBe(1);
    }
}
