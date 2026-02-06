import { Expose } from "class-transformer";

export class UserResponseDto{
    @Expose()
    id:string;
    firstName:string;
    lastName:string;
    username:string;
    email?:string;
    phone:string;
    enabled:boolean;
    @Expose()
    role:string[];
    createdAt:Date;
    updatedAt:Date;
}