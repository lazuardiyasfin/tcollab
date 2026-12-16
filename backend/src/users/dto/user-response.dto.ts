import { ApiProperty } from "@nestjs/swagger";

export class UserResponseDto {
    @ApiProperty({ example: '42'})
    id: number;

    @ApiProperty({ example: 'john@example.com' })
    email: string;

    @ApiProperty({ example: 'John Doe'})
    fullName: string;

    @ApiProperty({ example: '/profile-picture.jpg', nullable: true })
    profilePicturePath?: string | null;

    @ApiProperty({ example: 'Software developer with 5 years of experience', nullable: true })
    bio: string | null;

    @ApiProperty({ example: '+1 123-456-7890', nullable: true })
    phoneNumber: string | null;

    @ApiProperty({ example: ['JavaScript', 'TypeScript'], type: [String] })
    skills: string[];

    @ApiProperty({ example: { linkedin: 'https://linkedin.com/in/johndoe' } })
    socialLinks: Record<string, string>;

    @ApiProperty({ example: true })
    isOpenToTeam: boolean;
}