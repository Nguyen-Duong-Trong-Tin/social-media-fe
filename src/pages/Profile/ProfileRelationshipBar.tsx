import FriendshipButton from "@/components/FriendshipButton";
import type { IUserProfile } from "@/interfaces/friend.interface";

interface ProfileRelationshipBarProps {
  profile: IUserProfile;
  /** The other person answered or took back a request. */
  onChange: () => void;
}

/** Number of friends, and what the current user can do about this person. */
function ProfileRelationshipBar({
  profile,
  onChange,
}: ProfileRelationshipBarProps) {
  const { id, fullName, avatar, relationship } = profile;
  const isBlocked = relationship.status === "BLOCKED";

  return (
    <div className="mt-3 flex flex-col items-center gap-3">
      {isBlocked ? (
        <div className="text-lg">Bạn đã chặn {fullName}</div>
      ) : (
        <div className="text-gray-600">
          {profile.friendCount} người bạn
          {relationship.status !== "SELF" &&
            ` · ${profile.mutualFriendCount} bạn chung`}
        </div>
      )}
      <FriendshipButton
        userId={id}
        name={fullName}
        avatar={avatar}
        relationship={relationship}
        onChange={onChange}
      />
    </div>
  );
}

export default ProfileRelationshipBar;
