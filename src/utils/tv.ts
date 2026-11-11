import { TVFocusGuideView, useTVEventHandler } from 'react-native';

export interface TVHWEvent {
  readonly eventType: string;
  readonly eventKeyAction?: number | string;
  readonly tag?: number;
  readonly target?: number;
}

export { TVFocusGuideView, useTVEventHandler };
