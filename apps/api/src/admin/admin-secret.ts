export function getConfiguredAdminSecret(): string | undefined {
  const secret =
    process.env.ADMIN_SECRET?.trim() || process.env.ADMIN_TOKEN?.trim();
  return secret || undefined;
}
