# API container deployment

Build the Web API image from the repository root:

```bash
docker build \
  --file code/server/SocialMedia/SM.WebApi/Dockerfile \
  --tag social-media-api:local \
  .
```

Run it with the SQL Server connection string and JWT signing key supplied by the deployment platform's secret manager:

```bash
docker run --rm -p 8080:8080 \
  -e ConnectionStrings__EfcoreSocials \
  -e JwtSettings__TokenKey \
  social-media-api:local
```

Set `ConnectionStrings__EfcoreSocials` to the connection string for the deployed SQL Server database and `JwtSettings__TokenKey` to a private signing key of at least 32 bytes. Configure both as runtime secrets in the hosting provider. Do not pass real secret values as Docker build arguments, commit them to the repository, or bake them into the image.

ASP.NET Core maps the double-underscore environment variable names to the `ConnectionStrings:EfcoreSocials` and `JwtSettings:TokenKey` configuration keys already read by the API. The image listens on port 8080. HTTPS termination should be configured at the hosting provider's ingress or reverse proxy.
