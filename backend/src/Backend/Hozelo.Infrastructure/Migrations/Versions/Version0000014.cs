using FluentMigrator;

namespace Hozelo.Infrastructure.Migrations.Versions;

[Migration(DatabaseVersions.AllowMultipleAccounts, "Permite múltiplas contas: remove o índice de conta única")]
public class Version0000014 : VersionBase
{
    public override void Up()
    {
        // Antes só podia existir uma conta (ux_users_single_account sobre ((true)), em Version0000001).
        // Agora cada e-mail é uma conta; a unicidade por e-mail continua garantida por ux_users_email.
        Execute.Sql("DROP INDEX IF EXISTS ux_users_single_account;");
    }
}
