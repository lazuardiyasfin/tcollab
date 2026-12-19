import type { User } from "@/lib/auth";
import { useUpdateProfile } from "./update-profile";
import { Controller, useForm, useWatch } from "react-hook-form";
import { useRef, useState } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { FormInput } from "@/components/FormInput";
import { UserAvatar } from "@/components/UserAvatar";
import { useDeleteAvatar, useUpdateAvatar } from "./update-avatar";

interface EditProfileFormProps {
    readonly user: User;
}

interface EditProfileFormValues {
    fullName: string;
    bio?: string | null;
    phoneNumber?: string | null;
    skills?: string[];
    github?: string;
    linkedin?: string;
    isOpenToTeam?: boolean;
}

export function EditProfileForm({ user }: EditProfileFormProps) {
    const [skillInput, setSkillInput] = useState('');
    const [successMessage, setSuccessMessage] = useState<string | null>(null);

    const fileInputRef = useRef<HTMLInputElement>(null);
    const [photoError, setPhotoError] = useState<string | null>(null);

    const updateProfileMutation = useUpdateProfile();
    const updateAvatarMutation = useUpdateAvatar();
    const deleteAvatarMutation = useDeleteAvatar();

    const isAvatarPending = updateAvatarMutation.isPending || deleteAvatarMutation.isPending;

    const {
        register,
        control,
        handleSubmit,
        setValue,
        reset,
        formState: { errors, isDirty },
    } = useForm<EditProfileFormValues>({
        defaultValues: {
            fullName: user.fullName,
            bio: user.bio ?? '',
            phoneNumber: user.phoneNumber ?? '',
            skills: user.skills ?? [],
            github: user.socialLinks?.github ?? '',
            linkedin: user.socialLinks?.linkedin ?? '',
            isOpenToTeam: user.isOpenToTeam ?? false,
        },
    });

    const skills = useWatch({
        control,
        name: 'skills',
    }) ?? [];

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        if (!file.type.startsWith('image/')) {
            setPhotoError('Please select a valid image file.');
            return;
        }

        if (file.size > 2 * 1024 * 1024) {
            setPhotoError('File size exceeds 2MB limit.');
            return;
        }

        setPhotoError(null);
        updateAvatarMutation.mutate(file, {
            onError: (error) => {
                setPhotoError(error instanceof Error 
                    ? error.message 
                    : 'An error occurred while uploading the avatar.');
            },
        });
    };

    const handleRemovePhoto = () => {
        setPhotoError(null);
        deleteAvatarMutation.mutate(undefined, {
            onError: (error) => {
                setPhotoError(error instanceof Error ? error.message : 'An error occurred while removing the avatar.');
            },
        });
    };

    const handleAddSkill = () => {
        const trimmed = skillInput.trim();
        if (!trimmed || skills?.includes(trimmed) || skills.length >= 20) return;
        setValue('skills', [...(skills || []), trimmed], { shouldDirty: true });
        setSkillInput('');
    };

    const handleRemoveSkill = (skillToRemove: string) => {
        setValue(
            'skills',
            skills.filter((s) => s !== skillToRemove),
            { shouldDirty: true },
        );
    };

    const onSubmit = (data: EditProfileFormValues) => {
        setSuccessMessage(null);

        const socialLinks: Record<string, string> = {};
        if (data.github) socialLinks.github = data.github;
        if (data.linkedin) socialLinks.linkedin = data.linkedin;

        updateProfileMutation.mutate(
            {
                fullName: data.fullName,
                bio: data.bio || '',
                phoneNumber: data.phoneNumber || '',
                skills: data.skills,
                socialLinks,
                isOpenToTeam: data.isOpenToTeam,
            },
            {
                onSuccess: () => {
                    reset(data);
                    setSuccessMessage('Profile updated successfully!');
                },
            }
        );
    }

    const hasAvatar = Boolean(user.profilePicturePath);
    const getButtonLabel = () => {
        if (updateAvatarMutation.isPending) return 'Uploading...';
        if (hasAvatar) return 'Change Photo';
        return 'Upload Photo';
    }

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 max-w-2xl">
            <div className="flex items-center justify-between rounded-lg border p-4">
                <div className="space-y-0.5">
                    <Label htmlFor="isOpenToTeam" className="text-base">
                        Open to Team
                    </Label>
                    <p className="text-sm text-muted-foreground">
                        Let recruiters and teammates know you are available for collaboration.
                    </p>
                </div>
                <Controller
                    name="isOpenToTeam"
                    control={control}
                    render={({ field }) => (
                        <Switch
                            id="isOpenToTeam"
                            checked={field.value}
                            onCheckedChange={field.onChange}
                            className="bg-muted data-checked:bg-blue-600"
                        />
                    )}
                />
            </div>

            <div className="space-y-2">
                <Label>Profile Picture</Label>
                <div className="flex items-center gap-4">
                    <UserAvatar
                        name={user.fullName}
                        profilePicturePath={user.profilePicturePath}
                        className="h-20 w-20 shrink-0"
                        fallbackClassName="text-xl font-medium"
                    />
                    <div className="space-y-1.5">
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            onChange={handleFileChange}
                            className="hidden"
                        />
                        <div className="flex items-center gap-2">
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="hover:cursor-pointer"
                                disabled={isAvatarPending}
                                onClick={() => fileInputRef.current?.click()}
                            >
                                {getButtonLabel()}
                            </Button>
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="hover:cursor-pointer text-destructive"
                                disabled={isAvatarPending || !hasAvatar}
                                onClick={handleRemovePhoto}
                            >
                                {deleteAvatarMutation.isPending ? 'Removing...' : 'Remove Photo'}
                            </Button>
                        </div>
                        <p className="text-xs text-muted-foreground">
                            JPG, PNG or WebP. Max size 2MB.
                        </p>
                        {photoError && <p className="text-sm text-destructive">{photoError}</p>}
                    </div>
                </div>
            </div>

            <FormInput
                id="fullName"
                label="Full Name"
                registration={register('fullName')}
                error={errors.fullName}
            />

            <div className="space-y-2">
                <Label htmlFor="bio">Bio</Label>
                <Textarea
                    id="bio"
                    rows={4}
                    placeholder="Tell teammates about your experience, interests, and roles..."
                    {...register('bio')}
                />
                {errors.bio && <p className="text-sm text-destructive">{errors.bio.message}</p>}
            </div>

            <FormInput
                id="phoneNumber"
                label="Phone Number / WhatsApp"
                placeholder="+1 123-456-7890"
                registration={register('phoneNumber')}
                error={errors.phoneNumber}
            />

            <div className="space-y-2">
                <Label htmlFor="skill-input">Skills</Label>
                <div className="flex gap-2">
                    <input
                        id="skill-input"
                        type="text"
                        value={skillInput}
                        onChange={(e) => setSkillInput(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                                e.preventDefault();
                                handleAddSkill();
                            }
                        }}
                        placeholder="e.g. React, NestJS, UI/UX"
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    />
                    <Button type="button" variant="secondary" onClick={handleAddSkill}>
                        Add
                    </Button>
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                    {skills.map((skill) => (
                        <Badge key={skill} variant="secondary" className="gap-1">
                            {skill}
                            <button
                                type="button"
                                onClick={() => handleRemoveSkill(skill)}
                                aria-label={`Remove ${skill}`}
                            >
                                <X className="h-3 w-3" />
                            </button>
                        </Badge>
                    ))}
                </div>
            </div>

            <div className="space-y-4">
                <h3 className="text-sm font-medium">Social Links</h3>
                <FormInput
                    id="github"
                    label="GitHub URL"
                    placeholder="https://github.com"
                    registration={register('github')}
                    error={errors.github}
                />
                <FormInput
                    id="linkedin"
                    label="LinkedIn URL"
                    placeholder="https://linkedin.com"
                    registration={register('linkedin')}
                    error={errors.linkedin}
                />
            </div>

            {updateProfileMutation.isError && (
                <p className="text-sm text-destructive">
                    {updateProfileMutation.error instanceof Error
                        ? updateProfileMutation.error.message
                        : 'An error occurred while updating your profile.'}
                </p>
            )}
            {successMessage && <p className="text-sm text-green-600">{successMessage}</p>}

            <Button
                type="submit"
                disabled={!isDirty || updateProfileMutation.isPending}
                className="w-full bg-blue-600"
            >
                {updateProfileMutation.isPending ? 'Saving...' : 'Save Changes'}
            </Button>
        </form>
    );
}