FROM mcr.microsoft.com/dotnet/sdk:11.0 AS build
WORKDIR /src

COPY ["code/server/SocialMedia/SM.WebApi/SM.WebApi.csproj", "code/server/SocialMedia/SM.WebApi/"]
COPY ["code/server/SocialMedia/SM.Application/SM.Application.csproj", "code/server/SocialMedia/SM.Application/"]
COPY ["code/server/SocialMedia/SM.Domain/SM.Domain.csproj", "code/server/SocialMedia/SM.Domain/"]
COPY ["code/server/SocialMedia/SM.Infrastructure/SM.Infrastructure.csproj", "code/server/SocialMedia/SM.Infrastructure/"]
COPY ["code/server/SocialMedia/SM.Persistence/SM.Persistence.csproj", "code/server/SocialMedia/SM.Persistence/"]

RUN dotnet restore "code/server/SocialMedia/SM.WebApi/SM.WebApi.csproj"

COPY . .
WORKDIR /src/code/server/SocialMedia/SM.WebApi
RUN dotnet publish "SM.WebApi.csproj" --configuration Release --no-restore --output /app/publish

FROM mcr.microsoft.com/dotnet/aspnet:11.0 AS runtime
WORKDIR /app

ENV ASPNETCORE_HTTP_PORTS=8080
EXPOSE 8080

COPY --from=build /app/publish .
ENTRYPOINT ["dotnet", "SM.WebApi.dll"]
