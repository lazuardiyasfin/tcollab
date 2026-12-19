import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { users, profiles } from '../db/schema.js';
import { eq, getColumns } from 'drizzle-orm';
import { hasPgErrorCode } from '../common/utils/pg-error.util.js';
import { UpdateProfileDto } from './dto/update-profile.dto.js';
import { StorageService } from '../storage/storage.service.js';

@Injectable()
export class UsersService {
    constructor(
        @InjectDrizzle()
        private readonly db: NodePgDatabase,
        private readonly storageService: StorageService,
    ) { }

    async create(data: {
        email: string,
        passwordHash: string,
        fullName: string,
    }) {
        try {
            return await this.db.transaction(async (tx) => {
                const [newUser] = await tx
                    .insert(users)
                    .values({
                        email: data.email,
                        passwordHash: data.passwordHash,
                    })
                    .returning();

                await tx
                    .insert(profiles)
                    .values({
                        userId: newUser.id,
                        fullName: data.fullName,
                    });

                return {
                    id: newUser.id,
                    email: newUser.email,
                };
            });
        } catch (error) {
            if (hasPgErrorCode(error, '23505')) {
                throw new ConflictException('Email is already registered');
            }

            throw error;
        }
    }

    async findRawByEmail(email: string) {
        const [row] = await this.db
            .select({
                id: users.id,
                email: users.email,
                passwordHash: users.passwordHash,
                refreshTokenHash: users.refreshTokenHash,
                fullName: profiles.fullName,
            })
            .from(users)
            .innerJoin(profiles, eq(profiles.userId, users.id))
            .where(eq(users.email, email));
        return row;
    }

    async findRawById(id: number) {
        const [row] = await this.db
            .select({
                id: users.id,
                email: users.email,
                passwordHash: users.passwordHash,
                refreshTokenHash: users.refreshTokenHash,
                fullName: profiles.fullName,
            })
            .from(users)
            .innerJoin(profiles, eq(profiles.userId, users.id))
            .where(eq(users.id, id));
        return row;
    }

    async updateRefreshToken(
        userId: number,
        refreshTokenHash: string | null,
    ): Promise<void> {
        await this.db
            .update(users)
            .set({ refreshTokenHash })
            .where(eq(users.id, userId));
    }

    async getProfile(userId: number) {
        const { 
            userId: _userId, 
            createdAt: _createdAt, 
            updatedAt: _updatedAt, 
            ...profile 
        } =
            getColumns(profiles);

        const [row] = await this.db
            .select({
                id: users.id,
                email: users.email,
                ...profile
            })
            .from(users)
            .innerJoin(profiles, eq(profiles.userId, users.id))
            .where(eq(users.id, userId));

        if (!row) {
            throw new NotFoundException(`User not found`);
        }

        return row;
    }

    async updateProfile(userId: number, data: UpdateProfileDto) {
        const hasChanges = Object.values(data).some(value => value !== undefined);

        if (!hasChanges) {
            return this.getProfile(userId);
        }

        const [updated] = await this.db
            .update(profiles)
            .set(data)
            .where(eq(profiles.userId, userId))
            .returning({ userId: profiles.userId });

        if (!updated) {
            throw new NotFoundException(`User not found`);
        }

        return this.getProfile(userId);
    }

    async updateProfilePicture(userId: number, avatarBuffer: Buffer) {
        const [existing] = await this.db
            .select({ profilePicturePath: profiles.profilePicturePath })
            .from(profiles)
            .where(eq(profiles.userId, userId));

        if (!existing) {
            throw new NotFoundException(`User not found`);
        }

        const newPath = await this.storageService.saveFile(avatarBuffer, 'avatars');

        try {
            const [updated] = await this.db
                .update(profiles)
                .set({ profilePicturePath: newPath })
                .where(eq(profiles.userId, userId))
                .returning({ userId: profiles.userId });

            if (!updated) {
                throw new NotFoundException(`User not found`);
            }
        } catch (error) {
            await this.storageService.deleteFile(newPath);
            throw error;
        }

        if (existing.profilePicturePath && existing.profilePicturePath !== newPath) {
            await this.storageService.deleteFile(existing.profilePicturePath);
        }

        return this.getProfile(userId);
    }

    async deleteProfilePicture(userId: number) {
        const [existing] = await this.db
            .select({ profilePicturePath: profiles.profilePicturePath })
            .from(profiles)
            .where(eq(profiles.userId, userId));

        if (!existing) {
            throw new NotFoundException(`User not found`);
        }

        if (existing.profilePicturePath) {
            await this.db
                .update(profiles)
                .set({ profilePicturePath: null })
                .where(eq(profiles.userId, userId));

            await this.storageService.deleteFile(existing.profilePicturePath);
        }

        return this.getProfile(userId);
    }
}
