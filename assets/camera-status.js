export function cameraRestriction(
  context = document,
  secure = window.isSecureContext
) {
  if (!secure) return 'insecure';
  const policy = context.permissionsPolicy || context.featurePolicy;
  return policy?.allowsFeature('camera') === false ? 'policy' : null;
}

export function cameraFailure(error) {
  switch (error?.name) {
    case 'NotAllowedError':
    case 'SecurityError':
      return 'denied';
    case 'NotFoundError':
    case 'OverconstrainedError':
      return 'missing';
    case 'NotReadableError':
    case 'AbortError':
      return 'unavailable';
    default:
      return 'startup';
  }
}
