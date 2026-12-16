# StudentManagementAPI backend

.NET 11 ASP.NET Core API for student, course, enrollment, authentication, notifications, and audit-log management.

## Configure secrets before running

Do not commit credentials or signing keys. Set these configuration values using .NET user-secrets for local development or your deployment environment:

- `Jwt__Key`: a randomly generated secret of at least 32 bytes.
- `ConnectionStrings__DefaultConnection`: your SQL Server connection string.
- `BootstrapAdmin__Email` and `BootstrapAdmin__Password`: optional; when both are set and the Users table is empty, the API creates the initial SuperAdmin. `BootstrapAdmin__FullName` is optional.

For local development, set secrets from this directory:

```powershell
dotnet user-secrets init
dotnet user-secrets set "Jwt:Key" "<random-secret-at-least-32-bytes>"
dotnet user-secrets set "BootstrapAdmin:Email" "admin@example.com"
dotnet user-secrets set "BootstrapAdmin:Password" "<strong-password>"
dotnet user-secrets set "ConnectionStrings:DefaultConnection" "<sql-server-connection-string>"
```

Run and build:

```powershell
dotnet build
dotnet run
```

The API applies EF Core migrations at startup. Configure a database and the JWT signing key before starting it.
