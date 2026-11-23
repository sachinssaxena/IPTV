// @ts-ignore
import { Commands as ViewNativeCommands } from 'react-native/Libraries/Components/View/ViewNativeComponent';

export const TVCommands = {
  requestTVFocus: (node: any) => {
    if (!node) return;
    try {
      ViewNativeCommands.requestTVFocus(node);
    } catch {
      try {
        ViewNativeCommands.focus(node);
      } catch (e) {
        console.warn('requestTVFocus failed:', e);
      }
    }
  },
};
