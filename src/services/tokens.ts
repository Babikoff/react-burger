export function tokenExists(): boolean {
  return !!localStorage.getItem('accessToken');
}
