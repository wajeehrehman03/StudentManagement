using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using StudentManagementAPI.Data;
using StudentManagementAPI.DTOs;
using StudentManagementAPI.Models;
using StudentManagementAPI.Services;

namespace StudentManagementAPI.Controllers;

[Route("api/[controller]")]
[ApiController]
[Authorize(Roles = "SuperAdmin")]
public class UsersController : ControllerBase
{
    private readonly ApplicationDbContext _context;
    private readonly NotificationService _notificationService;
    private readonly AuditService _auditService;

    public UsersController(
        ApplicationDbContext context,
        NotificationService notificationService,
        AuditService auditService)
    {
        _context = context;
        _notificationService = notificationService;
        _auditService = auditService;
    }

    [HttpPost]
    public async Task<ActionResult<UserSummaryDto>> CreateUser(CreateUserBySuperAdminDto dto)
    {
        var normalizedEmail = dto.Email.Trim().ToLower();
        if (await _context.Users.AnyAsync(u => u.Email.ToLower() == normalizedEmail))
        {
            return BadRequest(new { message = "An account with this email already exists." });
        }

        var user = new AppUser
        {
            FullName = dto.FullName.Trim(),
            Email = normalizedEmail,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(dto.Password),
            Role = dto.Role
        };

        var actorEmail = User.FindFirstValue(ClaimTypes.Email) ?? string.Empty;
        await using var transaction = await _context.Database.BeginTransactionAsync();
        _context.Users.Add(user);
        await _context.SaveChangesAsync();

        _notificationService.AddUserCreatedNotification(user);
        if (GetAccessLevel(user.Role) > 0)
        {
            _auditService.AddAccessLog(
                actorEmail,
                "ACCESS_GRANTED",
                $"SuperAdmin {actorEmail} granted {user.Role} access to {user.FullName} ({user.Email}) (previous role: none)."
            );
        }

        await _context.SaveChangesAsync();
        await transaction.CommitAsync();

        return Ok(new UserSummaryDto
        {
            Id = user.Id,
            FullName = user.FullName,
            Email = user.Email,
            Role = user.Role
        });
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<UserSummaryDto>>> GetAllUsers()
    {
        var users = await _context.Users
            .AsNoTracking()
            .OrderBy(u => u.Id)
            .Select(u => new UserSummaryDto
            {
                Id = u.Id,
                FullName = u.FullName,
                Email = u.Email,
                Role = u.Role
            })
            .ToListAsync();

        return Ok(users);
    }

    [HttpPut("{id}/role")]
    [HttpPatch("{id}/role")]
    public async Task<ActionResult<UserSummaryDto>> UpdateUserRole(int id, UpdateUserRoleDto dto)
    {
        var currentUserIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (int.TryParse(currentUserIdClaim, out var currentUserId) && currentUserId == id)
        {
            return BadRequest(new { message = "You cannot modify your own role." });
        }

        var targetUser = await _context.Users.FindAsync(id);
        if (targetUser is null)
        {
            return NotFound(new { message = $"User with ID {id} not found." });
        }

        if (targetUser.Role == "SuperAdmin" && dto.Role != "SuperAdmin")
        {
            var superAdminCount = await _context.Users.CountAsync(u => u.Role == "SuperAdmin");
            if (superAdminCount <= 1)
            {
                return BadRequest(new { message = "At least one SuperAdmin must remain in the system." });
            }
        }

        var previousRole = targetUser.Role;
        var actorEmail = User.FindFirstValue(ClaimTypes.Email) ?? string.Empty;
        var previousAccessLevel = GetAccessLevel(previousRole);
        var newAccessLevel = GetAccessLevel(dto.Role);

        targetUser.Role = dto.Role;
        if (newAccessLevel > previousAccessLevel)
        {
            _auditService.AddAccessLog(
                actorEmail,
                "ACCESS_GRANTED",
                $"SuperAdmin {actorEmail} granted {dto.Role} access to {targetUser.FullName} ({targetUser.Email}) (previous role: {previousRole})."
            );
        }
        else if (newAccessLevel < previousAccessLevel)
        {
            _auditService.AddAccessLog(
                actorEmail,
                "ACCESS_REVOKED",
                $"SuperAdmin {actorEmail} revoked {previousRole} access from {targetUser.FullName} ({targetUser.Email}) (new role: {dto.Role})."
            );
        }

        await _context.SaveChangesAsync();

        return Ok(new UserSummaryDto
        {
            Id = targetUser.Id,
            FullName = targetUser.FullName,
            Email = targetUser.Email,
            Role = targetUser.Role
        });
    }

    private static int GetAccessLevel(string role) => role switch
    {
        "Viewer" => 0,
        "Admin" => 1,
        "SuperAdmin" => 2,
        _ => throw new ArgumentOutOfRangeException(nameof(role), role, "Unknown user role.")
    };

    [HttpGet("audit-logs")]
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