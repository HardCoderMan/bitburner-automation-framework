export const theme = Object.freeze({background:'#101410',panel:'#18201b',border:'#34453a',text:'#c4d0c6',muted:'#94a398',accent:'#00afaf',success:'#00af5f',warning:'#d7af5f',error:'#d75f5f'});

// Scoped to BAF pages; retain a visible focus indicator for keyboard users.
export const focusCss = '.baf-ui button:focus,.baf-ui input:focus,.baf-ui select:focus,.baf-ui a:focus{outline:2px solid '+theme.accent+' !important;outline-offset:2px !important;box-shadow:none !important;} .baf-ui button:focus:not(:focus-visible),.baf-ui a:focus:not(:focus-visible){outline:none !important;}';
