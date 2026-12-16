import { ApiProperty } from '@nestjs/swagger';
import { UserResponseDto } from '../../users/dto/user-response.dto.js';

export class AuthResponseDto {
  @ApiProperty({ type: () => UserResponseDto })
  user: { id: number; email: string; fullName: string };
}