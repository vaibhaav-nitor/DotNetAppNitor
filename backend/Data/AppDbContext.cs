using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;

namespace ElectricEquipmentDotNetCoreProject.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<User> Users => Set<User>();
    public DbSet<EquipmentCategory> Categories => Set<EquipmentCategory>();
    public DbSet<EquipmentGroup> Groups => Set<EquipmentGroup>();
    public DbSet<Equipment> EquipmentItems => Set<Equipment>();

    protected override void OnModelCreating(ModelBuilder b)
    {
        b.Entity<User>(e =>
        {
            e.ToTable("Users");
            e.Property(x => x.UserName).HasMaxLength(50).IsRequired();
            e.Property(x => x.PasswordHash).HasMaxLength(100).IsRequired();
            e.HasIndex(x => x.UserName).IsUnique();
        });

        b.Entity<EquipmentCategory>(e =>
        {
            e.ToTable("EquipmentCategories");
            e.Property(x => x.Name).HasMaxLength(100).IsRequired();
            e.HasIndex(x => x.Name).IsUnique();
        });

        b.Entity<EquipmentGroup>(e =>
        {
            e.ToTable("EquipmentGroups");
            e.Property(x => x.Name).HasMaxLength(100).IsRequired();
            e.HasIndex(x => new { x.CategoryId, x.Name }).IsUnique();
            e.HasOne(x => x.Category).WithMany(c => c.Groups)
                .HasForeignKey(x => x.CategoryId).OnDelete(DeleteBehavior.Restrict);
        });

        b.Entity<Equipment>(e =>
        {
            e.ToTable("Equipment");
            e.Property(x => x.Name).HasMaxLength(150).IsRequired();
            e.Property(x => x.PartId).HasMaxLength(50).IsRequired();
            e.HasIndex(x => x.Name).IsUnique();
            e.HasIndex(x => x.PartId).IsUnique();
            e.HasOne(x => x.Group).WithMany(g => g.Equipment)
                .HasForeignKey(x => x.GroupId).OnDelete(DeleteBehavior.Restrict);
        });

        // Timestamps are stored as UTC; mark them as such when read so they serialize with a trailing 'Z'.
        var utc = new ValueConverter<DateTime, DateTime>(v => v, v => DateTime.SpecifyKind(v, DateTimeKind.Utc));
        b.Entity<User>().Property(x => x.CreatedAtUtc).HasConversion(utc);
        b.Entity<Equipment>().Property(x => x.CreatedAtUtc).HasConversion(utc);

        // SQL Server compares strings case-insensitively by default; make SQLite (local dev) behave the same.
        if (Database.IsSqlite())
        {
            b.Entity<User>().Property(x => x.UserName).UseCollation("NOCASE");
            b.Entity<EquipmentCategory>().Property(x => x.Name).UseCollation("NOCASE");
            b.Entity<EquipmentGroup>().Property(x => x.Name).UseCollation("NOCASE");
            b.Entity<Equipment>().Property(x => x.Name).UseCollation("NOCASE");
            b.Entity<Equipment>().Property(x => x.PartId).UseCollation("NOCASE");
        }
    }
}
