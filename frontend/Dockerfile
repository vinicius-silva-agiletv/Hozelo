# Imagem do frontend do Hozelo, em duas etapas:
#   1) "build": Node gera os arquivos estáticos (npm run build → dist/);
#   2) "final": nginx serve esses arquivos e repassa /api/* para a API.
# Node não vai para a imagem final: só HTML, CSS e JS prontos.
#
# Build (a partir da pasta frontend/):  docker build -t hozelo-web .

# ---------- 1) build ----------
FROM node:24-alpine AS build
WORKDIR /app

# Instala as dependências antes de copiar o código, para aproveitar o cache do Docker.
COPY package.json package-lock.json ./
# "extra_ca" é opcional: certificado raiz de um antivírus/proxy que inspeciona HTTPS na sua rede.
RUN --mount=type=secret,id=extra_ca,required=false \
    if [ -s /run/secrets/extra_ca ]; then export NODE_EXTRA_CA_CERTS=/run/secrets/extra_ca; fi && \
    npm ci

COPY . .
RUN npm run build

# ---------- 2) final ----------
# Variante "unprivileged": o nginx roda sem root e escuta na porta 8080.
FROM nginxinc/nginx-unprivileged:1.29-alpine AS final

# Arquivos em /etc/nginx/templates passam por envsubst ao iniciar o container,
# então o endereço da API vem da variável API_URL (padrão: serviço "api" do compose).
ENV API_URL=http://api:8080
COPY nginx/default.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 8080
