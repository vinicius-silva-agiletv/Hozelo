namespace Hozelo.Infrastructure.Migrations;

public static class DatabaseVersions
{
    public const long CreateTableUsers = 1;
    public const long CreateTableLoginThrottle = 2;
    public const long CreateTableCategories = 3;
    public const long CreateTableExpenses = 4;
    public const long CreateTableExpenseInstallments = 5;
    public const long AddCategoryType = 6;
    public const long CreateTableIncomes = 7;
    public const long CreateTablesRecurrences = 8;
    public const long CreateTableOpeningBalances = 9;
    public const long CreateTablePeople = 10;
    public const long AddPersonMarking = 11;
    public const long CreateTablePersonCharges = 12;
    public const long CreateTablesPersonPayments = 13;
    public const long AllowMultipleAccounts = 14;
    public const long AddExpenseType = 15;
    public const long CreateTableLoginCodes = 16;
}
