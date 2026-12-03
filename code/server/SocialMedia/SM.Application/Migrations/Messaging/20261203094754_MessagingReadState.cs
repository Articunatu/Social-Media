using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace SM.Application.Migrations.Messaging
{
    /// <inheritdoc />
    public partial class MessagingReadState : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<Guid>(
                name: "LastReadMessageId",
                table: "ConversationParticipants",
                type: "uniqueidentifier",
                nullable: true);

            migrationBuilder.AddColumn<DateTimeOffset>(
                name: "LastReadMessageTimeStamp",
                table: "ConversationParticipants",
                type: "datetimeoffset",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "LastReadMessageId",
                table: "ConversationParticipants");

            migrationBuilder.DropColumn(
                name: "LastReadMessageTimeStamp",
                table: "ConversationParticipants");
        }
    }
}
