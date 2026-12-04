import http from 'k6/http';
import { check, group, sleep } from 'k6';
import { Counter, Rate, Trend } from 'k6/metrics';

const BASE_URL = (__ENV.BASE_URL || 'https://quickpizza.grafana.com').replace(
  /\/+$/,
  '',
);
const QUICKPIZZA_TOKEN = __ENV.QUICKPIZZA_TOKEN || 'abcdef0123456789';
const PROFILE = (__ENV.K6_PROFILE || 'smoke').toLowerCase();

const landingConfigDuration = new Trend('qp_landing_config_ms', true);
const quotesDuration = new Trend('qp_quotes_ms', true);
const pizzaRecommendDuration = new Trend('qp_pizza_recommend_ms', true);
const e2eFlowSuccessRate = new Rate('qp_e2e_flow_success_rate');
const pizzasGeneratedTotal = new Counter('qp_pizzas_generated_total');

const SUMMARY_TREND_STATS = ['avg', 'min', 'med', 'max', 'p(90)', 'p(95)', 'p(99)'];

const SMOKE_OPTIONS = {
  summaryTrendStats: SUMMARY_TREND_STATS,
  scenarios: {
    quickpizza_smoke: {
      executor: 'constant-vus',
      vus: 1,
      duration: '10s',
      gracefulStop: '3s',
    },
  },
  thresholds: {
    checks: ['rate==1.0'],
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<2000', 'p(99)<3500'],
    qp_landing_config_ms: ['p(95)<2000'],
    qp_quotes_ms: ['p(95)<2000'],
    qp_pizza_recommend_ms: ['p(95)<2000'],
    qp_e2e_flow_success_rate: ['rate==1.0'],
  },
};

const MODERATE_LOAD_OPTIONS = {
  summaryTrendStats: SUMMARY_TREND_STATS,
  scenarios: {
    quickpizza_moderate_load: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: '10s', target: 3 }, // Ramp-up suave: 0 -> 3 VUs
        { duration: '20s', target: 5 }, // Carga moderada sostenida: 5 VUs
        { duration: '5s', target: 0 }, // Ramp-down controlado: 5 -> 0 VUs
      ],
      gracefulRampDown: '3s',
    },
  },
  thresholds: {
    checks: ['rate>=0.99'],
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<2500', 'p(99)<4000'],
    qp_landing_config_ms: ['p(95)<2000'],
    qp_quotes_ms: ['p(95)<2000'],
    qp_pizza_recommend_ms: ['p(95)<2500'],
    qp_e2e_flow_success_rate: ['rate>=0.99'],
  },
};

export const options =
  PROFILE === 'load' ? MODERATE_LOAD_OPTIONS : SMOKE_OPTIONS;

const PIZZA_PROFILES = [
  {
    maxCaloriesPerSlice: 500,
    mustBeVegetarian: false,
    excludedIngredients: ['pepperoni'],
    excludedTools: ['knife'],
    maxNumberOfToppings: 6,
    minNumberOfToppings: 2,
  },
  {
    maxCaloriesPerSlice: 650,
    mustBeVegetarian: true,
    excludedIngredients: [],
    excludedTools: [],
    maxNumberOfToppings: 5,
    minNumberOfToppings: 3,
  },
  {
    maxCaloriesPerSlice: 800,
    mustBeVegetarian: false,
    excludedIngredients: ['anchovies'],
    excludedTools: [],
    maxNumberOfToppings: 7,
    minNumberOfToppings: 2,
  },
];

export default function quickPizzaFlow() {
  let flowOk = true;

  group('01_Landing_And_Config', () => {
    const homeRes = http.get(`${BASE_URL}/`, {
      tags: { endpoint: 'GET_home' },
    });
    landingConfigDuration.add(homeRes.timings.duration);

    const homeChecks = check(homeRes, {
      'GET / responde 200': (r) => r.status === 200,
      'GET / entrega HTML QuickPizza': (r) =>
        String(r.headers['Content-Type'] || '').includes('text/html'),
    });

    const configRes = http.get(`${BASE_URL}/api/config`, {
      headers: { Accept: 'application/json' },
      tags: { endpoint: 'GET_api_config' },
    });
    landingConfigDuration.add(configRes.timings.duration);

    const configChecks = check(configRes, {
      'GET /api/config responde 200': (r) => r.status === 200,
      'GET /api/config incluye faro_app_name': (r) => {
        try {
          const parsed = r.json();
          return Boolean(parsed && parsed.faro_app_name);
        } catch {
          return false;
        }
      },
    });

    flowOk = flowOk && homeChecks && configChecks;
  });

  group('02_Quotes_Catalog', () => {
    const quotesRes = http.get(`${BASE_URL}/api/quotes`, {
      headers: { Accept: 'application/json' },
      tags: { endpoint: 'GET_api_quotes' },
    });
    quotesDuration.add(quotesRes.timings.duration);

    const quotesChecks = check(quotesRes, {
      'GET /api/quotes responde 200': (r) => r.status === 200,
      'GET /api/quotes retorna arreglo no vacío': (r) => {
        try {
          const parsed = r.json();
          return Array.isArray(parsed.quotes) && parsed.quotes.length > 0;
        } catch {
          return false;
        }
      },
    });

    flowOk = flowOk && quotesChecks;
  });

  group('03_Pizza_Recommendation', () => {
    const payload =
      PIZZA_PROFILES[(__VU + __ITER) % PIZZA_PROFILES.length];

    const pizzaRes = http.post(
      `${BASE_URL}/api/pizza`,
      JSON.stringify(payload),
      {
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: `Token ${QUICKPIZZA_TOKEN}`,
        },
        tags: { endpoint: 'POST_api_pizza' },
      },
    );
    pizzaRecommendDuration.add(pizzaRes.timings.duration);

    const pizzaChecks = check(pizzaRes, {
      'POST /api/pizza responde 200': (r) => r.status === 200,
      'POST /api/pizza genera receta válida con ingredientes': (r) => {
        try {
          const parsed = r.json();
          return (
            Boolean(parsed && parsed.pizza && parsed.pizza.name) &&
            Array.isArray(parsed.pizza.ingredients) &&
            parsed.pizza.ingredients.length >= payload.minNumberOfToppings
          );
        } catch {
          return false;
        }
      },
    });

    if (pizzaChecks) {
      pizzasGeneratedTotal.add(1);
    }
    flowOk = flowOk && pizzaChecks;
  });

  e2eFlowSuccessRate.add(flowOk);

  // Think-time realista de 1s para mantener una carga moderada sobre el entorno compartido
  sleep(1);
}
