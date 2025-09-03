import { PartialType } from "@nestjs/swagger";
import { CreateStationDto } from "./station.dto";
import { IsBoolean, IsOptional } from "class-validator";

export class UpdateStationDTO extends PartialType(CreateStationDto){
    @IsOptional()
    @IsBoolean()
    is_active?: boolean;
}