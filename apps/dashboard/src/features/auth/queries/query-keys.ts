export const authQueryKeys = {
  /** The current user's profile; holds `UserResponse` while signed in. */
  profile: ["auth", "profile"] as const,
};
