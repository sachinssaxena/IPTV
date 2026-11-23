export const TVCommands = {
  requestTVFocus: (node: any) => {
    if (!node) return;
    try {
      if (typeof node.focus === 'function') {
        node.focus();
      }
    } catch {}
  },
};
