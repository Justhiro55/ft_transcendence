import { IconNames } from '../../shared/components/atoms/constants/Icon.constant.js';

import GamepadUrl from '../../assets/icons/gamepad.svg?url';
import PingPongUrl from '../../assets/icons/ping-pong.svg?url';
import RocketUrl from '../../assets/icons/rocket.svg?url';
import TrophyUrl from '../../assets/icons/trophy.svg?url';
import WavingHandUrl from '../../assets/icons/waving-hand.svg?url';

export const SvgIconUrls: Partial<Record<keyof typeof IconNames, string>> = {
  gamepad: GamepadUrl,
  pong: PingPongUrl,
  rocket: RocketUrl,
  trophy: TrophyUrl,
  wavingHand: WavingHandUrl,
};
