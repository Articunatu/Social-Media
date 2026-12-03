using System.Net;
using System.Net.Http.Json;
using Microsoft.EntityFrameworkCore;
using SM.Application.IntegrationTests.IntegrationAbstractions;
using SM.Application.Users.DeleteAccount;
using SM.Domain.Users;

namespace SM.Application.IntegrationTests.Users.DeleteAccount;

public class DeleteAccountTests(IntegrationTestFixture fixture) : BaseIntegrationTest(fixture)
{
    [Fact]
    public async Task Delete_ShouldUseTheAuthenticatedAccountId()
    {
        var currentUser = User.Create(new UserDto("current", "Current", "User", "current@example.com"));
        var otherUser = User.Create(new UserDto("other", "Other", "User", "other@example.com"));
        await Users.AddAsync(currentUser, otherUser);
        using var client = CreateApiClient(currentUser);
        using var request = new HttpRequestMessage(HttpMethod.Delete, "/api/users/delete")
        {
            Content = JsonContent.Create(new DeleteAccountCommand(otherUser.Id))
        };

        using var response = await client.SendAsync(request);

        response.StatusCode.Should().Be(HttpStatusCode.OK);
        (await IdentityDbContext.Users.AnyAsync(user => user.Id == currentUser.Id)).Should().BeFalse();
        (await IdentityDbContext.Users.AnyAsync(user => user.Id == otherUser.Id)).Should().BeTrue();
    }

    [Fact]
    public async Task Handle_UserExists_ShouldDeleteUser()
    {
        var user = User.Create(new UserDto("bkc_nr1", "Heinrich", "Lunge", "lunge@bkc.de"));
        await Users.AddAsync(user);

        var result = await Sender.Send(new DeleteAccountCommand(user.Id));

        using (new AssertionScope())
        {
            result.IsSuccess.Should().BeTrue();

            var exists = await IdentityDbContext.Users.AnyAsync(u => u.Id == user.Id);
            exists.Should().BeFalse();
        }
    }

    [Fact]
    public async Task Handle_UserDoesNotExist_ShouldReturnFailure()
    {
        var result = await Sender.Send(new DeleteAccountCommand(Guid.NewGuid()));

        using (new AssertionScope())
        {
            result.IsSuccess.Should().BeFalse();
            result.Error.Should().Be(UserErrors.NotFound);
        }
    }
}
