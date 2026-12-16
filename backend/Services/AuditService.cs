using System.Security.Claims;
using StudentManagementAPI.Data;
using StudentManagementAPI.Models;

namespace StudentManagementAPI.Services;

public class AuditService
{
    private readonly ApplicationDbContext _context;

    public AuditService(ApplicationDbContext context)
    {
        _context = context;
    }

    public async Task LogAsync(ClaimsPrincipal user, string action, string targetEntity, string details)
    {
        if (targetEntity is not ("Student" or "Course" or "Enrollment"))
        {
            throw new ArgumentOutOfRangeException(nameof(targetEntity), targetEntity, "Academic audit logs are restricted to Student, Course, and Enrollment entities.");
        }

        var actorEmail = user.FindFirstValue(ClaimTypes.Email) ?? "System";
        var actorRole = user.FindFirstValue(ClaimTypes.Role) ?? "System";

        var log = new AuditLog
        {
            ActorEmail = actorEmail,
            ActorRole = actorRole,
            Action = action,
            TargetEntity = targetEntity,
            Details = details.Length > 500 ? details[..500] : details,
            TimestampUtc = DateTime.UtcNow
        };

        _context.AuditLogs.Add(log);
        await _context.SaveChangesAsync();
    }

    public void AddAccessLog(string actorEmail, string action, string details)
    {
        if (action is not ("ACCESS_GRANTED" or "ACCESS_REVOKED"))
        {
            throw new ArgumentOutOfRangeException(nameof(action), action, "User access audit actions must be ACCESS_GRANTED or ACCESS_REVOKED.");
        }

        _context.AuditLogs.Add(new AuditLog
        {
            ActorEmail = actorEmail,
            ActorRole = "SuperAdmin",
            Action = action,
            TargetEntity = "UserAccess",
            Details = details.Length > 500 ? details[..500] : details,
            TimestampUtc = DateTime.UtcNow
        });
    }
}