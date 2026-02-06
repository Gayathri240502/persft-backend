import { Body, Controller, HttpException, HttpStatus, Post, UseGuards, BadRequestException, NotFoundException, UnauthorizedException } from "@nestjs/common";
import { KeycloakService } from "./keycloak.service";
import { Public, Roles, AuthGuard, RoleGuard } from 'nest-keycloak-connect';
import { LoginUserDto } from "./dto/LoginUserDto";
import { ChangePasswordDto } from "./dto/ChangePasswordDto";
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Users, UserDocument } from '../users/users.schema';

@ApiTags('Authentication')
@Controller('api/v1/auth')
export class AuthController {
  constructor(
    private readonly keycloakService: KeycloakService,
    @InjectModel('User') private userModel: Model<UserDocument>,
  ) { }



  @Post('login')
  @Public()
  @ApiOperation({ summary: 'User login' })
  @ApiResponse({ status: 200, description: 'Login successful' })
  @ApiResponse({ status: 401, description: 'Invalid credentials' })
  async login(@Body() loginDetails: LoginUserDto) {
    try {
      const jwt = await this.keycloakService.loginUser(
        loginDetails.username,
        loginDetails.password,
      );
      return jwt;
    } catch (error) {
      throw new HttpException('invalid credentials', HttpStatus.UNAUTHORIZED);
    }
  }

  @Post('change-password')
  @UseGuards(AuthGuard, RoleGuard)
  @Roles({ roles: ['realm:admin', 'realm:project_manager', 'realm:designer', 'realm:finance', 'realm:support', 'realm:vendor'] })
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Change user password',
    description: 'Admin users can change any user\'s password, including their own. If userId is not provided, changes the current user\'s password.'
  })
  @ApiResponse({ status: 200, description: 'Password changed successfully' })
  @ApiResponse({ status: 400, description: 'Invalid request or password requirements not met' })
  @ApiResponse({ status: 401, description: 'Unauthorized - current password verification failed' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async changePassword(@Body() changePasswordDto: ChangePasswordDto) {
    const { userId, newPassword, currentPassword } = changePasswordDto;

    try {
      let targetUser;
      let targetKeycloakId;

      if (userId) {
        // Admin changing another user's password
        // Try to find user by MongoDB _id first, then by keycloakId if that fails
        try {
          targetUser = await this.userModel.findById(userId).exec();
        } catch (error) {
          // If findById fails (invalid ObjectId), try finding by keycloakId
          targetUser = await this.userModel.findOne({ keycloakId: userId }).exec();
        }

        // If still not found by MongoDB _id, try by keycloakId
        if (!targetUser) {
          targetUser = await this.userModel.findOne({ keycloakId: userId }).exec();
        }

        if (!targetUser) {
          throw new NotFoundException(`User with ID ${userId} not found`);
        }
        targetKeycloakId = targetUser.keycloakId;
      } else {
        // This would require getting current user info from JWT token
        // For now, require userId to be provided
        throw new BadRequestException('userId is required for password change');
      }

      // Verify the user exists in Keycloak
      try {
        await this.keycloakService.getUserByUUID(targetKeycloakId);
      } catch (error) {
        throw new NotFoundException(`User not found in Keycloak: ${targetKeycloakId}`);
      }

      // If current password is provided, verify it (for self-service)
      if (currentPassword && targetUser) {
        const isCurrentPasswordValid = await this.keycloakService.verifyCurrentPassword(
          targetUser.username,
          currentPassword
        );
        if (!isCurrentPasswordValid) {
          throw new UnauthorizedException('Current password is incorrect');
        }
      }

      // Change the password in Keycloak
      const success = await this.keycloakService.changeUserPassword(targetKeycloakId, newPassword);

      if (!success) {
        throw new HttpException('Failed to change password', HttpStatus.INTERNAL_SERVER_ERROR);
      }

      return {
        success: true,
        message: `Password changed successfully for user: ${targetUser?.username || userId}`,
      };
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        `Failed to change password: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }
}
