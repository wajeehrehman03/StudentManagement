using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using StudentManagementAPI.Data;

namespace StudentManagementAPI.Controllers;

[Route("api/[controller]")]
[ApiController]
[Authorize(Roles = "SuperAdmin")]
public class NotificationsController : ControllerBase
{
    private readonly ApplicationDbContext _context;

    public NotificationsController(ApplicationDbContext context)
    {
        _context = context;
    }

    [HttpGet]
    public async Task<IActionResult> GetNotifications()
    {
        var items = await _context.AdminNotifications
            .AsNoTracking()
            .OrderByDescending(notification => notification.CreatedAtUtc)
            .ToListAsync();
        var unreadCount = await _context.AdminNotifications
            .CountAsync(notification => !notification.IsRead);

        return Ok(new { items, unreadCount });
    }

    [HttpPatch("{id:int}/read")]
    public async Task<IActionResult> MarkAsRead(int id)
    {
        var notification = await _context.AdminNotifications.FindAsync(id);
        if (notification is null)
        {
            return NotFound(new { message = $"Notification with ID {id} not found." });
        }

        notification.IsRead = true;
        await _context.SaveChangesAsync();

        return Ok(new { message = "Notification marked as read." });
    }

    [HttpPatch("read-all")]
    public async Task<IActionResult> MarkAllAsRead()
    {
        var unreadNotifications = await _context.AdminNotifications
            .Where(notification => !notification.IsRead)
            .ToListAsync();

        foreach (var notification in unreadNotifications)
        {
            notification.IsRead = true;
        }

        await _context.SaveChangesAsync();

        return Ok(new { updatedCount = unreadNotifications.Count });
    }
}
