import http from "k6/http";
import { check, sleep } from "k6";

const baseUrl = __ENV.BASE_URL;

if (!baseUrl) {
  throw new Error("BASE_URL is required. Use localhost or staging.");
}

export const options = {
  stages: [
    { duration: "30s", target: 50 },
    { duration: "1m", target: 100 },
    { duration: "2m", target: 200 },
    { duration: "30s", target: 0 },
  ],
  thresholds: {
    http_req_failed: ["rate<0.01"],
    http_req_duration: ["p(90)<300", "p(95)<500"],
    checks: ["rate>0.99"],
  },
};

export default function () {
  const response = http.get(`${baseUrl}/health`);

  check(response, {
    "status is 200": (result) => result.status === 200,
    "response has success status": (result) => result.json("status") === "success",
  });

  sleep(1);
}
