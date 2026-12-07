using Hozelo.Communication.Enums;

namespace Hozelo.Communication.Responses;

public class ResponseMonthlySummaryJson
{
    public int Year { get; set; }

    public int Month { get; set; }

    public IList<ResponseLedgerItemJson> Incomes { get; set; } = [];

    public IList<ResponseLedgerItemJson> Expenses { get; set; } = [];

    /// <summary>Total gasto por tipo de despesa no mês (despesas + contas fixas); ExpenseType null = "sem tipo".</summary>
    public IList<ResponseExpenseTypeTotalJson> ExpensesByType { get; set; } = [];

    public ResponseForecastJson Forecast { get; set; } = new();

    public ResponseRealizedJson Realized { get; set; } = new();

    /// <summary>Só no mês atual, com saldo inicial e sem filtro de categoria.</summary>
    public ResponsePendingJson? Pending { get; set; }

    /// <summary>Null com filtro de categoria, sem saldo inicial ou antes dele.</summary>
    public ResponseAccumulatedJson? Accumulated { get; set; }

    public bool OpeningBalanceMissing { get; set; }
}

public class ResponseLedgerItemJson
{
    public LedgerSource Source { get; set; }

    public long SourceId { get; set; }

    public EntryKind Direction { get; set; }

    public int? Number { get; set; }

    public int? InstallmentsCount { get; set; }

    public string Name { get; set; } = string.Empty;

    /// <summary>Null para reembolsos (não pertencem a categoria).</summary>
    public ResponseCategorySummaryJson? Category { get; set; }

    /// <summary>Mês de referência "yyyy-MM".</summary>
    public string Month { get; set; } = string.Empty;

    public DateOnly Date { get; set; }

    public decimal Amount { get; set; }

    public bool IsSettled { get; set; }

    /// <summary>Valor que de fato entrou/saiu (para reembolsos, os pagamentos do mês).</summary>
    public decimal? SettledAmount { get; set; }

    public DateOnly? SettledOn { get; set; }

    public bool PaidInAdvance { get; set; }
}

public class ResponseExpenseTypeTotalJson
{
    /// <summary>Null = despesas sem tipo.</summary>
    public ResponseCategorySummaryJson? ExpenseType { get; set; }

    public decimal Total { get; set; }
}

public class ResponseForecastJson
{
    public decimal Incomes { get; set; }

    public decimal Expenses { get; set; }

    public decimal Balance { get; set; }
}

public class ResponseRealizedJson
{
    public decimal Received { get; set; }

    public decimal Paid { get; set; }

    public decimal Balance { get; set; }
}

public class ResponsePendingJson
{
    public decimal ToReceive { get; set; }

    public decimal ToPay { get; set; }

    public IList<ResponseLedgerItemJson> Items { get; set; } = [];
}

public class ResponseAccumulatedJson
{
    public decimal PreviousBalance { get; set; }

    public decimal EndBalance { get; set; }
}
