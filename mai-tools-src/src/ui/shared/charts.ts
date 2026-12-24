import { Chart, registerables, type ChartConfiguration } from 'chart.js';
import annotation from 'chartjs-plugin-annotation';
import ChartDataLabels from 'chartjs-plugin-datalabels';

Chart.register(...registerables, annotation);

/** 圖表顏色。主題 css 用 --chart-* 變數覆寫，沒寫的用預設值 */
const DEFAULT_COLORS = {
    bg: '#ffffff',
    text: '#203844',
    grid: 'rgba(0, 0, 0, 0.1)',
    line: '#0b4670',
    highlight: '#ff0000',
    bar: '#ffc7f0',
    self: '#ff42b4'
};
export type ChartColors = typeof DEFAULT_COLORS;
export type ChartBuilder = (colors: ChartColors) => ChartConfiguration<any>;

const readColors = (element: Element): ChartColors => {
    const style = getComputedStyle(element);
    return Object.fromEntries(Object.entries(DEFAULT_COLORS)
        .map(([name, fallback]) => [name, style.getPropertyValue(`--chart-${name}`).trim() || fallback])) as ChartColors;
};

/** Svelte action：在 canvas 上畫圖，資料或主題變動時重畫 */
export const chart = (canvas: HTMLCanvasElement, build: ChartBuilder) => {
    const draw = () => {
        const colors = readColors(canvas);
        Chart.defaults.color = colors.text;
        Chart.defaults.borderColor = colors.grid;
        const instance = new Chart(canvas, { ...build(colors), plugins: [ChartDataLabels] });
        canvas.style.backgroundColor = colors.bg;
        return instance;
    };
    let instance = draw();
    const redraw = () => {
        instance.destroy();
        instance = draw();
    };
    // 換主題是改 <link> 的 href，新的 css 載入完才讀得到顏色
    const theme = document.getElementById('theme');
    theme?.addEventListener('load', redraw);
    return {
        update(next: ChartBuilder) {
            build = next;
            redraw();
        },
        destroy() {
            theme?.removeEventListener('load', redraw);
            instance.destroy();
        }
    };
};

/** rating 折線圖，第一筆(最新)特別標示 */
export const ratingLine = (
    labels: string[], values: number[],
    options: { tooltip?: (index: number) => string[]; hideDates?: boolean } = {}
) => (colors: ChartColors): ChartConfiguration<'line'> => ({
    type: 'line',
    data: {
        labels,
        datasets: [{
            label: 'Rating',
            data: values,
            borderColor: colors.line,
            backgroundColor: colors.line,
            fill: false,
            tension: 0,
            borderWidth: 1,
            pointRadius: 3,
            pointBackgroundColor: values.map((_, i) => i === 0 ? colors.bg : colors.line),
            pointBorderColor: colors.line,
            pointBorderWidth: 2
        }]
    },
    options: {
        responsive: true,
        layout: { padding: { right: 60, top: 40, bottom: 40 } },
        scales: {
            x: {
                type: 'category',
                grid: { display: false },
                reverse: true,
                ticks: options.hideDates ? { display: false } : { maxTicksLimit: 10 }
            },
            y: {
                beginAtZero: false,
                ticks: { color: colors.text, font: { size: 12 }, padding: 15, maxTicksLimit: 10 }
            }
        },
        plugins: {
            legend: { display: false },
            datalabels: {
                color: ctx => ctx.dataIndex === 0 ? colors.highlight : colors.line,
                align: ctx => ctx.dataIndex === 0 ? 'right' : 'bottom',
                offset: 2,
                font: { size: 12 },
                // 資料越多，標籤間隔越大(<=20 筆全部顯示)
                formatter: (value: number, ctx) => {
                    const total = ctx.dataset.data.length;
                    const step = total > 50 ? 5 : total > 40 ? 4 : total > 30 ? 3 : total > 20 ? 2 : 1;
                    return ctx.dataIndex % step === 0 ? value.toLocaleString() : null;
                }
            },
            annotation: {
                annotations: {
                    latest: { type: 'line', yMin: values[0], yMax: values[0], borderColor: colors.highlight, borderWidth: 1, drawTime: 'beforeDatasetsDraw' }
                }
            },
            ...(options.tooltip && {
                tooltip: {
                    displayColors: false,
                    callbacks: { title: () => '', label: ctx => options.tooltip!(ctx.dataIndex) }
                }
            })
        }
    }
});
