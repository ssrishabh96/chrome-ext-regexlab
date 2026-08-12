/**
 * RegexLab — Engagement Tracker
 * Lightweight usage-analytics module (100% local, no external calls).
 * Tracks feature adoption, session patterns, and retention signals.
 */

const EngagementTracker = {
  STORAGE_KEY: 'regexlab_engagement',

  async getData() {
    const result = await chrome.storage.local.get(this.STORAGE_KEY);
    return result[this.STORAGE_KEY] || {
      installDate: null,
      totalOpens: 0,
      totalTests: 0,
      totalMatches: 0,
      totalSaves: 0,
      totalCodeGens: 0,
      totalCopies: 0,
      sessionsPerDay: {},
      featureUsage: {
        test: 0, replace: 0, code_gen: 0, library: 0,
        cheatsheet: 0, save_pattern: 0, load_pattern: 0,
        export: 0, history: 0, flags: 0, groups: 0,
        context_menu: 0, keyboard_shortcut: 0,
        highlight_page: 0, settings: 0
      },
      streaks: {
        current: 0,
        longest: 0,
        lastActiveDate: null
      },
      milestones: {
        first_test: false,
        tenth_test: false,
        hundredth_test: false,
        first_save: false,
        first_code_gen: false,
        first_replace: false,
        used_all_features: false,
        week_streak: false,
        power_user: false
      }
    };
  },

  async save(data) {
    await chrome.storage.local.set({ [this.STORAGE_KEY]: data });
  },

  async trackOpen() {
    const data = await this.getData();
    data.totalOpens++;

    const today = new Date().toISOString().split('T')[0];
    data.sessionsPerDay[today] = (data.sessionsPerDay[today] || 0) + 1;

    // Streak tracking
    if (data.streaks.lastActiveDate !== today) {
      const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
      if (data.streaks.lastActiveDate === yesterday) {
        data.streaks.current++;
      } else if (data.streaks.lastActiveDate) {
        data.streaks.current = 1;
      } else {
        data.streaks.current = 1;
      }
      data.streaks.longest = Math.max(data.streaks.longest, data.streaks.current);
      data.streaks.lastActiveDate = today;
      if (data.streaks.current >= 7) data.milestones.week_streak = true;
    }

    await this.save(data);
    return data;
  },

  async trackFeature(feature) {
    const data = await this.getData();
    if (data.featureUsage[feature] !== undefined) {
      data.featureUsage[feature]++;
    }

    // Milestone checks
    const allUsed = Object.values(data.featureUsage).filter(v => v > 0).length;
    if (allUsed >= 10) data.milestones.power_user = true;
    if (allUsed >= Object.keys(data.featureUsage).length) data.milestones.used_all_features = true;

    await this.save(data);
  },

  async trackTest(count) {
    const data = await this.getData();
    data.totalTests = count;
    if (count >= 1) data.milestones.first_test = true;
    if (count >= 10) data.milestones.tenth_test = true;
    if (count >= 100) data.milestones.hundredth_test = true;
    await this.save(data);
  },

  async setInstallDate() {
    const data = await this.getData();
    if (!data.installDate) {
      data.installDate = new Date().toISOString();
      await this.save(data);
    }
  },

  async getRetentionSummary() {
    const data = await this.getData();
    const installDate = data.installDate ? new Date(data.installDate) : new Date();
    const daysSinceInstall = Math.floor((Date.now() - installDate.getTime()) / 86400000);
    const activeDays = Object.keys(data.sessionsPerDay).length;

    return {
      daysSinceInstall,
      activeDays,
      retentionRate: daysSinceInstall > 0 ? Math.round((activeDays / daysSinceInstall) * 100) : 100,
      currentStreak: data.streaks.current,
      longestStreak: data.streaks.longest,
      avgSessionsPerDay: activeDays > 0 ? Math.round(data.totalOpens / activeDays * 10) / 10 : 0,
      milestones: data.milestones
    };
  }
};

if (typeof window !== 'undefined') {
  window.EngagementTracker = EngagementTracker;
}
