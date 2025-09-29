import { Page } from '@shared/components/layout/Page.js';
import { Container } from '@shared/components/layout/Container.js';
import { Section } from '@shared/components/layout/Section.js';
import { Text } from '@shared/components/atoms/Text.js';
import { BasePage } from '@app/pages/BasePage.js';
import { UserStore } from '../../user/store/UserStore';

import './InviteGamePage.css';

export class InviteGamePage extends BasePage {
  private inviteInfo: any = null;
  private loading: boolean = true;
  private error: string | null = null;
  private accepted: boolean = false;
  private token: string | null = null;

  constructor(props?: { token?: string }) {
    super();
    this.token = props?.token ?? '';
  }

  unmount(): void {
    this.element?.remove();
    this.element = null;
  }

  async mount(target: HTMLElement): Promise<void> {
    this.loading = true;
    this.error = null;
    this.accepted = false;
    this.element = this.createPageElement();
    target.appendChild(this.element);

    const token = this.token;
    console.log('InviteGamePage token:', token, 'props:', this.token);
    const jwt = UserStore.getToken();
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/livechat/api/chat/game-invite/${token}`, {
        headers: {
          Authorization: `Bearer ${jwt}`,
        },
      });
      console.log(res);

      if (!res.ok) throw new Error('招待情報の取得に失敗しました');
      const data = await res.json();
      console.log(data);
      this.inviteInfo = data;
      this.loading = false;
      this.update();
    } catch (err: any) {
      this.error = err.message;
      this.loading = false;
      this.update();
    }
  }

  private handleAccept = async () => {
    const token = this.token;
    try {
      const jwt = UserStore.getToken();
      const tournamentId = this.inviteInfo?.debugInviteRes?.gameInvite?.props?.tournamentId ?? '';
      const res = await fetch(`${import.meta.env.VITE_API_URL}/livechat/api/chat/game-invite/accept`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${jwt}`,
        },
        body: JSON.stringify({ token, tournamentId }),
      });
      console.log('accept response:', res);
      const result = await res.json();
      console.log('accept result:', result);
      if (!res.ok || result.success === false) throw new Error(result.error || '参加に失敗しました');
      this.accepted = true;
      this.update();
    } catch (err: any) {
      this.error = err?.message || (err?.error ?? '参加に失敗しました');
      this.update();
    }
  };

  update(): void {
    if (!this.element) return;
    this.element.replaceWith(this.createPageElement());
    this.element = this.createPageElement();
  }

  private createPageElement(): HTMLElement {
    if (this.loading) {
      return Page({ children: [Text({ as: 'p', children: '読み込み中...' })], className: 'invite-game-page' });
    }
    if (this.error) {
      return Page({ children: [Text({ as: 'p', children: this.error, className: 'error' })], className: 'invite-game-page' });
    }
    if (this.accepted) {
      return Page({ children: [Text({ as: 'p', children: '参加しました！ゲーム画面へ遷移します...' })], className: 'invite-game-page' });
    }
    if (!this.inviteInfo) {
      return Page({ children: [Text({ as: 'p', children: '招待が見つかりません' })], className: 'invite-game-page' });
    }
    // props参照
    const props = this.inviteInfo?.debugInviteRes?.gameInvite?.props ?? {};

    // 残り時間計算
    let expiresIn = '-';
    if (props.expiresAt) {
      const now = new Date();
      const expires = new Date(props.expiresAt);
      const diffSec = Math.max(0, Math.floor((expires.getTime() - now.getTime()) / 1000));
      expiresIn = `${Math.floor(diffSec / 60)}分${diffSec % 60}秒`;
    }

    return Page({
      children: [
        Section({
          className: 'invite-game-section',
          children: [
            Text({ as: 'h1', children: 'PONG TOURNAMENT', className: 'invite-title' }),
            Container({
              className: 'invite-game-info',
              children: [
                Text({ as: 'h2', children: 'ゲーム招待', className: 'invite-subtitle' }),
                Text({ as: 'p', children: `招待者: ${this.inviteInfo.inviterName ?? props.inviterId}` }),
                Text({ as: 'p', children: `トーナメント: ${this.inviteInfo.tournamentName ?? props.tournamentId}` }),
                Text({ as: 'p', children: `ステータス: ${props.status ?? this.inviteInfo.status}` }),
                Text({ as: 'p', children: `残り時間: ${expiresIn}` }),
              ],
            }),
            // ゲームイメージ部分を削除
            (() => {
              const btn = Container({
                children: [Text({ as: 'span', children: '参加する' })],
                className: 'invite-accept-btn',
              });
              btn.addEventListener('click', this.handleAccept);
              return btn;
            })(),
          ],
        }),
      ],
    });
  }
}
