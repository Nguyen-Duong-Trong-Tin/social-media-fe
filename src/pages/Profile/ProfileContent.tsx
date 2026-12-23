import { Col, Modal, Row } from "antd";
import { toast } from "react-toastify";
import { useCallback, useEffect, useState } from "react";

import { getCookie } from "@/helpers/cookies";
import BoxTinyMCE from "@/components/boxTinyMCE";
import type { IUserProfile } from "@/interfaces/friend.interface";
import type { IUser } from "@/interfaces/user.interface";
import type { IGroup } from "@/interfaces/group.interface";
import type { IArticleUser } from "@/interfaces/articleUser.interface";

import { findGroups } from "@/services/group";
import { findArticleUsers } from "@/services/articleUser";
import { userFindUserBySlug, userUpdateBio } from "../../services/user";

import IntroCard from "./IntroCard";
import StatsCard from "./StatsCard";
import GroupsSection from "./GroupsSection";
import FriendsSection from "./FriendsSection";
import ArticleUsersSection from "./ArticleUsersSection";

interface ProfileContentProps {
  /** From the Java backend. */
  profile: IUserProfile;
}

/** Bio, groups and articles still come from the old backend, with other ids. */
function ProfileContent({ profile }: ProfileContentProps) {
  const { slug } = profile;
  const accessToken = getCookie("accessToken");
  const userId = getCookie("userId");

  const [user, setUser] = useState<IUser>();
  const [isLoadingUser, setIsLoadingUser] = useState(false);
  const [groups, setGroups] = useState<IGroup[]>([]);
  const [articleUsers, setArticleUsers] = useState<IArticleUser[]>([]);
  const [groupsLoading, setGroupsLoading] = useState(false);
  const [articleUsersLoading, setArticleUsersLoading] = useState(false);

  const [bio, setBio] = useState("");
  const [isBioModalOpen, setIsBioModalOpen] = useState(false);

  const showBioModal = () => {
    setIsBioModalOpen(true);
  };

  const handleBioOk = async () => {
    if (user) {
      try {
        const response = await userUpdateBio({
          accessToken,
          id: user._id,
          bio,
        });

        if (response.status === 200) {
          setUser({ ...user, bio: response.data.data.bio });

          toast.success("Update successfully.");
        }
      } catch {
        toast.error("Update failed. Plase try again.");
      }
    }

    setIsBioModalOpen(false);
  };

  const handleBioCancel = () => {
    if (user) {
      setBio(user.bio ?? "");
    }

    setIsBioModalOpen(false);
  };

  useEffect(() => {
    const fetchApi = async () => {
      try {
        setIsLoadingUser(true);

        const {
          data: { data },
        } = await userFindUserBySlug({ accessToken, slug });

        setUser(data);
        setBio(data.bio ?? "");
      } catch {
        toast.error("Failed to load profile.");
      } finally {
        setIsLoadingUser(false);
      }
    };
    fetchApi();
  }, [accessToken, slug]);

  const fetchGroups = useCallback(async () => {
    if (!user) return;

    try {
      setGroupsLoading(true);
      const {
        data: {
          data: { groups },
        },
      } = await findGroups({
        accessToken,
        filter: { userId: user._id },
        page: 1,
        limit: 20,
      });

      setGroups(groups.items);
    } catch {
      toast.error("Failed to load groups.");
    } finally {
      setGroupsLoading(false);
    }
  }, [accessToken, user]);

  const fetchArticleUsers = useCallback(async () => {
    if (!user) return;

    try {
      setArticleUsersLoading(true);
      const {
        data: {
          data: { articleUsers },
        },
      } = await findArticleUsers({
        accessToken,
        filter: { userId: user._id, status: "active" },
        page: 1,
        limit: 10,
      });

      setArticleUsers(articleUsers.items);
    } catch {
      toast.error("Failed to load articles.");
    } finally {
      setArticleUsersLoading(false);
    }
  }, [accessToken, user]);

  useEffect(() => {
    if (!user) return;

    fetchGroups();
    fetchArticleUsers();
  }, [fetchArticleUsers, fetchGroups, user]);

  const isMyProfile = user?._id === userId;

  return (
    <Row gutter={[24, 24]} className="profile-body">
      <Modal
        title="Edit Bio"
        closable={{ "aria-label": "Custom Close Button" }}
        open={isBioModalOpen}
        onOk={handleBioOk}
        onCancel={handleBioCancel}
      >
        <BoxTinyMCE label="Bio" initialValue={bio} setValue={setBio} />
      </Modal>

      <Col xs={24} lg={8}>
        <IntroCard
          user={user}
          bio={bio}
          isMyProfile={isMyProfile}
          onEdit={showBioModal}
        />
        <StatsCard
          groupsCount={groups.length}
          friendsCount={profile.friendCount}
        />
      </Col>
      <Col xs={24} lg={16}>
        <GroupsSection
          user={user}
          groups={groups}
          loading={isLoadingUser || groupsLoading}
        />
        <ArticleUsersSection
          user={user}
          articles={articleUsers}
          loading={isLoadingUser || articleUsersLoading}
          isMyProfile={isMyProfile}
          accessToken={accessToken}
          onReload={fetchArticleUsers}
        />
        <FriendsSection profile={profile} />
      </Col>
    </Row>
  );
}

export default ProfileContent;
