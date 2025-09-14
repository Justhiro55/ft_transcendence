import type { StatsState, UserStats, MatchHistory } from '../types/stats.types.js';
import { api } from '@shared/utils/api.js';

class StatsStore {
  private static instance: StatsStore;
  private state: StatsState = {
    stats: null,
    matchHistory: [],
    isLoadingStats: false,
    isLoadingHistory: false,
    statsError: null,
    historyError: null,
  };
  private listeners: ((state: StatsState) => void)[] = [];

  static getInstance(): StatsStore {
    if (!StatsStore.instance) {
      StatsStore.instance = new StatsStore();
    }
    return StatsStore.instance;
  }

  subscribe(listener: (state: StatsState) => void): () => void {
    this.listeners.push(listener);
    return () => {
      const index = this.listeners.indexOf(listener);
      if (index > -1) {
        this.listeners.splice(index, 1);
      }
    };
  }

  getState(): StatsState {
    return { ...this.state };
  }

  private setState(newState: Partial<StatsState>): void {
    this.state = { ...this.state, ...newState };
    this.listeners.forEach(listener => listener(this.state));
  }

  async loadUserStats(userId: number): Promise<void> {
    this.setState({ isLoadingStats: true, statsError: null });
    
    try {
      const response = await api.get(`/api/stats/users/${userId}/stats`);
      const stats: UserStats = response.data;
      this.setState({ stats, isLoadingStats: false });
    } catch (error) {
      this.setState({
        statsError: error instanceof Error ? error.message : 'Unknown error',
        isLoadingStats: false,
      });
    }
  }

  async loadMatchHistory(userId: number): Promise<void> {
    this.setState({ isLoadingHistory: true, historyError: null });
    
    try {
      const response = await api.get(`/api/stats/users/${userId}/match-history`);
      const matchHistory: MatchHistory[] = response.data;
      this.setState({ matchHistory, isLoadingHistory: false });
    } catch (error) {
      this.setState({
        historyError: error instanceof Error ? error.message : 'Unknown error',
        isLoadingHistory: false,
      });
    }
  }

  clearStats(): void {
    this.setState({
      stats: null,
      matchHistory: [],
      statsError: null,
      historyError: null,
    });
  }
}

export { StatsStore };