import { IconNames } from '../../shared/components/atoms/constants/Icon.constant.js';

import GamepadUrl from '../../assets/icons/gamepad.svg?url';
import KeyUrl from '../../assets/icons/key.svg?url';
import PingPongUrl from '../../assets/icons/ping-pong.svg?url';
import RocketUrl from '../../assets/icons/rocket.svg?url';
import TrophyUrl from '../../assets/icons/trophy.svg?url';
// Add more as needed

export const SvgIconUrls: Record<keyof typeof IconNames, string> = {
  gamepad: GamepadUrl,
  key: KeyUrl,
  'ping-pong': PingPongUrl,
  pong: PingPongUrl,
  rocket: RocketUrl,
  trophy: TrophyUrl,
  // ...add more mappings as needed
};
