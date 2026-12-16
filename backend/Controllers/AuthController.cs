using System.Security.Claims;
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
public class AuthController : ControllerBase
{
    private const int MaxFailedAttempts = 5;
    private const int LockoutMinutes = 15;

    private readonly ApplicationDbContext _context;
    private readonly TokenService _tokenService;
    private readonly NotificationService _notificationService;

    public AuthController(
        ApplicationDbContext context,
        TokenService tokenService,
        NotificationService notificationService)
    {
        _context = context;
        _tokenService = tokenService;
        _notificationService = notificationService;
    }

    // POST: api/auth/register
    [HttpPost("register")]
    public async Task<ActionResult<AuthResponseDto>> Register(RegisterDto dto)
    {
        var normalizedEmail = dto.Email.Trim().ToLower();

        if (await _context.Users.AnyAsync(u => u.Email.ToLower() == normalizedEmail))
        {
            return BadRequest(new { message = "An account with this email already exists." });
        }

        var user = new AppUser
        {
            FullName = dto.FullName.Trim(),
            Email = normalizedEmail,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(dto.Password),
            Role = "Viewer"
        };

        await using var transaction = await _context.Database.BeginTransactionAsync();
        _context.Users.Add(user);
        await _context.SaveChangesAsync();

        _notificationService.AddUserCreatedNotification(user);
        await _context.SaveChangesAsync();
        await transaction.CommitAsync();

        return Ok(new AuthResponseDto
        {
            Token = _tokenService.CreateToken(user),
            FullName = user.FullName,
            Email = user.Email,
            Role = user.Role
        });
    }

    [Authorize]
    [HttpPut("change-password")]
    public async Task<IActionResult> ChangePassword(ChangePasswordDto dto)
    {
        var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!int.TryParse(userIdClaim, out var userId))
        {
            return Unauthorized();
        }

        var user = await _context.Users.FindAsync(userId);
        if (user is null)
        {
            return Unauthorized();
        }

        if (!BCrypt.Net.BCrypt.Verify(dto.CurrentPassword, user.PasswordHash))
        {
            return BadRequest(new { message = "Your current password is incorrect." });
        }

        if (dto.CurrentPassword == dto.NewPassword)
        {
            return BadRequest(new { message = "New password must be different from your current password." });
        }

        user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(dto.NewPassword);
        await _context.SaveChangesAsync();

        return Ok(new { message = "Password updated successfully." });
    }

    [HttpPost("login")]
    public async Task<ActionResult<AuthResponseDto>> Login(LoginDto dto)
    {
        var normalizedEmail = dto.Email.Trim().ToLower();
        var user = await _context.Users.FirstOrDefaultAsync(u => u.Email.ToLower() == normalizedEmail);

        if (user is null)
        {
            return Unauthorized(new { message = "Invalid email or password." });
        }

        // Check if account is currently locked out
        if (user.LockoutEndUtc.HasValue && user.LockoutEndUtc.Value > DateTime.UtcNow)
        {
            var remainingMinutes = Math.Max(1, (int)Math.Ceiling((user.LockoutEndUtc.Value - DateTime.UtcNow).TotalMinutes));
            return StatusCode(StatusCodes.Status423Locked, new
            {
                message = $"Account locked due to multiple failed login attempts. Try again in {remainingMinutes} minute(s)."
            });
        }

        // Clear expired lockout automatically if timer passed
        if (user.LockoutEndUtc.HasValue && user.LockoutEndUtc.Value <= DateTime.UtcNow)
        {
            user.LockoutEndUtc = null;
            user.FailedLoginAttempts = 0;
        }

        if (!BCrypt.Net.BCrypt.Verify(dto.Password, user.PasswordHash))
        {
            user.FailedLoginAttempts += 1;

            if (user.FailedLoginAttempts >= MaxFailedAttempts)
            {
                user.LockoutEndUtc = DateTime.UtcNow.AddMinutes(LockoutMinutes);
                await _context.SaveChangesAsync();

                return StatusCode(StatusCodes.Status423Locked, new
                {
                    message = $"Account locked for {LockoutMinutes} minutes after {MaxFailedAttempts} failed login attempts."
                });
            }

            await _context.SaveChangesAsync();
            var remaining = MaxFailedAttempts - user.FailedLoginAttempts;
            return Unauthorized(new
            {
                message = $"Invalid email or password. {remaining} attempt(s) remaining before 15-minute lockout."
            });
        }

        // Reset counters on successful sign-in
        if (user.FailedLoginAttempts > 0 || user.LockoutEndUtc.HasValue)
        {
            user.FailedLoginAttempts = 0;
            user.LockoutEndUtc = null;
            await _context.SaveChangesAsync();
        }

        return Ok(new AuthResponseDto
        {
            Token = _tokenService.CreateToken(user),
            FullName = user.FullName,
            Email = user.Email,
            Role = user.Role
        });
    }
}