import { ApiProperty } from '@nestjs/swagger';

export class PhysicalInventory {
  @ApiProperty()
  id: number;

  @ApiProperty()
  date: Date;

  @ApiProperty()
  time: string;

  @ApiProperty()
  quantity: number;

  @ApiProperty()
  id_bottle: number;

  @ApiProperty({ required: false })
  cost?: number;

  @ApiProperty({ required: false })
  total_cost?: number;

  @ApiProperty()
  id_user: number;

  @ApiProperty()
  createdAt: Date;
}
