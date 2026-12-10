using System.Net;
using System.Text.Json;
using CommonTestUtilities.Requests;
using Hozelo.Communication.Enums;
using Hozelo.Exception;
using Shouldly;

namespace WebApi.Tests.ExpenseType;

public class ExpenseTypeTest(HozeloWebApplicationFactory factory) : FinanceTestBase(factory)
{
    [Fact]
    public async Task Classify_Expense_With_Optional_Type()
    {
        var token = await CreateAccountAndGetToken();
        var fonte = await CreateCategory(token, "Cartão Itaú");
        var carro = await CreateCategory(token, "Carro", CategoryType.ExpenseType);

        var withType = RequestRegisterExpenseJsonBuilder.Build(fonte);
        withType.ExpenseTypeId = carro;
        var created = await CreateExpense(token, withType);
        created.GetProperty("expenseType").GetProperty("name").GetString().ShouldBe("Carro");

        var withoutType = await CreateExpense(token, RequestRegisterExpenseJsonBuilder.Build(fonte));
        withoutType.GetProperty("expenseType").ValueKind.ShouldBe(JsonValueKind.Null);
    }

    [Fact]
    public async Task Error_When_ExpenseType_Is_A_Source_Category()
    {
        var token = await CreateAccountAndGetToken();
        var fonte = await CreateCategory(token, "Cartão Itaú");

        var request = RequestRegisterExpenseJsonBuilder.Build(fonte);
        request.ExpenseTypeId = fonte; // categoria de fonte, não um tipo de despesa

        var response = await DoPost("expenses", request, token);

        response.StatusCode.ShouldBe(HttpStatusCode.BadRequest);
        (await ReadErrors(response)).ShouldContain(ResourceMessagesException.EXPENSE_TYPE_NOT_EXISTS);
    }

    [Fact]
    public async Task Delete_ExpenseType_In_Use_Leaves_Expense_Without_Type()
    {
        var token = await CreateAccountAndGetToken();
        var fonte = await CreateCategory(token, "Cartão Itaú");
        var carro = await CreateCategory(token, "Carro", CategoryType.ExpenseType);

        var request = RequestRegisterExpenseJsonBuilder.Build(fonte);
        request.ExpenseTypeId = carro;
        var expenseId = (await CreateExpense(token, request)).GetProperty("id").GetInt64();

        var deleted = await DoDelete($"categories/{carro}", token);
        deleted.StatusCode.ShouldBe(HttpStatusCode.NoContent);

        var detail = await ReadJson(await DoGet($"expenses/{expenseId}", token));
        detail.GetProperty("expenseType").ValueKind.ShouldBe(JsonValueKind.Null);
        (await Factory.ExecuteScalarAsync<long>("SELECT COUNT(*) FROM expenses")).ShouldBe(1);
    }

    [Fact]
    public async Task Filter_Expenses_By_Type_And_Without_Type()
    {
        var token = await CreateAccountAndGetToken();
        var fonte = await CreateCategory(token, "Cartão");
        var carro = await CreateCategory(token, "Carro", CategoryType.ExpenseType);

        var withCar = RequestRegisterExpenseJsonBuilder.Build(fonte);
        withCar.ExpenseTypeId = carro;
        await CreateExpense(token, withCar);
        await CreateExpense(token, RequestRegisterExpenseJsonBuilder.Build(fonte)); // sem tipo

        Items(await ReadJson(await DoGet($"expenses?expenseTypeId={carro}", token)), "expenses").Count.ShouldBe(1);
        Items(await ReadJson(await DoGet("expenses?withoutExpenseType=true", token)), "expenses").Count.ShouldBe(1);
    }

    [Fact]
    public async Task Filter_Monthly_Installments_By_Type_And_Without_Type()
    {
        var token = await CreateAccountAndGetToken();
        var fonte = await CreateCategory(token, "Cartão");
        var carro = await CreateCategory(token, "Carro", CategoryType.ExpenseType);
        var month = FirstOfMonth(0);

        var withCar = RequestRegisterExpenseJsonBuilder.Single(fonte, 200m, month);
        withCar.ExpenseTypeId = carro;
        await CreateExpense(token, withCar);
        await CreateExpense(token, RequestRegisterExpenseJsonBuilder.Single(fonte, 50m, month)); // sem tipo

        var query = $"installments?year={month.Year}&month={month.Month}";

        var all = await ReadJson(await DoGet(query, token));
        Items(all, "installments").Count.ShouldBe(2);

        var byType = await ReadJson(await DoGet($"{query}&expenseTypeId={carro}", token));
        var typed = Items(byType, "installments");
        typed.Count.ShouldBe(1);
        typed[0].GetProperty("expenseType").GetProperty("name").GetString().ShouldBe("Carro");
        byType.GetProperty("totalAmount").GetDecimal().ShouldBe(200m);

        var untyped = await ReadJson(await DoGet($"{query}&withoutExpenseType=true", token));
        var rows = Items(untyped, "installments");
        rows.Count.ShouldBe(1);
        rows[0].GetProperty("expenseType").ValueKind.ShouldBe(JsonValueKind.Null);
        untyped.GetProperty("totalAmount").GetDecimal().ShouldBe(50m);
    }

    [Fact]
    public async Task Summary_Groups_Expenses_By_Type_With_Untyped_Group()
    {
        var token = await CreateAccountAndGetToken();
        var fonte = await CreateCategory(token, "Cartão");
        var carro = await CreateCategory(token, "Carro", CategoryType.ExpenseType);
        var month = FirstOfMonth(0);

        var single = RequestRegisterExpenseJsonBuilder.Single(fonte, 200m, month);
        single.ExpenseTypeId = carro;
        await CreateExpense(token, single);
        await CreateExpense(token, RequestRegisterExpenseJsonBuilder.Single(fonte, 50m, month)); // sem tipo

        var summary = await ReadJson(await DoGet($"summaries?year={month.Year}&month={month.Month}", token));
        var byType = Items(summary, "expensesByType");

        byType.Count.ShouldBe(2);
        byType.ShouldContain(x =>
            x.GetProperty("expenseType").ValueKind != JsonValueKind.Null
            && x.GetProperty("expenseType").GetProperty("name").GetString() == "Carro"
            && x.GetProperty("total").GetDecimal() == 200m);
        byType.ShouldContain(x =>
            x.GetProperty("expenseType").ValueKind == JsonValueKind.Null
            && x.GetProperty("total").GetDecimal() == 50m);
    }

    [Fact]
    public async Task Recurrence_Expense_Can_Have_Type_But_Income_Cannot()
    {
        var token = await CreateAccountAndGetToken();
        var fonteExpense = await CreateCategory(token, "Casa");
        var fonteIncome = await CreateCategory(token, "Salário", CategoryType.Income);
        var tipoCasa = await CreateCategory(token, "Moradia", CategoryType.ExpenseType);
        var month = $"{FirstOfMonth(0):yyyy-MM}";

        var bill = RequestRecurrenceJsonBuilder.Bill(fonteExpense, 100m, month);
        bill.ExpenseTypeId = tipoCasa;
        var billResponse = await DoPost("recurrences", bill, token);
        billResponse.StatusCode.ShouldBe(HttpStatusCode.Created);
        (await ReadJson(billResponse)).GetProperty("expenseType").GetProperty("name").GetString().ShouldBe("Moradia");

        var salary = RequestRecurrenceJsonBuilder.Salary(fonteIncome, 5000m, month);
        salary.ExpenseTypeId = tipoCasa;
        var salaryResponse = await DoPost("recurrences", salary, token);
        salaryResponse.StatusCode.ShouldBe(HttpStatusCode.BadRequest);
        (await ReadErrors(salaryResponse)).ShouldContain(ResourceMessagesException.INCOME_HAS_NO_EXPENSE_TYPE);
    }
}
