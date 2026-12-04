using System.Text.Json.Serialization;
using Hozelo.Api.Filters;
using Hozelo.Api.HealthChecks;
using Hozelo.Api.Token;
using Hozelo.Application;
using Hozelo.Domain.Security.Tokens;
using Hozelo.Infrastructure;
using Hozelo.Infrastructure.Migrations;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.OpenApi;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddRouting(options => options.LowercaseUrls = true);

builder.Services.AddControllers(options =>
{
    options.Filters.Add<ExceptionFilter>();
    // Campos nulos/ausentes são tratados pelos validadores, com mensagens em português.
    options.SuppressImplicitRequiredAttributeForNonNullableReferenceTypes = true;
}).AddJsonOptions(options =>
    // Enums como texto no JSON ("Total", "Open"...), conforme contracts/api.md.
    options.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter()));
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(options =>
{
    const string scheme = "Bearer";

    options.AddSecurityDefinition(scheme, new OpenApiSecurityScheme
    {
        Type = SecuritySchemeType.Http,
        Scheme = "bearer",
        BearerFormat = "JWT",
        In = ParameterLocation.Header,
        Name = "Authorization",
        Description = "Cole aqui o accessToken devolvido pelo cadastro ou login."
    });

    options.AddSecurityRequirement(document => new OpenApiSecurityRequirement
    {
        [new OpenApiSecuritySchemeReference(scheme, document)] = []
    });
});

builder.Services.AddHttpContextAccessor();
builder.Services.AddScoped<ITokenProvider, HttpContextTokenValue>();

builder.Services.AddApplication(builder.Configuration);
builder.Services.AddInfrastructure(builder.Configuration);

builder.Services.AddHealthChecks().AddCheck<DatabaseHealthCheck>("database");

// CORS: em produção o frontend roda em outro domínio (ex.: Cloudflare Pages) e chama a API
// cross-origin. As origens liberadas vêm da configuração (Settings:Cors:AllowedOrigins), definidas
// por variável de ambiente no deploy. Lista vazia = nada liberado (em dev o frontend usa o proxy
// do Vite, que é mesma origem e não passa por CORS).
const string corsPolicyName = "frontend";
var allowedOrigins = builder.Configuration.GetSection("Settings:Cors:AllowedOrigins").Get<string[]>() ?? [];
builder.Services.AddCors(options =>
    options.AddPolicy(corsPolicyName, policy =>
    {
        if (allowedOrigins.Length > 0)
            policy.WithOrigins(allowedOrigins).AllowAnyHeader().AllowAnyMethod();
    }));

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

// Em desenvolvimento o frontend chama a API em http pelo proxy do Vite (frontend/vite.config.ts).
// Redirecionar para https (perfil "https" do launchSettings) mandaria o navegador para outra origem
// (https://localhost:7156) e a chamada seria bloqueada por CORS. Fora de desenvolvimento, segue ativo.
if (!app.Environment.IsDevelopment())
{
    // Atrás do proxy do Render (o TLS termina no proxy e é encaminhado via HTTP), lê os cabeçalhos
    // X-Forwarded-Proto/For para a API enxergar o esquema (https) e o IP originais. Precisa vir antes
    // do UseHttpsRedirection, senão o redirect/geração de links usa o esquema errado.
    var forwardedOptions = new ForwardedHeadersOptions
    {
        ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto
    };
    // O IP do proxy do Render não é fixo; limpamos as listas padrão para confiar no cabeçalho.
    forwardedOptions.KnownIPNetworks.Clear();
    forwardedOptions.KnownProxies.Clear();
    app.UseForwardedHeaders(forwardedOptions);

    app.UseHttpsRedirection();
}

app.UseCors(corsPolicyName);

app.MapControllers();

// Público e sem dados sensíveis: só responde "Healthy" (200) ou "Unhealthy" (503).
app.MapHealthChecks("/health");

MigrateDatabase();

app.Run();

void MigrateDatabase()
{
    var connectionString = builder.Configuration.ConnectionString();
    DatabaseMigration.Migrate(connectionString, app.Services);
}

// Permite que o WebApplicationFactory (testes de integracao) encontre a classe Program.
public partial class Program { }
