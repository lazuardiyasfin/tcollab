import { ApiProperty } from "@nestjs/swagger";

export class UserResponseDto {
    @ApiProperty({ example: '42'})
    id: number;

    @ApiProperty({ example: 'johm@example.com' })
    email: string;

    @ApiProperty({ example: 'John Doe'})
    fullName: string;
}