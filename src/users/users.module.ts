import { Module } from "@nestjs/common";
import { MongooseModule } from "@nestjs/mongoose";
import { Users,UsersSchema } from "./users.schema";
import { UsersService } from "./users.service";
import { UsersController } from "./users.controller";
import { AuthModule } from "../auth/auth.module";

@Module({
    imports: [
        MongooseModule.forFeature([{name:Users.name,schema:UsersSchema}]),
        AuthModule, // Import AuthModule to make KeycloakService available
    ],
    controllers:[UsersController],
    providers:[UsersService],
    exports: [UsersService], // Export UsersService in case it's needed elsewhere
})
export class UserModule{

}