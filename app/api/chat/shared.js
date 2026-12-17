// A chat attachment must be a file this parish's chat upload just stored.
export function attachment(ctx, b) {
  if (!b.file_path) return null;
  const ok = typeof b.file_path === 'string' && new RegExp(`^parish-${ctx.parish.id}/chat/\\d+-[0-9a-f]{24}\\.[a-z0-9]+$`).test(b.file_path)
    && ['image', 'voice', 'pdf'].includes(b.file_kind);
  return ok ? { path: b.file_path, kind: b.file_kind } : null;
}
