import { HttpException, HttpStatus, Injectable } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Model } from "mongoose";
import { RoomType, RoomTypeDocument } from "./room-types.schema";
import { CreateRoomTypeDto } from "./dto/create-room-type.dto";
import { UpdateRoomTypeDto } from "./dto/update-room-type.dto";
import { ResidenceTypesService } from "../residence-types/residence-types.service";

@Injectable()
export class RoomTypesService {
  constructor(
    @InjectModel(RoomType.name)
    private roomTypeModel: Model<RoomTypeDocument>,
    private readonly residenceTypesService: ResidenceTypesService
  ) {}

  /**
   * Create a new room type
   * @param createRoomTypeDto The room type data
   * @returns The created room type
   */
  async create(createRoomTypeDto: CreateRoomTypeDto): Promise<RoomType> {
    try {
      // Check if a room type with the same name already exists and is not archived
      const existingRoomType = await this.roomTypeModel
        .findOne({
          name: createRoomTypeDto.name,
          archive: false,
        })
        .exec();

      if (existingRoomType) {
        throw new HttpException(
          "A room type with this name already exists",
          HttpStatus.BAD_REQUEST
        );
      }

      // Validate that residenceTypes is not empty
      if (createRoomTypeDto.residenceTypes.length === 0) {
        throw new HttpException(
          "Room type must have at least one residence type",
          HttpStatus.BAD_REQUEST
        );
      }

      // Validate that all residence types exist
      for (const residenceTypeId of createRoomTypeDto.residenceTypes) {
        try {
          await this.residenceTypesService.findOne(residenceTypeId);
        } catch (error) {
          throw new HttpException(
            `Residence type with id ${residenceTypeId} not found`,
            HttpStatus.BAD_REQUEST
          );
        }
      }

      const newRoomType = new this.roomTypeModel(createRoomTypeDto);
      return await newRoomType.save();
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        `Failed to create room type: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  /**
   * Get all non-archived room types with pagination
   * @param page Page number (1-based)
   * @param limit Number of items per page
   * @param sortField Field to sort by
   * @param sortOrder Sort order ('asc' or 'desc')
   * @param searchTerm Optional search term for filtering
   * @returns Paginated list of room types and total count
   */
  // Replace the existing findAll method in RoomTypesService with this one
  async findAll(
    page: number = 1,
    limit: number = 10,
    sortField: string = "createdAt",
    sortOrder: "asc" | "desc" = "desc",
    searchTerm?: string
  ): Promise<{ roomTypes: RoomType[]; total: number }> {
    try {
      // Ensure page is at least 1
      page = Math.max(1, page);

      // Interpret limit: 0 = no limit (return all), otherwise clamp to [1, 1000]
      if (limit === 0) {
        // no-op, we'll not apply .limit() on the query
      } else {
        limit = Math.min(1000, Math.max(1, limit));
      }

      // Calculate skip value for pagination (only meaningful when limit !== 0)
      const skip = (page - 1) * (limit === 0 ? 0 : limit);

      // Base query: only return non-archived room types
      const baseQuery = { archive: false };

      // Add search functionality if searchTerm is provided
      const searchQuery = searchTerm
        ? {
            $or: [
              { name: { $regex: searchTerm, $options: "i" } },
              { description: { $regex: searchTerm, $options: "i" } },
            ],
          }
        : {};

      // Combine base query with search query
      const query = { ...baseQuery, ...searchQuery };

      // Create sort object with proper typing for Mongoose
      const sort: Record<string, 1 | -1> = {
        [sortField]: sortOrder === "asc" ? 1 : -1,
      };

      // Build query
      const q = this.roomTypeModel
        .find(query)
        .populate("residenceTypes", "name")
        .sort(sort as any)
        .lean();

      // Apply pagination only if limit !== 0
      if (limit !== 0) {
        q.skip(skip).limit(limit);
      }

      const roomTypes = await q.exec();

      // Get total count for pagination metadata
      const total = await this.roomTypeModel.countDocuments(query).exec();

      return { roomTypes, total };
    } catch (error) {
      throw new HttpException(
        `Failed to fetch room types: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  /**
   * Get a list of all room types (id and name only) for dropdown selection
   * @returns List of room types with id and name only
   */
  async findAllForSelection(): Promise<{ id: string; name: string }[]> {
    try {
      const roomTypes = await this.roomTypeModel
        .find({ archive: false })
        .select("_id name")
        .lean()
        .exec();

      return roomTypes.map((type) => ({
        id: type._id.toString(),
        name: type.name,
      }));
    } catch (error) {
      throw new HttpException(
        `Failed to fetch room types for selection: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  /**
   * Find a room type by ID
   * @param id The ID of the room type
   * @returns The room type if found
   */
  async findOne(id: string): Promise<RoomType> {
    try {
      const roomType = await this.roomTypeModel
        .findOne({ _id: id, archive: false })
        .populate("residenceTypes", "name") // Populate residence types with name field only
        .exec();

      if (!roomType) {
        throw new HttpException(
          `Room type with id ${id} not found`,
          HttpStatus.NOT_FOUND
        );
      }

      return roomType;
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        `Failed to find room type: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  /**
   * Update a room type by ID
   * @param id The ID of the room type to update
   * @param updateRoomTypeDto The data to update
   * @returns The updated room type
   */
  async update(
    id: string,
    updateRoomTypeDto: UpdateRoomTypeDto
  ): Promise<RoomType> {
    try {
      // Find the room type first
      const roomType = await this.roomTypeModel
        .findOne({ _id: id, archive: false })
        .exec();

      if (!roomType) {
        throw new HttpException(
          `Room type with id ${id} not found`,
          HttpStatus.NOT_FOUND
        );
      }

      // Check if name is being updated and if it already exists
      if (updateRoomTypeDto.name && updateRoomTypeDto.name !== roomType.name) {
        const existingRoomType = await this.roomTypeModel
          .findOne({
            name: updateRoomTypeDto.name,
            _id: { $ne: id },
            archive: false,
          })
          .exec();

        if (existingRoomType) {
          throw new HttpException(
            "A room type with this name already exists",
            HttpStatus.BAD_REQUEST
          );
        }
      }

      // Validate that residenceTypes is not empty if provided
      if (updateRoomTypeDto.residenceTypes !== undefined) {
        if (updateRoomTypeDto.residenceTypes.length === 0) {
          throw new HttpException(
            "Room type must have at least one residence type",
            HttpStatus.BAD_REQUEST
          );
        }

        // Validate that all residence types exist
        for (const residenceTypeId of updateRoomTypeDto.residenceTypes) {
          try {
            await this.residenceTypesService.findOne(residenceTypeId);
          } catch (error) {
            throw new HttpException(
              `Residence type with id ${residenceTypeId} not found`,
              HttpStatus.BAD_REQUEST
            );
          }
        }
      }

      // Update the room type - only assign the fields that are provided
      // This ensures we don't overwrite required fields with undefined
      if (updateRoomTypeDto.name !== undefined)
        roomType.name = updateRoomTypeDto.name;
      if (updateRoomTypeDto.description !== undefined)
        roomType.description = updateRoomTypeDto.description;
      if (updateRoomTypeDto.thumbnail !== undefined)
        roomType.thumbnail = updateRoomTypeDto.thumbnail;
      if (updateRoomTypeDto.residenceTypes !== undefined)
        roomType.residenceTypes = updateRoomTypeDto.residenceTypes as any;

      // Save the updated room type
      try {
        return await roomType.save();
      } catch (error) {
        throw new HttpException(
          `Failed to update room type: ${error.message}`,
          HttpStatus.INTERNAL_SERVER_ERROR
        );
      }
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        `Failed to update room type: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  /**
   * Soft delete a room type by ID
   * @param id The ID of the room type to delete
   * @returns The deleted room type
   */
  async remove(id: string): Promise<RoomType> {
    try {
      // Find the room type first
      const roomType = await this.roomTypeModel
        .findOne({ _id: id, archive: false })
        .exec();

      if (!roomType) {
        throw new HttpException(
          `Room type with id ${id} not found`,
          HttpStatus.NOT_FOUND
        );
      }

      // Soft delete by setting archive to true
      roomType.archive = true;

      // Save the updated room type
      return await roomType.save();
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        `Failed to delete room type: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }
}

