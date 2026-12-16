using System.ComponentModel.DataAnnotations;

namespace StudentManagementAPI.DTOs;

public class CreateStudentDto
{
    [Required(ErrorMessage = "Full name is required.")]
    [MaxLength(100)]
    public string FullName { get; set; } = string.Empty;

    [Required(ErrorMessage = "Email address is required.")]
    [EmailAddress(ErrorMessage = "Please enter a valid email address.")]
    [RegularExpression(@"^[^@\s]+@[^@\s]+\.[^@\s]{2,}$", ErrorMessage = "Email must include a valid domain (e.g., name@example.com).")]
    [MaxLength(150)]
    public string Email { get; set; } = string.Empty;

    public List<int>? CourseIds { get; set; }
}