export function formatApiError(result: { status?: number; message?: string; error?: unknown }, fallback: string): string {
  if (result.message) {
    return result.message;
  }
  
  if (result.error && typeof result.error === 'string') {
    return result.error;
  }
  
  if (result.status) {
    return `${fallback} (Status: ${result.status})`;
  }
  
  return fallback;
}
