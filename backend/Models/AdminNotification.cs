using System.ComponentModel.DataAnnotations;

namespace StudentManagementAPI.Models;

public class AdminNotification
{
    [Key]
    public int Id { get; set; }

    [Required]
    [MaxLength(200)]
    public string Title { get; set; } = string.Empty;

    [Required]
    [MaxLength(1000)]
    public string Message { get; set; } = string.Empty;

    [Required]
    [MaxLength(150)]
    public string UserEmail { get; set; } = string.Empty;

    public int? TargetUserId { get; set; }

    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;

    public bool IsRead { get; set; }
}
