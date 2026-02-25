import { ApiProperty } from '@nestjs/swagger';

export class PhysicalInventoryDetail {
  @ApiProperty()
  id: number;

  @ApiProperty()
  id_physical_inventory: number;

  @ApiProperty()
  id_bottle: number;

  @ApiProperty()
  quantity: number;

  @ApiProperty({ required: false })
  cost?: number;

  @ApiProperty({ required: false })
  total_cost?: number;
}

export class PhysicalInventory {
  @ApiProperty()
  id: number;

  @ApiProperty()
  name: string;

  @ApiProperty()
  date: Date;

  @ApiProperty()
  time: string;

  @ApiProperty({ default: false })
  is_baseline: boolean;

  @ApiProperty()
  id_user: number;

  @ApiProperty()
  id_station: number;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty({ type: [PhysicalInventoryDetail], required: false })
  details?: PhysicalInventoryDetail[];
}
