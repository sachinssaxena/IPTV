import React, { useEffect } from 'react';
import { View, ViewProps } from 'react-native';

export interface TVHWEvent {
  readonly eventType: string;
  readonly eventKeyAction?: number | string;
  readonly tag?: number;
  readonly target?: number;
}

interface WebFocusGuideProps extends ViewProps {
  enabled?: boolean;
  autoFocus?: boolean;
  trapFocusUp?: boolean;
  trapFocusDown?: boolean;
  trapFocusLeft?: boolean;
  trapFocusRight?: boolean;
  onFocusEnter?: () => void;
  onFocusLeave?: () => void;
}

export function TVFocusGuideView({
  children,
  enabled: _enabled,
  autoFocus: _autoFocus,
  trapFocusUp: _trapFocusUp,
  trapFocusDown: _trapFocusDown,
  trapFocusLeft: _trapFocusLeft,
  trapFocusRight: _trapFocusRight,
  onFocusEnter: _onFocusEnter,
  onFocusLeave: _onFocusLeave,
  ...rest
}: WebFocusGuideProps) {
  return React.createElement(View, rest, children);
}

const KEY_TO_TV_EVENT: Record<string, string> = {
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowUp: 'up',
  ArrowDown: 'down',
  Enter: 'select',
  Escape: 'menu',
  PageUp: 'channelUp',
  PageDown: 'channelDown',
};

export function useTVEventHandler(handleEvent: (evt: TVHWEvent) => void) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const activeTag = document.activeElement?.tagName?.toLowerCase();
      if (activeTag === 'input' || activeTag === 'textarea') {
        return;
      }
      const mapped = KEY_TO_TV_EVENT[e.key];
      if (mapped) {
        // Match Android ReactAndroidHWInputDeviceHelper (eventKeyAction: 1)
        handleEvent({ eventType: mapped, eventKeyAction: 1 });
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [handleEvent]);
}
