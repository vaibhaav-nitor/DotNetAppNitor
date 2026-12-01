using System.Security.Claims;

namespace ElectricEquipmentDotNetCoreProject.Infrastructure;

/// <summary>Bound from the "jwtConfig" section (env vars: jwtConfig__Key, jwtConfig__Duration, ...).</summary>
public sealed class JwtOptions
{
    public const string Section = "jwtConfig";

    public string Key { get; set; } = "";
    /// <summary>Token lifetime in minutes.</summary>
    public int Duration { get; set; } = 60;
    public string Issuer { get; set; } = "ElectricEquipment";
    public string Audience { get; set; } = "ElectricEquipment";

    public void Validate()
    {
        if (string.IsNullOrWhiteSpace(Key) || Key.Length < 32)
            throw new InvalidOperationException(
                "Configuration 'jwtConfig:Key' (env var jwtConfig__Key) is missing or shorter than 32 characters.");
        if (Duration <= 0)
            throw new InvalidOperationException("Configuration 'jwtConfig:Duration' must be a positive number of minutes.");
    }
}

public static class ClaimsExtensions
{
    public static int GetUserId(this ClaimsPrincipal user) =>
        int.TryParse(user.FindFirstValue("sub"), out var id)
            ? id
            : throw new UnauthorizedAppException("Invalid token.");
}
