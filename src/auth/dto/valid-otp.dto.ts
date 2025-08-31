import { IsEmail, IsNotEmpty, IsPositive, Matches, Min } from "class-validator";

export class ValidOtpDto {
    @IsNotEmpty()
    @Matches(/^\d{6}$/, { message: 'OTP must be a 6-digit number' })
    otp: string;

    @IsNotEmpty()
    @IsEmail()
    email: string;
}