FROM node:24-bookworm-slim AS web
WORKDIR /build
COPY src/Web/package.json src/Web/package-lock.json ./
RUN npm ci
COPY src/Web/ ./
RUN npm run build

FROM mcr.microsoft.com/dotnet/sdk:9.0-bookworm-slim AS build
WORKDIR /build
COPY src/API/API.csproj src/API/
COPY src/Application/Application.csproj src/Application/
COPY src/Domain/Domain.csproj src/Domain/
COPY src/Infrastructure/Infrastructure.csproj src/Infrastructure/
RUN dotnet restore src/API/API.csproj
COPY src/API/ src/API/
COPY src/Application/ src/Application/
COPY src/Domain/ src/Domain/
COPY src/Infrastructure/ src/Infrastructure/
COPY database/ database/
RUN dotnet publish src/API/API.csproj --configuration Release --no-restore --output /out

FROM build AS pix-build
RUN dotnet publish src/API/API.csproj --configuration Release --no-restore -p:PixSmoke=true --output /pix
COPY --from=web /build/dist/index.html /pix-index.html
RUN sed -i 's#<body>#<body><div id="pix-smoke-banner" role="status">SIMULAÇÃO — NÃO REALIZE PAGAMENTO</div>#' /pix-index.html

FROM mcr.microsoft.com/dotnet/aspnet:9.0-bookworm-slim AS runtime
RUN apt-get update && apt-get install -y --no-install-recommends curl && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY --from=build /out/ ./
COPY --from=web /build/dist/ ./wwwroot/
USER $APP_UID
ENTRYPOINT ["dotnet", "API.dll"]

FROM runtime AS pix-smoke
COPY --from=pix-build /pix/ ./
COPY --from=pix-build /pix-index.html ./wwwroot/index.html

FROM runtime AS production
