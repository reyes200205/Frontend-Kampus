/** Info de un match (`GET /matches/{match}`, T-22): la "Info. del contacto" de WhatsApp. */
export type MatchProfile = {
  id: number;
  matched_at: string | null;
  user: {
    id: number;
    name: string;
    university: { id: number; name: string; short_name: string } | null;
    career: string | null;
    semester: number | null;
    age: number | null;
    bio: string | null;
    /** `shared`: también es interés del estudiante que ve el perfil. */
    interests: { id: number; name: string; category: string; shared: boolean }[];
    photos: { id: number; position: number; temporary_url: string }[];
  };
  shared_groups: { id: number; name: string; is_official: boolean; image_url: string | null }[];
};
