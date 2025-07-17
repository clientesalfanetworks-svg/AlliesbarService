import { PartialType } from "@nestjs/swagger";
import { CreateStationDto } from "./station.dto";

export class UpdateStationDTO extends PartialType(CreateStationDto){}