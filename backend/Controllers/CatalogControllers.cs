using ElectricEquipmentDotNetCoreProject.Dtos;
using ElectricEquipmentDotNetCoreProject.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ElectricEquipmentDotNetCoreProject.Controllers;

[ApiController, Authorize]
[Route("api/categories")]
public class CategoriesController(CategoryService service) : ControllerBase
{
    [HttpGet]
    public async Task<IReadOnlyList<CategoryDto>> List(CancellationToken ct) => await service.ListAsync(ct);

    [HttpGet("{id:int}")]
    public async Task<CategoryDto> Get(int id, CancellationToken ct) => await service.GetAsync(id, ct);

    [HttpPost]
    public async Task<ActionResult<CategoryDto>> Create(CategoryRequest request, CancellationToken ct)
    {
        var created = await service.CreateAsync(request, ct);
        return CreatedAtAction(nameof(Get), new { id = created.Id }, created);
    }

    [HttpPut("{id:int}")]
    public async Task<CategoryDto> Update(int id, CategoryRequest request, CancellationToken ct) =>
        await service.UpdateAsync(id, request, ct);

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id, CancellationToken ct)
    {
        await service.DeleteAsync(id, ct);
        return NoContent();
    }
}

[ApiController, Authorize]
[Route("api/groups")]
public class GroupsController(GroupService service) : ControllerBase
{
    [HttpGet]
    public async Task<IReadOnlyList<GroupDto>> List([FromQuery] int? categoryId, CancellationToken ct) =>
        await service.ListAsync(categoryId, ct);

    [HttpGet("{id:int}")]
    public async Task<GroupDto> Get(int id, CancellationToken ct) => await service.GetAsync(id, ct);

    [HttpPost]
    public async Task<ActionResult<GroupDto>> Create(GroupRequest request, CancellationToken ct)
    {
        var created = await service.CreateAsync(request, ct);
        return CreatedAtAction(nameof(Get), new { id = created.Id }, created);
    }

    [HttpPut("{id:int}")]
    public async Task<GroupDto> Update(int id, GroupRequest request, CancellationToken ct) =>
        await service.UpdateAsync(id, request, ct);

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id, CancellationToken ct)
    {
        await service.DeleteAsync(id, ct);
        return NoContent();
    }
}

[ApiController, Authorize]
[Route("api/equipment")]
public class EquipmentController(EquipmentService service) : ControllerBase
{
    [HttpGet]
    public async Task<PagedResult<EquipmentDto>> List([FromQuery] EquipmentQuery query, CancellationToken ct) =>
        await service.QueryAsync(query, ct);

    [HttpGet("{id:int}")]
    public async Task<EquipmentDto> Get(int id, CancellationToken ct) => await service.GetAsync(id, ct);

    [HttpPost]
    public async Task<ActionResult<EquipmentDto>> Create(EquipmentRequest request, CancellationToken ct)
    {
        var created = await service.CreateAsync(request, ct);
        return CreatedAtAction(nameof(Get), new { id = created.Id }, created);
    }

    [HttpPut("{id:int}")]
    public async Task<EquipmentDto> Update(int id, EquipmentRequest request, CancellationToken ct) =>
        await service.UpdateAsync(id, request, ct);

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id, CancellationToken ct)
    {
        await service.DeleteAsync(id, ct);
        return NoContent();
    }
}

[ApiController, Authorize]
[Route("api/dashboard")]
public class DashboardController(DashboardService service) : ControllerBase
{
    [HttpGet]
    public async Task<DashboardDto> Get(CancellationToken ct) => await service.GetAsync(ct);
}
