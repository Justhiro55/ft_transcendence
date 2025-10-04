import { Page } from '@shared/components/layout/Page.js';
import { Container } from '@shared/components/layout/Container.js';
import { Text } from '@shared/components/atoms/Text.js';
import { BasePage } from '@app/pages/BasePage.js';
import { UserStore } from '../../user/store/UserStore';
import { Router } from '../../../app/router.js';

import './InviteGamePage.css';

export class InviteGamePage extends BasePage {
  private inviteInfo: any = null;
  private loading: boolean = true;
  private error: string | null = null;
  private accepted: boolean = false;
  private token: string | null = null;
  private timerInterval: number | null = null;
  private tournamentExists: boolean = true;
  private inviterName: string = '不明';

  constructor(props?: { token?: string }) {
    super();
    this.token = props?.token ?? '';
  }

  unmount(): void {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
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
      const res = await fetch(`/livechat/api/chat/game-invite/${token}`, {
        headers: {
          Authorization: `Bearer ${jwt}`,
        },
      });
      console.log(res);

      if (!res.ok) throw new Error('招待情報の取得に失敗しました');
      const data = (await res.json()) as {
        success: boolean;
        message?: string;
        error?: string;
        debugInviteRes?: {
          gameInvite?: {
            props?: {
              inviterName?: string;
              inviterId?: number;
              tournamentName?: string;
              tournamentId?: number;
              status?: string;
              expiresAt?: string;
            };
          };
        };
      };
      console.log(data);
      this.inviteInfo = data as unknown as typeof this.inviteInfo;
      this.loading = false;

      // Check if tournament exists
      const tournamentId = data.debugInviteRes?.gameInvite?.props?.tournamentId;
      if (tournamentId) {
        await this.checkTournamentExists(tournamentId);
      }

      // Use inviter name from API response
      if (data.inviterName && typeof data.inviterName === 'string') {
        this.inviterName = data.inviterName;
      }

      this.startTimer();
      this.update();
    } catch (err: unknown) {
      this.error = err instanceof Error ? err.message : '不明なエラー';
      this.loading = false;
      this.update();
    }
  }

  private checkTournamentExists = async (tournamentId: number) => {
    try {
      const jwt = UserStore.getToken();
      const res = await fetch(
        `${import.meta.env.VITE_API_URL}/pingpong/api/tournaments/${tournamentId}`,
        {
          headers: {
            Authorization: `Bearer ${jwt}`,
          },
        }
      );
      this.tournamentExists = res.ok;
    } catch {
      this.tournamentExists = false;
    }
  };

  private startTimer = () => {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
    }
    this.timerInterval = window.setInterval(() => {
      this.update();
    }, 1000);
  };

  private formatTimeRemaining = (expiresAt: string): string => {
    const now = new Date();
    const expires = new Date(expiresAt);
    const diffSec = Math.max(
      0,
      Math.floor((expires.getTime() - now.getTime()) / 1000)
    );

    if (diffSec <= 0) return '0秒';

    if (diffSec < 60) {
      return `${diffSec}秒`;
    }

    const minutes = Math.floor(diffSec / 60);
    const seconds = diffSec % 60;
    return `${minutes}分${seconds}秒`;
  };

  private handleBack = () => {
    window.history.back();
  };

  private handleAccept = async () => {
    const token = this.token;
    try {
      const jwt = UserStore.getToken();
      const tournamentId =
        this.inviteInfo?.debugInviteRes?.gameInvite?.props?.tournamentId ?? '';
      const res = await fetch(`/livechat/api/chat/game-invite/accept`, {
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
      if (!res.ok || result.success === false) {
        throw new Error(result.error || '参加に失敗しました');
      }

      // If already accepted, redirect to tournament immediately
      if (result.error?.includes('already accepted')) {
        if (tournamentId) {
          Router.getInstance().navigate(`/tournament/${tournamentId}`);
        } else {
          Router.getInstance().navigate('/tournament');
        }
        return;
      }

      // Show success message briefly
      this.accepted = true;
      this.update();
      // Navigate to tournament page after a short delay
      setTimeout(() => {
        if (tournamentId) {
          Router.getInstance().navigate(`/tournament/${tournamentId}`);
        } else {
          Router.getInstance().navigate('/tournament');
        }
      }, 1500);
    } catch (err: unknown) {
      this.error = err instanceof Error ? err.message : '参加に失敗しました';
      this.update();
    }
  };

  update(): void {
    if (!this.element) return;
    const newElement = this.createPageElement();
    this.element.replaceWith(newElement);
    this.element = newElement;
  }

  private createPageElement(): HTMLElement {
    if (this.loading) {
      return Page({
        children: [
          Container({
            className: 'invite-game-content',
            children: [
              Text({
                as: 'h1',
                children: 'PONG TOURNAMENT',
                className: 'invite-title',
              }),
              Text({
                as: 'h2',
                children: '読み込み中...',
                className: 'invite-subtitle',
              }),
              Container({
                className: 'invite-loading-spinner',
                children: [
                  Text({
                    as: 'div',
                    children: '⏳',
                    className: 'spinner-icon',
                  }),
                ],
              }),
            ],
          }),
        ],
        className: 'invite-game-page',
      });
    }
    if (this.error) {
      return Page({
        children: [
          Container({
            className: 'invite-game-content',
            children: [
              Text({
                as: 'h1',
                children: 'PONG TOURNAMENT',
                className: 'invite-title',
              }),
              Text({
                as: 'h2',
                children: 'エラーが発生しました',
                className: 'invite-subtitle',
              }),
              Text({
                as: 'p',
                children: this.error,
                className: 'invite-status-error',
              }),
              Container({
                className: 'invite-buttons-container',
                children: [
                  (() => {
                    const backBtn = Container({
                      children: [Text({ as: 'span', children: '← 戻る' })],
                      className: 'invite-back-btn',
                    });
                    backBtn.addEventListener('click', this.handleBack);
                    return backBtn;
                  })(),
                ],
              }),
            ],
          }),
        ],
        className: 'invite-game-page',
      });
    }
    if (this.accepted) {
      return Page({
        children: [
          Container({
            className: 'invite-game-content',
            children: [
              Text({
                as: 'h1',
                children: 'PONG TOURNAMENT',
                className: 'invite-title',
              }),
              Text({
                as: 'h2',
                children: '参加しました！',
                className: 'invite-subtitle',
              }),
              Text({
                as: 'p',
                children: 'ゲーム画面へ遷移します...',
                className: 'invite-status-message',
              }),
            ],
          }),
        ],
        className: 'invite-game-page-accepted',
      });
    }
    if (!this.inviteInfo) {
      return Page({
        children: [Text({ as: 'p', children: '招待が見つかりません' })],
        className: 'invite-game-page',
      });
    }
    // Get props
    const props = this.inviteInfo?.debugInviteRes?.gameInvite?.props ?? {};

    // Calculate remaining time (only if not accepted)
    let expiresIn = '-';
    let timerClass = 'invite-timer';
    let isExpired = false;
    if (props.status !== 'accepted' && props.expiresAt) {
      expiresIn = this.formatTimeRemaining(props.expiresAt);
      const now = new Date();
      const expires = new Date(props.expiresAt);
      const diffSec = Math.max(
        0,
        Math.floor((expires.getTime() - now.getTime()) / 1000)
      );
      isExpired = diffSec <= 0;
      if (diffSec < 60 && !isExpired) {
        timerClass += ' warning';
      }
    }

    return Page({
      children: [
        Container({
          className: 'invite-game-content',
          children: [
            Text({
              as: 'h1',
              children: 'PONG TOURNAMENT',
              className: 'invite-title',
            }),
            Container({
              className: 'invite-game-info',
              children: [
                Text({
                  as: 'h2',
                  children: 'ゲーム招待',
                  className: 'invite-subtitle',
                }),
                Text({ as: 'p', children: `招待者: ${this.inviterName}` }),
                Text({
                  as: 'p',
                  children: `トーナメント: ${this.inviteInfo.tournamentName ?? props.tournamentId}`,
                }),
                Text({
                  as: 'p',
                  children: `ステータス: ${props.status ?? '不明'}`,
                }),
                // Show time only if not accepted
                ...(props.status !== 'accepted'
                  ? [
                      Text({
                        as: 'p',
                        children: `残り時間: ${expiresIn}`,
                        className: timerClass,
                      }),
                    ]
                  : []),

                // Show status if tournament doesn't exist
                ...(this.tournamentExists
                  ? []
                  : [
                      Text({
                        as: 'p',
                        children: 'トーナメントが存在しません',
                        className: 'invite-status-error',
                      }),
                    ]),
              ],
            }),

            // Always show back button, show accept button only if tournament exists and not expired
            Container({
              className: 'invite-buttons-container',
              children: [
                (() => {
                  const backBtn = Container({
                    children: [Text({ as: 'span', children: '← 戻る' })],
                    className: 'invite-back-btn',
                  });
                  backBtn.addEventListener('click', this.handleBack);
                  return backBtn;
                })(),
                // Show accept button only if tournament exists and not expired
                ...(this.tournamentExists && !isExpired
                  ? [
                      (() => {
                        const btn = Container({
                          children: [
                            Text({ as: 'span', children: '参加する' }),
                          ],
                          className: 'invite-accept-btn',
                        });
                        btn.addEventListener(
                          'click',
                          () => void this.handleAccept()
                        );
                        return btn;
                      })(),
                    ]
                  : []),
              ],
            }),

            // Show expired message if time is up
            ...(isExpired
              ? [
                  Text({
                    as: 'p',
                    children: '招待の有効期限が切れました',
                    className: 'invite-status-error',
                  }),
                ]
              : []),
          ],
        }),
      ],
    });
  }
}
