using System.ComponentModel.DataAnnotations;

namespace StudentManagementAPI.DTOs;

public class CourseDto
{
    public int Id { get; set; }
    public string Code { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string Instructor { get; set; } = string.Empty;
    public int Capacity { get; set; }
    public int EnrolledCount { get; set; }
}

public class CreateCourseDto
{
    [Required(ErrorMessage = "Course code is required.")]
    [MaxLength(20)]
    public string Code { get; set; } = string.Empty;

    [Required(ErrorMessage = "Course title is required.")]
    [MaxLength(150)]
    public string Title { get; set; } = string.Empty;

    [Required(ErrorMessage = "Instructor name is required.")]
    [MaxLength(100)]
    public string Instructor { get; set; } = string.Empty;

    [Range(1, 500, ErrorMessage = "Capacity must be between 1 and 500.")]
    public int Capacity { get; set; } = 30;
}

public class UpdateCourseDto : CreateCourseDto
{
}

public class StudentEnrollmentDto
{
    public int Id { get; set; }
    public int CourseId { get; set; }
    public string CourseCode { get; set; } = string.Empty;
    public string CourseTitle { get; set; } = string.Empty;
    public string Instructor { get; set; } = string.Empty;
    public string Status { get; set; } = "Enrolled";
    public string? Grade { get; set; }
    public DateTime EnrolledAtUtc { get; set; }
}

public class StudentResponseDto
{
    public int Id { get; set; }
    public string FullName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public DateTime EnrollmentDate { get; set; }
    public List<StudentEnrollmentDto> Enrollments { get; set; } = new();
}

public class CreateEnrollmentDto
{
    [Required]
    public int StudentId { get; set; }

    [Required]
    public int CourseId { get; set; }
}

public class UpdateEnrollmentDto
{
    [Required]
    [RegularExpression("^(Enrolled|Completed|Dropped)$", ErrorMessage = "Status must be 'Enrolled', 'Completed', or 'Dropped'.")]
    public string Status { get; set; } = "Enrolled";

    [MaxLength(5)]
    public string? Grade { get; set; }
}