using FluentMigrator;

namespace Hozelo.Infrastructure.Migrations.Versions;

[Migration(DatabaseVersions.AddExpenseType, "Adiciona tipo de despesa reutilizando categorias")]
public class Version0000015 : ForwardOnlyMigration
{
    public override void Up()
    {
        // Libera o novo CategoryType.ExpenseType (3) e adiciona o eixo opcional "tipo de despesa"
        // (expense_type_id) em despesas e contas fixas. ON DELETE SET NULL: remover o tipo deixa os
        // lançamentos "sem tipo", sem apagá-los nem bloquear a remoção (spec FR-008).
        Execute.Sql(
            """
            ALTER TABLE categories
                DROP CONSTRAINT ck_categories_type,
                ADD CONSTRAINT ck_categories_type CHECK (type IN (1, 2, 3));

            ALTER TABLE expenses
                ADD COLUMN expense_type_id bigint NULL,
                ADD CONSTRAINT fk_expenses_expense_types FOREIGN KEY (expense_type_id)
                    REFERENCES categories (id) ON DELETE SET NULL;
            CREATE INDEX ix_expenses_expense_type_id ON expenses (expense_type_id);

            ALTER TABLE recurring_entries
                ADD COLUMN expense_type_id bigint NULL,
                ADD CONSTRAINT fk_recurring_entries_expense_types FOREIGN KEY (expense_type_id)
                    REFERENCES categories (id) ON DELETE SET NULL;
            CREATE INDEX ix_recurring_entries_expense_type_id ON recurring_entries (expense_type_id);
            """);
    }
}
