using ElectricEquipmentDotNetCoreProject.Data;
using ElectricEquipmentDotNetCoreProject.Dtos;
using ElectricEquipmentDotNetCoreProject.Infrastructure;
using Microsoft.EntityFrameworkCore;

namespace ElectricEquipmentDotNetCoreProject.Services;

public sealed class CategoryService(AppDbContext db)
{
    public async Task<IReadOnlyList<CategoryDto>> ListAsync(CancellationToken ct) =>
        await db.Categories.AsNoTracking()
            .OrderBy(c => c.Name)
            .Select(c => new CategoryDto(c.Id, c.Name, c.Groups.Count))
            .ToListAsync(ct);

    public async Task<CategoryDto> GetAsync(int id, CancellationToken ct) =>
        await db.Categories.AsNoTracking().Where(c => c.Id == id)
            .Select(c => new CategoryDto(c.Id, c.Name, c.Groups.Count))
            .FirstOrDefaultAsync(ct)
        ?? throw new NotFoundException($"Category {id} was not found.");

    public async Task<CategoryDto> CreateAsync(CategoryRequest request, CancellationToken ct)
    {
        var name = request.Name.Trim();
        if (await db.Categories.AnyAsync(c => c.Name == name, ct))
            throw new ConflictException($"A category named '{name}' already exists.");

        var category = new EquipmentCategory { Name = name };
        db.Categories.Add(category);
        await db.SaveChangesAsync(ct);
        return new CategoryDto(category.Id, category.Name, 0);
    }

    public async Task<CategoryDto> UpdateAsync(int id, CategoryRequest request, CancellationToken ct)
    {
        var category = await db.Categories.FindAsync([id], ct) ?? throw new NotFoundException($"Category {id} was not found.");
        var name = request.Name.Trim();
        if (await db.Categories.AnyAsync(c => c.Id != id && c.Name == name, ct))
            throw new ConflictException($"A category named '{name}' already exists.");

        category.Name = name;
        await db.SaveChangesAsync(ct);
        return await GetAsync(id, ct);
    }

    public async Task DeleteAsync(int id, CancellationToken ct)
    {
        var category = await db.Categories.FindAsync([id], ct) ?? throw new NotFoundException($"Category {id} was not found.");
        var groups = await db.Groups.CountAsync(g => g.CategoryId == id, ct);
        if (groups > 0)
            throw new ConflictException($"This category still has {groups} group(s). Delete or move them first.");

        db.Categories.Remove(category);
        await db.SaveChangesAsync(ct);
    }
}

public sealed class GroupService(AppDbContext db)
{
    private IQueryable<GroupDto> Project(IQueryable<EquipmentGroup> q) =>
        q.Select(g => new GroupDto(g.Id, g.Name, g.CategoryId, g.Category.Name, g.Equipment.Count));

    public async Task<IReadOnlyList<GroupDto>> ListAsync(int? categoryId, CancellationToken ct)
    {
        var q = db.Groups.AsNoTracking();
        if (categoryId is not null) q = q.Where(g => g.CategoryId == categoryId);
        return await Project(q.OrderBy(g => g.Category.Name).ThenBy(g => g.Name)).ToListAsync(ct);
    }

    public async Task<GroupDto> GetAsync(int id, CancellationToken ct) =>
        await Project(db.Groups.AsNoTracking().Where(g => g.Id == id)).FirstOrDefaultAsync(ct)
        ?? throw new NotFoundException($"Group {id} was not found.");

    public async Task<GroupDto> CreateAsync(GroupRequest request, CancellationToken ct)
    {
        var name = request.Name.Trim();
        await EnsureCategoryExists(request.CategoryId, ct);
        if (await db.Groups.AnyAsync(g => g.CategoryId == request.CategoryId && g.Name == name, ct))
            throw new ConflictException($"This category already has a group named '{name}'.");

        var group = new EquipmentGroup { Name = name, CategoryId = request.CategoryId };
        db.Groups.Add(group);
        await db.SaveChangesAsync(ct);
        return await GetAsync(group.Id, ct);
    }

    public async Task<GroupDto> UpdateAsync(int id, GroupRequest request, CancellationToken ct)
    {
        var group = await db.Groups.FindAsync([id], ct) ?? throw new NotFoundException($"Group {id} was not found.");
        var name = request.Name.Trim();
        await EnsureCategoryExists(request.CategoryId, ct);
        if (await db.Groups.AnyAsync(g => g.Id != id && g.CategoryId == request.CategoryId && g.Name == name, ct))
            throw new ConflictException($"This category already has a group named '{name}'.");

        group.Name = name;
        group.CategoryId = request.CategoryId;
        await db.SaveChangesAsync(ct);
        return await GetAsync(id, ct);
    }

    public async Task DeleteAsync(int id, CancellationToken ct)
    {
        var group = await db.Groups.FindAsync([id], ct) ?? throw new NotFoundException($"Group {id} was not found.");
        var items = await db.EquipmentItems.CountAsync(e => e.GroupId == id, ct);
        if (items > 0)
            throw new ConflictException($"This group still has {items} equipment item(s). Delete or move them first.");

        db.Groups.Remove(group);
        await db.SaveChangesAsync(ct);
    }

    private async Task EnsureCategoryExists(int categoryId, CancellationToken ct)
    {
        if (!await db.Categories.AnyAsync(c => c.Id == categoryId, ct))
            throw new BadRequestException("The selected category does not exist.");
    }
}

public sealed class EquipmentService(AppDbContext db)
{
    private static IQueryable<EquipmentDto> Project(IQueryable<Equipment> q) =>
        q.Select(e => new EquipmentDto(
            e.Id, e.Name, e.PartId,
            e.GroupId, e.Group.Name,
            e.Group.CategoryId, e.Group.Category.Name,
            e.CreatedAtUtc));

    public async Task<PagedResult<EquipmentDto>> QueryAsync(EquipmentQuery query, CancellationToken ct)
    {
        var page = Math.Max(1, query.Page);
        var pageSize = Math.Clamp(query.PageSize, 1, 100);

        var q = db.EquipmentItems.AsNoTracking();
        if (!string.IsNullOrWhiteSpace(query.Search))
        {
            var term = query.Search.Trim().Replace("\\", "\\\\").Replace("%", "\\%").Replace("_", "\\_");
            var pattern = $"%{term}%";
            q = q.Where(e => EF.Functions.Like(e.Name, pattern, "\\") || EF.Functions.Like(e.PartId, pattern, "\\"));
        }
        if (query.CategoryId is not null) q = q.Where(e => e.Group.CategoryId == query.CategoryId);
        if (query.GroupId is not null) q = q.Where(e => e.GroupId == query.GroupId);

        var total = await q.CountAsync(ct);
        var items = await Project(q.OrderBy(e => e.Name).Skip((page - 1) * pageSize).Take(pageSize)).ToListAsync(ct);
        return new PagedResult<EquipmentDto>(items, total, page, pageSize);
    }

    public async Task<EquipmentDto> GetAsync(int id, CancellationToken ct) =>
        await Project(db.EquipmentItems.AsNoTracking().Where(e => e.Id == id)).FirstOrDefaultAsync(ct)
        ?? throw new NotFoundException($"Equipment {id} was not found.");

    public async Task<EquipmentDto> CreateAsync(EquipmentRequest request, CancellationToken ct)
    {
        var (name, partId) = (request.Name.Trim(), request.PartId.Trim());
        await ValidateAsync(null, name, partId, request.GroupId, ct);

        var equipment = new Equipment { Name = name, PartId = partId, GroupId = request.GroupId };
        db.EquipmentItems.Add(equipment);
        await db.SaveChangesAsync(ct);
        return await GetAsync(equipment.Id, ct);
    }

    public async Task<EquipmentDto> UpdateAsync(int id, EquipmentRequest request, CancellationToken ct)
    {
        var equipment = await db.EquipmentItems.FindAsync([id], ct) ?? throw new NotFoundException($"Equipment {id} was not found.");
        var (name, partId) = (request.Name.Trim(), request.PartId.Trim());
        await ValidateAsync(id, name, partId, request.GroupId, ct);

        equipment.Name = name;
        equipment.PartId = partId;
        equipment.GroupId = request.GroupId;
        await db.SaveChangesAsync(ct);
        return await GetAsync(id, ct);
    }

    public async Task DeleteAsync(int id, CancellationToken ct)
    {
        var equipment = await db.EquipmentItems.FindAsync([id], ct) ?? throw new NotFoundException($"Equipment {id} was not found.");
        db.EquipmentItems.Remove(equipment);
        await db.SaveChangesAsync(ct);
    }

    private async Task ValidateAsync(int? id, string name, string partId, int groupId, CancellationToken ct)
    {
        if (!await db.Groups.AnyAsync(g => g.Id == groupId, ct))
            throw new BadRequestException("The selected group does not exist.");
        if (await db.EquipmentItems.AnyAsync(e => e.Id != id && e.Name == name, ct))
            throw new ConflictException($"Equipment named '{name}' already exists.");
        if (await db.EquipmentItems.AnyAsync(e => e.Id != id && e.PartId == partId, ct))
            throw new ConflictException($"Part ID '{partId}' is already used by another item.");
    }
}

public sealed class DashboardService(AppDbContext db)
{
    public async Task<DashboardDto> GetAsync(CancellationToken ct)
    {
        var byCategory = await db.Categories.AsNoTracking()
            .OrderBy(c => c.Name)
            .Select(c => new CategoryStat(c.Name, c.Groups.Sum(g => g.Equipment.Count)))
            .ToListAsync(ct);

        var latest = await db.EquipmentItems.AsNoTracking()
            .OrderByDescending(e => e.CreatedAtUtc)
            .Take(5)
            .Select(e => new EquipmentDto(e.Id, e.Name, e.PartId, e.GroupId, e.Group.Name,
                e.Group.CategoryId, e.Group.Category.Name, e.CreatedAtUtc))
            .ToListAsync(ct);

        return new DashboardDto(
            await db.EquipmentItems.CountAsync(ct),
            await db.Categories.CountAsync(ct),
            await db.Groups.CountAsync(ct),
            byCategory,
            latest);
    }
}
