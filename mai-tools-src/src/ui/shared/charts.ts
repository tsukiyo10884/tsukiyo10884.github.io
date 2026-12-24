import { Chart, registerables, type ChartConfiguration } from 'chart.js';
import annotation from 'chartjs-plugin-annotation';
import ChartDataLabels from 'chartjs-plugin-datalabels';

Chart.register(...registerables, annotation);

/** Svelte action：在 canvas 上畫圖，資料變動時重畫 */
export const chart = (canvas: HTMLCanvasElement, config: ChartConfiguration<any>) => {
    const draw = (next: ChartConfiguration<any>) => {
        Chart.defaults.color = '#203844';
        const instance = new Chart(canvas, { ...next, plugins: [ChartDataLabels] });
        canvas.style.backgroundColor = '#ffffff';
        return instance;
    };
    let instance = draw(config);
    return {
        update(next: ChartConfiguration<any>) {
            instance.destroy();
            instance = draw(next);
        },
        destroy: () => instance.destroy()
    };
};

/** rating 折線圖，第一筆(最新)特別標示 */
export const ratingLine = (
    labels: string[], values: number[],
    options: { tooltip?: (index: number) => string[]; hideDates?: boolean } = {}
): ChartConfiguration<'line'> => ({
    type: 'line',
    data: {
        labels,
        datasets: [{
            label: 'Rating',
            data: values,
            borderColor: '#0b4670',
            backgroundColor: '#0b4670',
            fill: false,
            tension: 0,
            borderWidth: 1,
            pointRadius: 3,
            pointBackgroundColor: values.map((_, i) => i === 0 ? 'white' : '#0b4670'),
            pointBorderColor: '#0b4670',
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
                ticks: { color: '#203844', font: { size: 12 }, padding: 15, maxTicksLimit: 10 }
            }
        },
        plugins: {
            legend: { display: false },
            datalabels: {
                color: ctx => ctx.dataIndex === 0 ? 'red' : '#0b4670',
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
                    latest: { type: 'line', yMin: values[0], yMax: values[0], borderColor: 'red', borderWidth: 1, drawTime: 'beforeDatasetsDraw' }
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
