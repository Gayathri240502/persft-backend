import { Body, Controller, Delete, Get, HttpStatus, Param, Patch, Post, Put, Query } from "@nestjs/common";
import { UsersService } from "./users.service";
import { CreateUserDto } from "./dto/create-user.dto";
import { UpdateUserDto } from "./dto/update-user.dto";
import { Public, Roles } from 'nest-keycloak-connect';
import {
    ApiBearerAuth,
    ApiBody,
    ApiOperation,
    ApiParam,
    ApiQuery,
    ApiResponse,
    ApiTags,
} from '@nestjs/swagger';

@Controller("/api/v1/users")
@ApiTags('users')
@ApiBearerAuth('access-token')
@Roles({ roles: ["realm:admin", "realm:support"] })
export class UsersController {
    constructor(private readonly usersService: UsersService) { }

    /**
     * Create a new user
     * @param createUserDto User creation data
     * @returns The created user
     */
    @Post()
    @Roles({ roles: ["realm:admin"] })
    @ApiOperation({ summary: 'Create a new user' })
    @ApiBody({ type: CreateUserDto, description: 'User data' })
    @ApiResponse({ status: 201, description: 'The user has been successfully created' })
    @ApiResponse({ status: 400, description: 'Invalid input, validation failed' })
    @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
    @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
    async createUser(@Body() createUserDto: CreateUserDto) {
        return this.usersService.createUser(createUserDto);
    }

    /**
     * Get all users with pagination and search capabilities
     * @param page Page number (1-based)
     * @param limit Number of items per page
     * @param sortField Field to sort by
     * @param sortOrder Sort order ('asc' or 'desc')
     * @param searchTerm Optional search term for filtering users
     * @returns Paginated list of users and total count
     */
    @Get()
    @Roles({ roles: ["realm:admin", "realm:support"] }) // Allow admin and support roles to access this endpoint
    @ApiOperation({ summary: 'Get all users with pagination and filtering' })
    @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number (default: 1)' })
    @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Items per page (default: 10)' })
    @ApiQuery({ name: 'sortField', required: false, description: 'Field to sort by (default: createdAt)' })
    @ApiQuery({ name: 'sortOrder', required: false, enum: ['asc', 'desc'], description: 'Sort order (default: desc)' })
    @ApiQuery({ name: 'searchTerm', required: false, description: 'Search term for name, email, or other user fields' })
    @ApiResponse({ status: 200, description: 'Returns a list of users with pagination metadata' })
    @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
    @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
    async findAllUsers(
        @Query('page') page: number = 1,
        @Query('limit') limit: number = 10,
        @Query('sortField') sortField: string = 'createdAt',
        @Query('sortOrder') sortOrder: 'asc' | 'desc' = 'desc',
        @Query('searchTerm') searchTerm?: string
    ) {
        return this.usersService.findUsers(
            page,
            limit,
            sortField,
            sortOrder,
            searchTerm
        );
    }

    /**
     * Get a user by Keycloak ID
     * @param id Keycloak ID of the user
     * @returns The user if found
     */
    @Get(':id')
    @Roles({ roles: ["realm:admin", "realm:support"] })
    @ApiOperation({ summary: 'Get a user by Keycloak ID' })
    @ApiParam({ name: 'id', description: 'Keycloak User ID' })
    @ApiResponse({ status: 200, description: 'Returns the user with the specified ID' })
    @ApiResponse({ status: 404, description: 'User not found' })
    @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
    @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
    async findOne(@Param('id') id: string) {
        return this.usersService.findOne(id);
    }

    /**
     * Update a user by Keycloak ID
     * @param id Keycloak ID of the user
     * @param updateUserDto User update data
     * @returns The updated user
     */
    @Put(':id')
    @Roles({ roles: ["realm:admin"] })
    @ApiOperation({ summary: 'Update a user' })
    @ApiParam({ name: 'id', description: 'Keycloak User ID' })
    @ApiBody({ type: UpdateUserDto, description: 'Updated user data' })
    @ApiResponse({ status: 200, description: 'The user has been successfully updated' })
    @ApiResponse({ status: 400, description: 'Invalid input, validation failed' })
    @ApiResponse({ status: 404, description: 'User not found' })
    @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
    @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
    async updateUser(
        @Param('id') id: string,
        @Body() updateUserDto: UpdateUserDto
    ) {
        return this.usersService.updateUser(id, updateUserDto);
    }

    /**
     * Soft delete a user by Keycloak ID
     * @param id Keycloak ID of the user
     * @returns The soft-deleted user
     */
    @Delete(':id')
    @Roles({ roles: ["realm:admin"] })
    @ApiOperation({ summary: 'Soft delete a user (archive)' })
    @ApiParam({ name: 'id', description: 'Keycloak User ID' })
    @ApiResponse({ status: 200, description: 'The user has been successfully archived' })
    @ApiResponse({ status: 404, description: 'User not found' })
    @ApiResponse({ status: 401, description: 'Unauthorized - JWT token is missing or invalid' })
    @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
    async softDeleteUser(@Param('id') id: string) {
        return this.usersService.softDeleteUser(id);
    }
}