using System.ComponentModel.DataAnnotations;

namespace ElectricEquipmentDotNetCoreProject.Dtos;

// ---------- Auth ----------
public sealed class RegisterRequest
{
    [Required, StringLength(50, MinimumLength = 3)]
    [RegularExpression(@"^[A-Za-z0-9._@-]+$", ErrorMessage = "Only letters, numbers and . _ @ - are allowed.")]
    public string UserName { get; init; } = "";

    [Required, StringLength(100, MinimumLength = 8)]
    public string Password { get; init; } = "";
}

public sealed class LoginRequest
{
    [Required] public string UserName { get; init; } = "";
    [Required] public string Password { get; init; } = "";
}

public sealed class ChangePasswordRequest
{
    [Required] public string CurrentPassword { get; init; } = "";

    [Required, StringLength(100, MinimumLength = 8)]
    public string NewPassword { get; init; } = "";
}

public sealed record AuthResponse(string Token, DateTime ExpiresAtUtc, string UserName);

// ---------- Categories ----------
public sealed class CategoryRequest
{
    [Required, StringLength(100, MinimumLength = 2)]
    public string Name { get; init; } = "";
}

public sealed record CategoryDto(int Id, string Name, int GroupCount);

// ---------- Groups ----------
public sealed class GroupRequest
{
    [Required, StringLength(100, MinimumLength = 2)]
    public string Name { get; init; } = "";

    [Range(1, int.MaxValue, ErrorMessage = "Please choose a category.")]
    public int CategoryId { get; init; }
}

public sealed record GroupDto(int Id, string Name, int CategoryId, string CategoryName, int EquipmentCount);

// ---------- Equipment ----------
public sealed class EquipmentRequest
{
    [Required, StringLength(150, MinimumLength = 2)]
    public string Name { get; init; } = "";

    [Required, StringLength(50, MinimumLength = 1)]
    public string PartId { get; init; } = "";

    [Range(1, int.MaxValue, ErrorMessage = "Please choose a group.")]
    public int GroupId { get; init; }
}

public sealed record EquipmentDto(
    int Id, string Name, string PartId,
    int GroupId, string GroupName,
    int CategoryId, string CategoryName,
    DateTime CreatedAtUtc);

public sealed class EquipmentQuery
{
    public string? Search { get; init; }
    public int? CategoryId { get; init; }
    public int? GroupId { get; init; }
    public int Page { get; init; } = 1;
    public int PageSize { get; init; } = 10;
}

public sealed record PagedResult<T>(IReadOnlyList<T> Items, int Total, int Page, int PageSize);

// ---------- Dashboard ----------
public sealed record CategoryStat(string Name, int EquipmentCount);

public sealed record DashboardDto(
    int EquipmentCount, int CategoryCount, int GroupCount,
    IReadOnlyList<CategoryStat> EquipmentByCategory,
    IReadOnlyList<EquipmentDto> RecentEquipment);
