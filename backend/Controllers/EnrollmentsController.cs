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
public class EnrollmentsController : ControllerBase
{
    private readonly ApplicationDbContext _context;
    private readonly AuditService _auditService;

    public EnrollmentsController(ApplicationDbContext context, AuditService auditService)
    {
        _context = context;
        _auditService = auditService;
    }

    [HttpPost]
    public async Task<ActionResult<StudentEnrollmentDto>> EnrollStudent(CreateEnrollmentDto dto)
    {
        var student = await _context.Students.FindAsync(dto.StudentId);
        if (student is null)
        {
            return NotFound(new { message = $"Student with ID {dto.StudentId} not found." });
        }

        var course = await _context.Courses
            .Include(c => c.Enrollments)
            .FirstOrDefaultAsync(c => c.Id == dto.CourseId);

        if (course is null)
        {
            return NotFound(new { message = $"Course with ID {dto.CourseId} not found." });
        }

        if (course.Enrollments.Any(e => e.StudentId == dto.StudentId))
        {
            return BadRequest(new { message = $"{student.FullName} is already registered in {course.Code}." });
        }

        var activeCount = course.Enrollments.Count(e => e.Status == "Enrolled");
        if (activeCount >= course.Capacity)
        {
            return BadRequest(new { message = $"Course {course.Code} has reached its maximum capacity ({course.Capacity})." });
        }

        var enrollment = new Enrollment
        {
            StudentId = student.Id,
            CourseId = course.Id,
            Status = "Enrolled",
            EnrolledAtUtc = DateTime.UtcNow
        };

        _context.Enrollments.Add(enrollment);
        await _context.SaveChangesAsync();

        await _auditService.LogAsync(
            User,
            "ENROLLMENT_CREATED",
            "Enrollment",
            $"Enrolled {student.FullName} ({student.Email}) into {course.Code}."
        );

        return Ok(new StudentEnrollmentDto
        {
            Id = enrollment.Id,
            CourseId = course.Id,
            CourseCode = course.Code,
            CourseTitle = course.Title,
            Instructor = course.Instructor,
            Status = enrollment.Status,
            Grade = enrollment.Grade,
            EnrolledAtUtc = enrollment.EnrolledAtUtc
        });
    }

    [HttpPut("{id}")]
    public async Task<ActionResult<StudentEnrollmentDto>> UpdateEnrollment(int id, UpdateEnrollmentDto dto)
    {
        var enrollment = await _context.Enrollments
            .Include(e => e.Student)
            .Include(e => e.Course)
            .ThenInclude(c => c.Enrollments)
            .FirstOrDefaultAsync(e => e.Id == id);

        if (enrollment is null)
        {
            return NotFound(new { message = $"Enrollment with ID {id} not found." });
        }

        // If re-enrolling a previously Dropped/Completed student, enforce seat capacity
        if (enrollment.Status != "Enrolled" && dto.Status == "Enrolled")
        {
            var activeCount = enrollment.Course.Enrollments.Count(e => e.Status == "Enrolled");
            if (activeCount >= enrollment.Course.Capacity)
            {
                return BadRequest(new { message = $"Cannot re-enroll: {enrollment.Course.Code} is at full capacity ({enrollment.Course.Capacity})." });
            }
        }

        enrollment.Status = dto.Status;
        enrollment.Grade = string.IsNullOrWhiteSpace(dto.Grade) ? null : dto.Grade.Trim().ToUpperInvariant();

        await _context.SaveChangesAsync();

        await _auditService.LogAsync(
            User,
            "ENROLLMENT_UPDATED",
            "Enrollment",
            $"Updated {enrollment.Student.FullName} in {enrollment.Course.Code}: Status={enrollment.Status}, Grade={enrollment.Grade ?? "N/A"}."
        );

        return Ok(new StudentEnrollmentDto
        {
            Id = enrollment.Id,
            CourseId = enrollment.CourseId,
            CourseCode = enrollment.Course.Code,
            CourseTitle = enrollment.Course.Title,
            Instructor = enrollment.Course.Instructor,
            Status = enrollment.Status,
            Grade = enrollment.Grade,
            EnrolledAtUtc = enrollment.EnrolledAtUtc
        });
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> RemoveEnrollment(int id)
    {
        var enrollment = await _context.Enrollments
            .Include(e => e.Student)
            .Include(e => e.Course)
            .FirstOrDefaultAsync(e => e.Id == id);

        if (enrollment is null)
        {
            return NotFound(new { message = $"Enrollment with ID {id} not found." });
        }

        var detail = $"Removed {enrollment.Student.FullName} from {enrollment.Course.Code}.";
        _context.Enrollments.Remove(enrollment);
        await _context.SaveChangesAsync();

        await _auditService.LogAsync(User, "ENROLLMENT_DELETED", "Enrollment", detail);

        return Ok(new { message = "Enrollment removed successfully." });
    }
}