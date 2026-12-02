# Imagem da API do Hozelo, em duas etapas:
#   1) "build": imagem grande, com o SDK do .NET, que compila e publica a API;
#   2) "final": imagem pequena, só com o runtime do ASP.NET e o resultado da etapa 1.
# Assim o que vai para produção não carrega compilador, código-fonte nem testes.
#
# Build (a partir da pasta backend/):  docker build -t hozelo-api .

# ---------- 1) build ----------
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src

# Copia só os .csproj e restaura os pacotes primeiro. Enquanto as dependências não mudam,
# o Docker reaproveita esta camada do cache e o build seguinte fica bem mais rápido.
COPY src/Backend/Hozelo.Api/Hozelo.Api.csproj                       src/Backend/Hozelo.Api/
COPY src/Backend/Hozelo.Application/Hozelo.Application.csproj       src/Backend/Hozelo.Application/
COPY src/Backend/Hozelo.Domain/Hozelo.Domain.csproj                 src/Backend/Hozelo.Domain/
COPY src/Backend/Hozelo.Infrastructure/Hozelo.Infrastructure.csproj src/Backend/Hozelo.Infrastructure/
COPY src/Shared/Hozelo.Communication/Hozelo.Communication.csproj    src/Shared/Hozelo.Communication/
COPY src/Shared/Hozelo.Exception/Hozelo.Exception.csproj            src/Shared/Hozelo.Exception/
# "extra_ca" é opcional: certificado raiz de um antivírus/proxy que inspeciona HTTPS na sua rede
# (sem ele o NuGet falha com "PartialChain"). Só vale nesta etapa; a imagem final não o carrega.
RUN --mount=type=secret,id=extra_ca,required=false \
    if [ -s /run/secrets/extra_ca ]; then \
        cp /run/secrets/extra_ca /usr/local/share/ca-certificates/extra-ca.crt && update-ca-certificates; \
    fi && \
    dotnet restore src/Backend/Hozelo.Api/Hozelo.Api.csproj

COPY src/ src/
RUN dotnet publish src/Backend/Hozelo.Api/Hozelo.Api.csproj \
    --configuration Release --no-restore --output /app /p:UseAppHost=false

# ---------- 2) final ----------
# "chiseled": Ubuntu reduzido ao mínimo (sem shell, sem gerenciador de pacotes) e rodando como
# usuário sem privilégios. "-extra" inclui ICU e tzdata, necessários para o fuso
# America/Sao_Paulo (Settings:Calendar) e para a cultura pt-BR.
FROM mcr.microsoft.com/dotnet/aspnet:10.0-noble-chiseled-extra AS final
WORKDIR /app
COPY --from=build /app .

# A imagem já escuta na porta 8080 (ASPNETCORE_HTTP_PORTS) com o usuário "app".
ENV ASPNETCORE_ENVIRONMENT=Production
EXPOSE 8080
ENTRYPOINT ["dotnet", "Hozelo.Api.dll"]
