using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using ElectricEquipmentDotNetCoreProject.Data;
using ElectricEquipmentDotNetCoreProject.Dtos;
using ElectricEquipmentDotNetCoreProject.Infrastructure;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;

namespace ElectricEquipmentDotNetCoreProject.Services;

public sealed class TokenService(IOptions<JwtOptions> options)
{
    private readonly JwtOptions _jwt = options.Value;

    public AuthResponse CreateToken(User user)
    {
        var expires = DateTime.UtcNow.AddMinutes(_jwt.Duration);
        var credentials = new SigningCredentials(
            new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_jwt.Key)), SecurityAlgorithms.HmacSha256);

        var token = new JwtSecurityToken(
            issuer: _jwt.Issuer,
            audience: _jwt.Audience,
            claims:
            [
                new Claim("sub", user.Id.ToString()),
                new Claim("name", user.UserName),
            ],
            expires: expires,
            signingCredentials: credentials);

        return new AuthResponse(new JwtSecurityTokenHandler().WriteToken(token), expires, user.UserName);
    }
}

public sealed class AuthService(AppDbContext db, TokenService tokens, IConfiguration config)
{
    // Used to keep login timing similar whether or not the user exists.
    private static readonly string DummyHash = BCrypt.Net.BCrypt.HashPassword("not-a-real-password");

    public async Task<AuthResponse> RegisterAsync(RegisterRequest request, CancellationToken ct)
    {
        if (!config.GetValue("Auth:AllowRegistration", true))
            throw new AppException(StatusCodes.Status403Forbidden, "Forbidden", "Registration is disabled.");

        var userName = request.UserName.Trim();
        if (await db.Users.AnyAsync(u => u.UserName == userName, ct))
            throw new ConflictException("That user name is already taken.");

        var user = new User { UserName = userName, PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.Password) };
        db.Users.Add(user);
        await db.SaveChangesAsync(ct);
        return tokens.CreateToken(user);
    }

    public async Task<AuthResponse> LoginAsync(LoginRequest request, CancellationToken ct)
    {
        var userName = request.UserName.Trim();
        var user = await db.Users.FirstOrDefaultAsync(u => u.UserName == userName, ct);
        var valid = BCrypt.Net.BCrypt.Verify(request.Password, user?.PasswordHash ?? DummyHash);

        if (user is null || !valid)
            throw new UnauthorizedAppException("Invalid user name or password.");
        if (!user.Active)
            throw new UnauthorizedAppException("This account is disabled.");

        return tokens.CreateToken(user);
    }

    public async Task ChangePasswordAsync(int userId, ChangePasswordRequest request, CancellationToken ct)
    {
        var user = await db.Users.FindAsync([userId], ct) ?? throw new UnauthorizedAppException("User no longer exists.");

        if (!BCrypt.Net.BCrypt.Verify(request.CurrentPassword, user.PasswordHash))
            throw new BadRequestException("The current password is incorrect.");
        if (request.CurrentPassword == request.NewPassword)
            throw new BadRequestException("The new password must be different from the current password.");

        user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.NewPassword);
        await db.SaveChangesAsync(ct);
    }
}
