using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using StudentManagementAPI.Data;
using StudentManagementAPI.Models;

namespace StudentManagementAPI.Controllers;

[Route("api/audit-logs")]
[ApiController]
[Authorize(Roles = "SuperAdmin")]
public class AuditLogsController : ControllerBase
{
    private readonly ApplicationDbContext _context;

    public AuditLogsController(ApplicationDbContext context)
    {
        _context = context;
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<AuditLog>>> GetAuditLogs()
    {
        var logs = await _context.AuditLogs
            .AsNoTracking()
            .Where(log => log.TargetEntity == "Student"
                || log.TargetEntity == "Course"
                || log.TargetEntity == "Enrollment"
                || log.TargetEntity == "UserAccess")
            .OrderByDescending(log => log.TimestampUtc)
            .ToListAsync();

        return Ok(logs);
    }
}
