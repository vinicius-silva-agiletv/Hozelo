using Hozelo.Communication.Enums;

namespace Hozelo.Communication.Responses;

public class ResponseShortRecurrenceJson
{
    public long Id { get; set; }

    public EntryKind Kind { get; set; }

    public string Name { get; set; } = string.Empty;

    public ResponseCategorySummaryJson Category { get; set; } = new();

    /// <summary>Tipo de despesa (natureza); null quando sem tipo (feature 011).</summary>
    public ResponseCategorySummaryJson? ExpenseType { get; set; }

    public int DayOfMonth { get; set; }

    public string StartMonth { get; set; } = string.Empty;

    public string? EndMonth { get; set; }

    public bool IsActive { get; set; }

    public decimal CurrentAmount { get; set; }

    public string? Notes { get; set; }

    public ResponsePersonSummaryJson? Person { get; set; }

    public int? PersonPercent { get; set; }
}
