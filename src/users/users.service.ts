import { HttpException, HttpStatus, Injectable } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Users } from "./users.schema";
import { Model } from "mongoose";
import { CreateUserDto } from "./dto/create-user.dto";
import { UserResponseDto } from "./dto/user-response.dto";
import { KeycloakService } from "src/auth/keycloak.service";


@Injectable()
export class UsersService {
    constructor(@InjectModel(Users.name) private readonly userModel: Model<Users>,
        private readonly keycloakService: KeycloakService) {

    }

    async createUser(createUserDto: CreateUserDto): Promise<Users> {
        const userExists = await this.keycloakService.userExistsByUsername(
            createUserDto.username,
        );
        if (userExists) {
            throw new HttpException(
                'Registration failed: username already exists',
                HttpStatus.BAD_REQUEST,
            );
        }
        // Only check email existence if email is provided
        if (createUserDto.email) {
            const userExistsByEmail = await this.keycloakService.userExistsByEmail(
                createUserDto.email,
            );
            if (userExistsByEmail) {
                throw new HttpException(
                    'Registration failed: email already exists',
                    HttpStatus.BAD_REQUEST,
                );
            }
        }
        // Validate user roles
        for (let val of createUserDto.role) {
            if (!["admin", "customer", "kiosk", "merchant", "shop", "project_manager", "designer", "finance", "support", "vendor"].includes(val)) {
                throw new HttpException(
                    'Invalid user role specified. Valid roles are: admin, customer, kiosk, merchant, shop, project_manager, designer, finance, support, vendor',
                    HttpStatus.BAD_REQUEST,
                );
            }
        }
        // Build query conditions based on available fields
        const queryConditions: Record<string, any>[] = [{ username: createUserDto.username }];

        if (createUserDto.email) {
            queryConditions.push({ email: createUserDto.email });
        }

        if (createUserDto.phone) {
            queryConditions.push({ phone: createUserDto.phone });
        }

        const existingUser = await this.userModel.findOne({
            $or: queryConditions,
        });
        if (existingUser) {
            throw new HttpException('User with this username or email or phone already exists', HttpStatus.BAD_REQUEST,);
        }

        // Map createUserDto to UserDetails interface required by Keycloak
        const userDetails = {
            username: createUserDto.username,
            email: createUserDto.email,
            firstName: createUserDto.firstName,
            lastName: createUserDto.lastName,
            enabled: createUserDto.enabled,
            role: createUserDto.role,
            password: createUserDto.password, // Use the validated password from createUserDto
        };


        const keycloakUser = await this.keycloakService.createUserInKeycloak(userDetails);

        // Create the user in your database
        const newUser = new this.userModel({
            ...createUserDto,
            keycloakId: keycloakUser,
        });

        return await newUser.save();
    }

    /**
     * Find all non-archived users with server-side pagination
     * @param page Page number (1-based)
     * @param limit Number of items per page
     * @param sortField Field to sort by
     * @param sortOrder Sort order ('asc' or 'desc')
     * @param searchTerm Optional search term for filtering users
     * @returns Paginated list of users and total count
     */
    async findUsers(
        page: number = 1,
        limit: number = 10,
        sortField: string = 'createdAt',
        sortOrder: 'asc' | 'desc' = 'desc',
        searchTerm?: string
    ): Promise<{ users: Users[]; total: number }> {
        try {
            // Ensure page is at least 1
            page = Math.max(1, page);
            // Ensure limit is between 1 and 100
            limit = Math.min(100, Math.max(1, limit));

            // Calculate skip value for pagination
            const skip = (page - 1) * limit;

            // Base query: only return non-archived users
            const baseQuery = { archive: false };

            // Add search functionality if searchTerm is provided
            const searchQuery = searchTerm ? {
                $or: [
                    { username: { $regex: searchTerm, $options: 'i' } },
                    { firstName: { $regex: searchTerm, $options: 'i' } },
                    { lastName: { $regex: searchTerm, $options: 'i' } },
                    { email: { $regex: searchTerm, $options: 'i' } }
                ]
            } : {};

            // Combine base query with search query
            const query = { ...baseQuery, ...searchQuery };

            // Create sort object with proper typing for Mongoose
            const sort: Record<string, 1 | -1> = { [sortField]: sortOrder === 'asc' ? 1 : -1 };

            // Execute query with pagination, sorting, and projection
            const users = await this.userModel.find(query)
                .sort(sort as any)
                .skip(skip)
                .limit(limit)
                .lean()
                .exec();

            // Get total count for pagination metadata
            const total = await this.userModel.countDocuments(query).exec();

            return { users, total };
        } catch (error) {
            throw new HttpException(
                `Failed to fetch users: ${error.message}`,
                HttpStatus.INTERNAL_SERVER_ERROR
            );
        }
    }

    /**
     * Find a user by Keycloak ID
     * @param keycloakId The Keycloak ID of the user
     * @returns The user or null if not found or archived
     */
    async findOne(keycloakId: string): Promise<Users | null> {
        try {
            // Only return non-archived users
            const user = await this.userModel.findOne({ keycloakId, archive: false }).exec();
            if (!user) {
                throw new HttpException(
                    `User with keycloakId ${keycloakId} not found`,
                    HttpStatus.NOT_FOUND
                );
            }
            return user;
        } catch (error) {
            if (error instanceof HttpException) {
                throw error;
            }
            throw new HttpException(
                `Failed to find user: ${error.message}`,
                HttpStatus.INTERNAL_SERVER_ERROR
            );
        }
    }

    /**
     * Soft delete a user by setting archive to true and disabling in Keycloak
     * @param keycloakId The Keycloak ID of the user to soft delete
     * @returns The updated user
     */
    async softDeleteUser(keycloakId: string): Promise<Users> {
        try {
            // Find the user first
            const user = await this.userModel.findOne({ keycloakId }).exec();
            if (!user || user.archive) {
                throw new HttpException(
                    `User with keycloakId ${keycloakId} not found`,
                    HttpStatus.NOT_FOUND
                );
            }

            // Disable user in Keycloak
            await this.keycloakService.updateUserInKeycloak(keycloakId, {
                username: user.username,
                email: user.email,
                firstName: user.firstName,
                lastName: user.lastName,
                enabled: false, // Disable the user in Keycloak
                role: user.role,
                password: '', // Password is not needed for updates
            });

            // Update user in database (soft delete)
            user.archive = true;
            user.enabled = false;

            // Save the updated user
            return await user.save();
        } catch (error) {
            if (error instanceof HttpException) {
                throw error;
            }
            throw new HttpException(
                `Failed to soft delete user: ${error.message}`,
                HttpStatus.INTERNAL_SERVER_ERROR
            );
        }
    }

    /**
     * Update a user by Keycloak ID
     * @param keycloakId The Keycloak ID of the user to update
     * @param updateUserDto The data to update the user with
     * @returns The updated user
     */
    async updateUser(keycloakId: string, updateUserDto: any): Promise<Users> {
        try {
            // Find the user first (only non-archived users)
            const user = await this.userModel.findOne({ keycloakId, archive: false }).exec();
            if (!user) {
                throw new HttpException(
                    `User with keycloakId ${keycloakId} not found`,
                    HttpStatus.NOT_FOUND
                );
            }

            // Check if username is being updated and if it already exists
            if (updateUserDto.username && updateUserDto.username !== user.username) {
                // Check in Keycloak
                const userExistsInKeycloak = await this.keycloakService.userExistsByUsername(
                    updateUserDto.username,
                );
                if (userExistsInKeycloak) {
                    throw new HttpException(
                        'Update failed: username already exists in Keycloak',
                        HttpStatus.BAD_REQUEST,
                    );
                }

                // Check in MongoDB
                const userExistsInMongo = await this.userModel.findOne({
                    username: updateUserDto.username,
                    keycloakId: { $ne: keycloakId } // Exclude current user
                }).exec();

                if (userExistsInMongo) {
                    throw new HttpException(
                        'Update failed: username already exists in database',
                        HttpStatus.BAD_REQUEST,
                    );
                }
            }

            // Check if email is being updated and if it already exists
            // Only check if email is not null
            if (updateUserDto.email && updateUserDto.email !== user.email) {
                // Check in Keycloak only if email is provided
                if (updateUserDto.email) {
                    const userExistsByEmailInKeycloak = await this.keycloakService.userExistsByEmail(
                        updateUserDto.email,
                    );
                    if (userExistsByEmailInKeycloak) {
                        throw new HttpException(
                            'Update failed: email already exists in Keycloak',
                            HttpStatus.BAD_REQUEST,
                        );
                    }

                    // Check in MongoDB
                    const userExistsByEmailInMongo = await this.userModel.findOne({
                        email: updateUserDto.email,
                        keycloakId: { $ne: keycloakId } // Exclude current user
                    }).exec();

                    if (userExistsByEmailInMongo) {
                        throw new HttpException(
                            'Update failed: email already exists in database',
                            HttpStatus.BAD_REQUEST,
                        );
                    }
                }
            }

            // Check if phone is being updated and if it already exists
            if (updateUserDto.phone && updateUserDto.phone !== user.phone) {
                // Check in MongoDB (phone is not checked in Keycloak)
                const userExistsByPhoneInMongo = await this.userModel.findOne({
                    phone: updateUserDto.phone,
                    keycloakId: { $ne: keycloakId } // Exclude current user
                }).exec();

                if (userExistsByPhoneInMongo) {
                    throw new HttpException(
                        'Update failed: phone number already exists in database',
                        HttpStatus.BAD_REQUEST,
                    );
                }
            }

            // Update user in Keycloak first
            const userDetails = {
                username: updateUserDto.username || user.username,
                email: updateUserDto.email || user.email,
                firstName: updateUserDto.firstName || user.firstName,
                lastName: updateUserDto.lastName || user.lastName,
                enabled: updateUserDto.enabled !== undefined ? updateUserDto.enabled : user.enabled,
                role: updateUserDto.roles || user.role,
                password: '', // Password is not needed for updates
            };

            await this.keycloakService.updateUserInKeycloak(keycloakId, userDetails);

            // Update user in database
            // We use Object.entries to only update fields that are provided in the DTO
            Object.entries(updateUserDto).forEach(([key, value]) => {
                // Handle the roles field which is named differently in the DTO vs the model
                if (key === 'roles') {
                    user.role = value as string[];
                } else if (key in user) {
                    // Only update fields that exist in the user model
                    user[key] = value;
                }
            });

            // Save the updated user
            return await user.save();
        } catch (error) {
            if (error instanceof HttpException) {
                throw error;
            }
            throw new HttpException(
                `Failed to update user: ${error.message}`,
                HttpStatus.INTERNAL_SERVER_ERROR
            );
        }
    }
}