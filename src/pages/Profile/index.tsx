import { Button, Result, Spin } from "antd";
import axios from "axios";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";

import { useReconnect } from "@/hooks/useReconnect";
import { useRelationshipChange } from "@/hooks/useRelationshipChange";
import { useSocialEvent } from "@/hooks/useSocialEvent";
import type { IUserProfile } from "@/interfaces/friend.interface";
import { getUserProfile } from "@/services/userApi";

import ProfileContent from "./ProfileContent";
import ProfileHeader from "./ProfileHeader";
import ProfileRelationshipBar from "./ProfileRelationshipBar";

import "./Profile.css";

function Profile() {
  const { slug = "" } = useParams();
  const [profile, setProfile] = useState<IUserProfile | null>(null);
  const [error, setError] = useState<"missing" | "failed" | null>(null);
  const latestRequest = useRef<object | null>(null);

  const load = useCallback(async () => {
    const request = {};
    latestRequest.current = request;
    try {
      const loaded = await getUserProfile(slug);
      if (request !== latestRequest.current) return;
      setProfile(loaded);
      setError(null);
    } catch (reason) {
      if (request !== latestRequest.current) return;
      const isMissing =
        axios.isAxiosError(reason) && reason.response?.status === 404;
      setError(isMissing ? "missing" : "failed");
    }
  }, [slug]);

  useEffect(() => {
    setProfile(null);
    setError(null);
    load();
    return () => {
      latestRequest.current = null;
    };
  }, [load]);

  // The numbers also change with other people. The button reports this one.
  useRelationshipChange(({ userId }) => {
    if (userId !== profile?.id) load();
  });
  useSocialEvent("FRIEND_REQUEST_ACCEPTED", ({ data }) => {
    if (data.user.id !== profile?.id) load();
  });
  useReconnect(load);

  if (error === "missing") {
    return (
      <Result
        status="404"
        title="Trang này không khả dụng"
        subTitle="Liên kết có thể đã hỏng, hoặc trang đã bị gỡ."
        extra={
          <Link to="/">
            <Button type="primary">Về trang chủ</Button>
          </Link>
        }
      />
    );
  }
  // A failed refresh keeps what is on the screen
  if (!profile && error) {
    return (
      <Result
        status="warning"
        title="Không tải được trang cá nhân"
        extra={<Button onClick={load}>Thử lại</Button>}
      />
    );
  }
  if (!profile) return <Spin className="mt-10 w-full" />;

  return (
    <div className="profile-page">
      <div className="container">
        <ProfileHeader user={profile} />
        <ProfileRelationshipBar profile={profile} onChange={load} />
        {profile.relationship.status !== "BLOCKED" && (
          <ProfileContent key={profile.id} profile={profile} />
        )}
      </div>
    </div>
  );
}

export default Profile;
