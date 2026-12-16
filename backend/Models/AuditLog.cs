using System.ComponentModel.DataAnnotations;

namespace StudentManagementAPI.Models;

public class AuditLog
{
    [Key]
    public int Id { get; set; }

    [Required]
    [MaxLength(150)]
    public string ActorEmail { get; set; } = string.Empty;

    [Required]
    [MaxLength(20)]
    public string ActorRole { get; set; } = string.Empty;

    [Required]
    [MaxLength(50)]
    public string Action { get; set; } = string.Empty;

    [Required]
    [MaxLength(100)]
    public string TargetEntity { get; set; } = string.Empty;

    [Required]
    [MaxLength(500)]
    public string Details { get; set; } = string.Empty;

    public DateTime TimestampUtc { get; set; } = DateTime.UtcNow;
}