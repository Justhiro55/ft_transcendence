export type TabType = 'messages' | 'friends';

export interface TabNavigationCallbacks {
  onTabChange: (tab: TabType) => void;
}

export class TabNavigation {
  private element: HTMLElement;
  private activeTab: TabType = 'messages';
  private callbacks: TabNavigationCallbacks;

  constructor(callbacks: TabNavigationCallbacks) {
    this.callbacks = callbacks;
    this.element = this.createElement();
  }

  private createElement(): HTMLElement {
    const container = document.createElement('div');
    container.className = 'flex border-b border-secondary-200 bg-secondary-50';

    this.renderTabs(container);
    return container;
  }

  private renderTabs(container: HTMLElement): void {
    container.innerHTML = '';

    const tabs = [
      { key: 'messages' as TabType, label: 'Messages', icon: '💬' },
      { key: 'friends' as TabType, label: 'Friends', icon: '👥' }
    ];

    tabs.forEach(tab => {
      const tabButton = document.createElement('button');
      const isActive = this.activeTab === tab.key;
      
      tabButton.className = `flex-1 flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium transition-colors ${
        isActive
          ? 'text-primary-600 border-b-2 border-primary-600 bg-white'
          : 'text-secondary-500 hover:text-secondary-700 hover:bg-secondary-100'
      }`;

      tabButton.innerHTML = `
        <span class="text-base">${tab.icon}</span>
        <span>${tab.label}</span>
      `;

      tabButton.onclick = () => this.switchTab(tab.key);
      container.appendChild(tabButton);
    });
  }

  private switchTab(tab: TabType): void {
    if (this.activeTab !== tab) {
      this.activeTab = tab;
      this.renderTabs(this.element);
      this.callbacks.onTabChange(tab);
    }
  }

  public getElement(): HTMLElement {
    return this.element;
  }

  public getActiveTab(): TabType {
    return this.activeTab;
  }

  public setActiveTab(tab: TabType): void {
    this.switchTab(tab);
  }
}