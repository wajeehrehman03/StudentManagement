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
[Authorize(Roles = "Admin,SuperAdmin")]
public class StudentsController : ControllerBase
{
    private readonly ApplicationDbContext _context;
    private readonly AuditService _auditService;

    public StudentsController(ApplicationDbContext context, AuditService auditService)
    {
        _context = context;
        _auditService = auditService;
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<StudentResponseDto>>> GetStudents()
    {
        var students = await _context.Students
            .AsNoTracking()
            .Include(s => s.Enrollments)
            .ThenInclude(e => e.Course)
            .OrderByDescending(s => s.Id)
            .Select(s => new StudentResponseDto
            {
                Id = s.Id,
                FullName = s.FullName,
                Email = s.Email,
                EnrollmentDate = s.EnrollmentDate,
                Enrollments = s.Enrollments.Select(e => new StudentEnrollmentDto
                {
                    Id = e.Id,
                    CourseId = e.CourseId,
                    CourseCode = e.Course.Code,
                    CourseTitle = e.Course.Title,
                    Instructor = e.Course.Instructor,
                    Status = e.Status,
                    Grade = e.Grade,
                    EnrolledAtUtc = e.EnrolledAtUtc
                }).ToList()
            })
            .ToListAsync();

        return Ok(students);
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<StudentResponseDto>> GetStudent(int id)
    {
        var student = await _context.Students
            .AsNoTracking()
            .Include(s => s.Enrollments)
            .ThenInclude(e => e.Course)
            .FirstOrDefaultAsync(s => s.Id == id);

        if (student is null)
        {
            return NotFound(new { message = $"Student with ID {id} not found." });
        }

        return Ok(MapToResponseDto(student));
    }

    [HttpPost]
    public async Task<ActionResult<StudentResponseDto>> CreateStudent(CreateStudentDto dto)
    {
        var normalizedEmail = dto.Email.Trim().ToLower();
        if (await _context.Students.AnyAsync(s => s.Email.ToLower() == normalizedEmail))
        {
            return BadRequest(new { message = "A student with this email is already enrolled." });
        }

        var student = new Student
        {
            FullName = dto.FullName.Trim(),
            Email = normalizedEmail,
            EnrollmentDate = DateTime.UtcNow
        };

        if (dto.CourseIds is { Count: > 0 })
        {
            var distinctIds = dto.CourseIds.Distinct().ToList();
            var courses = await _context.Courses
                .Include(c => c.Enrollments)
                .Where(c => distinctIds.Contains(c.Id))
                .ToListAsync();

            foreach (var course in courses)
            {
                var activeCount = course.Enrollments.Count(e => e.Status == "Enrolled");
                if (activeCount >= course.Capacity)
                {
                    return BadRequest(new { message = $"Course {course.Code} is at full capacity ({course.Capacity})." });
                }

                student.Enrollments.Add(new Enrollment
                {
                    CourseId = course.Id,
                    Course = course,
                    Status = "Enrolled",
                    EnrolledAtUtc = DateTime.UtcNow
                });
            }
        }

        _context.Students.Add(student);
        await _context.SaveChangesAsync();

        await _auditService.LogAsync(
            User,
            "STUDENT_CREATED",
            "Student",
            $"Created student {student.FullName} ({student.Email}) with {student.Enrollments.Count} course(s)."
        );

        return CreatedAtAction(nameof(GetStudent), new { id = student.Id }, MapToResponseDto(student));
    }

    [HttpPut("{id}")]
    public async Task<ActionResult<StudentResponseDto>> UpdateStudent(int id, UpdateStudentDto dto)
    {
        var existingStudent = await _context.Students
            .Include(s => s.Enrollments)
            .ThenInclude(e => e.Course)
            .FirstOrDefaultAsync(s => s.Id == id);

        if (existingStudent is null)
        {
            return NotFound(new { message = $"Student with ID {id} not found." });
        }

        var normalizedEmail = dto.Email.Trim().ToLower();
        if (await _context.Students.AnyAsync(s => s.Id != id && s.Email.ToLower() == normalizedEmail))
        {
            return BadRequest(new { message = "Another student is already using this email address." });
        }

        existingStudent.FullName = dto.FullName.Trim();
        existingStudent.Email = normalizedEmail;

        await _context.SaveChangesAsync();

        await _auditService.LogAsync(
            User,
            "STUDENT_UPDATED",
            "Student",
            $"Updated student ID {id}: {existingStudent.FullName} ({existingStudent.Email})."
        );

        return Ok(MapToResponseDto(existingStudent));
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteStudent(int id)
    {
        var student = await _context.Students.FindAsync(id);
        if (student is null)
        {
            return NotFound(new { message = $"Student with ID {id} not found." });
        }

        var info = $"{student.FullName} ({student.Email})";
        _context.Students.Remove(student);
        await _context.SaveChangesAsync();

        await _auditService.LogAsync(
            User,
            "STUDENT_DELETED",
            "Student",
            $"Deleted student {info} (ID: {id})."
        );

        return Ok(new { message = $"Student with ID {id} deleted successfully." });
    }

    private static StudentResponseDto MapToResponseDto(Student student) => new()
    {
        Id = student.Id,
        FullName = student.FullName,
        Email = student.Email,
        EnrollmentDate = student.EnrollmentDate,
        Enrollments = student.Enrollments.Select(e => new StudentEnrollmentDto
        {
            Id = e.Id,
            CourseId = e.CourseId,
            CourseCode = e.Course?.Code ?? string.Empty,
            CourseTitle = e.Course?.Title ?? string.Empty,
            Instructor = e.Course?.Instructor ?? string.Empty,
            Status = e.Status,
            Grade = e.Grade,
            EnrolledAtUtc = e.EnrolledAtUtc
        }).ToList()
    };
}