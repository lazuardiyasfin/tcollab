import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { getUploadUrl } from '@/utils/uploads';

function getInitials(name: string): string {
    return name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() ?? '')
        .join('');
}

interface UserAvatarProps {
    readonly name: string;
    readonly profilePicturePath?: string | null;
    readonly className?: string;
    readonly fallbackClassName?: string;
}

export function UserAvatar({
    name,
    profilePicturePath,
    className = 'h-10 w-10',
    fallbackClassName,
}: UserAvatarProps) {
    return (
        <Avatar className={className}>
            <AvatarImage
                src={getUploadUrl(profilePicturePath)}
                alt={name}
                className="object-cover"
            />
            <AvatarFallback className={fallbackClassName}>
                {getInitials(name)}
            </AvatarFallback>
        </Avatar>
    );
}
