let championshipsChartCanvas = document.getElementById("championships-chart").getContext("2d");
let cupsChartCanvas = document.getElementById("cups-chart").getContext("2d");

let championshipsChartTitleElement = document.getElementById("championships-chart-title");
let cupsChartTitleElement = document.getElementById("cups-chart-title");

let championshipsTeamsToIndexInData = {};
let championshipsIndexToTeamsInData = {};

let cupsTeamsToIndexInData = {};
let cupsIndexToTeamsInData = {};

const FONT_FAMILY = "'Assistant', 'Segoe UI', sans-serif";
const LIGHT_TINT = [245, 242, 234];
const FALLBACK_TEAM_COLOR = [120, 116, 110, 1];
const DIMMED_BAR_ALPHA = 0.3;

Chart.defaults.color = '#A39D92';
Chart.defaults.font.family = FONT_FAMILY;
Chart.defaults.font.size = 15;
Chart.register(ChartDataLabels);

var graphOptions = {
    maintainAspectRatio: false,
    animation: {
        duration: 400
    },
    animations: {
        colors: {
            type: 'color',
            properties: ['backgroundColor', 'borderColor'],
            duration: 200
        }
    },
    plugins: {
        legend: {
            display: false
        },
        title: {
            display: false
        },
        datalabels: {
            align: 'end',
            anchor: 'end',
            borderRadius: 6,
            color: '#EDE9E0',
            font: {
                family: FONT_FAMILY,
                weight: '700',
                size: 16
            },
            offset: 6,
            padding: 4,
            textAlign: 'center'
        },
        tooltip: {
            callbacks: {
                label: context => {
                    const years = context.chart.titleYears[context.label] || [];
                    return [
                        `${context.dataset.label}: ${context.parsed.y}`,
                        `שנים: ${years.join(', ')}`
                    ];
                }
            }
        }
    },
    layout: {
        padding: {top: 28, bottom: 6, left: 12, right: 12}
    },
    datasets: {
        bar: {
            borderRadius: 6,
            borderSkipped: false,
            maxBarThickness: 48,
            categoryPercentage: 0.7
        }
    },
    scales: {
        y: {
            beginAtZero: true,
            ticks: {
                display: false
            },
            grid: {
                display: false,
                drawBorder: false
            },
            border: {
                display: false
            }
        },
        x: {
            reverse: false,
            grid: {
                display: false,
                drawBorder: false
            },
            border: {
                display: false
            },
            ticks: {
                color: '#A39D92',
                autoSkip: false,
                padding: 6,
                minRotation: 0,
                maxRotation: 90,
                font: {
                    family: FONT_FAMILY,
                    weight: '600',
                    size: 12
                }
            }
        }
    }
}

function softenColor(color) {
    const match = /rgba?\(([^)]+)\)/.exec(color);
    if (!match) {
        return color;
    }
    const [r, g, b, a = 1] = match[1].split(',').map(part => parseFloat(part));
    const mix = 0.12;
    const blend = (channel, base) => Math.round(channel + (base - channel) * mix);
    return `rgba(${blend(r, LIGHT_TINT[0])}, ${blend(g, LIGHT_TINT[1])}, ${blend(b, LIGHT_TINT[2])}, ${a})`;
}

function dimColor(color) {
    const match = /rgba?\(([^)]+)\)/.exec(color);
    if (!match) {
        return color;
    }
    const [r, g, b] = match[1].split(',').map(part => parseFloat(part));
    return `rgba(${r}, ${g}, ${b}, ${DIMMED_BAR_ALPHA})`;
}


function getTeamColor(teamsToColors, teamsData, dataIndex) {
    return teamsToColors[teamsData[dataIndex]] || `rgba(${FALLBACK_TEAM_COLOR.join(', ')})`;
}

function getTeamColors(teamsToColors, teamsData, dataIndex) {
    return softenColor(getTeamColor(teamsToColors, teamsData, dataIndex));
}

function createChart(canvas, label, teamsToColors, teamsData) {
    let chart = new Chart(canvas, {
        type: 'bar',
        data: {
            labels: [],
            datasets: [{
                label: label,
                data: [],
                backgroundColor: context => {
                    const color = getTeamColors(teamsToColors, teamsData, context.dataIndex);
                    const highlightedTeam = context.chart.highlightedTeam;
                    if (!highlightedTeam) {
                        return color;
                    }
                    const isHighlighted = teamsData[context.dataIndex] === highlightedTeam;
                    return isHighlighted ? getTeamColor(teamsToColors, teamsData, context.dataIndex) : dimColor(color);
                },
                borderColor: '#EDE9E0',
                borderWidth: context => {
                    const highlightedTeam = context.chart.highlightedTeam;
                    return highlightedTeam && teamsData[context.dataIndex] === highlightedTeam ? 2 : 0;
                },
                hoverBackgroundColor: context => {
                    return getTeamColor(teamsToColors, teamsData, context.dataIndex)
                },
                hoverBorderColor: '#EDE9E0',
                hoverBorderWidth: 2
            }]
        },
        options: graphOptions
    });

    chart.titleYears = {};
    chart.highlightedTeam = null;

    return [
        chart,
        chart.data.labels,
        chart.data.datasets[0].data
    ];
}

function populateChart(chart, chartLabels, chartData, year, titleHolder, indexedData, titlePluralHebrewName, chartTitleElement) {
    if (titleHolder) {
        if (indexedData.hasOwnProperty(titleHolder)) {
            chartData[indexedData[titleHolder]] += 1;
        } else {
            chartLabels.push(titleHolder);
            let teamIndex = chartLabels.length - 1;
            indexedData[titleHolder] = teamIndex;
            chartData[teamIndex] = 1;
        }

        (chart.titleYears[titleHolder] = chart.titleYears[titleHolder] || []).push(year);
    }

    chartTitleElement.innerHTML = `מספר ${titlePluralHebrewName} בתום עונת ${year}`;

    let sortableTempDict = Object.fromEntries(chartLabels.map((_, i) => [chartLabels[i], chartData[i]]));
    let sortedData = Object.entries(sortableTempDict).sort(([, a], [, b]) => b - a).reduce((r, [k, v]) => ({ ...r, [k]: v }), {});
    chart.data.labels = [];
    chart.data.datasets[0].data = [];
    for (const [team, numberOfTitles] of Object.entries(sortedData)) {
        chart.data.labels.push(team);
        chart.data.datasets[0].data.push(numberOfTitles);
        indexedData[chart.data.labels.length - 1] = team;
    }

    chart.update();
}

function linkChartsByTeam(firstChart, secondChart) {
    const charts = [firstChart, secondChart];

    const highlightTeam = team => {
        charts.forEach(chart => chart.highlightedTeam = team);
        charts.forEach(chart => chart.update());
    };

    for (const sourceChart of charts) {
        sourceChart.canvas.addEventListener('mousemove', event => {
            const [hoveredBar] = sourceChart.getElementsAtEventForMode(event, 'nearest', { intersect: true }, false);
            const team = (hoveredBar && sourceChart.data.labels[hoveredBar.index]) || null;

            if (firstChart.highlightedTeam === team) {
                return;
            }

            highlightTeam(team);
        });

        sourceChart.canvas.addEventListener('mouseleave', () => {
            if (firstChart.highlightedTeam !== null) {
                highlightTeam(null);
            }
        });
    }
}

async function iterateYears(data) {

    let yearsToTeams = data["titles"];
    let teamsToColors = data["teams_colors"];
    
    let [ championshipsChart, championshipsChartLabels, championshipsChartData ] = createChart(championshipsChartCanvas, 'מספר אליפויות', teamsToColors, championshipsIndexToTeamsInData);
    let [ cupsChart, cupsChartLabels, cupsChartData ] = createChart(cupsChartCanvas, 'מספר גביעים', teamsToColors, cupsIndexToTeamsInData);

    linkChartsByTeam(championshipsChart, cupsChart);

    const timer = ms => new Promise(res => setTimeout(res, ms));

    let {fromYear, toYear} = getQueryParams();

    for (const [year, yearData] of Object.entries(yearsToTeams)) {

        if ((fromYear && year < fromYear) || (toYear && year > toYear)) {
            continue;
        }   

        populateChart(championshipsChart, championshipsChartLabels, championshipsChartData, year, yearData["champion"], championshipsIndexToTeamsInData, "אליפויות", championshipsChartTitleElement);

        populateChart(cupsChart, cupsChartLabels, cupsChartData, year, yearData["cup"], cupsIndexToTeamsInData, "גביעים", cupsChartTitleElement);

        await timer(750);
    }
}


function loadData() {
    iterateYears(data);
}


function getQueryParams() {
       let queryParams = window.location.search.substring(1).split("&");
       let params = {};
       for (let queryParam of queryParams ) {
               let [key, value] =queryParam.split("=");
               params[key] = value
               
       }
       return params;
}
