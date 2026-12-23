// Time zone of the visitor's device, e.g. "America/Chicago". Returns null when
// the browser can't tell; the backend then uses Sydney.
export const deviceTimeZone = () => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || null;
  } catch {
    return null;
  }
};
