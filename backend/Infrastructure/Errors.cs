using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace ElectricEquipmentDotNetCoreProject.Infrastructure;

/// <summary>An expected error that is returned to the client as RFC 7807 problem details.</summary>
public class AppException(int statusCode, string title, string? detail = null) : Exception(detail ?? title)
{
    public int StatusCode { get; } = statusCode;
    public string Title { get; } = title;
    public string? Detail { get; } = detail;
}

public sealed class NotFoundException(string detail) : AppException(StatusCodes.Status404NotFound, "Not found", detail);
public sealed class ConflictException(string detail) : AppException(StatusCodes.Status409Conflict, "Conflict", detail);
public sealed class BadRequestException(string detail) : AppException(StatusCodes.Status400BadRequest, "Bad request", detail);
public sealed class UnauthorizedAppException(string detail) : AppException(StatusCodes.Status401Unauthorized, "Unauthorized", detail);

/// <summary>Maps exceptions to consistent JSON problem responses and never leaks internal error messages.</summary>
public sealed class GlobalExceptionHandler(ILogger<GlobalExceptionHandler> logger, IProblemDetailsService problems) : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(HttpContext ctx, Exception ex, CancellationToken ct)
    {
        ProblemDetails problem;
        switch (ex)
        {
            case AppException app:
                problem = new() { Status = app.StatusCode, Title = app.Title, Detail = app.Detail };
                break;
            case DbUpdateException:
                // Typically a unique-index or foreign-key violation that slipped past the pre-checks (e.g. a race).
                logger.LogWarning(ex, "Database update conflict");
                problem = new() { Status = 409, Title = "Conflict", Detail = "The change conflicts with existing data." };
                break;
            default:
                logger.LogError(ex, "Unhandled exception for {Method} {Path}", ctx.Request.Method, ctx.Request.Path);
                problem = new() { Status = 500, Title = "Server error", Detail = "An unexpected error occurred." };
                break;
        }

        ctx.Response.StatusCode = problem.Status!.Value;
        return await problems.TryWriteAsync(new ProblemDetailsContext { HttpContext = ctx, ProblemDetails = problem, Exception = ex });
    }
}
