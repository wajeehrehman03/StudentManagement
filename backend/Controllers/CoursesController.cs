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
public class CoursesController : ControllerBase
{
    private readonly ApplicationDbContext _context;
    private readonly AuditService _auditService;

    public CoursesController(ApplicationDbContext context, AuditService auditService)
    {
        _context = context;
        _auditService = auditService;
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<CourseDto>>> GetCourses()
    {
        var courses = await _context.Courses
            .AsNoTracking()
            .OrderBy(c => c.Code)
            .Select(c => new CourseDto
            {
                Id = c.Id,
                Code = c.Code,
                Title = c.Title,
                Instructor = c.Instructor,
                Capacity = c.Capacity,
                EnrolledCount = c.Enrollments.Count(e => e.Status == "Enrolled")
            })
            .ToListAsync();

        return Ok(courses);
    }

    [HttpPost]
    public async Task<ActionResult<CourseDto>> CreateCourse(CreateCourseDto dto)
    {
        var normalizedCode = dto.Code.Trim().ToUpperInvariant();
        if (await _context.Courses.AnyAsync(c => c.Code == normalizedCode))
        {
            return BadRequest(new { message = $"Course code '{normalizedCode}' already exists." });
        }

        var course = new Course
        {
            Code = normalizedCode,
            Title = dto.Title.Trim(),
            Instructor = dto.Instructor.Trim(),
            Capacity = dto.Capacity
        };

        _context.Courses.Add(course);
        await _context.SaveChangesAsync();

        await _auditService.LogAsync(
            User,
            "COURSE_CREATED",
            "Course",
            $"Created course {course.Code} - {course.Title} (Capacity: {course.Capacity})."
        );

        return Ok(new CourseDto
        {
            Id = course.Id,
            Code = course.Code,
            Title = course.Title,
            Instructor = course.Instructor,
            Capacity = course.Capacity,
            EnrolledCount = 0
        });
    }

    [HttpPut("{id}")]
    public async Task<ActionResult<CourseDto>> UpdateCourse(int id, UpdateCourseDto dto)
    {
        var course = await _context.Courses
            .Include(c => c.Enrollments)
            .FirstOrDefaultAsync(c => c.Id == id);

        if (course is null)
        {
            return NotFound(new { message = $"Course with ID {id} not found." });
        }

        var normalizedCode = dto.Code.Trim().ToUpperInvariant();
        if (await _context.Courses.AnyAsync(c => c.Id != id && c.Code == normalizedCode))
        {
            return BadRequest(new { message = $"Another course already uses code '{normalizedCode}'." });
        }

        var activeEnrolled = course.Enrollments.Count(e => e.Status == "Enrolled");
        if (dto.Capacity < activeEnrolled)
        {
            return BadRequest(new { message = $"Capacity cannot be less than current active enrollments ({activeEnrolled})." });
        }

        course.Code = normalizedCode;
        course.Title = dto.Title.Trim();
        course.Instructor = dto.Instructor.Trim();
        course.Capacity = dto.Capacity;

        await _context.SaveChangesAsync();

        await _auditService.LogAsync(
            User,
            "COURSE_UPDATED",
            "Course",
            $"Updated course {course.Code} - {course.Title} (Capacity: {course.Capacity})."
        );

        return Ok(new CourseDto
        {
            Id = course.Id,
            Code = course.Code,
            Title = course.Title,
            Instructor = course.Instructor,
            Capacity = course.Capacity,
            EnrolledCount = activeEnrolled
        });
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteCourse(int id)
    {
        var course = await _context.Courses.FindAsync(id);
        if (course is null)
        {
            return NotFound(new { message = $"Course with ID {id} not found." });
        }

        var label = $"{course.Code} - {course.Title}";
        _context.Courses.Remove(course);
        await _context.SaveChangesAsync();

        await _auditService.LogAsync(
            User,
            "COURSE_DELETED",
            "Course",
            $"Deleted course {label} (ID: {id})."
        );

        return Ok(new { message = $"Course '{label}' deleted successfully." });
    }
}