import { Body, Controller, Delete, Get, HttpStatus, ParseFilePipeBuilder, Patch, UploadedFile, UseInterceptors } from '@nestjs/common';
import { UsersService } from './users.service.js';
import { ApiBadRequestResponse, ApiBody, ApiConsumes, ApiCookieAuth, ApiOkResponse, ApiPayloadTooLargeResponse, ApiTags, ApiUnauthorizedResponse, ApiUnprocessableEntityResponse } from '@nestjs/swagger';
import { UserResponseDto } from './dto/user-response.dto.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import type { ActiveUser } from '../auth/interfaces/active-user.interface.js';
import { UpdateProfileDto } from './dto/update-profile.dto.js';
import { FileInterceptor } from '@nestjs/platform-express';

@ApiTags('Users')
@Controller('users')
export class UsersController {
    constructor(private readonly usersService: UsersService) { }

    @Get('me')
    @ApiCookieAuth('access_token')
    @ApiOkResponse({ type: UserResponseDto })
    @ApiUnauthorizedResponse({ description: 'Missing or invalid access token' })
    getMe(@CurrentUser() user: ActiveUser): Promise<UserResponseDto> {
        return this.usersService.getProfile(user.userId);
    }

    @Patch('me')
    @ApiCookieAuth('access_token')
    @ApiOkResponse({ type: UserResponseDto })
    @ApiBadRequestResponse({ description: 'Invalid profile update payload' })
    @ApiUnauthorizedResponse({ description: 'Missing or invalid access token' })
    updateMe(
        @CurrentUser() user: ActiveUser,
        @Body() dto: UpdateProfileDto,
    ): Promise<UserResponseDto> {
        return this.usersService.updateProfile(user.userId, dto);
    }

    @Patch('me/avatar')
    @ApiCookieAuth('access_token')
    @ApiOkResponse({ type: UserResponseDto })
    @ApiUnprocessableEntityResponse({ description: 'Invalid file type or size' })
    @ApiUnauthorizedResponse({ description: 'Missing or invalid access token' })
    @ApiPayloadTooLargeResponse({ description: 'File exceeds maximum upload limit' })
    @UseInterceptors(
        FileInterceptor('file', {
            limits: { fileSize: 5 * 1024 * 1024 },
        }),
    )
    @ApiConsumes('multipart/form-data')
    @ApiBody({
        schema: {
            type: 'object',
            properties: {
                file: {
                    type: 'string',
                    format: 'binary',
                },
            },
            required: ['file'],
        },
    })
    async uploadAvatar(
        @CurrentUser() user: ActiveUser,
        @UploadedFile(
            new ParseFilePipeBuilder()
                .addFileTypeValidator({
                    fileType: /^image\/(jpeg|png|webp)$/,
                    overrideMimeType: true,
                })
                .addMaxSizeValidator({
                    maxSize: 2 * 1024 * 1024, 
                })
                .build({
                    errorHttpStatusCode: HttpStatus.UNPROCESSABLE_ENTITY,
                })
        ) file: Express.Multer.File,
    ): Promise<UserResponseDto> {
        return await this.usersService.updateProfilePicture(user.userId, file.buffer);
    }

    @Delete('me/avatar')
    @ApiCookieAuth('access_token')
    @ApiOkResponse({ type: UserResponseDto })
    @ApiUnauthorizedResponse({ description: 'Missing or invalid access token' })
    async deleteAvatar(@CurrentUser() user: ActiveUser): Promise<UserResponseDto> {
        return await this.usersService.deleteProfilePicture(user.userId);
    }
}
