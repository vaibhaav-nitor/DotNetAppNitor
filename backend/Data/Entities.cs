namespace ElectricEquipmentDotNetCoreProject.Data;

public class User
{
    public int Id { get; set; }
    public string UserName { get; set; } = "";
    public string PasswordHash { get; set; } = "";
    public bool Active { get; set; } = true;
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
}

public class EquipmentCategory
{
    public int Id { get; set; }
    public string Name { get; set; } = "";
    public List<EquipmentGroup> Groups { get; set; } = [];
}

public class EquipmentGroup
{
    public int Id { get; set; }
    public string Name { get; set; } = "";
    public int CategoryId { get; set; }
    public EquipmentCategory Category { get; set; } = null!;
    public List<Equipment> Equipment { get; set; } = [];
}

public class Equipment
{
    public int Id { get; set; }
    public string Name { get; set; } = "";
    public string PartId { get; set; } = "";
    public int GroupId { get; set; }
    public EquipmentGroup Group { get; set; } = null!;
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
}
