namespace Hozelo.Communication.Responses;

/// <summary>Conta fixa (recorrência de despesa) no mês, listada junto das parcelas na visão mensal.</summary>
public class ResponseMonthlyFixedBillJson
{
    public long RecurrenceId { get; set; }

    public string Name { get; set; } = string.Empty;

    public ResponseCategorySummaryJson Category { get; set; } = new();

    /// <summary>Tipo de despesa (natureza); null quando sem tipo.</summary>
    public ResponseCategorySummaryJson? ExpenseType { get; set; }

    public DateOnly DueDate { get; set; }

    /// <summary>Valor do mês (com ajuste do mês, se houver).</summary>
    public decimal Amount { get; set; }

    /// <summary>Valor normal do mês pelo histórico de valores (sem o ajuste).</summary>
    public decimal NormalAmount { get; set; }

    /// <summary>Valor ajustado só neste mês.</summary>
    public bool IsAdjusted { get; set; }

    /// <summary>Pessoa com quem a conta é dividida (feature 004); null sem divisão.</summary>
    public ResponsePersonSummaryJson? Person { get; set; }

    public int? PersonPercent { get; set; }

    /// <summary>Mês pulado: aparece na lista, mas fica fora dos totais.</summary>
    public bool IsSkipped { get; set; }
}
