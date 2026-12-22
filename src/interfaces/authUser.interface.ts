export interface IAuthUser {
  id: number;
  fullName: string;
  slug: string;
  email: string;
  avatar: string | null;
  coverPhoto: string | null;
  bio: string | null;
  isActive: boolean;
}
