import { ApiPropertyOptional } from "@nestjs/swagger";
import { ArrayMaxSize, IsArray, IsBoolean, IsOptional, IsString, MaxLength, MinLength, ValidateIf } from "class-validator";
import { isRecordOfUrls } from "../../common/validators/is-record-of-urls.validator.js";
import { Transform } from "class-transformer";

export class UpdateProfileDto {
    @ApiPropertyOptional({ example: 'John Doe', nullable: true })
    @IsOptional()
    @IsString()
    @MinLength(2)
    @MaxLength(100)
    fullName?: string;

    @ApiPropertyOptional({ example: 'A brief bio', nullable: true })
    @Transform(({ value }: { value: unknown }) => (value === '' ? null : value))
    @ValidateIf((_, value) => value !== null && value !== undefined)
    @IsOptional()
    @IsString()
    @MaxLength(500)
    bio?: string | null;

    @ApiPropertyOptional({ example: '+1 123-456-7890', nullable: true })
    @Transform(({ value }: { value: unknown }) => (value === '' ? null : value))
    @ValidateIf((_, value) => value !== null && value !== undefined)
    @IsOptional()
    @IsString()
    @MaxLength(25)
    phoneNumber?: string | null;

    @ApiPropertyOptional({ example: ['JavaScript', 'TypeScript'], type: [String], nullable: true })
    @IsOptional()
    @IsArray()
    @IsString({ each: true })
    @ArrayMaxSize(20)
    skills?: string[];

    @ApiPropertyOptional({ 
        example: { 
            github: 'https://github.com/johndoe',
            linkedin: 'https://linkedin.com/in/johndoe',
        },
    })
    @IsOptional()
    @isRecordOfUrls()
    socialLinks?: Record<string, string>;

    @ApiPropertyOptional({ example: true, nullable: true })
    @IsOptional()
    @IsBoolean()
    isOpenToTeam?: boolean;
}