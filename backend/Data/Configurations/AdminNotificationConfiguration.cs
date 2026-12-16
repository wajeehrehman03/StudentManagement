using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using StudentManagementAPI.Models;

namespace StudentManagementAPI.Data.Configurations;

public class AdminNotificationConfiguration : IEntityTypeConfiguration<AdminNotification>
{
    public void Configure(EntityTypeBuilder<AdminNotification> builder)
    {
        builder.ToTable("AdminNotifications");
        builder.HasKey(notification => notification.Id);
        builder.Property(notification => notification.Title)
            .IsRequired()
            .HasMaxLength(200);
        builder.Property(notification => notification.Message)
            .IsRequired()
            .HasMaxLength(1000);
        builder.Property(notification => notification.UserEmail)
            .IsRequired()
            .HasMaxLength(150);
        builder.Property(notification => notification.TargetUserId);
        builder.Property(notification => notification.CreatedAtUtc)
            .HasDefaultValueSql("GETUTCDATE()");
        builder.Property(notification => notification.IsRead)
            .HasDefaultValue(false);
        builder.HasIndex(notification => notification.CreatedAtUtc);
    }
}
