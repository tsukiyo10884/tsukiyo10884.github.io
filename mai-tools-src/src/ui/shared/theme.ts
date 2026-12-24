export const THEMES = ['translucent', 'modern', 'cute_pink', 'cute_blue', 'fabric_board', 'default'];

const link = () => document.getElementById('theme') as HTMLLinkElement;
export const currentTheme = () => link().getAttribute('href')!.replace('css/', '').replace('.css', '');

export const setTheme = (name: string): string => {
    const theme = THEMES.includes(name) ? name : 'default';
    link().setAttribute('href', `css/${theme}.css`);
    return theme;
};

export const nextTheme = () => setTheme(THEMES[(THEMES.indexOf(currentTheme()) + 1) % THEMES.length]);
