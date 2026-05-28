export function requireApprovedUser(profile: any) {
  if (!profile || profile.approved !== true) {
    throw new Error("Account pending admin approval");
  }
}
