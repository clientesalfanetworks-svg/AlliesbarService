import { IsEnum, IsNumber, IsOptional, Min } from "class-validator";

export default class RestoreInventoryDto {
    @IsOptional()
    @IsEnum(['MANUAL', 'AUTOMATIC'])
    readingType?: string;

    @IsOptional()
    @IsNumber()
    @Min(0)
    levelDetected?: number;
}
