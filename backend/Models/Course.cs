using System.ComponentModel.DataAnnotations;

namespace StudentManagementAPI.Models;

public class Course
{
    [Key]
    public int Id { get; set; }

    [Required]
    [MaxLength(20)]
    public string Code { get; set; } = string.Empty; // Stored normalized uppercase, e.g., "CS-101"

    [Required]
    [MaxLength(150)]
    public string Title { get; set; } = string.Empty;

    [Required]
    [MaxLength(100)]
    public string Instructor { get; set; } = string.Empty;

    [Range(1, 500)]
    public int Capacity { get; set; } = 30;

    public ICollection<Enrollment> Enrollments { get; set; } = new List<Enrollment>();
}