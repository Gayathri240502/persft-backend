import { Prop,Schema,SchemaFactory } from "@nestjs/mongoose";
import {HydratedDocument} from "mongoose";

export type UserDocument = HydratedDocument<Users>;

@Schema({ timestamps: true })
export class Users{
    @Prop({required:true})
    firstName:string;

    @Prop({required:true})
    lastName:string;

    @Prop({required:true,unique:true})
    username:string;

    @Prop({required:true,unique:true})
    keycloakId:string;

    @Prop({required:false,unique:true})
    email:string;

    @Prop({required:true,unique:true})
    phone:string;

    @Prop({default:true})
    enabled:boolean;

    @Prop({type:[String],required:true})
    role:string[];

    @Prop({ default: false })
    archive: boolean;

    // Phone Verification Fields
    @Prop({ default: false })
    isPhoneVerified: boolean;

    @Prop()
    phoneVerifiedAt?: Date;

    // Email Verification Fields  
    @Prop({ default: false })
    isEmailVerified: boolean;

    @Prop()
    emailVerifiedAt?: Date;
}

export const UsersSchema = SchemaFactory.createForClass(Users);