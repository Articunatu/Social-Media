using MediatR;
using Microsoft.AspNetCore.Mvc;
using SM.Application.Messaging.CreateConversation;
using SM.Application.Messaging.GetConversationMessages;
using SM.Application.Messaging.GetConversations;
using SM.Application.Messaging.MarkConversationRead;
using SM.Application.Messaging.SendMessage;
using SM.WebApi.Extensions;

namespace SM.WebApi.Endpoints;

public static class MessagingEndpoints
{
    public static RouteGroupBuilder MapMessagingEndpoints(this IEndpointRouteBuilder routes)
    {
        var group = routes.MapGroup("/api/messages/");

        group.MapGet("conversations", GetConversations).RequireAuthorization();
        group.MapGet("conversations/{conversationId:guid}/messages", GetConversationMessages).RequireAuthorization();
        group.MapPost("conversations", CreateConversation).RequireAuthorization();
        group.MapPut("conversations/{conversationId:guid}/read-through/{messageId:guid}", MarkConversationRead)
            .RequireAuthorization();
        group.MapPost("send", SendMessage).RequireAuthorization();

        return group;
    }

    public static async Task<IResult> CreateConversation(
        [FromBody] CreateConversationRequest request,
        ISender sender,
        HttpContext httpContext,
        CancellationToken cancellationToken)
    {
        var creatorId = httpContext.GetLoggedInUserId();
        if (creatorId == Guid.Empty)
            return TypedResults.Unauthorized();

        var result = await sender.Send(new CreateConversationCommand(creatorId, request.ParticipantIds),
            cancellationToken);
        return result.ToActionResult();
    }

    public static async Task<IResult> GetConversations(
        ISender sender, HttpContext httpContext, CancellationToken cancellationToken, int pageNumber = 0)
    {
        var userId = httpContext.GetLoggedInUserId();
        if (userId == Guid.Empty)
            return TypedResults.Unauthorized();

        var result = await sender.Send(new GetConversationsQuery(userId, pageNumber), cancellationToken);
        return result.ToActionResult();
    }

    public static async Task<IResult> GetConversationMessages(
        Guid conversationId, ISender sender, HttpContext httpContext,
        CancellationToken cancellationToken, int pageNumber = 0)
    {
        var userId = httpContext.GetLoggedInUserId();
        if (userId == Guid.Empty)
            return TypedResults.Unauthorized();

        var result = await sender.Send(new GetConversationMessagesQuery(conversationId, userId, pageNumber),
            cancellationToken);
        return result.ToActionResult();
    }

    public static async Task<IResult> MarkConversationRead(
        Guid conversationId, Guid messageId, ISender sender, HttpContext httpContext,
        CancellationToken cancellationToken)
    {
        var userId = httpContext.GetLoggedInUserId();
        if (userId == Guid.Empty)
            return TypedResults.Unauthorized();

        var result = await sender.Send(new MarkConversationReadCommand(conversationId, userId, messageId),
            cancellationToken);
        return result.ToActionResult(_ => TypedResults.NoContent());
    }

    public static async Task<IResult> SendMessage(
        [FromBody] SendMessageCommand command,
        ISender sender,
        HttpContext httpContext)
    {
        var authorId = httpContext.GetLoggedInUserId();
        if (authorId == Guid.Empty)
            return TypedResults.Unauthorized();

        var result = await sender.Send(command with { AuthorId = authorId });
        return result.ToActionResult();
    }
}
