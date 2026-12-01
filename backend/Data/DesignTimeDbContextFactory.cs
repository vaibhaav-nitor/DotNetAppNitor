using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;

namespace ElectricEquipmentDotNetCoreProject.Data;

/// <summary>
/// Used only by `dotnet ef migrations ...`. Migrations are generated for SQL Server (the production provider);
/// no database connection is needed to create them.
/// </summary>
public class DesignTimeDbContextFactory : IDesignTimeDbContextFactory<AppDbContext>
{
    public AppDbContext CreateDbContext(string[] args)
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseSqlServer("Server=.;Database=ElectricEquipmentDesignTime;Trusted_Connection=True;TrustServerCertificate=True")
            .Options;
        return new AppDbContext(options);
    }
}
