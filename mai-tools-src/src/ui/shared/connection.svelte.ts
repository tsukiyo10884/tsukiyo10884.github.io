import { listen, type Message } from '../../protocol';

/** 各工具頁共用：連線中、錯誤、警告的顯示狀態 */
export const connect = (waiting: string, connecting: string, handle: (message: Message) => void) => {
    const state = $state({ message: waiting, error: '', warnings: [] as string[] });
    listen(message => {
        if (message.type === 'init') state.message = connecting;
        else if (message.type === 'error') state.error = message.payload;
        else if (message.type === 'warning') state.warnings.push(...message.payload);
        else handle(message);
    });
    return state;
};
