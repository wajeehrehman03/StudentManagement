using System.ComponentModel.DataAnnotations;

namespace StudentManagementAPI.Models;

public class Enrollment
{
    [Key]
    public int Id { get; set; }

    [Required]
    public int StudentId { get; set; }
    public Student Student { get; set; } = null!;

    [Required]
    public int CourseId { get; set; }
    public Course Course { get; set; } = null!;

    [Required]
    [MaxLength(20)]
    public string Status { get; set; } = "Enrolled"; // "Enrolled", "Completed", or "Dropped"

    [MaxLength(5)]
    public string? Grade { get; set; } // e.g., "A", "B+", nullable

    public DateTime EnrolledAtUtc { get; set; } = DateTime.UtcNow;
}