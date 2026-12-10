import { useState, useCallback, useEffect } from 'react';
import {
  DEFAULT_FILTER,
  EMPTY_INSIGHT_DATA,
} from '../types/insights';
import { getMoodCheckInsStorageKey, readMoodCheckIns } from '../moodCheckIns.js';

/**
 * Custom hook that provides premium insights data.
 *
 * Builds mood insights from this user's saved daily check-ins.
 *
 * @returns {Object}
 * @returns {Object} data - InsightDataDTO or empty shape while loading
 * @returns {boolean} loading
 * @returns {string|null} error
 * @returns {string} period - Active filter period
 * @returns {Function} setPeriod - Change the time period filter
 */
export function usePremiumInsights(userId) {
  const [period, setActivePeriod] = useState(DEFAULT_FILTER);
  const [requestId, setRequestId] = useState(0);
  const [data, setData] = useState(EMPTY_INSIGHT_DATA);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const setPeriod = useCallback((nextPeriod) => {
    if (nextPeriod === period) return;
    setLoading(true);
    setError(null);
    setActivePeriod(nextPeriod);
  }, [period]);

  const refresh = useCallback(() => {
    setLoading(true);
    setError(null);
    setRequestId((current) => current + 1);
  }, []);

  /**
   * Builds insights from the user's saved check-ins.
   * @param {string} periodValue - '7d' | '30d' | 'all'
   * @returns {Promise<void>}
   */
  const fetchInsights = useCallback(async (periodValue) => {
    try {
      const dto = buildInsights(readMoodCheckIns(userId), periodValue);
      setData(dto);
    } catch (err) {
      console.error('Unable to build mood insights:', err);
      setError('Unable to load insights. Please try again.');
      setData(EMPTY_INSIGHT_DATA);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  // Initial load + refetch when period changes
  useEffect(() => {
    Promise.resolve().then(() => fetchInsights(period));
  }, [period, requestId, fetchInsights]);

  useEffect(() => {
    function handleStorageChange(event) {
      if (event.key === getMoodCheckInsStorageKey(userId)) {
        setLoading(true);
        setRequestId((current) => current + 1);
      }
    }

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [userId]);

  return { data, loading, error, period, setPeriod, refresh };
}

/**
 * Builds insight data for a given period.
 * @param {string} periodValue
 * @returns {Object} InsightDataDTO shape
 */
function buildInsights(checkIns, periodValue) {
  const moodLabels = ['Very low', 'A little low', 'Okay', 'Pretty good', 'Good'];
  const now = new Date();
  const startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (periodValue === '7d') startDate.setDate(startDate.getDate() - 6);
  if (periodValue === '30d') startDate.setDate(startDate.getDate() - 29);

  const filteredCheckIns = checkIns.filter((checkIn) => {
    if (periodValue === 'all') return true;
    return new Date(`${checkIn.date}T12:00:00`) >= startDate;
  });
  const moodTrend = filteredCheckIns.map((checkIn) => ({
    date: checkIn.date,
    score: checkIn.mood,
    moodLabel: moodLabels[checkIn.mood - 1],
    label: new Date(`${checkIn.date}T12:00:00`).toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    }),
  }));
  const averageMood = moodTrend.length
    ? Number((moodTrend.reduce((sum, point) => sum + point.score, 0) / moodTrend.length).toFixed(2))
    : 0;
  const checkInDates = new Set(checkIns.map((checkIn) => checkIn.date));
  const streakAnchor = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (!checkInDates.has(formatLocalDate(streakAnchor))) {
    streakAnchor.setDate(streakAnchor.getDate() - 1);
  }
  let streakDays = 0;
  while (checkInDates.has(formatLocalDate(streakAnchor))) {
    streakDays += 1;
    streakAnchor.setDate(streakAnchor.getDate() - 1);
  }

  return {
    averageMood,
    totalSessions: 0,
    streakDays,
    checkInsCompleted: moodTrend.length,
    moodTrend,
    conversationThemes: [],
    recommendations: [],
    period: periodValue,
    updatedAt: now.toISOString(),
  };
}

function formatLocalDate(date) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}
