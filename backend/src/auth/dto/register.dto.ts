import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, IsNotEmpty, IsString, IsStrongPassword, MaxLength } from 'class-validator';

export class RegisterDto {
    @ApiProperty({ example: 'john@example.com' })
    @Transform(({ value }) =>
        typeof value === 'string' ? value.trim().toLowerCase() : value,
    )
    @IsNotEmpty()
    @IsEmail()
    @MaxLength(255)
    email: string;

    @ApiProperty({ example: 'John Doe'})
    @IsNotEmpty()
    @IsString()
    fullName: string;

    @ApiProperty({ example: 'StrongP@ss123' })
    @IsNotEmpty()
    @IsString()
    @IsStrongPassword()
    password: string;
}
