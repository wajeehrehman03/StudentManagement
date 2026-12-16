using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace StudentManagementAPI.Migrations;

/// <inheritdoc />
public partial class _20261216093140_UpdateAdminNotificationsForUserAccess : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.RenameColumn(
            name: "ActorEmail",
            table: "AdminNotifications",
            newName: "UserEmail");

        migrationBuilder.AddColumn<int>(
            name: "TargetUserId",
            table: "AdminNotifications",
            type: "int",
            nullable: true);
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropColumn(
            name: "TargetUserId",
            table: "AdminNotifications");

        migrationBuilder.RenameColumn(
            name: "UserEmail",
            table: "AdminNotifications",
            newName: "ActorEmail");
    }
}
