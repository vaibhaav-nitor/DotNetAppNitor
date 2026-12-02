using Microsoft.EntityFrameworkCore;

namespace ElectricEquipmentDotNetCoreProject.Data;

public static class DbInitializer
{
    /// <summary>
    /// Creates / migrates the schema (retrying while the database server is still starting up)
    /// and optionally seeds an admin user and sample data from configuration.
    /// </summary>
    public static async Task InitializeAsync(IServiceProvider services, CancellationToken ct = default)
    {
        using var scope = services.CreateScope();
        var logger = scope.ServiceProvider.GetRequiredService<ILoggerFactory>().CreateLogger("DbInitializer");
        var config = scope.ServiceProvider.GetRequiredService<IConfiguration>();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();

        if (config.GetValue("Database:AutoMigrate", true))
        {
            const int maxAttempts = 30;
            for (var attempt = 1; ; attempt++)
            {
                try
                {
                    // SQLite (local dev) has no migrations; SQL Server uses the generated migrations.
                    if (db.Database.IsSqlite()) await db.Database.EnsureCreatedAsync(ct);
                    else await db.Database.MigrateAsync(ct);
                    logger.LogInformation("Database is ready.");
                    break;
                }
                catch (Exception ex) when (attempt < maxAttempts)
                {
                    logger.LogWarning("Database not ready (attempt {Attempt}/{Max}): {Message}", attempt, maxAttempts, ex.Message);
                    await Task.Delay(TimeSpan.FromSeconds(2), ct);
                }
            }
        }

        await SeedAdminAsync(db, config, logger, ct);
        if (config.GetValue("Seed:SampleData", false)) await SeedSampleDataAsync(db, logger, ct);
    }

    private static async Task SeedAdminAsync(AppDbContext db, IConfiguration config, ILogger logger, CancellationToken ct)
    {
        var name = config["Seed:AdminUserName"];
        var password = config["Seed:AdminPassword"];
        if (string.IsNullOrWhiteSpace(name) || string.IsNullOrWhiteSpace(password)) return;
        if (await db.Users.AnyAsync(u => u.UserName == name, ct)) return;

        db.Users.Add(new User { UserName = name.Trim(), PasswordHash = BCrypt.Net.BCrypt.HashPassword(password) });
        await db.SaveChangesAsync(ct);
        logger.LogInformation("Seeded admin user '{User}'.", name);
    }

    private static async Task SeedSampleDataAsync(AppDbContext db, ILogger logger, CancellationToken ct)
    {
        if (await db.Categories.AnyAsync(ct)) return;

        var sample = new Dictionary<string, Dictionary<string, string[]>>
        {
            ["Power Distribution"] = new()
            {
                ["Circuit Breakers"] = ["MCB 16A Single Pole", "MCCB 100A Triple Pole", "RCCB 40A 30mA"],
                ["Transformers"] = ["Distribution Transformer 500kVA", "Control Transformer 1kVA"],
            },
            ["Lighting"] = new()
            {
                ["LED Fixtures"] = ["LED Panel 40W", "LED High Bay 150W"],
                ["Emergency Lighting"] = ["Exit Sign LED", "Emergency Light 3hr"],
            },
            ["Cabling"] = new()
            {
                ["Power Cables"] = ["XLPE Cable 4C 25mm2", "PVC Cable 3C 2.5mm2"],
            },
        };

        var part = 1000;
        foreach (var (categoryName, groups) in sample)
        {
            var category = new EquipmentCategory { Name = categoryName };
            foreach (var (groupName, items) in groups)
            {
                var group = new EquipmentGroup { Name = groupName, Category = category };
                foreach (var item in items)
                    group.Equipment.Add(new Equipment { Name = item, PartId = $"EE-{part++}", CreatedAtUtc = DateTime.UtcNow.AddMinutes(part - 2000) });
                category.Groups.Add(group);
            }
            db.Categories.Add(category);
        }
        await db.SaveChangesAsync(ct);
        logger.LogInformation("Seeded sample categories, groups and equipment.");
    }
}
