import { Image } from "antd";

import type { IUserProfile } from "@/interfaces/friend.interface";

type ProfileHeaderProps = {
  user: Pick<IUserProfile, "fullName" | "avatar" | "coverPhoto">;
};

function ProfileHeader({ user }: ProfileHeaderProps) {
  return (
    <>
      <div className="cover-photo">
        <Image
          src={
            user.coverPhoto
              ? user.coverPhoto
              : "https://cellphones.com.vn/sforum/wp-content/uploads/2024/04/anh-bia-facebook-3.jpg"
          }
          referrerPolicy="no-referrer"
        />
      </div>

      <div className="avatar">
        <div className="avatar-container">
          <Image
            className="avatar-image"
            src={
              user.avatar
                ? user.avatar
                : "https://aic.com.vn/wp-content/uploads/2024/10/avatar-fb-mac-dinh-2.jpg"
            }
            referrerPolicy="no-referrer"
          />
        </div>
      </div>

      <div className="full-name">
        <h2 className="scroll-m-20 border-b pb-2 text-3xl font-semibold tracking-tight first:mt-0">
          {user.fullName}
        </h2>
      </div>
    </>
  );
}

export default ProfileHeader;
