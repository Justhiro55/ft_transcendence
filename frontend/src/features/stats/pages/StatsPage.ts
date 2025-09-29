import { BasePage } from '@app/pages/BasePage.js';
import { Router } from '@app/router.js';
import { UserStore } from '@features/user/store/UserStore.js';
import { StatsStore } from '../store/StatsStore.js';
import { NotificationStore } from '@shared/store/NotificationStore.js';
import { Page } from '@shared/components/layout/Page.js';
import { Text } from '@shared/components/atoms/Text.js';
import type { StatsState } from '../types/stats.types.js';

export class StatsPage extends BasePage {
  private notificationStore: NotificationStore;
  private router: Router;
  private statsStore: StatsStore;
  private statsUnsubscribe: (() => void) | null = null;
  private currentView: 'overview' | 'history' = 'overview';
  private userId?: string; // 他ユーザーのID（未指定の場合は自分の統計）

  constructor(params?: Record<string, string>) {
    super();
    this.userId = params?.id;
    this.notificationStore = NotificationStore.getInstance();
    this.router = Router.getInstance();
    this.statsStore = StatsStore.getInstance();
  }

  protected createContent(): HTMLElement {
    return Page({
      className: 'bg-secondary-50',
      children: [this.createStatsSection()],
      includeFooter: false,
      onDestroy: () => this.unmount(),
    });
  }

  private createStatsSection(): HTMLElement {
    const statsSection = document.createElement('div');
    statsSection.className = 'flex h-full';
    statsSection.style.height = 'calc(100vh - 80px)';

    // サイドバー
    const sidebar = this.createSidebar();
    statsSection.appendChild(sidebar);

    // メインエリア
    const mainArea = this.createMainArea();
    statsSection.appendChild(mainArea);

    return statsSection;
  }

  private createSidebar(): HTMLElement {
    const sidebar = document.createElement('div');
    sidebar.className = 'w-80 bg-white border-r border-secondary-200 shadow-sm';

    // ヘッダー
    const header = document.createElement('div');
    header.className = 'p-6 border-b border-secondary-200 bg-primary-50';
    
    const title = document.createElement('h1');
    title.className = 'text-xl font-bold text-primary-900';
    title.textContent = this.userId ? 'ユーザー統計' : 'ゲーム統計';
    
    const subtitle = document.createElement('p');
    subtitle.className = 'text-sm text-primary-600 mt-1';
    subtitle.textContent = this.userId ? 'ユーザーの戦績を確認' : 'あなたの戦績を確認';
    
    header.appendChild(title);
    header.appendChild(subtitle);
    sidebar.appendChild(header);

    // ナビゲーション
    const nav = this.createNavigation();
    sidebar.appendChild(nav);

    // 戻るボタン
    const backSection = document.createElement('div');
    backSection.className = 'p-4 border-t border-secondary-200 mt-auto';
    
    const backButton = document.createElement('button');
    backButton.className = 'w-full px-4 py-2 text-sm text-secondary-600 hover:text-secondary-800 hover:bg-secondary-50 rounded-lg transition-colors flex items-center';
    backButton.innerHTML = `
      <svg class="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
      </svg>
      プロフィールに戻る
    `;
    backButton.onclick = () => {
      if (this.userId) {
        this.router.navigate(`/profile/${this.userId}`);
      } else {
        this.router.navigate('/profile');
      }
    };
    
    backSection.appendChild(backButton);
    sidebar.appendChild(backSection);

    return sidebar;
  }

  private createNavigation(): HTMLElement {
    const nav = document.createElement('nav');
    nav.className = 'p-4';

    const navItems = [
      { id: 'overview', label: '統計概要', icon: 'chart-bar' },
      { id: 'history', label: 'マッチ履歴', icon: 'clock' },
    ];

    navItems.forEach(item => {
      const button = document.createElement('button');
      button.className = `w-full flex items-center px-4 py-3 text-left text-sm rounded-lg transition-colors mb-2 ${
        this.currentView === item.id
          ? 'bg-primary-100 text-primary-900 font-medium'
          : 'text-secondary-600 hover:text-secondary-900 hover:bg-secondary-50'
      }`;
      
      const iconSvg = this.getIconSvg(item.icon);
      button.innerHTML = `${iconSvg}<span class="ml-3">${item.label}</span>`;
      
      button.onclick = () => this.switchView(item.id as 'overview' | 'history');
      nav.appendChild(button);
    });

    return nav;
  }

  private getIconSvg(iconName: string): string {
    const icons = {
      'chart-bar': `<svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
      </svg>`,
      'clock': `<svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>`
    };
    return icons[iconName as keyof typeof icons] || '';
  }

  private createMainArea(): HTMLElement {
    const mainArea = document.createElement('div');
    mainArea.className = 'flex-1 bg-white overflow-auto';
    mainArea.id = 'stats-main-area';

    return mainArea;
  }

  private switchView(view: 'overview' | 'history'): void {
    this.currentView = view;
    this.updateMainArea();
    this.updateNavigation();
  }

  private updateNavigation(): void {
    const nav = document.querySelector('nav');
    if (!nav) return;

    const buttons = nav.querySelectorAll('button');
    buttons.forEach((button, index) => {
      const isActive = (index === 0 && this.currentView === 'overview') ||
                      (index === 1 && this.currentView === 'history');
      
      if (isActive) {
        button.className = 'w-full flex items-center px-4 py-3 text-left text-sm rounded-lg transition-colors mb-2 bg-primary-100 text-primary-900 font-medium';
      } else {
        button.className = 'w-full flex items-center px-4 py-3 text-left text-sm rounded-lg transition-colors mb-2 text-secondary-600 hover:text-secondary-900 hover:bg-secondary-50';
      }
    });
  }

  private updateMainArea(): void {
    const mainArea = document.getElementById('stats-main-area');
    if (!mainArea) return;

    mainArea.innerHTML = '';

    if (this.currentView === 'overview') {
      mainArea.appendChild(this.createOverviewContent());
    } else {
      mainArea.appendChild(this.createHistoryContent());
    }
  }

  private createOverviewContent(): HTMLElement {
    const container = document.createElement('div');
    container.className = 'p-8';

    // ヘッダー
    const header = document.createElement('div');
    header.className = 'mb-8';
    
    const title = document.createElement('h2');
    title.className = 'text-2xl font-bold text-secondary-900 mb-2';
    title.textContent = '統計概要';
    
    const subtitle = document.createElement('p');
    subtitle.className = 'text-secondary-600';
    subtitle.textContent = 'あなたの全体的なゲーム成績';
    
    header.appendChild(title);
    header.appendChild(subtitle);
    container.appendChild(header);

    // 統計カード
    const statsGrid = document.createElement('div');
    statsGrid.className = 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6';

    const state = this.statsStore.getState();
    const stats = state.stats || { totalGames: 0, wins: 0, losses: 0, winRate: 0 };

    const statCards = [
      { label: '総試合数', value: stats.totalGames.toString(), color: 'blue' },
      { label: '勝利数', value: stats.wins.toString(), color: 'green' },
      { label: '敗北数', value: stats.losses.toString(), color: 'red' },
      { label: '勝率', value: `${stats.winRate.toFixed(1)}%`, color: 'purple' },
    ];

    statCards.forEach(stat => {
      const card = this.createStatCard(stat.label, stat.value, stat.color);
      statsGrid.appendChild(card);
    });

    container.appendChild(statsGrid);

    return container;
  }

  private createStatCard(label: string, value: string, color: string): HTMLElement {
    const colorClasses = {
      blue: 'bg-blue-50 text-blue-600 border-blue-200',
      green: 'bg-green-50 text-green-600 border-green-200',
      red: 'bg-red-50 text-red-600 border-red-200',
      purple: 'bg-purple-50 text-purple-600 border-purple-200',
    };

    const card = document.createElement('div');
    card.className = `p-6 rounded-lg border-2 ${colorClasses[color as keyof typeof colorClasses]}`;

    const valueEl = document.createElement('div');
    valueEl.className = 'text-3xl font-bold mb-2';
    valueEl.textContent = value;

    const labelEl = document.createElement('div');
    labelEl.className = 'text-sm font-medium opacity-75';
    labelEl.textContent = label;

    card.appendChild(valueEl);
    card.appendChild(labelEl);

    return card;
  }

  private createHistoryContent(): HTMLElement {
    const container = document.createElement('div');
    container.className = 'p-8';

    // ヘッダー
    const header = document.createElement('div');
    header.className = 'mb-8';
    
    const title = document.createElement('h2');
    title.className = 'text-2xl font-bold text-secondary-900 mb-2';
    title.textContent = 'マッチ履歴';
    
    const subtitle = document.createElement('p');
    subtitle.className = 'text-secondary-600';
    subtitle.textContent = '最近の試合結果';
    
    header.appendChild(title);
    header.appendChild(subtitle);
    container.appendChild(header);

    // 履歴リスト
    const state = this.statsStore.getState();
    
    if (state.isLoadingHistory) {
      const loading = document.createElement('div');
      loading.className = 'text-center py-12 text-secondary-500';
      loading.textContent = 'マッチ履歴を読み込み中...';
      container.appendChild(loading);
    } else if (state.matchHistory.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'text-center py-12 text-secondary-500';
      empty.textContent = 'まだ試合履歴がありません';
      container.appendChild(empty);
    } else {
      const historyList = document.createElement('div');
      historyList.className = 'space-y-4';
      
      state.matchHistory.forEach(match => {
        const matchCard = this.createMatchCard(match);
        historyList.appendChild(matchCard);
      });
      
      container.appendChild(historyList);
    }

    return container;
  }

  private createMatchCard(match: any): HTMLElement {
    const card = document.createElement('div');
    card.className = 'bg-white border border-secondary-200 rounded-lg p-6 shadow-sm';

    const resultColor = match.result === 'win' ? 'text-green-600' : 'text-red-600';
    const resultBg = match.result === 'win' ? 'bg-green-100' : 'bg-red-100';

    card.innerHTML = `
      <div class="flex items-center justify-between">
        <div class="flex-1">
          <div class="flex items-center space-x-4">
            <div class="text-sm text-secondary-500">
              ${new Date(match.date).toLocaleDateString('ja-JP')}
            </div>
            <div class="text-sm px-2 py-1 bg-secondary-100 text-secondary-600 rounded">
              ${match.gameType === 'tournament' ? 'トーナメント' : '1v1'}
            </div>
          </div>
          <div class="mt-2 font-medium text-secondary-900">
            vs ${match.opponent}
          </div>
        </div>
        <div class="text-right">
          <div class="text-lg font-bold text-secondary-900">
            ${match.userScore} - ${match.opponentScore}
          </div>
          <div class="text-sm px-3 py-1 rounded-full ${resultBg} ${resultColor} font-medium">
            ${match.result === 'win' ? '勝利' : '敗北'}
          </div>
        </div>
      </div>
    `;

    return card;
  }

  mount(target: HTMLElement): void {
    if (!UserStore.isAuthenticated()) {
      this.notificationStore.error('ログインが必要です。');
      this.router.navigate('/auth/login');
      return;
    }

    const content = this.createContent();
    this.element = content;
    target.appendChild(content);

    this.statsUnsubscribe = this.statsStore.subscribe(state => this.handleStatsUpdate(state));
    
    // 統計を読み込み（他ユーザーまたは自分）
    if (this.userId) {
      const userId = parseInt(this.userId);
      void this.statsStore.loadUserStats(userId);
      void this.statsStore.loadMatchHistory(userId);
    } else {
      const userState = UserStore.getState();
      if (userState.user?.id) {
        const userId = parseInt(userState.user.id);
        void this.statsStore.loadUserStats(userId);
        void this.statsStore.loadMatchHistory(userId);
      }
    }

    // 初期表示
    this.updateMainArea();
  }

  private handleStatsUpdate(state: StatsState): void {
    // 現在のビューを更新
    this.updateMainArea();
  }

  update(): void {
    // 必要に応じて実装
  }

  unmount(): void {
    if (this.statsUnsubscribe) {
      this.statsUnsubscribe();
    }
    this.statsStore.clearStats();
    if (this.element && this.element.parentNode) {
      this.element.parentNode.removeChild(this.element);
    }
    this.element = null;
  }
}