import { IsEmail, IsNotEmpty, Matches } from "class-validator";

export class ResetPasswordDto {
    @IsNotEmpty()
    @Matches(/^\d{6}$/, { message: 'OTP must be a 6-digit number' })
    otp: string;
    
    @IsNotEmpty()
    @IsEmail()
    email: string;

    @IsNotEmpty()
    newPassword: string;
}