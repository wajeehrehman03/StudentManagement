using StudentManagementAPI.Data;
using StudentManagementAPI.Models;

namespace StudentManagementAPI.Services;

public class NotificationService
{
    private readonly ApplicationDbContext _context;

    public NotificationService(ApplicationDbContext context)
    {
        _context = context;
    }

    public void AddUserCreatedNotification(AppUser user)
    {
        _context.AdminNotifications.Add(new AdminNotification
        {
            Title = "New User Registered — Access Needed",
            Message = $"{user.FullName} ({user.Email}) registered as {user.Role} and may need portal access.",
            UserEmail = user.Email,
            TargetUserId = user.Id,
            CreatedAtUtc = DateTime.UtcNow,
            IsRead = false
        });
    }
}
