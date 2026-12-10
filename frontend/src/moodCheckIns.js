const STORAGE_KEY_PREFIX = 'kindred-mood-checkins:';
const LEGACY_STORAGE_KEY_PREFIX = 'kindred-mood-checkin:';

function isValidCheckIn(value) {
  return (
    value &&
    typeof value.date === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(value.date) &&
    Number.isInteger(value.mood) &&
    value.mood >= 1 &&
    value.mood <= 5
  );
}

export function getMoodCheckInsStorageKey(userId) {
  return `${STORAGE_KEY_PREFIX}${userId}`;
}

export function readMoodCheckIns(userId) {
  try {
    const storedCheckIns = window.localStorage.getItem(getMoodCheckInsStorageKey(userId));
    if (storedCheckIns) {
      const parsed = JSON.parse(storedCheckIns);
      return Array.isArray(parsed) ? parsed.filter(isValidCheckIn) : [];
    }

    const legacyValue = window.localStorage.getItem(`${LEGACY_STORAGE_KEY_PREFIX}${userId}`);
    if (!legacyValue) return [];

    const legacyCheckIn = JSON.parse(legacyValue);
    return isValidCheckIn(legacyCheckIn) ? [legacyCheckIn] : [];
  } catch (error) {
    console.warn('Could not read saved mood check-ins:', error);
    return [];
  }
}

export function saveMoodCheckIn(userId, checkIn) {
  const checkIns = readMoodCheckIns(userId);
  if (checkIns.some((savedCheckIn) => savedCheckIn.date === checkIn.date)) {
    return checkIns;
  }

  const updatedCheckIns = [...checkIns, checkIn].sort((a, b) =>
    a.date.localeCompare(b.date)
  );
  window.localStorage.setItem(
    getMoodCheckInsStorageKey(userId),
    JSON.stringify(updatedCheckIns)
  );
  return updatedCheckIns;
}
